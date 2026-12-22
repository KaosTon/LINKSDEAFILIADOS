// Teste integrado do porteiro: o Worker de verdade rodando com AWS, máquina, ntfy, KV e D1 simulados e relógio falso.
// Nada daqui fala com a AWS, com a máquina ou com o celular de verdade: tudo é simulado neste arquivo.
//   node --no-warnings infra/cloudflare/gpu-porteiro/teste.mjs "$PWD/infra/cloudflare/gpu-porteiro/worker.mjs"
// Com um segundo caminho (o código que está no ar, baixado antes de mexer), confere também que o caminho da capa
// ficou igual. Precisa do Node 22.5 ou mais novo (usa node:sqlite). Leva uns 25 segundos (o caso H2 espera de verdade).
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';

const RealDate = Date;
let agoraMs = 0;
class FakeDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(agoraMs); } static now() { return agoraMs; } }
globalThis.Date = FakeDate;
const T = (iso) => RealDate.parse(iso);
const BRT = (ms) => new RealDate(ms - 3 * 3600e3).toISOString().slice(11, 16);
const seg = () => Math.floor(agoraMs / 1000);

const carregar = async (arq) => (await import(pathToFileURL(arq).href)).default;
const NOVO = await carregar(process.argv[2]);
const VELHO = process.argv[3] ? await carregar(process.argv[3]) : null;

const xml = (status, corpo) => new Response(corpo, { status, headers: { 'content-type': 'text/xml' } });
const SEM_PERMISSAO = '<Response><Errors><Error><Code>UnauthorizedOperation</Code><Message>You are not authorized to perform this operation. User: arn:aws:iam::000000000000:user/porteiro-teste is not authorized to perform: ec2:StopInstances on resource: arn:aws:ec2:us-east-1:000000000000:instance/i-teste because no identity-based policy allows the ec2:StopInstances action.</Message></Error></Errors></Response>';

function mundo(op = {}) {
  const o = { permissao: true, timerFunciona: true, desligarAposSeg: 300, bootSeg: 150, jobSeg: 90, capacidadeDesde: 0, apiMortaDesde: Infinity,
    saude: (w) => ({ ok: true, na_fila: 0, gerando: w.gerandoAgora() ? 'job' : null }), ntfy: () => true, ...op };
  const w = { o, estado: 'stopped', ligadaEm: 0, mudaEm: 0, jobs: new Map(), seq: 0, livreDesde: 0, outroAte: 0,
    n: { start: 0, startOk: 0, stop: 0, stopOk: 0, dry: 0, saude: 0, gerar: 0, describe: 0, status: 0, resultado: 0 },
    avisos: [], paradas: [], ligadas: [], gerarCorpos: [], recusados: 0 };
  w.apiNoAr = () => w.estado === 'running' && seg() - w.ligadaEm >= o.bootSeg && seg() < o.apiMortaDesde;
  w.gerandoAgora = () => [...w.jobs.values()].some(j => seg() < j.fim) || seg() < w.outroAte;
  w.avanca = () => {
    const s = seg();
    if (w.estado === 'pending' && s - w.mudaEm >= 30) w.estado = 'running';
    if (w.estado === 'stopping' && s - w.mudaEm >= 60) w.estado = 'stopped';
    if (w.estado === 'running' && s - w.ligadaEm >= o.bootSeg) {
      if (w.gerandoAgora()) w.livreDesde = 0; else if (!w.livreDesde) w.livreDesde = s;
      // o temporizador de ociosidade da própria máquina
      if (o.timerFunciona && w.livreDesde && s - w.livreDesde >= o.desligarAposSeg) { w.estado = 'stopping'; w.mudaEm = s; w.jobs.clear(); w.paradas.push({ em: agoraMs, quem: 'maquina' }); }
    }
  };
  w.ligarPorFora = () => { w.estado = 'running'; w.ligadaEm = seg() - o.bootSeg; w.mudaEm = seg(); w.livreDesde = 0; w.jobs.clear(); w.ligadas.push({ em: agoraMs, quem: 'outro' }); };
  w.fetch = async (url, init = {}) => {
    w.avanca();
    const u = new URL(String(url)), s = seg();
    if (u.hostname === 'ec2.us-east-1.amazonaws.com') {
      const p = new URLSearchParams(init.body), acao = p.get('Action');
      if (!/^AWS4-HMAC-SHA256 Credential=CHAVETESTE\/\d{8}\/us-east-1\/ec2\/aws4_request, SignedHeaders=content-type;host;x-amz-date, Signature=[0-9a-f]{64}$/.test((init.headers || {}).authorization || '')) throw new Error('pedido à AWS sem assinatura certa');
      if (p.get('InstanceId.1') !== 'i-teste' || p.get('Version') !== '2016-11-15') throw new Error('pedido à AWS com instância ou versão errada');
      if (acao === 'DescribeInstances') { w.n.describe++; return xml(200, '<DescribeInstancesResponse><reservationSet><item><instancesSet><item><instanceId>i-teste</instanceId><instanceState><code>0</code><name>' + w.estado + '</name></instanceState><launchTime>' + new RealDate(w.ligadaEm * 1000).toISOString() + '</launchTime><blockDeviceMapping><item><ebs><attachTime>2026-12-01T00:00:00.000Z</attachTime></ebs></item></blockDeviceMapping></item></instancesSet></item></reservationSet></DescribeInstancesResponse>'); }
      if (acao === 'StartInstances') {
        w.n.start++;
        if (w.estado !== 'stopped') return xml(400, '<Response><Errors><Error><Code>IncorrectInstanceState</Code></Error></Errors></Response>');
        if (s < o.capacidadeDesde) return xml(500, '<Response><Errors><Error><Code>InsufficientInstanceCapacity</Code></Error></Errors></Response>');
        w.estado = 'pending'; w.mudaEm = s; w.ligadaEm = s; w.jobs.clear(); w.livreDesde = 0; w.n.startOk++; w.ligadas.push({ em: agoraMs, quem: 'porteiro' });
        return xml(200, '<StartInstancesResponse><instancesSet/></StartInstancesResponse>');
      }
      if (acao === 'StopInstances') {
        const ensaio = p.get('DryRun') === 'true';
        if (ensaio) w.n.dry++; else w.n.stop++;
        if (!o.permissao) return xml(403, SEM_PERMISSAO);
        if (ensaio) return xml(412, '<Response><Errors><Error><Code>DryRunOperation</Code><Message>Request would have succeeded, but DryRun flag is set.</Message></Error></Errors></Response>');
        if (w.estado === 'running' || w.estado === 'pending') { w.estado = 'stopping'; w.mudaEm = s; w.jobs.clear(); w.paradas.push({ em: agoraMs, quem: 'porteiro' }); }
        w.n.stopOk++;
        return xml(200, '<StopInstancesResponse xmlns="http://ec2.amazonaws.com/doc/2016-11-15/"><instancesSet/></StopInstancesResponse>');
      }
      throw new Error('ação da AWS inesperada: ' + acao);
    }
    if (u.hostname === 'maquina.teste') {
      const h = init.headers || {};
      if (!w.apiNoAr()) return new Response('error code: 530', { status: 530 });
      if (h['X-Chave'] !== 'chave-maquina' || h['X-Porteiro'] !== 'chave-tunel') { w.recusados++; return new Response('{}', { status: 401 }); }
      if (u.pathname === '/saude') { w.n.saude++; const r = o.saude(w); return typeof r === 'string' ? new Response(r, { status: 200 }) : Response.json(r); }
      if (u.pathname === '/gerar' && init.method === 'POST') { w.n.gerar++; const b = JSON.parse(init.body); w.gerarCorpos.push(b); const id = 'm' + (++w.seq); w.jobs.set(id, { fim: s + o.jobSeg }); return Response.json({ id }); }
      let m = u.pathname.match(/^\/status\/(.+)$/);
      if (m) { w.n.status++; const j = w.jobs.get(m[1]); return j ? Response.json({ status: s >= j.fim ? 'pronto' : 'gerando', modelo_usado: 'qwen' }) : new Response('{}', { status: 404 }); }
      m = u.pathname.match(/^\/resultado\/(.+)$/);
      if (m) { w.n.resultado++; return w.jobs.has(m[1]) ? new Response(new TextEncoder().encode('PNG-' + m[1])) : new Response('{}', { status: 404 }); }
      throw new Error('rota da máquina inesperada: ' + u.pathname);
    }
    if (u.hostname === 'ntfy.sh') {
      const b = JSON.parse(init.body);
      if (!o.ntfy(w)) return new Response('limite', { status: 429 });
      w.avisos.push({ em: agoraMs, hora: BRT(agoraMs), titulo: b.title, texto: b.message, prioridade: b.priority, topico: b.topic });
      return new Response('{}', { status: 200 });
    }
    throw new Error('fetch inesperado: ' + u.href);
  };
  return w;
}

function ambiente() {
  const kv = new Map(); const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE itens (id TEXT PRIMARY KEY, prompt TEXT NOT NULL, largura INTEGER, altura INTEGER, modelo TEXT, rotulo TEXT, estado TEXT NOT NULL, maquina_id TEXT, criado INTEGER, atualizado INTEGER, tentativas INTEGER DEFAULT 0, avisado INTEGER DEFAULT 0, erro TEXT, modelo_usado TEXT)');
  const st = (sql, args) => ({ bind: (...a) => st(sql, a), run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
    all: async () => ({ results: db.prepare(sql).all(...args) }), first: async () => db.prepare(sql).get(...args) ?? null });
  const env = { REGIAO: 'us-east-1', INSTANCIA: 'i-teste', ORIGEM: 'maquina.teste', AWS_ACCESS_KEY_ID: 'CHAVETESTE', AWS_SECRET_ACCESS_KEY: 'segredo-teste',
    CHAVE_CLIENTE: 'chave-cliente', CHAVE_MAQUINA: 'chave-maquina', CHAVE_TUNEL: 'chave-tunel', NTFY_TOPICO: 'topico-teste',
    DB: { prepare: (sql) => st(sql, []) },
    FILA: { escritas: {}, async get(k, tipo) { const v = kv.get(k); if (v === undefined) return null; return tipo === 'json' ? JSON.parse(v) : v; },
      async put(k, v, opt) { const nome = k.split(':')[0]; this.escritas[nome] = (this.escritas[nome] || 0) + 1; if (opt && opt.expirationTtl !== undefined && !(opt.expirationTtl >= 60)) throw new Error('KV: expirationTtl menor que 60'); kv.set(k, v); },
      async delete(k) { kv.delete(k); } } };
  return { env, kv, db };
}

async function minuto(worker, w, env) { w.avanca(); const ps = []; await worker.scheduled({}, env, { waitUntil: (p) => ps.push(p) }); await Promise.all(ps); }
async function correr(worker, w, env, de, ate, acoes = {}) {
  for (let ms = T(de); ms <= T(ate); ms += 60e3) { agoraMs = ms; const a = acoes[new RealDate(ms).toISOString().slice(0, 16) + 'Z']; if (a) await a(); await minuto(worker, w, env); }
}
const chama = (worker, env, metodo, caminho, cabecalhos = { authorization: 'Bearer chave-cliente' }, corpo) =>
  worker.fetch(new Request('https://porteiro.teste' + caminho, { method: metodo, headers: { ...cabecalhos, ...(corpo ? { 'content-type': 'application/json' } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined }), env, {});
const pedir = async (worker, env, rotulo) => (await (await chama(worker, env, 'POST', '/pedir', undefined, { prompt: 'a photo of a desk', rotulo })).json()).id;
const item = (a, id) => a.db.prepare('SELECT * FROM itens WHERE id=?').get(id);

let ok = 0, mau = 0;
const caso = (nome, cond, extra) => { if (cond) { ok++; console.log('  PASS ', nome); } else { mau++; console.log('  FAIL ', nome, extra === undefined ? '' : '\n        ' + JSON.stringify(extra)); } };
const horas = (l) => l.map(x => BRT(x.em) + ' ' + (x.quem || x.titulo));
function novoMundo(op) { const w = mundo(op), a = ambiente(); globalThis.fetch = w.fetch; return { w, ...a }; }

console.log('\n=== A. Dia normal: a máquina liga, faz a capa e se desliga sozinha ===');
{
  const res = {};
  for (const [nome, worker] of [['novo', NOVO], ...(VELHO ? [['no ar', VELHO]] : [])]) {
    const { w, env, kv, db } = novoMundo({});
    let id;
    await correr(worker, w, env, '2026-12-23T09:50:00Z', '2026-12-23T11:30:00Z', { '2026-12-23T09:52Z': async () => { id = await pedir(worker, env, 'ianovidades:teste'); } });
    const it = db.prepare('SELECT * FROM itens WHERE id=?').get(id);
    res[nome] = { estado: it.estado, modelo: it.modelo_usado, img: new TextDecoder().decode(kv.get('img:' + id) || new Uint8Array()), start: w.n.startOk, gerar: w.n.gerar, corpo: w.gerarCorpos[0],
      status: w.n.status, resultado: w.n.resultado, paradas: horas(w.paradas), stop: w.n.stop, avisos: w.avisos.length, maquina: w.estado, pronto: BRT(it.atualizado * 1000), ociosa: kv.get('ociosa') || null, saudeDepois: w.n.saude };
  }
  const n = res.novo;
  caso('a capa sai: item concluído, imagem guardada, 1 pedido à máquina com desligar_apos_min 5', n.estado === 'concluido' && n.img === 'PNG-m1' && n.gerar === 1 && n.corpo.desligar_apos_min === 5 && n.corpo.modelo === 'qwen', n);
  caso('a máquina se desliga sozinha e o porteiro NÃO manda desligar', n.paradas.length === 1 && /maquina$/.test(n.paradas[0]) && n.stop === 0 && n.maquina === 'stopped', n);
  caso('nenhum aviso no celular; memória do vigia vazia no fim', n.avisos === 0 && (n.ociosa === null || n.ociosa === '{}'), n);
  if (res['no ar']) { const v = res['no ar']; caso('o caminho da capa ficou igual ao do código que está no ar', ['estado', 'modelo', 'img', 'start', 'gerar', 'status', 'resultado', 'pronto'].every(k => JSON.stringify(n[k]) === JSON.stringify(v[k])) && JSON.stringify(n.corpo) === JSON.stringify(v.corpo), { novo: n, noAr: v }); }
}

console.log('\n=== B. O dia 18/12 de novo, com a trava e com permissão ===');
{
  const { w, env, kv } = novoMundo({ timerFunciona: false, capacidadeDesde: T('2026-12-18T20:19:00Z') / 1000 });
  const ac = { '2026-12-18T19:49Z': async () => { await pedir(NOVO, env, 'foto:teste'); } };
  for (let m = 52; m <= 59; m++) ac['2026-12-18T21:' + m + 'Z'] = async () => { await pedir(NOVO, env, 'foto:lote'); };
  ac['2026-12-18T22:15Z'] = async () => { await pedir(NOVO, env, 'foto:refazer'); };
  await correr(NOVO, w, env, '2026-12-18T19:40:00Z', '2026-12-19T12:00:00Z', ac);
  const porteiro = w.paradas.filter(p => p.quem === 'porteiro');
  caso('AWS sem vaga por 30 minutos: insiste e liga às 17h19', w.ligadas.length >= 1 && BRT(w.ligadas[0].em) === '17:19' && w.n.start > 20, horas(w.ligadas));
  caso('depois da primeira foto, 30 minutos parada: o porteiro desliga (entre 17h55 e 18h10)', porteiro.length >= 1 && BRT(porteiro[0].em) >= '17:55' && BRT(porteiro[0].em) <= '18:10', horas(w.paradas));
  caso('liga de novo para o lote das 18h52 e desliga de novo depois do último pedido', w.ligadas.length === 2 && porteiro.length === 2 && BRT(porteiro[1].em) >= '19:50' && BRT(porteiro[1].em) <= '20:10', { ligadas: horas(w.ligadas), paradas: horas(w.paradas) });
  const ligadoMin = Math.round(w.paradas.reduce((t, p, i) => t + (p.em - w.ligadas[i].em), 0) / 60e3);
  caso('ficou ligada menos de 2h30 no total (no dia 18 foram 91 horas)', ligadoMin < 150 && w.estado === 'stopped', ligadoMin);
  caso('avisou no celular cada vez que desligou, e mais nada', w.avisos.length === 2 && w.avisos.every(a => a.titulo === 'Desliguei a máquina de GPU' && /não se desligou sozinha/.test(a.texto) && !/[\u2013\u2014]/.test(a.texto)), w.avisos);
  caso('todas as fotos saíram', w.n.gerar === 10 && (await env.DB.prepare("SELECT COUNT(*) AS c FROM itens WHERE estado='concluido'").first()).c === 10);
  caso('memória do vigia vazia no fim e poucas escritas', (kv.get('ociosa') || '{}') === '{}' && (env.FILA.escritas.ociosa || 0) <= 8, env.FILA.escritas);
}

console.log('\n=== C. O mesmo dia sem a permissão na AWS (como está hoje) ===');
{
  const { w, env } = novoMundo({ timerFunciona: false, permissao: false });
  await correr(NOVO, w, env, '2026-12-18T19:40:00Z', '2026-12-19T12:30:00Z', { '2026-12-18T19:49Z': async () => { await pedir(NOVO, env, 'foto:teste'); } });
  caso('não desliga (não pode) e a máquina segue ligada', w.n.stopOk === 0 && w.estado === 'running' && w.n.stop >= 1, w.n);
  caso('avisa uma vez que não conseguiu, uns 40 minutos depois da foto', w.avisos.filter(a => /Não consegui desligar/.test(a.titulo)).length === 1 && w.avisos[0].hora >= '17:20' && w.avisos[0].hora <= '17:40' && /ec2:StopInstances/.test(w.avisos[0].texto), horas(w.avisos));
  // A foto fica pronta às 16h56 e o vigia vê a máquina ligada e sem fila pela primeira vez às 17h00: 3 horas depois são 20h00.
  caso('e o aviso de 3 horas continua: 20h00 e de novo às 7h (de madrugada não toca)', w.avisos.filter(a => a.titulo === 'Máquina de GPU ligada sem pedido').map(a => a.hora).join() === '20:00,07:00', horas(w.avisos));
}

console.log('\n=== D. Outro chat usando a máquina depois da capa ===');
{
  const { w, env } = novoMundo({ timerFunciona: false });
  await correr(NOVO, w, env, '2026-12-23T09:50:00Z', '2026-12-23T12:40:00Z', { '2026-12-23T09:52Z': async () => { await pedir(NOVO, env, 'capa'); },
    '2026-12-23T10:02Z': async () => { w.outroAte = T('2026-12-23T11:15:00Z') / 1000; } });
  const p = w.paradas.filter(x => x.quem === 'porteiro');
  caso('enquanto o outro chat gera (até 8h15), não desliga', p.length === 1 && BRT(p[0].em) > '08:15', horas(w.paradas));
  caso('desliga entre 30 e 45 minutos depois que a fila dele esvazia', p.length === 1 && BRT(p[0].em) >= '08:45' && BRT(p[0].em) <= '09:00', horas(w.paradas));
}
{
  const { w, env } = novoMundo({ timerFunciona: false, saude: () => ({ ok: true, na_fila: 3, gerando: false }) });
  await correr(NOVO, w, env, '2026-12-23T09:50:00Z', '2026-12-23T11:30:00Z', { '2026-12-23T09:52Z': async () => { await pedir(NOVO, env, 'capa'); } });
  caso('fila da máquina com 3 itens esperando: não desliga', w.n.stop === 0 && w.estado === 'running', w.n);
}

console.log('\n=== E. Máquina ligada por outro chat, sem pedido do porteiro ===');
{
  const { w, env } = novoMundo({ timerFunciona: false });
  await correr(NOVO, w, env, '2026-12-23T09:50:00Z', '2026-12-23T23:00:00Z', { '2026-12-23T09:52Z': async () => { await pedir(NOVO, env, 'capa'); },
    '2026-12-23T10:40Z': async () => { w.o.permissao = true; }, '2026-12-23T17:00Z': async () => { w.ligarPorFora(); } });
  const saudeAntes = w.n.saude, p = w.paradas.filter(x => x.quem === 'porteiro');
  caso('a trava desliga depois da capa da manhã (sessão do porteiro)', p.length === 1 && BRT(p[0].em) < '08:00', horas(w.paradas));
  caso('ligada à tarde por outro chat: o porteiro não desliga nem pergunta nada à máquina', p.length === 1 && w.estado === 'running' && w.n.stop === 1, { paradas: horas(w.paradas), n: w.n });
  caso('nesse caso vale só o aviso de 3 horas (17h00)', w.avisos.filter(a => a.titulo === 'Máquina de GPU ligada sem pedido').map(a => a.hora).join() === '17:00', horas(w.avisos));
  const { w: w2, env: env2 } = novoMundo({ timerFunciona: false });
  await correr(NOVO, w2, env2, '2026-12-23T16:59:00Z', '2026-12-23T19:00:00Z', { '2026-12-23T17:00Z': async () => { w2.ligarPorFora(); } });
  caso('sem nenhum pedido do porteiro desde que ligou: zero perguntas à máquina', w2.n.saude === 0 && w2.n.stop === 0, w2.n);
}

console.log('\n=== F. Manutenção: /manter segura a trava ===');
{
  const { w, env, kv } = novoMundo({ timerFunciona: false });
  let r1, r2, r3, r4, r5;
  await correr(NOVO, w, env, '2026-12-23T09:50:00Z', '2026-12-23T13:00:00Z', { '2026-12-23T09:52Z': async () => { await pedir(NOVO, env, 'capa'); },
    '2026-12-23T10:05Z': async () => {
      r1 = await chama(NOVO, env, 'POST', '/manter?min=120', {});
      r2 = await chama(NOVO, env, 'POST', '/manter?min=120', { 'x-chave': 'errada' });
      r3 = await (await chama(NOVO, env, 'POST', '/manter?min=120', { 'x-chave': 'chave-maquina' })).json();
      r4 = await (await chama(NOVO, env, 'POST', '/manter?min=9999')).json();
      r5 = await (await chama(NOVO, env, 'POST', '/manter?min=abc', { 'x-chave': 'chave-maquina' })).json();
    } });
  const p = w.paradas.filter(x => x.quem === 'porteiro');
  caso('sem chave ou com chave errada: 401', r1.status === 401 && r2.status === 401);
  caso('com a chave da máquina segura 120 min; pedido de 9999 vira 240; texto torto vira 120', r3.minutos === 120 && r4.minutos === 240 && r5.minutos === 120, { r3, r4, r5 });
  caso('segurada até 9h05: só desliga na primeira checagem depois disso', p.length === 1 && BRT(p[0].em) === '09:10', horas(w.paradas));
  const { w: w2, env: env2, kv: kv2 } = novoMundo({ timerFunciona: false });
  await correr(NOVO, w2, env2, '2026-12-23T09:50:00Z', '2026-12-23T11:30:00Z', { '2026-12-23T09:52Z': async () => { await pedir(NOVO, env2, 'capa'); },
    '2026-12-23T10:05Z': async () => { await chama(NOVO, env2, 'POST', '/manter?min=240', { 'x-chave': 'chave-maquina' }); },
    '2026-12-23T10:20Z': async () => { await chama(NOVO, env2, 'POST', '/manter?min=0', { 'x-chave': 'chave-maquina' }); } });
  const p2 = w2.paradas.filter(x => x.quem === 'porteiro');
  caso('min=0 solta: desliga no horário normal', p2.length === 1 && BRT(p2[0].em) <= '07:45' && !kv2.has('manter_ate'), horas(w2.paradas));
}

console.log('\n=== G. Máquina ligada que não responde, ou responde diferente ===');
{
  const { w, env } = novoMundo({ timerFunciona: false, apiMortaDesde: T('2026-12-23T10:03:00Z') / 1000 });
  await correr(NOVO, w, env, '2026-12-23T09:50:00Z', '2026-12-23T14:00:00Z', { '2026-12-23T09:52Z': async () => { await pedir(NOVO, env, 'capa'); } });
  caso('sem resposta: NÃO desliga', w.n.stop === 0 && w.estado === 'running', w.n);
  caso('avisa uma vez que não sabe se está em uso (uns 40 min depois), e depois o aviso de 3 horas', w.avisos.map(a => a.titulo).join('|') === 'Máquina de GPU ligada e não sei se está em uso|Máquina de GPU ligada sem pedido' && /não responde/.test(w.avisos[0].texto) && w.avisos[0].hora <= '07:50', horas(w.avisos));
}
for (const [nome, forma] of [['sem os campos', { ok: true }], ['na_fila como texto', { ok: true, na_fila: '0', gerando: false }], ['gerando como objeto vazio', { ok: true, na_fila: 0, gerando: {} }], ['resposta que não é JSON', 'ok']]) {
  const { w, env } = novoMundo({ timerFunciona: false, saude: () => forma });
  await correr(NOVO, w, env, '2026-12-23T09:50:00Z', '2026-12-23T11:30:00Z', { '2026-12-23T09:52Z': async () => { await pedir(NOVO, env, 'capa'); } });
  caso('resposta estranha (' + nome + '): NÃO desliga e avisa uma vez', w.n.stop === 0 && w.avisos.length === 1 && /não entendi/.test(w.avisos[0].texto), { n: w.n, avisos: horas(w.avisos) });
}
for (const [nome, forma, livre] of [['gerando false', { ok: true, na_fila: 0, gerando: false }, true], ['gerando null', { ok: true, na_fila: 0, gerando: null }, true], ['gerando 0', { ok: true, na_fila: 0, gerando: 0 }, true], ['gerando ""', { ok: true, na_fila: 0, gerando: '' }, true], ['gerando []', { ok: true, na_fila: 0, gerando: [] }, true],
  ['gerando true', { ok: true, na_fila: 0, gerando: true }, false], ['gerando 1', { ok: true, na_fila: 0, gerando: 1 }, false], ['gerando com id', { ok: true, na_fila: 0, gerando: 'abc' }, false], ['gerando lista', { ok: true, na_fila: 0, gerando: ['a'] }, false], ['gerando objeto', { ok: true, na_fila: 0, gerando: { id: 'a' } }, false]]) {
  const { w, env } = novoMundo({ timerFunciona: false, saude: () => forma });
  await correr(NOVO, w, env, '2026-12-23T09:50:00Z', '2026-12-23T11:30:00Z', { '2026-12-23T09:52Z': async () => { await pedir(NOVO, env, 'capa'); } });
  caso('formato ' + nome + ': ' + (livre ? 'livre, desliga' : 'ocupada, não desliga'), livre ? w.paradas.filter(x => x.quem === 'porteiro').length === 1 : (w.n.stop === 0 && w.avisos.length === 0), { n: w.n, avisos: horas(w.avisos) });
}

console.log('\n=== H. O ntfy recusa o aviso: ele sai depois ===');
{
  const { w, env, kv } = novoMundo({ timerFunciona: false, ntfy: () => seg() >= T('2026-12-23T11:25:00Z') / 1000 });
  await correr(NOVO, w, env, '2026-12-23T09:50:00Z', '2026-12-23T12:00:00Z', { '2026-12-23T09:52Z': async () => { await pedir(NOVO, env, 'capa'); } });
  caso('desligou na hora certa mesmo sem conseguir avisar', w.paradas.filter(x => x.quem === 'porteiro').length === 1 && w.estado === 'stopped', horas(w.paradas));
  caso('o aviso ficou guardado e saiu às 8h30, quando o ntfy voltou', w.avisos.length === 1 && w.avisos[0].hora === '08:30' && w.avisos[0].titulo === 'Desliguei a máquina de GPU' && (kv.get('ociosa') || '{}') === '{}', horas(w.avisos));
}
{
  const { w, env } = novoMundo({ timerFunciona: false, ntfy: () => false });
  await correr(NOVO, w, env, '2026-12-23T09:50:00Z', '2026-12-23T11:00:00Z', { '2026-12-23T09:52Z': async () => { await pedir(NOVO, env, 'capa'); } });
  let rr; agoraMs = T('2026-12-23T11:01:00Z'); rr = await (await chama(NOVO, env, 'POST', '/teste-aviso')).json();
  caso('/teste-aviso diz a verdade quando o ntfy recusa', rr.enviado === false, rr);
}

console.log('\n=== H2. O ntfy não responde: o porteiro não fica preso ===');
{
  const { w, env, kv } = novoMundo({ timerFunciona: false });
  const fetchNormal = globalThis.fetch;
  let penduradas = 0;
  globalThis.fetch = (url, init = {}) => String(url).startsWith('https://ntfy.sh') && seg() < T('2026-12-23T10:45:00Z') / 1000
    ? new Promise((_, rej) => { penduradas++; init.signal.addEventListener('abort', () => rej(new Error('abortado'))); })
    : fetchNormal(url, init);
  const t0 = performance.now();
  await correr(NOVO, w, env, '2026-12-23T09:50:00Z', '2026-12-23T11:00:00Z', { '2026-12-23T09:52Z': async () => { await pedir(NOVO, env, 'capa'); } });
  const levou = Math.round((performance.now() - t0) / 1000);
  caso('ntfy pendurado: desliga do mesmo jeito, desiste de cada tentativa em 8 segundos (7h30 e 7h40) e o aviso sai às 7h50', w.paradas.filter(x => x.quem === 'porteiro').length === 1 && penduradas === 2 && levou >= 15 && levou <= 30 && w.avisos.length === 1 && w.avisos[0].hora === '07:50', { penduradas, levou, avisos: horas(w.avisos), paradas: horas(w.paradas) });
}

console.log('\n=== I. De madrugada o aviso vai sem som ===');
{
  const { w, env } = novoMundo({ timerFunciona: false });
  await correr(NOVO, w, env, '2026-12-24T01:20:00Z', '2026-12-24T03:30:00Z', { '2026-12-24T01:23Z': async () => { await pedir(NOVO, env, 'coletor'); } });
  caso('trabalho das 22h23: desliga perto das 23h10 e o aviso sai com prioridade baixa', w.paradas.filter(x => x.quem === 'porteiro').length === 1 && w.avisos.length === 1 && w.avisos[0].prioridade === 2 && w.avisos[0].hora >= '23:00', { paradas: horas(w.paradas), avisos: w.avisos });
}

console.log('\n=== J. Consulta de estado e chaves ===');
{
  const { w, env } = novoMundo({ timerFunciona: false, permissao: false });
  agoraMs = T('2026-12-23T09:50:00Z');
  const semChave = await chama(NOVO, env, 'GET', '/maquina', {});
  const parada = await (await chama(NOVO, env, 'GET', '/maquina')).json();
  caso('/maquina exige a chave do cliente', semChave.status === 401 && (await chama(NOVO, env, 'POST', '/teste-aviso', {})).status === 401);
  caso('parada e sem permissão: mostra o estado, que não pode desligar e o nome do usuário da AWS', parada.estado === 'stopped' && parada.pode_desligar === 'sem_permissao' && parada.usuario_aws === 'porteiro-teste' && !('fila_da_maquina' in parada), parada);
  await correr(NOVO, w, env, '2026-12-23T09:50:00Z', '2026-12-23T10:12:00Z', { '2026-12-23T09:52Z': async () => { await pedir(NOVO, env, 'capa'); } });
  const ligada = await (await chama(NOVO, env, 'GET', '/maquina')).json();
  caso('ligada: mostra desde quando, a resposta da máquina e como a trava leu', ligada.estado === 'running' && BRT(ligada.ligada_desde * 1000) === '06:52' && ligada.leitura === 'livre' && /na_fila/.test(ligada.fila_da_maquina) && ligada.vigia && ligada.vigia.livre > 0, ligada);
  w.o.permissao = true;
  caso('com a permissão dada: pode_desligar vira "pode" e o ensaio não desliga nada', (await (await chama(NOVO, env, 'GET', '/maquina')).json()).pode_desligar === 'pode' && w.estado === 'running' && w.n.stopOk === 0, w.n);
  caso('as rotas antigas continuam: /fila, /saude, /item e rota errada', (await chama(NOVO, env, 'GET', '/fila')).status === 200 && (await (await chama(NOVO, env, 'GET', '/saude')).json()).ok === true && (await chama(NOVO, env, 'GET', '/item/000000000000000000')).status === 404 && (await chama(NOVO, env, 'GET', '/nada')).status === 404);
  caso('a máquina nunca recebeu pedido sem as duas chaves', w.recusados === 0);
}

console.log('\n  ' + ok + '/' + (ok + mau) + ' PASS');
if (mau) process.exitCode = 1;
