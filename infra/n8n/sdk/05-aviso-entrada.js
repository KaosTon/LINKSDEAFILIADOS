import { workflow, node, trigger, ifElse, expr } from '@n8n/workflow-sdk';

/* AVISO DE ENTRADA: entrou alguém na comunidade, avisa no rascunho
 *
 * Em comunidade do WhatsApp, quem entra vê o grupo de Avisos vazio até um admin
 * enviar o histórico de mensagens. A cada 5 minutos (das 7h às 23h) este fluxo
 * lê a lista de participantes na Z-API (só leitura), compara com a guardada e,
 * se o grupo cresceu, manda um aviso no rascunho pelo gateway (fluxo 02).
 *
 * Qual grupo: AVISO_ENTRADA_GRUPO, ou o último de GRUPO_OFERTAS quando há mais
 * de um. AVISO_ENTRADA_GRUPO=0 desliga. Só o resumo (hash) do telefone fica na
 * memória do fluxo, nunca o número.
 *
 * RELATÓRIO DO DIA (17/11): cada pessoa nova ganha uma ficha (entrou quando, veio
 * de onde pelo clique no convite, saiu quando). Às 23h50 o fluxo lê a lista mais
 * uma vez e manda no rascunho: quem entrou e saiu e de onde veio, cliques em
 * "Entrar no grupo", gasto e resultado de cada anúncio (Meta, só leitura), saldo,
 * e quantos dos que vieram de fora continuam no grupo. Rodado na mão, devolve a
 * prévia do relatório sem mandar.
 *
 * MARCA DO TOQUE (26/12): o encurtador diz em cada clique se ele veio com a marca
 * que o botão do site põe na hora do toque. Clique de botão do site sem ela não é
 * gente (programa lendo os links): fica fora da conta e da origem de quem entrou.
 * A regra mora em separarRobos (lib/relatorio-grupo.mjs). Rodado na mão, o fluxo
 * devolve também a versão do encurtador e como chegaram os cliques das últimas
 * 24 horas (marcasDoDia), para conferir de fora se a marca está chegando.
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

const confere = node({
  type: 'n8n-nodes-base.code', version: 2,
  config: { name: 'Confere quem entrou', position: [240, 0],
    parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: [
"/*LIB:aviso-entrada*/",
"/*LIB:relatorio-grupo*/",
"const mem = $getWorkflowStaticData('global');",
"const agora = new Date();",
"// Rodado na mão no editor: mostra o que leu e a prévia do relatório, sem avisar (a memória só grava em produção).",
"const teste = typeof $execution !== 'undefined' && /^(test|manual)$/.test($execution.mode);",
"const grupo = grupoDoAvisoDeEntrada($env);",
"if (!$env.GRUPO_RASCUNHO || !grupo) return [{ json: { avisar: false, motivo: 'sem_grupo' } }];",
"// Relatório do dia (17/11): às 23h50 lê a lista mais uma vez e manda o relatório no rascunho.",
"const relatorio = horaDoRelatorio(mem, agora);",
"if (!horaDoAvisoDeEntrada(agora) && !relatorio && !teste) return [{ json: { avisar: false, motivo: 'fora_do_horario' } }];",
"let part = null;",
"try { part = await participantesDoGrupo(this.helpers, $env, grupo); } catch (e) { part = null; }",
"// Cliques no convite (encurtador): de onde veio quem entrou e o que o relatório conta.",
"let cliques;",
"const lerCliques = async () => {",
"  if (cliques !== undefined) return cliques;",
"  cliques = null;",
"  if ($env.ENCURTADOR_URL && $env.ENCURTADOR_SEGREDO) {",
"    try { cliques = await this.helpers.httpRequest({ method: 'GET', url: String($env.ENCURTADOR_URL).replace(/\\/+$/, '') + '/api/cliques', json: true, timeout: 10000, headers: { Authorization: 'Bearer ' + $env.ENCURTADOR_SEGREDO } }); } catch (e) { cliques = null; }",
"  }",
"  return cliques;",
"};",
"// Avisos do WhatsApp (18/11): quem saiu pelo aviso sai da lista lida, que a Z-API demora a atualizar",
"// (em 17/11 uma pessoa saiu às 22h17 e a lista ainda mostrava ela mais de uma hora depois).",
"const avisos = ((await lerCliques()) || {}).movimentos || null;",
"if (part) part = tirarQuemSaiu(mem, avisos, part);",
"let entrou = 0, origem = null, novos = [];",
"if (part && part.length) {",
"  const antes = Array.isArray(mem.entradaIds) ? mem.entradaIds.slice() : null;",
"  const semLer = mem.ultimaLeitura ? (agora.getTime() - Date.parse(mem.ultimaLeitura)) / 60e3 : 0;",
"  entrou = novosNoGrupo(mem, part);",
"  const dif = diferencaDeIds(antes, mem.entradaIds);",
"  // Quem tem aviso de entrada do WhatsApp conta mesmo sem o total crescer (uma saiu e outra entrou entre duas leituras).",
"  if (antes) { novos = dif.novos; entrou = Math.max(entrou, entradasComAviso(avisos, novos, agora)); }",
"  // Origem provável: o clique no convite mais recente antes de a pessoa aparecer na lista.",
"  const c = dif.novos.length ? await lerCliques() : null;",
"  const origens = origensProvaveis(c && c.grupoRecentes, agora, janelaDaOrigem(semLer), dif.novos.length);",
"  if (antes) registrarMovimento(mem, dif, agora, origens);",
"  mem.ultimaLeitura = agora.toISOString();",
"  origem = origens[0] || null;",
"}",
"// As fichas acertadas pelos avisos: hora certa de sair e quem entrou e saiu entre duas leituras.",
"if (avisos && mem.fichasDesde) aplicarAvisos(mem, avisos, ((await lerCliques()) || {}).grupoRecentes);",
"// A origem do aviso de entrada pela hora certa do aviso do WhatsApp, quando ele chegou.",
"if (avisos && novos.length) { const o = origemPeloAviso(avisos, novos[0], ((await lerCliques()) || {}).grupoRecentes, agora); if (o !== undefined) origem = o; }",
"if (relatorio || teste) {",
"  const c = await lerCliques();",
"  const meta = await anunciosDoDia(this.helpers, $env);",
"  // Membros somando todos os grupos (quem está em dois conta uma vez); a comunidade já foi lida.",
"  const listas = [];",
"  for (const g of gruposDasOfertas($env)) {",
"    if (g === grupo) { listas.push(part); continue; }",
"    try { listas.push(await participantesDoGrupo(this.helpers, $env, g)); } catch (e) { listas.push(null); }",
"  }",
"  const texto = relatorioDoDia(mem, agora, { membros: part && part.length ? mem.entradaIds.length : null, total: pessoasNosGrupos(listas), recentes: c && c.grupoRecentes, meta });",
"  if (teste) return [{ json: { avisar: false, motivo: 'teste', entrou, total: (mem.entradaIds || []).length, previa: texto, encurtador: (c && c.versao) || null, marcas: marcasDoDia(c && c.grupoRecentes, agora) } }];",
"  marcarRelatorio(mem, agora);",
"  return [{ json: { avisar: true, tipo: 'relatorio', grupo: $env.GRUPO_RASCUNHO, texto } }];",
"}",
"if (!part) return [{ json: { avisar: false, motivo: 'sem_lista' } }];",
"const total = mem.entradaIds.length;",
"if (!entrou) return [{ json: { avisar: false, motivo: 'ninguem_novo', total, entrou } }];",
"// Marco dos 100 membros (15/11): uma vez só, lembra de ligar a foto em cena em todos os posts.",
"const marco = avisoDoMarco(mem, total);",
"return [{ json: { avisar: true, entrou, total, origem: origem && origem.de, grupo: $env.GRUPO_RASCUNHO, texto: textoEntrada(entrou, total) + '\\n\\n' + linhaDaOrigemPeloAviso(origem, agora) + (marco ? '\\n\\n' + marco : '') } }];"
].join('\n') } },
  output: [{ avisar: true, entrou: 1, total: 6, grupo: '120363000000000001-group', texto: 'Entrou 1 pessoa' }]
});

const avisa = ifElse({
  version: 2.2,
  config: { name: 'Avisa?', position: [480, 0], parameters: {
    conditions: { combinator: 'and', options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 },
      conditions: [{ leftValue: expr('{{ $json.avisar }}'), rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }] },
    looseTypeValidation: true, options: {} } }
});

const envia = node({
  type: 'n8n-nodes-base.executeWorkflow', version: 1.2,
  config: { name: 'Avisa no rascunho', position: [720, -100], parameters: {
    source: 'database',
    workflowId: { __rl: true, mode: 'id', value: GATEWAY },
    workflowInputs: { mappingMode: 'defineBelow', matchingColumns: [], schema: ENTRADAS, attemptToConvertTypes: false,
      value: { phone: expr('{{ $json.grupo }}'), message: expr('{{ $json.texto }}'), image: '', origem: '05-aviso-entrada', link: '', titulo: '' } },
    options: { waitForSubWorkflow: true } } },
  output: [{ ok: true, id: 'Z1', origem: '05-aviso-entrada', erro: null }]
});

export default workflow('ofertas-05-aviso-entrada', '[Ofertas] 05 Aviso de entrada na comunidade')
  .add(relogio.to(confere).to(avisa.onTrue(envia)));
