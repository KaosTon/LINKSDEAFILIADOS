// Bateria da busca de produtos do site: site/functions/api/busca.js (rota /api/busca do Cloudflare Pages).
// O n8n é de mentira (globalThis.fetch trocado) e a chave é inventada. O que não pode: link, foto ou loja de endereço
// estranho chegar à tela, a chave aparecer na resposta, a página cair quando a Shopee ou o n8n saem do ar, uma rajada
// de pedidos passar do teto de chamadas à Shopee. O banco (D1) é um SQLite de verdade, em memória, com o esquema do repo.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { onRequestGet, normalizarTermo } from '../../site/functions/api/busca.js';

// o node:sqlite ainda avisa que é experimental; o resto dos avisos continua saindo
const avisar = process.emitWarning;
process.emitWarning = (aviso, ...resto) => { if (!String(aviso).includes('SQLite')) avisar.call(process, aviso, ...resto); };
const { DatabaseSync } = await import('node:sqlite');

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
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const n8n = (resposta, demora = 0) => {
  pedidos = [];
  globalThis.fetch = async (url, op) => {
    pedidos.push({ url: String(url), op });
    if (demora) await dormir(demora);
    if (resposta instanceof Error) throw resposta;
    return resposta instanceof Response ? resposta : Response.json(resposta);
  };
};
// caches.default de mentira: guarda o texto e a validade
const cacheDeMentira = () => {
  const m = new Map();
  const c = { m, idas: 0, default: {
    match: async (k) => { c.idas++; return m.has(k) ? new Response(m.get(k).texto) : undefined; },
    put: async (k, r) => { c.idas++; m.set(k, { texto: await r.text(), validade: r.headers.get('cache-control') }); },
    delete: async (k) => { c.idas++; return m.delete(k); },
  } };
  return c;
};
// D1 de mentira por fora, SQLite de verdade por dentro: batch em transação, um resultado por comando
const ESQUEMA = fs.readFileSync(new URL('../../infra/cloudflare/busca/esquema.sql', import.meta.url), 'utf8');
const bancoDeMentira = () => {
  const sql = new DatabaseSync(':memory:');
  sql.exec(ESQUEMA);
  const rodar = (texto, valores) => ({ success: true, results: sql.prepare(texto).all(...valores) });
  const prepare = (texto, valores = []) => ({ texto, valores, bind: (...v) => prepare(texto, v), run: async () => rodar(texto, valores), all: async () => rodar(texto, valores) });
  return {
    prepare,
    batch: async (comandos) => {
      await dormir(0);
      sql.exec('BEGIN');
      try {
        const saidas = comandos.map((c) => rodar(c.texto, c.valores));
        sql.exec('COMMIT');
        return saidas;
      } catch (e) { sql.exec('ROLLBACK'); throw e; }
    },
    // para os casos: ler por começo de chave ("g:h:") e deixar um contador já alto, nesta janela e na próxima
    ler: (comeco) => sql.prepare('SELECT chave, n, expira FROM busca_conta WHERE substr(chave, 1, ?) = ?').all(comeco.length, comeco),
    conta: (comeco) => sql.prepare('SELECT COALESCE(SUM(n), 0) AS n FROM busca_conta WHERE substr(chave, 1, ?) = ?').get(comeco.length, comeco).n,
    gravadas: () => sql.prepare('SELECT total_changes() AS n').get().n,
    por: (chave, n, expira = Date.now() + 7200000) => sql.prepare('INSERT OR REPLACE INTO busca_conta VALUES (?, ?, ?)').run(chave, n, expira),
  };
};
const MINUTO = 60000, HORA = 60 * MINUTO, DIA = 24 * HORA;
const janelas = (ms) => { const j = Math.floor(Date.now() / ms); return [j, j + 1]; };
const comCache = (c) => Object.defineProperty(globalThis, 'caches', { value: c, configurable: true, writable: true });

const BASE = 'https://busca.temdescontos.interno/v1';
const IP = '203.0.113.7';
const hashDe = (ip) => createHash('sha256').update(`${CHAVE}|${ip}`).digest('hex').slice(0, 16);

// a cópia da função que os casos usam; cada bloco que mexe com o teto do visitante começa com uma nova
let padrao = onRequestGet;
// sem ip escolhido, cada pedido é de um visitante diferente (IPv6 de documentação, um /64 para cada)
let visitante = 0;
const novoIp = () => `2001:db8:ffff:${(++visitante).toString(16)}::1`;

async function pedir(q, env = { BUSCA_CHAVE: CHAVE }, { ip = novoIp(), so, c, funcao = padrao } = {}) {
  const espera = [];
  const u = new URL('https://www.temdescontos.com.br/api/busca');
  if (q !== null) u.searchParams.set('q', q);
  if (so) u.searchParams.set('so', so);
  if (c !== undefined) u.searchParams.set('c', c);
  const r = await funcao({ request: new Request(u, { headers: ip ? { 'cf-connecting-ip': ip } : {} }), env, waitUntil: (p) => espera.push(p) });
  await Promise.all(espera);
  const texto = await r.text();
  return { r, texto, j: JSON.parse(texto), origem: r.headers.get('x-origem'), freio: r.headers.get('x-freio') };
}

// outra cópia da função, como o Cloudflare faz: memória própria, mesmo cache e mesmo banco
let copias = 0;
const novaCopia = async () => (await import(`../../site/functions/api/busca.js?copia-${++copias}`)).onRequestGet;

// Espera longa sem demorar: o relógio e o setTimeout viram de mentira e o tempo pula para o próximo que espera
const comRelogio = async (trabalho) => {
  const de = { now: Date.now, setTimeout: globalThis.setTimeout };
  let agora = de.now();
  let fila = [];
  Date.now = () => agora;
  globalThis.setTimeout = (f, ms = 0) => { fila.push({ quando: agora + ms, f }); };
  try {
    let acabou = false;
    const p = trabalho().finally(() => { acabou = true; });
    p.catch(() => {});
    while (!acabou) {
      await new Promise((r) => de.setTimeout(r, 1));
      for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r));
      if (acabou || !fila.length) continue;
      agora = Math.max(agora, Math.min(...fila.map((x) => x.quando)));
      const vez = fila.filter((x) => x.quando <= agora);
      fila = fila.filter((x) => x.quando > agora);
      for (const x of vez) x.f();
    }
    return await p;
  } finally {
    Date.now = de.now;
    globalThis.setTimeout = de.setTimeout;
  }
};

console.log('\n=== Termo ===');
{
  comCache(undefined);
  n8n(deCima());
  for (const [nome, q] of [['sem q', null], ['vazio', ''], ['1 letra', 'a'], ['só símbolo', '!!@#'], ['mais de 60', 'x'.repeat(61)],
    ['só pontos', '..'], ['só traços', '--'], ['só sinais de mais', '+ +'], ['1 letra com sinais', 'c++']]) {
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
  if (daTela) caso('a tela e a função limpam o termo do mesmo jeito', [...casos.map(c => c[0]), '', 'a', '..', '--', '+ +', 'c++', '4k', 'é+', 'x'.repeat(61), null].every(q => daTela(q) === normalizarTermo(q)));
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
  caso('falha fica guardada só 8 segundos', validade('mochila') === 'public, max-age=8', validade('mochila'));
  n8n(deCima({ shopee: { ok: true, parcial: true, achados: 5, itens: [ITEM] } }));
  await pedir('tenis');
  caso('só uma das duas listas veio: guardada por 5 minutos', validade('tenis') === 'public, max-age=300', validade('tenis'));
  n8n(deCima({ shopee: { ok: false, motivo: 'limite', achados: 0, itens: [] } }));
  await pedir('cafeteira');
  caso('fluxo avisou que passou do limite: guardada por 1 minuto', validade('cafeteira') === 'public, max-age=60', validade('cafeteira'));
  c.m.delete(`${BASE}/fechada`); // o aviso do fluxo tem bloco próprio, mais abaixo
  n8n(deCima({ shopee: { ok: false, motivo: 'desligada', achados: 0, itens: [] } }));
  const d = await pedir('panela');
  caso('lista desligada de propósito: motivo "desligada" na tela, com as lojas, guardada por 5 minutos', d.j.shopee.ok === false && d.j.shopee.motivo === 'desligada'
    && d.j.lojas.length === 3 && d.r.headers.get('cache-control') === 'no-store' && validade('panela') === 'public, max-age=300', [d.j, validade('panela')]);
  caso('a marca de busca em andamento sai quando a busca acaba', ![...c.m.keys()].some(k => k.includes('/voo')), [...c.m.keys()]);
  const quebra = async () => { throw new Error('x'); };
  comCache({ default: { match: quebra, put: quebra, delete: quebra } });
  n8n(deCima());
  const q = await pedir('fone');
  caso('guardado com defeito não derruba a busca (e o freio diz "nada")', q.j.shopee.ok === true && q.freio === 'nada', q.j);
  comCache(c);
  caso('a chave não fica guardada', ![...c.m].some(([k, v]) => (k + v.texto).includes(CHAVE)));
}

const semShopee = (x, motivo) => x.r.status === 200 && x.j.ok === true && x.j.shopee.ok === false && x.j.shopee.motivo === motivo && x.j.shopee.itens.length === 0
  && x.r.headers.get('cache-control') === 'no-store';
const limitou = (x) => semShopee(x, 'limite') && x.origem === 'freio';
const comModelos = () => { const c = cacheDeMentira(); c.m.set(`${BASE}/modelos`, { texto: JSON.stringify(MODELOS) }); comCache(c); return c; };
const TETOS = {
  'minuto do site (96)': { teto: 96, letra: 'm', chaves: () => janelas(MINUTO).map(j => `g:m:${j}`), outros: ['g:h:', 'g:d:'] },
  'hora do site (800)': { teto: 800, letra: 'h', chaves: () => janelas(HORA).map(j => `g:h:${j}`), outros: ['g:m:', 'g:d:'] },
  'dia do site (8000)': { teto: 8000, letra: 'd', chaves: () => janelas(DIA).map(j => `g:d:${j}`), outros: ['g:m:', 'g:h:'] },
  'hora do visitante (160)': { teto: 160, letra: 'h', visita: true },
};

console.log('\n=== Freio com o banco ===');
{
  // relógio parado neste bloco: a virada do minuto ou da hora não pode cair no meio de um caso
  const relogio = Date.now;
  let agora = relogio();
  Date.now = () => agora;
  const CONTAS = ['g:m:', 'g:h:', 'g:d:'];
  const soSite = (b) => b.ler('').every(x => x.chave.startsWith('g:'));
  // o do visitante: só no cache
  const visitas = (c) => [...c.m].filter(([k]) => k.startsWith(`${BASE}/freio/v:`)).map(([k, v]) => ({ quem: k.split(':').pop(), n: JSON.parse(v.texto).h.n, validade: v.validade }));
  const comBanco = (b) => ({ BUSCA_CHAVE: CHAVE, BUSCA_DB: b });
  const ipDe = (i) => (i < 250 ? `198.51.100.${i + 1}` : `203.0.113.${i - 249}`);
  padrao = await novaCopia();
  const cem = await Promise.all(Array.from({ length: 100 }, novaCopia));

  const cr = cacheDeMentira();
  comCache(cr);
  let b = bancoDeMentira();
  n8n(deCima({ chamadas: 3 }), 150);
  const xs = await Promise.all(Array.from({ length: 500 }, (_, i) => pedir(`rajada ${i}`, comBanco(b), { ip: ipDe(i), funcao: cem[i % 100] })));
  caso('500 termos e visitantes ao mesmo tempo, em 100 cópias da função: 6 chamadas ao n8n (96 / 16), o resto sai com "limite"', pedidos.length === 6
    && xs.filter(x => x.origem === 'n8n').length === 6 && xs.filter(limitou).length === 494 && xs.every(x => x.freio === 'banco'), pedidos.length);
  caso('depois da rajada, a conta é só o que foi gasto (6 x 3), e só os 6 que buscaram têm contador de visitante', CONTAS.every(p => b.conta(p) === 18)
    && visitas(cr).length === 6 && visitas(cr).every(v => v.n === 3), [CONTAS.map(p => b.conta(p)), visitas(cr)]);
  caso('no banco só entram os contadores do site, nada do visitante', soSite(b) && b.ler('').length === 3, b.ler(''));

  // visitante com lugar para 2 buscas
  const cv = comModelos();
  b = bancoDeMentira();
  const horaCheia = (n) => ({ texto: JSON.stringify({ h: { janela: Math.floor(agora / HORA), n } }) });
  const dele = `${BASE}/freio/v:${hashDe(IP)}`;
  cv.m.set(dele, horaCheia(128));
  n8n(deCima({ chamadas: 16 }));
  const seguidas = [];
  for (let i = 0; i < 3; i++) seguidas.push(await pedir(`sozinho ${i}`, comBanco(b), { ip: IP }));
  caso('visitante com lugar para 2 buscas (160 por hora): 2 passam e a terceira sai com "limite" e as lojas', seguidas.map(x => x.origem).join() === 'n8n,n8n,freio' && limitou(seguidas[2]) && seguidas[2].freio === 'copia'
    && seguidas[2].j.lojas.length === 3 && pedidos.length === 2, seguidas.map(x => x.origem));
  const outro = await pedir('de outra pessoa', comBanco(b), { ip: '198.51.100.9' });
  caso('nesse momento outro visitante continua buscando', outro.origem === 'n8n' && outro.j.shopee.ok === true, outro.j);
  cv.m.set(dele, horaCheia(145));
  let toques = 0;
  const vigiado = { prepare: (...a) => { toques++; return b.prepare(...a); }, batch: (...a) => { toques++; return b.batch(...a); } };
  const semVaga = await pedir('sem vaga', comBanco(vigiado), { ip: IP });
  caso('visitante sem vaga: recusa sem tocar no banco', limitou(semVaga) && semVaga.freio === 'copia' && toques === 0, [semVaga.freio, toques]);
  comCache(undefined);
  const semCache = await pedir('banco sem cache', comBanco(b));
  caso('com banco e sem cache: conta o site no banco e busca normalmente', semCache.origem === 'n8n' && semCache.freio === 'banco' && soSite(b));

  const demora = (ms, resposta) => { n8n(resposta); const f = globalThis.fetch; globalThis.fetch = async (...a) => { agora += ms; return f(...a); }; };
  const erro500 = () => new Response('x', { status: 500 });
  for (const [nome, respostas, fica, ms = 0] of [
    ['chamadas 3: fica em 3', [deCima({ chamadas: 3 })], 3], ['chamadas 0: fica no mínimo, 2', [deCima({ chamadas: 0 })], 2], ['chamadas 16: fica em 16', [deCima({ chamadas: 16 })], 16],
    ['resposta boa sem chamadas: fica em 16', [deCima()], 16], ['chamadas 17, negativa, quebrada ou em texto: fica em 16', [17, -1, 2.5, '3'].map(chamadas => deCima({ chamadas })), 16],
    ['n8n falhou em menos de 1 segundo: fica em 4', [new Error('caiu'), erro500(), { ok: false }], 4, 999], ['n8n falhou depois de 1 segundo: fica em 16', [new Error('caiu'), erro500(), { ok: false }], 16, 1000],
    ['chamadas valem mesmo depois de 1 segundo', [deCima({ chamadas: 5 })], 5, 9000],
  ]) {
    const contas = [];
    for (const r of respostas) {
      const c = cacheDeMentira();
      comCache(c);
      b = bancoDeMentira();
      demora(ms, r);
      await pedir('acerto', comBanco(b));
      contas.push(...CONTAS.map(p => b.conta(p)), ...visitas(c).map(v => v.n));
    }
    caso(`acerto, ${nome}`, contas.length === 4 * respostas.length && contas.every(n => n === fica), contas);
  }

  b = bancoDeMentira();
  const cd = cacheDeMentira();
  comCache(cd);
  n8n(deCima({ chamadas: 3 }));
  await pedir('validade', comBanco(b), { ip: IP, funcao: await novaCopia() });
  const falta = (p) => b.ler(p)[0].expira - agora;
  caso('contador do minuto vence em 2 minutos, o da hora em 2 horas e o do dia em 2 dias', falta('g:m:') === 2 * MINUTO && falta('g:h:') === 2 * HORA && falta('g:d:') === 2 * DIA, b.ler(''));
  caso('o do visitante fica só no cache, por 2 horas, com o hash no lugar do IP', JSON.stringify(visitas(cd)) === JSON.stringify([{ quem: hashDe(IP), n: 3, validade: 'public, max-age=7200' }])
    && soSite(b) && ![...cd.m].some(([k, v]) => (k + v.texto).includes(IP)), visitas(cd));
  await pedir('validade', comBanco(b));
  caso('busca guardada não conta no freio', b.conta('g:h:') === 3 && pedidos.length === 1, b.conta('g:h:'));

  // quem é o mesmo visitante
  const visitantes = async (...ips) => {
    const c = cacheDeMentira();
    comCache(c);
    const funcao = await novaCopia();
    for (const [i, ip] of ips.entries()) await pedir(`visita ${i}`, comBanco(bancoDeMentira()), { ip, funcao });
    return visitas(c).map(v => v.quem);
  };
  for (const [nome, ips, espera] of [
    ['sem o cabeçalho do IP: "sem-ip"', [null], ['sem-ip']],
    ['IPv4 conta inteiro', ['203.0.113.7', '203.0.113.8'], ['203.0.113.7', '203.0.113.8']],
    ['IPv6 conta pelo /64, escrito de qualquer jeito', ['2001:db8:0:1::1', '2001:0DB8:0000:0001:aaaa:bbbb:cccc:dddd', '2001:db8:0:1:0:0:0:2', '2001:db8::1:9:9:9:9'], ['2001:db8:0:1::/64']],
    ['IPv6 de outro /64 é outro visitante', ['2001:db8:0:1::1', '2001:db8:0:2::1', '2001:db8::1'], ['2001:db8:0:1::/64', '2001:db8:0:2::/64', '2001:db8:0:0::/64']],
    ['IPv4 escrito como IPv6 conta como o IPv4', ['203.0.113.7', '::ffff:203.0.113.7', '::FFFF:cb00:7107'], ['203.0.113.7']],
    ['endereço que não dá para ler: o texto inteiro', ['2001:db8::zz', '2001:db8::1::2'], ['2001:db8::zz', '2001:db8::1::2']],
  ]) {
    const v = await visitantes(...ips);
    caso(nome, JSON.stringify([...v].sort()) === JSON.stringify(espera.map(hashDe).sort()), v);
  }

  for (const [nome, t] of Object.entries(TETOS).filter(([, t]) => !t.visita)) {
    let c = comModelos();
    b = bancoDeMentira();
    for (const k of t.chaves()) b.por(k, t.teto - 15);
    const antes = b.gravadas();
    n8n(deCima({ chamadas: 3 }));
    const x = await pedir('teto', comBanco(b));
    caso(`${nome} sem lugar: "limite" com as lojas, sem n8n, sem guardar e sem deixar marca`, limitou(x) && x.j.lojas.length === 3 && x.freio === 'banco' && pedidos.length === 0
      && c.m.size === 1, [x.j, [...c.m.keys()]]);
    caso(`${nome} sem lugar: a recusa só lê, não grava nada no banco`, b.gravadas() === antes && t.outros.every(p => b.conta(p) === 0), b.gravadas() - antes);
    for (const k of t.chaves()) b.por(k, t.teto - 16);
    const y = await pedir('teto', comBanco(b));
    caso(`${nome} com lugar para uma reserva exata: passa`, y.origem === 'n8n' && y.j.shopee.ok === true && y.freio === 'banco', y.j);

    // a vaga some entre conferir e gravar (outro pedido chegou antes)
    c = comModelos();
    b = bancoDeMentira();
    const batch = b.batch;
    let vez = 0;
    b.batch = (cs) => { if (++vez === 1) for (const k of t.chaves()) b.por(k, t.teto - 15); return batch(cs); };
    n8n(deCima({ chamadas: 3 }));
    const z = await pedir('corrida', comBanco(b));
    caso(`${nome}, a vaga some na corrida: recusa, desfaz as outras reservas e não conta para o visitante`, limitou(z) && visitas(c).length === 0 && pedidos.length === 0 && vez === 2 && t.outros.every(p => b.conta(p) === 0)
      && t.chaves().every(k => b.conta(k) === t.teto - 15), b.ler(''));
  }

  // limpeza do vencido: só nos segundos múltiplos de 20
  const redondo = Math.ceil(agora / 20000) * 20000;
  b = bancoDeMentira();
  comCache(undefined);
  n8n(deCima({ chamadas: 3 }));
  b.por('g:h:1', 5, redondo - 1);
  b.por('g:h:2', 5, redondo + DIA);
  agora = redondo + 1000;
  await pedir('limpeza', comBanco(b));
  const antes = b.ler('').some(x => x.chave === 'g:h:1');
  agora = redondo;
  const l = await pedir('limpeza', comBanco(b));
  caso('contador vencido é apagado de tempos em tempos; o que vale fica', antes && b.ler('').every(x => x.chave !== 'g:h:1') && b.ler('').some(x => x.chave === 'g:h:2') && l.origem === 'n8n', b.ler(''));

  n8n(deCima({ chamadas: 3 }));
  const fora = async () => { throw new Error('banco fora'); };
  const lento = bancoDeMentira();
  for (const [nome, ruim] of [['ao conferir', { prepare: () => ({ bind: () => ({ all: fora }) }), batch: fora }], ['ao gravar', { ...lento, batch: fora }]]) {
    comCache(cacheDeMentira());
    const q = await pedir('banco fora', comBanco(ruim));
    comCache(undefined);
    const nada = await pedir('banco fora', comBanco(ruim));
    caso(`banco com erro ${nome}: conta no cache (ou em lugar nenhum, sem ele) e a busca continua`, q.j.shopee.ok === true && q.freio === 'cache' && nada.j.shopee.ok === true && nada.freio === 'nada', [q.freio, nada.freio]);
  }

  // o banco cai entre a reserva e o acerto
  b = bancoDeMentira();
  const batch = b.batch;
  let vez = 0;
  b.batch = (x) => (++vez === 1 ? batch(x) : Promise.reject(new Error('caiu')));
  const a = await pedir('cai no acerto', comBanco(b));
  caso('banco que cai na hora do acerto: a busca sai e a conta fica no pior caso', a.j.shopee.ok === true && b.conta('g:h:') === 16, b.conta('g:h:'));
  Date.now = relogio;
}

console.log('\n=== Freio sem o banco (cache) ===');
{
  const relogio = Date.now;
  let agora = Math.floor(relogio() / HORA) * HORA + 10 * MINUTO;
  Date.now = () => agora;
  padrao = await novaCopia();
  const dono = { ip: IP };
  const SITE = `${BASE}/freio/g`, VISITA = `${BASE}/freio/v:${hashDe(IP)}`;
  const janela = { m: () => Math.floor(agora / MINUTO), h: () => Math.floor(agora / HORA), d: () => Math.floor(agora / DIA) };
  const conta = (c, chave, letra) => { const x = JSON.parse(c.m.get(chave)?.texto ?? '{}')[letra]; return x?.janela === janela[letra]() ? x.n : null; };
  const contas = (c) => [conta(c, SITE, 'm'), conta(c, SITE, 'h'), conta(c, SITE, 'd'), conta(c, VISITA, 'h')];
  const c = cacheDeMentira();
  comCache(c);
  n8n(deCima({ chamadas: 3 }));
  for (const t of ['um', 'dois', 'tres']) await pedir(`termo ${t}`, undefined, dono);
  const g = await pedir('termo um');
  caso('cada busca nova soma o que gastou nos quatro contadores; a guardada não conta', JSON.stringify(contas(c)) === '[9,9,9,9]' && pedidos.length === 3, contas(c));
  caso('os contadores ficam em 2 entradas só: a do site por 2 dias, a do visitante por 2 horas', [...c.m.keys()].filter(k => k.includes('/freio/')).length === 2
    && c.m.get(SITE).validade === 'public, max-age=172800' && c.m.get(VISITA).validade === 'public, max-age=7200', [...c.m.keys()]);
  caso('x-freio "cache" na busca nova; a guardada não traz x-freio', (await pedir('termo quatro', undefined, dono)).freio === 'cache' && g.freio === null && g.origem === 'guardado', g.freio);
  agora += MINUTO;
  await pedir('termo cinco', undefined, dono);
  caso('virou o minuto: o contador do minuto recomeça, os outros continuam', JSON.stringify(contas(c)) === '[3,15,15,15]', contas(c));
  // a busca atravessa a virada e, no meio, outro pedido já abriu o minuto novo
  n8n(deCima({ chamadas: 3 }));
  const f = globalThis.fetch;
  globalThis.fetch = async (...a) => {
    agora += MINUTO;
    const site = JSON.parse(c.m.get(SITE).texto);
    site.m = { janela: janela.m(), n: 40 };
    c.m.set(SITE, { texto: JSON.stringify(site), validade: 'x' });
    return f(...a);
  };
  await pedir('termo seis', undefined, dono);
  caso('acerto depois da virada não mexe no minuto novo', JSON.stringify(contas(c)) === '[40,18,18,18]', contas(c));

  for (const [nome, t] of Object.entries(TETOS)) {
    padrao = await novaCopia();
    const d = comModelos();
    const por = (n, j = janela[t.letra]()) => d.m.set(t.visita ? VISITA : SITE, { texto: JSON.stringify({ [t.letra]: { janela: j, n } }) });
    por(t.teto - 15);
    d.m.set(`${BASE}/termo?q=pronto`, { texto: JSON.stringify({ ok: true, termo: 'pronto', shopee: { ok: true, achados: 1, itens: [ITEM] }, lojas: [] }) });
    const cheio = d.m.size;
    n8n(deCima({ chamadas: 3 }));
    const x = await pedir('termo novo', undefined, dono);
    caso(`${nome} cheio no cache: "limite" com as lojas, sem n8n, sem guardar nada`, limitou(x) && x.j.lojas.length === 3 && x.freio === (t.visita ? 'copia' : 'cache') && pedidos.length === 0 && d.m.size === cheio, [x.j, [...d.m.keys()]]);
    caso(`${nome} cheio no cache: busca já guardada continua saindo`, (await pedir('pronto')).origem === 'guardado' && pedidos.length === 0);
    por(t.teto - 16);
    caso(`${nome} com lugar para uma reserva no cache: passa`, (await pedir('termo novo', undefined, dono)).origem === 'n8n' && pedidos.length === 1);
    padrao = await novaCopia();
    por(t.teto, janela[t.letra]() - 1);
    caso(`${nome} cheio na janela passada não conta`, (await pedir('termo novo dois', undefined, dono)).origem === 'n8n' && conta(d, t.visita ? VISITA : SITE, t.letra) === 3);
  }
  Date.now = relogio;
  comCache(undefined);
  caso('sem banco e sem cache: deixa passar, x-freio "nada"', (await pedir('termo solto')).freio === 'nada');
}

console.log('\n=== Teto do visitante na memória da cópia ===');
{
  const relogio = Date.now;
  let agora = Math.floor(relogio() / HORA) * HORA + 10 * MINUTO;
  Date.now = () => agora;
  const dono = { ip: IP };
  const env = (b) => ({ BUSCA_CHAVE: CHAVE, BUSCA_DB: b });
  const passou = (xs) => xs.filter(x => x.origem === 'n8n').length;
  const segurou = (x) => limitou(x) && x.freio === 'copia';
  const paralelos = (nome, n, b, op) => Promise.all(Array.from({ length: n }, (_, i) => pedir(`${nome} ${i}`, env(b), op)));

  padrao = await novaCopia();
  let c = comModelos();
  let b = bancoDeMentira();
  n8n(deCima({ chamadas: 3 }), 60);
  const seis = paralelos('junto', 6, b, dono);
  await dormir(30);
  const outro = await pedir('de outra pessoa', env(b), { ip: '198.51.100.9' });
  let xs = await seis;
  caso('6 pedidos paralelos do mesmo visitante, termos diferentes: 3 passam (48 / 16), 3 saem com "limite" e as lojas', passou(xs) === 3 && xs.filter(x => segurou(x) && x.j.lojas.length === 3).length === 3, xs.map(x => x.freio));
  caso('na mesma hora outro visitante passa', outro.origem === 'n8n' && pedidos.length === 4 && b.conta('g:m:') === 12, [pedidos.length, b.conta('g:m:')]);

  // o acerto devolve na memória: gastou 9, cabe até passar de 32
  n8n(deCima({ chamadas: 3 }));
  xs = [];
  for (let i = 0; i < 9; i++) xs.push(await pedir(`seguido ${i}`, env(bancoDeMentira()), dono));
  caso('o acerto devolve na memória: com 9 gastas no minuto cabem mais 8 buscas de 3', passou(xs) === 8 && segurou(xs[8]), xs.map(x => x.origem));

  padrao = await novaCopia();
  c = comModelos();
  b = bancoDeMentira();
  for (const j of janelas(MINUTO)) b.por(`g:m:${j}`, 96);
  xs = [];
  for (let i = 0; i < 5; i++) xs.push(await pedir(`site cheio ${i}`, env(b), dono));
  const cheias = xs.every(x => limitou(x) && x.freio === 'banco');
  for (const j of janelas(MINUTO)) b.por(`g:m:${j}`, 0);
  caso('recusa do site desfaz a do visitante: abriu vaga, os 3 dele passam', cheias && passou(await paralelos('abriu', 3, b, dono)) === 3, xs.map(x => x.freio));

  // hora: 10 buscas de 16, uma por minuto
  const hora = async (antes) => {
    padrao = await novaCopia();
    c = comModelos();
    n8n(deCima({ chamadas: 16 }));
    const ys = [];
    for (let i = 0; i < 11; i++) {
      agora += MINUTO;
      await antes();
      ys.push(await pedir(`hora ${i}`, env(bancoDeMentira()), dono));
    }
    agora -= 11 * MINUTO;
    return passou(ys) === 10 && segurou(ys[10]);
  };
  caso('hora do visitante (160) vale com o cache zerado, enquanto a cópia vive', await hora(() => c.m.clear()));
  caso('hora do visitante vale com a memória zerada, enquanto o cache vive', await hora(async () => { padrao = await novaCopia(); }));

  // tamanho da memória: 5000 visitantes depois, o mais antigo saiu; antes disso, não
  padrao = await novaCopia();
  comCache(undefined);
  n8n(deCima({ chamadas: 16 }));
  await paralelos('antigo', 3, undefined, dono);
  for (let i = 0; i < 4999; i++) await pedir('multidao', undefined);
  const ainda = await pedir('antigo ainda', undefined, dono);
  await pedir('multidao', undefined);
  const saiu = await pedir('antigo saiu', undefined, dono);
  caso('a memória guarda no máximo 5000 visitantes e apaga o mais antigo', segurou(ainda) && saiu.origem === 'n8n', [ainda.freio, saiu.origem]);
  Date.now = relogio;
  padrao = await novaCopia();
}

console.log('\n=== Seis buscas novas por cópia ===');
{
  for (const [nome, c] of [['sem o banco', comModelos()], ['sem banco e sem cache', undefined]]) {
    const funcao = await novaCopia();
    comCache(c);
    c?.m.set(`${BASE}/termo?q=pronto`, { texto: JSON.stringify({ ok: true, termo: 'pronto', shopee: { ok: true, achados: 1, itens: [ITEM] }, lojas: [] }) });
    n8n(deCima({ chamadas: 3 }), 100);
    const rajada = Promise.all(Array.from({ length: 200 }, (_, i) => pedir(`portao ${i}`, undefined, { ip: `198.51.100.${i + 1}`, funcao })));
    await dormir(40);
    if (c) {
      const [igual, pronto] = await Promise.all([pedir('portao 0', undefined, { funcao }), pedir('pronto', undefined, { funcao })]);
      caso('com o portão cheio, termo já em andamento espera a resposta e termo guardado continua saindo', igual.origem === 'guardado' && igual.j.shopee.ok === true && pronto.origem === 'guardado', [igual.origem, pronto.origem]);
    }
    const xs = await rajada;
    const recusados = xs.filter(x => x.origem === 'freio');
    caso(`${nome}, 200 termos ao mesmo tempo na mesma cópia: 6 chamadas ao n8n, o resto "limite" com x-freio "copia"`, pedidos.length === 6 && recusados.length === 194
      && recusados.every(x => limitou(x) && x.freio === 'copia' && x.j.lojas.length === (c ? 3 : 0)), pedidos.length);
    caso(`${nome}: acabou a rajada, volta a buscar`, (await pedir('portao depois', undefined, { funcao })).origem === 'n8n');
  }
  const funcao = await novaCopia();
  const c = comModelos();
  const b = bancoDeMentira();
  const env = { BUSCA_CHAVE: CHAVE, BUSCA_DB: b };
  n8n(deCima({ chamadas: 3 }), 100);
  const seis = Promise.all(Array.from({ length: 6 }, (_, i) => pedir(`cheio ${i}`, env, { funcao })));
  await dormir(40);
  const [idas, gravadas] = [c.idas, b.gravadas()];
  const x = await pedir('mais um', env, { funcao });
  caso('recusa do portão: nada no banco e só 3 leituras no cache (resposta, marca e lojas)', x.freio === 'copia' && c.idas - idas === 3 && b.gravadas() === gravadas && ![...c.m.keys()].some(k => k.includes('mais')), c.idas - idas);
  await seis;
}

console.log('\n=== Lista fechada pelo fluxo ===');
{
  for (const [motivo, segundos] of [['limite', 60], ['desligada', 300]]) {
    const c = comModelos();
    const b = bancoDeMentira();
    const env = { BUSCA_CHAVE: CHAVE, BUSCA_DB: b };
    n8n(deCima({ chamadas: 3 }));
    await pedir('guardado antes', env);
    const semMarca = !c.m.has(`${BASE}/fechada`);
    n8n(deCima({ chamadas: 0, shopee: { ok: false, motivo, achados: 0, itens: [] } }));
    const x = await pedir('primeiro', env);
    caso(`"${motivo}" do fluxo: fecha a lista por ${segundos} segundos (busca boa não fecha)`, semMarca && x.origem === 'n8n' && c.m.get(`${BASE}/fechada`)?.validade === `public, max-age=${segundos}`, [...c.m]);
    const gravadas = b.gravadas();
    const y = await pedir('segundo', env, { funcao: await novaCopia() });
    caso(`"${motivo}": outro termo responde o motivo com as lojas, sem n8n, sem reservar e sem guardar`, semShopee(y, motivo) && y.origem === 'freio' && y.freio === 'fluxo' && y.j.lojas.length === 3
      && pedidos.length === 1 && b.gravadas() === gravadas && ![...c.m.keys()].some(k => k.includes('segundo')), y.j);
    caso(`"${motivo}": busca já guardada continua saindo`, (await pedir('guardado antes', env)).j.shopee.ok === true);
    c.m.delete(`${BASE}/fechada`);
    caso(`"${motivo}": o aviso venceu, volta a perguntar`, (await pedir('segundo', env)).origem === 'n8n' && pedidos.length === 2);
  }
  const c = comModelos();
  n8n(new Error('caiu'));
  await pedir('falhou');
  caso('falha comum não fecha a lista', !c.m.has(`${BASE}/fechada`));
}

console.log('\n=== Mesmo termo ao mesmo tempo ===');
{
  const voo = `${BASE}/voo?q=viral`, termo = `${BASE}/termo?q=viral`;
  const b = bancoDeMentira();
  const env = { BUSCA_CHAVE: CHAVE, BUSCA_DB: b };
  let c = cacheDeMentira();
  comCache(c);
  n8n(deCima({ chamadas: 3 }), 100);
  let xs = await Promise.all(Array.from({ length: 50 }, (_, i) => pedir('viral', env, { ip: `198.51.100.${i + 1}` })));
  caso('50 pedidos do mesmo termo no mesmo instante: 1 chamada ao n8n e a mesma lista para todos', pedidos.length === 1 && xs.every(x => x.texto === xs[0].texto && x.j.shopee.ok === true)
    && xs.filter(x => x.origem === 'guardado').length === 49 && b.conta('g:h:') === 3, [pedidos.length, b.conta('g:h:')]);

  // outra cópia da função: só a marca no cache avisa
  const copia = await novaCopia();
  c = cacheDeMentira();
  comCache(c);
  n8n(deCima({ chamadas: 3 }), 100);
  const primeiro = pedir('viral', env);
  await dormir(30);
  const marca = JSON.parse(c.m.get(voo)?.texto ?? '{}');
  const validade = c.m.get(voo)?.validade;
  const segundo = await pedir('viral', env, { funcao: copia });
  await primeiro;
  caso('a marca no cache vale por 18 segundos e faz outra cópia da função esperar', marca.ate > Date.now() + 16000 && marca.ate <= Date.now() + 18000 && validade === 'public, max-age=18' && c.m.get(termo) && !c.m.has(voo)
    && pedidos.length === 1 && segundo.origem === 'guardado' && segundo.j.shopee.ok === true, [marca, pedidos.length]);

  const comMarca = (ate, resposta = deCima({ chamadas: 3 }), demora = 0) => { c = comModelos(); c.m.set(voo, { texto: JSON.stringify({ ate }) }); n8n(resposta, demora); };
  comMarca(Date.now() - 1);
  const t = Date.now();
  let x = await pedir('viral', env);
  caso('marca vencida: busca nova na hora', x.origem === 'n8n' && pedidos.length === 1 && Date.now() - t < 300 && !c.m.has(voo));
  await comRelogio(async () => {
    comMarca(Date.now() + 3000, undefined, 500);
    xs = await Promise.all(Array.from({ length: 10 }, () => pedir('viral', env)));
  });
  caso('a marca vence sem resposta: um só assume a busca e os outros 9 recebem a dele', pedidos.length === 1 && xs.filter(y => y.origem === 'n8n').length === 1 && xs.every(y => y.j.shopee.ok === true) && !c.m.has(voo), xs.map(y => y.origem));
  await comRelogio(async () => {
    comMarca(Date.now() + 18000);
    const de = Date.now();
    const p = pedir('viral', env);
    await dormir(50);
    c.m.delete(voo);
    x = await p;
    x.levou = Date.now() - de;
  });
  caso('a marca saiu sem resposta (freio recusou o primeiro): não espera até o fim', x.origem === 'n8n' && x.levou < 1000, x.levou);

  // n8n lento, no limite dos 15 segundos
  const b2 = bancoDeMentira();
  await comRelogio(async () => {
    c = comModelos();
    n8n(new Error('estourou'), 15000);
    xs = await Promise.all(Array.from({ length: 20 }, () => pedir('viral', { BUSCA_CHAVE: CHAVE, BUSCA_DB: b2 })));
  });
  caso('n8n estoura os 15 segundos: 1 chamada, 1 reserva inteira, e quem esperava recebe a falha', pedidos.length === 1 && b2.conta('g:d:') === 16 && xs.every(y => semShopee(y, 'sem_resposta')), [pedidos.length, b2.conta('g:d:')]);

  // quem buscava sumiu: a marca fica e a resposta nunca chega
  const b3 = bancoDeMentira();
  await comRelogio(async () => {
    comMarca(Date.now() + 18000);
    const de = Date.now();
    xs = await Promise.all(Array.from({ length: 20 }, () => pedir('viral', { BUSCA_CHAVE: CHAVE, BUSCA_DB: b3 })));
    xs.levou = Date.now() - de;
  });
  caso('fim da espera, aos 17 segundos: "sem_resposta" com as lojas, sem chamar o n8n, sem reservar e sem guardar', xs.levou === 17000 && pedidos.length === 0 && b3.gravadas() === 0 && !c.m.has(termo)
    && xs.every(y => semShopee(y, 'sem_resposta') && y.origem === 'espera' && y.freio === null && y.j.lojas.length === 3), [xs.levou, pedidos.length, xs[0].origem]);

  // o plano grátis do Cloudflare deixa 50 chamadas (cache e fetch) por pedido: a marca some em cada ponto da espera
  let pior = 0, tarde = 0;
  await comRelogio(async () => {
    for (let some = 0; some <= 17000; some += 500) {
      comMarca(Date.now() + 18000, deCima({ chamadas: 3, shopee: { ok: false, motivo: 'limite', achados: 0, itens: [] } }));
      const de = Date.now();
      const p = pedir('viral');
      await dormir(some);
      c.m.delete(voo);
      const y = await p;
      pior = Math.max(pior, c.idas + pedidos.length);
      if (y.origem === 'n8n' && y.freio === 'cache') tarde = Math.max(tarde, Date.now() - de);
    }
  });
  caso(`pior caminho (esperou, assumiu e buscou contando no cache): ${pior} chamadas ao cache e ao n8n, no máximo 40`, pior > 30 && pior <= 40 && tarde > 14000, [pior, tarde]);
}

console.log('\n=== Só os botões das lojas (so=lojas) ===');
{
  const env = { BUSCA_CHAVE: CHAVE, BUSCA_DB: bancoDeMentira() };
  const so = { so: 'lojas' };
  let c = cacheDeMentira();
  comCache(c);
  n8n({ ok: true, modelos: { ...MODELOS, amazon: 'https://golpe.example/s?k={m}' } });
  let x = await pedir('Air Fryer', env, so);
  const u = new URL(pedidos[0].url);
  caso('sem modelos guardados: pergunta ao n8n só os modelos, com a chave no cabeçalho', pedidos.length === 1 && u.searchParams.get('so') === 'modelos' && !u.searchParams.has('q')
    && pedidos[0].op.headers['x-chave'] === CHAVE && pedidos[0].op.redirect === 'manual' && pedidos[0].op.signal instanceof AbortSignal, pedidos[0].url);
  caso('devolve só ok, termo e lojas (a de host errado fora), 5 minutos no navegador', JSON.stringify(x.j) === JSON.stringify({ ok: true, termo: 'air fryer', lojas: [
    { id: 'mercadolivre', nome: 'Mercado Livre', url: 'https://lista.mercadolivre.com.br/air-fryer?matt_word=teste&matt_tool=11112222' },
    { id: 'magalu', nome: 'Magalu', url: 'https://www.magazinevoce.com.br/magazineteste/busca/air+fryer/' },
  ] }) && x.origem === 'n8n' && x.r.headers.get('cache-control') === 'public, max-age=300', x.j);
  caso('os modelos ficam guardados por 7 dias', c.m.get(`${BASE}/modelos`)?.validade === 'public, max-age=604800');
  x = await pedir('mochila', env, so);
  caso('com modelos guardados não chama o n8n', pedidos.length === 1 && x.origem === 'guardado' && x.j.lojas.length === 2 && x.j.lojas[0].url.includes('/mochila?'), x.j);
  caso('não passa pelo freio nem deixa marca de busca em andamento', env.BUSCA_DB.ler('').length === 0 && ![...c.m.keys()].some(k => /voo|freio/.test(k)) && x.freio === null, [...c.m.keys()]);

  const PEDIDOS = `${BASE}/modelos-pedidos`;
  const vazia = (y) => y.r.status === 200 && y.j.ok === true && y.j.lojas.length === 0 && y.r.headers.get('cache-control') === 'no-store';
  for (const nome of ['com cache', 'sem cache']) {
    c = nome === 'com cache' ? cacheDeMentira() : undefined;
    comCache(c);
    n8n({ ok: true, modelos: MODELOS }, 60);
    const funcao = await novaCopia();
    const rajada = Promise.all(Array.from({ length: 50 }, () => pedir('mochila', env, { ...so, funcao })));
    await dormir(30);
    if (c) {
      const marcada = c.m.get(PEDIDOS)?.validade;
      const y = await pedir('mochila', env, { ...so, funcao: await novaCopia() });
      caso('a marca de 60 segundos entra antes da pergunta e vale para outra cópia', marcada === 'public, max-age=60' && vazia(y) && y.origem === 'guardado' && pedidos.length === 1, marcada);
    }
    const ys = await rajada;
    caso(`rajada de 50 ${nome} e sem modelos: 1 pergunta ao n8n; os outros saem sem lojas e sem ficar no navegador`, pedidos.length === 1 && ys.filter(vazia).length === 49 && ys.filter(y => y.j.lojas.length === 3).length === 1, pedidos.length);
  }

  c = cacheDeMentira();
  comCache(c);
  n8n(new Error('caiu'));
  const funcao = await novaCopia();
  x = await pedir('mochila', env, { ...so, funcao });
  caso('n8n fora: lojas vazias, sem ficar no navegador, e a marca fica por 60 segundos', vazia(x) && x.origem === 'n8n' && c.m.size === 1 && c.m.get(PEDIDOS)?.validade === 'public, max-age=60', [x.j, [...c.m]]);
  await pedir('mochila', env, { ...so, funcao });
  c.m.clear();
  await pedir('mochila', env, { ...so, funcao });
  caso('com a marca (no cache ou na memória) não pergunta de novo', pedidos.length === 1);
  x = await pedir('..', env, so);
  caso('termo inválido: 400, sem chamar o n8n', x.r.status === 400 && x.j.motivo === 'termo' && pedidos.length === 1, x.j);
}

console.log('\n=== Mais vendidos do Mercado Livre (so=ml) ===');
{
  const env = { BUSCA_CHAVE: CHAVE, BUSCA_DB: bancoDeMentira() };
  const itemMl = (i, extra = {}) => ({ id: `MLB${i}`, nome: `Produto ${i}`, foto: `https://http2.mlstatic.com/D_${i}-F.jpg`, link: `https://www.mercadolivre.com.br/p/MLB${i}?matt_word=teste&matt_tool=11112222`, ...extra });
  const CATS = [{ nome: 'Air fryers' }, { nome: 'Fornos' }, { nome: 'Panelas' }];
  const ml = (extra = {}) => ({ ok: true, termo: 'x', categorias: CATS, escolhida: 0, itens: [itemMl(1), itemMl(2)], visto: '2026-12-23T18:04:00.000Z', ...extra });
  let c = cacheDeMentira();
  comCache(c);
  let funcao = await novaCopia();
  const so = (mais) => ({ so: 'ml', funcao, ...mais });
  n8n(ml());
  let x = await pedir('  Air   FRYER ', env, so());
  let u = new URL(pedidos[0].url);
  caso('chama o webhook busca-ml no mesmo host, com termo limpo, c e a chave no cabeçalho', pedidos.length === 1 && u.origin === 'https://n8n-production-4226.up.railway.app' && u.pathname === '/webhook/busca-ml'
    && u.searchParams.get('q') === 'air fryer' && u.searchParams.get('c') === '0' && pedidos[0].op.headers['x-chave'] === CHAVE && pedidos[0].op.redirect === 'manual' && pedidos[0].op.signal instanceof AbortSignal && !u.href.includes(CHAVE), u.href);
  caso('devolve o formato combinado, 5 minutos no navegador', JSON.stringify(x.j) === JSON.stringify({ ok: true, termo: 'air fryer', categorias: CATS, escolhida: 0, itens: [itemMl(1), itemMl(2)], visto: '2026-12-23T18:04:00.000Z' })
    && x.r.status === 200 && x.origem === 'n8n' && x.r.headers.get('cache-control') === 'public, max-age=300' && x.r.headers.get('x-robots-tag') === 'noindex', x.j);
  caso('com lista: guardada por 1 hora, por termo e categoria', c.m.get(`${BASE}/ml3?q=air%20fryer&c=0`)?.validade === 'public, max-age=3600', [...c.m.keys()]);
  x = await pedir('air fryer', env, so({ c: '0' }));
  caso('o mesmo termo e categoria sai do guardado', pedidos.length === 1 && x.origem === 'guardado' && x.j.itens.length === 2);
  n8n(ml({ categorias: CATS.slice(0, 1), provisoria: true }));
  x = await pedir('cafeteira', env, so());
  caso('categoria provisória: aparece, mas fica guardada só 5 minutos, e o aviso não sai na resposta', x.j.ok === true && !('provisoria' in x.j) && c.m.get(`${BASE}/ml3?q=cafeteira&c=0`)?.validade === 'public, max-age=300', x.j);
  n8n(ml({ escolhida: 1, itens: [itemMl(7)] }));
  x = await pedir('air fryer', env, so({ c: '1' }));
  caso('outra categoria é outra busca, guardada à parte', pedidos.length === 1 && new URL(pedidos[0].url).searchParams.get('c') === '1' && x.j.escolhida === 1 && x.j.itens[0].id === 'MLB7' && c.m.has(`${BASE}/ml3?q=air%20fryer&c=1`), x.j);
  caso('não toca no banco nem deixa marca da busca da Shopee', env.BUSCA_DB.ler('').length === 0 && ![...c.m.keys()].some(k => /voo|\/freio|\/termo/.test(k)), [...c.m.keys()]);

  n8n(ml());
  for (const ruim of ['3', '-1', 'MLB111', '01', '0,1']) {
    x = await pedir('air fryer', env, so({ c: ruim }));
    caso(`c=${ruim}: 400, sem chamar o n8n`, x.r.status === 400 && x.j.motivo === 'categoria' && pedidos.length === 0, x.j);
  }
  x = await pedir('..', env, so());
  caso('termo inválido: 400, sem chamar o n8n', x.r.status === 400 && x.j.motivo === 'termo' && pedidos.length === 0);
  await pedir('fone', { ...env, BUSCA_URL: 'https://n8n.example/webhook/x' }, so());
  caso('com BUSCA_URL, o webhook é o vizinho dele', pedidos[0].url.startsWith('https://n8n.example/webhook/busca-ml?'), pedidos[0].url);

  // higiene
  const ruins = {
    'id torto': { id: 'MLBU3' }, 'id com caminho': { id: 'MLB3/../x' }, 'sem nome': { nome: ' ' }, 'nome que não é texto': { nome: { a: 1 } },
    'foto http': { foto: 'http://http2.mlstatic.com/a.jpg' }, 'foto de outro host': { foto: 'https://golpe.example/a.jpg' }, 'foto de host parecido': { foto: 'https://http2.mlstatic.com.golpe.example/a.jpg' },
    'link http': { link: 'http://www.mercadolivre.com.br/p/MLB3' }, 'link de outro host': { link: 'https://golpe.example/p/MLB3' }, 'link javascript:': { link: 'javascript:alert(1)' },
    'link de outro produto': { link: 'https://www.mercadolivre.com.br/p/MLB4' }, 'link de vitrine': { link: 'https://www.mercadolivre.com.br/social/alguem' }, 'link com usuário na frente': { link: 'https://a:b@www.mercadolivre.com.br/p/MLB3' },
  };
  n8n(ml({ itens: [itemMl(1), ...Object.values(ruins).map(r => itemMl(3, r)), null, 'x'] }));
  x = await pedir('higiene', env, so());
  caso(`descarta: ${Object.keys(ruins).join(', ')}`, x.j.itens?.length === 1 && x.j.itens[0].id === 'MLB1', x.j);
  n8n(ml({ categorias: [{ nome: 'c'.repeat(90), id: 'MLB9' }, ...CATS], itens: Array.from({ length: 15 }, (_, i) => itemMl(i + 1, { nome: 'n'.repeat(300), preco: 10 })), chave: CHAVE }));
  x = await pedir('muitos', env, so());
  caso('no máximo 10 itens e 3 categorias, nomes cortados (140 e 60), sem campo a mais', x.j.itens.length === 10 && x.j.categorias.length === 3 && x.j.itens[0].nome.length === 140 && x.j.categorias[0].nome.length === 60
    && Object.keys(x.j.itens[0]).join() === 'id,nome,foto,link' && Object.keys(x.j.categorias[0]).join() === 'nome' && !x.texto.includes(CHAVE), x.j.categorias);

  // sem lista
  const semLista = {
    'fluxo sem lista': { ok: false, motivo: CHAVE }, 'erro de rede': new Error(CHAVE), 'erro 500': new Response('x', { status: 500 }), 'resposta que não é JSON': new Response('<html>'), 'lista vazia': ml({ itens: [] }),
    'só item ruim': ml({ itens: [itemMl(1, { foto: null })] }), 'sem categorias': ml({ categorias: [] }), 'categoria sem nome': ml({ categorias: [CATS[0], { nome: '' }] }), 'outra categoria que não a pedida': ml({ escolhida: 2 }),
  };
  let n = 0;
  for (const [nome, resp] of Object.entries(semLista)) {
    n8n(resp);
    const termo = `sem lista ${++n}`;
    x = await pedir(termo, env, so());
    const validade = c.m.get(`${BASE}/ml3?q=${encodeURIComponent(termo)}&c=0`)?.validade;
    caso(`${nome}: ok false, guardada por 5 minutos, fora do navegador`, x.r.status === 200 && JSON.stringify(x.j) === JSON.stringify({ ok: false, motivo: 'sem_lista', termo }) && validade === 'public, max-age=300' && x.r.headers.get('cache-control') === 'no-store', [x.j, validade]);
  }
  x = await pedir(`sem lista ${n}`, env, so());
  caso('dentro dos 5 minutos não pergunta de novo', pedidos.length === 1 && x.origem === 'guardado' && x.j.ok === false);
  n8n(ml());
  x = await pedir('sem chave', {}, so());
  caso('sem BUSCA_CHAVE: não chama o n8n e não guarda', x.j.ok === false && pedidos.length === 0 && !c.m.has(`${BASE}/ml3?q=sem%20chave&c=0`), x.j);

  // teto
  const noTeto = async (nome) => {
    // com o relógio de mentira, o minuto não vira no meio da rajada
    funcao = await novaCopia();
    n8n(ml());
    const xs = await comRelogio(() => Promise.all(Array.from({ length: 60 }, (_, i) => pedir(`${nome} ${i}`, env, so()))));
    const freados = xs.filter(y => y.origem === 'freio');
    caso(`rajada de 60 termos ${nome}: 40 buscas; as outras saem com "limite", sem guardar`, pedidos.length === 40 && freados.length === 20 && freados.every(y => y.j.ok === false && y.j.motivo === 'limite' && y.r.headers.get('cache-control') === 'no-store')
      && (!c || [...c.m.keys()].filter(k => k.includes('/ml3?')).length === 40), [pedidos.length, freados.length]);
  };
  c = undefined; comCache(undefined);
  await noTeto('sem cache');
  c = cacheDeMentira(); comCache(c);
  await noTeto('com cache');
  c = cacheDeMentira(); comCache(c);
  await comRelogio(async () => {
    const agora = Date.now();
    c.m.set(`${BASE}/ml-freio`, { texto: JSON.stringify({ janela: Math.floor(agora / MINUTO), n: 40 }) });
    funcao = await novaCopia();
    n8n(ml());
    x = await pedir('outra copia', env, so());
    caso('o teto do cache vale para outra cópia', x.origem === 'freio' && pedidos.length === 0, x.j);
    c.m.set(`${BASE}/ml-freio`, { texto: JSON.stringify({ janela: Math.floor(agora / MINUTO) - 1, n: 40 }) });
    x = await pedir('outra copia', env, so());
    caso('e zera no minuto seguinte', x.j.ok === true && pedidos.length === 1, x.j);
  });
  caso('no teto do Mercado Livre, a busca da Shopee e os botões seguem', await (async () => {
    funcao = await novaCopia();
    c.m.set(`${BASE}/ml-freio`, { texto: JSON.stringify({ janela: Math.floor(Date.now() / MINUTO), n: 40 }) });
    n8n(deCima());
    const lista = await pedir('mochila', env, { funcao }), lojas = await pedir('mochila', env, { so: 'lojas', funcao });
    return lista.j.shopee.ok === true && lista.origem === 'n8n' && lojas.j.lojas.length === 3 && !('itens' in lista.j) && new URL(pedidos[0].url).pathname === '/webhook/busca-site';
  })());

  // nada de chave nem de IP
  const logs = [], originais = { log: console.log, error: console.error, warn: console.warn };
  for (const k of Object.keys(originais)) console[k] = (...a) => logs.push(a.join(' '));
  const saidas = [];
  comCache(undefined);
  funcao = await novaCopia();
  for (const resp of [ml({ chave: CHAVE }), new Error(CHAVE), { ok: false, motivo: CHAVE }]) { n8n(resp); const y = await pedir('teste', env, so({ ip: IP })); saidas.push(y.texto + JSON.stringify([...y.r.headers])); }
  Object.assign(console, originais);
  caso('nem a chave, nem o IP, nem o hash aparecem na resposta ou em log', ![...saidas, ...logs].some(s => [CHAVE, IP, hashDe(IP)].some(z => s.includes(z))));
}

console.log('\n=== O visitante fecha a página ===');
{
  const c = cacheDeMentira();
  comCache(c);
  const b = bancoDeMentira();
  n8n(deCima({ chamadas: 3 }), 50);
  let entregue;
  const entregou = new Promise((r) => { entregue = r; });
  // a resposta é largada; só o que foi entregue ao waitUntil é esperado
  onRequestGet({ request: new Request('https://www.temdescontos.com.br/api/busca?q=fechou', { headers: { 'cf-connecting-ip': IP } }), env: { BUSCA_CHAVE: CHAVE, BUSCA_DB: b }, waitUntil: (p) => entregue({ p }) });
  const dado = await Promise.race([entregou, dormir(1000)]);
  caso('o trabalho foi entregue ao waitUntil antes de o n8n responder', !!dado && !c.m.has(`${BASE}/termo?q=fechou`));
  await dado?.p;
  caso('e termina inteiro: acertou a conta, guardou a resposta e tirou a marca', b.conta('g:h:') === 3 && c.m.has(`${BASE}/termo?q=fechou`) && !c.m.has(`${BASE}/voo?q=fechou`), [b.ler(''), [...c.m.keys()]]);
}

console.log('\n=== Chave, IP e o que não vai para a tela ===');
{
  comCache(undefined);
  const saidas = [];
  const logs = [];
  const originais = { log: console.log, error: console.error, warn: console.warn };
  for (const k of Object.keys(originais)) console[k] = (...a) => logs.push(a.join(' '));
  const cheio = bancoDeMentira();
  for (const j of janelas(HORA)) cheio.por(`g:h:${j}`, 800);
  for (const resp of [deCima({ chamadas: 7, shopee: { ok: true, parcial: true, achados: 5, itens: [ITEM] } }), new Error(CHAVE), { ok: false, motivo: CHAVE }, deCima({ chave: CHAVE, shopee: { ok: false, motivo: CHAVE } })]) {
    // sem banco, com banco, com banco no teto e na rota só das lojas
    const funcao = await novaCopia();
    for (const [db, op] of [[undefined], [bancoDeMentira()], [cheio], [undefined, { so: 'lojas' }]]) {
      n8n(resp);
      const x = await pedir('teste', { BUSCA_CHAVE: CHAVE, BUSCA_DB: db }, { ...op, ip: IP, funcao });
      saidas.push(x.texto + JSON.stringify([...x.r.headers]));
    }
  }
  Object.assign(console, originais);
  const segredos = [CHAVE, IP, hashDe(IP)];
  caso('nem a chave, nem o IP, nem o hash do visitante aparecem no corpo, nos cabeçalhos ou em log', saidas.length === 16 && ![...saidas, ...logs].some(s => segredos.some(x => s.includes(x))));
  caso('"chamadas" e "parcial" não vão para a tela', !saidas.some(s => /chamadas|parcial/.test(s)));
}

console.log(`\n  ${ok}/${ok + mau} PASS`);
if (mau) process.exitCode = 1;
