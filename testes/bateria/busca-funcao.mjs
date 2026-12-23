// Bateria da busca de produtos do site: site/functions/api/busca.js (rota /api/busca do Cloudflare Pages).
// O n8n é de mentira (globalThis.fetch trocado) e a chave é inventada. O que não pode: link, foto ou loja de endereço
// estranho chegar à tela, a chave aparecer na resposta, a página cair quando a Shopee ou o n8n saem do ar.
import { onRequestGet, normalizarTermo } from '../../site/functions/api/busca.js';

let ok = 0, mau = 0;
const caso = (nome, cond, extra) => {
  if (cond) { ok++; console.log(`  PASS  ${nome}`); }
  else { mau++; console.log(`  FAIL  ${nome}${extra !== undefined ? '\n        ' + JSON.stringify(extra) : ''}`); }
};

const CHAVE = 'chave-de-mentira-da-bateria';
const ITEM = { nome: 'Air Fryer Teste 4,2L', preco: 209.9, precoMax: null, nota: 4.9, vendas: 16881, selo: 'oficial', foto: 'https://down-br.img.susercontent.com/file/teste1', link: 'https://s.shopee.com.br/teste1', outro: false };
const MODELOS = {
  mercadolivre: 'https://lista.mercadolivre.com.br/{h}?matt_word=teste&matt_tool=11112222',
  amazon: 'https://www.amazon.com.br/s?k={m}&tag=teste-20',
  magalu: 'https://www.magazinevoce.com.br/magazineteste/busca/{m}/',
};
const deCima = (extra = {}, itens = [ITEM]) => ({ ok: true, termo: 'x', shopee: { ok: true, achados: 30, itens }, modelos: MODELOS, visto: '2026-12-23T18:04:00.000Z', ...extra });

let pedidos = [];
const n8n = (resposta) => {
  pedidos = [];
  globalThis.fetch = async (url, op) => {
    pedidos.push({ url: String(url), op });
    if (resposta instanceof Error) throw resposta;
    return resposta instanceof Response ? resposta : Response.json(resposta);
  };
};
// caches.default de mentira: guarda o texto e a validade
const cacheDeMentira = () => {
  const m = new Map();
  return { m, default: {
    match: async (k) => (m.has(k) ? new Response(m.get(k).texto) : undefined),
    put: async (k, r) => { m.set(k, { texto: await r.text(), validade: r.headers.get('cache-control') }); },
  } };
};
const comCache = (c) => Object.defineProperty(globalThis, 'caches', { value: c, configurable: true, writable: true });

async function pedir(q, env = { BUSCA_CHAVE: CHAVE }) {
  const espera = [];
  const r = await onRequestGet({ request: new Request(`https://www.temdescontos.com.br/api/busca${q === null ? '' : `?q=${encodeURIComponent(q)}`}`), env, waitUntil: (p) => espera.push(p) });
  await Promise.all(espera);
  const texto = await r.text();
  return { r, texto, j: JSON.parse(texto) };
}

console.log('\n=== Termo ===');
{
  comCache(undefined);
  n8n(deCima());
  for (const [nome, q] of [['sem q', null], ['vazio', ''], ['1 letra', 'a'], ['só símbolo', '!!@#'], ['mais de 60', 'x'.repeat(61)]]) {
    const { r, j } = await pedir(q);
    caso(`${nome}: 400 com motivo "termo"`, r.status === 400 && j.ok === false && j.motivo === 'termo', j);
  }
  caso('termo inválido não chama o n8n', pedidos.length === 0);
  const casos = [
    ['  AIR   Fryer!! ', 'air fryer'], ['Café & Pão', 'café pão'], ['ssd 1tb/2tb', 'ssd 1tb 2tb'], ['a\tb\nc', 'a b c'], ['tv 32" (led)', 'tv 32 led'],
    ['c++ 4,5 usb-c n.95', 'c++ 4,5 usb-c n.95'], ['ＦＯＮＥ', 'fone'], ['a b c d e f g h i j', 'a b c d e f g h'], ['<script>x', 'script x'],
  ];
  for (const [de, para] of casos) caso(`${JSON.stringify(de)} vira "${para}"`, normalizarTermo(de) === para, normalizarTermo(de));
  await pedir('  AIR   Fryer!! ');
  caso('o n8n recebe o termo já limpo, com a chave no cabeçalho e tempo limite', new URL(pedidos[0].url).searchParams.get('q') === 'air fryer'
    && pedidos[0].op.headers['x-chave'] === CHAVE && pedidos[0].op.signal instanceof AbortSignal && !pedidos[0].url.includes(CHAVE), pedidos[0]?.url);
  await pedir('fone', { BUSCA_CHAVE: CHAVE, BUSCA_URL: 'https://n8n.example/webhook/x' });
  caso('BUSCA_URL troca o endereço do n8n', pedidos[1].url.startsWith('https://n8n.example/webhook/x?'), pedidos[1]?.url);
  // A tela usa uma cópia desta conta. O Node lê .ts sozinho a partir do 22.18; antes disso, este caso fica de fora.
  let daTela = null;
  try { daTela = (await import('../../site/src/lib/busca.ts')).normalizarTermo; } catch (e) { if (e.code !== 'ERR_UNKNOWN_FILE_EXTENSION') throw e; }
  if (daTela) caso('a tela e a função limpam o termo do mesmo jeito', [...casos.map(c => c[0]), '', 'a', 'x'.repeat(61), null].every(q => daTela(q) === normalizarTermo(q)));
}

console.log('\n=== Resposta boa ===');
{
  comCache(undefined);
  n8n(deCima());
  const { r, j } = await pedir('Air Fryer');
  caso('200, no formato combinado', r.status === 200 && JSON.stringify(j) === JSON.stringify({
    ok: true, termo: 'air fryer', shopee: { ok: true, achados: 30, itens: [ITEM] },
    lojas: [
      { id: 'mercadolivre', nome: 'Mercado Livre', url: 'https://lista.mercadolivre.com.br/air-fryer?matt_word=teste&matt_tool=11112222' },
      { id: 'amazon', nome: 'Amazon', url: 'https://www.amazon.com.br/s?k=air+fryer&tag=teste-20' },
      { id: 'magalu', nome: 'Magalu', url: 'https://www.magazinevoce.com.br/magazineteste/busca/air+fryer/' },
    ],
    visto: '2026-12-23T18:04:00.000Z' }), j);
  caso('cabeçalhos: json, 5 minutos no navegador, fora do Google e a origem (n8n)', r.headers.get('content-type') === 'application/json; charset=utf-8'
    && r.headers.get('cache-control') === 'public, max-age=300' && r.headers.get('x-robots-tag') === 'noindex' && r.headers.get('x-origem') === 'n8n', [...r.headers]);
  n8n(deCima({}, [{ ...ITEM, outro: true }, { ...ITEM, link: 'https://s.shopee.com.br/teste2', outro: 'sim' }, { ...ITEM, link: 'https://s.shopee.com.br/teste3', outro: undefined }]));
  const o = (await pedir('forma air fryer')).j.shopee.itens.map(i => i.outro);
  caso('"outro" (acessório ou parecido) só passa como true ou false', JSON.stringify(o) === '[true,false,false]', o);
  n8n(deCima({ shopee: { ok: true, parcial: true, achados: 5, itens: [ITEM] } }));
  const parcial = (await pedir('tênis')).j;
  caso('o aviso de lista parcial não vai para a tela', parcial.shopee.ok === true && !('parcial' in parcial.shopee), parcial.shopee);
  const b = (await pedir('café c++')).j;
  caso('acento e + vão codificados no link da loja', b.lojas[0].url.includes('/caf%C3%A9-c%2B%2B?') && b.lojas[1].url.includes('k=caf%C3%A9+c%2B%2B&'), b.lojas);
}

console.log('\n=== Higiene ===');
{
  comCache(undefined);
  const ruins = {
    'link de host errado': { link: 'https://golpe.example/x' }, 'link que só termina parecido': { link: 'https://shopee.com.br.golpe.example/x' },
    'link http': { link: 'http://s.shopee.com.br/x' }, 'link javascript:': { link: 'javascript:alert(1)' }, 'link com usuário na frente': { link: 'https://a:b@s.shopee.com.br/x' },
    'foto de host errado': { foto: 'https://golpe.example/f.jpg' }, 'foto de host que só parece': { foto: 'https://susercontent.com.golpe.example/f' },
    'sem nome': { nome: ' ' }, 'preço zero': { preco: 0 }, 'preço em texto': { preco: '209,90' }, 'sem foto': { foto: undefined },
  };
  n8n(deCima({}, [ITEM, ...Object.values(ruins).map(x => ({ ...ITEM, ...x })), null, 'x']));
  const { j } = await pedir('teste');
  caso(`descarta: ${Object.keys(ruins).join(', ')}`, j.shopee.itens.length === 1 && j.shopee.itens[0].link === ITEM.link, j.shopee.itens);

  n8n(deCima({}, Array.from({ length: 40 }, (_, i) => ({ ...ITEM, nome: 'n'.repeat(300), link: `https://s.shopee.com.br/t${i}`, foto: 'https://cf.shopee.com.br/file/x', selo: 'inventado', precoMax: 100, extra: 'fora' }))));
  const c = (await pedir('muitos')).j.shopee.itens;
  caso('no máximo 24 itens, nome com 140 letras', c.length === 24 && c.every(x => x.nome.length === 140), c.length);
  caso('selo desconhecido e precoMax menor que o preço viram null; campo a mais não passa', c[0].selo === null && c[0].precoMax === null && !('extra' in c[0]), c[0]);

  n8n(deCima({ modelos: { ...MODELOS, amazon: 'https://golpe.example/s?k={m}', magalu: 'http://www.magazinevoce.com.br/x/{m}/', shein: 'https://www.amazon.com.br/s?k={m}' } }));
  const l = (await pedir('teste')).j.lojas;
  caso('loja de host errado, sem https ou desconhecida é descartada', l.length === 1 && l[0].id === 'mercadolivre', l);
}

console.log('\n=== Fora do ar ===');
{
  comCache(undefined);
  const caiu = (x) => x.r.status === 200 && x.j.ok === true && x.j.shopee.ok === false && x.j.shopee.motivo === 'sem_resposta' && x.j.shopee.achados === 0
    && x.j.shopee.itens.length === 0 && Array.isArray(x.j.lojas) && !Number.isNaN(Date.parse(x.j.visto));
  const erros = {
    'erro de rede': new Error('segredo do servidor'), 'erro 500': new Response('segredo do servidor', { status: 500 }), 'resposta que não é JSON': new Response('<html>segredo do servidor'),
    'ok false': { ok: false, motivo: 'segredo do servidor' }, 'null': new Response('null'), 'sem a parte da Shopee': { ok: true },
  };
  for (const [nome, e] of Object.entries(erros)) {
    n8n(e);
    const x = await pedir('teste');
    caso(`${nome}: 200, shopee.ok false, sem o erro cru`, caiu(x) && !x.texto.includes('segredo'), x.j);
  }
  n8n(deCima({ shopee: { ok: false, motivo: 'limite', achados: 0, itens: [] } }));
  const lim = (await pedir('teste')).j;
  caso('limite da Shopee: motivo "limite" e as lojas continuam', lim.shopee.ok === false && lim.shopee.motivo === 'limite' && lim.lojas.length === 3, lim);
  n8n(new Error('caiu'));
  const fora = await pedir('teste');
  caso('sem produto, a resposta não fica no navegador (tentar de novo vale na hora)', fora.r.headers.get('cache-control') === 'no-store' && fora.r.headers.get('x-origem') === 'n8n', [...fora.r.headers]);
  const torto = await pedir('!');
  caso('termo inválido também não fica no navegador', torto.r.status === 400 && torto.r.headers.get('cache-control') === 'no-store');
  n8n(deCima());
  const x = await pedir('teste', {});
  caso('sem BUSCA_CHAVE não chama o n8n', caiu(x) && pedidos.length === 0 && x.j.lojas.length === 0, x.j);
}

console.log('\n=== O que fica guardado ===');
{
  const c = cacheDeMentira();
  comCache(c);
  n8n(deCima());
  await pedir('air fryer');
  const validade = (parte) => [...c.m].find(([k]) => k.includes(parte))?.[1].validade;
  caso('termo por 30 minutos e modelos das lojas por 7 dias', validade('air%20fryer') === 'public, max-age=1800' && validade('/modelos') === 'public, max-age=604800', [...c.m.keys()]);
  const { r, j } = await pedir('AIR  FRYER');
  caso('mesmo termo de novo: sai do guardado, sem chamar o n8n', pedidos.length === 1 && j.shopee.itens.length === 1 && r.headers.get('cache-control') === 'public, max-age=300'
    && r.headers.get('x-origem') === 'guardado', [...r.headers]);
  n8n(new Error('caiu'));
  const f = (await pedir('mochila')).j;
  caso('n8n fora: as lojas vêm da cópia, com o termo novo', f.shopee.ok === false && f.lojas.length === 3 && f.lojas[0].url.includes('/mochila?'), f);
  caso('falha fica guardada só 20 segundos', validade('mochila') === 'public, max-age=20', validade('mochila'));
  n8n(deCima({ shopee: { ok: true, parcial: true, achados: 5, itens: [ITEM] } }));
  await pedir('tenis');
  caso('só uma das duas listas veio: guardada por 5 minutos', validade('tenis') === 'public, max-age=300', validade('tenis'));
  n8n(deCima({ shopee: { ok: false, motivo: 'limite', achados: 0, itens: [] } }));
  await pedir('cafeteira');
  caso('fluxo avisou que passou do limite: guardada por 1 minuto', validade('cafeteira') === 'public, max-age=60', validade('cafeteira'));
  comCache({ default: { match: async () => { throw new Error('x'); }, put: async () => { throw new Error('x'); } } });
  n8n(deCima());
  caso('guardado com defeito não derruba a busca', (await pedir('fone')).j.shopee.ok === true);
  comCache(c);
  caso('a chave não fica guardada', ![...c.m].some(([k, v]) => (k + v.texto).includes(CHAVE)));
}

console.log('\n=== Freio das buscas novas ===');
{
  const soma = (c, parte) => [...c.m].filter(([k]) => k.includes(parte)).reduce((t, [, v]) => t + JSON.parse(v.texto).n, 0);
  const c = cacheDeMentira();
  comCache(c);
  n8n(deCima());
  for (const t of ['um', 'dois', 'tres']) await pedir(`termo ${t}`);
  await pedir('termo um');
  caso('cada busca nova conta no minuto e na hora; a guardada não conta', soma(c, '/freio/minuto/') === 3 && soma(c, '/freio/hora/') === 3 && pedidos.length === 3,
    [soma(c, '/freio/minuto/'), soma(c, '/freio/hora/'), pedidos.length]);

  // o minuto pode virar no meio do teste: o teto fica marcado neste e no próximo
  const cheio = (parte, janela, n) => { const agora = Math.floor(Date.now() / janela); for (const k of [agora, agora + 1]) c.m.set(`https://busca.temdescontos.interno/v1/freio/${parte}/${k}`, { texto: JSON.stringify({ n }), validade: 'x' }); };
  cheio('minuto', 60000, 40);
  n8n(deCima());
  const x = await pedir('termo quatro');
  caso('40 buscas novas no minuto: a próxima sai sem a Shopee, com as lojas, sem chamar o n8n', x.r.status === 200 && x.j.ok === true && x.j.shopee.ok === false
    && x.j.shopee.motivo === 'limite' && x.j.lojas.length === 3 && pedidos.length === 0, x.j);
  caso('a resposta do freio diz a origem, não fica no navegador nem guardada', x.r.headers.get('x-origem') === 'freio' && x.r.headers.get('cache-control') === 'no-store'
    && ![...c.m.keys()].some(k => k.includes('quatro')), [...c.m.keys()]);
  const g = await pedir('termo um');
  caso('com o freio fechado, busca já guardada continua saindo', g.j.shopee.ok === true && g.r.headers.get('x-origem') === 'guardado' && pedidos.length === 0);

  const c2 = cacheDeMentira();
  comCache(c2);
  const agora = Math.floor(Date.now() / 3600000);
  for (const k of [agora, agora + 1]) c2.m.set(`https://busca.temdescontos.interno/v1/freio/hora/${k}`, { texto: JSON.stringify({ n: 600 }), validade: 'x' });
  n8n(deCima());
  const h = await pedir('termo cinco');
  caso('600 buscas novas na hora: também segura', h.j.shopee.motivo === 'limite' && pedidos.length === 0 && h.r.headers.get('x-origem') === 'freio', h.j);
  c2.m.set(`https://busca.temdescontos.interno/v1/freio/hora/${agora}`, { texto: JSON.stringify({ n: 599 }), validade: 'x' });
  c2.m.delete(`https://busca.temdescontos.interno/v1/freio/hora/${agora + 1}`);
  const quase = await pedir('termo seis');
  caso('abaixo do teto, passa', quase.j.shopee.ok === true && pedidos.length === 1, quase.j);
}

console.log('\n=== Chave ===');
{
  comCache(undefined);
  const saidas = [];
  const logs = [];
  const originais = { log: console.log, error: console.error, warn: console.warn };
  for (const k of Object.keys(originais)) console[k] = (...a) => logs.push(a.join(' '));
  for (const resp of [deCima(), new Error(CHAVE), { ok: false, motivo: CHAVE }, deCima({ chave: CHAVE, shopee: { ok: false, motivo: CHAVE } })]) {
    n8n(resp);
    const x = await pedir('teste');
    saidas.push(x.texto + JSON.stringify([...x.r.headers]));
  }
  Object.assign(console, originais);
  caso('nunca aparece no corpo, nos cabeçalhos nem em log', saidas.length === 4 && !saidas.some(s => s.includes(CHAVE)) && !logs.some(s => s.includes(CHAVE)));
}

console.log(`\n  ${ok}/${ok + mau} PASS`);
if (mau) process.exitCode = 1;
