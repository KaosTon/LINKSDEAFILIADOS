import { workflow, node, trigger, ifElse, expr } from '@n8n/workflow-sdk';

/* GARIMPO: o robô acha a oferta sozinho e posta (100% automático)
 *
 * O relógio bate a cada 5 minutos; quem decide se é hora é o ritmo: de dia
 * (GARIMPO_INICIO às GARIMPO_FIM, 8h às 22h) um post a cada
 * GARIMPO_INTERVALO_DIA minutos (8), de madrugada um a cada
 * GARIMPO_INTERVALO_NOITE (150; 0 = não posta de madrugada), até GARIMPO_POR_DIA (110). GARIMPO_FIM=24
 * vai até a meia-noite (o resumo sai às 23h50). A cada 3 posts, 1
 * vem da lista oficial da Shopee (desconto de GARIMPO_DESCONTO_SHOPEE, 30%,
 * para cima; entre esses, a maior comissão). Lê as páginas públicas dos canais do Telegram
 * (GARIMPO_CANAIS) e as ofertas da Amazon, troca o link pelo seu e posta UMA
 * oferta por vez pelo gateway (fluxo 02). Eletrônico ganha a vez a cada
 * GARIMPO_ELETRONICO_A_CADA posts (2; 0 desliga): nessa vez ele é tentado
 * primeiro. Às GARIMPO_CONVITE_HORA (19h) pede no grupo para compartilhar (com boas-vindas no topo se
 * entrou gente desde ontem); às
 * GARIMPO_STATUS_HORA (12h) manda a melhor oferta do dia no rascunho, para o
 * status (0 desliga cada um). Nos destaques (TV, celular, eletro grande, 40% OFF ou mais, R$300
 * ou mais; nunca Amazon), até GARIMPO_CENA_POR_DIA (5) fotos em cena por dia feitas por IA e conferidas
 * contra a foto da loja (GARIMPO_CENA_INTERVALO, 120 min entre elas). Com INSTAGRAM_REEL_OFERTAS=sim, às
 * INSTAGRAM_REEL_OFERTAS_HORA (19h) sai no Instagram um Reel com as 3 melhores ofertas com foto em cena do dia. Só posta com GARIMPO_LIGADO=sim: publicado sem isso, ele só
 * calcula (dá para ver na execução o que sairia).
 *
 * Link que não vira seu (ML de canal, Shopee sem API) descarta a oferta. A
 * legenda é sempre no seu padrão: nada do texto do canal vai para o grupo.
 */
const GATEWAY = '0lJeNYqZyDG9Rq2J';
const ENTRADAS = ['phone', 'message', 'image', 'origem', 'link', 'titulo'].map(id => ({
  id, displayName: id, required: false, defaultMatch: false, display: true, canBeUsedToMatch: true, type: 'string' }));

const relogio = trigger({
  type: 'n8n-nodes-base.scheduleTrigger', version: 1.2,
  config: { name: 'A cada 5 minutos', position: [0, 0],
    parameters: { rule: { interval: [{ field: 'minutes', minutesInterval: 5 }] } } },
  output: [{}]
});

const garimpa = node({
  type: 'n8n-nodes-base.code', version: 2,
  config: { name: 'Garimpa', position: [240, 0],
    parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: [
"/*LIB:ofertas*/",
"const agora = new Date();",
"const mem = arrumarMemoria($getWorkflowStaticData('global'), agora);",
"const N = (k, d) => (Number($env[k]) > 0 ? Number($env[k]) : d);",
"const N0 = (k, d) => (String($env[k] || '').trim() === '0' ? 0 : N(k, d));   // 0 desliga",

"const lista = (k, d) => String($env[k] || d).split(',').map(s => s.trim()).filter(Boolean);",
"const cfg = { amazonTag: $env.AMAZON_TAG, magaluLoja: $env.MAGALU_LOJA, mlEtiqueta: $env.ML_ETIQUETA, mlTool: $env.ML_MATT_TOOL,",
"  shopee: !!($env.SHOPEE_APP_ID && $env.SHOPEE_SECRET),",
"  inicio: N('GARIMPO_INICIO', 8), fim: N('GARIMPO_FIM', 22), porDia: N('GARIMPO_POR_DIA', 30),",
"  intervaloDia: N('GARIMPO_INTERVALO_DIA', 25), intervaloNoite: N0('GARIMPO_INTERVALO_NOITE', 150), descontoShopee: N('GARIMPO_DESCONTO_SHOPEE', 30),",
"  cuponsPorDia: N('GARIMPO_CUPONS_POR_DIA', 6), descontoMin: N('GARIMPO_DESCONTO_MIN', 15), idadeSemConferirMin: N('GARIMPO_IDADE_SEM_CONFERIR', 30),",
"  idadeMaxMin: 120, maxTentativas: 8, eletronicoACada: N0('GARIMPO_ELETRONICO_A_CADA', 2),",
"  conviteHora: N0('GARIMPO_CONVITE_HORA', 19), statusHora: N0('GARIMPO_STATUS_HORA', 12),",
"  // Loja confiável na Shopee (18/10): nota e vendas mínimas do produto; caro só em loja oficial ou indicada.",
"  notaMinShopee: N('GARIMPO_SHOPEE_NOTA_MIN', 4.5), vendasMinShopee: N0('GARIMPO_SHOPEE_VENDAS_MIN', 50), caroShopee: N('GARIMPO_SHOPEE_CARO', 1000),",
"  canais: lista('GARIMPO_CANAIS', 'promotop,pechinchou,fadadoscupons,cupomonline'),",
"  // Foto em cena nos destaques (15/11): quantas por dia (0 desliga) e minutos entre uma e outra.",
"  cenaPorDia: N0('GARIMPO_CENA_POR_DIA', 5), cenaIntervalo: N0('GARIMPO_CENA_INTERVALO', 120),",
"  // GARIMPO_CENA_TODOS_ATE=AAAA-MM-DD: foto em cena em todo post até esse dia; depois volta sozinho.",
"  cenaTodosAte: String($env.GARIMPO_CENA_TODOS_ATE || '').trim(),",
"  // Reel das ofertas do dia no Instagram (15/11): INSTAGRAM_REEL_OFERTAS=sim, a partir da hora marcada (19h).",
"  reelOfertas: String($env.INSTAGRAM_REEL_OFERTAS || '').trim().toLowerCase() === 'sim', reelHora: N('INSTAGRAM_REEL_OFERTAS_HORA', 19),",
"  // Carrossel de achados no Instagram (15/11): INSTAGRAM_ACHADOS=sim, dom/seg/qua/sex a partir das 18h.",
"  achados: String($env.INSTAGRAM_ACHADOS || '').trim().toLowerCase() === 'sim', achadosHora: N('INSTAGRAM_ACHADOS_HORA', 18),",
"  proibido: $env.GARIMPO_PROIBIDO ? lista('GARIMPO_PROIBIDO', '') : undefined,",
"  // Mix de categorias (19/11): mais dia a dia, menos caro. GARIMPO_MIX=nao volta ao jeito antigo.",
"  mix: String($env.GARIMPO_MIX || '').trim().toLowerCase() === 'nao' ? null : MIX_PADRAO, carosPorDia: N0('GARIMPO_CAROS_POR_DIA', 6) };",
"// Rodado na mão no editor ($execution.mode = 'test'): ignora horário e limite para mostrar o que sairia.",
"const teste = typeof $execution !== 'undefined' && /^(test|manual)$/.test($execution.mode);",
"const ligado = String($env.GARIMPO_LIGADO || '').trim().toLowerCase() === 'sim';",
"if (!urlDisponivel()) return [{ json: { postar: false, motivo: 'sem_url: NODE_FUNCTION_ALLOW_BUILTIN=crypto,url' } }];",
"// 22h: o resumo do dia vai para o rascunho (uma vez por dia), pelo mesmo caminho do post.",
"const rede = redeN8n(this.helpers, $env);",
"if ($env.GRUPO_RASCUNHO && !teste && horaDoResumo(mem, agora, cfg)) {",
"  // Membros, cliques e vendas da Shopee entram no resumo (17/10); o que falhar fica de fora.",
"  const painel = guardarPainel(mem, agora, await coletarPainel(rede, listaDeGrupos($env.GRUPO_OFERTAS), agora));",
"  return [{ json: { postar: ligado, tipo: 'resumo', dia: diaSP(agora), grupo: $env.GRUPO_RASCUNHO, texto: textoResumo(mem, agora, painel), imagem: '', link: '', titulo: '', teste: false } }];",
"}",
"// 19h: convite para compartilhar o grupo; 12h: a melhor oferta do dia no rascunho, para o status.",
"const linkGrupo = String($env.GRUPO_LINK || 'https://temdescontos.com.br/grupo').trim().replace(/\\/+$/, '');",
"if ($env.GRUPO_OFERTAS && !teste && horaDoConvite(mem, agora, cfg))",
"  return [{ json: { postar: ligado, tipo: 'convite', dia: diaSP(agora), grupo: $env.GRUPO_OFERTAS, texto: textoConvite(linkGrupo), imagem: '', link: '', titulo: '', teste: false } }];",
"if ($env.GRUPO_RASCUNHO && !teste && horaDoStatus(mem, agora, cfg)) {",
"  // Card do status (27/10): de, por e % OFF da melhor oferta fora da Amazon; sem ela, o post como antes.",
"  const mc = mem.melhorCard && mem.melhorCard.dia === mem.melhorDoDia.dia ? mem.melhorCard : null;",
"  let card = linkDoCard($env.ENCURTADOR_URL, $env.ENCURTADOR_SEGREDO, dadosDoStatus(mc));",
"  // Só usa o card se ele abrir (encurtador sem o /card ainda, ou fora do ar: status como antes).",
"  if (card) { try { const t = await this.helpers.httpRequest({ method: 'GET', url: card, returnFullResponse: true, ignoreHttpStatusErrors: true, encoding: 'arraybuffer', timeout: 30000 });",
"    if (t.statusCode !== 200) card = null; } catch (e) { card = null; } }",
"  // Story no Instagram (09/11): o mesmo card, uma vez por dia, com INSTAGRAM_STORY=sim. Falhou: segue só o WhatsApp.",
"  if (card && ligado && String($env.INSTAGRAM_STORY || '').trim().toLowerCase() === 'sim' && mem.storyDia !== diaSP(agora)) {",
"    mem.storyDia = diaSP(agora);",
"    try { mem.storyId = await rede.storyInstagram(card); } catch (e) { mem.storyId = null; }",
"  }",
"  return [{ json: { postar: ligado, tipo: 'status', dia: diaSP(agora), grupo: $env.GRUPO_RASCUNHO, texto: card ? textoStatusCard(linkGrupo) : textoStatus(mem.melhorDoDia, linkGrupo), imagem: card || mem.melhorDoDia.imagem, link: '', titulo: '', teste: false } }];",
"}",
"// Reel das ofertas (15/11): um passo por rodada; não segura o post do grupo se falhar.",
"let reel = null;",
"if (ligado && !teste) { try { reel = await passoDoReel(mem, agora, cfg, this.helpers, $env); } catch (e) { reel = { passo: 'erro' }; } }",
"let achados = null;",
"if (ligado && !teste) { try { achados = await passoDosAchados(mem, agora, cfg, this.helpers, $env); } catch (e) { achados = { passo: 'erro' }; } }",
"const pode = podeAgora(mem, agora, cfg);",
"if (!pode.ok && !teste) return [{ json: { postar: false, motivo: pode.motivo, postados_hoje: mem.postados, ...(reel ? { reel } : {}), ...(achados ? { achados } : {}) } }];",
"const canais = {};",
"for (const c of cfg.canais) { try { canais[c] = await rede.pagina('https://t.me/s/' + encodeURIComponent(c)); } catch (e) { canais[c] = ''; } }",
"let amazonHtml = '';",
"if (cfg.amazonTag) { try { amazonHtml = await rede.pagina('https://www.amazon.com.br/deals'); } catch (e) { amazonHtml = ''; } }",
"let shopee = [];",
"if (cfg.shopee) { try { shopee = await rede.shopeeOfertas(); } catch (e) { shopee = []; } }",
"// Canais oficiais de loja no WhatsApp (20/11): o fluxo 01 guarda no encurtador; GARIMPO_CANAL_OFICIAL=nao desliga.",
"let oficiais = [];",
"if ($env.ENCURTADOR_URL && $env.ENCURTADOR_SEGREDO && String($env.GARIMPO_CANAL_OFICIAL || '').trim().toLowerCase() !== 'nao') {",
"  try { const o = await this.helpers.httpRequest({ method: 'GET', url: String($env.ENCURTADOR_URL).replace(/\\/+$/, '') + '/api/canal', json: true, timeout: 8000,",
"    headers: { Authorization: 'Bearer ' + $env.ENCURTADOR_SEGREDO } }); oficiais = (o && o.posts) || []; } catch (e) { oficiais = []; }",
"}",
"let r = await garimpar({ canais, oficiais, amazonHtml, shopee, agora, cfg, mem, rede });",
"// Descartes por loja (23/12/2026): saem também na rodada que posta, senão ficam só na memória do fluxo.",
"const descartes = { descartes_por_loja: mem.resumo.descartesPorLoja || {}, ultimos_descartes: mem.ultimosDescartes || [] };",
"if (r.acao !== 'postar') return [{ json: { postar: false, motivo: r.motivo, tentou: r.tentou, postados_hoje: mem.postados, ...descartes } }];",
"// Só na rodada automática e ligada: cada foto em cena custa.",
"if (ligado && !teste) r = await hospedarCena(await comFotoEmCena(r, mem, agora, cfg, rede), rede);",
"return [{ json: { ...r, postar: ligado && !!$env.GRUPO_OFERTAS, ligado, teste, grupo: $env.GRUPO_OFERTAS || '', postados_hoje: mem.postados, parecido: primeiraPalavra(r.titulo || ''), eletronico: ehEletronico(r.titulo || ''), categoria: categoriaDoItem(r.titulo || ''), caro: (precoEOffDaLegenda(r.texto).preco || 0) > 1000, ...descartes } }];"
].join('\n') } },
  output: [{ postar: true, tipo: 'produto', chave: 'amazon:B0X', texto: 'Oferta', imagem: '', grupo: '120363000000000002-group' }]
});

const posta = ifElse({
  version: 2.2,
  config: { name: 'Posta?', position: [480, 0], parameters: {
    conditions: { combinator: 'and', options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 },
      // Rodada de teste (na mão) não posta: ela não grava a memória e repetiria
      // o produto na rodada automática seguinte (13/10, Pampers duas vezes).
      conditions: [{ leftValue: expr('{{ $json.postar }}'), rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } },
        { leftValue: expr('{{ $json.teste === true }}'), rightValue: false, operator: { type: 'boolean', operation: 'false', singleValue: true } }] },
    looseTypeValidation: true, options: {} } }
});


// Boas-vindas (14/11): no convite das 19h, se entrou gente na comunidade desde ontem, uma linha de
// boas-vindas vai no topo. Qualquer outro post passa direto, sem mudança.
const boas = node({
  type: 'n8n-nodes-base.code', version: 2,
  config: { name: 'Boas-vindas', position: [600, -100],
    parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: [
"/*LIB:aviso-entrada*/",
"const j = $input.first().json || {};",
"if (j.tipo !== 'convite') return [{ json: j }];",
"const mem = $getWorkflowStaticData('global');",
"let novos = 0;",
"try {",
"  const g = grupoDoAvisoDeEntrada($env);",
"  const p = g ? await participantesDoGrupo(this.helpers, $env, g) : null;",
"  novos = chegaramDesde(mem.membrosIds && mem.membrosIds.ids, p);",
"} catch (e) { novos = 0; }",
"// O horário no texto segue o GARIMPO_INICIO e o GARIMPO_FIM de verdade (24/11).",
"return [{ json: { ...j, texto: boasVindas(j.texto, novos, $env.GARIMPO_INICIO, $env.GARIMPO_FIM), novos } }];"
].join('\n') } },
  output: [{ postar: true, tipo: 'convite', texto: 'x', novos: 1 }]
});

const envia = node({
  type: 'n8n-nodes-base.executeWorkflow', version: 1.2,
  config: { name: 'Posta no grupo', position: [720, -100], parameters: {
    source: 'database',
    workflowId: { __rl: true, mode: 'id', value: GATEWAY },
    workflowInputs: { mappingMode: 'defineBelow', matchingColumns: [], schema: ENTRADAS, attemptToConvertTypes: false,
      // Com foto em cena (15/11) sai como foto com legenda (send-image), sem a prévia do link.
      value: { phone: expr('{{ $json.grupo }}'), message: expr('{{ $json.texto }}'), image: expr('{{ $json.cena || $json.imagem }}'), origem: '03-garimpo',
        link: expr("{{ $json.cena ? '' : $json.link }}"), titulo: expr('{{ $json.titulo }}') } },
    options: { waitForSubWorkflow: true } } },
  output: [{ ok: true, id: 'Z1', origem: '03-garimpo', erro: null }]
});

const anota = node({
  type: 'n8n-nodes-base.code', version: 2,
  config: { name: 'Anota', position: [960, -100],
    parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: [
"/*LIB:instagram*/",
"// Só conta e guarda o produto se o gateway confirmou o envio.",
"const r = $input.first().json || {};",
"const g = $('Garimpa').first().json || {};",
"const mem = $getWorkflowStaticData('global');",
"if (r.ok && ['resumo', 'convite', 'status'].includes(g.tipo)) {",
"  mem[g.tipo + 'Dia'] = g.dia;",
"  // Feed do Instagram (12/11): o card do status das 12h vira post no feed, uma vez por dia, com INSTAGRAM_FEED=sim.",
"  let feed;",
"  if (g.tipo === 'status' && String($env.INSTAGRAM_FEED || '').trim().toLowerCase() === 'sim' && mem.feedDia !== g.dia) {",
"    const img = cardDoFeed(g.imagem), leg = legendaDoFeed(mem.melhorCard);",
"    if (img && leg) {",
"      mem.feedDia = g.dia;",
"      try { mem.feedId = await publicarNoFeed(this.helpers, $env, img, leg); } catch (e) { mem.feedId = null; }",
"      feed = mem.feedId || false;",
"    }",
"  }",
"  // Aviso no rascunho (13/11) se o feed ou o story da oferta do dia falhou.",
"  const story = String($env.INSTAGRAM_STORY || '').trim().toLowerCase() === 'sim' && mem.storyDia === g.dia;",
"  const aviso = g.tipo === 'status' ? avisoDaOfertaDoDia({ feedFalhou: feed === false, storyFalhou: story && !mem.storyId }) : null;",
"  return [{ json: { ok: true, [g.tipo]: true, ...(feed !== undefined ? { feed } : {}), avisar: !!(aviso && $env.GRUPO_RASCUNHO), grupo: $env.GRUPO_RASCUNHO, texto: aviso } }];",
"}",
"if (r.ok) {",
"  mem.postados = (mem.postados || 0) + 1;",
"  mem.resumo = mem.resumo || { lojas: {}, descartes: {} };",
"  const loja = String(g.chave || '').split(':')[0] || 'outra';",
"  mem.resumo.lojas[loja] = (mem.resumo.lojas[loja] || 0) + 1;",
"  // Quantos saíram com cupom (27/10): o resumo mostra a porcentagem.",
"  if (g.comCupom || g.tipo === 'cupom') mem.resumo.comCupom = (mem.resumo.comCupom || 0) + 1;",
"  mem.ultimo = Date.now();",
"  if (g.tipo === 'cupom') mem.cupons = (mem.cupons || 0) + 1;",
"  mem.produtos = mem.produtos || {};",
"  if (g.chave) mem.produtos[g.chave] = Date.now();",
"  if (g.parecido) mem.recentes = [...(mem.recentes || []), g.parecido].slice(-6);",
"  // Nome de cada link, para o resumo mostrar as ofertas mais clicadas pelo nome.",
"  if (g.link && g.titulo) mem.titulos = Object.fromEntries([...Object.entries(mem.titulos || {}).filter(([k]) => k !== g.link), [g.link, String(g.titulo).slice(0, 60)]].slice(-300));",
"  // Vez do eletrônico (GARIMPO_ELETRONICO_A_CADA): posts seguidos sem eletrônico.",
"  if (g.tipo !== 'cupom') mem.semEletronico = g.eletronico ? 0 : (mem.semEletronico || 0) + 1;",
"  // Mix de categorias (19/11): conta a categoria e o item caro do dia.",
"  if (g.tipo !== 'cupom' && g.categoria) { mem.mix = mem.mix || {}; mem.mix[g.categoria] = (mem.mix[g.categoria] || 0) + 1; if (g.caro) mem.caros = (mem.caros || 0) + 1; }",
"  // Melhor oferta do dia (maior % OFF da legenda), para a sugestão de status das 12h.",
"  if (g.tipo === 'produto' && g.imagem && g.texto) {",
"    const off = Number((String(g.texto).match(/(\\d{1,2})% OFF/) || [])[1]) || 0;",
"    const m = mem.melhorDoDia && mem.melhorDoDia.dia === mem.dia ? mem.melhorDoDia : null;",
"    if (!m || off > m.desconto) mem.melhorDoDia = { dia: mem.dia, desconto: off, texto: g.texto, imagem: g.imagem };",
"    // Para o card (27/10): fora da Amazon, com \"De R$\" na legenda. Produto de menos de R$60 só entra se não tiver outro.",
"    const por = Number(((String(g.texto).match(/ por R\\$([\\d.]+)/) || [])[1] || '').replace(/\\./g, '')) || 0;",
"    if (!/^amazon:/.test(g.chave || '') && / De R\\$/.test(g.texto) && off > 0) {",
"      // Com foto em cena guardada (15/11) ganha a frente: o card do feed fica com a foto bonita.",
"      const cena = /^https:\\/\\//.test(g.cena || '');",
"      const nota = off - (por >= 60 ? 0 : 100) + (cena ? 30 : 0);",
"      const c = mem.melhorCard && mem.melhorCard.dia === mem.dia ? mem.melhorCard : null;",
"      if (!c || nota > c.nota) mem.melhorCard = { dia: mem.dia, nota, texto: g.texto, imagem: cena ? g.cena : g.imagem, cena, chave: g.chave, quando: Date.now() };",
"      // Para o Reel das ofertas (15/11): as que saíram com foto em cena hoje.",
"      if (cena) {",
"        const cd = mem.cenasDoDia && mem.cenasDoDia.dia === mem.dia ? mem.cenasDoDia : { dia: mem.dia, lista: [] };",
"        cd.lista = [...cd.lista, { texto: g.texto, imagem: g.cena, chave: g.chave, quando: Date.now() }].slice(-15);",
"        mem.cenasDoDia = cd;",
"        // Para o carrossel de achados (15/11): a lista da semana.",
"        const sem = (mem.cenasSemana || []).filter(x => x && x.quando > Date.now() - 8 * 864e5 && x.chave !== g.chave);",
"        mem.cenasSemana = [...sem, { texto: g.texto, imagem: g.cena, chave: g.chave, quando: Date.now() }].slice(-40);",
"      }",
"    }",
"  }",
"}",
"return [{ json: { ok: !!r.ok, erro: r.erro || null, chave: g.chave || null, fonte: g.fonte || null, postados_hoje: mem.postados || 0, avisar: false } }];"
].join('\n') } },
  output: [{ ok: true }]
});


// Aviso no rascunho (13/11): só quando a publicação no Instagram falhou. Sai pelo gateway (fluxo 02).
const avisa = ifElse({
  version: 2.2,
  config: { name: 'Avisa do Instagram?', position: [1200, 0], parameters: {
    conditions: { combinator: 'and', options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 },
      conditions: [{ leftValue: expr('{{ $json.avisar }}'), rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }] },
    looseTypeValidation: true, options: {} } }
});

const avisoRascunho = node({
  type: 'n8n-nodes-base.executeWorkflow', version: 1.2,
  config: { name: 'Avisa no rascunho', position: [1440, -100], parameters: {
    source: 'database',
    workflowId: { __rl: true, mode: 'id', value: GATEWAY },
    workflowInputs: { mappingMode: 'defineBelow', matchingColumns: [], schema: ENTRADAS, attemptToConvertTypes: false,
      value: { phone: expr('{{ $json.grupo }}'), message: expr('{{ $json.texto }}'), image: '', origem: '03-garimpo-instagram', link: '', titulo: '' } },
    options: { waitForSubWorkflow: true } } },
  output: [{ ok: true, id: 'Z1', origem: '03-garimpo-instagram', erro: null }]
});

export default workflow('ofertas-03-garimpo', '[Ofertas] 03 Garimpo automático')
  .add(relogio.to(garimpa).to(posta.onTrue(boas.to(envia).to(anota).to(avisa.onTrue(avisoRascunho)))));
