// Busca de produtos do site (23/12/2026). A página /buscar pergunta à função do Cloudflare Pages
// (site/functions/api/busca.js), e ela pergunta ao fluxo 11 do n8n com uma chave. Aqui fica o que o fluxo decide:
// o termo, a conferência da chave, a consulta à Shopee (a mesma API oficial do garimpo), a regra de loja confiável,
// a ordem dos resultados e o modelo do link de busca das outras lojas, com as etiquetas de afiliado.
//
// Esta lib não importa lib/ofertas.mjs de propósito: o nó do fluxo 11 leva só o que a busca usa (a lib de ofertas
// tem 160 mil letras). O que é igual ao grupo (assinatura da Shopee, leitura da resposta, regra de loja confiável,
// nome da loja da Magalu) está repetido aqui em poucas linhas, e a bateria testes/bateria/busca-site.mjs compara
// as duas versões caso a caso: mudou a regra do grupo, a bateria reprova até a busca acompanhar (ou até a página
// /buscar mudar o que promete).
import cryptoBusca from 'node:crypto';

const BUSCA_SHOPEE = 'https://open-api.affiliate.shopee.com.br/graphql';
const BUSCA_CAMPOS = 'productName priceMin priceMax priceDiscountRate commissionRate imageUrl productLink offerLink ratingStar sales shopName shopType';

/**
 * O termo como a busca usa: minúsculo, só letra, número, espaço e . , - +, no máximo 8 palavras.
 * Fora de 2 a 60 caracteres volta null. A função do Pages faz a MESMA conta (mudou aqui, muda lá).
 */
export function buscaTermo(q) {
  const t = String(q == null ? '' : q).normalize('NFKC').toLowerCase()
    .replace(/[^\p{L}\p{N} .,+-]/gu, ' ').replace(/\s+/g, ' ').trim()
    .split(' ').slice(0, 8).join(' ');
  return t.length >= 2 && t.length <= 60 ? t : null;
}

/** A chave que veio no cabeçalho confere com o sha256 guardado no fluxo? (a chave em si só existe no Cloudflare) */
export function buscaChaveConfere(recebida, hashHex) {
  const esperado = String(hashHex || '').toLowerCase();
  if (!cryptoBusca || !recebida || !/^[a-f0-9]{64}$/.test(esperado)) return false;
  const veio = cryptoBusca.createHash('sha256').update(String(recebida)).digest('hex');
  let dif = 0;
  for (let i = 0; i < 64; i++) dif |= veio.charCodeAt(i) ^ esperado.charCodeAt(i);
  return dif === 0;
}

/** O pedido à Shopee: produtos do termo. ordem 1 = mais parecidos com o termo, 2 = mais vendidos. */
export function buscaCorpoShopee(termo, ordem, limite) {
  return JSON.stringify({ query: `{productOfferV2(keyword:${JSON.stringify(String(termo))},sortType:${Number(ordem) || 2},limit:${Number(limite) || 40}){nodes{${BUSCA_CAMPOS}}}}` });
}

/** Assinatura da API de afiliados da Shopee: sha256 de AppId + Timestamp + corpo + Secret (igual a shopeeAutorizacao). */
export function buscaAssinatura(appId, secret, corpo, timestamp = Math.floor(Date.now() / 1000)) {
  if (!appId || !secret) throw new Error('falta AppId ou Secret da Shopee');
  if (!cryptoBusca) throw new Error('crypto bloqueado no n8n: falta NODE_FUNCTION_ALLOW_BUILTIN=crypto');
  const assinatura = cryptoBusca.createHash('sha256').update(`${appId}${timestamp}${corpo}${secret}`).digest('hex');
  return `SHA256 Credential=${appId}, Timestamp=${timestamp}, Signature=${assinatura}`;
}

/** "shopee:LOJA.ITEM" a partir do link do produto (o mesmo formato de chaveProduto); fora da Shopee, null. */
export function buscaChaveShopee(link) {
  const m = String(link || '').match(/^https?:\/\/(?:[a-z0-9-]+\.)*shopee\.com\.br(\/[^?#]*)?/i);
  if (!m) return null;
  const p = m[1] || '';
  const id = p.match(/i\.(\d+)\.(\d+)/) || p.match(/product\/(\d+)\/(\d+)/) || p.match(/\/(\d{5,})\/(\d{5,})(?:\/|$)/);
  return id ? `shopee:${id[1]}.${id[2]}` : null;
}

/** A resposta da Shopee (productOfferV2) em anúncios: os mesmos campos de lerOfertasShopee e mais o preço máximo. */
export function buscaLerShopee(resposta) {
  let r = resposta;
  if (typeof r === 'string') { try { r = JSON.parse(r); } catch (e) { return []; } }
  const nodes = (r && r.data && r.data.productOfferV2 && r.data.productOfferV2.nodes) || [];
  return nodes.filter(Boolean).map(n => ({
    nome: String(n.productName || '').trim(), preco: Number(n.priceMin) || null, precoMax: Number(n.priceMax) || null,
    foto: n.imageUrl || null, link: n.offerLink || null, chave: buscaChaveShopee(n.productLink),
    nota: n.ratingStar != null ? Number(n.ratingStar) || 0 : null, vendas: n.sales != null ? Number(n.sales) || 0 : null,
    loja: n.shopName || null, tipoLoja: Array.isArray(n.shopType) ? n.shopType : [],
  })).filter(o => o.nome && o.preco && o.link && o.foto && o.chave);
}

const BUSCA_LOJA_BOA = [1, 2, 4];   // 1 = loja oficial (Shopee Mall); 2 e 4 = loja indicada
/**
 * Passa na busca? É a regra de loja confiável do grupo (lojaConfiavel, com os números padrão) e mais uma exigência:
 * aqui o anúncio precisa TER nota e vendas na resposta, porque a página promete "nota 4,5 ou mais e pelo menos
 * 50 vendas; de R$ 1.000 para cima, só loja oficial ou indicada". Os números são fixos: são os que a página diz.
 */
export function buscaPassa(o) {
  if (!o || !(Number(o.nota) >= 4.5) || !(Number(o.vendas) >= 50)) return false;
  return !(Number(o.preco) >= 1000) || (o.tipoLoja || []).some(t => BUSCA_LOJA_BOA.includes(Number(t)));
}

// ---------------------------------------------------------------------------------------------------------------
// A ORDEM DOS RESULTADOS. A Shopee devolve, para "ps5", o console no meio de grip, suporte e capa; para "notebook",
// mochila e teclado; para "air fryer", forma de silicone. As contas abaixo saíram de nomes reais lidos em
// 23/12/2026 (os casos estão na bateria) e separam três grupos: 0 = o produto buscado, 1 = acessório dele ou outro
// produto que cita o termo, 2 = anúncio que nem traz o termo no nome.
// ---------------------------------------------------------------------------------------------------------------
const buscaSemAcento = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const buscaPalavras = (t) => buscaSemAcento(t).split(/[^a-z0-9]+/).filter(Boolean);
const buscaIgual = (a, b) => a === b || a === b + 's' || b === a + 's' || a === b + 'es' || b === a + 'es';

// Palavras do termo que não dizem qual é o produto ("capa para iphone" procura por "capa" e "iphone").
const BUSCA_VAZIAS = ['de', 'da', 'do', 'das', 'dos', 'para', 'pra', 'p', 'com', 'sem', 'e', 'em', 'a', 'o', 'as', 'os', 'um', 'uma', 'no', 'na'];
// Antes do termo, uma destas diz que o anúncio é PARA o produto ("Forma de silicone para air fryer").
const BUSCA_PARA = ['para', 'pra', 'p', 'compativel', 'compativeis'];
// Nome de acessório ou de peça. Abrindo o nome, antes do termo ("Capa iPhone 13", "Suporte PS5", "Mochila Notebook"),
// o anúncio é do acessório. Palavra que está no termo não conta: quem busca "capa iphone 13" quer a capa.
const BUSCA_ACESSORIOS = ['capa', 'capinha', 'case', 'pelicula', 'suporte', 'cabo', 'carregador', 'pulseira', 'grip', 'tampa', 'botao',
  'resistencia', 'adesivo', 'etiqueta', 'mochila', 'bolsa', 'maleta', 'teclado', 'mouse', 'mousepad', 'adaptador', 'extensao', 'forma',
  'forminha', 'forro', 'tapete', 'papel', 'refil', 'filtro', 'protetor', 'protetora', 'skin', 'controle', 'base', 'cooler', 'fonte',
  'bateria', 'tela', 'display', 'vidro', 'lente', 'peca', 'reposicao', 'chave', 'borrifador', 'assadeira', 'cesto', 'grelha', 'enfeite',
  'decoracao', 'logo', 'brinquedo', 'miniatura', 'chaveiro', 'estojo', 'alca', 'correia'];
// Logo depois do termo, só os que quase nunca descrevem o próprio produto ("iPhone 13 Capa Silicone").
const BUSCA_COLADOS = ['capa', 'capinha', 'pelicula', 'suporte', 'pulseira', 'cabo', 'grip', 'adesivo', 'skin', 'forma'];

/**
 * Onde a palavra p está no nome: do começo de uma palavra ao fim de uma palavra, mesmo que o anúncio escreva junto
 * ou separado ("airfryer", "smart watch", "1 tb") ou no plural. n = { s: as palavras do nome coladas, ini: posição
 * em s onde uma palavra começa → índice dela, fim: posição onde termina → índice }. Volta [primeira, última] ou null.
 * "airpods" não é "air" e "microfone" não é "fone": o pedaço tem que começar e terminar em palavra.
 */
function buscaAcha(n, p) {
  for (let i = n.s.indexOf(p); i >= 0; i = n.s.indexOf(p, i + 1)) {
    if (!n.ini.has(i)) continue;
    const f = i + p.length;
    for (const sobra of ['', 's', 'es']) if (n.fim.has(f + sobra.length) && n.s.startsWith(sobra, f)) return [n.ini.get(i), n.fim.get(f + sobra.length)];
  }
  return null;
}

/**
 * O que o nome do anúncio diz sobre o termo buscado: tem = traz o termo (a frase inteira ou todas as palavras, em
 * qualquer ordem); acessorio = traz, mas é acessório ou outro produto: antes do termo aparece "para" ("Capa para
 * iPhone 13") ou um nome de acessório ("Suporte PS5"), ou logo depois dele vem um ("iPhone 13 Capa Silicone").
 */
export function buscaNoNome(nome, termo) {
  const pal = buscaPalavras(nome), t = buscaPalavras(termo);
  const uteis = t.filter(p => !BUSCA_VAZIAS.includes(p)), alvo = uteis.length ? uteis : t;
  if (!pal.length || !alvo.length) return { tem: false, acessorio: false };
  const n = { s: pal.join(''), ini: new Map(), fim: new Map() };
  let pos = 0;
  pal.forEach((p, i) => { n.ini.set(pos, i); pos += p.length; n.fim.set(pos, i); });
  const acha = (p) => buscaAcha(n, p) || (p.length > 3 && p.endsWith('s') ? buscaAcha(n, p.slice(0, -1)) : null);
  const frase = acha(alvo.join(''));
  const partes = frase ? [frase] : alvo.map(acha);
  if (partes.some(x => !x)) return { tem: false, acessorio: false };
  const comeco = Math.min(...partes.map(x => x[0]));
  const doTermo = (w) => t.some(p => buscaIgual(p, w));
  const eAcessorio = (w, lista) => !doTermo(w) && lista.some(a => buscaIgual(a, w));
  const acessorio = pal.slice(0, comeco).some(w => (BUSCA_PARA.includes(w) && !t.includes(w)) || eAcessorio(w, BUSCA_ACESSORIOS))
    || (!!frase && frase[1] + 1 < pal.length && eAcessorio(pal[frase[1] + 1], BUSCA_COLADOS));
  return { tem: true, acessorio };
}

/**
 * Junta as duas listas da Shopee, aplica a regra de loja confiável, tira repetido e ordena para a tela.
 * listas = [parecidos, vendidos]. Volta { achados, itens } com no máximo `max` itens; em cada item, outro = true
 * marca o que não é o produto buscado (acessório ou parecido), que a tela mostra depois.
 * - O mesmo anúncio nas duas listas conta uma vez; o mesmo nome anunciado várias vezes fica só no mais vendido.
 * - Grupo 0, o produto, pelos mais vendidos; depois o grupo 1, também pelos mais vendidos.
 * - Preço como segunda pista: numa busca cheia de acessório (30% ou mais), o "produto" que custa muito menos que
 *   os outros (um salto de 4 vezes ou mais no preço) é acessório que o nome não entregou, e desce para o grupo 1.
 * - Sem o termo no nome (grupo 2) só entra o que veio da lista de parecidos, na ordem da Shopee, e só quando os
 *   grupos 0 e 1 somam menos de 8 (busca por assunto, como "presente dia das mães"). A lista de mais vendidos traz
 *   muita coisa sem relação com o termo: dela, anúncio sem o termo no nome fica de fora.
 */
export function buscaItens(listas, termo, max = 24) {
  const vistos = new Set(), porNome = new Map(), info = new Map();
  let ordem = 0;
  for (const [lista, daBusca] of [[listas[0], true], [listas[1], false]]) for (const o of (lista || [])) {
    if (!o || vistos.has(o.chave)) continue;
    vistos.add(o.chave);
    if (!buscaPassa(o)) continue;
    info.set(o, { daBusca, ordem: ordem++ });
    const k = buscaPalavras(o.nome).join('').slice(0, 48);
    const ja = porNome.get(k);
    if (!ja || o.vendas > ja.vendas) porNome.set(k, o);
  }
  const grupo = new Map();
  for (const o of porNome.values()) {
    const a = buscaNoNome(o.nome, termo);
    if (a.tem) grupo.set(o, a.acessorio ? 1 : 0);
    else if (info.get(o).daBusca) grupo.set(o, 2);
  }
  const g0 = [...grupo.keys()].filter(o => grupo.get(o) === 0), acessorios = [...grupo.values()].filter(g => g === 1).length;
  if (g0.length >= 2 && acessorios >= 0.3 * (g0.length + acessorios)) {
    const p = g0.map(o => o.preco).sort((a, b) => a - b);
    let salto = 4, corte = 0;
    for (let i = 1; i < p.length; i++) if (p[i] / p[i - 1] >= salto) { salto = p[i] / p[i - 1]; corte = p[i]; }
    for (const o of g0) if (o.preco < corte) grupo.set(o, 1);
  }
  const comTermo = [...grupo.keys()].filter(o => grupo.get(o) < 2);
  const escolhidos = comTermo.length >= 8 ? comTermo : [...grupo.keys()];
  escolhidos.sort((a, b) => (grupo.get(a) - grupo.get(b))
    || (grupo.get(a) === 2 ? info.get(a).ordem - info.get(b).ordem : (b.vendas - a.vendas) || (a.preco - b.preco)));
  const tipos = (o) => (o.tipoLoja || []).map(Number);
  return {
    achados: vistos.size,
    itens: escolhidos.slice(0, max).map(o => ({
      nome: o.nome.slice(0, 140),
      preco: Math.round(o.preco * 100) / 100,
      precoMax: o.precoMax && o.precoMax > o.preco * 1.005 ? Math.round(o.precoMax * 100) / 100 : null,
      nota: Math.round(o.nota * 10) / 10,
      vendas: Math.round(o.vendas),
      selo: tipos(o).includes(1) ? 'oficial' : (tipos(o).some(t => t === 2 || t === 4) ? 'indicada' : null),
      foto: o.foto, link: o.link,
      outro: grupo.get(o) > 0,
    })),
  };
}

/** O pedaço da loja no link da Magalu: MAGALU_LOJA vale com ou sem "magazine" na frente (igual a lojaMagalu). */
export function buscaLojaMagalu(loja) {
  const l = String(loja || '').trim().replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!l) return '';
  return l.startsWith('magazine') ? l : `magazine${l}`;
}

/**
 * O link de busca de cada loja, com a etiqueta de afiliado, e o lugar do termo marcado: {h} (palavras unidas
 * por hífen) no Mercado Livre, {m} (unidas por +) na Amazon e na Magalu. A função do Pages troca a marca pelo
 * termo. Loja sem a variável no n8n fica de fora.
 */
export function buscaModelos(env) {
  const e = env || {}, m = {};
  const etiqueta = String(e.ML_ETIQUETA || '').trim(), tool = String(e.ML_MATT_TOOL || '').trim();
  if (etiqueta && tool) m.mercadolivre = `https://lista.mercadolivre.com.br/{h}?matt_word=${encodeURIComponent(etiqueta)}&matt_tool=${encodeURIComponent(tool)}`;
  const tag = String(e.AMAZON_TAG || '').trim();
  if (tag) m.amazon = `https://www.amazon.com.br/s?k={m}&tag=${encodeURIComponent(tag)}`;
  const loja = buscaLojaMagalu(e.MAGALU_LOJA);
  if (loja) m.magalu = `https://www.magazinevoce.com.br/${encodeURIComponent(loja)}/busca/{m}/`;
  return m;
}

/**
 * Pode chamar a Shopee agora? A cota da API (2000 chamadas por hora, pela documentação) é a mesma do garimpo do
 * grupo, então a busca tem um teto próprio, bem abaixo: cfg.porHora (900) e cfg.porDia (8000) chamadas, e uma
 * pausa quando a Shopee avisa que passou do limite. Conta em mem (a memória do fluxo). Com muita busca ao mesmo
 * tempo a conta fica para menos (cada execução lê a memória no começo e grava no fim): é um freio grosso, não um
 * contador exato. O freio fino fica na função do Pages, que limita as buscas novas por minuto e por hora.
 */
export function buscaTemCota(mem, agora, cfg = {}) {
  const hora = Math.floor(agora / 3600000), dia = Math.floor((agora - 3 * 3600000) / 86400000);
  if (mem.hora !== hora) { mem.hora = hora; mem.naHora = 0; }
  if (mem.dia !== dia) { mem.dia = dia; mem.noDia = 0; }
  if (mem.pausaAte && agora < mem.pausaAte) return false;
  return (mem.naHora || 0) < (cfg.porHora || 900) && (mem.noDia || 0) < (cfg.porDia || 8000);
}

const buscaEsperar = (ms) => new Promise((ok) => (typeof setTimeout === 'function' && ms > 0 ? setTimeout(ok, ms) : ok()));

/**
 * Uma lista da Shopee, insistindo. A API devolve "System Error" em rajadas de 1 a 5 segundos (medido em
 * 23/12/2026: o erro volta em 0,2 s, a resposta boa leva de 3 a 5 s, e as duas ordens erram e acertam juntas).
 * Pedir de novo logo depois funciona, então a consulta repete com uma pausa curta até dar certo, até acabarem as
 * tentativas ou até passar de cfg.corte, o ponto em que uma resposta boa já não chegaria dentro do prazo.
 * Volta { lista } ou { motivo }.
 */
async function buscaConsulta(termo, ordem, rede, mem, cfg) {
  const corpo = buscaCorpoShopee(termo, ordem, cfg.limite || 40);
  for (let i = 0; i < cfg.tentativas; i++) {
    if (i) await cfg.esperar(cfg.pausaMs);
    const agora = cfg.relogio();
    if (agora > cfg.corte) break;
    if (!buscaTemCota(mem, agora, cfg)) return { motivo: 'limite' };
    mem.naHora = (mem.naHora || 0) + 1; mem.noDia = (mem.noDia || 0) + 1;
    try {
      let r = await rede.http({ method: 'POST', url: BUSCA_SHOPEE, json: false, timeout: Math.max(1000, Math.min(6500, cfg.fim - agora)),
        headers: { Authorization: buscaAssinatura(rede.appId, rede.secret, corpo), 'Content-Type': 'application/json' }, body: corpo });
      if (typeof r === 'string') r = JSON.parse(r);
      if (r && r.data && r.data.productOfferV2 && Array.isArray(r.data.productOfferV2.nodes)) return { lista: buscaLerShopee(r) };
      const erro = String((r && r.errors && r.errors[0] && r.errors[0].message) || '');
      if (/\b10030\b|limit|too many|frequen/i.test(erro)) { mem.pausaAte = agora + 10 * 60000; return { motivo: 'limite' }; }
      // credencial recusada (1002x) ou conta barrada (1003x): insistir não muda a resposta
      if (/\b100[23]\d\b/.test(erro)) break;
    } catch (e) { /* rede ou resposta torta: tenta de novo dentro do prazo */ }
  }
  return { motivo: 'sem_resposta' };
}

/**
 * A resposta da busca para a função do Pages. rede = { http, appId, secret }; cfg = { mem, env, relogio, esperar,
 * prazoMs, corteMs, pausaMs, tentativas, porHora, porDia }. Nunca estoura: sem Shopee, shopee.ok vem false e os
 * modelos das outras lojas vão do mesmo jeito, para os botões continuarem valendo.
 * As duas ordens saem ao mesmo tempo e as duas fazem falta: "parecidos" traz o produto certo (o console, o
 * notebook), "mais vendidos" traz o que mais passa na regra (a air fryer de loja oficial). Com só uma delas,
 * shopee.parcial vem true e a função do Pages guarda a resposta por menos tempo.
 */
export async function buscaNoSite(q, rede, cfg = {}) {
  const termo = buscaTermo(q);
  if (!termo) return { ok: false, motivo: 'termo' };
  const relogio = cfg.relogio || (() => Date.now());
  const inicio = relogio();
  const mem = cfg.mem || {};
  const base = { ok: true, termo, modelos: buscaModelos(cfg.env), visto: new Date(inicio).toISOString() };
  const sem = (motivo) => ({ ...base, shopee: { ok: false, motivo, achados: 0, itens: [] } });
  if (!rede || !rede.appId || !rede.secret) return sem('sem_resposta');
  const c = { ...cfg, relogio, esperar: cfg.esperar || buscaEsperar, fim: inicio + (cfg.prazoMs || 10500), corte: inicio + (cfg.corteMs || 6000),
    pausaMs: cfg.pausaMs == null ? 600 : cfg.pausaMs, tentativas: cfg.tentativas || 8, porHora: cfg.porHora || 900, porDia: cfg.porDia || 8000 };
  if (!buscaTemCota(mem, inicio, c)) return sem('limite');
  // Com mais da metade do teto da hora gasto, insiste menos: a busca cede bem antes de chegar na cota do garimpo.
  if ((mem.naHora || 0) > c.porHora / 2) c.tentativas = Math.min(c.tentativas, 3);
  const [vendidos, parecidos] = await Promise.all([buscaConsulta(termo, 2, rede, mem, c), buscaConsulta(termo, 1, rede, mem, c)]);
  if (!vendidos.lista && !parecidos.lista) return sem(vendidos.motivo === 'limite' || parecidos.motivo === 'limite' ? 'limite' : 'sem_resposta');
  return { ...base, shopee: { ok: true, parcial: !(vendidos.lista && parecidos.lista), ...buscaItens([parecidos.lista, vendidos.lista], termo, cfg.max || 24) } };
}
