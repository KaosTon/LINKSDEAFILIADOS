import { workflow, node, trigger } from '@n8n/workflow-sdk';

/* CUPONS DO SITE: a lista da página temdescontos.com.br/cupons/mercado-livre (21/12/2026)
 *
 * A cada 30 minutos junta os cupons do Mercado Livre ainda válidos: os do canal oficial de afiliados (guardados pelo
 * fluxo 01 no encurtador com tipo cupom, por até 10 dias) e os códigos que os canais públicos do Telegram
 * (GARIMPO_CANAIS, os mesmos do garimpo) postaram nas últimas 24h, com desconto e regra escritos.
 * O link do post do Telegram não vai para a página: o meli.la desses canais abre a vitrine de afiliado do próprio
 * canal. Cupom do canal oficial leva o link dele trocado pelo seu (ML_ETIQUETA e ML_MATT_TOOL), encurtado no
 * encurtador para contar o clique; os outros usam o botão geral (página de ofertas do ML com a sua etiqueta).
 * Manda a lista pronta para o encurtador (POST /api/cupons); a página do site lê o GET. Não posta nada no grupo.
 * CUPONS_SITE_LIGADO=nao desliga. Lógica em lib/cupons-ml.mjs (postsDoTelegram, lerCuponsTelegram, juntarCupons,
 * cupomParaSite); o nó não carrega a biblioteca do garimpo (lib/ofertas.mjs), para ficar pequeno.
 */

const relogio = trigger({
  type: 'n8n-nodes-base.scheduleTrigger', version: 1.2,
  config: { name: 'A cada 30 minutos', position: [0, 0],
    parameters: { rule: { interval: [{ field: 'minutes', minutesInterval: 30 }] } } },
  output: [{}]
});

const monta = node({
  type: 'n8n-nodes-base.code', version: 2,
  config: { name: 'Monta e guarda a lista', position: [240, 0],
    parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: [
"/*LIB:cupons-ml*/",
"const env = $env, agora = Date.now();",
"if (String(env.CUPONS_SITE_LIGADO || '').trim().toLowerCase() === 'nao') return [{ json: { ok: false, motivo: 'desligado' } }];",
"if (!env.ENCURTADOR_URL || !env.ENCURTADOR_SEGREDO) return [{ json: { ok: false, motivo: 'falta_variavel' } }];",
"const base = String(env.ENCURTADOR_URL).replace(/\\/+$/, '');",
"const auth = { Authorization: 'Bearer ' + env.ENCURTADOR_SEGREDO };",
"const UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36';",
"const pagina = async (u) => { const r = await this.helpers.httpRequest({ method: 'GET', url: u, returnFullResponse: true, ignoreHttpStatusErrors: true, json: false, timeout: 20000, headers: { 'User-Agent': UA, 'Accept-Language': 'pt-BR,pt;q=0.9' } });",
"  return r && r.statusCode === 200 && typeof r.body === 'string' ? r.body : ''; };",
"// Abre o link curto (bit.ly) do canal oficial até o ML, como no fluxo 09. Não abriu: o cupom fica sem link próprio.",
"const abre = async (u) => {",
"  let atual = u;",
"  for (let i = 0; i < 4 && atual && !/^https:\\/\\/([a-z0-9-]+\\.)*mercadolivre\\.com\\.br\\//i.test(atual); i++) {",
"    const r = await this.helpers.httpRequest({ method: 'GET', url: atual, disableFollowRedirect: true, returnFullResponse: true, ignoreHttpStatusErrors: true, timeout: 15000 });",
"    const d = r && r.headers && (r.headers.location || r.headers.Location);",
"    if (!d) break;",
"    atual = /^https?:/i.test(d) ? d : null;",
"  }",
"  return atual;",
"};",
"// Canal oficial: os posts de cupom dos últimos 10 dias (cupom que vale até o fim do mês continua na página).",
"let oficiais = [];",
"try {",
"  const r = await this.helpers.httpRequest({ method: 'GET', url: base + '/api/canal?tipo=cupom&horas=240', json: true, timeout: 15000, headers: auth });",
"  oficiais = (r && r.posts) || [];",
"} catch (e) { oficiais = []; }",
"// Telegram: a página pública de cada canal (t.me/s/canal), só o texto e a hora de cada post.",
"const canais = String(env.GARIMPO_CANAIS || 'promotop,pechinchou,fadadoscupons,cupomonline').split(/[\\s,;]+/).filter(Boolean);",
"const telegram = [];",
"for (const c of canais) {",
"  try { for (const p of postsDoTelegram(await pagina('https://t.me/s/' + encodeURIComponent(c)))) telegram.push(p); }",
"  catch (e) { /* canal fora do ar: segue com os outros */ }",
"}",
"const cupons = juntarCupons(oficiais, telegram, agora, { max: 30 });",
"// Link curto do encurtador para contar o clique; se o encurtador falhar, vai o link com a etiqueta.",
"const encurta = async (u) => {",
"  if (!u) return null;",
"  try { const r = await this.helpers.httpRequest({ method: 'POST', url: base + '/api/encurtar', json: true, timeout: 15000, headers: auth, body: { url: u } }); return (r && r.curto) || u; }",
"  catch (e) { return u; }",
"};",
"const saida = [];",
"for (const c of cupons) {",
"  let link = null;",
"  if (c.fonte === 'oficial' && c.link) {",
"    try { link = await encurta(linkMLComEtiqueta(await abre(c.link), env.ML_ETIQUETA, env.ML_MATT_TOOL)); } catch (e) { link = null; }",
"  }",
"  saida.push(cupomParaSite(c, link));",
"}",
"const geral = await encurta(linkMLComEtiqueta('https://www.mercadolivre.com.br/ofertas', env.ML_ETIQUETA, env.ML_MATT_TOOL));",
"let ok = false, erro = null;",
"try {",
"  const r = await this.helpers.httpRequest({ method: 'POST', url: base + '/api/cupons', json: true, timeout: 15000, headers: auth, body: { cupons: saida, geral } });",
"  ok = !!(r && r.ok);",
"} catch (e) { erro = String((e && e.message) || e).split(String(env.ENCURTADOR_SEGREDO)).join('***').slice(0, 120); }",
"// Na execução só fica o resumo: código, desconto, de onde veio e se tem link (nada de etiqueta nem senha).",
"return [{ json: { ok, erro, postsOficiais: oficiais.length, postsTelegram: telegram.length, temBotaoGeral: !!geral,",
"  cupons: saida.map(c => c.codigo + ' ' + c.desconto + ' (' + c.fonte + (c.link ? ', com link' : '') + ')') } }];"
].join('\n') } },
  output: [{ ok: true, cupons: ['TESTE 10% OFF (telegram)'] }]
});

export default workflow('ofertas-10-cupons-site', '[Ofertas] 10 Cupons do site (lista da página, a cada 30 min)')
  .add(relogio.to(monta));
