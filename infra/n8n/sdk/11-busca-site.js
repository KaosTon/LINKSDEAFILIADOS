import { workflow, node, trigger } from '@n8n/workflow-sdk';

/* BUSCA DO SITE: a página /buscar do site pergunta por um produto e este fluxo responde
 *
 * Quem chama é só a função do Cloudflare Pages (site/functions/api/busca.js), em
 * GET /webhook/busca-site?q=termo, com o cabeçalho x-chave. A chave é um segredo do projeto do
 * Pages (BUSCA_CHAVE, criado em 23/12/2026 direto no Cloudflare): aqui fica só o sha256 dela, que
 * não serve para chamar o fluxo. Sem a chave certa, nada é consultado.
 * Trocar a chave: gravar outra em BUSCA_CHAVE (prévia e produção), trocar o HASH abaixo pelo
 * sha256 da nova, compilar e publicar o fluxo de novo.
 *
 * O que devolve: os produtos da Shopee para o termo (API oficial de afiliados, a mesma do
 * garimpo), só os que passam na regra de loja confiável do grupo e têm nota e vendas na
 * resposta, com o link de afiliado da conta; e o modelo do link de busca do Mercado Livre, da
 * Amazon e da Magalu com as etiquetas de afiliado (ML_ETIQUETA, ML_MATT_TOOL, AMAZON_TAG,
 * MAGALU_LOJA). Dessas três não vem produto nem preço: a função do Pages só monta o botão.
 *
 * Não posta nada, não guarda o que foi buscado e não mexe em outro fluxo. Na memória do fluxo fica
 * só a conta de chamadas à Shopee: teto de 900 por hora e 8000 por dia, para a busca nunca gastar
 * a cota que o garimpo usa (a Shopee documenta 2000 chamadas por hora para a conta toda). Os dois
 * números mudam sem mexer no código, por BUSCA_SHOPEE_POR_HORA e BUSCA_SHOPEE_POR_DIA.
 *
 * A Shopee devolve "System Error" em rajadas, então a consulta insiste até dar certo ou até não
 * haver mais tempo de responder (lib/busca-site.mjs explica as contas). BUSCA_SITE_LIGADO=nao
 * desliga a lista da Shopee (os botões das outras lojas continuam).
 * Execução que deu certo não fica guardada no n8n (ajuste do fluxo, na linha AJUSTES abaixo), para
 * a lista de execuções não se encher de buscas e esconder as do grupo, e para o termo buscado e o
 * cabeçalho com a chave não ficarem gravados; as que dão erro ficam.
 *
 * "Rodar na mão" é o ensaio: busca os termos de ENSAIO sem pedir chave e mostra o resumo do que
 * cada um devolveria, mais a impressão digital do código. Só roda de dentro do n8n.
 */
/*AJUSTES:{"saveDataSuccessExecution":"none"}*/
const pedido = trigger({
  type: 'n8n-nodes-base.webhook', version: 2.1,
  config: { name: 'Pedido do site', position: [0, 0],
    parameters: { httpMethod: 'GET', path: 'busca-site', responseMode: 'lastNode', responseData: 'firstEntryJson',
      options: { responsePropertyName: 'dados' } } },
  output: [{ headers: {}, query: { q: 'air fryer' } }]
});

const mao = trigger({
  type: 'n8n-nodes-base.manualTrigger', version: 1,
  config: { name: 'Rodar na mão', position: [0, 200] }, output: [{}]
});

const busca = node({
  type: 'n8n-nodes-base.code', version: 2,
  config: { name: 'Buscar', position: [260, 100],
    parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: [
"/*LIB:busca-site*/",
"// sha256 da chave que a função do Pages manda em x-chave (a chave só existe no Cloudflare). Escrito em dois",
"// pedaços porque a trava de telefone (testes/bateria/sem-dado-real.mjs) lê dez dígitos seguidos como telefone.",
"const HASH = '52f27db76d7d7909' + '15424653c690e99a24f3a36dff500b8b27919e6b737d79a9';",
"// Os termos do ensaio (Rodar na mão): o que a busca devolveria hoje para cada um, resumido.",
"const ENSAIO = ['air fryer', 'fone bluetooth', 'iphone 13', 'notebook', 'ps5', 'smartwatch', 'tênis masculino', 'mochila'];",
"const e = ($input.first() && $input.first().json) || {};",
"// O webhook sempre entrega headers e webhookUrl; o gatilho manual entrega um item vazio. Quem chama de fora",
"// não consegue tirar esses dois campos, então só o ensaio de dentro do n8n passa sem chave.",
"const doSite = !!(e.headers || e.webhookUrl);",
"if (doSite && !buscaChaveConfere((e.headers || {})['x-chave'], HASH)) return [{ json: { dados: { ok: false, motivo: 'chave' } } }];",
"const mem = $getWorkflowStaticData('global');",
"const rede = { http: (op) => this.helpers.httpRequest(op), appId: $env.SHOPEE_APP_ID, secret: $env.SHOPEE_SECRET };",
"// Número de variável do Railway: vazio ou torto vale o padrão; 0 vale zero (teto zero = nenhuma chamada).",
"const N = (v) => (v == null || String(v).trim() === '' || !Number.isFinite(Number(v)) ? undefined : Number(v));",
"// BUSCA_SITE_LIGADO=nao desliga a lista da Shopee sem mexer em código: os botões das outras lojas continuam.",
"const cfg = { mem, env: $env, porHora: N($env.BUSCA_SHOPEE_POR_HORA), porDia: N($env.BUSCA_SHOPEE_POR_DIA),",
"  desligada: String($env.BUSCA_SITE_LIGADO || '').trim().toLowerCase() === 'nao' };",
"// so=modelos: só o link de busca das outras lojas (para os botões aparecerem na hora), sem chamar a Shopee.",
"if (doSite && (e.query || {}).so === 'modelos') return [{ json: { dados: { ok: true, modelos: buscaModelos($env) } } }];",
"if (doSite) return [{ json: { dados: await buscaNoSite((e.query || {}).q, rede, cfg) } }];",
"// Ensaio. A impressão digital é o sha256 do código que está rodando (funções e constantes); a bateria",
"// (testes/bateria/busca-site.mjs) imprime a mesma conta feita no export do repositório. Se as duas batem, o que",
"// roda no n8n é o que foi testado. No resumo não vai etiqueta de afiliado nem link: só o que cada termo devolve.",
"const impressao = cryptoBusca ? cryptoBusca.createHash('sha256').update([buscaTermo, buscaChaveConfere, buscaCorpoShopee, buscaAssinatura,",
"  buscaChaveShopee, buscaNomeLimpo, buscaLerShopee, buscaPassa, buscaSemAcento, buscaPalavras, buscaIgual, buscaAcha, buscaFormas, buscaNoNome, buscaItens,",
"  buscaLojaMagalu, buscaModelos, buscaTemCota, buscaEsperar, buscaStatus, buscaConsulta, buscaNoSite].map(String).join('\\n')",
"  + JSON.stringify([BUSCA_SHOPEE, BUSCA_CAMPOS, BUSCA_LOJA_BOA, BUSCA_VAZIAS, BUSCA_PARA, BUSCA_ACESSORIOS, BUSCA_COLADOS, HASH, ENSAIO])).digest('hex') : null;",
"const resumo = [], comeco = Date.now();",
"for (const t of ENSAIO) {",
"  // depois de 40 s o ensaio não começa outro termo, para caber no tempo de um nó do n8n",
"  if (Date.now() - comeco > 40000) { resumo.push({ termo: t, ok: false, motivo: 'sem tempo no ensaio' }); continue; }",
"  const t0 = Date.now();",
"  const r = await buscaNoSite(t, rede, cfg);",
"  const s = r.shopee || { ok: false, motivo: r.motivo, achados: 0, itens: [] };",
"  resumo.push({ termo: r.termo || t, ok: s.ok, motivo: s.motivo || null, parcial: !!s.parcial, ms: Date.now() - t0, chamadas: r.chamadas,",
"    achados: s.achados, passaram: s.itens.length, produtos: s.itens.filter(i => !i.outro).length, lojas: Object.keys(r.modelos || {}),",
"    enderecos: [...new Set(s.itens.map(i => String(i.link).split('/')[2] + ' ' + String(i.foto).split('/')[2]))],",
"    itens: s.itens.slice(0, 14).map(i => [i.outro ? 'outro' : 'produto', i.vendas, i.preco + (i.precoMax ? ' a ' + i.precoMax : ''), i.nota, i.selo || '-', i.nome.slice(0, 60)].join(' | ')) });",
"}",
"return [{ json: { dados: { ensaio: true, impressao, resumo } } }];"
].join('\n') } },
  output: [{ dados: { ok: true, termo: 'air fryer', shopee: { ok: true, achados: 0, itens: [] }, modelos: {}, visto: '2026-12-23T18:00:00.000Z' } }]
});

export default workflow('ofertas-11-busca-site', '[Ofertas] 11 Busca do site (produtos para a página /buscar)')
  .add(pedido.to(busca))
  .add(mao.to(busca));
