// Bateria do relatório do dia (fluxo 05, 17/11). Telefones e números inventados.
// O que não pode acontecer: guardar telefone, contar errado quem entrou e saiu, trocar a origem,
// mandar o relatório duas vezes no dia, o token da Meta aparecer na saída, travessão no texto.
import { pegarCodigo, rodar } from './executar.mjs';
import fs from 'node:fs';
import { idDoMembro, linhaDaOrigem } from '../../lib/aviso-entrada.mjs';
import { diferencaDeIds, janelaDaOrigem, origensProvaveis, registrarMovimento, categoriaDaOrigem, conjuntosDoDia, saldoDaConta,
  orcamentoDiario, faixaDoCusto, relatorioDoDia, horaDoRelatorio, marcarRelatorio, gruposDasOfertas, pessoasNosGrupos, separarRobos, origemDePaginaDoSite, marcasDoDia, diaFechado, idsQueSairam, aplicarAvisos, tirarQuemSaiu, entradasComAviso, origemPeloAviso, linhaDaOrigemPeloAviso } from '../../lib/relatorio-grupo.mjs';

let ok = 0, mau = 0;
const caso = (nome, cond, extra) => {
  if (cond) { ok++; console.log(`  PASS  ${nome}`); }
  else { mau++; console.log(`  FAIL  ${nome}`, extra === undefined ? '' : JSON.stringify(extra)); }
};
const TRAVESSAO = /[\u2013\u2014]/;
// 17/11 em São Paulo (UTC-3): 14h = 17h UTC; 23h50 = 02h50 UTC do dia 18.
const SP = (hhmm, dia = '17') => new Date(`2026-11-${dia}T${hhmm}${hhmm.length === 5 ? ':00' : ''}-03:00`);

console.log('# Regras');
caso('diferença: quem entrou e quem saiu', JSON.stringify(diferencaDeIds(['a', 'b', 'c'], ['b', 'c', 'd'])) === JSON.stringify({ novos: ['d'], foram: ['a'] }));
caso('sem lista anterior: nada', diferencaDeIds(null, ['a']).novos.length === 0);
caso('janela: 20 min no dia, desde a última leitura depois da madrugada, no máximo 10 h',
  janelaDaOrigem(5) === 20 && janelaDaOrigem(0) === 20 && janelaDaOrigem(480) === 500 && janelaDaOrigem(2000) === 600);
const rec = [
  { quando: SP('13:50').toISOString(), de: 'home' },
  { quando: SP('13:58').toISOString(), de: 'anuncio:v2' },
  { quando: SP('13:59:30').toISOString(), de: 'links' }, { quando: SP('13:59:30').toISOString(), de: 'links' }, { quando: SP('13:59:30').toISOString(), de: 'links' },
];
const os = origensProvaveis(rec, SP('14:00'), 20, 2);
caso('duas pessoas: os dois cliques mais novos de gente (robô fora)', os.length === 2 && os[0].de === 'anuncio:v2' && os[1].de === 'home', os);
caso('n = 0: nada', origensProvaveis(rec, SP('14:00'), 20, 0).length === 0);

// Robô que abre todos os links do site (17/11): em 14 dias, 38 dos 49 cliques de posts eram varredura.
{
  const seg = (s) => new Date(SP('08:02').getTime() + s * 1000).toISOString();
  const paginas = ['home:topo', 'home:fim', 'home', 'nao-encontrada', 'blog', 'sobre', 'post:a', 'post:b', 'guia:x', 'privacidade', 'anuncio'];
  const varredura = paginas.map((de, i) => ({ quando: seg(i * 40), de }));
  const gente = [{ quando: seg(200), de: 'anuncio:v2' }, { quando: seg(3 * 3600), de: 'home' },
    { quando: seg(5 * 3600), de: 'post:a' }, { quando: seg(5 * 3600 + 30), de: 'post:a' }];
  const r = separarRobos([...varredura, ...gente]);
  caso('varredura (6 páginas ou mais em sequência): fica de fora, até o clique de anúncio sem código', r.robos.length === 11 && r.robos.some(x => x.de === 'anuncio'), r.robos.map(x => x.de));
  caso('clique de anúncio com código no meio da varredura conta; gente fora dela também (até dois toques seguidos no mesmo post)',
    JSON.stringify(r.gente.map(x => x.de)) === JSON.stringify(['anuncio:v2', 'home', 'post:a', 'post:a']), r.gente.map(x => x.de));
  const trio = separarRobos(['home:topo', 'home:fim', 'home'].map((de, i) => ({ quando: seg(9 * 3600 + i), de })));
  caso('rajada: 3 origens diferentes em 5 segundos é robô', trio.gente.length === 0 && trio.robos.length === 3);
  const dia = separarRobos([{ quando: seg(0), de: 'home' }, { quando: seg(300), de: 'post:a' }, { quando: seg(500), de: 'anuncio:v1' }, { quando: seg(900), de: 'links' }, { quando: seg(1200), de: 'guia:x' }]);
  caso('dia movimentado de gente (5 origens, poucas páginas): ninguém é tirado', dia.robos.length === 0 && dia.gente.length === 5, dia.robos);
  caso('lista vazia ou quebrada', separarRobos(null).gente.length === 0 && separarRobos([{ quando: 'x', de: 'home' }]).gente.length === 0);
  caso('origem de quem entrou não cai num clique da varredura', origensProvaveis(varredura, new Date(SP('08:02').getTime() + 8 * 60e3), 20, 1).length === 0);
  const t = relatorioDoDia({}, SP('23:50'), { membros: 40, recentes: [...varredura, ...gente], meta: { conjuntos: [] } });
  caso('relatório: conta só gente e avisa quantos eram de robô',
    /Cliques em "Entrar no grupo": 4 \(site: 3, anúncio v2: 1\)\n   ◦ sem contar 11 de robô que abriu os links do site/.test(t), t);
}

// Marca do toque (26/12). Em 23/12 o relatório contou 10 cliques de gente e eram robôs que a rajada e a varredura
// não pegam: um por vez, de páginas diferentes, com mais de 10 minutos entre eles, ou 2 botões no mesmo segundo.
{
  const h = (hhmm, s = 0) => new Date(SP(hhmm).getTime() + s * 1000).toISOString();
  const dia23 = [['00:26', 'home'], ['00:26', 'home:topo'], ['08:30', 'home:topo'], ['08:48', 'home'], ['08:48', 'home:topo'], ['13:32', 'privacidade'],
    ['14:50', 'post:meli-mais'], ['15:00', 'post:esquenta-black-friday'], ['21:51', 'busca'], ['23:36', 'blog']].map(([q, de]) => ({ quando: h(q), de, toque: false }));
  const semCampo = separarRobos(dia23.map(({ quando, de }) => ({ quando, de })));
  const comCampo = separarRobos(dia23);
  caso('toque: o dia 23/12 sem o campo (encurtador de antes) passava inteiro como gente', semCampo.gente.length === 10 && semCampo.robos.length === 0, semCampo.robos.map(x => x.de));
  caso('toque: botão de página do site aberto sem toque não é gente (os 10 de 23/12)', comCampo.gente.length === 0 && comCampo.robos.length === 10, comCampo.gente.map(x => x.de));
  const enderecoAntigo = separarRobos(dia23.map(x => ({ ...x, toque: null })));
  caso('toque: endereço antigo de botão do site (sem o parâmetro, guardado por robô) também não é gente', enderecoAntigo.gente.length === 0 && enderecoAntigo.robos.length === 10, enderecoAntigo.gente.map(x => x.de));
  const tocados = separarRobos(dia23.map(x => ({ ...x, toque: true })));
  caso('toque: os mesmos cliques com a marca são gente', tocados.gente.length === 10 && tocados.robos.length === 0, tocados.robos.map(x => x.de));
  const fora = ['direto', 'status', 'indicacao', 'facebook', 'insta', 'assistente-ia', 'anuncio', 'anuncio:v2', 'canal-novo'].map((de, i) => ({ quando: h('10:00', i * 1200), de, toque: null }));
  const rFora = separarRobos(fora);
  caso('toque: link de fora do site (sem o parâmetro) continua valendo: status, bio, anúncio direto, canal novo', rFora.gente.length === 9 && rFora.robos.length === 0, rFora.robos.map(x => x.de));
  // A página do anúncio (/entrar) também é do site: o botão dela lido por programa chega com o 0.
  const entrar = separarRobos([{ quando: h('09:00'), de: 'anuncio', toque: false }, { quando: h('09:20'), de: 'anuncio:v2', toque: false },
    { quando: h('09:40'), de: 'anuncio:v2', toque: true }, { quando: h('10:00'), de: 'anuncio', toque: null }, { quando: h('10:20'), de: 'pagina-nova', toque: false }]);
  caso('toque: botão aberto sem toque não conta em origem nenhuma (página do anúncio, página nova); toque de verdade e anúncio direto contam',
    JSON.stringify(entrar.gente.map(x => [x.de, x.toque])) === JSON.stringify([['anuncio:v2', true], ['anuncio', null]]) && entrar.robos.length === 3, entrar);
  // Robô abrindo três botões no mesmo segundo em que uma pessoa toca: o toque dela fica.
  const junto = separarRobos([...['home:topo', 'home:fim', 'home'].map(de => ({ quando: h('12:00'), de, toque: false })), { quando: h('12:00'), de: 'post:a', toque: true }]);
  caso('toque: rajada de robô no mesmo segundo não derruba o toque de uma pessoa', junto.gente.length === 1 && junto.gente[0].de === 'post:a' && junto.robos.length === 3, junto);
  // Varredura de robô lendo os botões (uma página a cada 9 minutos) e, no meio dela, uma pessoa que toca num botão e outra que vem do status.
  const lenta = Array.from({ length: 8 }, (_, i) => ({ quando: h('15:00', i * 540), de: `post:p${i}`, toque: false }));
  const noMeio = separarRobos([...lenta, { quando: h('15:20'), de: 'home', toque: true }, { quando: h('15:31'), de: 'status', toque: null }]);
  caso('toque: quem toca num botão ou vem do status no meio de uma varredura de robô conta', JSON.stringify(noMeio.gente.map(x => x.de)) === JSON.stringify(['home', 'status']) && noMeio.robos.length === 8, noMeio.gente.map(x => x.de));
  const antiga = separarRobos([...lenta.map(x => ({ ...x, toque: null })), { quando: h('15:31'), de: 'status', toque: null }]);
  caso('toque: varredura com endereço antigo de botão também não derruba quem veio do status', JSON.stringify(antiga.gente.map(x => x.de)) === JSON.stringify(['status']) && antiga.robos.length === 8, antiga.gente.map(x => x.de));
  // Entre os links de fora, as regras de sempre: 3 no mesmo segundo e 6 origens em sequência.
  const rajadaFora = separarRobos(['status', 'status', 'status'].map(de => ({ quando: h('16:30'), de, toque: null })));
  const varreFora = separarRobos(['direto', 'status', 'indicacao', 'facebook', 'insta', 'canal-novo'].map((de, i) => ({ quando: h('17:30', i * 540), de, toque: null })));
  caso('toque: link de fora segue na rajada e na varredura de sempre', rajadaFora.gente.length === 0 && rajadaFora.robos.length === 3 && varreFora.gente.length === 0 && varreFora.robos.length === 6, { rajadaFora, varreFora });
  // Toque de verdade: a mesma pessoa tocando várias vezes (o WhatsApp demorou a abrir) e um dia cheio contam.
  const trioTocado = separarRobos(['home:topo', 'balao', 'home', 'home:fim', 'site'].map((de, i) => ({ quando: h('16:00', i), de, toque: true })));
  const mesmoSegundo = separarRobos(['post:a', 'post:a', 'post:a', 'post:a'].map(de => ({ quando: h('16:10'), de, toque: true })));
  caso('toque: a mesma pessoa tocando várias vezes seguidas (botões da mesma página, mesmo segundo) conta', trioTocado.gente.length === 5 && trioTocado.robos.length === 0 && mesmoSegundo.gente.length === 4, { trioTocado, mesmoSegundo });
  const diaCheio = separarRobos(Array.from({ length: 7 }, (_, i) => ({ quando: h('17:00', i * 60), de: `post:q${i}`, toque: true })));
  caso('toque: dia cheio, 7 pessoas de 7 páginas em 7 minutos, todas contam', diaCheio.gente.length === 7 && diaCheio.robos.length === 0, diaCheio.robos.map(x => x.de));
  const tresPaginas = separarRobos(['post:a', 'post:b', 'guia:c', 'site', 'anuncio:v2'].map((de, i) => ({ quando: h('18:30', i), de, toque: true })));
  caso('toque: toques de 3 páginas diferentes em 5 segundos são de programa; o anúncio com código fica',
    JSON.stringify(tresPaginas.robos.map(x => x.de)) === JSON.stringify(['post:a', 'post:b', 'guia:c', 'site']) && JSON.stringify(tresPaginas.gente.map(x => x.de)) === JSON.stringify(['anuncio:v2']), tresPaginas);
  const duasPaginas = separarRobos(['post:a', 'post:b', 'site', 'balao'].map((de, i) => ({ quando: h('18:40', i), de, toque: true })));
  const seisSegundos = separarRobos(['post:a', 'post:b', 'guia:c'].map((de, i) => ({ quando: h('18:50', i * 6), de, toque: true })));
  caso('toque: 2 páginas em 5 segundos, ou 3 com 6 segundos entre elas, contam', duasPaginas.gente.length === 4 && seisSegundos.gente.length === 3, { duasPaginas, seisSegundos });
  const tresAnuncios = separarRobos(['anuncio:v1', 'anuncio:v2', 'anuncio:v3', 'anuncio'].map((de, i) => ({ quando: h('19:30', i), de, toque: true })));
  caso('toque: gente de 3 anúncios diferentes nos mesmos 5 segundos conta', tresAnuncios.gente.length === 4 && tresAnuncios.robos.length === 0, tresAnuncios.robos.map(x => x.de));
  // Dia da virada: cliques de antes da marca (varredura de 8 páginas) junto de um toque e de um botão lido sem toque.
  const virada = separarRobos([...lenta.map(({ quando, de }) => ({ quando, de })), { quando: h('15:20'), de: 'home', toque: true }, { quando: h('15:21'), de: 'home', toque: false }, { quando: h('21:00'), de: 'sobre' }]);
  caso('toque: no dia da virada o clique antigo segue a regra antiga e o novo, a nova',
    JSON.stringify(virada.gente.map(x => [x.de, x.toque])) === JSON.stringify([['home', true], ['sobre', undefined]]) && virada.robos.length === 9, virada);
  // Clique de antes da marca (sem o campo): igual à regra de 17/11, copiada aqui, em 400 listas sorteadas (sempre as mesmas).
  const regraDe1711 = (recentes) => {
    const lista = recentes.map(x => ({ t: Date.parse(x.quando), de: String(x.de || ''), quando: x.quando })).filter(x => Number.isFinite(x.t)).sort((a, b) => a.t - b.t);
    const doAnuncio = (x) => /^anuncio:/.test(x.de);
    const robo = new Set();
    lista.forEach((x, i) => {
      const perto = (ms) => lista.filter(y => Math.abs(y.t - x.t) < ms);
      if (perto(1000).length >= 3 || new Set(perto(5000).map(y => y.de)).size >= 3) robo.add(i);
    });
    for (let i = 0; i < lista.length;) {
      let j = i;
      while (j + 1 < lista.length && lista[j + 1].t - lista[j].t < 10 * 60e3) j++;
      const paginas = new Set(lista.slice(i, j + 1).filter(x => !doAnuncio(x)).map(x => x.de));
      if (paginas.size >= 6) for (let k = i; k <= j; k++) if (!doAnuncio(lista[k])) robo.add(k);
      i = j + 1;
    }
    return { gente: lista.filter((_, i) => !robo.has(i)), robos: lista.filter((_, i) => robo.has(i)) };
  };
  let semente = 20261226;
  const MODULO = 2 ** 31 - 1;
  const sorteio = () => (semente = (semente * 48271) % MODULO) / MODULO;
  const ORIGENS_DO_SORTEIO = ['home', 'home:topo', 'home:fim', 'site', 'balao', 'blog', 'links', 'busca', 'post:a', 'post:b', 'post:c', 'guia:x', 'status', 'direto', 'insta', 'anuncio', 'anuncio:v2', 'anuncio:v3'];
  let diferentes = 0, comRobo = 0, comGente = 0;
  for (let n = 0; n < 400; n++) {
    let t = SP('08:00').getTime();
    const lista = Array.from({ length: 2 + Math.floor(sorteio() * 30) }, () => {
      const r = sorteio();
      t += r < 0.3 ? Math.floor(sorteio() * 900) : r < 0.6 ? Math.floor(sorteio() * 6000) : r < 0.9 ? Math.floor(sorteio() * 9 * 60e3) : Math.floor(sorteio() * 40 * 60e3);
      return { quando: new Date(t).toISOString(), de: ORIGENS_DO_SORTEIO[Math.floor(sorteio() * ORIGENS_DO_SORTEIO.length)] };
    });
    const chave = (r) => JSON.stringify([r.gente.map(x => [x.quando, x.de]), r.robos.map(x => [x.quando, x.de])]);
    const nova = separarRobos(lista);
    if (chave(regraDe1711(lista)) !== chave(nova)) diferentes++;
    if (nova.robos.length) comRobo++;
    if (nova.gente.length) comGente++;
  }
  caso('toque: clique de antes da marca (sem o campo) sai igual à regra antiga em 400 listas sorteadas', diferentes === 0 && comRobo > 50 && comGente > 50, { diferentes, comRobo, comGente });
  const conferencia = separarRobos([{ quando: h('18:00'), de: 'teste-conferencia', toque: true }, { quando: h('18:01'), de: 'teste', toque: false }, { quando: h('18:02'), de: 'home', toque: true }]);
  caso('toque: clique de conferência nosso (origem "teste...") fica fora da conta', conferencia.gente.length === 1 && conferencia.gente[0].de === 'home' && conferencia.robos.length === 0, conferencia);
  // De onde veio quem entrou: o robô que abriu o link 5 minutos antes não leva a entrada.
  const o = origensProvaveis([{ quando: h('13:48'), de: 'post:a', toque: true }, { quando: h('13:55'), de: 'home', toque: false }], SP('14:00'), 20, 1);
  caso('toque: a origem de quem entrou é o clique com a marca, não o do robô mais recente', o.length === 1 && o[0].de === 'post:a', o);
  caso('toque: sem ninguém com a marca nos 20 minutos, a entrada fica sem origem do site',
    origensProvaveis([{ quando: h('13:55'), de: 'home', toque: false }], SP('14:00'), 20, 1).length === 0);
  const misto = [...dia23, { quando: h('09:10'), de: 'home:topo', toque: true }, { quando: h('19:40'), de: 'post:meli-mais', toque: true },
    { quando: h('20:05'), de: 'direto', toque: null }, { quando: h('11:00'), de: 'teste-conferencia', toque: true }];
  const t = relatorioDoDia({}, SP('23:50'), { membros: 27, recentes: misto, meta: { conjuntos: [] } });
  caso('toque: o relatório conta os 2 toques e o link direto, e põe os 10 sem marca na linha do robô',
    /Cliques em "Entrar no grupo": 3 \(site: 2, link direto do convite: 1\)\n   ◦ sem contar 10 de robô que abriu os links do site/.test(t) && !TRAVESSAO.test(t), t);
  const soRobo = relatorioDoDia({}, SP('23:50'), { membros: 27, recentes: dia23, meta: { conjuntos: [] } });
  caso('toque: dia só de robô sai como nenhum clique, com a linha do robô', /Cliques em "Entrar no grupo": nenhum hoje\n   ◦ sem contar 10 de robô/.test(soRobo), soRobo);
  // A lista de origens de página do site bate com o que o site gera (site/src/data/whatsapp.ts).
  const fonte = fs.readFileSync(new URL('../../site/src/data/whatsapp.ts', import.meta.url), 'utf8');
  const doSite = [...new Set([...fonte.matchAll(/(?:"[^"\n]*"|\b[A-Za-z_]\w*)\s*[:=]\s*"([a-z0-9:-]+)"/g)].map(m => m[1]))];
  const semMarca = ['anuncio', 'assistente-ia'];
  caso('toque: achou as origens do site no arquivo de dados (página fixa, guia, post e botão)', doSite.length >= 45 && ['home', 'site', 'home:topo', 'balao', 'busca', 'guia:grupo-seguro', 'post:meli-mais', ...semMarca].every(x => doSite.includes(x)), doSite);
  const errados = doSite.filter(de => origemDePaginaDoSite(de) === semMarca.includes(de));
  caso('toque: toda origem de página do site está na regra da marca; anúncio e assistente de IA ficam de fora', errados.length === 0, errados);
  const conta = marcasDoDia([{ quando: h('09:00'), de: 'home', toque: true }, { quando: h('09:01'), de: 'home', toque: false }, { quando: h('09:02'), de: 'post:a', toque: false },
    { quando: h('09:03'), de: 'status', toque: null }, { quando: h('09:04'), de: 'home' }, { quando: h('09:05'), de: 'teste-conferencia', toque: true }, { quando: h('09:06'), de: 'teste', toque: null },
    { quando: SP('09:00', '15').toISOString(), de: 'home', toque: true }, { quando: SP('23:59').toISOString(), de: 'home', toque: true }, { quando: 'torto', de: 'home', toque: true }, null], SP('23:50'));
  caso('conferência: conta como chegaram os cliques das últimas 24 horas (o de dois dias atrás e o do futuro ficam de fora)',
    JSON.stringify(conta) === JSON.stringify({ tocados: 1, semToque: 2, deFora: 1, antigos: 1, testeTocados: 1, testeOutros: 1 }) && marcasDoDia(null, SP('23:50')).tocados === 0, conta);
  caso('toque: link de fora e anúncio com código não entram na regra', !['direto', 'status', 'indicacao', 'facebook', 'insta', 'migracao', 'anuncio:v2', 'teste', '', null, undefined].some(origemDePaginaDoSite));
}

// Colado em rajada (28/12). Em 27/12, às 17h53, um programa abriu 34 botões do site em 2 segundos e, no meio deles,
// o link do /llms.txt (origem "assistente-ia": de fora, chega sem o parâmetro). Medido só entre os links de fora ele
// estava sozinho e contou como gente: o relatório disse 2 cliques e o único de pessoa era um toque de conferência.
{
  const ms = (hhmm, m) => new Date(SP(hhmm).getTime() + m).toISOString();
  // A rajada como chegou: milésimos depois das 17h53:04, origem e marca (F = botão aberto sem toque, N = sem o parâmetro).
  const rajada27 = ('1 home:topo F|167 home:fim F|257 nao-encontrada F|680 sobre F|685 home F|721 assistente-ia N|975 cupons:mercado-livre F|977 guia:promocao-verdadeira F|'
    + '1051 autor F|1332 guia:cupom-amazon F|1333 guia:grupo-seguro F|1337 post:black-friday-2026 F|1391 post:taxa-importacao F|1393 post:produto-com-defeito F|'
    + '1556 post:arrependimento-7-dias F|1697 post:garantia-a-a-z F|1699 post:compra-garantida-ml F|1700 post:loja-shopee-confiavel F|1701 post:cupom-shopee-ml F|'
    + '1701 post:historico-de-preco F|1702 post:link-de-afiliado F|1703 post:pix-ou-cartao F|1870 post:esquenta-black-friday F|1871 post:cashback F|1943 post:site-confiavel F|'
    + '1943 post:cyber-monday-2026 F|1944 post:preco-errado F|1944 post:frete-gratis F|1945 post:calendario-promocoes F|2034 post:compra-nao-chegou F|2082 site F|'
    + '2084 post:tv-box-anatel F|2196 privacidade F|2197 busca F|2227 post:garantia-estendida F').split('|').map(x => x.split(' '))
    .map(([m, de, marca]) => ({ quando: ms('17:53:04', Number(m)), de, toque: marca === 'N' ? null : false }));
  const toqueDeVerdade = { quando: ms('00:28:55', 565), de: 'home:topo', toque: true };
  const dia27 = separarRobos([toqueDeVerdade, ...rajada27]);
  caso('rajada: o link de fora aberto no meio da rajada de 27/12 (34 botões em 2 segundos) não é gente; o toque do dia fica',
    rajada27.length === 35 && dia27.robos.length === 35 && JSON.stringify(dia27.gente.map(x => [x.de, x.toque])) === JSON.stringify([['home:topo', true]]), dia27.gente);
  const t = relatorioDoDia({}, SP('23:50'), { membros: 27, recentes: [toqueDeVerdade, ...rajada27], meta: { conjuntos: [] } });
  caso('rajada: o relatório de 27/12 sai com 1 clique e 35 na linha do robô',
    /Cliques em "Entrar no grupo": 1 \(site: 1\)\n   ◦ sem contar 35 de robô que abriu os links do site/.test(t) && !TRAVESSAO.test(t), t);
  caso('rajada: quem entra 5 minutos depois não ganha a origem do link aberto na rajada', origensProvaveis(rajada27, SP('17:58'), 20, 1).length === 0);
  // O mesmo link 10 minutos depois da rajada, ou 6 segundos depois do último botão, é clique de alguém.
  const semF = rajada27.filter(x => x.toque === false);
  const longe = separarRobos([...semF, { quando: ms('18:03:04', 0), de: 'assistente-ia', toque: null }]);
  const seisSeg = separarRobos([...semF, { quando: ms('17:53:04', 2227 + 6000), de: 'status', toque: null }]);
  caso('rajada: o link de fora longe da rajada (10 minutos, ou 6 segundos depois do fim) conta',
    JSON.stringify(longe.gente.map(x => x.de)) === JSON.stringify(['assistente-ia']) && JSON.stringify(seisSeg.gente.map(x => x.de)) === JSON.stringify(['status']) && longe.robos.length === 34, { longe: longe.gente, seisSeg: seisSeg.gente });
  // Os números são os da rajada de sempre, contando o link de fora: 3 no mesmo segundo, ou 3 origens diferentes em 5 segundos.
  const fora = (m, de = 'status') => ({ quando: ms('12:00:00', m), de, toque: null });
  const botao = (m, de) => ({ quando: ms('12:00:00', m), de, toque: false });
  const doisBotoes = separarRobos([botao(0, 'home'), botao(300, 'home:topo'), fora(4000)]);
  const mesmoSegundo = separarRobos([botao(0, 'post:a'), botao(200, 'post:a'), fora(700)]);
  caso('rajada: link de fora a menos de 5 segundos de 2 botões de páginas diferentes, ou no mesmo segundo de 2 aberturas, é do programa',
    doisBotoes.gente.length === 0 && doisBotoes.robos.length === 3 && mesmoSegundo.gente.length === 0 && mesmoSegundo.robos.length === 3, { doisBotoes, mesmoSegundo });
  const umBotao = separarRobos([botao(0, 'home'), fora(100)]);
  const mesmaPagina = separarRobos([botao(0, 'home'), botao(2000, 'home'), fora(4000)]);
  const enderecoAntigo = separarRobos([{ ...botao(0, 'home'), toque: null }, { ...botao(300, 'blog'), toque: null }, fora(900, 'direto')]);
  caso('rajada: com 1 botão só por perto, ou 2 aberturas da mesma página espaçadas, o link de fora conta; com 2 endereços antigos de botão, não',
    JSON.stringify(umBotao.gente.map(x => x.de)) === JSON.stringify(['status']) && JSON.stringify(mesmaPagina.gente.map(x => x.de)) === JSON.stringify(['status']) && enderecoAntigo.gente.length === 0, { umBotao, mesmaPagina, enderecoAntigo });
  // O que não muda: toque de verdade no meio da rajada (inclusive o da página do anúncio) e clique de antes da marca.
  const comToques = separarRobos([...rajada27, { quando: ms('17:53:04', 1000), de: 'post:meli-mais', toque: true }, { quando: ms('17:53:04', 1500), de: 'anuncio:v2', toque: true }]);
  caso('rajada: toque de verdade no meio da rajada conta, o do botão do site e o da página do anúncio',
    JSON.stringify(comToques.gente.map(x => x.de).sort()) === JSON.stringify(['anuncio:v2', 'post:meli-mais']) && comToques.robos.length === 35, comToques.gente);
  const antigo = separarRobos([...semF, { quando: ms('17:53:04', 1000), de: 'status' }]);
  caso('rajada: clique de antes da marca (sem o campo) segue a regra antiga, só entre os dele', JSON.stringify(antigo.gente.map(x => x.de)) === JSON.stringify(['status']) && antigo.robos.length === 34, antigo.gente);
}

{
  const ids = (n) => Array.from({ length: n }, (_, i) => idDoMembro('55119000000' + String(i).padStart(2, '0')));
  const mem = { entradaIds: ids(10) };
  const dif = diferencaDeIds(ids(10), [...ids(10).slice(1), idDoMembro('5511988887777')]);
  const r = registrarMovimento(mem, dif, SP('14:00'), [{ de: 'anuncio:v2' }]);
  const novo = mem.fichas[idDoMembro('5511988887777')], velho = mem.fichas[ids(10)[0]];
  caso('quem entrou ganha ficha com a origem; quem era de antes e saiu fica marcado como antigo',
    r.entraram === 1 && r.sairam === 1 && novo.de === 'anuncio:v2' && !novo.s && velho.de === 'antigo' && velho.e === null && !!velho.s && mem.fichasDesde === '2026-11-17' && mem.fichasInicio === SP('14:00').toISOString(), mem.fichas);
  registrarMovimento(mem, { novos: [], foram: [idDoMembro('5511988887777')] }, SP('17:00'), []);
  caso('quem veio de fora e saiu: a ficha guarda a saída', !!mem.fichas[idDoMembro('5511988887777')].s && mem.fichas[idDoMembro('5511988887777')].de === 'anuncio:v2');
  const antes = JSON.stringify(mem.fichas);
  const troca = registrarMovimento(mem, { novos: ids(8).map(x => x + 'x'), foram: ids(8) }, SP('18:00'), []);
  caso('Z-API trocou o identificador de todo mundo: não vira entrada nem saída', troca.ignorado === true && JSON.stringify(mem.fichas) === antes);
  caso('memória sem telefone', !/5511/.test(JSON.stringify(mem)));
}
caso('grupos das ofertas: lista sem repetir', JSON.stringify(gruposDasOfertas({ GRUPO_OFERTAS: 'a-group, b-group,a-group' })) === JSON.stringify(['a-group', 'b-group']) && gruposDasOfertas({}).length === 0);
caso('pessoas nos grupos: quem está nos dois conta uma vez; grupo sem resposta, null',
  pessoasNosGrupos([['5511900000001', '5511900000002'], ['5511900000002', '5511900000003']]) === 3 && pessoasNosGrupos([['5511900000001'], null]) === null && pessoasNosGrupos([]) === null);
caso('categorias', categoriaDaOrigem('anuncio:v1') === 'Anúncio' && categoriaDaOrigem('home:topo') === 'Site' && categoriaDaOrigem('post:x') === 'Site'
  && categoriaDaOrigem('links') === 'Instagram' && categoriaDaOrigem(null) === 'Sem origem' && categoriaDaOrigem('indicacao') === 'Indicação');

// Formato real da Meta (insights level=adset), números inventados.
const INSIGHTS = { data: [
  { adset_name: 'Brasil 18-55 | amplo', spend: '3.82', impressions: '903', inline_link_clicks: '28' },
  { adset_name: 'TD | LEAD | car1 | BR 25-54', spend: '6.01', impressions: '300', inline_link_clicks: '0' },
  { adset_name: 'TD | LEAD | v1 | BR 25-54', spend: '5.98', impressions: '200', inline_link_clicks: '6' },
  { adset_name: 'TD | LEAD | v2 | BR 25-54', spend: '6', impressions: '250', inline_link_clicks: '14' },
  { adset_name: 'TD | LEAD | v3 | BR 25-54', spend: '0', impressions: '0', inline_link_clicks: '0' },
] };
const conj = conjuntosDoDia(INSIGHTS);
caso('conjuntos: código do anúncio pelo nome, sem gasto fica de fora, maior gasto primeiro',
  conj.length === 4 && conj[0].codigo === 'car1' && conj.find(c => c.codigo === 'v2').cliques === 14 && conj.find(c => c.codigo === '').nome === 'Brasil 18-55 | amplo', conj);
caso('conjuntos: resposta vazia ou quebrada', conjuntosDoDia(null).length === 0 && conjuntosDoDia({ error: { message: 'x' } }).length === 0);
caso('saldo pré-pago pelo texto da Meta', saldoDaConta({ is_prepay_account: true, funding_source_details: { display_string: 'Saldo disponível (R$172,24 BRL)' } }) === 172.24
  && saldoDaConta({ is_prepay_account: true, funding_source_details: { display_string: 'Saldo disponível (R$1.234,56 BRL)' } }) === 1234.56
  && saldoDaConta({ is_prepay_account: false }) === null && saldoDaConta(null) === null);
caso('orçamento por dia: só os conjuntos rodando', orcamentoDiario({ data: [
  { effective_status: 'ACTIVE', daily_budget: '600' }, { effective_status: 'ACTIVE', daily_budget: '600' }, { effective_status: 'ACTIVE', daily_budget: '600' },
  { effective_status: 'CAMPAIGN_PAUSED', daily_budget: '1000' }] }) === 18);
caso('faixas combinadas', /ótimo/.test(faixaDoCusto(1)) && /bom/.test(faixaDoCusto(1.8)) && /segure/.test(faixaDoCusto(2.55)) && /caro/.test(faixaDoCusto(5.78)) && faixaDoCusto(null) === null);
caso('hora do relatório: 23h50 em SP, uma vez por dia', (() => {
  const m = {};
  const antes = horaDoRelatorio(m, SP('23:45')), na = horaDoRelatorio(m, SP('23:50'));
  marcarRelatorio(m, SP('23:50'));
  return !antes && na && !horaDoRelatorio(m, SP('23:55')) && horaDoRelatorio(m, SP('23:50', '18'));
})());

console.log('\n# Texto do relatório');
{
  const f = (de, e, s) => ({ e: e && e.toISOString(), de, ...(s ? { s: s.toISOString() } : {}) });
  const mem = {
    fichasDesde: '2026-11-16',
    fichas: {
      a: f('anuncio:v2', SP('20:05')),
      b: f('home', SP('10:00'), SP('13:10')),
      c: f(null, SP('15:00', '16')),
      d: { e: null, de: 'antigo', s: SP('09:00').toISOString() },
      e: f('anuncio:v1', SP('19:00', '16'), SP('08:00')),
    },
    relatorios: [{ dia: '2026-11-16', membros: 45, gasto: 17.5, anuncio: 1 }],
  };
  const recentes = [
    ...['10:20', '19:58', '20:03'].map(h => ({ quando: SP(h).toISOString(), de: 'anuncio:v2' })),
    { quando: SP('11:00').toISOString(), de: 'anuncio:v1' },
    { quando: SP('09:59').toISOString(), de: 'home' }, { quando: SP('12:00').toISOString(), de: 'home:fim' },
    { quando: SP('22:00', '16').toISOString(), de: 'home' },
  ];
  const meta = { conjuntos: conj, saldo: 154.25, orcamento: 18 };
  const t = relatorioDoDia(mem, SP('23:50'), { membros: 47, recentes, meta });
  const tem = (re) => re.test(t);
  caso('título com o dia', tem(/^\u{1F4CB} \*Relatório do dia \(17\/11\)\*/u), t);
  caso('membros e diferença desde ontem', tem(/• Membros agora: 47 \(\+2 desde ontem\)/), t);
  caso('quem entrou hoje e de onde', tem(/• Entraram hoje: 2\n/) && tem(/◦ anúncio v2 \(Meta\): 1/) && tem(/◦ site, página inicial: 1/), t);
  caso('quem saiu: de onde tinha vindo e quanto tempo ficou; de antes, só a conta',
    tem(/• Saíram hoje: 3\n/) && tem(/◦ site, página inicial: ficou 3 horas/) && tem(/◦ anúncio v1 \(Meta\): ficou 13 horas/) && tem(/◦ 1 de antes de 16\/11/), t);
  caso('cliques em Entrar hoje (o de ontem não conta)', tem(/Cliques em "Entrar no grupo": 6 \(anúncio v2: 3, site: 2, anúncio v1: 1\)/), t);
  caso('cada anúncio: gasto, cliques, quem clicou em Entrar e quem entrou',
    tem(/• v2: R\$ 6,00, 14 cliques no anúncio, 3 em Entrar, 1 entrou/) && tem(/• v1: R\$ 5,98, 6 cliques no anúncio, 1 em Entrar, ninguém entrou/)
    && tem(/• car1: R\$ 6,01, nenhum clique no anúncio\n/) && tem(/• Brasil 18-55 \| amplo: R\$ 3,82, 28 cliques no anúncio\n/), t);
  caso('total do dia e custo por membro do anúncio', tem(/• Total: R\$ 21,81, 1 entrou pelo anúncio: R\$ 21,81 por membro/), t);
  caso('últimos dias com a faixa combinada', tem(/• Últimos 2 dias: R\$ 19,66 por membro do anúncio \(R\$ 39,31 ÷ 2\): caro, corte ou mude o anúncio/), t);
  caso('saldo e quantos dias dá', tem(/• Saldo: R\$ 154,25, dá uns 8 dias com R\$ 18,00 por dia/), t);
  caso('quem veio de fora desde o começo: entraram e continuam por origem',
    tem(/\*Quem veio de fora desde 16\/11\*/) && tem(/• Anúncio: 2 entraram, 1 continua/) && tem(/• Site: 1 entrou, 0 continuam/) && tem(/• Sem origem: 1 entrou, 1 continua/)
    && tem(/• No grupo agora: 2 de fora e 45 de antes/), t);
  caso('sem travessão', !TRAVESSAO.test(t));
  caso('guarda a foto do dia para amanhã', mem.relatorios.length === 2 && mem.relatorios[1].dia === '2026-11-17' && mem.relatorios[1].membros === 47 && mem.relatorios[1].anuncio === 1 && mem.relatorios[1].gasto === 21.81, mem.relatorios);
  const t2 = relatorioDoDia(mem, SP('23:55'), { membros: 47, recentes, meta });
  caso('rodar de novo no mesmo dia não duplica a foto', mem.relatorios.length === 2 && t2 === t);

  const mt = { relatorios: [{ dia: '2026-11-16', membros: 15, total: 43 }] };
  const tt = relatorioDoDia(mt, SP('23:50'), { membros: 16, total: 45, recentes: [{ quando: SP('10:00').toISOString(), de: 'anuncio' }], meta: { conjuntos: [] } });
  caso('dois grupos: total de pessoas e a comunidade separada, diferença pelo total',
    /• Membros agora: 45 pessoas \(\+2 desde ontem\)\n   ◦ 16 na comunidade, onde entra quem vem do site e do anúncio/.test(tt) && /No grupo agora: 0 de fora/.test(tt) === false && mt.relatorios[1].total === 45, tt);
  caso('clique de anúncio sem código', /\(anúncio sem código: 1\)/.test(tt), tt);
  // 16/11 foi parcial (fichas ligadas às 21h55): o gasto daquele dia não entra na conta da semana.
  const mp = { fichasDesde: '2026-11-16', fichasInicio: SP('21:55', '16').toISOString(), fichas: { a: f('anuncio:v1', SP('09:57')) },
    relatorios: [{ dia: '2026-11-16', membros: 40, gasto: 16.22, anuncio: 0 }] };
  const tp1 = relatorioDoDia(mp, SP('23:50'), { membros: 41, meta: { conjuntos: [{ codigo: 'v1', nome: 'v1', gasto: 18, cliques: 9 }] } });
  caso('dia em que a medição começou não entra na conta da semana', !/Últimos/.test(tp1) && /1 entrou pelo anúncio: R\$ 18,00 por membro/.test(tp1), tp1);
  mp.fichas.b = f('anuncio:v2', SP('10:00', '18'));
  const tp2 = relatorioDoDia(mp, SP('23:50', '18'), { membros: 42, meta: { conjuntos: [{ codigo: 'v2', nome: 'v2', gasto: 18, cliques: 9 }] } });
  caso('no dia seguinte a semana aparece só com os dias inteiros', /Últimos 2 dias: R\$ 18,00 por membro do anúncio \(R\$ 36,00 ÷ 2\)/.test(tp2), tp2);
  // Dia fechado (17/11): a conta de anúncio fecha o dia às 5h de Brasília; o gasto das 23h50 é corrigido na noite seguinte.
  caso('dia fechado: lê a data e o gasto; resposta vazia ou quebrada, null', JSON.stringify(diaFechado({ data: [{ spend: '18.16', date_start: '2026-11-16' }] })) === JSON.stringify({ dia: '2026-11-16', gasto: 18.16 })
    && diaFechado({ data: [] }) === null && diaFechado(null) === null && diaFechado({ data: [{ spend: 'x', date_start: '2026-11-16' }] }) === null);
  const mf = { fichas: { a: f('anuncio:v1', SP('09:57')), b: f('anuncio:v2', SP('20:00', '16')) },
    relatorios: [{ dia: '2026-11-15', membros: 39, gasto: 10, anuncio: 1 }, { dia: '2026-11-16', membros: 40, gasto: 16.22, anuncio: 1 }] };
  const metaF = { conjuntos: [{ codigo: 'v1', nome: 'v1', gasto: 18, cliques: 9 }], ontem: { dia: '2026-11-16', gasto: 18.16 } };
  const tf = relatorioDoDia(mf, SP('23:50'), { membros: 41, meta: metaF });
  caso('ontem fechado: troca o gasto guardado e avisa a diferença', mf.relatorios[1].gasto === 18.16 && mf.relatorios[1].fechado === true
    && /• Ontem fechou em R\$ 18,16 \(às 23h50 eram R\$ 16,22; a Meta fecha o dia às 5h\)/.test(tf), tf);
  caso('a conta da semana usa o gasto fechado', /Últimos 3 dias: R\$ 15,39 por membro do anúncio \(R\$ 46,16 ÷ 3\)/.test(tf), tf);
  const tf2 = relatorioDoDia(mf, SP('23:55'), { membros: 41, meta: metaF });
  caso('rodar de novo não troca nem avisa duas vezes', !/Ontem fechou/.test(tf2) && mf.relatorios[1].gasto === 18.16);
  const mg = { relatorios: [{ dia: '2026-11-16', membros: 40, gasto: 16.22, anuncio: 1 }] };
  relatorioDoDia(mg, SP('23:50'), { membros: 41, meta: { conjuntos: [], ontem: { dia: '2026-11-17', gasto: 99 } } });
  caso('data que não é de um dia anterior guardado: não mexe', mg.relatorios[0].gasto === 16.22 && !mg.relatorios[0].fechado);
  const vazio = relatorioDoDia({}, SP('23:50'), { membros: null, recentes: null, meta: null });
  caso('sem Z-API, sem encurtador e sem Meta: sai do mesmo jeito, avisando',
    /Membros: a Z-API não respondeu agora/.test(vazio) && /Entraram hoje: 0/.test(vazio) && /nenhum hoje/.test(vazio) && /Não consegui ler a Meta agora/.test(vazio) && /Ninguém ainda/.test(vazio), vazio);
  const semGasto = relatorioDoDia({}, SP('23:50'), { membros: 40, meta: { conjuntos: [], saldo: null, orcamento: 0 } });
  caso('dia sem gasto', /Nenhum gasto hoje/.test(semGasto) && !/Saldo/.test(semGasto), semGasto);
  const domingo = { relatorios: ['16', '17', '18', '19', '20', '21'].map((d, i) => ({ dia: `2026-11-${d}`, membros: 40 + i, gasto: 18, anuncio: 1 })) };
  const td = relatorioDoDia(domingo, SP('23:50', '22'), { membros: 47, meta: { conjuntos: [], saldo: null, orcamento: 0 } });
  caso('domingo: membros dia a dia', /\u{1F4C6} Semana: 16\/11 40 · 17\/11 41 .* 22\/11 47/u.test(td), td);
}

console.log('\n# No "Confere quem entrou" (como vai para o n8n)');
{
  const codigo = pegarCodigo('05-aviso-entrada.json', 'Confere quem entrou');
  const env = { GRUPO_RASCUNHO: 'r-group', GRUPO_OFERTAS: 'a-group,b-group', ZAPI_BASE_URL: 'https://zapi.test', ZAPI_INSTANCE_ID: 'I', ZAPI_INSTANCE_TOKEN: 'T',
    ENCURTADOR_URL: 'https://enc.test/', ENCURTADOR_SEGREDO: 'S', META_ACCESS_TOKEN: 'TOKEN-SECRETO', META_AD_ACCOUNT_ID: 'act_123' };
  const fones = (lista) => ({ quando: /light-group-metadata\/b-group$/, metodo: 'GET', responde: { participants: lista.map(phone => ({ phone })) } });
  const base = Array.from({ length: 4 }, (_, i) => '55119000000' + i);
  let recentes = [];
  const enc = { quando: /^https:\/\/enc\.test\/api\/cliques$/, metodo: 'GET', responde: () => ({ grupo: {}, grupoRecentes: recentes }) };
  const META = [
    { quando: /graph\.facebook\.com\/v21\.0\/act_123\/insights\?level=adset&date_preset=today/, metodo: 'GET', responde: INSIGHTS },
    { quando: /graph\.facebook\.com\/v21\.0\/act_123\?fields=is_prepay_account/, metodo: 'GET', responde: { is_prepay_account: true, funding_source_details: { display_string: 'Saldo disponível (R$154,25 BRL)' } } },
    { quando: /graph\.facebook\.com\/v21\.0\/act_123\/insights\?date_preset=yesterday/, metodo: 'GET', responde: { data: [{ spend: '18.16', date_start: '2026-11-16' }] } },
    { quando: /graph\.facebook\.com\/v21\.0\/act_123\/adsets\?/, metodo: 'GET', responde: { data: [{ effective_status: 'ACTIVE', daily_budget: '600' }, { effective_status: 'ACTIVE', daily_budget: '600' }, { effective_status: 'ACTIVE', daily_budget: '600' }] } },
  ];
  const memoria = {};
  let r = await rodar(codigo, { env, http: [fones(base), enc, ...META], memoria, agora: SP('14:00') });
  caso('1ª leitura: só guarda, sem ficha (lê a lista e os avisos)', r.saida[0].json.motivo === 'ninguem_novo' && !memoria.fichas && r.chamadas.length === 2, r.saida);
  recentes = [{ quando: SP('14:03').toISOString(), de: 'anuncio:v2' }];
  r = await rodar(codigo, { env, http: [fones([...base, '5511977776666']), enc, ...META], memoria, agora: SP('14:05') });
  const ficha = memoria.fichas && memoria.fichas[idDoMembro('5511977776666')];
  caso('entrou pelo anúncio: avisa com a origem e abre a ficha', r.saida[0].json.avisar === true && r.saida[0].json.origem === 'anuncio:v2' && ficha && ficha.de === 'anuncio:v2', { saida: r.saida, fichas: memoria.fichas });
  r = await rodar(codigo, { env, http: [fones(['5511977776666', ...base.slice(1)]), enc, ...META], memoria, agora: SP('16:00') });
  caso('saiu um de antes: sem aviso, ficha de antigo', r.saida[0].json.avisar === false && memoria.fichas[idDoMembro(base[0])].de === 'antigo', memoria.fichas);
  recentes.push({ quando: SP('18:00').toISOString(), de: 'home' });
  r = await rodar(codigo, { env, http: [fones(['5511977776666', ...base.slice(1), '5511955554444']), enc, ...META], memoria, agora: SP('18:05') });
  r = await rodar(codigo, { env, http: [fones(['5511977776666', ...base.slice(1)]), enc, ...META], memoria, agora: SP('21:00') });
  caso('entrou pelo site e saiu 3 h depois: a ficha guarda as duas coisas', memoria.fichas[idDoMembro('5511955554444')].de === 'home' && !!memoria.fichas[idDoMembro('5511955554444')].s);
  r = await rodar(codigo, { env, http: [fones(['5511977776666', ...base.slice(1)])], memoria, agora: SP('23:30') });
  caso('entre 23h e 23h50 não lê nada', r.saida[0].json.motivo === 'fora_do_horario' && r.chamadas.length === 0);
  recentes.push({ quando: SP('20:00').toISOString(), de: 'anuncio:v1' });
  const outro = { quando: /light-group-metadata\/a-group$/, metodo: 'GET', responde: { participants: ['5511977776666', '5511911110000', '5511911110001'].map(phone => ({ phone })) } };
  r = await rodar(codigo, { env, http: [fones(['5511977776666', ...base.slice(1)]), outro, enc, ...META], memoria, agora: SP('23:50') });
  const j = r.saida[0].json;
  caso('primeiro dia: avisa a partir de que hora contou', /_Primeiro dia: entradas e saídas contadas a partir das 14h05\. Os cliques e os anúncios são do dia inteiro\._/.test(r.saida[0].json.texto), r.saida[0].json.texto);
  caso('23h50: manda o relatório no rascunho', j.avisar === true && j.tipo === 'relatorio' && j.grupo === 'r-group' && /Relatório do dia \(17\/11\)/.test(j.texto), j);
  caso('relatório com quem entrou, saiu e de onde', /Entraram hoje: 2/.test(j.texto) && /anúncio v2 \(Meta\): 1/.test(j.texto) && /Saíram hoje: 2/.test(j.texto)
    && /site, página inicial: ficou 3 horas/.test(j.texto) && /1 de antes de 17\/11/.test(j.texto), j.texto);
  caso('relatório com os anúncios e o saldo', /• v2: R\$ 6,00, 14 cliques no anúncio, 1 em Entrar, 1 entrou/.test(j.texto) && /• v1: R\$ 5,98, 6 cliques no anúncio, 1 em Entrar, ninguém entrou/.test(j.texto)
    && /Saldo: R\$ 154,25, dá uns 8 dias/.test(j.texto), j.texto);
  caso('membros somando os dois grupos (quem está nos dois conta uma vez)', /• Membros agora: 6 pessoas\n   ◦ 4 na comunidade/.test(j.texto), j.texto);
  caso('relatório com quem veio de fora e continua', /• Anúncio: 1 entrou, 1 continua/.test(j.texto) && /• Site: 1 entrou, 0 continuam/.test(j.texto) && /No grupo agora: 1 de fora e 5 de antes/.test(j.texto), j.texto);
  caso('o token da Meta não aparece na saída nem na memória', !JSON.stringify(r.saida).includes('TOKEN-SECRETO') && !JSON.stringify(memoria).includes('TOKEN-SECRETO'));
  caso('nem telefone', !/5511/.test(JSON.stringify(r.saida)) && !/5511/.test(JSON.stringify(memoria)));
  caso('Meta lida só com GET', r.chamadas.filter(c => /graph\.facebook/.test(c.url)).every(c => c.metodo === 'GET') && r.chamadas.filter(c => /graph\.facebook/.test(c.url)).length === 4);
  r = await rodar(codigo, { env, http: [fones(['5511977776666', ...base.slice(1)]), enc, ...META], memoria, agora: SP('23:55') });
  caso('23h55: não manda de novo', r.saida[0].json.avisar === false && r.saida[0].json.motivo === 'fora_do_horario', r.saida);
  // Entrou de madrugada (2h), clicou no convite à 1h58; o fluxo só lê às 7h.
  recentes.push({ quando: SP('01:58', '18').toISOString(), de: 'links' });
  r = await rodar(codigo, { env, http: [fones(['5511977776666', ...base.slice(1), '5511933332222']), enc, ...META], memoria, agora: SP('07:00', '18') });
  caso('às 7h: quem entrou de madrugada fica com o clique da madrugada', r.saida[0].json.avisar === true && memoria.fichas[idDoMembro('5511933332222')].de === 'links', memoria.fichas[idDoMembro('5511933332222')]);

  const m2 = JSON.parse(JSON.stringify(memoria));
  r = await rodar(codigo, { env, http: [{ quando: /light-group-metadata/, responde: () => { throw new Error('fora do ar'); } }, enc, ...META], memoria: m2, agora: SP('23:50', '18') });
  caso('Z-API fora do ar às 23h50: o relatório sai assim mesmo', r.saida[0].json.avisar === true && /a Z-API não respondeu/.test(r.saida[0].json.texto) && /• v2: R\$ 6,00/.test(r.saida[0].json.texto), r.saida[0].json.texto);
  const m3 = JSON.parse(JSON.stringify(memoria));
  r = await rodar(codigo, { env, http: [fones(['5511977776666', ...base.slice(1)]), enc, ...META.map(x => ({ ...x, responde: () => { throw new Error('400 token'); } }))], memoria: m3, agora: SP('23:50', '18') });
  caso('Meta fora do ar: o relatório sai sem os anúncios', r.saida[0].json.avisar === true && /Não consegui ler a Meta agora/.test(r.saida[0].json.texto), r.saida[0].json.texto);
  r = await rodar(codigo, { env, http: [fones(['5511977776666', ...base.slice(1)]), enc, ...META], memoria: JSON.parse(JSON.stringify(memoria)), agora: SP('15:00', '18'), modo: 'manual' });
  caso('rodado na mão: devolve a prévia e não manda', r.saida[0].json.avisar === false && r.saida[0].json.motivo === 'teste' && /Relatório do dia \(18\/11\)/.test(r.saida[0].json.previa), r.saida);
  caso('rodado na mão: mostra como chegaram os cliques das últimas 24 horas (a versão do encurtador vem quando ele manda)', r.saida[0].json.encurtador === null
    && JSON.stringify(Object.keys(r.saida[0].json.marcas)) === JSON.stringify(['tocados', 'semToque', 'deFora', 'antigos', 'testeTocados', 'testeOutros']) && r.saida[0].json.marcas.antigos > 0, r.saida[0].json);
}

console.log('\n# Entradas e saídas pelos avisos do WhatsApp (18/11)');
{
  // 17/11: clicou no anúncio v3 às 22h07, entrou às 22h15, saiu às 22h17. A lista da Z-API continuou
  // mostrando a pessoa mais de uma hora depois, e o relatório disse "4 entraram, 4 continuam".
  const X = idDoMembro('5511977776666'), Y = idDoMembro('5511955554444');
  const E = SP('22:15:32').toISOString(), S = SP('22:17:36').toISOString();
  const mov = [{ quando: E, tipo: 'entrou', id: X }, { quando: S, tipo: 'saiu', id: X }];
  const cliques = [{ quando: SP('22:07:07').toISOString(), de: 'anuncio:v3' }];
  caso('quem saiu: o último aviso é de saída', [...idsQueSairam(mov)].join() === X);
  caso('quem voltou depois de sair não está fora', idsQueSairam([...mov, { quando: SP('22:40').toISOString(), tipo: 'entrou', id: X }]).size === 0);
  caso('ordem em que os avisos chegam não importa', [...idsQueSairam([mov[1], mov[0]])].join() === X);
  caso('aviso torto não conta', idsQueSairam([null, {}, { quando: 'x', tipo: 'saiu', id: X }, { quando: S, tipo: 'sumiu', id: X }, { quando: S, tipo: 'saiu', id: '5511977776666' }]).size === 0
    && idsQueSairam(null).size === 0 && idsQueSairam(undefined).size === 0 && idsQueSairam('x').size === 0);

  let mem = { fichas: { [X]: { e: SP('22:16').toISOString(), de: 'anuncio:v3' } } };
  caso('ficha que a leitura abriu antes de sair: ganha a hora certa de entrar e de sair', aplicarAvisos(mem, mov, cliques) === 1
    && mem.fichas[X].e === E && mem.fichas[X].s === S && mem.fichas[X].de === 'anuncio:v3', mem.fichas);
  mem = { fichas: { [X]: { e: SP('22:20:14').toISOString(), de: 'anuncio:v3' } } };
  caso('lista atrasada: a leitura só viu a pessoa depois de ela sair (caso de 17/11)', aplicarAvisos(mem, mov, cliques) === 1
    && mem.fichas[X].e === E && mem.fichas[X].s === S && mem.fichas[X].de === 'anuncio:v3', mem.fichas);
  const copia = JSON.stringify(mem);
  caso('rodar de novo não muda nada', aplicarAvisos(mem, mov, cliques) === 0 && JSON.stringify(mem) === copia);
  mem = { fichas: {} };
  caso('entrou e saiu sem a leitura ver: ficha com as duas horas e a origem do clique de antes', aplicarAvisos(mem, mov, cliques) === 1
    && JSON.stringify(mem.fichas[X]) === JSON.stringify({ e: E, de: 'anuncio:v3', s: S }), mem.fichas);
  mem = { fichas: {} };
  aplicarAvisos(mem, mov, [{ quando: SP('21:00').toISOString(), de: 'anuncio:v1' }]);
  caso('sem clique nos 20 minutos antes de entrar: ficha sem origem', mem.fichas[X].de === null && mem.fichas[X].e === E && mem.fichas[X].s === S, mem.fichas);
  mem = { fichas: {} };
  caso('membro de antes das fichas que saiu: antigo', aplicarAvisos(mem, [{ quando: S, tipo: 'saiu', id: Y }]) === 1 && JSON.stringify(mem.fichas[Y]) === JSON.stringify({ e: null, de: 'antigo', s: S }), mem.fichas);
  // A lista atrasada e a volta de verdade.
  const TX = '5511977776666', TY = '5511955554444', TZ = '5511933332222';
  let mf = {};
  caso('lista atrasada: quem saiu pelo aviso sai da lista lida', tirarQuemSaiu(mf, mov, [TY, TX, TZ]).join() === [TY, TZ].join() && !mf.saidasConfirmadas, mf);
  caso('enquanto a lista continuar atrasada, continua fora', tirarQuemSaiu(mf, mov, [TY, TX, TZ]).join() === [TY, TZ].join());
  caso('a lista enfim tirou a pessoa: a saída fica confirmada', tirarQuemSaiu(mf, mov, [TY, TZ]).join() === [TY, TZ].join() && mf.saidasConfirmadas[X] === S, mf);
  caso('depois de confirmada, se aparece de novo na lista é entrada de verdade (aviso de entrada perdido)', tirarQuemSaiu(mf, mov, [TY, TX, TZ]).join() === [TY, TX, TZ].join() && mf.saidasConfirmadas[X] === S);
  const S2 = SP('23:10').toISOString();
  caso('saiu de novo depois: volta a ser tirada até a lista confirmar', tirarQuemSaiu(mf, [...mov, { quando: S2, tipo: 'saiu', id: X }], [TY, TX, TZ]).join() === [TY, TZ].join() && !mf.saidasConfirmadas, mf);
  mf = {};
  caso('sem aviso, aviso torto ou Z-API fora do ar: a lista passa como veio', tirarQuemSaiu(mf, null, [TY, TX]).length === 2 && tirarQuemSaiu(mf, [{ tipo: 'saiu' }], [TY, TX]).length === 2
    && tirarQuemSaiu(mf, mov, null) === null && Object.keys(mf).length === 0, mf);
  caso('quem voltou com aviso de entrada não é tirado', tirarQuemSaiu({}, [...mov, { quando: SP('22:40').toISOString(), tipo: 'entrou', id: X }], [TY, TX]).length === 2);
  caso('a memória do filtro guarda só resumo', (() => { const m = {}; tirarQuemSaiu(m, mov, [TY]); return !/5511/.test(JSON.stringify(m)) && Object.keys(m.saidasConfirmadas).join() === X; })());

  mem = { fichas: { [X]: { e: SP('22:42').toISOString(), de: 'home' } } };
  const voltou = [...mov, { quando: SP('22:40').toISOString(), tipo: 'entrou', id: X }];
  caso('voltou depois de sair: a ficha nova não é fechada pela saída antiga, e ganha a hora certa da volta', aplicarAvisos(mem, voltou, [...cliques, { quando: SP('22:39').toISOString(), de: 'home' }]) === 1
    && !mem.fichas[X].s && mem.fichas[X].de === 'home' && mem.fichas[X].e === SP('22:40').toISOString(), mem.fichas);
  mem = { fichas: { [X]: { e: SP('09:00', '18').toISOString(), de: 'links' } } };
  caso('voltou no dia seguinte e o aviso de entrada se perdeu: a ficha nova não é fechada pela saída antiga', aplicarAvisos(mem, mov, cliques) === 0 && !mem.fichas[X].s && mem.fichas[X].de === 'links', mem.fichas);
  mem = { fichas: { [X]: { e: SP('10:00', '14').toISOString(), de: 'links', s: SP('12:00', '15').toISOString() } } };
  caso('estadia antiga já fechada: a entrada e saída de hoje viram a ficha nova', aplicarAvisos(mem, mov, cliques) === 1 && JSON.stringify(mem.fichas[X]) === JSON.stringify({ e: E, de: 'anuncio:v3', s: S })
    && aplicarAvisos(mem, mov, cliques) === 0, mem.fichas);
  mem = { fichas: { [X]: { e: SP('22:16').toISOString(), de: 'anuncio:v3', s: SP('07:00', '18').toISOString() } } };
  caso('a leitura só marcou a saída no dia seguinte: vale a hora do aviso', aplicarAvisos(mem, mov, cliques) === 1 && mem.fichas[X].s === S && mem.fichas[X].e === E, mem.fichas);
  mem = { fichas: { [X]: { e: SP('10:00', '14').toISOString(), de: 'links' } } };
  aplicarAvisos(mem, [{ quando: S, tipo: 'saiu', id: X }]);
  caso('membro de dias atrás que saiu: a entrada antiga fica, só entra a hora de sair', mem.fichas[X].e === SP('10:00', '14').toISOString() && mem.fichas[X].s === S && mem.fichas[X].de === 'links', mem.fichas);
  mem = { fichas: { [X]: { e: SP('22:16').toISOString(), de: null } } };
  aplicarAvisos(mem, mov, cliques);
  caso('ficha sem origem ganha a origem do clique de antes da entrada', mem.fichas[X].de === 'anuncio:v3', mem.fichas);
  mem = { fichas: { [X]: { e: SP('22:16').toISOString(), de: 'anuncio:v3' } } };
  caso('sem aviso nenhum: nada muda', aplicarAvisos(mem, null) === 0 && aplicarAvisos(mem, []) === 0 && !mem.fichas[X].s);
  caso('só aviso de entrada: nada muda (a leitura cuida)', aplicarAvisos(mem, [mov[0]]) === 0 && !mem.fichas[X].s && mem.fichas[X].e === SP('22:16').toISOString());
  mem = { fichas: {} };
  aplicarAvisos(mem, mov, cliques);
  const t = relatorioDoDia({ ...mem, fichasDesde: '2026-11-16' }, SP('23:50'), { membros: 19, total: 43, recentes: cliques, meta: null });
  caso('relatório: quem entrou e saiu em 2 minutos aparece nas duas contas, com a origem', /Entraram hoje: 1/.test(t) && /Saíram hoje: 1/.test(t) && /anúncio v3 \(Meta\): ficou 2 min/.test(t), t);
  caso('relatório: sem travessão e sem resumo de telefone', !TRAVESSAO.test(t) && !t.includes(X));

  // No nó, como vai para o n8n.
  const codigo = pegarCodigo('05-aviso-entrada.json', 'Confere quem entrou');
  const env = { GRUPO_RASCUNHO: 'r-group', GRUPO_OFERTAS: 'a-group,b-group', ZAPI_BASE_URL: 'https://zapi.test', ZAPI_INSTANCE_ID: 'I', ZAPI_INSTANCE_TOKEN: 'T',
    ENCURTADOR_URL: 'https://enc.test/', ENCURTADOR_SEGREDO: 'S' };
  const fones = (lista) => ({ quando: /light-group-metadata\/b-group$/, metodo: 'GET', responde: { participants: lista.map(phone => ({ phone })) } });
  const outro = { quando: /light-group-metadata\/a-group$/, metodo: 'GET', responde: { participants: ['5511911110000'].map(phone => ({ phone })) } };
  const base = Array.from({ length: 6 }, (_, i) => '55119000000' + i);
  let recentes = [], movimentos = [];
  const enc = { quando: /^https:\/\/enc\.test\/api\/cliques$/, metodo: 'GET', responde: () => ({ grupo: {}, grupoRecentes: recentes, movimentos, versao: 'teste' }) };
  const semMeta = [{ quando: /graph\.facebook\.com/, metodo: 'GET', responde: () => { throw new Error('sem token'); } }];
  const memoria = {};
  await rodar(codigo, { env, http: [fones(base), enc], memoria, agora: SP('20:00') });
  // Uma pessoa de antes entra na ficha para as fichas começarem a contar.
  recentes = [{ quando: SP('20:03').toISOString(), de: 'home' }];
  await rodar(codigo, { env, http: [fones([...base, '5511933332222']), enc], memoria, agora: SP('20:05') });

  // 1) Entrou e saiu entre duas leituras; a lista atrasada ainda mostra a pessoa.
  recentes.push(...cliques); movimentos = mov;
  let r = await rodar(codigo, { env, http: [fones([...base, '5511933332222', '5511977776666']), enc], memoria, agora: SP('22:20') });
  caso('nó: quem já saiu pelo aviso não vira "entrou" por causa da lista atrasada', r.saida[0].json.avisar === false && r.saida[0].json.motivo === 'ninguem_novo' && r.saida[0].json.total === 7, r.saida);
  caso('nó: a ficha fica com a entrada, a saída e a origem', JSON.stringify(memoria.fichas[X]) === JSON.stringify({ e: E, de: 'anuncio:v3', s: S }) && !memoria.entradaIds.includes(X), memoria.fichas);
  r = await rodar(codigo, { env, http: [fones([...base, '5511933332222', '5511977776666']), outro, enc, ...semMeta], memoria: JSON.parse(JSON.stringify(memoria)), agora: SP('23:50') });
  caso('nó: relatório das 23h50 conta a saída, o tempo que ficou e tira a pessoa do total', /Entraram hoje: 2/.test(r.saida[0].json.texto) && /Saíram hoje: 1/.test(r.saida[0].json.texto)
    && /anúncio v3 \(Meta\): ficou 2 min/.test(r.saida[0].json.texto) && /• Membros agora: 8 pessoas\n   ◦ 7 na comunidade/.test(r.saida[0].json.texto)
    && /• Anúncio: 1 entrou, 0 continuam/.test(r.saida[0].json.texto), r.saida[0].json.texto);

  // 2) A leitura viu a pessoa primeiro; depois chega o aviso de saída e a lista continua atrasada.
  const m2 = {}; movimentos = []; recentes = [];
  await rodar(codigo, { env, http: [fones(base), enc], memoria: m2, agora: SP('20:00') });
  recentes = [...cliques];
  r = await rodar(codigo, { env, http: [fones([...base, '5511977776666']), enc], memoria: m2, agora: SP('22:16') });
  caso('nó: a leitura viu entrar e avisou com a origem', r.saida[0].json.avisar === true && r.saida[0].json.origem === 'anuncio:v3' && m2.entradaIds.includes(X), r.saida);
  movimentos = mov;
  r = await rodar(codigo, { env, http: [fones([...base, '5511977776666']), enc], memoria: m2, agora: SP('22:21') });
  caso('nó: com o aviso de saída, a pessoa sai da contagem mesmo com a lista atrasada', !m2.entradaIds.includes(X) && r.saida[0].json.total === 6 && m2.fichas[X].s === S && m2.fichas[X].e === E, { saida: r.saida, ficha: m2.fichas[X] });
  r = await rodar(codigo, { env, http: [fones([...base, '5511977776666']), enc], memoria: m2, agora: SP('22:26') });
  caso('nó: nas leituras seguintes ela não volta como "entrou"', r.saida[0].json.avisar === false && !m2.entradaIds.includes(X) && m2.fichas[X].s === S, r.saida);
  // 3) Voltou de verdade: aviso de entrada depois do de saída.
  movimentos = [...mov, { quando: SP('22:40').toISOString(), tipo: 'entrou', id: X }];
  recentes.push({ quando: SP('22:39').toISOString(), de: 'home' });
  r = await rodar(codigo, { env, http: [fones([...base, '5511977776666']), enc], memoria: m2, agora: SP('22:41') });
  caso('nó: se a pessoa volta, conta como entrada de novo', r.saida[0].json.avisar === true && m2.entradaIds.includes(X) && !m2.fichas[X].s && m2.fichas[X].de === 'home', { saida: r.saida, ficha: m2.fichas[X] });
  // 4) Encurtador antigo (sem movimentos) ou fora do ar: tudo como antes.
  const m4 = {}; recentes = [];
  await rodar(codigo, { env, http: [fones(base), { ...enc, responde: () => ({ grupo: {}, grupoRecentes: [] }) }], memoria: m4, agora: SP('20:00') });
  r = await rodar(codigo, { env, http: [fones([...base, '5511977776666']), { ...enc, responde: () => { throw new Error('fora do ar'); } }], memoria: m4, agora: SP('20:05') });
  caso('nó: encurtador fora do ar não atrapalha o aviso de entrada', r.saida[0].json.avisar === true && r.saida[0].json.entrou === 1 && m4.entradaIds.includes(X), r.saida);
  caso('nó: nada de telefone na memória nem na saída', !/5511/.test(JSON.stringify(memoria)) && !/5511/.test(JSON.stringify(m2)) && !/5511/.test(JSON.stringify(r.saida)));

  // Entrada pelo aviso (18/11). Na madrugada de 18/11: uma pessoa clicou no anúncio v1 e entrou às 00h39
  // (ficou); outra clicou no v2, entrou à 1h42 e saiu à 1h51; às 3h28 um robô abriu os links do site. A
  // leitura das 7h pegou o clique mais novo da madrugada e marcou quem ficou como v2, e não avisou no
  // rascunho porque a lista tirou outra pessoa na mesma leitura e o total não cresceu.
  const TA = '5511966665555', TB = '5511944443333', A = idDoMembro(TA), B = idDoMembro(TB);
  const EA = SP('00:39:40', '18').toISOString(), EB = SP('01:42:48', '18').toISOString(), SB = SP('01:51:51', '18').toISOString();
  const noite = [{ quando: EA, tipo: 'entrou', id: A }, { quando: EB, tipo: 'entrou', id: B }, { quando: SB, tipo: 'saiu', id: B }];
  const cliquesDaNoite = [{ quando: SP('00:39:27', '18').toISOString(), de: 'anuncio:v1' }, { quando: SP('01:42:38', '18').toISOString(), de: 'anuncio:v2' },
    ...['home', 'home:topo', 'home:fim', 'home:topo', 'home', 'home:fim'].map(de => ({ quando: SP('03:28:19', '18').toISOString(), de }))];
  const SETE = SP('07:00:02', '18');
  mem = { fichas: { [A]: { e: SETE.toISOString(), de: 'anuncio:v2' } } };
  caso('entrou de madrugada e continua: a ficha ganha a hora do aviso e a origem do clique de antes dele', aplicarAvisos(mem, noite, cliquesDaNoite) === 2
    && JSON.stringify(mem.fichas[A]) === JSON.stringify({ e: EA, de: 'anuncio:v1' }) && JSON.stringify(mem.fichas[B]) === JSON.stringify({ e: EB, de: 'anuncio:v2', s: SB }), mem.fichas);
  const acertada = JSON.stringify(mem);
  caso('rodar de novo não muda nada, nem quando os cliques já saíram da lista do encurtador', aplicarAvisos(mem, noite, cliquesDaNoite) === 0 && aplicarAvisos(mem, noite, []) === 0 && JSON.stringify(mem) === acertada);
  mem = { fichas: { [A]: { e: SETE.toISOString(), de: 'anuncio:v2' } } };
  caso('sem a lista de cliques (encurtador fora do ar), a ficha de quem continua espera a próxima leitura', aplicarAvisos(mem, [noite[0]], null) === 0 && mem.fichas[A].e === SETE.toISOString() && mem.fichas[A].de === 'anuncio:v2');
  caso('aviso de entrada sem clique no convite antes: origem fica sem saber, não o clique de outra hora', aplicarAvisos(mem, [noite[0]], cliquesDaNoite.slice(1)) === 1 && mem.fichas[A].e === EA && mem.fichas[A].de === null, mem.fichas);
  mem = { fichas: { [A]: { e: SP('12:00', '18').toISOString(), de: 'links' } } };
  caso('ficha aberta mais de 10 horas depois do aviso é de outra estadia: não mexe', aplicarAvisos(mem, [noite[0]], cliquesDaNoite) === 0 && mem.fichas[A].de === 'links');
  mem = { fichas: { [A]: { e: SP('20:00', '16').toISOString(), de: 'links' } } };
  caso('ficha de quem já estava no grupo antes do aviso: não mexe', aplicarAvisos(mem, [noite[0]], cliquesDaNoite) === 0 && mem.fichas[A].e === SP('20:00', '16').toISOString());
  mem = { fichas: { [A]: { e: SETE.toISOString(), de: 'anuncio:v2', s: SP('08:00', '18').toISOString() } } };
  caso('ficha já fechada pela leitura: não mexe', aplicarAvisos(mem, [noite[0]], cliquesDaNoite) === 0 && mem.fichas[A].de === 'anuncio:v2');

  caso('novos com aviso de entrada: conta só quem tem o aviso e continua', entradasComAviso(noite, [A, B, X], SETE) === 1 && entradasComAviso(noite, [X], SETE) === 0
    && entradasComAviso(null, [A], SETE) === 0 && entradasComAviso(noite, null, SETE) === 0);
  caso('aviso de entrada de mais de 10 horas atrás não vale para a leitura de agora', entradasComAviso(noite, [A], SP('11:00', '18')) === 0);
  const oA = origemPeloAviso(noite, A, cliquesDaNoite, SETE);
  caso('origem pelo aviso: o clique de antes da hora de entrar, com a hora', oA && oA.de === 'anuncio:v1' && oA.entrou === EA && oA.minutos === 0, oA);
  caso('origem pelo aviso: sem aviso dessa entrada devolve undefined (vale a conta antiga)', origemPeloAviso(noite, X, cliquesDaNoite, SETE) === undefined
    && origemPeloAviso(noite, B, cliquesDaNoite, SETE) === undefined && origemPeloAviso(null, A, cliquesDaNoite, SETE) === undefined && origemPeloAviso(noite, A, null, SETE) === undefined);
  caso('origem pelo aviso: com aviso e sem clique antes devolve null', origemPeloAviso(noite, A, cliquesDaNoite.slice(1), SETE) === null);
  const linhaNoite = linhaDaOrigemPeloAviso(oA, SETE);
  caso('linha da origem: quem entrou de madrugada sai com a hora em que entrou', /Origem provável: \*anúncio v1 \(Meta\)\* \(entrou às 0h39, logo depois de clicar no convite\)/.test(linhaNoite) && !TRAVESSAO.test(linhaNoite), linhaNoite);
  caso('linha da origem: quem acabou de entrar sai como antes', linhaDaOrigemPeloAviso(oA, SP('00:41', '18')) === linhaDaOrigem(oA) && linhaDaOrigemPeloAviso(null, SETE) === linhaDaOrigem(null)
    && linhaDaOrigemPeloAviso({ de: 'home', nome: 'site (home)', minutos: 3 }, SETE) === linhaDaOrigem({ de: 'home', nome: 'site (home)', minutos: 3 }));

  // Das 23h50 à meia-noite: com a hora certa do aviso, quem entra às 23h55 tem a ficha de ontem.
  const mr = { fichasDesde: '2026-11-16', fichas: { [A]: { e: SP('23:55'), de: 'anuncio:v3' }, [B]: { e: SP('23:40'), de: 'anuncio:v1' }, [X]: { e: SP('09:00', '18'), de: 'home' } } };
  for (const f of Object.values(mr.fichas)) f.e = f.e.toISOString();
  marcarRelatorio(mr, SP('23:50'));
  caso('marcarRelatorio guarda a hora em que o relatório saiu', mr.relatorioDia === '2026-11-17' && mr.relatorioEm === SP('23:50').toISOString());
  const t18 = relatorioDoDia(mr, SP('23:50', '18'), { membros: 9, total: 9, recentes: [], meta: null });
  caso('relatório: quem entrou depois do relatório de ontem (23h55) conta no de hoje; quem entrou antes (23h40) não', /Entraram hoje: 2/.test(t18) && /anúncio v3 \(Meta\): 1/.test(t18) && /site, página inicial: 1/.test(t18) && !/anúncio v1/.test(t18), t18);
  const t17 = relatorioDoDia({ ...mr, relatorioEm: SP('23:50', '16').toISOString() }, SP('23:50'), { membros: 9, total: 9, recentes: [], meta: null });
  caso('relatório: no dia seguinte ninguém é contado duas vezes', /Entraram hoje: 2/.test(t17) && /anúncio v3 \(Meta\): 1/.test(t17) && /anúncio v1 \(Meta\): 1/.test(t17), t17);

  // 5) No nó: a madrugada de 18/11 inteira, com um membro antigo que saiu sem aviso na mesma noite.
  const m5 = {}; movimentos = []; recentes = [];
  await rodar(codigo, { env, http: [fones(base), enc], memoria: m5, agora: SP('22:00') });
  await rodar(codigo, { env, http: [fones(base), enc], memoria: m5, agora: SP('22:05') });
  movimentos = noite; recentes = cliquesDaNoite;
  r = await rodar(codigo, { env, http: [fones([...base.slice(0, 5), TA]), enc], memoria: m5, agora: SETE });
  caso('nó: quem entrou de madrugada vira aviso mesmo com o total igual (uma saiu, outra entrou)', r.saida[0].json.avisar === true && r.saida[0].json.entrou === 1 && r.saida[0].json.total === 6, r.saida);
  caso('nó: o aviso sai com a origem certa (v1) e a hora em que a pessoa entrou', r.saida[0].json.origem === 'anuncio:v1' && /anúncio v1 \(Meta\)\* \(entrou às 0h39/.test(r.saida[0].json.texto), r.saida);
  caso('nó: as fichas da madrugada ficam com a hora e a origem de cada uma', JSON.stringify(m5.fichas[A]) === JSON.stringify({ e: EA, de: 'anuncio:v1' })
    && JSON.stringify(m5.fichas[B]) === JSON.stringify({ e: EB, de: 'anuncio:v2', s: SB }) && m5.fichas[idDoMembro(base[5])].de === 'antigo', m5.fichas);
  r = await rodar(codigo, { env, http: [fones([...base.slice(0, 5), TA]), enc], memoria: m5, agora: SP('07:05', '18') });
  caso('nó: na leitura seguinte não avisa de novo e as fichas não mudam', r.saida[0].json.avisar === false && m5.fichas[A].e === EA && m5.fichas[A].de === 'anuncio:v1', r.saida);
  r = await rodar(codigo, { env, http: [fones([...base.slice(0, 5), TA]), outro, enc, ...semMeta], memoria: JSON.parse(JSON.stringify(m5)), agora: SP('23:50', '18') });
  const tn = r.saida[0].json.texto;
  caso('nó: relatório de 18/11 conta as duas entradas pela origem certa e a saída de 9 minutos', /Entraram hoje: 2/.test(tn) && /◦ anúncio v1 \(Meta\): 1/.test(tn) && /◦ anúncio v2 \(Meta\): 1/.test(tn)
    && /Saíram hoje: 2/.test(tn) && /anúncio v2 \(Meta\): ficou 9 min/.test(tn) && /1 de antes de/.test(tn) && !TRAVESSAO.test(tn), tn);
  caso('nó: nada de telefone na memória nem na saída da madrugada', !/5511/.test(JSON.stringify(m5)) && !/5511/.test(JSON.stringify(r.saida)));
}

console.log(`\n  ${ok}/${ok + mau} PASS`);
if (mau) process.exitCode = 1;
