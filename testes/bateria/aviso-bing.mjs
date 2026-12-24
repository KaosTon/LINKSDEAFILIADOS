// Bateria do aviso ao Bing (fluxo 13), sem rede: os mapas dos sites e o IndexNow são simulados. O que não pode: avisar o
// site inteiro a cada hora, perder uma página nova porque o buscador falhou ou ainda não conferiu a chave (202), tomar
// erro de publicação por página retirada, ou mandar endereço de outro site.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITES_AVISO, AVISO_DESDE, FALHAS_PARA_AVISAR, lerMapa, corteDoAviso, mudancasDoMapa, pedidoIndexNow } from '../../lib/aviso-bing.mjs';
import { rodar, pegarCodigo, caso, igual, verdade, placar } from './executar.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const [TD, IA] = SITES_AVISO;
const CODIGO = pegarCodigo('13-aviso-bing.json', 'Compara e avisa');
const T0 = new Date('2026-12-24T15:17:00Z');

const url = (host, [c, d]) => `<url>\n<loc>https://${host}${c === '/' ? '' : c}</loc>${d ? `\n<lastmod>${d}</lastmod>` : ''}\n</url>`;
const mapa = (host, paginas) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.entries(paginas).map((p) => url(host, p)).join('\n')}\n</urlset>\n`;
const indice = (host, mapas) => `<?xml version="1.0"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${mapas.map((m) => `<sitemap><loc>https://${host}${m}</loc></sitemap>`).join('')}</sitemapindex>`;
const PAG_TD = { '/': '', '/sobre': '', '/blog/antigo': '2026-11-10', '/blog/mudou-hoje': '2026-12-24' };
const PAG_IA = { '/': '', '/guias/velho': '2026-12-04', '/guias/revisto': '2026-12-24T11:00:00.000Z', '/noticias/de-hoje': '2026-12-24T10:00:00.000Z' };

// A rede de mentira. muda: { td, ia, chaveTD, chaveIA, index } troca a resposta de cada peça (texto, código ou função).
const rede = (muda = {}) => {
  const resp = (v, padrao) => (v === undefined ? { statusCode: 200, body: padrao } : typeof v === 'number' ? { statusCode: v, body: 'erro' } : typeof v === 'function' ? v() : { statusCode: 200, body: v });
  return [
    { quando: new RegExp(`^https://${TD.host}/sitemap\\.xml$`), responde: () => resp(muda.td, mapa(TD.host, PAG_TD)) },
    { quando: new RegExp(`^https://${TD.host}/${TD.chave}\\.txt$`), responde: () => resp(muda.chaveTD, TD.chave + '\n') },
    { quando: new RegExp(`^https://${IA.host}/sitemap-index\\.xml$`), responde: () => resp(undefined, indice(IA.host, ['/sitemap-0.xml'])) },
    { quando: new RegExp(`^https://${IA.host}/sitemap-0\\.xml$`), responde: () => resp(muda.ia, mapa(IA.host, PAG_IA)) },
    { quando: new RegExp(`^https://${IA.host}/${IA.chave}\\.txt$`), responde: () => resp(muda.chaveIA, IA.chave) },
    { quando: /^https:\/\/api\.indexnow\.org\/indexnow$/, metodo: 'POST', responde: (op) => (typeof muda.index === 'function' ? muda.index(op) : { statusCode: muda.index || 200, body: '' }) },
    { quando: /^https:\/\/ntfy\.sh\/$/, metodo: 'POST', responde: () => ({ id: 'x' }) },
  ];
};
const vez = async (memJson, muda = {}, agora = T0, env = { AVISO_NTFY_TOPICO: 'topico-de-teste' }) => {
  const { saida, chamadas } = await rodar(CODIGO, { env, agora, http: rede(muda), nos: { 'Lê memória': [{ json: memJson ? { chave: 'aviso-bing', mem: memJson } : {} }] } });
  const j = saida[0].json;
  return { ...j, td: j.sites[0], ia: j.sites[1], envios: chamadas.filter((c) => /indexnow/.test(c.url)), pushes: chamadas.filter((c) => /ntfy/.test(c.url)) };
};

console.log('\n=== Peças ===');
await caso('mapa comum: caminho e data (só o dia); a página inicial vira "/"', async () => {
  igual(lerMapa(mapa(IA.host, PAG_IA), IA.host), { paginas: { '/': '', '/guias/velho': '2026-12-04', '/guias/revisto': '2026-12-24', '/noticias/de-hoje': '2026-12-24' }, filhos: [] });
});
await caso('mapa de mapas: devolve os filhos; endereço de outro site fica de fora', async () => {
  igual(lerMapa(indice(IA.host, ['/sitemap-0.xml']), IA.host).filhos, ['/sitemap-0.xml']);
  igual(lerMapa(mapa('outro.com', { '/x': '' }), IA.host), { paginas: {}, filhos: [] });
  igual(lerMapa(mapa('ianovidades.com.br.golpe.com', { '/x': '' }), IA.host).paginas, {});
});
await caso('página de erro, vazio ou mapa cortado no meio: null', async () => {
  const inteiro = mapa(TD.host, PAG_TD);
  igual([lerMapa('<!doctype html><title>404</title>', TD.host), lerMapa('', TD.host), lerMapa(null, TD.host), lerMapa(inteiro.slice(0, -30), TD.host)], [null, null, null, null]);
});
await caso('corte da primeira vez: o dia em que o aviso começou e, depois, no máximo 2 dias para trás', async () => {
  igual([corteDoAviso(T0.getTime()), corteDoAviso(Date.parse('2027-03-10T12:00:00Z'))], [AVISO_DESDE, '2027-03-08']);
});
await caso('diferença: nova, com data mais nova e retirada; data igual, mais velha ou que só apareceu agora não conta', async () => {
  const antes = { '/a': '2026-12-20', '/b': '2026-12-20', '/c': '', '/d': '2026-12-22', '/some': '' };
  const agora = { '/a': '2026-12-20', '/b': '2026-12-26', '/c': '2026-12-05', '/d': '2026-12-21', '/nova': '' };
  igual(mudancasDoMapa(antes, agora, AVISO_DESDE), ['/b', '/nova', '/some']);
});
await caso('pedido: site, chave, endereço do arquivo da chave e endereços completos', async () => {
  const p = pedidoIndexNow(IA, ['/', '/guias/x']);
  igual(p.body, { host: 'ianovidades.com.br', key: IA.chave, keyLocation: `https://ianovidades.com.br/${IA.chave}.txt`, urlList: ['https://ianovidades.com.br/', 'https://ianovidades.com.br/guias/x'] });
  igual([p.method, p.url], ['POST', 'https://api.indexnow.org/indexnow']);
});
await caso('chaves: 8 a 128 letras, números ou hífen (regra do protocolo), e uma para cada site', async () => {
  verdade(SITES_AVISO.every((s) => /^[a-zA-Z0-9-]{8,128}$/.test(s.chave)) && TD.chave !== IA.chave, 'chave fora da regra');
});
await caso('o arquivo da chave do Tem Descontos está em site/public, com a chave dentro', async () => {
  igual(fs.readFileSync(path.join(raiz, 'site', 'public', `${TD.chave}.txt`), 'utf8').trim(), TD.chave);
});

console.log('\n=== Primeira vez ===');
let guardado;
await caso('avisa só o que mudou de 24/12 em diante, um pedido por site, e guarda a lista inteira', async () => {
  const r = await vez(null);
  igual([r.td.avisadas, r.ia.avisadas], [['/blog/mudou-hoje'], ['/guias/revisto', '/noticias/de-hoje']]);
  igual(r.envios.map((e) => e.body.host), [TD.host, IA.host]);
  igual([r.td.codigo, r.td.paginas, r.ia.paginas, r.push], [200, 4, 4, null]);
  guardado = r.memJson;
  igual(Object.keys(JSON.parse(guardado).sites[TD.host].paginas), Object.keys(PAG_TD));
});

await caso('primeira vez com a chave ainda por conferir (202): o mesmo lote vai de novo na hora seguinte, e só uma vez', async () => {
  const r = await vez(null, { index: 202 });
  verdade(/202, chave por conferir/.test(r.td.erro) && r.envios.length === 2, JSON.stringify(r.sites));
  const depois = await vez(r.memJson);
  igual([depois.td.avisadas, depois.ia.avisadas], [['/blog/mudou-hoje'], ['/guias/revisto', '/noticias/de-hoje']]);
  igual((await vez(depois.memJson)).envios.length, 0, 'envios depois do 200');
});

console.log('\n=== Toda hora ===');
await caso('nada mudou: não chama o IndexNow nem abre o arquivo da chave', async () => {
  const { saida, chamadas } = await rodar(CODIGO, { env: {}, agora: T0, http: rede(), nos: { 'Lê memória': [{ json: { mem: guardado } }] } });
  igual(chamadas.map((c) => c.url), [`https://${TD.host}/sitemap.xml`, `https://${IA.host}/sitemap-index.xml`, `https://${IA.host}/sitemap-0.xml`]);
  igual(saida[0].json.sites.map((s) => s.avisadas), [[], []]);
});
await caso('notícia nova e página retirada: avisa as duas, e só o site que mudou', async () => {
  const ia = { ...PAG_IA, '/noticias/amanha': '2026-12-25T10:00:00.000Z' };
  delete ia['/guias/velho'];
  const r = await vez(guardado, { ia: mapa(IA.host, ia) });
  igual([r.td.avisadas, r.ia.avisadas, r.ia.codigo, r.envios.length], [[], ['/noticias/amanha', '/guias/velho'], 200, 1]);
  igual((await vez(r.memJson, { ia: mapa(IA.host, ia) })).envios.length, 0, 'envios na hora seguinte');
});

console.log('\n=== Quando falha ===');
const NOVA = mapa(TD.host, { ...PAG_TD, '/blog/novo': '2026-12-28' });
for (const [nome, muda, motivo] of [
  ['o IndexNow recusa (429)', { index: 429 }, /IndexNow respondeu 429/],
  ['o IndexNow não acha a chave (403)', { index: 403 }, /IndexNow respondeu 403/],
  ['o IndexNow recebe, mas ainda não conferiu a chave (202)', { index: 202 }, /IndexNow respondeu 202, chave por conferir/],
  ['o IndexNow não responde', { index: () => { throw new Error('timeout'); } }, /timeout/],
  ['o arquivo da chave sumiu do site', { chaveTD: 404 }, /arquivo da chave/],
]) {
  await caso(`${nome}: não perde a página, tenta de novo na hora seguinte`, async () => {
    const r = await vez(guardado, { td: NOVA, ...muda });
    verdade(motivo.test(r.td.erro) && r.td.falhas === 1, JSON.stringify(r.td));
    verdade(!('/blog/novo' in JSON.parse(r.memJson).sites[TD.host].paginas), 'guardou a página sem ter avisado');
    const depois = await vez(r.memJson, { td: NOVA });
    igual([depois.td.avisadas, JSON.parse(depois.memJson).sites[TD.host].falhas], [['/blog/novo'], 0]);
  });
}
await caso('mapa fora do ar, vazio ou pela metade: não toma por página retirada, e o outro site segue normal', async () => {
  for (const td of [503, '<!doctype html><p>erro</p>', mapa(TD.host, {}), mapa(TD.host, { '/': '' })]) {
    const r = await vez(guardado, { td, ia: mapa(IA.host, { ...PAG_IA, '/noticias/outra': '2026-12-25' }) });
    verdade(r.td.erro && r.envios.length === 1 && r.envios[0].body.host === IA.host, JSON.stringify(r.sites));
    igual(JSON.parse(r.memJson).sites[TD.host].paginas, JSON.parse(guardado).sites[TD.host].paginas);
  }
});
await caso('um dia inteiro falhando: um push só, sem repetir; voltou, zera', async () => {
  let mem = guardado, pushes = 0, texto = '';
  for (let h = 1; h <= FALHAS_PARA_AVISAR + 6; h++) {
    const r = await vez(mem, { td: 503 });
    mem = r.memJson; pushes += r.pushes.length;
    if (r.pushes.length) { igual(h, FALHAS_PARA_AVISAR); texto = r.pushes[0].body.message; }
  }
  igual(pushes, 1, 'pushes');
  verdade(/Tem Descontos/.test(texto) && /continuam no ar/.test(texto) && !/IA Novidades/.test(texto), texto);
  igual(JSON.parse((await vez(mem)).memJson).sites[TD.host].falhas, 0);
});
await caso('sem tópico do ntfy, ou com o ntfy fora: segue sem derrubar o fluxo', async () => {
  const m = JSON.parse(guardado); m.sites[TD.host].falhas = FALHAS_PARA_AVISAR - 1;
  igual((await vez(JSON.stringify(m), { td: 503 }, T0, {})).push, false);
});
await caso('memória estragada: volta à regra da primeira vez, sem mandar o site inteiro', async () => {
  igual((await vez('{quebrado')).td.avisadas, ['/blog/mudou-hoje']);
  igual((await vez(null, {}, new Date('2027-02-01T12:00:00Z'))).envios.length, 0, 'envios um mês depois');
});

placar();
