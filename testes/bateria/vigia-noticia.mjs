// Bateria do vigia da notícia do dia (fluxo 14), sem rede: o site e o ntfy são simulados. O que não pode: ficar quieto no
// dia em que a notícia não saiu, avisar à toa no dia em que saiu, ou errar o dia por causa do fuso.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAPA_NOTICIAS, lerNoticias } from '../../lib/vigia-noticia.mjs';
import { rodar, pegarCodigo, caso, igual, verdade, placar } from './executar.mjs';

const ARQ = '14-vigia-noticia.json', NO = 'Confere e avisa';
const CODIGO = pegarCodigo(ARQ, NO);
const NOVE = new Date('2026-12-24T12:00:00Z');   // 9h em Brasília
const real = globalThis.setTimeout;
globalThis.setTimeout = (f) => real(f, 0);       // sem esperar os 20 segundos entre as tentativas

const item = (dia, titulo) => `<url><loc>https://ianovidades.com.br/noticias/x</loc><news:news><news:publication><news:name>IA Novidades</news:name><news:language>pt</news:language></news:publication><news:publication_date>${dia}T07:00:00-03:00</news:publication_date><news:title>${titulo}</news:title></news:news></url>`;
const mapa = (...itens) => `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${itens.join('')}</urlset>`;
const ONTEM = item('2026-12-23', 'Meta lança a Rede do Muse &quot;aberta&quot; &amp; grátis'), HOJE = item('2026-12-24', 'Notícia de hoje');

// site: lista de respostas, uma por tentativa (a última se repete). Texto é 200; número é o código de erro; 'cai' estoura.
const vez = async (site, { agora = NOVE, modo = 'production', env = { AVISO_NTFY_TOPICO: 'topico-de-teste' }, ntfy = () => ({ id: 'x' }) } = {}) => {
  const fila = Array.isArray(site) ? [...site] : [site];
  const { saida, chamadas } = await rodar(CODIGO, { env, agora, modo, http: [
    { quando: new RegExp('^' + MAPA_NOTICIAS.replace(/[.]/g, '\\.') + '$'), metodo: 'GET', responde: () => {
      const r = fila.length > 1 ? fila.shift() : fila[0];
      if (r === 'cai') throw new Error('timeout');
      return typeof r === 'number' ? { statusCode: r, body: 'erro' } : { statusCode: 200, body: r };
    } },
    { quando: /^https:\/\/ntfy\.sh\/$/, metodo: 'POST', responde: ntfy } ] });
  return { ...saida[0].json, aberturas: chamadas.filter((c) => c.metodo === 'GET').length, push: chamadas.filter((c) => c.metodo === 'POST').map((c) => c.body) };
};

console.log('\n=== Leitura do mapa ===');
await caso('data e título, a mais nova primeiro, com os sinais do XML desfeitos', async () => {
  igual(lerNoticias(mapa(ONTEM, HOJE)), [{ dia: '2026-12-24', titulo: 'Notícia de hoje' }, { dia: '2026-12-23', titulo: 'Meta lança a Rede do Muse "aberta" & grátis' }]);
});
await caso('sem notícia nos últimos 2 dias: lista vazia; página de erro ou resposta cortada: null', async () => {
  igual([lerNoticias(mapa()), lerNoticias('<!doctype html><p>404</p>'), lerNoticias(''), lerNoticias(mapa(HOJE).slice(0, -20))], [[], null, null, null]);
});

console.log('\n=== Às 9h ===');
await caso('a notícia de hoje saiu: uma leitura e nenhum aviso', async () => {
  const r = await vez(mapa(HOJE, ONTEM));
  igual([r.avisou, r.noticia, r.aberturas, r.push.length], [false, 'Notícia de hoje', 1, 0]);
});
await caso('não saiu: um aviso, com o dia, a hora e a última notícia', async () => {
  const r = await vez(mapa(ONTEM));
  igual([r.avisou, r.push.length, r.push[0].topic, r.push[0].tags, r.push[0].priority], [true, 1, 'topico-de-teste', ['warning'], 3]);
  igual(r.push[0].title, 'IA Novidades sem a notícia de hoje (24/12)');
  verdade(/^São 9h e /.test(r.push[0].message) && /A última é de 23\/12: Meta lança a Rede do Muse "aberta" & grátis\./.test(r.push[0].message), r.push[0].message);
});
await caso('nenhuma nos últimos 2 dias: avisa e diz isso', async () => {
  verdade(/Não saiu nenhuma nos últimos 2 dias\./.test((await vez(mapa())).push[0].message), 'sem a frase');
});
await caso('site fora do ar: tenta 3 vezes e avisa que não abriu, sem dizer que a notícia não saiu', async () => {
  for (const site of [503, 'cai', '<!doctype html><p>erro</p>']) {
    const r = await vez(site);
    igual([r.aberturas, r.push.length, r.push[0].title], [3, 1, 'IA Novidades: o site não respondeu']);
  }
});
await caso('falhou uma vez e voltou: vale a segunda leitura', async () => {
  const r = await vez(['cai', mapa(HOJE)]);
  igual([r.aberturas, r.avisou], [2, false]);
});
await caso('o dia é o de Brasília: 23h30 do dia 24 já é dia 25 em Londres', async () => {
  igual((await vez(mapa(HOJE), { agora: new Date('2026-12-25T02:30:00Z') })).avisou, false);
});

console.log('\n=== Aviso que não sai ===');
await caso('ntfy fora ou sem tópico: a execução dá erro, e o n8n tenta de novo', async () => {
  for (const op of [{ ntfy: () => { throw new Error('ntfy fora'); } }, { env: {} }]) {
    let erro = null;
    try { await vez(mapa(ONTEM), op); } catch (e) { erro = e; }
    verdade(erro, 'passou calado');
  }
  const w = JSON.parse(fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'infra', 'n8n', 'exports', ARQ), 'utf8'));
  const n = w.nodes.find((x) => x.name === NO), t = w.nodes.find((x) => /scheduleTrigger/.test(x.type));
  igual([n.retryOnFail, n.maxTries], [true, 3]);
  igual([w.settings.timezone, t.parameters.rule.interval[0].triggerAtHour], ['America/Sao_Paulo', 9], 'fuso e hora');
});

console.log('\n=== Rodado na mão ===');
await caso('manda sempre um teste, que não se confunde com o aviso de verdade', async () => {
  const falta = await vez(mapa(ONTEM), { modo: 'test' }), saiu = await vez(mapa(HOJE), { modo: 'test' });
  igual([falta, saiu].map((r) => [r.push.length, r.push[0].title, r.push[0].tags[0]]), Array(2).fill([1, 'Teste do aviso do IA Novidades', 'white_check_mark']));
  verdade(/ainda não está no site/.test(falta.push[0].message) && /já está no ar: Notícia de hoje\./.test(saiu.push[0].message), 'situação errada no teste');
});

placar();
