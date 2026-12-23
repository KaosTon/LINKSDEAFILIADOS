import { workflow, node, trigger } from '@n8n/workflow-sdk';

/* MAIS VENDIDOS DO MERCADO LIVRE NA BUSCA DO SITE: o bloco da página /buscar com foto e nome, sem preço
 *
 * Quem chama é só a função do Cloudflare Pages (site/functions/api/busca.js, modo so=ml), em
 * GET /webhook/busca-ml?q=termo&c=0, com o cabeçalho x-chave. A chave é a mesma da busca (BUSCA_CHAVE, no
 * Cloudflare): aqui fica só o sha256 dela, igual ao fluxo 11. Trocar a chave: trocar o HASH nos dois fluxos,
 * compilar e publicar os dois.
 *
 * O que faz: pede ao Mercado Livre os palpites de categoria do termo e, ao mesmo tempo, a busca de produtos do
 * catálogo, que só serve de voto (nada dela aparece). Dá nota a até 4 categorias, tira a que não tem nada a ver com o
 * termo, lê o ranking das que ficam e guarda até 3 com pelo menos 4 produtos. Da escolhida por c (0, 1 ou 2: posição
 * nessa lista, nunca um id vindo de fora) lê até 20 produtos e põe na frente os que têm no nome o que a pessoa digitou.
 * Devolve até 10, com o link da página do produto e a etiqueta de afiliado (ML_ETIQUETA e ML_MATT_TOOL, as mesmas do
 * botão da busca). Só entra produto de catálogo. A API não entrega preço ao nosso acesso, então não vai preço.
 *
 * O acesso à API é o do fluxo 04 (webhook ml-token, com ML_SECRET). Nada novo para configurar.
 * BUSCA_SITE_LIGADO=nao desliga este bloco junto com a lista da Shopee; BUSCA_ML_LIGADO=nao (opcional) desliga só ele.
 * Não posta nada, não usa memória e não guarda o que foi buscado: execução que deu certo não fica no n8n (AJUSTES).
 * A resposta fica guardada por 1 hora no Cloudflare (o Mercado Livre pede atualização de 6 em 6 horas no máximo).
 *
 * "Rodar na mão" é o ensaio: busca os termos de ENSAIO sem pedir chave e mostra o resumo de cada um, mais a impressão
 * digital do código. Só roda de dentro do n8n.
 */
/*AJUSTES:{"saveDataSuccessExecution":"none"}*/
const pedido = trigger({
  type: 'n8n-nodes-base.webhook', version: 2.1,
  config: { name: 'Pedido do site', position: [0, 0],
    parameters: { httpMethod: 'GET', path: 'busca-ml', responseMode: 'lastNode', responseData: 'firstEntryJson',
      options: { responsePropertyName: 'dados' } } },
  output: [{ headers: {}, query: { q: 'air fryer', c: '0' } }]
});

const mao = trigger({
  type: 'n8n-nodes-base.manualTrigger', version: 1,
  config: { name: 'Rodar na mão', position: [0, 200] }, output: [{}]
});

const busca = node({
  type: 'n8n-nodes-base.code', version: 2,
  config: { name: 'Mais vendidos', position: [260, 100],
    parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: [
"/*LIB:busca-site:buscaTermo,buscaChaveConfere,buscaLojaMagalu,buscaModelos*/",
"/*LIB:busca-ml*/",
"// sha256 da chave que a função do Pages manda em x-chave, o mesmo do fluxo 11 (a bateria confere). Em dois pedaços",
"// porque a trava de telefone (testes/bateria/sem-dado-real.mjs) lê dez dígitos seguidos como telefone.",
"const HASH = '52f27db76d7d7909' + '15424653c690e99a24f3a36dff500b8b27919e6b737d79a9';",
"// Os casos do ensaio (Rodar na mão): termo e posição da categoria.",
"const ENSAIO = ['notebook', 'fralda', 'ventilador', 'tenis masculino', 'cafeteira', 'ssd 1tb', 'celular samsung', 'tv 50 polegadas', 'perfume masculino', 'furadeira',",
"  'panela de pressao', 'cadeira gamer', 'iphone 13', 'whey protein', 'mala de viagem', 'geladeira', 'air fryer', 'fone bluetooth', 'xqzv wkjp'].map(t => [t, 0]);",
"const e = ($input.first() && $input.first().json) || {};",
"// O webhook sempre entrega headers e webhookUrl; o gatilho manual entrega um item vazio (igual ao fluxo 11).",
"const doSite = !!(e.headers || e.webhookUrl);",
"if (doSite && !buscaChaveConfere((e.headers || {})['x-chave'], HASH)) return [{ json: { dados: { ok: false, motivo: 'chave' } } }];",
"const rede = { http: (op) => this.helpers.httpRequest(op) };",
"const cfg = { env: $env };",
"if (doSite) return [{ json: { dados: await mlMaisVendidos((e.query || {}).q, (e.query || {}).c, rede, cfg) } }];",
"// Ensaio. A impressão digital é o sha256 do código que está rodando; a bateria (testes/bateria/busca-ml.mjs) imprime",
"// a mesma conta feita no export. No resumo não vai o link, por causa da etiqueta.",
"const impressao = cryptoMl ? cryptoMl.createHash('sha256').update([buscaTermo, buscaChaveConfere, buscaLojaMagalu, buscaModelos, mlIndice, mlTexto,",
"  mlPalavras, mlCategorias, mlEscolher, mlOrdenar, mlRanking, mlFoto, mlLink, mlItem, mlAcesso, mlPausa, mlMaisVendidos].map(String).join('\\n')",
"  + JSON.stringify([ML_API, ML_TOKEN, ML_MAX_ITENS, ML_MIN_ITENS, ML_PEDIDOS, ML_CANDIDATAS, ML_ESPERA_VOTO, ML_PAUSA_VOTO, HASH, ENSAIO])).digest('hex') : null;",
"const resumo = [], comeco = Date.now();",
"for (const [t, c] of ENSAIO) {",
"  // depois de 40 s o ensaio não começa outro termo, para caber no tempo de um nó do n8n",
"  if (Date.now() - comeco > 40000) { resumo.push({ termo: t, c, ok: false, motivo: 'sem tempo no ensaio' }); continue; }",
"  const t0 = Date.now();",
"  let notas = null;",
"  const r = await mlMaisVendidos(t, c, rede, { ...cfg, anotar: (n) => { notas = n; } });",
"  resumo.push({ termo: t, c, ok: r.ok, motivo: r.motivo || null, ms: Date.now() - t0, notas, categorias: (r.categorias || []).map(x => x.nome), escolhida: r.ok ? r.escolhida : null,",
"    quantos: (r.itens || []).length, comEtiqueta: (r.itens || []).filter(i => /\\?matt_word=[^&]+&matt_tool=[^&]+$/.test(i.link)).length,",
"    itens: (r.itens || []).map(i => [i.id, i.nome].join(' | ')) });",
"}",
"return [{ json: { dados: { ensaio: true, impressao, resumo } } }];"
].join('\n') } },
  output: [{ dados: { ok: true, termo: 'air fryer', categorias: [], escolhida: 0, itens: [], visto: '2026-12-23T18:00:00.000Z' } }]
});

export default workflow('ofertas-12-busca-ml', '[Ofertas] 12 Busca do site: mais vendidos do Mercado Livre')
  .add(pedido.to(busca))
  .add(mao.to(busca));
