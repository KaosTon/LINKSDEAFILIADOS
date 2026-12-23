const enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const hmac = async (k, s) => { const key = await crypto.subtle.importKey('raw', k, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return crypto.subtle.sign('HMAC', key, enc.encode(s)); };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const agora = () => Math.floor(Date.now() / 1000);
const ATRASO = 6 * 3600, GUARDAR = 14 * 86400, POR_VEZ = 5;

async function ec2(env, params) {
  const host = 'ec2.' + env.REGIAO + '.amazonaws.com';
  const body = new URLSearchParams({ ...params, Version: '2016-11-15' }).toString();
  const amz = new Date().toISOString().replace(/[:-]|\.\d{3}/g, ''), dia = amz.slice(0, 8);
  const ph = await sha(body);
  const ch = 'content-type:application/x-www-form-urlencoded\nhost:' + host + '\nx-amz-date:' + amz + '\n';
  const sh = 'content-type;host;x-amz-date';
  const cr = ['POST', '/', '', ch, sh, ph].join('\n');
  const escopo = dia + '/' + env.REGIAO + '/ec2/aws4_request';
  const sts = ['AWS4-HMAC-SHA256', amz, escopo, await sha(cr)].join('\n');
  let k = await hmac(enc.encode('AWS4' + env.AWS_SECRET_ACCESS_KEY), dia);
  for (const p of [env.REGIAO, 'ec2', 'aws4_request']) k = await hmac(k, p);
  const sig = hex(await hmac(k, sts));
  const r = await fetch('https://' + host + '/', { method: 'POST', body, headers: {
    'content-type': 'application/x-www-form-urlencoded', 'x-amz-date': amz,
    authorization: 'AWS4-HMAC-SHA256 Credential=' + env.AWS_ACCESS_KEY_ID + '/' + escopo + ', SignedHeaders=' + sh + ', Signature=' + sig } });
  return { status: r.status, texto: await r.text() };
}
async function estadoDaMaquina(env) {
  if (!env.AWS_ACCESS_KEY_ID || !env.AWS_SECRET_ACCESS_KEY) return 'sem_chave_aws';
  const r = await ec2(env, { Action: 'DescribeInstances', 'InstanceId.1': env.INSTANCIA });
  const m = r.texto.match(/<instanceState>[\s\S]*?<name>([^<]+)<\/name>/);
  return m ? m[1] : 'erro_aws_' + r.status;
}
async function origem(env, caminho, init = {}) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), init.limite || 25000);
  try {
    return await fetch('https://' + env.ORIGEM + caminho, { method: init.method || 'GET', body: init.body, signal: c.signal,
      headers: { 'X-Chave': env.CHAVE_MAQUINA, 'X-Porteiro': env.CHAVE_TUNEL || '', ...(init.body ? { 'content-type': 'application/json' } : {}) } });
  } catch (e) { return null; } finally { clearTimeout(t); }
}
const noAr = async (env) => { const r = await origem(env, '/saude', { limite: 6000 }); return !!(r && r.status === 200); };

// Liga a máquina se estiver parada. Sem vaga na AWS (InsufficientInstanceCapacity) não é erro: o relógio tenta de novo no minuto seguinte.
async function acordar(env) {
  const e = await estadoDaMaquina(env);
  if (e !== 'stopped') return e;
  const r = await ec2(env, { Action: 'StartInstances', 'InstanceId.1': env.INSTANCIA });
  if (r.status === 200) return 'ligando';
  if (/InsufficientInstanceCapacity/.test(r.texto)) return 'sem_capacidade';
  return 'erro_ao_ligar_' + ((r.texto.match(/<Code>([^<]+)/) || [])[1] || r.status);
}
async function avisar(env, titulo, texto) {
  const t = String(env.NTFY_TOPICO || '').trim(); if (!t) return;
  try { await fetch('https://ntfy.sh/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ topic: t, title: titulo, message: texto, priority: 3 }) }); } catch (e) {}
}
const muda = (env, id, campos) => { const ks = Object.keys(campos); return env.DB.prepare('UPDATE itens SET ' + ks.map(k => k + '=?').join(',') + ', atualizado=? WHERE id=?').bind(...ks.map(k => campos[k]), agora(), id).run(); };

// Vigia da máquina ligada sem trabalho (22/12/2026). Em 18/12 o desligamento automático da máquina quebrou e ela ficou
// umas 91 horas ligada sem ninguém saber. Com a fila do porteiro vazia, de 10 em 10 minutos ele olha a máquina na AWS.
// 1. Aviso: ligada há 3 horas sem pedido do porteiro, aviso no celular (ntfy), repetido a cada 6 horas, nunca das 23h
//    às 7h.
// 2. Trava (aprovada pelo Wellington em 22/12): só vale quando o porteiro usou a máquina desde que ela foi ligada.
//    Depois do último pedido dele, pergunta à máquina se ela está livre (/saude). Desde 23/12, a pedido do chat da
//    máquina, só vale como livre a resposta com "livre": true (e a fila vazia): na_fila e gerando só enxergam o que
//    entra pelo POST /gerar, e a máquina também trabalha por fora da fila (sessão do PC, manutenção).
//    Livre em checagens seguidas por 30 minutos: desliga a instância (StopInstances) e avisa. Ocupada, ou "livre"
//    false: não desliga. Sem resposta, sem o campo "livre" ou resposta que ele não entende: NÃO desliga, só avisa.
//    A AWS recusa o desligamento (a própria máquina se protege quando está ocupada; ou falta permissão): não desligou.
//    A contagem dos 30 minutos recomeça, e só a segunda recusa seguida vira aviso. POST /manter segura a trava.
// Aviso que o ntfy recusa não se perde: sai na checagem seguinte.
const OCIOSA_AVISO = 3 * 3600, OCIOSA_REPETE = 6 * 3600, TRAVA_LIVRE = 30 * 60, MANTER_MAX = 240;
const horaSP = () => (new Date().getUTCHours() + 21) % 24;
// Estado da instância e a hora em que ela foi ligada pela última vez (launchTime), direto da AWS.
async function maquinaNaAws(env) {
  if (!env.AWS_ACCESS_KEY_ID || !env.AWS_SECRET_ACCESS_KEY) return { estado: 'sem_chave_aws', ligadaDesde: 0 };
  const r = await ec2(env, { Action: 'DescribeInstances', 'InstanceId.1': env.INSTANCIA });
  const m = r.texto.match(/<instanceState>[\s\S]*?<name>([^<]+)<\/name>/);
  const l = Date.parse((r.texto.match(/<launchTime>([^<]+)<\/launchTime>/) || [])[1] || '');
  return { estado: m ? m[1] : 'erro_aws_' + r.status, ligadaDesde: Number.isFinite(l) ? Math.floor(l / 1000) : 0 };
}
const erroAws = (r) => 'erro_' + ((r.texto.match(/<Code>([^<]+)/) || [])[1] || r.status);
async function parar(env) {
  const r = await ec2(env, { Action: 'StopInstances', 'InstanceId.1': env.INSTANCIA });
  if (r.status === 200 && /<StopInstancesResponse/.test(r.texto)) return 'parando';
  return /UnauthorizedOperation/.test(r.texto) ? 'sem_permissao' : erroAws(r);
}
// Ensaio (DryRun): diz se a chave da AWS pode desligar a máquina, sem desligar nada.
async function podeDesligar(env) {
  const r = await ec2(env, { Action: 'StopInstances', 'InstanceId.1': env.INSTANCIA, DryRun: 'true' });
  if (/DryRunOperation/.test(r.texto)) return { pode: 'pode' };
  if (/UnauthorizedOperation/.test(r.texto)) return { pode: 'sem_permissao', usuario: (r.texto.match(/:user\/([A-Za-z0-9+=,.@_-]+)/) || [])[1] || null };
  return { pode: erroAws(r) };
}
// O que a máquina diz de si mesma no /saude: {"ok":true,"na_fila":N,"gerando":0|1,"livre":true|false}.
// "livre" (23/12/2026) só vem true com fila vazia, nada gerando, placa parada, sem sessão do PC, sem manutenção e sem
// uso nos últimos 3 minutos; quando a máquina não sabe, manda false. na_fila e gerando sozinhos não provam nada: só
// enxergam o que entra pelo POST /gerar.
// Só é "livre" com ok true, livre true (booleano), na_fila 0 e gerando vazio, tudo junto. "livre" false, fila com
// item ou algo gerando: ocupada. Campo ausente, de outro tipo ou resposta diferente: desconhecida. Na dúvida, não é livre.
function filaDaMaquina(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return 'desconhecida';
  const g = s.gerando;
  const vazio = g === false || g === null || g === 0 || g === '' || (Array.isArray(g) && g.length === 0);
  const cheio = g === true || (typeof g === 'string' && g !== '') || (typeof g === 'number' && g > 0)
    || (Array.isArray(g) ? g.length > 0 : (!!g && typeof g === 'object' && Object.keys(g).length > 0));
  if (s.livre === false || (typeof s.na_fila === 'number' && s.na_fila > 0) || cheio) return 'ocupada';
  return s.ok === true && s.livre === true && s.na_fila === 0 && vazio ? 'livre' : 'desconhecida';
}
// Aviso no celular que diz se saiu. De madrugada (23h às 7h) vai sem som. Espera o ntfy por 8 segundos, no máximo:
// ele recusa parte dos pedidos que saem da Cloudflare (limite diário por IP) e às vezes nem responde. Quem chama só
// marca o aviso como dado quando ele sai, então a checagem seguinte tenta de novo.
async function avisarVigia(env, titulo, texto) {
  const t = String(env.NTFY_TOPICO || '').trim(); if (!t) return false;
  const h = horaSP();
  const c = new AbortController(); const fim = setTimeout(() => c.abort(), 8000);
  try {
    const r = await fetch('https://ntfy.sh/', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: c.signal,
      body: JSON.stringify({ topic: t, title: titulo, message: texto, priority: h >= 7 && h < 23 ? 3 : 2 }) });
    return r.status >= 200 && r.status < 300;
  } catch (e) { return false; } finally { clearTimeout(fim); }
}
async function vigiarOciosa(env) {
  if (new Date().getUTCMinutes() % 10 !== 0) return { nada: true };
  let v = {};
  try { v = JSON.parse((await env.FILA.get('ociosa')) || '{}'); } catch (e) { v = {}; }
  if (!v || typeof v !== 'object' || Array.isArray(v)) v = {};
  const antes = JSON.stringify(v);
  const guarda = async () => { const d = JSON.stringify(v); if (d !== antes) await env.FILA.put('ociosa', d); };
  if (v.pendente && await avisarVigia(env, v.pendente.t, v.pendente.m)) delete v.pendente;
  const aws = await maquinaNaAws(env), e = aws.estado;
  if (e !== 'running') {
    v = v.pendente ? { pendente: v.pendente } : {};
    await guarda();
    return { nada: true, maquina: e };
  }
  if (!v.desde) v.desde = agora();
  const linha = await env.DB.prepare('SELECT MAX(atualizado) AS u FROM itens').first();
  const ultimo = (linha && linha.u) || 0;
  const parada = agora() - Math.max(v.desde, ultimo);
  let trava = 'fora';
  if (aws.ligadaDesde > 0 && ultimo > aws.ligadaDesde) {
    const r = await origem(env, '/saude', { limite: 8000 });
    const fila = r && r.status === 200 ? filaDaMaquina(await r.json().catch(() => null)) : 'sem_resposta';
    trava = fila;
    if (fila === 'livre') { if (!v.livre) v.livre = agora(); } else { delete v.livre; delete v.recusa; }
    if (fila === 'livre' || fila === 'ocupada') { delete v.cega; delete v.avisoCega; } else if (!v.cega) v.cega = agora();
    const livreHa = v.livre ? agora() - Math.max(v.livre, ultimo) : 0;
    if (fila === 'livre' && livreHa >= TRAVA_LIVRE) {
      if ((Number(await env.FILA.get('manter_ate')) || 0) > agora()) trava = 'segurada';
      else {
        const res = await parar(env);
        if (res === 'parando') {
          const aviso = { t: 'Desliguei a máquina de GPU', m: 'Ela ficou ' + Math.round(livreHa / 60) + ' minutos ligada sem trabalho depois do último pedido do porteiro e não se desligou sozinha. O desligamento automático dela falhou: vale conferir.' };
          v = (await avisarVigia(env, aviso.t, aviso.m)) ? {} : { pendente: aviso };
          await guarda();
          return { nada: true, maquina: e, trava: 'desligou' };
        }
        // A AWS recusou: não desligou. Pode ser a proteção da própria máquina (ela trava o desligamento quando está
        // ocupada, e o "livre" dela pode estar até 2 minutos atrasado), falta de permissão ou erro passageiro. A
        // contagem dos 30 minutos recomeça daqui. Uma recusa sozinha não vira aviso; a segunda seguida, com a máquina
        // dizendo "livre" em todas as checagens entre as duas, vira (uma vez só por vez que ela é ligada).
        trava = res;
        v.recusa = { n: ((v.recusa && v.recusa.n) || 0) + 1, cod: res };
        v.livre = agora();
        if (v.recusa.n >= 2 && !v.falhou && await avisarVigia(env, 'Não consegui desligar a máquina de GPU', 'Ela diz que está livre e não se desligou sozinha. Tentei desligar pela AWS ' + v.recusa.n + ' vezes, com meia hora entre uma e outra, e a AWS recusou (' + (res === 'sem_permissao' ? 'a chave do porteiro não tem a permissão ec2:StopInstances' : res === 'erro_OperationNotPermitted' ? 'a proteção contra desligamento da máquina está ligada' : res) + '). Se ninguém está usando, peça ao chat da máquina para desligar ou desligue pelo painel da AWS.')) v.falhou = agora();
      }
    } else if (v.cega && agora() - v.cega >= TRAVA_LIVRE && !v.avisoCega) {
      if (await avisarVigia(env, 'Máquina de GPU ligada e não sei se está em uso', 'Ela está ligada há ' + Math.round((agora() - v.cega) / 60) + ' minutos depois do último pedido do porteiro e ' + (fila === 'sem_resposta' ? 'não responde' : 'respondeu de um jeito que não entendi') + '. Não desliguei, porque não consigo ver se ela está livre. Se ninguém está usando, desligue pelo painel da AWS ou peça ao chat da máquina.')) v.avisoCega = agora();
    }
  } else { delete v.livre; delete v.cega; delete v.avisoCega; delete v.recusa; }
  const h = horaSP();
  if (parada >= OCIOSA_AVISO && (!v.avisado || agora() - v.avisado >= OCIOSA_REPETE) && h >= 7 && h < 23
    && await avisarVigia(env, 'Máquina de GPU ligada sem pedido', 'Ligada há ' + Math.floor(parada / 3600) + 'h sem nenhum pedido de imagem do porteiro. Se nenhum outro chat está usando a máquina, ela não se desligou sozinha: confira.')) v.avisado = agora();
  await guarda();
  return { nada: true, maquina: e, ociosa_min: Math.round(parada / 60), trava };
}

async function relogio(env) {
  const ab = await env.DB.prepare("SELECT * FROM itens WHERE estado IN ('pendente','enviando','gerando') ORDER BY criado LIMIT 40").all();
  const itens = ab.results || [];
  for (const i of itens) if (i.estado === 'enviando' && agora() - i.atualizado > 180) { await muda(env, i.id, { estado: 'pendente' }); i.estado = 'pendente'; }
  if (!itens.length) { try { return await vigiarOciosa(env); } catch (e) { return { nada: true, erro_vigia: String(e).slice(0, 120) }; } }
  const velhos = itens.filter(i => !i.avisado && agora() - i.criado > ATRASO);
  if (velhos.length) {
    await avisar(env, 'Capas atrasadas na máquina de GPU', velhos.length + ' pedido(s) de imagem esperando há mais de 6 horas (AWS sem vaga ou máquina com problema). Continuo tentando sozinho.');
    for (const v of velhos) await muda(env, v.id, { avisado: 1 });
  }
  if (!env.CHAVE_MAQUINA) return { estado: 'sem_chave_maquina' };
  if (!(await noAr(env))) {
    const e = await acordar(env);
    await env.FILA.put('maquina', JSON.stringify({ estado: e, em: agora() }));
    return { estado: e };
  }
  await env.FILA.put('maquina', JSON.stringify({ estado: 'no_ar', em: agora() }));
  let n = 0;
  for (const i of itens.filter(x => x.estado === 'gerando').slice(0, POR_VEZ)) {
    const r = await origem(env, '/status/' + i.maquina_id);
    if (!r) continue;
    if (r.status === 404) { await muda(env, i.id, { estado: 'pendente', maquina_id: null }); continue; }
    if (r.status !== 200) continue;
    const s = await r.json().catch(() => ({}));
    if (s.status === 'pronto') {
      const img = await origem(env, '/resultado/' + i.maquina_id, { limite: 60000 });
      if (!img || img.status !== 200) continue;
      await env.FILA.put('img:' + i.id, await img.arrayBuffer(), { expirationTtl: GUARDAR });
      await muda(env, i.id, { estado: 'concluido', modelo_usado: s.modelo_usado || null, erro: null }); n++;
    } else if (s.status === 'erro') {
      const t = (i.tentativas || 0) + 1;
      await muda(env, i.id, { estado: t >= 4 ? 'erro' : 'pendente', maquina_id: null, tentativas: t, erro: String(s.erro || 'erro na máquina').slice(0, 300) });
    }
  }
  const gerando = itens.filter(x => x.estado === 'gerando').length;
  for (const i of itens.filter(x => x.estado === 'pendente').slice(0, Math.max(0, Math.min(POR_VEZ, 20 - gerando)))) {
    const res = await env.DB.prepare("UPDATE itens SET estado='enviando', atualizado=? WHERE id=? AND estado='pendente'").bind(agora(), i.id).run();
    if (!res.meta || res.meta.changes !== 1) continue;
    const r = await origem(env, '/gerar', { method: 'POST', body: JSON.stringify({ prompt: i.prompt, largura: i.largura, altura: i.altura, modelo: i.modelo, desligar_apos_min: 5 }) });
    const d = (r && r.status === 200) ? await r.json().catch(() => ({})) : {};
    if (d.id) await muda(env, i.id, { estado: 'gerando', maquina_id: String(d.id) });
    else await muda(env, i.id, { estado: 'pendente', erro: r ? (r.status === 401 ? 'a máquina recusou a chave (CHAVE_MAQUINA)' : 'gerar respondeu ' + r.status) : 'sem resposta da máquina' });
  }
  return { concluidos: n };
}

function igual(a, b) { a = String(a || ''); b = String(b || ''); if (a.length !== b.length || !b) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
const publico = (i) => ({ id: i.id, rotulo: i.rotulo, estado: i.estado, atrasado: i.estado !== 'concluido' && agora() - i.criado > ATRASO, modelo_usado: i.modelo_usado, erro: i.erro, pedido_ha_min: Math.round((agora() - i.criado) / 60) });

export default {
  async scheduled(ev, env, ctx) { ctx.waitUntil(relogio(env)); },
  async fetch(req, env, ctx) {
    const u = new URL(req.url), p = u.pathname;
    if (p === '/') return json({ servico: 'gpu-porteiro' });
    // Segura a trava de desligamento por até 4 horas (manutenção fora da fila). Aceita a chave da máquina (X-Chave) ou a do cliente.
    if (p === '/manter' && req.method === 'POST') {
      const quem = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
      if (!((env.CHAVE_MAQUINA && igual(req.headers.get('x-chave'), env.CHAVE_MAQUINA)) || (env.CHAVE_CLIENTE && igual(quem, env.CHAVE_CLIENTE)))) return json({ erro: 'chave' }, 401);
      const bruto = u.searchParams.get('min');
      let min = bruto === null || bruto.trim() === '' ? 120 : Number(bruto);
      if (!Number.isFinite(min)) min = 120;
      min = Math.max(0, Math.min(MANTER_MAX, Math.round(min)));
      if (min === 0) { await env.FILA.delete('manter_ate'); return json({ manter_ate: null, minutos: 0 }); }
      const ate = agora() + min * 60;
      await env.FILA.put('manter_ate', String(ate), { expirationTtl: min * 60 + 120 });
      return json({ manter_ate: ate, minutos: min });
    }
    const tk = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (!env.CHAVE_CLIENTE || !igual(tk, env.CHAVE_CLIENTE)) return json({ erro: 'chave' }, 401);

    if (p === '/pedir' && req.method === 'POST') {
      let b; try { b = await req.json(); } catch (e) { return json({ erro: 'json' }, 400); }
      const prompt = String(b.prompt || '').trim();
      if (!prompt || prompt.length > 2000) return json({ erro: 'prompt vazio ou com mais de 2000 caracteres' }, 400);
      const L = Math.round(Number(b.largura) || 1664), A = Math.round(Number(b.altura) || 928);
      if (L < 256 || L > 2048 || A < 256 || A > 2048) return json({ erro: 'tamanho de 256 a 2048' }, 400);
      const modelo = b.modelo === 'flux' ? 'flux' : 'qwen';
      const id = hex(crypto.getRandomValues(new Uint8Array(9)));
      await env.DB.prepare("INSERT INTO itens (id,prompt,largura,altura,modelo,rotulo,estado,criado,atualizado) VALUES (?,?,?,?,?,?,'pendente',?,?)")
        .bind(id, prompt, L, A, modelo, String(b.rotulo || '').slice(0, 120), agora(), agora()).run();
      return json({ id, estado: 'pendente' });
    }
    // Estado da máquina direto da AWS, sem depender dela (22/12/2026), e como a trava de desligamento está vendo as coisas.
    if (p === '/maquina' && req.method === 'GET') {
      const aws = await maquinaNaAws(env), pd = await podeDesligar(env);
      const o = { estado: aws.estado, ligada_desde: aws.ligadaDesde || null, pode_desligar: pd.pode, ...(pd.usuario ? { usuario_aws: pd.usuario } : {}),
        manter_ate: Number(await env.FILA.get('manter_ate')) || null, vigia: await env.FILA.get('ociosa', 'json'), consultado_em: agora() };
      if (aws.estado === 'running') {
        const r = await origem(env, '/saude', { limite: 8000 });
        const corpo = r && r.status === 200 ? await r.text().catch(() => '') : null;
        let s = null; try { s = JSON.parse(corpo); } catch (e) { s = null; }
        o.fila_da_maquina = corpo === null ? null : corpo.slice(0, 300);
        o.leitura = corpo === null ? 'sem_resposta' : filaDaMaquina(s);
      }
      return json(o);
    }
    // Manda um aviso de teste para o celular e diz o que o ntfy respondeu (sem mostrar o tópico).
    if (p === '/teste-aviso' && req.method === 'POST') {
      const t = String(env.NTFY_TOPICO || '').trim();
      if (!t) return json({ enviado: false, motivo: 'NTFY_TOPICO vazio' });
      const c = new AbortController(); const fim = setTimeout(() => c.abort(), 8000);
      try {
        const r = await fetch('https://ntfy.sh/', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: c.signal,
          body: JSON.stringify({ topic: t, title: 'Teste do aviso do porteiro', message: 'Se você recebeu isto, os avisos da máquina de GPU chegam no seu celular.', priority: 3 }) });
        const resposta = (await r.text().catch(() => '')).split(t).join('***').slice(0, 200);
        return json({ enviado: r.status >= 200 && r.status < 300, status: r.status, resposta });
      } catch (e) { return json({ enviado: false, motivo: String(e).slice(0, 120) }); } finally { clearTimeout(fim); }
    }
    let m = p.match(/^\/item\/([a-f0-9]{18})$/);
    if (m && req.method === 'GET') {
      const i = await env.DB.prepare('SELECT * FROM itens WHERE id=?').bind(m[1]).first();
      return i ? json(publico(i)) : json({ erro: 'não existe' }, 404);
    }
    m = p.match(/^\/imagem\/([a-f0-9]{18})$/);
    if (m && req.method === 'GET') {
      const img = await env.FILA.get('img:' + m[1], 'arrayBuffer');
      return img ? new Response(img, { headers: { 'content-type': 'image/png', 'cache-control': 'no-store' } }) : json({ erro: 'ainda não pronta ou vencida (14 dias)' }, 404);
    }
    if (p === '/fila' && req.method === 'GET') {
      const r = await env.DB.prepare("SELECT * FROM itens WHERE estado IN ('pendente','gerando','erro') OR atualizado > ? ORDER BY criado DESC LIMIT 60").bind(agora() - 86400).all();
      const maq = await env.FILA.get('maquina', 'json');
      return json({ maquina: maq, itens: (r.results || []).map(publico) });
    }
    if (p === '/saude' && req.method === 'GET') {
      if (env.CHAVE_MAQUINA && await noAr(env)) return json({ ok: true, estado: 'no_ar' });
      return json({ ok: false, estado: await estadoDaMaquina(env) });
    }
    return json({ erro: 'rota' }, 404);
  }
};