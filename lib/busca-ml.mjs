// Mais vendidos do Mercado Livre na busca do site (23/12/2026). A página /buscar pergunta à função do Cloudflare
// Pages (site/functions/api/busca.js, modo so=ml), e ela pergunta ao fluxo 12 do n8n com a mesma chave da busca.
// Aqui fica o que o fluxo decide: a categoria do termo, a lista de mais vendidos dela e o link com a etiqueta.
//
// A API do Mercado Livre não entrega preço de produto do catálogo ao nosso acesso (28 de 28 sem preço, medido em
// 23/12/2026) nem a busca do site. O que ela entrega: a categoria provável de um termo, os 20 mais vendidos de uma
// categoria, e nome e fotos de cada produto. Por isso o bloco não tem preço, e a tela diz que a lista é dele.
//
// O termo, a chave e o link de afiliado são os da busca (lib/busca-site.mjs): o nó do fluxo 12 leva
// esta lib inteira e só essas funções da outra (marca LIB:busca-site:... no arquivo do SDK).
import cryptoMl from 'node:crypto';
import { buscaTermo, buscaModelos } from './busca-site.mjs';

const ML_API = 'https://api.mercadolibre.com';
const ML_TOKEN = 'https://n8n-production-4226.up.railway.app/webhook/ml-token';
const ML_MAX_ITENS = 10;
// Menos que isso não é lista: a categoria não vira botão e o bloco não aparece.
const ML_MIN_ITENS = 4;
// Lê a lista inteira da categoria (até 20) para pôr na frente os que têm no nome o que a pessoa digitou.
const ML_PEDIDOS = 20;
// Quantos palpites de categoria do Mercado Livre são avaliados.
const ML_CANDIDATAS = 4;
// A busca de produtos só ajuda a escolher a categoria: não vale esperar muito por ela.
const ML_ESPERA_VOTO = 2500;
// Ela é a única que o Mercado Livre recusa de vez em quando (429, na hora): uma segunda chance depois desta pausa.
const ML_PAUSA_VOTO = 500;
const mlPausa = (ms) => new Promise(ok => (typeof setTimeout === 'function' ? setTimeout(ok, ms) : ok()));

/** Qual das até 3 categorias do termo: 0, 1 ou 2. Sem nada, 0; qualquer outra coisa, null (nunca um id de fora). */
export function mlIndice(c) {
  const t = String(c == null ? '' : c).trim();
  return t === '' ? 0 : (/^[012]$/.test(t) ? Number(t) : null);
}

/** Texto do Mercado Livre como vai para a tela: sem traço longo, sem espaço sobrando e cortado. */
export function mlTexto(t, max) {
  const limpo = String(t == null ? '' : t).replace(/[\u2012-\u2015]/g, ' - ').replace(/\s+/g, ' ').trim();
  return [...limpo].slice(0, max).join('').trim();
}

/** O texto em palavras para comparar: sem acento, sem maiúscula, sem plural e com a medida junta ("1 TB" vira "1tb"). */
export function mlPalavras(t) {
  const limpo = String(t == null ? '' : t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/(\d)\s+(tb|gb|mb|ml|l|kg|g|w|v|hz|cm|mm)\b/g, '$1$2');
  return (limpo.match(/[a-z0-9]+/g) || []).filter(p => !/^(a|o|as|os|e|de|da|do|das|dos|para|com|em)$/.test(p)).map(p => {
    if (p.length < 3 || /\d/.test(p)) return p;
    const um = p.replace(/(oes|aes)$/, 'ao').replace(/ns$/, 'm').replace(/([aeo])is$/, '$1l').replace(/s$/, '');
    // "ventiladores" e "ventilador", "torres" e "torre": sem o "e" do fim, os dois lados ficam iguais
    return um.length > 3 ? um.replace(/e$/, '') : um;
  });
}

/**
 * A resposta de domain_discovery em até 4 categorias { id, nome, dominio }, na ordem do Mercado Livre, sem repetir.
 * O nome é o do domínio ("Air fryers"): o da categoria é só o último nível dela e, sozinho, não diz nada ("De Ar").
 */
export function mlCategorias(resposta) {
  const saida = [];
  for (const d of (Array.isArray(resposta) ? resposta : [])) {
    const id = String((d && d.category_id) || ''), nome = mlTexto(d && (d.domain_name || d.category_name), 60);
    if (!/^MLB\d+$/.test(id) || !nome || saida.some(x => x.id === id || x.nome === nome)) continue;
    saida.push({ id, nome, dominio: String(d.domain_id || '') });
  }
  return saida.slice(0, ML_CANDIDATAS);
}

/**
 * As categorias da mais provável para a menos. O primeiro palpite do Mercado Livre erra em termo comum ("notebook" dá
 * cadernos), então cada uma ganha nota: 1 ponto por resultado da busca de produtos que é dela (0 a 20), mais 10 se o
 * nome começa com a palavra principal do termo, mais 5 se o nome é o próprio termo ("Ventiladores" passa na frente de
 * "Ventiladores portáteis"). Empate fica na ordem do Mercado Livre. busca = resposta de /products/search, ou null
 * (falhou: ninguém ganha voto). Os produtos dela só votam, nunca aparecem.
 *
 * Quando a busca responde, palpite sem voto e sem nenhuma palavra do termo no nome sai: "panela de pressão" trazia um
 * botão "Açúcar", e termo sem sentido trazia luminárias (melhor sem bloco).
 */
export function mlEscolher(termo, categorias, busca) {
  const votos = busca && Array.isArray(busca.results) ? busca.results : null;
  const pedido = mlPalavras(termo);
  const saida = [];
  for (const x of categorias) {
    const nome = mlPalavras(x.nome);
    const nota = (votos && x.dominio ? votos.filter(v => v && v.domain_id === x.dominio).length : 0)
      + (pedido.length && nome[0] === pedido[0] ? 10 : 0) + (pedido.length && nome.join(' ') === pedido.join(' ') ? 5 : 0);
    if (!votos || nota || nome.some(p => pedido.includes(p))) saida.push({ ...x, nota });
  }
  return saida.sort((a, b) => b.nota - a.nota);
}

/** Primeiro os itens que têm no nome mais palavras do termo; empate fica na ordem do ranking. */
export function mlOrdenar(termo, itens) {
  const pedido = [...new Set(mlPalavras(termo))];
  const achadas = new Map(itens.map(i => { const nome = new Set(mlPalavras(i.nome)); return [i, pedido.filter(p => nome.has(p)).length]; }));
  return [...itens].sort((a, b) => achadas.get(b) - achadas.get(a));
}

/** Os ids da lista de mais vendidos, na ordem dela: só produto de catálogo (PRODUCT), só MLB com números. */
export function mlRanking(resposta) {
  const lista = resposta && Array.isArray(resposta.content) ? resposta.content : [];
  const ids = lista.filter(x => x && x.type === 'PRODUCT' && /^MLB\d+$/.test(String(x.id))).map(x => String(x.id));
  return [...new Set(ids)];
}

/** A primeira foto do produto, sempre em https; fora do endereço de fotos do Mercado Livre, null. */
export function mlFoto(produto) {
  for (const f of ((produto && Array.isArray(produto.pictures)) ? produto.pictures : [])) {
    const u = String((f && (f.secure_url || f.url)) || '').replace(/^http:/i, 'https:');
    if (/^https:\/\/http2\.mlstatic\.com\/[^\s"'<>\\]+$/.test(u)) return u;
  }
  return null;
}

/**
 * A página do produto no Mercado Livre com a etiqueta de afiliado. A etiqueta sai do mesmo modelo que monta o botão
 * do Mercado Livre da busca (buscaModelos): aqui só muda o endereço. Sem etiqueta no n8n, null, como o botão.
 */
export function mlLink(id, env) {
  const modelo = buscaModelos(env).mercadolivre;
  if (!modelo || !/^MLB\d+$/.test(String(id))) return null;
  return `https://www.mercadolivre.com.br/p/${id}${modelo.slice(modelo.indexOf('?'))}`;
}

/** O produto da API como um item da tela; null se faltar nome, foto ou link. */
export function mlItem(id, produto, env) {
  const nome = mlTexto(produto && produto.name, 140), foto = mlFoto(produto), link = mlLink(id, env);
  return nome && foto && link ? { id, nome, foto, link } : null;
}

/** O acesso à API do Mercado Livre, pedido ao fluxo 04 (igual a mlCatalogo de lib/ofertas.mjs). Falhou, null. */
async function mlAcesso(rede, env, timeout) {
  if (!cryptoMl || !env.ML_SECRET) return null;
  try {
    const t = await rede.http({ method: 'GET', url: env.ML_TOKEN_URL || ML_TOKEN, json: true, timeout,
      headers: { 'x-chave': cryptoMl.createHash('sha256').update('ml-token:' + env.ML_SECRET).digest('hex') } });
    return (t && t.token) || null;
  } catch (e) { return null; }
}

/**
 * A resposta para a função do Pages. rede = { http }; cfg = { env, relogio, prazoMs }. Nunca estoura e nunca conta
 * detalhe de dentro. Deu certo: { ok: true, termo, categorias: [{ nome }], escolhida, itens, visto }. Não deu:
 * { ok: false, motivo }, com motivo termo, categoria, desligada, vazio (o Mercado Livre respondeu, mas não há lista)
 * ou sem_resposta.
 * Sem o voto da busca de produtos vem só a primeira categoria, com provisoria: true: a ordem pode ser outra na próxima
 * consulta, e um botão levaria à categoria errada.
 * BUSCA_SITE_LIGADO=nao desliga este bloco junto com a lista da Shopee; BUSCA_ML_LIGADO=nao desliga só ele.
 */
export async function mlMaisVendidos(q, c, rede, cfg = {}) {
  const nao = (motivo) => ({ ok: false, motivo });
  const env = cfg.env || {}, relogio = cfg.relogio || (() => Date.now());
  const termo = buscaTermo(q), escolhida = mlIndice(c);
  if (!termo) return nao('termo');
  if (escolhida === null) return nao('categoria');
  const desligado = (v) => String(v || '').trim().toLowerCase() === 'nao';
  if (desligado(env.BUSCA_SITE_LIGADO) || desligado(env.BUSCA_ML_LIGADO)) return nao('desligada');
  // sem etiqueta de afiliado o bloco não sai, como o botão da loja
  if (!mlLink('MLB1', env)) return nao('sem_resposta');

  const inicio = relogio(), fim = inicio + (cfg.prazoMs || 8000);
  const tempo = () => Math.min(4000, fim - relogio());
  if (!rede || typeof rede.http !== 'function') return nao('sem_resposta');
  const token = await mlAcesso(rede, env, tempo());
  if (!token) return nao('sem_resposta');
  /** O JSON da API, ou null: erro, resposta torta ou prazo esgotado (aí nem chama). 404 vem como { vazio: true }. */
  const api = async (caminho, espera = 4000) => {
    const timeout = Math.min(espera, tempo());
    if (timeout < 300) return null;
    try {
      const r = await rede.http({ method: 'GET', url: ML_API + caminho, json: false, returnFullResponse: true, ignoreHttpStatusErrors: true,
        timeout, headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } });
      if (r.statusCode === 404) return { vazio: true };
      if (r.statusCode !== 200) return null;
      return typeof r.body === 'string' ? JSON.parse(r.body) : r.body;
    } catch (e) { return null; }
  };

  const q1 = encodeURIComponent(termo);
  const votar = () => api(`/products/search?status=active&site_id=MLB&limit=20&q=${q1}`, ML_ESPERA_VOTO);
  const [achadas, primeira] = await Promise.all([api(`/sites/MLB/domain_discovery/search?limit=8&q=${q1}`), votar()]);
  if (!achadas) return nao('sem_resposta');
  let busca = primeira;
  if (!busca && relogio() - inicio < 1500) {
    await (cfg.pausa || mlPausa)(ML_PAUSA_VOTO);
    busca = await votar();
  }
  const votou = !!(busca && Array.isArray(busca.results));
  const candidatas = mlEscolher(termo, mlCategorias(achadas), busca);
  const rankings = await Promise.all(candidatas.map(x => api(`/highlights/MLB/category/${x.id}`)));
  // o ensaio do fluxo 12 mostra as notas; na resposta para o site elas não vão
  if (cfg.anotar) cfg.anotar({ votou, candidatas: candidatas.map((x, i) => ({ nome: x.nome, nota: x.nota, ranking: rankings[i] ? mlRanking(rankings[i]).length : null })) });
  const categorias = candidatas.map((x, i) => ({ nome: x.nome, ids: mlRanking(rankings[i]) })).filter(x => x.ids.length >= ML_MIN_ITENS).slice(0, votou ? 3 : 1);
  if (!categorias.length) return nao(rankings.some(r => !r) ? 'sem_resposta' : 'vazio');
  if (!categorias[escolhida]) return nao('categoria');
  const ids = categorias[escolhida].ids.slice(0, ML_PEDIDOS);
  const produtos = await Promise.all(ids.map(id => api(`/products/${id}`)));
  const itens = mlOrdenar(termo, ids.map((id, i) => mlItem(id, produtos[i], env)).filter(Boolean)).slice(0, ML_MAX_ITENS);
  if (itens.length < ML_MIN_ITENS) return nao(produtos.some(Boolean) ? 'vazio' : 'sem_resposta');
  return { ok: true, termo, categorias: categorias.map(x => ({ nome: x.nome })), escolhida, itens, visto: new Date(inicio).toISOString(), ...(votou ? {} : { provisoria: true }) };
}
