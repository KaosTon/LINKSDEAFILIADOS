// Funcao do Cloudflare Pages: GET /api/busca?q=<termo> (23/12/2026). Alimenta a pagina /buscar.
//
// Pergunta ao n8n (fluxo da busca, que consulta a Shopee) e devolve so o que a tela usa: os produtos da Shopee e o
// endereco da busca, com link de afiliado, no Mercado Livre, na Amazon e na Magalu. Dessas tres nao ha produto nem preco.
// - BUSCA_CHAVE (segredo do Pages) vai no cabecalho x-chave; nunca em log nem na resposta.
// - Resposta pronta guardada por termo: 30 min quando a Shopee respondeu inteira, 5 min quando so uma das duas
//   listas veio ou a lista esta desligada, 1 min quando o fluxo avisou que passou do limite, 8 s quando ela nao
//   respondeu (para quem tentar de novo conseguir).
// - Freio, contado em chamadas a Shopee: no site todo, 96 por minuto, 800 por hora e 8000 por dia; por visitante, 48 por
//   minuto e 160 por hora (IPv6 conta pelo /64). Cada busca nova reserva 16 antes e devolve depois o que nao gastou.
//   Passou disso, sai sem a Shopee e com os botoes das lojas. Alem disso, cada copia da funcao faz no maximo 6 buscas
//   novas ao mesmo tempo.
// - Os contadores do site ficam no banco BUSCA_DB (exato) ou, sem ele, no cache de cada data center (aproximado). Os do
//   visitante ficam na memoria da copia (exato dentro dela) e o da hora tambem no cache, por 2 h; nunca no banco.
// - Fluxo avisou "limite" ou "desligada": por 1 ou 5 min nenhuma busca nova vai ao n8n.
// - Mesmo termo ao mesmo tempo: o primeiro pedido busca, os outros esperam a resposta dele por ate 17 s.
// - ?so=lojas devolve na hora so os botoes das lojas, sem a Shopee e sem passar pelo freio.
// - ?so=ml&c=0 devolve os mais vendidos do Mercado Livre na categoria do termo (fluxo 12 do n8n, webhook busca-ml, com a
//   mesma chave): foto, nome e link de afiliado, sem preco. c = 0, 1 ou 2, a posicao da categoria na lista do termo.
//   Guardado por termo e categoria: 1 h com lista, 5 min sem lista. Freio proprio e simples, aproximado (memoria da copia
//   e cache do data center): 40 buscas novas por minuto. Nao toca nos contadores da Shopee nem no banco.
// - Os modelos de link das lojas ficam guardados por 7 dias: com a Shopee ou o n8n fora, os botoes continuam.
// - Os dados vem de fora: link, foto e endereco de loja so passam com https e host conhecido; o resto e descartado.
// - O cabecalho x-origem diz de onde a resposta saiu: guardado, n8n, freio ou espera (esperou e nao veio). O x-freio, nas
//   buscas novas, diz quem contou o site (banco, cache ou nada) ou quem segurou o pedido antes disso: copia (6 ao mesmo
//   tempo ou teto do visitante) ou fluxo (aviso do fluxo).
//   O IP do visitante e o hash dele nunca saem em resposta nem em log.
// Bateria: testes/bateria/busca-funcao.mjs (na raiz do repo).

const DE_CIMA = "https://n8n-production-4226.up.railway.app/webhook/busca-site";
// o fluxo pode levar ate 12,5 s; a funcao espera um pouco mais que isso
const LIMITE_MS = 15000;
const LIMITE_MODELOS_MS = 4000;
// o fluxo dos mais vendidos do Mercado Livre pode levar ate 8 s; em geral, menos de 1 s
const LIMITE_ML_MS = 10000;
const MAX_ITENS = 24;
const MAX_ITENS_ML = 10;
const MAX_NOME_CATEGORIA = 60;
const MAX_NOME = 140;

const LOJAS = { mercadolivre: "Mercado Livre", amazon: "Amazon", magalu: "Magalu" };
const HOSTS_LOJA = new Set(["lista.mercadolivre.com.br", "www.mercadolivre.com.br", "www.amazon.com.br", "www.magazinevoce.com.br"]);
const HOSTS_LINK = new Set(["s.shopee.com.br", "shopee.com.br", "shope.ee"]);
const SELOS = new Set(["oficial", "indicada"]);
const MOTIVOS = new Set(["limite", "desligada"]);

const GUARDADO = "https://busca.temdescontos.interno/v1";
const CHAVE_MODELOS = `${GUARDADO}/modelos`;
const CHAVE_MODELOS_PEDIDOS = `${GUARDADO}/modelos-pedidos`;
const CHAVE_FECHADA = `${GUARDADO}/fechada`;
const chaveDoTermo = (termo) => `${GUARDADO}/termo?q=${encodeURIComponent(termo)}`;
// ml3: a escolha da categoria mudou em 23/12/2026, e a lista guardada antes nao vale mais
const chaveDoMl = (termo, c) => `${GUARDADO}/ml3?q=${encodeURIComponent(termo)}&c=${c}`;
const CHAVE_FREIO_ML = `${GUARDADO}/ml-freio`;
const chaveDoVoo = (termo) => `${GUARDADO}/voo?q=${encodeURIComponent(termo)}`;
const MIN = 60;
const DIA = 24 * 60 * MIN;
const MINUTO_MS = 60000;
const HORA_MS = 60 * MINUTO_MS;
const DIA_MS = 24 * HORA_MS;

// Freio, em chamadas a Shopee
const RESERVA = 16; // o maximo que uma busca pode gastar, somando as duas listas (maxChamadas em lib/busca-site.mjs)
const MINIMO = 2; // custo minimo de uma busca nova, mesmo que o fluxo diga 0: limita tambem as execucoes do n8n
const FALHA_RAPIDA = 4; // falha em menos de 1 s: nesse tempo o fluxo nao faz mais que 2 chamadas por lista
const FALHA_RAPIDA_MS = 1000;
const TETO_MINUTO = 96; // 6 reservas: sobra vaga no n8n para os outros fluxos
const TETO_HORA = 800;
const TETO_DIA = 8000;
const TETO_VISITA_MINUTO = 48; // 3 reservas: um visitante so nao ocupa mais que metade das vagas do minuto
const TETO_VISITA_HORA = 160;
const VISITAS_MAX = 5000; // visitantes na memoria de cada copia
const EM_VOO_MAX = 6; // buscas novas ao mesmo tempo em cada copia da funcao: segura a rajada mesmo sem o banco

const TETO_ML_MINUTO = 40; // buscas novas dos mais vendidos do Mercado Livre

// Espera pela busca igual que ja saiu: passa do LIMITE_MS, para quem espera receber tambem a resposta de falha, e fica
// abaixo dos 20 s em que a tela desiste. A marca dura mais que a espera, para ninguem repetir uma busca ainda em
// andamento. O intervalo cresce porque o plano gratis do Cloudflare so deixa 50 chamadas (cache e fetch) por pedido.
const VOO_MS = LIMITE_MS + 3000;
const ESPERA_MS = 17000;
const PASSO_MS = 400;
const PASSO_MAX_MS = 2500;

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
  // pelo menos 2 letras ou numeros: ".." ou "+ +" nao e busca
  return termo.length >= 2 && termo.length <= 60 && (termo.match(/[\p{L}\p{N}]/gu) ?? []).length >= 2 ? termo : null;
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

const urlDaFotoMl = (v) => urlDe(v, (h) => h === "http2.mlstatic.com");

const numero = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);

const nomeCortado = (v, max) => (typeof v === "string" ? [...v.replace(/\s+/g, " ").trim()].slice(0, max).join("").trim() : "");

function limparItem(x) {
  if (!x || typeof x !== "object") return null;
  const nome = nomeCortado(x.nome, MAX_NOME);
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
  if (!s || s.ok !== true || !Array.isArray(s.itens)) return semShopee(MOTIVOS.has(s?.motivo) ? s.motivo : "sem_resposta");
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

async function guardar(chave, dados, segundos) {
  try {
    await guardados()?.put(chave, paraGuardar(dados, segundos));
  } catch {
    // sem guardar: a proxima busca pergunta de novo
  }
}

async function apagar(chave) {
  try {
    await guardados()?.delete(chave);
  } catch {
    // a validade curta resolve
  }
}

/**
 * O pedaco do IP que identifica quem pede. IPv4: inteiro. IPv6: o /64, porque uma pessoa so troca de endereco a vontade
 * dentro dele. IPv4 escrito como IPv6 (::ffff:a.b.c.d): o IPv4. O que nao der para ler: o texto inteiro.
 */
function redeDe(ip) {
  if (!ip.includes(":") || !/^[0-9a-f:.]+$/i.test(ip)) return ip;
  let host;
  try {
    // o URL confere o endereco e escreve sempre do mesmo jeito
    host = new URL(`http://[${ip}]/`).hostname.slice(1, -1);
  } catch {
    return ip;
  }
  const [antes, depois] = host.split("::").map((p) => (p ? p.split(":") : []));
  const grupos = depois ? [...antes, ...Array(8 - antes.length - depois.length).fill("0"), ...depois] : antes;
  if (grupos.slice(0, 6).join(":") === "0:0:0:0:0:ffff") {
    return grupos.slice(6).map((g) => parseInt(g, 16)).flatMap((n) => [n >> 8, n & 255]).join(".");
  }
  return `${grupos.slice(0, 4).join(":")}::/64`;
}

/** Quem pede, sem guardar o IP: 16 hex do SHA-256 dele com a chave. */
async function visitaDe(context) {
  const rede = redeDe(context.request.headers.get("cf-connecting-ip") || "sem-ip");
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${context.env.BUSCA_CHAVE}|${rede}`));
  return [...new Uint8Array(h)].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Os contadores desta busca: os tres do site e os dois do visitante. chave = a linha no banco, que so guarda os do site. */
function contadores(visita, agora) {
  const conta = (dono, letra, ms, teto) => {
    const janela = Math.floor(agora / ms);
    return { chave: `${dono}:${letra}:${janela}`, dono, letra, janela, teto, dura: 2 * ms };
  };
  return {
    site: [conta("g", "m", MINUTO_MS, TETO_MINUTO), conta("g", "h", HORA_MS, TETO_HORA), conta("g", "d", DIA_MS, TETO_DIA)],
    visitaMinuto: conta(`v:${visita}`, "m", MINUTO_MS, TETO_VISITA_MINUTO),
    visitaHora: conta(`v:${visita}`, "h", HORA_MS, TETO_VISITA_HORA),
  };
}

const SQL_CONFERE = "SELECT chave, n FROM busca_conta WHERE chave IN (?1, ?2, ?3)";
const SQL_RESERVA =
  "INSERT INTO busca_conta (chave, n, expira) VALUES (?1, ?2, ?3) ON CONFLICT(chave) DO UPDATE SET n = n + ?2 WHERE n + ?2 <= ?4 RETURNING n";
const SQL_DEVOLVE = "UPDATE busca_conta SET n = MAX(0, n - ?1) WHERE chave = ?2";
const SQL_LIMPA = "DELETE FROM busca_conta WHERE expira < ?1";

async function devolverNoBanco(db, contas, quanto) {
  try {
    if (contas.length) await db.batch(contas.map((c) => db.prepare(SQL_DEVOLVE).bind(quanto, c.chave)));
  } catch {
    // nao devolveu: conta a mais, nunca a menos
  }
}

/**
 * Reserva exata. Primeiro so confere: sem vaga, recusa sem gravar nada (o plano gratis deixa ler muito mais do que
 * gravar, e uma enxurrada de recusas nao pode esgotar o banco). Com vaga, cada contador soma e confere o teto de novo num
 * comando so: e isso que garante que pedidos simultaneos nao passem juntos.
 */
async function reservarNoBanco(db, contas, agora) {
  const { results } = await db.prepare(SQL_CONFERE).bind(...contas.map((c) => c.chave)).all();
  const gasto = new Map(results.map((r) => [r.chave, r.n]));
  if (contas.some((c) => (gasto.get(c.chave) ?? 0) + RESERVA > c.teto)) return false;
  const comandos = contas.map((c) => db.prepare(SQL_RESERVA).bind(c.chave, RESERVA, agora + c.dura, c.teto));
  // de vez em quando, limpa o vencido
  if (Math.floor(agora / 1000) % 20 === 0) comandos.push(db.prepare(SQL_LIMPA).bind(agora));
  const saidas = await db.batch(comandos);
  const concedidos = contas.filter((_, i) => saidas[i].results.length > 0);
  if (concedidos.length === contas.length) return true;
  await devolverNoBanco(db, concedidos, RESERVA);
  return false;
}

/**
 * Contadores no cache: ler, somar e gravar. E APROXIMADO: vale por data center, e pedidos simultaneos leem o mesmo numero
 * e passam juntos. Segura o uso seguido; a rajada quem segura e o banco e, sem ele, o limite de cada copia. Uma entrada
 * para o site e uma para o visitante, para gastar poucas chamadas ao cache; cada numero vai com a janela dele, para nao
 * somar minuto, hora ou dia que ja passou.
 */
async function abrirNoCache(contas) {
  const chave = `${GUARDADO}/freio/${contas[0].dono}`;
  return { chave, contas, dados: (await ler(chave)) ?? {} };
}
const contado = (e, c) => (e.dados[c.letra]?.janela === c.janela ? Number(e.dados[c.letra].n) || 0 : null);
const cabe = (e) => e.contas.every((c) => (contado(e, c) ?? 0) + RESERVA <= c.teto);

/** Soma na entrada, sem gravar; soma negativa devolve. */
function somar(e, soma) {
  for (const c of e.contas) {
    const n = contado(e, c);
    // na devolucao, se a janela ja e outra, nao ha de onde tirar
    if (soma > 0 || n !== null) e.dados[c.letra] = { janela: c.janela, n: Math.max(0, (n ?? 0) + soma) };
  }
}

async function gravarNoCache(e) {
  await guardados()?.put(e.chave, paraGuardar(e.dados, Math.max(...e.contas.map((c) => c.dura)) / 1000));
}

async function devolverNoCache(contas, quanto) {
  try {
    const entrada = await abrirNoCache(contas);
    somar(entrada, -quanto);
    await gravarNoCache(entrada);
  } catch {
    // nao devolveu: conta a mais
  }
}

/** Reserva os contadores do site no banco ou, sem ele ou com ele fora, no cache. Sem os dois, deixa passar. */
async function reservarDoSite(db, contas, agora) {
  if (db) {
    try {
      return { vaga: await reservarNoBanco(db, contas, agora), modo: "banco", devolver: (quanto) => devolverNoBanco(db, contas, quanto) };
    } catch {
      // banco fora: conta no cache
    }
  }
  if (guardados()) {
    try {
      const entrada = await abrirNoCache(contas);
      const vaga = cabe(entrada);
      if (vaga) {
        somar(entrada, RESERVA);
        await gravarNoCache(entrada);
      }
      return { vaga, modo: "cache", devolver: (quanto) => devolverNoCache(contas, quanto) };
    } catch {
      // cache fora: segue sem o freio
    }
  }
  return { vaga: true, modo: "nada", devolver: async () => {} };
}

// Visitantes desta copia: hash -> os numeros do minuto e da hora. Quem buscou por ultimo fica no fim do mapa.
const visitas = new Map();
const naMemoria = (contas) => ({ contas, dados: visitas.get(contas[0].dono) ?? {} });

/**
 * Confere e reserva os dois contadores do visitante na memoria. Sem await entre ler e somar, entao pedidos paralelos do
 * mesmo visitante nao passam juntos. Na hora vale o maior entre a memoria e o cache, que atravessa a troca de copia.
 */
function reservarDaVisita(contas, doCache) {
  const [, hora] = contas;
  const entrada = naMemoria(contas);
  entrada.dados.h = { janela: hora.janela, n: Math.max(contado(entrada, hora) ?? 0, contado(doCache, hora) ?? 0) };
  if (!cabe(entrada)) return false;
  somar(entrada, RESERVA);
  visitas.delete(hora.dono);
  visitas.set(hora.dono, entrada.dados);
  // os mais antigos estao no comeco: saem os de hora vencida e o que passar do tamanho
  for (const [dono, dados] of visitas) {
    if (dados.h.janela >= hora.janela && visitas.size <= VISITAS_MAX) break;
    visitas.delete(dono);
  }
  return true;
}

/**
 * Cabe mais uma busca nova? Reserva o pior caso (RESERVA) no visitante e no site, tudo ou nada. O visitante vem primeiro
 * (sem vaga, nem toca no banco) e so vai para o cache com tudo concedido (recusa do site nao conta para ele). Devolve se
 * ha vaga, onde contou (modo) e como devolver o que sobrar.
 */
async function reservar(context) {
  const { env } = context;
  // sem a chave o n8n nem e chamado: nao ha o que contar
  if (!env?.BUSCA_CHAVE) return { vaga: true, modo: "nada", devolver: async () => {} };
  const agora = Date.now();
  const { site, visitaMinuto, visitaHora } = contadores(await visitaDe(context), agora);
  const daVisita = [visitaMinuto, visitaHora];
  const doCache = await abrirNoCache([visitaHora]);
  if (!reservarDaVisita(daVisita, doCache)) return { vaga: false, modo: "copia" };
  const doSite = await reservarDoSite(env.BUSCA_DB, site, agora);
  if (!doSite.vaga) {
    somar(naMemoria(daVisita), -RESERVA);
    return doSite;
  }
  try {
    // o numero da memoria ja tem os pedidos paralelos desta copia
    const n = contado(naMemoria(daVisita), visitaHora) ?? RESERVA;
    await gravarNoCache({ ...doCache, dados: { h: { janela: visitaHora.janela, n } } });
  } catch {
    // cache fora: a memoria conta
  }
  const devolver = (quanto) => {
    somar(naMemoria(daVisita), -quanto);
    return Promise.all([doSite.devolver(quanto), devolverNoCache([visitaHora], quanto)]);
  };
  return { ...doSite, devolver };
}

/** Quanto a busca custou. Sem um numero valido de chamadas conta o pior caso, menos na falha rapida. */
function custoDe(dados, durou) {
  const n = dados?.chamadas;
  if (Number.isInteger(n) && n >= 0 && n <= RESERVA) return Math.max(MINIMO, n);
  return !dados && durou < FALHA_RAPIDA_MS ? FALHA_RAPIDA : RESERVA;
}

/** fluxo = o ultimo pedaco do endereco, quando nao e o da busca: "busca-ml" vira .../webhook/busca-ml, no mesmo host. */
async function perguntar(env, params, limite, fluxo = "") {
  if (!env?.BUSCA_CHAVE) return null;
  try {
    const u = new URL(fluxo, env.BUSCA_URL || DE_CIMA);
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
    // redirect manual: um desvio nunca leva a chave para outro endereco
    const r = await fetch(u.href, { headers: { "x-chave": env.BUSCA_CHAVE }, redirect: "manual", signal: AbortSignal.timeout(limite) });
    if (!r.ok) return null;
    const dados = await r.json();
    return dados && dados.ok === true ? dados : null;
  } catch {
    return null;
  }
}

// Termos que esta copia da funcao esta buscando agora (termo -> ate quando). So numeros: no Cloudflare um pedido nao
// pode esperar a promessa de outro, entao quem espera olha o cache.
const voando = new Map();
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

/** Fica com a busca do termo, se esta copia ainda nao tem buscas demais em andamento. Sem espera no meio: um so pega. */
function pegar(termo) {
  const agora = Date.now();
  let outras = 0;
  for (const [t, ate] of voando) {
    if (ate <= agora) voando.delete(t);
    else if (t !== termo) outras++;
  }
  if (outras >= EM_VOO_MAX) return { cheia: true };
  const ate = agora + VOO_MS;
  voando.set(termo, ate);
  return { ate };
}

/**
 * O que fazer com o termo: { pronta } = a resposta guardada, esperando por ela se outro pedido ja foi buscar; { ate } =
 * este pedido busca (a marca no cache quem grava e buscar()); { cheia } = buscas demais nesta copia; { cansou } = esperou
 * ate o fim. Quem espera so assume a busca se vir, antes do fim, que a marca saiu ou venceu sem resposta.
 * A marca no cache avisa as outras copias da funcao no mesmo data center. Entre ler e gravar a marca passam poucos
 * milissegundos: duas copias que caiam ai buscam as duas, e isso e aceito (o freio conta as duas).
 */
async function guardadaOuEmVoo(termo) {
  const fim = Date.now() + ESPERA_MS;
  let passo = PASSO_MS;
  let esperou = false;
  for (;;) {
    let pronta = await ler(chaveDoTermo(termo));
    if (pronta) return { pronta };
    if (!guardados()) return pegar(termo);
    const marca = Number((await ler(chaveDoVoo(termo)))?.ate) || 0;
    // a marca pode ter saido logo depois de a resposta entrar: confere de novo
    if (esperou && !marca) pronta = await ler(chaveDoTermo(termo));
    if (pronta) return { pronta };
    const agora = Date.now();
    if (agora >= fim) return { cansou: true };
    if (Math.max(marca, voando.get(termo) ?? 0) <= agora) return pegar(termo);
    await dormir(Math.min(passo, fim - agora));
    esperou = true;
    passo = Math.min(passo * 1.3, PASSO_MAX_MS);
  }
}

const TEMPO_DO_MOTIVO = { desligada: 5 * MIN, limite: MIN, sem_resposta: 8 };
function tempoGuardado(shopee, parcial) {
  if (shopee.ok) return parcial ? 5 * MIN : 30 * MIN;
  return TEMPO_DO_MOTIVO[shopee.motivo];
}

const montarCorpo = (termo, shopee, modelos, visto = new Date()) => ({ ok: true, termo, shopee, lojas: montarLojas(modelos, termo), visto: visto.toISOString() });

/** A resposta de quem nao foi ao n8n: sem a Shopee, com os botoes das lojas. Nao fica guardada. */
const corpoSem = async (termo, motivo) => montarCorpo(termo, semShopee(motivo), limparModelos(await ler(CHAVE_MODELOS)));

/** A busca nova. Com a lista fechada pelo fluxo, responde o motivo sem reservar e sem chamar o n8n. */
async function buscar(context, termo, ate) {
  try {
    const fechada = (await ler(CHAVE_FECHADA))?.motivo;
    if (MOTIVOS.has(fechada)) return { corpo: await corpoSem(termo, fechada), origem: "freio", modo: "fluxo" };
    await guardar(chaveDoVoo(termo), { ate }, VOO_MS / 1000);
    try {
      return await buscarNoFluxo(context, termo);
    } finally {
      // so depois de a resposta estar guardada
      await apagar(chaveDoVoo(termo));
    }
  } finally {
    if (voando.get(termo) === ate) voando.delete(termo);
  }
}

/** Reserva, pergunta ao n8n, acerta a conta e guarda a resposta. */
async function buscarNoFluxo(context, termo) {
  const { vaga, modo, devolver } = await reservar(context);
  // o que o freio segurou nao fica guardado: assim que houver vaga, o mesmo termo e buscado de verdade
  if (!vaga) return { corpo: await corpoSem(termo, "limite"), origem: "freio", modo };

  const saiu = Date.now();
  const dados = await perguntar(context.env, { q: termo }, LIMITE_MS);
  const sobra = RESERVA - custoDe(dados, Date.now() - saiu);
  const acerto = sobra > 0 ? devolver(sobra) : null;

  const novos = limparModelos(dados?.modelos);
  const shopee = limparShopee(dados?.shopee);
  const visto = new Date(typeof dados?.visto === "string" ? dados.visto : NaN);
  const corpo = montarCorpo(termo, shopee, novos ?? limparModelos(await ler(CHAVE_MODELOS)), Number.isNaN(visto.getTime()) ? undefined : visto);
  await Promise.all([
    acerto,
    novos && guardar(CHAVE_MODELOS, novos, 7 * DIA),
    guardar(chaveDoTermo(termo), corpo, tempoGuardado(shopee, dados?.shopee?.parcial === true)),
    // o aviso vale para a busca toda, nao so para este termo
    MOTIVOS.has(shopee.motivo) && guardar(CHAVE_FECHADA, { motivo: shopee.motivo }, TEMPO_DO_MOTIVO[shopee.motivo]),
  ]);
  return { corpo, origem: "n8n", modo };
}

// Ate quando esta copia nao pergunta os modelos de novo
let modelosPedidosAte = 0;

/**
 * Os modelos das lojas para a rota rapida: guardados ou, na falta, perguntados ao n8n (que nao chama a Shopee). A marca de
 * 1 minuto vem antes da pergunta: numa rajada so um pergunta, e na falha ninguem insiste. Os outros saem sem as lojas.
 */
async function modelosDasLojas(env) {
  const prontos = limparModelos(await ler(CHAVE_MODELOS));
  if (prontos || (await ler(CHAVE_MODELOS_PEDIDOS)) || modelosPedidosAte > Date.now()) return { modelos: prontos, origem: "guardado" };
  modelosPedidosAte = Date.now() + MINUTO_MS;
  await guardar(CHAVE_MODELOS_PEDIDOS, { pedidos: true }, MIN);
  const modelos = limparModelos((await perguntar(env, { so: "modelos" }, LIMITE_MODELOS_MS))?.modelos);
  if (modelos) {
    await guardar(CHAVE_MODELOS, modelos, 7 * DIA);
    modelosPedidosAte = 0;
  }
  return { modelos, origem: "n8n" };
}

function limparItemMl(x) {
  const id = typeof x?.id === "string" && /^MLB\d{1,15}$/.test(x.id) ? x.id : null;
  const nome = nomeCortado(x?.nome, MAX_NOME);
  const foto = urlDaFotoMl(x?.foto);
  // o link tem que ser o da pagina deste produto
  const link = urlDe(x?.link, (h) => h === "www.mercadolivre.com.br");
  return id && nome && foto && link && new URL(link).pathname === `/p/${id}` ? { id, nome, foto, link } : null;
}

/** A resposta do fluxo 12 limpa, ou null se nao ha lista que preste. A posicao da categoria vale, entao nome torto derruba tudo. */
function limparMl(dados, termo, c) {
  if (!Array.isArray(dados?.itens) || !Array.isArray(dados.categorias) || dados.escolhida !== c) return null;
  const categorias = dados.categorias.slice(0, 3).map((x) => ({ nome: nomeCortado(x?.nome, MAX_NOME_CATEGORIA) }));
  const itens = dados.itens.map(limparItemMl).filter(Boolean).slice(0, MAX_ITENS_ML);
  if (!categorias[c] || categorias.some((x) => !x.nome) || !itens.length) return null;
  const visto = new Date(typeof dados.visto === "string" ? dados.visto : NaN);
  return { ok: true, termo, categorias, escolhida: c, itens, visto: (Number.isNaN(visto.getTime()) ? new Date() : visto).toISOString() };
}

// Buscas novas do Mercado Livre neste minuto, nesta copia
let freioMl = { janela: 0, n: 0 };

/** Cabe mais uma neste minuto? Vale o maior numero entre a copia e o cache: segura o uso seguido, e a rajada em cada copia. */
async function cabeNoMl() {
  const janela = Math.floor(Date.now() / MINUTO_MS);
  const doCache = await ler(CHAVE_FREIO_ML);
  // sem espera entre ler e somar a memoria: pedidos paralelos desta copia nao passam juntos
  const n = Math.max(freioMl.janela === janela ? freioMl.n : 0, doCache?.janela === janela ? Number(doCache.n) || 0 : 0);
  if (n >= TETO_ML_MINUTO) return false;
  freioMl = { janela, n: n + 1 };
  await guardar(CHAVE_FREIO_ML, freioMl, 2 * MIN);
  return true;
}

/** Os mais vendidos do Mercado Livre para o termo, na categoria de posicao c. */
async function maisVendidos(env, termo, c) {
  const pronta = await ler(chaveDoMl(termo, c));
  if (pronta) return { corpo: pronta, origem: "guardado" };
  const sem = (motivo) => ({ ok: false, motivo, termo });
  if (!env?.BUSCA_CHAVE) return { corpo: sem("sem_lista"), origem: "n8n" };
  if (!(await cabeNoMl())) return { corpo: sem("limite"), origem: "freio" };
  const dados = await perguntar(env, { q: termo, c }, LIMITE_ML_MS, "busca-ml");
  const corpo = limparMl(dados, termo, c) ?? sem("sem_lista");
  // provisoria: o Mercado Livre nao ajudou a escolher a categoria desta vez; daqui a pouco vale perguntar de novo
  await guardar(chaveDoMl(termo, c), corpo, corpo.ok && dados.provisoria !== true ? 60 * MIN : 5 * MIN);
  return { corpo, origem: "n8n" };
}

// Resposta com produto (ou com os botoes, na rota rapida) fica 5 min no navegador; o resto nao fica, para o "tentar de
// novo" valer na hora.
const responder = (corpo, origem, { status = 200, fica = corpo.shopee?.ok === true, modo } = {}) =>
  new Response(JSON.stringify(corpo), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": fica ? "public, max-age=300" : "no-store",
      "x-robots-tag": "noindex",
      "x-origem": origem,
      ...(modo ? { "x-freio": modo } : {}),
    },
  });

/** O trabalho termina mesmo se o visitante fechar a pagina. */
function ateOFim(context, trabalho) {
  if (typeof context.waitUntil === "function") context.waitUntil(trabalho);
  return trabalho;
}

export async function onRequestGet(context) {
  const params = new URL(context.request.url).searchParams;
  const termo = normalizarTermo(params.get("q"));
  if (!termo) return responder({ ok: false, motivo: "termo" }, "termo", { status: 400 });

  if (params.get("so") === "lojas") {
    const { modelos, origem } = await ateOFim(context, modelosDasLojas(context.env));
    const lojas = montarLojas(modelos, termo);
    return responder({ ok: true, termo, lojas }, origem, { fica: lojas.length > 0 });
  }

  if (params.get("so") === "ml") {
    const c = params.get("c") || "0";
    if (!/^[012]$/.test(c)) return responder({ ok: false, motivo: "categoria" }, "termo", { status: 400 });
    const { corpo, origem } = await ateOFim(context, maisVendidos(context.env, termo, Number(c)));
    return responder(corpo, origem, { fica: corpo.ok });
  }

  const { pronta, cansou, cheia, ate } = await guardadaOuEmVoo(termo);
  if (pronta) return responder(pronta, "guardado");
  if (cansou) return responder(await corpoSem(termo, "sem_resposta"), "espera");
  if (cheia) return responder(await corpoSem(termo, "limite"), "freio", { modo: "copia" });
  const { corpo, origem, modo } = await ateOFim(context, buscar(context, termo, ate));
  return responder(corpo, origem, { modo });
}
