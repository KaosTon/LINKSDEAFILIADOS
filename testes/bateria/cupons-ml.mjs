// Bateria dos cupons do Mercado Livre (fluxo 09). Textos no formato do canal "Afiliados e Criadores Mercado Livre",
// com códigos inventados. O que não pode: cupom vencido, cupom repetido, link sem a sua etiqueta, post de "live" virar cupom.
import { lerCuponsML, validadeDe, linkMLComEtiqueta, lojaDoLink, escolherCupons, textoCupons, horaDosCupons, anotarCupons, lerCuponsTelegram, juntarCupons, cupomParaSite, postsDoTelegram } from '../../lib/cupons-ml.mjs';
import { postDoCanalOficial, CANAIS_OFICIAIS } from '../../lib/aviso-entrada.mjs';

let ok = 0, mau = 0;
const caso = (nome, cond, extra) => {
  if (cond) { ok++; console.log(`  PASS  ${nome}`); }
  else { mau++; console.log(`  FAIL  ${nome}${extra !== undefined ? '\n        ' + JSON.stringify(extra) : ''}`); }
};
const T = (iso) => Date.parse(iso);
const HOJE = T('2026-11-24T14:30:00Z');   // 11h30 em SP

const DOIS_HOJE = '*Tem cupom pra ajudar os dois lados!*\n\n🎟️ TESTEDEZ 👉 10% OFF\nCompra mín.: R$199 | Desconto máx: R$200\nVálido somente hoje, enquanto durarem os estoques, em produtos elegíveis.\n\n🎟️ TESTEREAIS 👉 R$250 OFF\nEm compras a partir de R$2.499\nVálido somente hoje.\n\n🎟️ TESTETECH 👉 10% OFF*\nTecnologia\nCompra mín.: R$199 | Desconto máx: R$200\n\n🔗 https://bit.ly/teste1\n\n> *Válidos somente hoje, enquanto durarem os estoques, em até 90% das respectivas categorias.';
const LONGOS = '*Mais opções:*\n\n🎟️ TESTETRINTA 👉 30% OFF\nVariados | Compra mínima: R$1 | Desconto máx: R$500\n🔗 https://bit.ly/teste2\n\n🎟️ TESTEVINTE 👉 25% OFF\nCompra mínima: R$1 | Desconto máx: R$500\n🔗 https://bit.ly/teste3\n\n> Válidos até 20.12, ou enquanto durarem os estoques, em produtos elegíveis.';
const LIVE = '*A CASA TÁ PRONTA!*\n\nÀs 11h, nossos especialistas vão compartilhar produtos.\n\nAo vivo em 15 minutos! 👇\n🔗 https://bit.ly/teste4';
const ONTEM = '🎟️ TESTEONTEM 👉 12% OFF\nCompra mín.: R$59 | Desconto máx.: R$120\n\n🔗 https://bit.ly/teste5';

console.log('\n=== Leitura dos cupons ===');
{
  const a = lerCuponsML(DOIS_HOJE, T('2026-11-24T13:00:00Z'));
  caso('3 cupons com código, desconto, mínimo e máximo', a.length === 3 && a[0].codigo === 'TESTEDEZ' && a[0].pct === 10 && a[0].minimo === 199 && a[0].maximo === 200
    && a[1].codigo === 'TESTEREAIS' && a[1].reais === 250 && a[1].minimo === 2499, a);
  caso('categoria do cupom (Tecnologia) e validade de hoje', a[2].categoria === 'Tecnologia' && a.every(c => c.ate === '2026-11-24'), a);
  caso('sem link próprio, vale o link do post', a.every(c => c.link === 'https://bit.ly/teste1'));
  const b = lerCuponsML(LONGOS, T('2026-11-24T14:00:00Z'));
  caso('"Variados" não vira categoria; mínimo de R$1; validade até 20/12; link de cada um', b.length === 2 && !b[0].categoria && b[0].minimo === 1 && b[0].ate === '2026-12-20'
    && b[0].link === 'https://bit.ly/teste2' && b[1].link === 'https://bit.ly/teste3', b);
  caso('post de live, sem código: nenhum cupom', lerCuponsML(LIVE, HOJE).length === 0);
  caso('sem data no texto: vale só no dia do post', lerCuponsML(ONTEM, T('2026-11-23T21:00:00Z'))[0].ate === '2026-11-23');
  caso('"somente em 24.11" e "até 31.12"', validadeDe('Válidos somente em 24.11', HOJE) === '2026-11-24' && validadeDe('Válidos até 31.12', HOJE) === '2026-12-31');
  caso('"até 10.01" em novembro é do ano seguinte', validadeDe('Válidos até 10.01', HOJE) === '2027-01-10');
}

console.log('\n=== Link com a sua etiqueta ===');
{
  const l = linkMLComEtiqueta('https://lista.mercadolivre.com.br/_Container_aff-list-55?matt_tool=99999999&utm_medium=notifications&utm_source=whatsapp&glk=abc123', 'minhaetiqueta', '11112222');
  caso('troca matt_tool, tira utm e glk, põe matt_word', l === 'https://lista.mercadolivre.com.br/_Container_aff-list-55?matt_word=minhaetiqueta&matt_tool=11112222', l);
  caso('fora do ML ou sem etiqueta: null', linkMLComEtiqueta('https://bit.ly/x', 'a', 'b') === null && linkMLComEtiqueta('https://www.mercadolivre.com.br/x', '', 'b') === null);
  caso('loja oficial pelo link', lojaDoLink('https://www.mercadolivre.com.br/loja/principia?x=1') === 'Principia' && lojaDoLink('https://www.mercadolivre.com.br/black-friday') === null);
}

console.log('\n=== Escolha ===');
{
  const posts = [
    { id: 'ml-afiliados/1', quando: '2026-11-23T21:00:00Z', texto: ONTEM },
    { id: 'ml-afiliados/2', quando: '2026-11-24T13:00:00Z', texto: DOIS_HOJE },
    { id: 'ml-afiliados/3', quando: '2026-11-24T13:45:00Z', texto: LIVE },
    { id: 'ml-afiliados/4', quando: '2026-11-24T14:00:00Z', texto: LONGOS },
  ];
  const e = escolherCupons(posts, HOJE, {});
  const cod = e.map(c => c.codigo);
  caso('cupom de ontem (vencido) não sai', !cod.includes('TESTEONTEM'), cod);
  caso('os que vencem hoje e gerais na frente; categoria por último', cod[0] === 'TESTEREAIS' && cod[1] === 'TESTEDEZ' && cod.indexOf('TESTETECH') > cod.indexOf('TESTEVINTE'), cod);
  caso('no máximo 5', escolherCupons(posts, HOJE, {}, { max: 2 }).length === 2);
  const mem = anotarCupons({}, ['TESTETRINTA'], T('2026-11-23T15:00:00Z'));
  caso('cupom postado ontem não repete (5 dias)', !escolherCupons(posts, HOJE, mem).some(c => c.codigo === 'TESTETRINTA'));
  caso('6 dias depois pode voltar', escolherCupons(posts, T('2026-11-29T15:00:00Z'), mem).some(c => c.codigo === 'TESTETRINTA'));
  caso('código repetido em dois posts sai uma vez', escolherCupons([...posts, { id: 'ml-afiliados/5', quando: '2026-11-24T14:05:00Z', texto: LONGOS }], HOJE, {}).filter(c => c.codigo === 'TESTETRINTA').length === 1);
}

console.log('\n=== Texto do post ===');
{
  const e = escolherCupons([{ id: 'x', quando: '2026-11-24T13:00:00Z', texto: DOIS_HOJE }, { id: 'y', quando: '2026-11-24T14:00:00Z', texto: LONGOS }], HOJE, {});
  const links = Object.fromEntries(e.map(c => [c.codigo, `https://www.mercadolivre.com.br/${c.link.slice(-6)}?matt_word=minhaetiqueta`]));
  const t = textoCupons(e, HOJE, links);
  caso('cabeçalho, código em negrito, desconto, mínimo e validade', /CUPONS DO MERCADO LIVRE/.test(t) && /\*TESTEREAIS\*: R\$250 OFF, acima de R\$2\.499, só hoje/.test(t)
    && /\*TESTETRINTA\*: 30% OFF, sem compra mínima \(desconto até R\$500\), até 20\/12/.test(t) && /em Tecnologia/.test(t), t);
  caso('mesmo link em cupons seguidos sai uma vez só', (t.match(/teste1\?/g) || []).length === 1, t);
  caso('todo link é o com a sua etiqueta', (t.match(/https?:\/\/\S+/g) || []).every(u => /matt_word=minhaetiqueta/.test(u)), t);
  caso('sem travessão', !/[\u2013\u2014]/.test(t));
}

console.log('\n=== Hora e memória ===');
{
  caso('antes das 11h30 não posta', !horaDosCupons({}, T('2026-11-24T14:00:00Z')));
  caso('11h30 posta; depois de postar, não posta de novo no dia', horaDosCupons({}, HOJE) && !horaDosCupons(anotarCupons({}, ['A'], HOJE), HOJE + 3600e3));
  caso('depois das 21h não posta', !horaDosCupons({}, T('2026-11-25T00:30:00Z')));
  const mem = anotarCupons({ cuponsPostados: { VELHO: '2026-10-01' } }, ['NOVO'], HOJE);
  caso('anotar guarda o dia, os códigos e esquece os de mais de 30 dias', mem.cuponsDia === '2026-11-24' && mem.cuponsPostados.NOVO === '2026-11-24' && !mem.cuponsPostados.VELHO, mem);
}

console.log('\n=== Canal de cupons no fluxo 01 ===');
{
  const ML = Object.keys(CANAIS_OFICIAIS).find(k => CANAIS_OFICIAIS[k] === 'ml-afiliados');
  const p = postDoCanalOficial({ isNewsletter: true, phone: ML, messageId: '3EB0TESTE000000009', momment: HOJE, text: { message: LONGOS } });
  caso('post de texto do canal de cupons vale, com tipo cupom e sem foto', p && p.tipo === 'cupom' && p.foto === '' && p.links.length === 2 && p.canal === 'ml-afiliados', p);
  const MAGALU = Object.keys(CANAIS_OFICIAIS).find(k => CANAIS_OFICIAIS[k] === 'magalu-oficial');
  caso('Magalu continua só com foto e tipo produto', postDoCanalOficial({ isNewsletter: true, phone: MAGALU, messageId: '3EB0TESTE000000010', momment: HOJE, text: { message: 'oi' } }) === null
    && postDoCanalOficial({ isNewsletter: true, phone: MAGALU, messageId: '3EB0TESTE000000011', momment: HOJE, image: { imageUrl: 'https://x.example/f.jpg', caption: 'Produto: X' } }).tipo === 'produto');
}

console.log('\n=== Cupons dos canais do Telegram (página do site, 21/12) ===');
// Formatos copiados dos canais públicos em 20/12/2026, com códigos e links inventados.
const TG_LISTA = '🔥 Cupons Mercado Livre\n\nIdeias de Presente\n🎟 15% OFF acima de R$200, limite R$80: TESTEPRESENTE\nLista: https://meli.la/teste1\n\nMúltiplas Categorias\n🎟 20% OFF acima de R$199, limite R$1000: TESTEGERAL\nLista: https://meli.la/teste2';
const TG_USEM = '🔥 Novos Cupons Mercado Livre!!\n\n▪ 🎟 R$ 100 OFF acima de R$999\n🎯 Usem o cupom: TESTECEM\n\n🎟 R$ 40 OFF acima de R$1.599\n🎯 Usem o cupom: TESTEQUARENTA\n\n🛒 https://i.canal.example/cupom\n\n👀 Visto em https://t.me/canalteste';
const TG_NA_LINHA = '🔥 Novo Cupom Mercado Livre!!\n\n🎟 15% OFF em CASA E CONSTRUÇÃO, limite de R$80\n🎯 Usem o cupom: TESTECASA\n\n🛒 https://i.canal.example/cupom';
const TG_FULL = '🔥 Cupom Mercado Livre\n\n🎟 20% OFF acima de R$119, limite R$40: TESTEFULL\n\n✅ Válido em Entregas Full, clique em "Mostrar mais":\nhttps://meli.la/teste3';
const TG_PRODUTO = 'NO MENOR PREÇO Geladeira Compacta 230L\n\n🔥 R$ 1.198 Pix\nAchado Mercado Livre 👇🏻\n🛒 https://canal.example/123\n➡ Cupom: TESTEPRODUTO';
const TG_RESGATE = '🔥 Cupom 20% OFF Mercado Livre\n\n⏰ Resgate até às 23h59 e use após meia-noite\n1. Entre no APP 👇\nhttps://meli.la/teste4\n4. Resgate o cupom';
const TG_SHOPEE = '🔥 Cupom Shopee\n\n🎟 R$ 20 OFF acima de R$100: TESTESHOPEE';
{
  const POST = T('2026-12-20T15:00:00Z');
  const a = lerCuponsTelegram(TG_LISTA, POST);
  caso('lista com categoria: código, desconto, mínimo e limite de cada um', a.length === 2 && a[0].codigo === 'TESTEPRESENTE' && a[0].pct === 15 && a[0].minimo === 200 && a[0].maximo === 80
    && a[0].categoria === 'Ideias de Presente', a);
  caso('link do canal (meli.la abre a vitrine de afiliado dele) não vai para a página', a.every(c => c.link === null), a);
  caso('"Múltiplas Categorias" não é categoria; sem data, vale só no dia do post', a[1].categoria === null && a.every(c => c.ate === '2026-12-20'), a);
  const b = lerCuponsTelegram(TG_USEM, POST);
  caso('"Usem o cupom" com desconto em reais e mínimo de R$1.599', b.length === 2 && b[0].codigo === 'TESTECEM' && b[0].reais === 100 && b[0].minimo === 999 && b[1].reais === 40 && b[1].minimo === 1599, b);
  caso('link do site do canal e do t.me não viram link do cupom', b.every(c => c.link === null), b);
  const c = lerCuponsTelegram(TG_NA_LINHA, POST);
  caso('categoria na própria linha vira "Casa e Construção"; sem mínimo escrito, mínimo fica vazio', c.length === 1 && c[0].categoria === 'Casa e Construção' && c[0].minimo === null && c[0].maximo === 80, c);
  const d = lerCuponsTelegram(TG_FULL, POST);
  caso('"Válido em Entregas Full" vira observação', d.length === 1 && d[0].obs === 'vale em Entregas Full' && d[0].link === null, d);
  caso('post de produto com "Cupom:" e sem desconto do código: nada', lerCuponsTelegram(TG_PRODUTO, POST).length === 0);
  caso('cupom de resgate no app, sem código: nada', lerCuponsTelegram(TG_RESGATE, POST).length === 0);
  caso('cupom da Shopee: fora (a página é do Mercado Livre)', lerCuponsTelegram(TG_SHOPEE, POST).length === 0);
}

console.log('\n=== Lista da página ===');
{
  const AGORA = T('2026-12-20T18:00:00Z');   // 15h em SP
  const OFICIAL = '🎟️ TESTEPRESENTE 👉 15% OFF\nCompra mín.: R$150 | Desconto máx: R$90\n🔗 https://bit.ly/teste9\n\n> Válidos até 31.12, ou enquanto durarem os estoques.';
  const oficiais = [{ texto: OFICIAL, quando: '2026-12-20T13:00:00Z' }, { texto: '🎟️ TESTEVENCIDO 👉 10% OFF\nCompra mín.: R$50', quando: '2026-12-18T13:00:00Z' }];
  const telegram = [
    { texto: TG_LISTA, quando: '2026-12-20T16:00:00Z' },
    { texto: TG_NA_LINHA, quando: '2026-12-20T15:00:00Z' },
    { texto: TG_NA_LINHA.replace('limite de R$80', 'acima de R$249, limite de R$80'), quando: '2026-12-20T15:30:00Z' },
    { texto: TG_USEM, quando: '2026-12-19T12:00:00Z' },
  ];
  const l = juntarCupons(oficiais, telegram, AGORA);
  const por = Object.fromEntries(l.map(c => [c.codigo, c]));
  caso('código do canal oficial e do Telegram: valem as regras e o link do oficial, com a validade dele', por.TESTEPRESENTE && por.TESTEPRESENTE.fonte === 'oficial' && por.TESTEPRESENTE.minimo === 150
    && por.TESTEPRESENTE.maximo === 90 && por.TESTEPRESENTE.ate === '2026-12-31' && por.TESTEPRESENTE.link === 'https://bit.ly/teste9', por.TESTEPRESENTE);
  caso('cupom só do Telegram fica sem link', por.TESTEGERAL && por.TESTEGERAL.link === null, por.TESTEGERAL);
  caso('"visto" é a última vez que o código apareceu (no Telegram, às 13h)', por.TESTEPRESENTE && por.TESTEPRESENTE.visto === '2026-12-20T16:00:00.000Z', por.TESTEPRESENTE);
  caso('vencido e post do Telegram de ontem ficam de fora', !por.TESTEVENCIDO && !por.TESTECEM && !por.TESTEQUARENTA, Object.keys(por));
  caso('mesmo código em dois posts: um completa o que o outro não disse (mínimo)', por.TESTECASA && por.TESTECASA.minimo === 249 && por.TESTECASA.categoria === 'Casa e Construção', por.TESTECASA);
  caso('geral antes de categoria', l[0].categoria === null && l[l.length - 1].categoria !== null, l.map(c => c.codigo));
  const s1 = cupomParaSite(por.TESTEPRESENTE, 'https://www.mercadolivre.com.br/x?matt_word=minhaetiqueta');
  caso('na página: desconto, regras em reais com espaço e o link', s1.desconto === '15% OFF' && s1.condicao === 'em compras acima de R$ 150, desconto de até R$ 90'
    && s1.link === 'https://www.mercadolivre.com.br/x?matt_word=minhaetiqueta', s1);
  caso('sem mínimo escrito, a página não diz que não tem', cupomParaSite({ codigo: 'TESTEX', pct: 10, minimo: null, ate: '2026-12-20', visto: '', fonte: 'telegram' }).condicao === 'compra mínima não informada');
  caso('mínimo de R$1 é "sem compra mínima"; R$ 1.599 com ponto', cupomParaSite({ codigo: 'TESTEX', pct: 10, minimo: 1 }).condicao === 'sem compra mínima'
    && cupomParaSite({ codigo: 'TESTEX', reais: 40, minimo: 1599 }).desconto === 'R$ 40 OFF' && cupomParaSite({ codigo: 'TESTEX', reais: 40, minimo: 1599 }).condicao === 'em compras acima de R$ 1.599');
}

console.log('\n=== Página pública do Telegram (fluxo 10) ===');
{
  const HTML = '<div class="tgme_widget_message_wrap js-widget_message_wrap"><div class="tgme_widget_message" data-post="canalteste/10"><div class="tgme_widget_message_text js-message_text" dir="auto">🎟 15% OFF acima de R&#036;200: TESTEHTML<br/>Lista: <a href="https://meli.la/x">https://meli.la/x</a></div><time datetime="2026-12-20T15:00:00+00:00" class="time">12:00</time></div></div>'
    + '<div class="tgme_widget_message_wrap"><div class="tgme_widget_message" data-post="canalteste/11"><time datetime="2026-12-20T16:00:00+00:00"></time></div></div>';
  const p = postsDoTelegram(HTML);
  caso('lê hora e texto do post (<br> vira linha, R&#036; vira R$); post sem texto fica de fora', p.length === 1 && p[0].quando === '2026-12-20T15:00:00+00:00'
    && p[0].texto === '🎟 15% OFF acima de R$200: TESTEHTML\nLista: https://meli.la/x', p);
  caso('o cupom sai do post lido da página', lerCuponsTelegram(p[0].texto, Date.parse(p[0].quando))[0].codigo === 'TESTEHTML');
  caso('página vazia ou torta: nenhum post', postsDoTelegram('').length === 0 && postsDoTelegram('<html>erro</html>').length === 0);
}

console.log(`\n  ${ok}/${ok + mau} PASS`);
if (mau) process.exitCode = 1;
