// Bateria do encurtador: sobe o servidor numa porta livre com uma pasta temporária.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { criarServidor, lojaPermitida, novoCodigo, ehRobo, ehRedeDaMeta, ipDoPedido, pedidoDeRobo, lerMovimento, lerPostDeCanal, lerCuponsDoSite, marcaDoToque, VERSAO } from '../../encurtador/servidor.mjs';
import { scriptDoToque, PARAMETRO_DO_TOQUE } from '../../site/src/lib/toque.mjs';
import { assinarFoto } from '../../encurtador/foto.mjs';
import { assinarCard, dadosDoCard, linhasDoNome } from '../../encurtador/card.mjs';
import { assinarReel, lerReel, ffmpegDisponivel } from '../../encurtador/reel.mjs';
import { assinarAchados, lerAchados } from '../../encurtador/achados.mjs';
import { createRequire } from 'node:module';
const sharp = createRequire(new URL('../../encurtador/package.json', import.meta.url))('sharp');   // fica em encurtador/node_modules

let falhas = 0;
const caso = (nome, ok, extra) => { console.log(`  ${ok ? 'PASS' : 'FALHA'}  ${nome}`); if (!ok) { falhas++; if (extra) console.log(extra); } };

const SENHA = 'x'.repeat(40);
const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'encurtador-'));
const sobe = (opcoes = {}) => new Promise((ok) => {
  const s = criarServidor({ pasta, segredo: SENHA, base: 'https://promox.example', ...opcoes });
  s.listen(0, () => ok({ s, raiz: `http://127.0.0.1:${s.address().port}` }));
});
const encurta = (raiz, url, senha = SENHA) => fetch(`${raiz}/api/encurtar`, { method: 'POST',
  headers: { Authorization: `Bearer ${senha}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) });

console.log('\n=== Encurtador ===');
caso('so loja da lista', lojaPermitida('https://www.mercadolivre.com.br/p/MLB123') && lojaPermitida('https://s.shopee.com.br/abc')
  && !lojaPermitida('https://golpe.example/x') && !lojaPermitida('http://www.amazon.com.br/dp/X') && !lojaPermitida('https://amazon.com.br.golpe.example/'));
caso('codigo de 5 letras sem caractere que confunde', /^[a-km-np-z2-9]{5}$/.test(novoCodigo(() => false)));

let { s, raiz } = await sobe();
const ML = 'https://www.mercadolivre.com.br/p/MLB47889235?matt_word=minhaetiqueta&matt_tool=12345678';
const r1 = await (await encurta(raiz, ML)).json();
caso('encurta e devolve o link com o dominio', /^https:\/\/promox\.example\/[a-z2-9]{5}$/.test(r1.curto), r1);
const r2 = await (await encurta(raiz, ML)).json();
caso('mesmo link, mesmo codigo', r2.codigo === r1.codigo);
caso('senha errada: 401', (await encurta(raiz, ML, 'y'.repeat(40))).status === 401);
caso('loja fora da lista: recusa', (await encurta(raiz, 'https://golpe.example/x')).status === 400);

const ida = await fetch(`${raiz}/${r1.codigo}`, { redirect: 'manual' });
caso('abre: 302 para o link de afiliado intacto', ida.status === 302 && ida.headers.get('location') === ML, ida.headers.get('location'));
caso('codigo que nao existe: 404', (await fetch(`${raiz}/zzzzz`, { redirect: 'manual' })).status === 404);
const cl = await (await fetch(`${raiz}/api/cliques`, { headers: { Authorization: `Bearer ${SENHA}` } })).json();
caso('conta o clique', cl.top[0].codigo === r1.codigo && cl.top[0].cliques === 1, cl);
// 21/10: robo (Google, previa do WhatsApp) e redirecionado mas nao conta
const GENTE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
caso('reconhece robos e gente', ['Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'WhatsApp/2.24.1 A', 'facebookexternalhit/1.1',
  'Mozilla/5.0 (compatible; bingbot/2.0)', 'curl/8.0', ''].every(ehRobo) && !ehRobo(GENTE) && !ehRobo('Mozilla/5.0 (Linux; Android 14) Chrome/128.0 Mobile Safari/537.36'));
const rb = await fetch(`${raiz}/${r1.codigo}`, { redirect: 'manual', headers: { 'User-Agent': 'WhatsApp/2.24.1 A' } });
const cl2 = await (await fetch(`${raiz}/api/cliques`, { headers: { Authorization: `Bearer ${SENHA}` } })).json();
caso('previa do WhatsApp: redireciona mas nao conta clique', rb.status === 302 && cl2.top[0].cliques === 1 && cl2.robos.links === 1, cl2);
caso('cliques pede senha', (await fetch(`${raiz}/api/cliques`)).status === 401);

await new Promise((ok) => s.close(ok));
({ s, raiz } = await sobe({ convite: 'https://chat.whatsapp.com/CONVITE' }));
const volta = await fetch(`${raiz}/${r1.codigo}`, { redirect: 'manual' });
caso('reiniciou: o link continua valendo (salvo no volume)', volta.status === 302 && volta.headers.get('location') === ML);
const home = await fetch(`${raiz}/`, { redirect: 'manual' });
caso('pagina inicial leva para o convite do grupo', home.status === 302 && home.headers.get('location') === 'https://chat.whatsapp.com/CONVITE');
const g = await fetch(`${raiz}/grupo?de=guia:cupom-amazon`, { redirect: 'manual' });
caso('/grupo leva ao convite', g.status === 302 && g.headers.get('location') === 'https://chat.whatsapp.com/CONVITE');
await fetch(`${raiz}/grupo?de=<script>`, { redirect: 'manual' });
const cg = await (await fetch(`${raiz}/api/cliques`, { headers: { Authorization: `Bearer ${SENHA}` } })).json();
caso('/grupo conta a origem e ignora origem estranha', cg.grupo['guia:cupom-amazon'] === 1 && cg.grupo.direto === 1 && !cg.grupo['<script>'], cg.grupo);
const gb = await fetch(`${raiz}/grupo?de=post:black-friday`, { redirect: 'manual', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' } });
await fetch(`${raiz}/grupo?de=post:pix`, { redirect: 'manual', headers: { 'User-Agent': GENTE } });
const cg2 = await (await fetch(`${raiz}/api/cliques`, { headers: { Authorization: `Bearer ${SENHA}` } })).json();
caso('/grupo: Googlebot vai ao convite mas nao conta', gb.status === 302 && !cg2.grupo['post:black-friday'] && cg2.robos.grupo === 1, cg2);
const ult1 = cg2.grupoRecentes[cg2.grupoRecentes.length - 1];
caso('/grupo: guarda a hora, a origem e a marca do toque (sem IP); link sem o parametro fica como nulo', ult1.de === 'post:pix' && Math.abs(Date.parse(ult1.quando) - Date.now()) < 60000
  && JSON.stringify(Object.keys(ult1).sort()) === JSON.stringify(['de', 'quando', 'toque']) && ult1.toque === null, cg2.grupoRecentes);
// 26/12: a marca do toque. O link de botao do site sai com toque=0 e ganha um numero sorteado na hora do toque; robo que le o link na pagina chega com o 0.
{
  const u = (q) => new URL(`http://x/grupo?${q}`);
  caso('marca do toque: letras minusculas e numeros, de 10 a 32', marcaDoToque(u('de=home&toque=mj9k2l1a0b3c4d5e6f7g')) === 'mj9k2l1a0b3c4d5e6f7g'
    && [u('de=home'), u('de=home&toque='), u('de=home&toque=curto'), u('de=home&toque=COM-MAIUSCULA1'), u('de=home&toque=' + 'a'.repeat(33)), u('de=home&toque=%3Cscript%3Eaaaaaa'), null, {}].every(x => marcaDoToque(x) === ''));
  const abre = (q, ua = GENTE) => fetch(`${raiz}/grupo?${q}`, { redirect: 'manual', headers: { 'User-Agent': ua } });
  const ultimo = async () => { const j = await (await fetch(`${raiz}/api/cliques`, { headers: { Authorization: `Bearer ${SENHA}` } })).json(); return { j, x: j.grupoRecentes[j.grupoRecentes.length - 1] }; };
  const t1 = await abre('de=home:topo&toque=mj9k2l1a0b3c4d5e6f7g');
  const a1 = await ultimo();
  caso('/grupo com a marca: vai ao convite e fica como toque', t1.status === 302 && t1.headers.get('location') === 'https://chat.whatsapp.com/CONVITE' && a1.x.de === 'home:topo' && a1.x.toque === true, a1.x);
  caso('/grupo: a marca nao volta no /api/cliques, so sim ou nao', !JSON.stringify(a1.j).includes('mj9k2l1a0b3c4d5e6f7g'));
  await abre('de=home:topo&toque=mj9k2l1a0b3c4d5e6f7g');
  const a2 = await ultimo();
  caso('/grupo: a mesma marca de novo (endereco reaberto) nao e outro toque', a2.x.toque === false && a2.j.grupoRecentes.filter(x => x.toque === true).length === 1, a2.j.grupoRecentes);
  await abre('de=guia:cupom-amazon&toque=torta');
  const torta = (await ultimo()).x;
  caso('/grupo: marca torta nao vale', torta.de === 'guia:cupom-amazon' && torta.toque === false, torta);
  const t0 = await abre('de=home:fim&toque=0');
  const a0 = await ultimo();
  caso('/grupo: link de botao do site aberto sem toque (ainda com o 0) vai ao convite e fica como nao tocado', t0.status === 302 && t0.headers.get('location') === 'https://chat.whatsapp.com/CONVITE' && a0.x.de === 'home:fim' && a0.x.toque === false, a0.x);
  await abre('de=blog&toque=');
  const vazio = (await ultimo()).x;
  await abre('de=status');
  const deForaDoSite = (await ultimo()).x;
  caso('/grupo: parametro vazio e nao tocado; link de fora do site (sem o parametro) fica nulo',
    vazio.de === 'blog' && vazio.toque === false && deForaDoSite.de === 'status' && deForaDoSite.toque === null, { vazio, deForaDoSite });
  const antes = (await ultimo()).j;
  await abre('de=sobre&toque=robo9k2l1a0b3c4d5e6f', 'Mozilla/5.0 (compatible; Googlebot/2.1)');
  const depois = (await ultimo()).j;
  caso('/grupo: robo que se apresenta nao conta nem com a marca', depois.robos.grupo === antes.robos.grupo + 1 && depois.grupoRecentes.length === antes.grupoRecentes.length);
  await abre('de=sobre&toque=robo9k2l1a0b3c4d5e6f');
  const aposRobo = (await ultimo()).x;
  caso('/grupo: a marca que um robo abriu antes nao fica gasta: a pessoa que chega com ela conta', aposRobo.de === 'sobre' && aposRobo.toque === true, aposRobo);
  // O site marca, o servidor reconhece: o mesmo script que vai na pagina (site/src/lib/toque.mjs), num documento de mentira.
  {
    const ouvintes = [];
    const navegador = { userActivation: { isActive: false } };
    new Function('document', 'navigator', scriptDoToque('https://temdescontos.com.br/grupo'))({ addEventListener: (tipo, f, captura) => ouvintes.push({ tipo, f, captura }) }, navegador);
    const link = (href) => { const a = { href, setAttribute(n, v) { if (n === 'href') a.href = v; }, closest: (seletor) => (seletor === 'a[href]' ? a : null) }; return a; };
    const evento = (tipo, a, isTrusted = true) => ouvintes.filter(o => o.tipo === tipo).forEach(o => o.f({ isTrusted, target: a }));
    caso('site: o script ouve toque, clique, clique do meio e menu, antes de todo mundo (captura)',
      JSON.stringify(ouvintes.map(o => o.tipo).sort()) === JSON.stringify(['auxclick', 'click', 'contextmenu', 'pointerdown']) && ouvintes.every(o => o.captura === true), ouvintes);
    const botao = link('https://temdescontos.com.br/grupo?de=guia%3Acupom-amazon&toque=0');
    evento('pointerdown', botao);
    const m1 = marcaDoToque(new URL(botao.href));
    evento('click', botao);
    const m2 = marcaDoToque(new URL(botao.href));
    caso('site: o toque poe a marca no link e guarda a origem; o clique seguinte troca por outra', !!m1 && !!m2 && m1 !== m2
      && new URL(botao.href).searchParams.get('de') === 'guia:cupom-amazon' && new URL(botao.href).searchParams.getAll(PARAMETRO_DO_TOQUE).length === 1, botao.href);
    const fabricado = link('https://temdescontos.com.br/grupo?de=home&toque=0');
    for (const tipo of ['pointerdown', 'click', 'auxclick', 'contextmenu']) evento(tipo, fabricado, false);
    caso('site: clique fabricado por codigo (nao veio do aparelho) nao marca', fabricado.href === 'https://temdescontos.com.br/grupo?de=home&toque=0', fabricado.href);
    // O fabricado logo depois de um gesto de verdade vale (leitor de tela, comando de voz); navegador antigo, sem userActivation, segue so pelo isTrusted.
    navegador.userActivation = undefined;
    evento('click', fabricado, false);
    const semApi = fabricado.href;
    navegador.userActivation = { isActive: true };
    evento('click', fabricado, false);
    caso('site: clique fabricado logo depois de um gesto de verdade marca; sem gesto, ou em navegador antigo, nao',
      semApi === 'https://temdescontos.com.br/grupo?de=home&toque=0' && !!marcaDoToque(new URL(fabricado.href)) && new URL(fabricado.href).searchParams.get('de') === 'home', { semApi, depois: fabricado.href });
    navegador.userActivation = { isActive: false };
    const fora = ['https://temdescontos.com.br/ab2cd', 'https://temdescontos.com.br/grupo/', 'https://temdescontos.com.br/grupos?de=home', 'https://www.temdescontos.com.br/blog/grupo',
      'https://chat.whatsapp.com/CONVITE', 'https://golpe.example/grupo?de=home', 'https://temdescontos.com.br.golpe.example/grupo', 'mailto:alguem@site.example', 'nao e endereco'];
    const outros = fora.map(link);
    for (const a of outros) for (const tipo of ['pointerdown', 'click', 'auxclick', 'contextmenu']) evento(tipo, a);
    caso('site: link que nao e o do grupo fica como esta', outros.every((a, i) => a.href === fora[i]), outros.map(a => a.href));
    const comWww = link('https://www.temdescontos.com.br/grupo?de=links&toque=0');
    evento('contextmenu', comWww);
    const anuncio = link('https://temdescontos.com.br/grupo?de=anuncio%3Av2&toque=0&ev=abc12345def&fbc=fb.1.1700000000000.AbCd');
    evento('auxclick', anuncio);
    const ua = new URL(anuncio.href);
    caso('site: vale com www, e o id da conversao de quem veio de anuncio fica no link', !!marcaDoToque(new URL(comWww.href)) && !!marcaDoToque(ua)
      && ua.searchParams.get('ev') === 'abc12345def' && ua.searchParams.get('fbc') === 'fb.1.1700000000000.AbCd' && ua.searchParams.get('de') === 'anuncio:v2', anuncio.href);
    let quebrou = false;
    try {
      for (const target of [null, undefined, 'texto', {}, { closest: () => null }, { closest: () => ({ href: 'torto' }) }, { closest: () => ({ href: { baseVal: 'https://temdescontos.com.br/grupo' } }) }]) ouvintes.forEach(o => o.f({ isTrusted: true, target }));
      ouvintes.forEach(o => { o.f({}); o.f(undefined); o.f(null); });
    } catch { quebrou = true; }
    caso('site: alvo estranho nunca derruba o clique', !quebrou);
    await abre(new URL(botao.href).search.slice(1));
    const vindo = await ultimo();
    caso('site e servidor: o link marcado pelo script da pagina chega como toque', vindo.x.de === 'guia:cupom-amazon' && vindo.x.toque === true, vindo.x);
  }
  // Robo abrindo os links do site sem parar nao tira da lista nem o toque de quem tocou nem o clique de quem veio de fora.
  const outros = (x) => x.toque !== true && x.toque !== false;
  const antesDaEnchente = (await ultimo()).j.grupoRecentes;
  const tocados = antesDaEnchente.filter(x => x.toque === true).length, deFora = antesDaEnchente.filter(outros).length;
  for (let i = 0; i < 305; i++) await abre(`de=post:p${i % 40}&toque=0`);
  const cheio = (await ultimo()).j.grupoRecentes;
  caso('/grupo: 305 botoes abertos sem toque nao empurram para fora o toque nem o link de fora (cada tipo com o seu limite de 300)',
    tocados === 3 && deFora >= 2 && cheio.filter(x => x.toque === true).length === tocados && cheio.filter(x => x.toque === false).length === 300
    && cheio.filter(outros).length === deFora && cheio.some(x => x.de === 'status' && x.toque === null)
    && cheio.every((x, i, l) => i === 0 || Date.parse(l[i - 1].quando) <= Date.parse(x.quando)), { tocados, deFora, total: cheio.length });
  for (let i = 0; i < 305; i++) await abre('de=status');
  const cheio2 = (await ultimo()).j.grupoRecentes;
  caso('/grupo: 305 links de fora tambem nao empurram o toque, e cada tipo para no seu limite', cheio2.filter(x => x.toque === true).length === tocados
    && cheio2.filter(x => x.toque === false).length === 300 && cheio2.filter(outros).length === 300 && cheio2.length === 600 + tocados
    && cheio2.every((x, i, l) => i === 0 || Date.parse(l[i - 1].quando) <= Date.parse(x.quando)), cheio2.length);
}
// 17/11: a revisao de anuncio da Meta abriu a pagina do v3 com User-Agent de celular comum e tocou em "Entrar no grupo".
// Contou como toque do anuncio e virou Lead. Quem vem da rede da propria Meta e robo, mesmo com cara de gente.
const DA_META = ['57.141.0.65', '31.13.24.1', '31.13.31.255', '157.240.0.1', '157.240.255.255', '173.252.127.255', '57.147.255.255',
  '2a03:2880:f0ff:1::1', '2A03:2880::', '2620:0:1c00::1', '2620:0:1cff:ffff::1', '::ffff:57.141.0.65', ' 57.141.0.65 '];
const DE_FORA = ['177.10.20.30', '189.5.6.7', '200.147.3.1', '57.141.1.1', '31.13.23.255', '31.13.32.0', '157.240.128.0', '57.148.0.0',
  '2a03:2881::1', '2804:14c::1', '2620:0:1d00::1', '', 'abc', '999.1.1.1', '1.2.3', '1.2.3.4.5', '2a03:2880', '2a03::2880::1', null, undefined, 0, {}];
caso('rede da Meta: reconhece IPv4 e IPv6, inclusive o caso de 17/11', DA_META.every(ehRedeDaMeta), DA_META.filter(x => !ehRedeDaMeta(x)));
caso('rede da Meta: operadora brasileira, vizinho de bloco e endereco torto ficam de fora', !DE_FORA.some(ehRedeDaMeta), DE_FORA.filter(ehRedeDaMeta));
caso('endereco de quem pediu: o primeiro do X-Forwarded-For', ipDoPedido({ 'x-forwarded-for': '57.141.0.65, 10.0.0.1' }) === '57.141.0.65' && ipDoPedido({}) === '' && ipDoPedido(null) === '');
caso('robo pela rede, mesmo com User-Agent de gente; gente de operadora nao e robo', pedidoDeRobo({ 'user-agent': GENTE, 'x-forwarded-for': '57.141.0.65' })
  && !pedidoDeRobo({ 'user-agent': GENTE, 'x-forwarded-for': '177.10.20.30' }) && !pedidoDeRobo({ 'user-agent': GENTE }) && pedidoDeRobo({ 'x-forwarded-for': '177.10.20.30' }));
const antesMeta = await (await fetch(`${raiz}/api/cliques`, { headers: { Authorization: `Bearer ${SENHA}` } })).json();
const gm = await fetch(`${raiz}/grupo?de=anuncio:v3`, { redirect: 'manual', headers: { 'User-Agent': GENTE, 'X-Forwarded-For': '57.141.0.65' } });
const lm = await fetch(`${raiz}/${r1.codigo}`, { redirect: 'manual', headers: { 'User-Agent': GENTE, 'X-Forwarded-For': '2a03:2880:f0ff:1::1' } });
const gg = await fetch(`${raiz}/grupo?de=anuncio:v3`, { redirect: 'manual', headers: { 'User-Agent': GENTE, 'X-Forwarded-For': '177.10.20.30' } });
const depoisMeta = await (await fetch(`${raiz}/api/cliques`, { headers: { Authorization: `Bearer ${SENHA}` } })).json();
caso('/grupo: revisao da Meta vai ao convite mas nao conta toque', gm.status === 302 && gm.headers.get('location') === 'https://chat.whatsapp.com/CONVITE'
  && depoisMeta.robos.grupo === antesMeta.robos.grupo + 1, depoisMeta.robos);
caso('/grupo: gente pelo mesmo anuncio conta um toque so', gg.status === 302 && depoisMeta.grupo['anuncio:v3'] === 1
  && depoisMeta.grupoRecentes.filter(x => x.de === 'anuncio:v3').length === 1, depoisMeta.grupo);
caso('link curto: rede da Meta e redirecionada mas nao conta clique', lm.status === 302 && lm.headers.get('location') === ML
  && depoisMeta.robos.links === antesMeta.robos.links + 1 && depoisMeta.top[0].cliques === antesMeta.top[0].cliques, depoisMeta.robos);
// 18/11: entradas e saidas da comunidade avisadas pelo WhatsApp. So resumo (12 letras de hash), hora e tipo.
const mandaMov = (corpo, senha = SENHA) => fetch(`${raiz}/api/movimento`, { method: 'POST',
  headers: { Authorization: `Bearer ${senha}`, 'Content-Type': 'application/json' }, body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo) });
const ID1 = 'a1b2c3d4e5f6', ID2 = '0f1e2d3c4b5a';
const haPouco = new Date(Date.now() - 4 * 60e3).toISOString();
caso('movimento: sem a senha, 401', (await mandaMov({ tipo: 'saiu', ids: [ID1] }, 'y'.repeat(40))).status === 401);
const mv1 = await mandaMov({ tipo: 'entrou', ids: [ID1], quando: haPouco });
caso('movimento: guarda a entrada', mv1.status === 200 && (await mv1.json()).guardados === 1);
caso('movimento: o mesmo aviso de novo nao duplica', (await (await mandaMov({ tipo: 'entrou', ids: [ID1], quando: haPouco })).json()).guardados === 0);
await mandaMov({ tipo: 'saiu', ids: [ID1, ID2] });
for (const ruim of [{ tipo: 'sumiu', ids: [ID1] }, { tipo: 'saiu' }, { tipo: 'saiu', ids: [] }, { tipo: 'saiu', ids: ['5511977776666'] }, { tipo: 'saiu', ids: ['776666'] },
  { tipo: 'saiu', ids: [ID1.toUpperCase()] }, { tipo: 'saiu', ids: Array(21).fill(0).map((_, i) => ('00000000000' + i.toString(16)).slice(-12)) }, { tipo: 'saiu', ids: [123456789012] }, '{', '[]', 'null', '']) {
  const rr = await mandaMov(ruim);
  caso(`movimento torto recusado: ${JSON.stringify(ruim).slice(0, 60)}`, rr.status === 400, rr.status);
}
const cm = await (await fetch(`${raiz}/api/cliques`, { headers: { Authorization: `Bearer ${SENHA}` } })).json();
caso('movimentos voltam no /api/cliques, so com quando, tipo e id', cm.movimentos.length === 3 && cm.movimentos[0].quando === haPouco && cm.movimentos[0].tipo === 'entrou' && cm.movimentos[0].id === ID1
  && cm.movimentos.every(x => Object.keys(x).sort().join() === 'id,quando,tipo'), cm.movimentos);
caso('telefone nunca e aceito como id', !JSON.stringify(cm.movimentos).includes('5511'));
caso('a versao do que esta no ar sai no /api/cliques', cm.versao === VERSAO && /^\d{4}-\d{2}-\d{2}-/.test(VERSAO), cm.versao);
caso('movimento: hora de mais de um dia atras, no futuro ou torta vira a hora de agora', [new Date(Date.now() - 3 * 864e5).toISOString(), new Date(Date.now() + 3600e3).toISOString(), 'ontem', undefined, 12345]
  .every(q => { const l = lerMovimento({ tipo: 'saiu', ids: [ID1], quando: q }, Date.now()); return l && Math.abs(Date.parse(l[0].quando) - Date.now()) < 5000; }));
caso('movimento: id repetido no mesmo aviso entra uma vez', lerMovimento({ tipo: 'saiu', ids: [ID1, ID1] }).length === 1);
// 20/11: post de canal oficial de loja (Magalu), guardado pelo fluxo 01 e lido pelo garimpo.
const POST = { id: 'magalu-oficial/3EB0TESTE0001', canal: 'magalu-oficial', quando: haPouco, foto: 'https://f004.example.com/file/x/foto.jpg',
  texto: '*Produto:* Jogo de Potes Teste 7 Pecas\n\n*Preco:* R$ 77,50\n\nhttps://maga.lu/teste', links: ['https://maga.lu/teste'] };
const mandaCanal = (corpo, senha = SENHA) => fetch(`${raiz}/api/canal`, { method: 'POST',
  headers: { Authorization: `Bearer ${senha}`, 'Content-Type': 'application/json' }, body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo) });
caso('canal: sem a senha, 401 (POST e GET)', (await mandaCanal({ post: POST }, 'y'.repeat(40))).status === 401
  && (await fetch(`${raiz}/api/canal`, { headers: { Authorization: `Bearer ${'y'.repeat(40)}` } })).status === 401);
const pc1 = await mandaCanal({ post: POST });
caso('canal: guarda o post', pc1.status === 200 && (await pc1.json()).novo === true);
caso('canal: o mesmo post de novo nao duplica', (await (await mandaCanal({ post: POST })).json()).novo === false);
for (const ruim of [{ post: { ...POST, id: 'x' } }, { post: { ...POST, foto: 'http://inseguro.example/f.jpg' } }, { post: { ...POST, texto: '' } },
  { post: { ...POST, texto: 'a'.repeat(2001) } }, { post: { ...POST, canal: 'Canal Com Espaco' } }, {}, '{', 'null']) {
  const rr = await mandaCanal(ruim);
  caso(`canal: post torto recusado: ${JSON.stringify(ruim).slice(0, 50)}`, rr.status === 400, rr.status);
}
const gc = await (await fetch(`${raiz}/api/canal`, { headers: { Authorization: `Bearer ${SENHA}` } })).json();
caso('canal: GET devolve o post com id, canal, hora, foto, texto e links', gc.posts.length === 1 && gc.posts[0].id === POST.id && gc.posts[0].quando === haPouco
  && gc.posts[0].links[0] === 'https://maga.lu/teste' && Object.keys(gc.posts[0]).sort().join() === 'canal,foto,id,links,quando,texto,tipo' && gc.posts[0].tipo === 'produto', gc.posts);
// 24/11: post de cupom (canal de afiliados do ML) pode vir sem foto e so sai para quem pede ?tipo=cupom.
const CUP = { id: 'ml-afiliados/3EB0TESTE0002', canal: 'ml-afiliados', quando: haPouco, foto: '', tipo: 'cupom', texto: 'TESTECUPOM 30% OFF', links: ['https://bit.ly/a', 'https://bit.ly/b', 'https://bit.ly/c', 'https://bit.ly/d'] };
caso('canal: cupom sem foto e guardado', (await mandaCanal({ post: CUP })).status === 200);
caso('canal: produto sem foto continua recusado', (await mandaCanal({ post: { ...POST, id: 'magalu-oficial/3EB0TESTE0003', foto: '' } })).status === 400);
const soProd = await (await fetch(`${raiz}/api/canal`, { headers: { Authorization: `Bearer ${SENHA}` } })).json();
const soCup = await (await fetch(`${raiz}/api/canal?tipo=cupom`, { headers: { Authorization: `Bearer ${SENHA}` } })).json();
caso('canal: o garimpo (GET sem tipo) nao recebe cupom; ?tipo=cupom so recebe cupom, com os 4 links', soProd.posts.length === 1 && soProd.posts[0].tipo === 'produto'
  && soCup.posts.length === 1 && soCup.posts[0].id === CUP.id && soCup.posts[0].links.length === 4, { soProd, soCup });
caso('canal: link que nao e https fica de fora', lerPostDeCanal({ post: { ...POST, links: ['javascript:alert(1)', 'https://maga.lu/ok'] } }).links.join() === 'https://maga.lu/ok');
caso('canal: hora torta ou de mais de 24h vira a hora de agora', ['ontem', new Date(Date.now() - 2 * 864e5).toISOString()]
  .every(q => Math.abs(Date.parse(lerPostDeCanal({ post: { ...POST, quando: q } }).quando) - Date.now()) < 5000));
// 21/12: lista pronta da pagina de cupons do site (fluxo 10). POST com senha; GET sem senha, so cupom valido hoje.
const hojeSP = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const CS = (o = {}) => ({ codigo: 'TESTECUPOM', desconto: '15% OFF', condicao: 'em compras acima de R$ 200, desconto de até R$ 80', categoria: null, obs: null,
  ate: hojeSP, visto: new Date().toISOString(), fonte: 'telegram', link: 'https://promox.example/abcde', ...o });
const mandaCupons = (corpo, senha = SENHA) => fetch(`${raiz}/api/cupons`, { method: 'POST',
  headers: { Authorization: `Bearer ${senha}`, 'Content-Type': 'application/json' }, body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo) });
caso('cupons: GET sem nada guardado responde lista vazia, sem senha', (await (await fetch(`${raiz}/api/cupons`)).json()).cupons.length === 0);
caso('cupons: POST sem a senha, 401', (await mandaCupons({ cupons: [CS()] }, 'y'.repeat(40))).status === 401);
const pcs = await mandaCupons({ geral: 'https://promox.example/geral', cupons: [CS(), CS({ codigo: 'TESTEOFICIAL', fonte: 'oficial', categoria: 'Casa e Construção', link: 'https://www.mercadolivre.com.br/x?matt_word=minhaetiqueta' }),
  CS({ codigo: 'TESTEVENCIDO', ate: '2020-01-01' }), CS({ codigo: 'TESTESEMLINK', link: null })] });
caso('cupons: guarda a lista', pcs.status === 200 && (await pcs.json()).guardados === 4);
const gcs = await fetch(`${raiz}/api/cupons`);
const gcj = await gcs.json();
caso('cupons: GET sem senha devolve so os validos hoje, com a hora da lista e o link geral', gcs.status === 200 && gcj.cupons.length === 3 && !gcj.cupons.some(c => c.codigo === 'TESTEVENCIDO')
  && Number.isFinite(Date.parse(gcj.atualizado)) && gcj.geral === 'https://promox.example/geral', gcj);
caso('cupons: GET pode ficar 1 minuto em cache', /max-age=60/.test(gcs.headers.get('cache-control') || ''));
for (const [nome, ruim] of [['codigo minusculo', { cupons: [CS({ codigo: 'teste' })] }], ['html no texto', { cupons: [CS({ condicao: '<b>x</b>' })] }],
  ['link de outro site', { cupons: [CS({ link: 'https://golpe.example/x' })] }], ['link http', { cupons: [CS({ link: 'http://www.mercadolivre.com.br/x' })] }],
  ['sem desconto', { cupons: [CS({ desconto: '' })] }], ['fonte desconhecida', { cupons: [CS({ fonte: 'outra' })] }], ['data torta', { cupons: [CS({ ate: '20/12' })] }],
  ['link geral de outro site', { cupons: [CS()], geral: 'https://golpe.example/x' }], ['lista grande demais', { cupons: Array.from({ length: 41 }, (_, i) => CS({ codigo: 'TESTE' + i })) }], ['sem lista', {}], ['json torto', '{']]) {
  const rr = await mandaCupons(ruim);
  caso(`cupons: lista torta recusada (${nome})`, rr.status === 400, rr.status);
}
caso('cupons: lista torta nao apaga a boa', (await (await fetch(`${raiz}/api/cupons`)).json()).cupons.length === 3);
caso('cupons: codigo repetido na lista entra uma vez', lerCuponsDoSite({ cupons: [CS(), CS()] }, 'https://promox.example').lista.length === 1);
await new Promise((ok) => s.close(ok));
{
  const gravado = fs.readFileSync(path.join(pasta, 'links.json'), 'utf8');
  caso('/grupo: no disco fica so toque sim, nao ou nulo; a marca em si nunca', /"toque":true/.test(gravado) && /"toque":null/.test(gravado) && !/"toque":"/.test(gravado) && !gravado.includes('mj9k2l1a0b3c4d5e6f7g') && !gravado.includes('robo9k2l1a0b3c4d5e6f'), gravado.slice(0, 200));
}
({ s, raiz } = await sobe({ convite: 'https://chat.whatsapp.com/CONVITE' }));
const cm2 = await (await fetch(`${raiz}/api/cliques`, { headers: { Authorization: `Bearer ${SENHA}` } })).json();
caso('reiniciou: os movimentos continuam (salvos no volume)', cm2.movimentos.length === 3, cm2.movimentos);
const gc2 = await (await fetch(`${raiz}/api/canal`, { headers: { Authorization: `Bearer ${SENHA}` } })).json();
caso('reiniciou: o post do canal continua (salvo no volume)', gc2.posts.length === 1 && gc2.posts[0].id === POST.id, gc2.posts);
caso('reiniciou: a lista de cupons continua (salva no volume)', (await (await fetch(`${raiz}/api/cupons`)).json()).cupons.length === 3);
// Movimento velho (mais de 30 dias) sai quando chega um novo.
{
  const arq = fs.readdirSync(pasta).map(f => path.join(pasta, f)).find(f => { try { return fs.statSync(f).isFile() && JSON.parse(fs.readFileSync(f, 'utf8')).movimentos; } catch { return false; } });
  await new Promise((ok) => s.close(ok));
  const d = JSON.parse(fs.readFileSync(arq, 'utf8'));
  d.movimentos.unshift({ quando: new Date(Date.now() - 40 * 864e5).toISOString(), tipo: 'saiu', id: 'ffffffffffff' });
  fs.writeFileSync(arq, JSON.stringify(d));
  ({ s, raiz } = await sobe({ convite: 'https://chat.whatsapp.com/CONVITE' }));
  await mandaMov({ tipo: 'entrou', ids: [ID2] });
  const cm3 = await (await fetch(`${raiz}/api/cliques`, { headers: { Authorization: `Bearer ${SENHA}` } })).json();
  caso('movimento de mais de 30 dias sai da memoria', cm3.movimentos.length === 4 && !cm3.movimentos.some(x => x.id === 'ffffffffffff'), cm3.movimentos);
}
// Post de cupom fica 10 dias (pagina de cupons); post de produto, 24h. O GET de sempre continua so com as 24h.
{
  const arq = fs.readdirSync(pasta).map(f => path.join(pasta, f)).find(f => { try { return fs.statSync(f).isFile() && Array.isArray(JSON.parse(fs.readFileSync(f, 'utf8')).canal); } catch { return false; } });
  await new Promise((ok) => s.close(ok));
  const d = JSON.parse(fs.readFileSync(arq, 'utf8'));
  const tres = new Date(Date.now() - 3 * 864e5).toISOString(), doze = new Date(Date.now() - 12 * 864e5).toISOString();
  d.canal.push({ ...CUP, id: 'ml-afiliados/3EB0TESTE0010', quando: tres }, { ...CUP, id: 'ml-afiliados/3EB0TESTE0011', quando: doze },
    { ...POST, id: 'magalu-oficial/3EB0TESTE0012', quando: tres });
  fs.writeFileSync(arq, JSON.stringify(d));
  ({ s, raiz } = await sobe({ convite: 'https://chat.whatsapp.com/CONVITE' }));
  await mandaCanal({ post: { ...CUP, id: 'ml-afiliados/3EB0TESTE0013', quando: haPouco } });
  const ver = async (q) => (await (await fetch(`${raiz}/api/canal${q}`, { headers: { Authorization: `Bearer ${SENHA}` } })).json()).posts.map(x => x.id);
  const longo = await ver('?tipo=cupom&horas=240'), curto = await ver('?tipo=cupom'), prod = await ver('');
  caso('canal: cupom de 3 dias fica e sai no ?horas=240; o de 12 dias sai da memoria', longo.includes('ml-afiliados/3EB0TESTE0010') && !longo.includes('ml-afiliados/3EB0TESTE0011'), longo);
  caso('canal: sem ?horas, cupom continua so das 24h (fluxo 09 igual)', !curto.includes('ml-afiliados/3EB0TESTE0010') && curto.includes('ml-afiliados/3EB0TESTE0013'), curto);
  caso('canal: produto de 3 dias sai da memoria (garimpo igual)', !prod.includes('magalu-oficial/3EB0TESTE0012'), prod);
}
await new Promise((ok) => s.close(ok));

// com o site no www: o dominio sem www so guarda os links curtos
({ s, raiz } = await sobe({ convite: 'https://chat.whatsapp.com/CONVITE', site: 'https://www.temdescontos.example/' }));
const ini = await fetch(`${raiz}/?utm_source=bio`, { redirect: 'manual' });
caso('com SITE_URL, a pagina inicial vai para o site (com o ?utm)', ini.status === 301 && ini.headers.get('location') === 'https://www.temdescontos.example/?utm_source=bio', ini.headers.get('location'));
const pag = await fetch(`${raiz}/guias/cupom?x=1`, { redirect: 'manual' });
caso('caminho do site vai para o www', pag.status === 301 && pag.headers.get('location') === 'https://www.temdescontos.example/guias/cupom?x=1');
const fim = await fetch(`${raiz}/zzzzz`, { redirect: 'manual' });
caso('codigo que nao existe mais: pagina de oferta encerrada', fim.status === 302 && fim.headers.get('location') === 'https://www.temdescontos.example/oferta-encerrada');
const ok2 = await fetch(`${raiz}/${r1.codigo}`, { redirect: 'manual' });
caso('com SITE_URL, o link curto continua indo para a loja', ok2.status === 302 && ok2.headers.get('location') === ML);
caso('com SITE_URL, /saude continua respondendo', (await fetch(`${raiz}/saude`)).status === 200);
await new Promise((ok) => s.close(ok));

// varios grupos: vale o ultimo convite (o grupo mais novo, com vaga); ?n= abre um especifico
({ s, raiz } = await sobe({ convite: 'https://chat.whatsapp.com/G1, https://chat.whatsapp.com/G2,https://chat.whatsapp.com/G3' }));
const ult = await fetch(`${raiz}/grupo?de=home`, { redirect: 'manual' });
caso('varios convites: /grupo abre o ultimo (grupo com vaga)', ult.headers.get('location') === 'https://chat.whatsapp.com/G3', ult.headers.get('location'));
const seg = await fetch(`${raiz}/grupo?n=2`, { redirect: 'manual' });
caso('/grupo?n=2 abre o segundo', seg.headers.get('location') === 'https://chat.whatsapp.com/G2');
const fora = await fetch(`${raiz}/grupo?n=9`, { redirect: 'manual' });
caso('n que nao existe: cai no ultimo', fora.headers.get('location') === 'https://chat.whatsapp.com/G3');
await new Promise((ok) => s.close(ok));

// Foto com logo (18/10): só com assinatura; 1200x630 com o logo no canto; foto que não abre volta para a original.
const quadrada = await sharp({ create: { width: 800, height: 800, channels: 3, background: '#3366cc' } }).jpeg().toBuffer();
let baixadas = 0;
({ s, raiz } = await sobe({ baixarFoto: async (u) => { baixadas++; if (/quebrada/.test(u)) throw new Error('x'); return quadrada; } }));
const FOTO = 'https://http2.mlstatic.com/D_NQ_NP_teste.jpg';
const semAss = await fetch(`${raiz}/foto?u=${encodeURIComponent(FOTO)}`, { redirect: 'manual' });
caso('/foto sem assinatura: 403 (ninguem usa o dominio de proxy)', semAss.status === 403);
const assErrada = await fetch(`${raiz}/foto?u=${encodeURIComponent(FOTO)}&a=${assinarFoto('outra-senha', FOTO)}`, { redirect: 'manual' });
caso('/foto com assinatura de outra senha: 403', assErrada.status === 403);
const ok1 = await fetch(`${raiz}/foto?u=${encodeURIComponent(FOTO)}&a=${assinarFoto(SENHA, FOTO)}`);
const jpg = Buffer.from(await ok1.arrayBuffer());
const meta = await sharp(jpg).metadata();
caso('/foto assinada: jpeg 1200x630', ok1.status === 200 && ok1.headers.get('content-type') === 'image/jpeg' && meta.width === 1200 && meta.height === 630, meta);
const px = async (x, y) => [...(await sharp(jpg).extract({ left: x, top: y, width: 1, height: 1 }).raw().toBuffer())];
const lado = await px(40, 40), meio = await px(600, 315);
const caixa = await sharp(jpg).extract({ left: 1200 - 22 - 120, top: 630 - 22 - 80, width: 120, height: 80 }).raw().toBuffer();
let cor = 0; for (let i = 0; i < caixa.length; i += 3) if (Math.min(caixa[i], caixa[i + 1], caixa[i + 2]) < 200) cor++;
const canto = cor / (caixa.length / 3);
caso('fundo branco nas laterais e a foto no meio', lado.every(v => v > 245) && meio[2] > 150 && meio[0] < 90, { lado, meio });
caso('logo no canto de baixo a direita (canto branco ficou colorido)', canto > 0.2, canto);
await fetch(`${raiz}/foto?u=${encodeURIComponent(FOTO)}&a=${assinarFoto(SENHA, FOTO)}`);
caso('segunda vez vem do cache (nao baixa de novo)', baixadas === 1, baixadas);
const QUEBRADA = 'https://http2.mlstatic.com/quebrada.jpg';
const q = await fetch(`${raiz}/foto?u=${encodeURIComponent(QUEBRADA)}&a=${assinarFoto(SENHA, QUEBRADA)}`, { redirect: 'manual' });
caso('foto que nao abre: manda para a original (post sai sem logo, mas com foto)', q.status === 302 && q.headers.get('location') === QUEBRADA);

// Card do status (27/10): 1080x1920, só assinado, de maior que por.
const D = dadosDoCard({ n: 'Fone Teste Bluetooth Com Cancelamento De Ruido Ativo', de: 500, por: 249.9, f: FOTO, l: 'Mercado Livre', v: '27/10 às 12h00' });
const cSem = await fetch(`${raiz}/card?d=${D}`);
caso('/card sem assinatura: 403', cSem.status === 403);
const cOk = await fetch(`${raiz}/card?d=${D}&a=${assinarCard(SENHA, D)}`);
const cJpg = Buffer.from(await cOk.arrayBuffer());
const cMeta = await sharp(cJpg).metadata();
caso('/card assinado: jpeg 1080x1920', cOk.status === 200 && cMeta.width === 1080 && cMeta.height === 1920, cMeta);
const cPx = async (x, y) => [...(await sharp(cJpg).extract({ left: x, top: y, width: 1, height: 1 }).raw().toBuffer())];
const cFoto = await cPx(540, 705), cSelo = await cPx(875, 420);
caso('foto no card branco e selo vermelho por cima', cFoto[2] > 150 && cFoto[0] < 90 && cSelo[0] > 180 && cSelo[1] < 110, { cFoto, cSelo });
const ruim = dadosDoCard({ n: 'X', de: 100, por: 150 });
const cFeed = await fetch(`${raiz}/card?d=${D}&a=${assinarCard(SENHA, D)}&f=feed`);
const cFeedMeta = await sharp(Buffer.from(await cFeed.arrayBuffer())).metadata();
caso('/card com f=feed: jpeg 1080x1350', cFeed.status === 200 && cFeedMeta.width === 1080 && cFeedMeta.height === 1350, cFeedMeta);
caso('/card com "de" menor que "por": 403', (await fetch(`${raiz}/card?d=${ruim}&a=${assinarCard(SENHA, ruim)}`)).status === 403);
const semFoto = dadosDoCard({ n: 'Sem Foto', de: 100, por: 50, f: 'https://http2.mlstatic.com/quebrada.jpg' });
caso('/card com foto que nao abre: sai sem foto', (await fetch(`${raiz}/card?d=${semFoto}&a=${assinarCard(SENHA, semFoto)}`)).status === 200);
// Foto em cena (15/11): guarda a imagem e o card do feed com a foto no topo.
const png = await sharp({ create: { width: 1024, height: 1024, channels: 3, background: '#3a6' } }).png().toBuffer();
const sobeImg = (corpo, senha = SENHA) => fetch(`${raiz}/api/imagem`, { method: 'POST', headers: { Authorization: `Bearer ${senha}`, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
caso('/api/imagem sem senha: 401', (await sobeImg({ dados: 'data:image/png;base64,' + png.toString('base64') }, 'y'.repeat(40))).status === 401);
caso('/api/imagem que nao e imagem: 400', (await sobeImg({ dados: 'data:text/html;base64,PGI+' })).status === 400 && (await sobeImg({ dados: 'data:image/png;base64,QUFB' })).status === 400);
const gi = await (await sobeImg({ dados: 'data:image/png;base64,' + png.toString('base64') })).json();
caso('/api/imagem guarda e devolve o endereco', /^https:\/\/promox\.example\/img\/[a-f0-9]{24}\.jpg$/.test(gi.url || ''), gi);
const gImg = await fetch(`${raiz}/img/${String(gi.url).split('/img/')[1]}`);
caso('/img devolve o jpg', gImg.status === 200 && gImg.headers.get('content-type') === 'image/jpeg');
caso('/img que nao existe ou nome estranho: 404/301', (await fetch(`${raiz}/img/${'a'.repeat(24)}.jpg`)).status === 404 && (await fetch(`${raiz}/img/../links.json`, { redirect: 'manual' })).status !== 200);
const DC = dadosDoCard({ n: 'Smart TV LG NANO 4K 65 polegadas', de: 3805.68, por: 3261, f: 'https://http2.mlstatic.com/tv.jpg', l: 'Mercado Livre', v: '15/11 às 12h', c: 1 });
const cCena = await fetch(`${raiz}/card?d=${DC}&a=${assinarCard(SENHA, DC)}&f=feed`);
const cCenaBuf = Buffer.from(await cCena.arrayBuffer());
const cCenaMeta = await sharp(cCenaBuf).metadata();
caso('/card feed com foto em cena: jpeg 1080x1350', cCena.status === 200 && cCenaMeta.width === 1080 && cCenaMeta.height === 1350, cCenaMeta);
fs.writeFileSync(path.join(os.tmpdir(), 'card-cena-feed.jpg'), cCenaBuf);
const cCenaStory = await fetch(`${raiz}/card?d=${DC}&a=${assinarCard(SENHA, DC)}`);
fs.writeFileSync(path.join(os.tmpdir(), 'card-cena-story.jpg'), Buffer.from(await cCenaStory.arrayBuffer()));
caso('/card story com foto em cena: 200', cCenaStory.status === 200);
// Reel das ofertas (15/11)
const o3 = (x = {}) => ({ n: 'Smart TV LG 65', de: 3805.68, por: 3261, f: 'https://td.example/img/a.jpg', l: 'Mercado Livre', ...x });
const DR = (o) => Buffer.from(JSON.stringify({ o, v: '15/11' })).toString('base64url');
caso('reel: aceita 2 ou 3 ofertas', !!lerReel(DR([o3(), o3()])) && !!lerReel(DR([o3(), o3(), o3()])) && !lerReel(DR([o3()])) && !lerReel(DR([o3(), o3(), o3(), o3()])));
caso('reel: tira oferta sem foto https ou com de menor que por', !lerReel(DR([o3(), o3({ f: 'http://x/a.jpg' })])) && !lerReel(DR([o3(), o3({ de: 10, por: 20 })])) && !lerReel('lixo'));
caso('reel: sem assinatura certa, 403', (await fetch(`${raiz}/reel?d=${DR([o3(), o3()])}&a=${'0'.repeat(24)}`)).status === 403);
caso('reel: assinatura propria (nao vale a do card)', assinarReel(SENHA, 'x') !== assinarCard(SENHA, 'x'));
caso('reel: ffmpeg encontrado', fs.existsSync(ffmpegDisponivel()) || ffmpegDisponivel() === 'ffmpeg');
// Carrossel de achados (15/11)
const oa = (x = {}) => ({ n: 'Oculos de sol', de: 27, por: 18.6, f: 'https://http2.mlstatic.com/a.jpg', l: 'Shopee', v: '15/11', ...x });
const DA = (o) => Buffer.from(JSON.stringify({ t: 'abaixo de R$ 50', o })).toString('base64url');
caso('achados: aceita 3 a 5 ofertas', !!lerAchados(DA([oa(), oa(), oa()])) && !!lerAchados(DA([oa(), oa(), oa(), oa(), oa()])) && !lerAchados(DA([oa(), oa()])) && !lerAchados(DA([oa(), oa(), oa(), oa(), oa(), oa()])));
caso('achados: tira oferta sem foto https ou com de menor que por', !lerAchados(DA([oa(), oa(), oa({ f: 'http://x' })])) && !lerAchados(DA([oa(), oa(), oa({ de: 5 })])));
const d3 = DA([oa(), oa({ n: 'Fone' }), oa({ n: 'Chinelo' })]);
caso('achados: assinatura errada ou tela fora da faixa, 403', (await fetch(`${raiz}/achados?d=${d3}&a=${'0'.repeat(24)}&i=0`)).status === 403 && (await fetch(`${raiz}/achados?d=${d3}&a=${assinarAchados(SENHA, d3)}&i=9`)).status === 403);
for (const i of [0, 1, 4]) {
  const t = await fetch(`${raiz}/achados?d=${d3}&a=${assinarAchados(SENHA, d3)}&i=${i}`);
  const meta = await sharp(Buffer.from(await t.arrayBuffer())).metadata();
  caso(`achados: tela ${i} em jpg 1080x1350`, t.status === 200 && meta.width === 1080 && meta.height === 1350, meta);
}
caso('nome em ate 2 linhas, por palavra', JSON.stringify(linhasDoNome('Chave De Impacto Kinetx 68vf Brushless 880nm 2 Baterias')) === JSON.stringify(['Chave De Impacto', 'Kinetx 68vf Brushless']));
await new Promise((ok) => s.close(ok));
fs.rmSync(pasta, { recursive: true, force: true });

console.log(falhas ? `\n${falhas} FALHA(S)` : '\n  todos passaram');
process.exit(falhas ? 1 : 0);
