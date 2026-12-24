import { workflow, node, trigger, expr } from '@n8n/workflow-sdk';

/* AVISO AO BING: conta ao Bing cada página nova, alterada ou retirada dos dois sites (24/12/2026)
 *
 * De hora em hora lê o mapa do www.temdescontos.com.br e do ianovidades.com.br, compara com a última vez e manda só a
 * diferença pelo IndexNow (Bing, Yandex, Naver e outros; o Google não usa). Nada mudou: não chama ninguém.
 * A memória mora na data table vigia_memoria (a mesma do fluxo 08), na linha de chave aviso-bing, porque a memória do
 * próprio fluxo (staticData) não persistia neste n8n (14/12). Um dia inteiro sem conseguir: um push no celular pelo
 * ntfy (AVISO_NTFY_TOPICO). Lógica em lib/aviso-bing.mjs. Para desligar, despublicar o fluxo.
 */
const TABELA = { __rl: true, mode: 'id', value: 'FLTYo9lD3y9zeebO' };   // data table vigia_memoria
const CHAVE = { conditions: [{ keyName: 'chave', condition: 'eq', keyValue: 'aviso-bing' }] };

const relogio = trigger({
  type: 'n8n-nodes-base.scheduleTrigger', version: 1.2,
  config: { name: 'A cada hora', position: [0, 0],
    parameters: { rule: { interval: [{ field: 'hours', hoursInterval: 1, triggerAtMinute: 17 }] } } },
  output: [{}]
});

const leMem = node({
  type: 'n8n-nodes-base.dataTable', version: 1.1,
  config: { name: 'Lê memória', position: [220, 0], alwaysOutputData: true,
    parameters: { resource: 'row', operation: 'get', dataTableId: TABELA, matchType: 'allConditions', filters: CHAVE, limit: 1 } },
  output: [{ chave: 'aviso-bing', mem: '{}' }]
});

const compara = node({
  type: 'n8n-nodes-base.code', version: 2,
  config: { name: 'Compara e avisa', position: [440, 0],
    parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: [
"/*LIB:aviso-bing*/",
"/*LIB:vigia-zapi:pedidoNtfy*/",
"let mem = {};",
"try { mem = JSON.parse(($('Lê memória').first().json || {}).mem || '{}') || {}; } catch (e) { mem = {}; }",
"const r = await avisarBuscadores(mem, (op) => this.helpers.httpRequest(op), { agora: Date.now() });",
"let push = null;",
"if (r.push) {",
"  const p = pedidoNtfy($env.AVISO_NTFY_TOPICO, r.push);",
"  try { if (p) await this.helpers.httpRequest(p); push = !!p; } catch (e) { push = false; }",
"}",
"return [{ json: { sites: r.sites, push, memJson: JSON.stringify(mem) } }];"
].join('\n') } },
  output: [{ sites: [{ site: 'Tem Descontos', paginas: 42, avisadas: [], codigo: null }], push: null, memJson: '{}' }]
});

const guarda = node({
  type: 'n8n-nodes-base.dataTable', version: 1.1,
  config: { name: 'Guarda memória', position: [660, 0],
    parameters: { resource: 'row', operation: 'upsert', dataTableId: TABELA, matchType: 'allConditions', filters: CHAVE,
      columns: { mappingMode: 'defineBelow', value: { chave: 'aviso-bing', mem: expr('{{ $json.memJson }}') }, matchingColumns: [],
        schema: ['chave', 'mem'].map(id => ({ id, displayName: id, required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true })) } } },
  output: [{ id: 1 }]
});

export default workflow('ofertas-13-aviso-bing', '[Ofertas] 13 Aviso ao Bing (página nova ou alterada dos dois sites)')
  .add(relogio.to(leMem).to(compara).to(guarda));
