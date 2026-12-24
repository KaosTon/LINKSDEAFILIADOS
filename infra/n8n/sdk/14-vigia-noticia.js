import { workflow, node, trigger } from '@n8n/workflow-sdk';

/* VIGIA DA NOTÍCIA DO DIA: avisa no celular quando o IA Novidades não publicar até as 9h (24/12/2026)
 *
 * Todo dia às 9h (Brasília) abre o mapa de notícias do ianovidades.com.br. Tem notícia com a data de hoje: não faz nada.
 * Não tem, ou o site não abriu em 3 tentativas: um push no celular pelo ntfy (AVISO_NTFY_TOPICO, o mesmo canal do fluxo
 * 08). Não guarda nada e não publica nada. Rodado na mão manda sempre um aviso de teste. Se o ntfy recusar, o nó tenta
 * mais duas vezes e a execução fica com erro. Lógica em lib/vigia-noticia.mjs.
 */
/*AJUSTES:{"timezone":"America/Sao_Paulo"}*/
const relogio = trigger({
  type: 'n8n-nodes-base.scheduleTrigger', version: 1.2,
  config: { name: 'Todo dia às 9h', position: [0, 0],
    parameters: { rule: { interval: [{ field: 'days', daysInterval: 1, triggerAtHour: 9, triggerAtMinute: 0 }] } } },
  output: [{}]
});

const confere = node({
  type: 'n8n-nodes-base.code', version: 2,
  config: { name: 'Confere e avisa', position: [240, 0], retryOnFail: true, maxTries: 3, waitBetweenTries: 5000,
    parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: [
"/*LIB:vigia-noticia*/",
"/*LIB:vigia-zapi:pedidoNtfy*/",
"const teste = typeof $execution !== 'undefined' && /^(test|manual)$/.test($execution.mode);",
"const agora = Date.now();",
"const noticias = await abrirNoticias((op) => this.helpers.httpRequest(op));",
"const aviso = teste ? avisoDeTeste(noticias, agora) : avisoDaNoticia(noticias, agora);",
"if (!aviso) return [{ json: { avisou: false, noticia: noticias[0].titulo } }];",
"const p = pedidoNtfy($env.AVISO_NTFY_TOPICO, aviso);",
"if (!p) throw new Error('Falta o tópico do ntfy (AVISO_NTFY_TOPICO)');",
"p.body.tags = [aviso.tag];",
"await this.helpers.httpRequest(p);",
"return [{ json: { avisou: true, teste, titulo: aviso.titulo, texto: aviso.texto } }];"
].join('\n') } },
  output: [{ avisou: false, noticia: 'Título da notícia de hoje' }]
});

export default workflow('ofertas-14-vigia-noticia', '[Ofertas] 14 Vigia da notícia do dia (avisa se o IA Novidades não publicar)')
  .add(relogio.to(confere));
