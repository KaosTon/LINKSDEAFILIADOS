import { workflow, node, trigger } from '@n8n/workflow-sdk';

/* BLOG: produtos de verdade para post de lista (manual, 30/11/2026)
 *
 * Lê do Mercado Livre o ranking oficial de mais vendidos de uma categoria (API /highlights, a mesma lista da
 * página "Mais vendidos"), a ficha de catálogo de cada produto (nome, foto, atributos) e, com ENCURTAR = true,
 * gera o link com a sua etiqueta (ML_ETIQUETA e ML_MATT_TOOL) e o encurta no encurtador, com utm_campaign do post,
 * para os cliques do blog contarem separados dos do grupo. Devolve só o link curto: a etiqueta não sai na
 * execução. Não posta nada. Troque CATEGORIA, TOPO, CAMPANHA e ENCURTAR no nó e rode na mão. SO_IDS (23/12/2026):
 * lista de ids que ganham link curto quando ENCURTAR = true; vazia, encurta todos. CONFERIR (23/12/2026): lista de
 * ids de catálogo; preenchida, o fluxo deixa o ranking de lado e lê só eles (campo situacao: "active" quando o
 * produto segue no catálogo), para rever os links de um post já publicado. Nesse modo, "posicao" é só a ordem da
 * lista, não a do ranking. Estoque e número de anúncios a API não libera para este aplicativo (403 em 23/12/2026):
 * a prova de que vende é estar no ranking do dia. O campo fotos traz até 8 fotos do anúncio.
 */
const mao = trigger({
  type: 'n8n-nodes-base.manualTrigger', version: 1,
  config: { name: 'Rodar na mão', position: [0, 0] }, output: [{}]
});

const busca = node({
  type: 'n8n-nodes-base.code', version: 2,
  config: { name: 'Mais vendidos', position: [240, 0],
    parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: [
"const CATEGORIA = 'MLB1055';   // Celulares e Smartphones",
"const TOPO = 10;",
"const CAMPANHA = 'blog-celulares-mais-vendidos';",
"const ENCURTAR = false;",
"const SO_IDS = [];   // com ENCURTAR = true, so estes ids ganham link curto; vazia = todos",
"const CONFERIR = [];   // ids de catalogo (MLB...): em vez do ranking, le so estes (situacao no catalogo, fotos, ficha)",
"const crypto = require('crypto');",
"const env = $env;",
"if (!env.ML_SECRET) return [{ json: { erro: 'falta ML_SECRET' } }];",
"const t = await this.helpers.httpRequest({ method: 'GET', url: env.ML_TOKEN_URL || 'https://n8n-production-4226.up.railway.app/webhook/ml-token',",
"  headers: { 'x-chave': crypto.createHash('sha256').update('ml-token:' + env.ML_SECRET).digest('hex') }, json: true, timeout: 10000 });",
"const tok = t && t.token;",
"if (!tok) return [{ json: { erro: 'sem token do ML' } }];",
"const api = async (p) => {",
"  const r = await this.helpers.httpRequest({ method: 'GET', url: 'https://api.mercadolibre.com' + p, json: false, returnFullResponse: true,",
"    ignoreHttpStatusErrors: true, timeout: 15000, headers: { Authorization: 'Bearer ' + tok, Accept: 'application/json' } });",
"  let b = r.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) {} }",
"  return { status: r.statusCode, body: b };",
"};",
"let lista;",
"if (CONFERIR.length) lista = CONFERIR.map((id, i) => ({ id, type: 'PRODUCT', position: i + 1 }));",
"else {",
"  const h = await api('/highlights/MLB/category/' + CATEGORIA);",
"  if (h.status !== 200) return [{ json: { erro: 'highlights', status: h.status, corpo: JSON.stringify(h.body).slice(0, 300) } }];",
"  lista = (h.body.content || []).slice(0, TOPO);",
"}",
"const saida = [];",
"for (const e of lista) {",
"  const ehProduto = e.type === 'PRODUCT';",
"  const d = await api(ehProduto ? '/products/' + e.id : '/items/' + e.id);",
"  if (d.status !== 200) { saida.push({ json: { posicao: e.position, id: e.id, tipo: e.type, erro: d.status } }); continue; }",
"  const p = d.body;",
"  const atributos = {};",
"  for (const a of (p.attributes || [])) if (a.value_name) atributos[a.id] = a.value_name;",
"  const foto = ((p.pictures || [])[0] || {}).url || ((p.pictures || [])[0] || {}).secure_url || null;",
"  const pagina = ehProduto ? 'https://www.mercadolivre.com.br/p/' + e.id : String(p.permalink || '').split('?')[0];",
"  const bb = p.buy_box_winner || null;",
"  let curto = null;",
"  if (ENCURTAR && (!SO_IDS.length || SO_IDS.includes(e.id)) && env.ML_ETIQUETA && env.ML_MATT_TOOL && env.ENCURTADOR_URL && env.ENCURTADOR_SEGREDO) {",
"    const url = pagina + '?matt_word=' + encodeURIComponent(String(env.ML_ETIQUETA).trim()) + '&matt_tool=' + encodeURIComponent(String(env.ML_MATT_TOOL).trim()) + '&utm_campaign=' + CAMPANHA;",
"    const r = await this.helpers.httpRequest({ method: 'POST', url: String(env.ENCURTADOR_URL).replace(/\\/+$/, '') + '/api/encurtar', json: true, timeout: 15000,",
"      headers: { Authorization: 'Bearer ' + env.ENCURTADOR_SEGREDO, 'Content-Type': 'application/json' }, body: { url } });",
"    curto = r && r.curto || null;",
"  }",
"  const fotos = (p.pictures || []).slice(0, 8).map((f) => f.url || f.secure_url);   // para escolher a do card",
"  saida.push({ json: { posicao: e.position, id: e.id, tipo: e.type, nome: p.name || p.title, pagina, foto, fotos, situacao: p.status || null,",
"    preco_hoje: bb ? bb.price : (p.price || null), loja_oficial: bb ? !!bb.official_store_id : null, atributos, curto } });",
"}",
"return saida.length ? saida : [{ json: { erro: 'lista vazia' } }];"
].join('\n') } },
  output: [{ posicao: 1, nome: 'Celular', curto: null }]
});

export default workflow('ofertas-95-blog-produtos', '[Ofertas] 95 Blog: mais vendidos do ML com link (manual)')
  .add(mao.to(busca));
