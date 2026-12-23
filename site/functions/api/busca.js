// Funcao do Cloudflare Pages: GET /api/busca?q=<termo> (23/12/2026). Alimenta a pagina /buscar.
//
// Pergunta ao n8n (fluxo da busca, que consulta a Shopee) e devolve so o que a tela usa: os produtos da Shopee e o
// endereco da busca, com link de afiliado, no Mercado Livre, na Amazon e na Magalu. Dessas tres nao ha produto nem preco.
// - BUSCA_CHAVE (segredo do Pages) vai no cabecalho x-chave; nunca em log nem na resposta.
// - Resposta pronta guardada por termo: 30 min quando a Shopee respondeu inteira, 5 min quando so uma das duas
//   listas veio, 20 s quando ela nao respondeu (para quem tentar de novo conseguir) e 1 min quando o fluxo avisou
//   que a busca passou do limite de chamadas.
// - Freio: no maximo 40 buscas novas por minuto e 600 por hora em cada data center (as guardadas nao contam).
//   Passou disso, a resposta sai sem a Shopee e com os botoes das lojas. O teto das chamadas a Shopee fica no fluxo.
// - Os modelos de link das lojas ficam guardados por 7 dias: com a Shopee ou o n8n fora, os botoes continuam.
// - Os dados vem de fora: link, foto e endereco de loja so passam com https e host conhecido; o resto e descartado.
// - O cabecalho x-origem diz de onde a resposta saiu: guardado, n8n ou freio.
// Bateria: testes/bateria/busca-funcao.mjs (na raiz do repo).

const DE_CIMA = "https://n8n-production-4226.up.railway.app/webhook/busca-site";
// o fluxo insiste na Shopee por ate 10,5 s; a funcao espera um pouco mais que isso
const LIMITE_MS = 13000;
const MAX_ITENS = 24;
const MAX_NOME = 140;

const LOJAS = { mercadolivre: "Mercado Livre", amazon: "Amazon", magalu: "Magalu" };
const HOSTS_LOJA = new Set(["lista.mercadolivre.com.br", "www.mercadolivre.com.br", "www.amazon.com.br", "www.magazinevoce.com.br"]);
const HOSTS_LINK = new Set(["s.shopee.com.br", "shopee.com.br", "shope.ee"]);
const SELOS = new Set(["oficial", "indicada"]);

const GUARDADO = "https://busca.temdescontos.interno/v1";
const CHAVE_MODELOS = `${GUARDADO}/modelos`;
const chaveDoTermo = (termo) => `${GUARDADO}/termo?q=${encodeURIComponent(termo)}`;
const MIN = 60;
const DIA = 24 * 60 * MIN;
const NOVAS_POR_MINUTO = 40;
const NOVAS_POR_HORA = 600;

/** Igual ao lado do n8n e a normalizarTermo() de src/lib/busca.ts: mudou aqui, mudar nos tres. null = termo invalido. */
export function normalizarTermo(q) {
  const termo = String(q ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N} .,+-]/gu, " ")
    .replace(/ +/g, " ")
    .trim()
    .split(" ")
    .slice(0, 8)
    .join(" ");
  return termo.length >= 2 && termo.length <= 60 ? termo : null;
}

/** O endereco, se for https, sem usuario nem porta, e o host passar; senao null. */
function urlDe(valor, hostVale) {
  if (typeof valor !== "string") return null;
  let u;
  try {
    u = new URL(valor);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.password || u.port || !hostVale(u.hostname)) return null;
  return u.href;
}
const urlDaLoja = (v) => urlDe(v, (h) => HOSTS_LOJA.has(h));
const urlDoLink = (v) => urlDe(v, (h) => HOSTS_LINK.has(h));
const urlDaFoto = (v) => urlDe(v, (h) => h === "cf.shopee.com.br" || h.endsWith(".susercontent.com"));

const numero = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);

function limparItem(x) {
  if (!x || typeof x !== "object") return null;
  const nome = typeof x.nome === "string" ? [...x.nome.replace(/\s+/g, " ").trim()].slice(0, MAX_NOME).join("").trim() : "";
  const preco = numero(x.preco);
  const link = urlDoLink(x.link);
  const foto = urlDaFoto(x.foto);
  if (!nome || !(preco > 0) || !link || !foto) return null;
  const precoMax = numero(x.precoMax);
  const nota = numero(x.nota);
  const vendas = numero(x.vendas);
  return {
    nome,
    preco,
    precoMax: precoMax > preco ? precoMax : null,
    nota: nota > 0 && nota <= 5 ? nota : null,
    vendas: vendas >= 0 && vendas !== null ? Math.floor(vendas) : null,
    selo: SELOS.has(x.selo) ? x.selo : null,
    foto,
    link,
    // true = acessorio ou parecido, que a tela mostra depois do produto buscado
    outro: x.outro === true,
  };
}

function limparShopee(s) {
  if (!s || s.ok !== true || !Array.isArray(s.itens)) return semShopee(s && s.motivo === "limite" ? "limite" : "sem_resposta");
  const itens = s.itens.map(limparItem).filter(Boolean).slice(0, MAX_ITENS);
  const achados = numero(s.achados);
  return { ok: true, achados: achados >= itens.length && achados !== null ? Math.floor(achados) : itens.length, itens };
}
const semShopee = (motivo) => ({ ok: false, motivo, achados: 0, itens: [] });

function montarUrl(modelo, termo) {
  if (typeof modelo !== "string" || !/\{[hm]\}/.test(modelo)) return null;
  const palavras = termo.split(" ").map(encodeURIComponent);
  return urlDaLoja(modelo.split("{h}").join(palavras.join("-")).split("{m}").join(palavras.join("+")));
}

/** So os modelos de loja conhecida, com lugar para o termo e host certo. null se nenhum presta. */
function limparModelos(m) {
  const bons = Object.keys(LOJAS).filter((id) => m && montarUrl(m[id], "teste"));
  return bons.length ? Object.fromEntries(bons.map((id) => [id, m[id]])) : null;
}

const montarLojas = (modelos, termo) =>
  Object.entries(LOJAS)
    .map(([id, nome]) => ({ id, nome, url: montarUrl(modelos?.[id], termo) }))
    .filter((l) => l.url);

// O caches.default so existe no Cloudflare. Falha ao ler ou guardar nunca derruba a busca.
const guardados = () => (typeof caches !== "undefined" && caches.default ? caches.default : null);

async function ler(chave) {
  try {
    const r = await guardados()?.match(chave);
    return r ? await r.json() : null;
  } catch {
    return null;
  }
}

const paraGuardar = (dados, segundos) =>
  new Response(JSON.stringify(dados), { headers: { "content-type": "application/json", "cache-control": `public, max-age=${segundos}` } });

function guardar(context, chave, dados, segundos) {
  const c = guardados();
  if (!c) return;
  const p = Promise.resolve()
    .then(() => c.put(chave, paraGuardar(dados, segundos)))
    .catch(() => {});
  if (typeof context.waitUntil === "function") context.waitUntil(p);
}

/**
 * Ainda cabe uma busca nova (uma que vai ate o n8n)? Conta por minuto e por hora no mesmo cache, que e de cada
 * data center: e um freio aproximado (duas buscas no mesmo instante podem contar como uma), para a pagina nao
 * virar uma fila de chamadas ao n8n. Sem cache, ou com o cache falhando, deixa passar: o teto de verdade e o do fluxo.
 */
async function temVaga(agora) {
  const c = guardados();
  if (!c) return true;
  const janelas = [
    { chave: `${GUARDADO}/freio/minuto/${Math.floor(agora / 60000)}`, teto: NOVAS_POR_MINUTO, segundos: 2 * MIN },
    { chave: `${GUARDADO}/freio/hora/${Math.floor(agora / 3600000)}`, teto: NOVAS_POR_HORA, segundos: 2 * 60 * MIN },
  ];
  try {
    const contas = await Promise.all(janelas.map(async (j) => Number((await ler(j.chave))?.n) || 0));
    if (contas.some((n, i) => n >= janelas[i].teto)) return false;
    await Promise.all(janelas.map((j, i) => c.put(j.chave, paraGuardar({ n: contas[i] + 1 }, j.segundos))));
  } catch {
    // cache fora: segue sem o freio
  }
  return true;
}

async function perguntar(env, termo) {
  if (!env?.BUSCA_CHAVE) return null;
  try {
    const u = new URL(env.BUSCA_URL || DE_CIMA);
    u.searchParams.set("q", termo);
    // redirect manual: um desvio nunca leva a chave para outro endereco
    const r = await fetch(u.href, { headers: { "x-chave": env.BUSCA_CHAVE }, redirect: "manual", signal: AbortSignal.timeout(LIMITE_MS) });
    if (!r.ok) return null;
    const dados = await r.json();
    return dados && dados.ok === true ? dados : null;
  } catch {
    return null;
  }
}

// Busca com produto fica 5 min no navegador; sem produto nao fica, para o "tentar de novo" valer na hora.
const responder = (corpo, origem, status = 200) =>
  new Response(JSON.stringify(corpo), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": corpo.ok === true && corpo.shopee?.ok === true ? "public, max-age=300" : "no-store",
      "x-robots-tag": "noindex",
      "x-origem": origem,
    },
  });

export async function onRequestGet(context) {
  const termo = normalizarTermo(new URL(context.request.url).searchParams.get("q"));
  if (!termo) return responder({ ok: false, motivo: "termo" }, "termo", 400);

  const pronta = await ler(chaveDoTermo(termo));
  if (pronta) return responder(pronta, "guardado");

  const vaga = await temVaga(Date.now());
  const dados = vaga ? await perguntar(context.env, termo) : null;
  let modelos = limparModelos(dados?.modelos);
  if (modelos) guardar(context, CHAVE_MODELOS, modelos, 7 * DIA);
  else modelos = limparModelos(await ler(CHAVE_MODELOS));

  const shopee = vaga ? limparShopee(dados?.shopee) : semShopee("limite");
  const visto = new Date(typeof dados?.visto === "string" ? dados.visto : NaN);
  const corpo = {
    ok: true,
    termo,
    shopee,
    lojas: montarLojas(modelos, termo),
    visto: (Number.isNaN(visto.getTime()) ? new Date() : visto).toISOString(),
  };
  // o que o freio segurou nao fica guardado: assim que houver vaga, o mesmo termo e buscado de verdade
  if (vaga) {
    const inteira = shopee.ok && dados?.shopee?.parcial !== true;
    guardar(context, chaveDoTermo(termo), corpo, inteira ? 30 * MIN : shopee.ok ? 5 * MIN : shopee.motivo === "limite" ? MIN : 20);
  }
  return responder(corpo, vaga ? "n8n" : "freio");
}
