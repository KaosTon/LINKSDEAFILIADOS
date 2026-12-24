// Bateria do garimpo (fluxo 03). Páginas de canal no formato do t.me/s, com
// conteúdo inventado. O que não pode acontecer: sair link de outra pessoa,
// repetir produto, postar coisa proibida, passar do limite do dia, e o texto
// do canal (com @ e chamada dele) ir para o seu grupo.
import { pegarCodigo, rodar } from './executar.mjs';
import { postDoCanalOficial, CANAIS_OFICIAIS } from '../../lib/aviso-entrada.mjs';
import { comEtiquetaShopee, categoriaDoItem, faltaNoMix, caroDemais, anotarMix, MIX_PADRAO } from '../../lib/ofertas.mjs';
import { pedidoGaleria, escolhaDaGaleria, quantidade, lerVitrineML, lerCupomAmazon, lerProdutoML, mlAfiliado, escolherProdutoML, fotoLimpaDaResposta, pedidoFoto, nomeFraco, lerPaginaAmazon, chaveProduto, primeiraPalavra } from '../../lib/ofertas.mjs';
import { pedidosStoryIG, chamadaDoRascunho, lerCanalTelegram, lerPost, lerPreco, legendaAchado, gancho, reaisCurto, limparChamada, pedidoChamada, MODELO_CHAMADA, proibido, lerAmazonDeals, garimpar, arrumarMemoria, podeAgora, lerOfertasShopee, conferirPreco,
         registrarPostado, ehEletronico, lojaConfiavel, converterLink, legendaCupom, textoResumo, condicaoCupom, colherCupons, melhorCupom, lojaDoCupom, horaDoResumo, deCrivel, coletarPainel, guardarPainel, somarVendasShopee, idDoMembro, dadosDoStatus, ehAltoValor, ehDestaque, podeCena, comFotoEmCena, pedidoCena, imagemDaResposta, conferenciaDaResposta, precoEOffDaLegenda, MODELO_CENA, textosDaResposta, problemaNoTexto, pedidoTextos, cenaEmTudo, hospedarCena, ofertasDoReel, linkDoReel, legendaDoReel, passoDoReel, vendasPorPeriodo, pedidoMarcaNova, marcaNovaDaResposta, nomeCurto, ofertasDosAchados, linksDosAchados, legendaDosAchados, passoDosAchados, redeN8n, anotarDescarte } from '../../lib/ofertas.mjs';

let ok = 0, mau = 0;
const caso = (nome, cond, extra) => {
  if (cond) { ok++; console.log(`  PASS  ${nome}`); }
  else { mau++; console.log(`  FAIL  ${nome}${extra !== undefined ? '\n        ' + JSON.stringify(extra) : ''}`); }
};
const html = (t) => t.replace(/\$/g, '&#036;').replace(/!/g, '&#33;')
  .replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank">${u}</a>`).replace(/\n/g, '<br/>');
const post = (id, quando, texto, foto) => `<div class="tgme_widget_message_wrap js-widget_message_wrap"><div class="tgme_widget_message" data-post="${id}">`
  + (foto ? `<a class="tgme_widget_message_photo_wrap 1" style="width:800px;background-image:url('${foto}')"></a>` : '')
  + `<div class="tgme_widget_message_text js-message_text" dir="auto">${html(texto)}</div><div class="tgme_widget_message_footer"><time datetime="${quando}" class="time">22:28</time></div></div></div>`;
const pagina = (...posts) => `<html><body>${posts.join('\n')}</body></html>`;

const AGORA = new Date('2026-10-06T15:00:00Z');   // 12h em SP
const min = (m) => new Date(AGORA.getTime() - m * 6e4).toISOString();
const CFG = { amazonTag: 'minha-20', magaluLoja: 'minhaloja', inicio: 8, fim: 22, porDia: 25, cuponsPorDia: 6,
  idadeMaxMin: 120, maxTentativas: 8, descontoMin: 15, canais: ['canalum', 'canaldois'], shopee: false };
const REDIR = {
  'https://amzn.to/aaa': 'https://www.amazon.com.br/dp/B0AAAAAAAA?tag=outro-20&linkCode=sl1',
  'https://link.amazon/Bccc': 'https://www.amazon.com.br/Produto-Teste/dp/B0CCCCCCCC/ref=x?tag=outro-20',
  'https://pechin.co/111': 'https://amzn.to/ddd', 'https://amzn.to/ddd': 'https://www.amazon.com.br/dp/B0DDDDDDDD?tag=outro-21',
  'https://divulgador.magalu.com/Xyz': 'https://www.magazinevoce.com.br/magazineoutraloja/fone-teste/p/abc123def4/el/fone/',
  'https://maga.lu/teste1': 'https://www.magazineluiza.com.br/jogo-de-potes-teste-7-pecas/p/111222333/ud/poud/?seller_id=magazineluiza&partner_id=99999&utm_source=whatsapp&utm_medium=whatsapp&utm_campaign=teste&utm_term=99999',
};
const rede = { abrir: async (u) => {
  let a = u;
  for (let i = 0; i < 6 && REDIR[a]; i++) a = REDIR[a];
  if (a === u && !/amazon\.com\.br|magazinevoce|magazineluiza/.test(u)) throw new Error('nao abriu');
  return a;
}, shopee: async () => null };
const memNova = () => arrumarMemoria({}, AGORA);

console.log('\n=== Leitura do canal ===');
const P1 = 'Monitor Gamer Teste 25 144hz\n\n🔥 Por: R$ 458 no Pix\n\n🛒 Link: https://amzn.to/aaa';
{
  const ps = lerCanalTelegram(pagina(post('canalum/1', min(10), P1, 'https://cdn1.telesco.pe/file/f1'), post('canalum/2', min(5), 'Veja https://t.me/outrocanal')));
  caso('le id, hora, foto e texto (com R$ e ! desfeitos)', ps.length === 2 && ps[0].id === 'canalum/1' && ps[0].foto === 'https://cdn1.telesco.pe/file/f1' && /R\$ 458/.test(ps[0].texto), ps[0]);
  caso('link para outro canal do Telegram nao conta', ps[1].links.length === 0);
}
{
  const a = lerPost(P1);
  caso('produto: nome, preco e link', a.tipo === 'produto' && a.nome === 'Monitor Gamer Teste 25 144hz' && a.preco === 458 && a.pagamento === 'no Pix' && a.link === 'https://amzn.to/aaa', a);
  const b = lerPost('QNED MINI LED 4K 🎬\n\n- Smart TV Teste 55 Mini LED\n\n🔥 Por: R$ 2.667 Parcelado\n🎯 Usem o cupom: TODOSEU\n\n🛒 Link: https://meli.la/zzz');
  caso('chamada em maiuscula + "- nome": pega o nome certo, preco e cupom', b.nome === 'Smart TV Teste 55 Mini LED' && b.preco === 2667 && b.pagamento === 'parcelado' && b.cupons.join() === 'TODOSEU', b);
  const c = lerPost('BAIXOU! 🏃 Sanduicheira! 🍔 UM LUXO\n\n•⁠  Sanduicheira Teste 2 em 1 850W\n\n🔥 R$ 90,14 Parcelado\nAchado Amazon 👇🏻\n🛒 https://pechin.co/111');
  caso('formato com "•" e preco sem "Por"', c.tipo === 'produto' && c.nome === 'Sanduicheira Teste 2 em 1 850W' && c.preco === 90.14 && c.link === 'https://pechin.co/111', c);
  const d = lerPost('Philco TV 50\n\n🔥 Por: R$ 1657 no pix\n⚠️ Resgate os cupons: https://s.shopee.com.br/cupons\n\n 🛒 Link: https://s.shopee.com.br/produto');
  caso('dois links: pega o da linha "Link:", nao o da pagina de cupons', d.link === 'https://s.shopee.com.br/produto', d);
  const e = lerPost('🔥 Cupons Mercado Livre em Selecionados\n\n🎟 20% OFF acima de R$89, limite R$30: TESTEUM\nLista: https://meli.la/l1\n\n🎟 10% OFF acima de R$99, limite R$20: TESTE0510\nLista: https://meli.la/l2');
  caso('post de cupom: tipo, codigos e linhas', e.tipo === 'cupom' && e.cupons.join() === 'TESTEUM,TESTE0510' && e.linhasCupom.length === 2 && /20% OFF/.test(e.linhasCupom[0]), e);
  const f = lerPost('🚨 Cupom Magalu APP\n\n🎟 15% OFF em compras de até R$500 - TESTE15\n\n✅ Resgate aqui:\nhttps://divulgador.magalu.com/Xyz');
  caso('cupom depois de " - "; "Magalu" e "APP" nao viram codigo', f.cupons.join() === 'TESTE15', f.cupons);
  const g = lerPost('WHEY\n\nWhey Teste 900g\n\n💵 De R$149 por R$78 pix\n🛒 https://meli.la/w\n\n🏷️ Use o cupom TESTEUM ou TESTEDOIS + Selecione PIX');
  const lg = legendaAchado({ ...g, link: 'https://l', chamada: 'X' });
  caso('cupom "A ou B": os dois codigos, com "ou" na legenda', g.cupons.join() === 'TESTEUM,TESTEDOIS' && g.dicaCupom === 'Selecione PIX'
    && /Use o cupom `TESTEUM` ou `TESTEDOIS` \+ Selecione PIX$/.test(lg), lg);
  const h = lerPost('X\n\nCoisa Teste\n\n💵 R$50\n🛒 https://meli.la/h\n\n🏷️ Use o cupom TESTEUM + TESTEDOIS');
  caso('cupom "A + B" continua com "+"', /`TESTEUM` \+ `TESTEDOIS`$/.test(legendaAchado({ ...h, link: 'https://l', chamada: 'X' })), h.cupons);
}
console.log('\n=== Padrao dos grupos de oferta ===');
{
  const a = lerPreco('💵 De R$456 por R$266 pix');
  caso('"De R$456 por R$266 pix": antes, depois e forma de pagamento', a.precoAntes === 456 && a.preco === 266 && a.pagamento === 'no Pix', a);
  const b = lerPreco('💵 De R$135 por a partir de R$57 até 2x sem juros');
  caso('"por a partir de" e "ate 2x sem juros"', b.preco === 57 && b.precoAntes === 135 && b.aPartir && b.pagamento === 'em até 2x sem juros', b);
  caso('"De" menor que o "por" nao vale (nao inventa desconto)', lerPreco('De R$50 por R$80').precoAntes === null);
  const P = lerPost('VOU DEIXAR SUA COZINHA SEM OLEO\n\nAir Fryer Teste 6,5L 1700W\n\n💵 De R$456 por R$266 pix\n🛒 https://amzn.to/aaa\n\n🏷️ Use o cupom TESTECUPOM0510 + Selecione PIX');
  caso('post no padrao: nome (pula a chamada), precos e cupom (sem "Selecione")', P.nome === 'Air Fryer Teste 6,5L 1700W' && P.preco === 266 && P.precoAntes === 456 && P.cupons.join() === 'TESTECUPOM0510', P);
  const crase = lerPost('PANDORA PRA ELA\n\nBracelete Teste de Prata\n\n💵 R$549 até 10x sem juros\n🛒 https://meli.la/aaa\n\n🏷️ Use o cupom `TESTEMODA`');
  caso('cupom em `crase` (fonte de codigo): le o codigo', crase.cupons.join() === 'TESTEMODA', crase.cupons);
  caso('legenda: codigo do cupom em `crase`', /Use o cupom `TESTEMODA`/.test(legendaAchado({ ...crase, link: 'https://x' })));
  const abaixo = lerPost('Smart TV Teste 65 4K\n\n🔥 Por: R$ 2.763 no Pix\n➡️ Ative o CUPOM ABAIXO do produto para chegar ao valor\n\n🛒 Link: https://pechin.co/1');
  caso('"CUPOM ABAIXO" nao e codigo: vira a dica de ativar o cupom', abaixo.cupons.length === 0 && /Ative o CUPOM ABAIXO do produto/.test(abaixo.dicaCupom || ''), abaixo);
  caso('dois cupons, o segundo na linha de baixo com "+"', lerPost('X Teste\n\n💵 Por R$9\n🛒 https://amzn.to/b\n\n🏷️ Use o cupom TESTEUM\n+ TESTEDOIS').cupons.join() === 'TESTEUM,TESTEDOIS');
  const L = legendaAchado({ ...P, link: 'https://www.amazon.com.br/dp/B0X?tag=minha-20', chave: 'amazon:B0X' });
  const linhas = L.split('\n');
  caso('legenda: chamada, nome, De/por com pix, link, cupom, nessa ordem', linhas[0] === '42% OFF, CORRE' && linhas[2] === 'Air Fryer Teste 6,5L 1700W' && linhas[4] === '\u{1F4B5} De R$456 por R$266 no Pix' && linhas[5] === '\u{1F6D2} https://www.amazon.com.br/dp/B0X?tag=minha-20' && linhas[7] === '\u{1F3F7}\uFE0F Use o cupom `TESTECUPOM0510` + Selecione PIX' && linhas.length === 8, linhas);
  caso('a chamada e nossa, nao a do canal', !L.includes('COZINHA SEM OLEO'));
  caso('sem desconto grande: chamada da lista, sempre a mesma para o mesmo produto', gancho('amazon:Z', 10) === gancho('amazon:Z', 10) && !/OFF/.test(gancho('amazon:Z', 10)) && gancho('amazon:Z', 30) === '30% OFF, CORRE');
  caso('preco curto como nos grupos', reaisCurto(456) === '456' && reaisCurto(2667) === '2.667' && reaisCurto(67.6) === '67,60');
  const S = legendaAchado({ nome: 'Fone', preco: 99, link: 'https://x', chave: 'k' });
  caso('sem preco antes e sem cupom: so "Por", sem linha de cupom', /\u{1F4B5} Por R\$99$/mu.test(S) && !/cupom/i.test(S), S);
}
console.log('\n=== Mercado Livre com o seu link ===');
{
  const ML = { ...CFG, mlEtiqueta: 'minhaetiqueta', mlTool: '12345678' };
  caso('produto (/p/MLB): tira o rastreio de quem divulgou e poe o seu', mlAfiliado('https://www.mercadolivre.com.br/cadeira-teste/p/MLB46220740?matt_word=outro&matt_tool=999#polycard', ML) === 'https://www.mercadolivre.com.br/p/MLB46220740?matt_word=minhaetiqueta&matt_tool=12345678');
  caso('link curto: sem o nome do produto no endereco', mlAfiliado('https://www.mercadolivre.com.br/carregador-super-rapido-25w-tipo-c/p/MLB47889235', ML) === 'https://www.mercadolivre.com.br/p/MLB47889235?matt_word=minhaetiqueta&matt_tool=12345678');
  caso('produto antigo (MLB-) e /up/MLBU tambem', !!mlAfiliado('https://produto.mercadolivre.com.br/MLB-1234567890-cadeira-teste-_JM', ML) && !!mlAfiliado('https://www.mercadolivre.com.br/chaleira-teste/up/MLBU1111122222', ML));
  caso('perfil social, lista ou busca: nao e produto, nao vira link', mlAfiliado('https://www.mercadolivre.com.br/social/outro?ref=x', ML) === null && mlAfiliado('https://lista.mercadolivre.com.br/fone', ML) === null);
  caso('sem ML_ETIQUETA ou ML_MATT_TOOL: nao monta', mlAfiliado('https://www.mercadolivre.com.br/x/p/MLB1234567', { mlEtiqueta: 'a' }) === null);
  const PERFIL = '<html><script>{"url":"www.mercadolivre.com.br\\u002Fmixer-teste-200w-mix1002\\u002Fp\\u002FMLB18646315"}</script>'
    + '<a href="https://www.mercadolivre.com.br/cadeira-escritorio-ergonomica-genebra-b500-teste-cor-preto-mesh/p/MLB46220740?matt_event_ts=1&amp;x=2">a</a>'
    + '<a href="https://produto.mercadolivre.com.br/MLB-1234567890-cadeira-de-escritorio-ergonmica-b500-suporte-lombar-_JM">b</a>'
    + '<a href="https://www.mercadolivre.com.br/drone-teste-mini/p/MLB52129285?y=1">c</a></html>';
  caso('perfil do outro: acha o produto do post pelo nome', (escolherProdutoML(PERFIL, 'Cadeira Ergonômica Genebra B500 Teste Cor Preto Mesh') || '').includes('/p/MLB46220740'));
  caso('nome que nao bate o bastante: nao arrisca (null)', escolherProdutoML(PERFIL, 'Mixer De Mão 200w Compacto MIX1001 Elgin') === null);
  caso('endereco escondido em JSON (\\u002F) tambem e lido', (escolherProdutoML(PERFIL, 'Mixer Teste 200W MIX1002') || '').includes('MLB18646315'));
  caso('pagina de captcha: null (nao tenta driblar)', escolherProdutoML('<!DOCTYPE html><html data-assets-prefix="https://x/abuse-captcha-mobile-frontend/">', 'Cadeira Genebra B500') === null);

  const redeML = { ...rede,
    abrir: async (u) => u === 'https://meli.la/outro1' ? 'https://www.mercadolivre.com.br/social/outrocanal?matt_word=outro&matt_tool=999&ref=abc' : rede.abrir(u),
    pagina: async (u) => /social\/outrocanal/.test(u) ? PERFIL : '' };
  const post1 = post('canalum/80', min(5), 'Cadeira Ergonômica Genebra B500 Teste Cor Preto Mesh\n\n🔥 Por: R$ 437 à vista\n\n🛒 Link: https://meli.la/outro1', 'https://cdn1.telesco.pe/file/f8');
  const r = await garimpar({ canais: { canalum: pagina(post1) }, agora: AGORA, cfg: ML, mem: memNova(), rede: redeML });
  caso('garimpo: ML de canal vira o SEU link do produto certo', r.acao === 'postar' && r.texto.includes('/p/MLB46220740?matt_word=minhaetiqueta&matt_tool=12345678') && !/outro|999/.test(r.texto) && r.chave === 'ml:46220740', r);

  // Vitrine de outro canal (16/10, Kit 3 Legging): recorte com a estrutura real e ids inventados.
  const cardJson = (id, url, titulo, preco, antes) => `{"unique_id":"u${id}","metadata":{"id":"MLB${id}","url":"${url}","card_type":"list"},"pictures":{"pictures":[{"id":"1-MLB9_1"}]},"components":[{"type":"title","id":"title","title":{"text":"${titulo}","long_title":false}},{"type":"price","id":"price","price":{"previous_price":{"value":${antes},"currency":"BRL"},"current_price":{"value":${preco},"currency":"BRL"}}}]}`;
  const VITRINE = '<html><head><meta property="og:title" content="Kit 3 Legging Teste Com Bolso Fitness Atletyca"/>'
    + '<meta property="og:image" content="https://http2.mlstatic.com/D_NQ_NP_9-MLB111_102026-O.webp"/></head><body>'
    + '<a href="https://produto.mercadolivre.com.br/MLB-4100000001-kit-3-legging-teste-com-bolso-fitness-atletyca-_JM?matt_event_ts=1&amp;x=2#polycard_client=recommendations&amp;reco_item_pos=0&amp;c_id=/home/card-featured/element&amp;c_uid=a" class="poly-component__title">Kit 3 Legging Teste Com Bolso Fitness Atletyca</a>'
    + '<a href="https://www.mercadolivre.com.br/calca-legging-teste-com-bolso-fitness-atletyca/up/MLBU5200000002#c_id=/home/affiliate-profile-recommendations/element">x</a>'
    + '<script>{"items":[' + cardJson('4100000001', 'produto.mercadolivre.com.br/MLB-4100000001-kit-3-legging-teste-com-bolso-fitness-atletyca-_JM', 'Kit 3 Legging Teste Com Bolso Fitness Atletyca', 75.64, 215.71)
    + ',' + cardJson('5200000003', 'www.mercadolivre.com.br/calca-legging-teste-com-bolso-fitness-atletyca/up/MLBU5200000002', 'Calça Legging Teste Com Bolso Fitness Atletyca', 52.9, 78.9) + ']}</script></body></html>';
  const v = lerVitrineML(VITRINE);
  caso('vitrine: le o card em destaque com preco, preco antigo e foto', v && v.id === 'MLB4100000001' && v.preco === 75.64 && v.precoDe === 215.71 && /MLB-4100000001/.test(v.url) && !/[?#]/.test(v.url) && /D_NQ_NP_9/.test(v.foto), v);
  caso('quantidade: "10x" no começo, "Leve 3" e "10 x 250g" contam; parcela não', quantidade('10x Salgadinho Teste Onda, 250g') === 10 && quantidade('2x Desodorante Teste') === 2
    && quantidade('Leve 3 Sabonete Teste') === 3 && quantidade('Biscoito Teste 10 x 100g') === 10 && quantidade('Fone Teste 10x sem juros') === 1 && quantidade('TV Teste em 10x de R$100') === 1
    && quantidade('Smart TV 50 Teste') === 1 && quantidade('Air Fryer 4L Teste') === 1);
  caso('quantidade: kit 3, 2 unidades e avulso', quantidade('Kit 3 Legging') === 3 && quantidade('Fralda 2 unidades') === 2 && quantidade('Legging Com Bolso') === 1);
  caso('escolher por nome: kit 3 nao vira a legging avulsa', !/MLBU5200000002/.test(escolherProdutoML(VITRINE.replace(/card-featured/g, 'x'), 'Kit 3 Legging Com Bolso Atletyca') || ''));
  caso('link produto.mercadolivre.com.br/MLB-123-nome agora e achado', /MLB-4100000001/.test(escolherProdutoML(VITRINE, 'Kit 3 Legging Teste Com Bolso Atletyca') || ''));
  const redeV = { ...rede,
    abrir: async (u) => u === 'https://meli.la/kit3' ? 'https://www.mercadolivre.com.br/social/outrocanal?matt_word=outro&matt_tool=999&ref=abc' : rede.abrir(u),
    pagina: async (u) => /social\/outrocanal/.test(u) ? VITRINE : '' };
  const pk = (txt) => post('canalum/81', min(5), txt, 'https://cdn1.telesco.pe/file/f81');
  const rk = await garimpar({ canais: { canalum: pagina(pk('25 CONTO CADA LEGGING\n\nKit 3 Legging Teste Com Bolso Atletyca\n\n💵 De R$199 por R$75 pix\n🛒 https://meli.la/kit3')) }, agora: AGORA, cfg: ML, mem: memNova(), rede: redeV });
  caso('garimpo: vitrine vira o SEU link do kit, com o preco conferido e a foto do ML', rk.acao === 'postar' && /MLB-4100000001/.test(rk.link) && /matt_word=minhaetiqueta/.test(rk.link) && rk.preco_loja === 75.64
    && /De R\$215,71 por R\$75,64/.test(rk.texto) && /D_NQ_NP_9/.test(rk.imagem), rk);
  const rb = await garimpar({ canais: { canalum: pagina(pk('Kit 3 Legging Teste Com Bolso Atletyca\n\n💵 Por R$39 pix\n🛒 https://meli.la/kit3')) }, agora: AGORA, cfg: ML, mem: memNova(), rede: redeV });
  caso('garimpo: canal bem abaixo do preco da vitrine, sem cupom: nao posta', rb.acao !== 'postar' && JSON.stringify(rb.tentou).includes('preco_diferente_da_loja'), rb);
  const r2 = await garimpar({ canais: { canalum: pagina(post1) }, agora: AGORA, cfg: CFG, mem: memNova(), rede: redeML });
  caso('garimpo sem ML_MATT_TOOL: ML continua descartado', r2.acao === 'nada' && r2.tentou[0][1] === 'ml_terceiro');
  const r3 = await garimpar({ canais: { canalum: pagina(post('canalum/81', min(5), 'Produto Que Nao Esta Na Pagina\n\n🔥 Por: R$ 10\n\n🛒 Link: https://meli.la/outro1')) }, agora: AGORA, cfg: ML, mem: memNova(), rede: redeML });
  caso('produto nao achado no perfil: descarta (nao posta produto errado)', r3.acao === 'nada' && r3.tentou[0][1] === 'ml_terceiro');
}
console.log('\n=== Post completo (como os grupos fazem) ===');
{
  const A = lerPost('💥 Perfume Teste Feminino 30ml\n\n❌ De: R$529,00\n✅ Por: R$284,00\n🔻 46% de desconto\n\n🏪 Loja: #Amazon\n\n➡ - oferta exclusiva Prime\n\n🔗 PEGAR OFERTA: 👇🏼\nhttps://cupom.cc/xyz\n\n⚠️ Ofertas por tempo limitado.\n☕ #publi · você me paga um café sem custo extra!');
  caso('"De:" numa linha e "Por:" na outra: le os dois', A.preco === 284 && A.precoAntes === 529, A);
  caso('"oferta exclusiva Prime" vira aviso; #publi e "tempo limitado" ficam de fora', A.avisos.join('|') === 'Oferta exclusiva Prime', A.avisos);
  const B = lerPost('Jogo Teste Collection - PlayStation 5\n\n💸 R$ 343,12 no PIX, ou\n💸 R$ 395,91 em até 7x sem juros\n🚚 Frete Grátis\n🎫 Cupom: TESTEGAME5 + Aplicar cupom de 10% abaixo do valor\n🔗 https://link.amazon/Babc');
  caso('dois precos: pix e parcelado', B.preco === 343.12 && B.pagamento === 'no Pix' && B.outroPreco.preco === 395.91 && B.outroPreco.pagamento === 'em até 7x sem juros', B);
  // 15/11: chamada com o preco do rolo virou "Por R$1,13 ou R$27" e o "De R$46 por R$27" sumiu.
  const PH = lerPost('CORRE PQ O ROLO TÁ SAINDO POR R$ 1,13\n\nPapel Higiênico Folha Dupla 24 unidades Personal Vip\n\n💵 De R$46 por R$27\n🛒 https://link.tudonapromo.com/y7LTwXUP\n\n*Selecione a opção "programe e poupe", cancele quando quiser');
  caso('chamada com preco do rolo: o preco e o do "De/por", sem segundo preco', PH.preco === 27 && PH.precoAntes === 46 && !PH.outroPreco && PH.nome === 'Papel Higiênico Folha Dupla 24 unidades Personal Vip', PH);
  const UN = lerPost('Fralda Teste G 60 unidades\n\n🔥 Por R$ 59,90\n💸 Sai R$ 0,99 cada\n🛒 https://amzn.to/x');
  caso('preco por unidade ("cada") nao vira segundo preco', UN.preco === 59.9 && !UN.outroPreco, UN);
  const UN2 = lerPost('Leite Teste 12 litros\n\n✅ R$ 4,19 o litro\n🔥 Por R$ 50,28\n🛒 https://amzn.to/x');
  caso('linha do preco por litro antes do preco: o preco e o do produto', UN2.preco === 50.28 && !UN2.outroPreco, UN2);
  const SO = lerPost('🔥 SÓ R$ 27 NO PIX\n\nPapel Teste 24 rolos\n🛒 https://amzn.to/x');
  caso('linha de preco toda em maiuscula continua sendo o preco', SO.preco === 27 && SO.pagamento === 'no Pix' && SO.nome === 'Papel Teste 24 rolos', SO);
  const SO2 = lerPost('MENOR PREÇO HISTÓRICO R$ 27\n\nPapel Teste 24 rolos\n🛒 https://amzn.to/x');
  caso('chamada com preco e sem outra linha de preco: vale o preco da chamada', SO2.preco === 27, SO2);
  const LO = lerPost('Fone Teste\n\n🔥 Por R$ 100 no pix\nou R$ 1.000 em 10x\n🛒 https://amzn.to/x');
  caso('segundo preco longe demais (10x o primeiro): fica de fora', LO.preco === 100 && !LO.outroPreco, LO);
  const PA = lerPost('TV Teste 55\n\n🔥 Por R$ 3.899 no pix\nOu 12x de R$ 333,32 no cartão\n🛒 https://amzn.to/x');
  caso('parcelas: compara o total (12x R$333,32) e mantem o segundo preco', PA.outroPreco && PA.outroPreco.parcelas === 12 && PA.outroPreco.preco === 333.32, PA);
  caso('frete gratis e a dica do cupom', B.frete === 'Frete grátis' && B.cupons.join() === 'TESTEGAME5' && B.dicaCupom === 'Aplicar cupom de 10% abaixo do valor', B);
  const L = legendaAchado({ ...B, link: 'https://www.amazon.com.br/dp/B0X?tag=minha-20', chave: 'k', chamada: 'SUA DIVERSAO GARANTIDA' }).split('\n');
  caso('legenda completa: os dois precos, frete, link e cupom com a dica', L.includes('\u{1F4B5} Por R$343,12 no Pix') && L.includes('\u{1F4B3} ou R$395,91 em até 7x sem juros') && L.includes('\u{1F69A} Frete grátis') && L.includes('\u{1F3F7}\uFE0F Use o cupom `TESTEGAME5` + Aplicar cupom de 10% abaixo do valor'), L);
  const C = lerPost('PERFEITO PRO DIA DAS CRIANCAS 😍\n\n📦 Frete Grátis assinantes Meli+\n•\u2060  Patinete Teste Agil\n\n🔥 R$ 810 Pix\nAchado Mercado Livre 👇🏻\n🛒 https://pechin.co/1\n➡ Cupom: TESTEMELI\n\n⚠️ Cupom exclusivo para assinantes Amazon Prime');
  caso('frete so para assinantes e aviso do cupom', C.frete === 'Frete grátis para assinantes Meli+' && C.avisos[0] === 'Cupom exclusivo para assinantes Amazon Prime' && C.cupons.join() === 'TESTEMELI', C);
  const D = lerPost('Teste Produto\n\n🔥 Por: R$64 no Pix\n⚠️ Desconto na tela de pagamento ao alterar para pix!\n🛒 Link: https://link.amazon/B1\n\n🚨Cupom pode não aparecer para todas as contas!');
  caso('avisos de pagamento: desconto so no pix, cupom que nao aparece pra todos', D.avisos.length === 2 && /tela de pagamento/.test(D.avisos[0]) && /aparecer/.test(D.avisos[1]), D.avisos);
  caso('condicao de cupom ("acima de R$89") nao vira preco', lerPost('Cupom Teste\n\n🎟 20% OFF acima de R$89, limite R$30: TESTEX').preco === null);
  const semFoto = lerCanalTelegram(`<div class="tgme_widget_message_wrap"><div data-post="c/1"><a class="tgme_widget_message_photo_wrap" style="background-image:url('//telegram.org/img/emoji/40/F09F92A5.png')"></a><div class="tgme_widget_message_text">X</div><time datetime="2026-10-06T14:00:00Z"></time></div></div>`);
  caso('post sem foto: o emoji do Telegram nao vira foto', semFoto[0].foto === null, semFoto[0]);
  const T = lerPost('CORREEE PRECINHO NAS TOALHAS\n\nJogo de Toalhas Teste Velvet 4 Peças\n\n💵 R$43 pix\n🛒 https://meli.la/t1\n\n🏷️ Aplique o cupom de 25% do anúncio (aparece abaixo do preço) + Selecione PIX');
  caso('cupom sem codigo, so instrucao: vira a linha do cupom (nao aviso)', T.preco === 43 && T.pagamento === 'no Pix' && T.cupons.length === 0 && /^Aplique o cupom de 25% do anúncio/.test(T.dicaCupom) && T.avisos.length === 0, T);
  const LT = legendaAchado({ ...T, link: 'https://x', chave: 'k', chamada: 'TOALHA MACIA PRA SECAR SORRINDO' });
  caso('legenda da toalha: 🏷️ com a instrucao inteira', LT.includes('\u{1F3F7}\uFE0F Aplique o cupom de 25% do anúncio (aparece abaixo do preço) + Selecione PIX'), LT);
  caso('nenhuma legenda tem a linha de afiliado', !/afiliado/i.test(L.join('\n')) && !/afiliado/i.test(legendaCupom({ cupons: ['X1234'], link: 'https://x' })));
}
{
  // Formato do canal de referencia (13/10): chamada, frase de efeito ou observacao, nome, preco.
  const a = lerPost('MENOR PRECO JA POSTADO NO ARMANI CODE\n(loja oficial Armani no ML)\n\nPerfume Armani Code EDT 125ml\n\n\u{1F4B5} De R$929 por R$484 pix\n\u{1F6D2} https://meli.la/1QtAu1h');
  const c = lerPost('O CREME MAIS MILAGROSO DE TODOS\nfaz mais coisa do que vc imagina\n\nCreme Multirreparador Cicaplast Baume B5+ 20ml\n\n\u{1F4B5} R$31 pix\n\u{1F6D2} https://meli.la/2nxfpLk');
  caso('nome e a linha antes do preco, nao a frase de efeito nem a observacao', a.nome === 'Perfume Armani Code EDT 125ml' && a.preco === 484 && a.precoAntes === 929 && c.nome === 'Creme Multirreparador Cicaplast Baume B5+ 20ml' && c.preco === 31, { a: a.nome, c: c.nome });
}
{
  const s = lerPost('Micro-ondas Britania 20L Pintura Limpa Facil\n\n\u2705 Por: R$355\n\n\u{1F39F} Resgate todos os cupons aqui:\nhttps://cupom.cc/abc\n\n\u{1F517} PEGAR OFERTA: https://s.shopee.com.br/x');
  caso('instrucao de cupom que apontava para link do canal ("aqui:"): fica de fora', s.dicaCupom === null, s.dicaCupom);
  caso('chave da Shopee no formato /loja/ID/ID', chaveProduto('https://shopee.com.br/umaloja/123456789/1234567890') === 'shopee:123456789.1234567890' && chaveProduto('https://shopee.com.br/product/1/22') === 'shopee:1.22');
}
console.log('\n=== Foto com marca de outro grupo ===');
{
  caso('resposta NAO: foto limpa; SIM ou estranha: nao usa', fotoLimpaDaResposta('NAO') && fotoLimpaDaResposta('NÃO.') && !fotoLimpaDaResposta('SIM, @canal') && !fotoLimpaDaResposta('talvez') && !fotoLimpaDaResposta(''));
  caso('pedido leva a foto e pergunta so de canal/grupo', JSON.stringify(pedidoFoto('https://cdn1.telesco.pe/file/z')).includes('https://cdn1.telesco.pe/file/z') && /CANAL ou GRUPO/.test(pedidoFoto('u').messages[0].content[0].text));
  const pg = { canalum: pagina(post('canalum/95', min(5), P1, 'https://cdn1.telesco.pe/file/marcada')) };
  const comMarca = await garimpar({ canais: pg, agora: AGORA, cfg: CFG, mem: memNova(), rede: { ...rede, fotoLimpa: async () => false } });
  caso('foto com marca de outro grupo e sem pagina da Amazon: pula (post de produto so sai com foto)', comMarca.acao === 'nada' && comMarca.tentou.some(x => x[1] === 'foto_de_outro_grupo'), comMarca);
  const PAG_AMZ = '<span class="apex-pricetopay-value"><span class="a-offscreen">R$458,00</span></span> <span id="productTitle" class="a">  Monitor Gamer Teste 25 144hz Preto  </span> ... "hiRes":"https://m.media-amazon.com/images/I/limpa.jpg"';
  const trocou = await garimpar({ canais: pg, agora: AGORA, cfg: CFG, mem: memNova(), rede: { ...rede, fotoLimpa: async () => false, pagina: async () => PAG_AMZ } });
  caso('com pagina da Amazon: usa a foto oficial (nem precisa da do canal)', trocou.acao === 'postar' && trocou.imagem === 'https://m.media-amazon.com/images/I/limpa.jpg', trocou);
  const limpa = await garimpar({ canais: pg, agora: AGORA, cfg: CFG, mem: memNova(), rede: { ...rede, fotoLimpa: async () => true } });
  caso('foto limpa: vai com a foto', limpa.imagem === 'https://cdn1.telesco.pe/file/marcada');
  const caiu = await garimpar({ canais: pg, agora: AGORA, cfg: CFG, mem: memNova(), rede: { ...rede, fotoLimpa: async () => { throw new Error('x'); } } });
  caso('IA nao respondeu sobre a foto: na duvida nao usa a foto (e sem outra, pula)', caiu.acao === 'nada');
  // 13/10: saiu "Ofertas por tempo limitado." sem foto. Agora: nome e foto vem da pagina da Amazon.
  const ruim = { canalum: pagina(post('canalum/96', min(5), 'Ofertas por tempo limitado.\n\n\u{1F525} Por: R$ 458\n\n\u{1F6D2} Link: https://amzn.to/aaa')) };
  const semPag = await garimpar({ canais: ruim, agora: AGORA, cfg: CFG, mem: memNova(), rede });
  caso('nome de canal e sem foto, sem pagina: nao posta', semPag.acao === 'nada' && semPag.tentou.some(x => /sem_nome|sem_foto/.test(x[1])), semPag);
  const comPag = await garimpar({ canais: ruim, agora: AGORA, cfg: CFG, mem: memNova(), rede: { ...rede, pagina: async (u) => u === 'https://www.amazon.com.br/dp/B0AAAAAAAA' ? PAG_AMZ : '' } });
  caso('nome de canal e sem foto: nome e foto vem da pagina da Amazon', comPag.acao === 'postar' && comPag.titulo === 'Monitor Gamer Teste 25 144hz Preto' && comPag.imagem === 'https://m.media-amazon.com/images/I/limpa.jpg' && comPag.texto.includes('Monitor Gamer Teste 25 144hz Preto') && !/tempo limitado/i.test(comPag.texto), comPag);
  const captcha = await garimpar({ canais: ruim, agora: AGORA, cfg: CFG, mem: memNova(), rede: { ...rede, pagina: async () => '<form action="/errors/validateCaptcha">' } });
  caso('pagina da Amazon com captcha: nao dribla e nao posta', captcha.acao === 'nada', captcha);
  // 13/10: canal postou "Por: R$2,00" num water cooler de R$258,81, e a foto do canal saiu em branco.
  const PAG_P = '<span class="a-price aok-align-center apex-pricetopay-value" data-a-size="xl"><span class="a-offscreen">R$258,81</span></span> <span id="productTitle">Water Cooler Teste 360</span> "hiRes":"https://m.media-amazon.com/images/I/cooler.jpg"';
  const bug = { canalum: pagina(post('canalum/97', min(5), 'Water Cooler Teste 360 RGB\n\n\u2705 Por: R$2,00\n\n\u{1F517} PEGAR OFERTA: https://amzn.to/aaa', 'https://cdn1.telesco.pe/file/branca')) };
  const rb = await garimpar({ canais: bug, agora: AGORA, cfg: CFG, mem: memNova(), rede: { ...rede, pagina: async () => PAG_P } });
  caso('preco do canal muito diferente do da Amazon: nao posta', rb.acao === 'nada' && rb.tentou.some(x => x[1] === 'preco_diferente_da_loja'), rb);
  const ok = { canalum: pagina(post('canalum/98', min(5), 'Water Cooler Teste 360 RGB\n\n\u2705 Por: R$259,90\n\n\u{1F517} PEGAR OFERTA: https://amzn.to/aaa', 'https://cdn1.telesco.pe/file/branca')) };
  const ro = await garimpar({ canais: ok, agora: AGORA, cfg: CFG, mem: memNova(), rede: { ...rede, pagina: async () => PAG_P } });
  caso('preco bate (ate 15%): posta com a foto oficial da Amazon no lugar da do canal', ro.acao === 'postar' && ro.imagem === 'https://m.media-amazon.com/images/I/cooler.jpg', ro);
  const PAG_DE = '<span class="apex-pricetopay-value"><span class="a-offscreen">R$100,00</span></span><span class="a-price a-text-price" data-a-size="s" data-a-strike="true" data-a-color="secondary"><span class="a-offscreen">R$ 250,00</span></span><span id="productTitle">Fone Teste Bluetooth</span>';
  caso('lerPaginaAmazon le o preco De (riscado)', lerPaginaAmazon(PAG_DE).precoDe === 250);
  caso('preco De absurdo (mais de 5x) nao entra', !lerPaginaAmazon(PAG_DE.replace('R$ 250,00', 'R$ 900,00')).precoDe);
  caso('legenda mostra a porcentagem junto do De/por', legendaAchado({ nome: 'Fone Teste Bluetooth', preco: 59.99, precoAntes: 200, link: 'L', chamada: 'SOM DE VERDADE' }).includes('De R$200 por R$59,99 (70% OFF)'));
  caso('sem % repetido quando a chamada ja fala', !legendaAchado({ nome: 'Fone Teste Bluetooth', preco: 59.99, precoAntes: 200, link: 'L', chamada: '70% OFF, CORRE' }).includes('(70% OFF)'));
  caso('lerPaginaAmazon le o preco de pagar (bloco apex e JSON do buybox)', lerPaginaAmazon(PAG_P).preco === 258.81 && lerPaginaAmazon('{"desktop_buybox_group_1":[{"displayPrice":"R$ 1.299,00","priceAmount":1299,"currencySymbol":"R$"}]}').preco === 1299 && !lerPaginaAmazon('<span class="a-offscreen">R$ 1,39</span>').preco);
  const acabou = await garimpar({ canais: ok, agora: AGORA, cfg: CFG, mem: memNova(), rede: { ...rede, pagina: async () => '<span id="productTitle">Water Cooler Teste 360</span> Comparar outras 4 ofertas <span class="apex-priceperunit-value"><span class="a-offscreen">R$1,39</span>' } });
  caso('pagina abre mas sem preco de compra (so outras ofertas): promocao acabou, nao posta', acabou.acao === 'nada' && acabou.tentou.some(x => x[1] === 'sem_preco_na_loja'), acabou);
  caso('nomeFraco: frase de canal e curta sao fracas; nome de produto nao', nomeFraco('Ofertas por tempo limitado.') && nomeFraco('Fone') && nomeFraco('') && !nomeFraco('Fone Bluetooth JBL Tune 520'));
}
console.log('\n=== Chamada criativa (IA) ===');
{
  const N = 'Air Fryer Teste 6,5L 1700W';
  caso('frase boa: vira maiuscula, sem aspas, ponto ou emoji', limparChamada('"Vou aposentar o óleo da sua casa! 🍟"', N) === 'VOU APOSENTAR O ÓLEO DA SUA CASA');
  caso('pega so a primeira linha (sem explicacao da IA)', limparChamada('Adeus óleo na cozinha\n\nEssa chamada destaca...', N) === 'ADEUS ÓLEO NA COZINHA');
  caso('inventou preco, % ou promessa: descarta', limparChamada('Menor preço do ano', N) === null && limparChamada('Só R$ 99 hoje', N) === null && limparChamada('50% de desconto', N) === null && limparChamada('Frete grátis pra você', N) === null);
  caso('numero que nao esta no nome: descarta; o do nome pode', limparChamada('3 motivos pra comprar', N) === null && limparChamada('1700W de pura crocancia', N) === '1700W DE PURA CROCANCIA');
  caso('frase grande demais ou vazia: descarta', limparChamada('esta e uma frase muito longa que passa do limite de palavras que a gente aceita aqui', N) === null && limparChamada('', N) === null);
  const ped = pedidoChamada(N);
  caso('pedido: modelo barato por padrao, resposta curta, regras no sistema', ped.model === MODELO_CHAMADA && ped.max_tokens <= 60 && /Proibido/.test(ped.messages[0].content) && ped.messages[1].content.includes(N));
  caso('OPENROUTER_MODELO troca o modelo', pedidoChamada(N, 'outro/modelo').model === 'outro/modelo');
  caso('pedido: sabor nao e o produto, frase com sentido, menos sorteio', /sabor/.test(ped.messages[0].content) && /sentido/.test(ped.messages[0].content) && ped.temperature <= 0.7);
  caso('rascunho: primeira linha em maiuscula vira a chamada', chamadaDoRascunho('PROTEINA PRO TREINO 💪\n\nWhey Teste 900g\nR$ 78\nhttps://x', 'Whey Teste 900g') === 'PROTEINA PRO TREINO');
  caso('rascunho: sem maiuscula, preco ou so o nome: fica a da IA', chamadaDoRascunho('Olha esse whey\nhttps://x', 'Whey') === null
    && chamadaDoRascunho('SÓ R$ 78 HOJE\nWhey', 'Whey') === null && chamadaDoRascunho('WHEY TESTE 900G\nR$ 78', 'Whey Teste 900g') === null
    && chamadaDoRascunho('MENOR PREÇO DO ANO\nWhey', 'Whey') === null);
  const L = legendaAchado({ nome: N, preco: 266, precoAntes: 456, link: 'https://x', chave: 'k', chamada: 'VOU APOSENTAR O ÓLEO DA SUA CASA' });
  caso('com chamada da IA: ela vai na primeira linha', L.split('\n')[0] === 'VOU APOSENTAR O ÓLEO DA SUA CASA');
  const mem = memNova();
  const pg = { canalum: pagina(post('canalum/70', min(5), P1, 'https://cdn1.telesco.pe/file/f70')) };
  const r1 = await garimpar({ canais: pg, agora: AGORA, cfg: CFG, mem, rede: { ...rede, chamada: async () => 'MONITOR PRA JOGAR SEM TRAVAR' } });
  caso('garimpo usa a chamada da IA', r1.texto.startsWith('MONITOR PRA JOGAR SEM TRAVAR') && r1.chamada_ia === true, r1.texto);
  const r2 = await garimpar({ canais: pg, agora: AGORA, cfg: CFG, mem: memNova(), rede: { ...rede, chamada: async () => { throw new Error('timeout'); } } });
  caso('IA caiu: o post sai mesmo assim, com a chamada da lista', r2.acao === 'postar' && r2.chamada_ia === false && r2.texto.split('\n')[0] === gancho('amazon:B0AAAAAAAA', 0), r2.texto);
}
caso('proibido: bebida alcoolica e aposta', proibido('Whisky Teste 21 Anos 700ml') && proibido('cassino online') && !proibido('Chaleira inox'));

console.log('\n=== Amazon /deals ===');
const DEALS = 'lixo antes {"x":1,"productSearchResponse":{"nextIndex":0,"products":[' +
  JSON.stringify({ asin: 'B0EEEEEEEE', title: 'Kindle Teste [modelo] {2026}', image: { hiRes: { baseUrl: 'https://m.media-amazon.com/images/I/abc', extension: 'jpg' } },
    price: { priceToPay: { price: '519.0' }, basisPrice: { price: '899.0' } }, dealBadge: { messaging: { content: { fragments: [{ text: 'Mega Oferta Prime' }] } } }, dealDetails: { state: 'AVAILABLE' } }) + ',' +
  JSON.stringify({ asin: 'B0FFFFFFFF', title: 'Fone Teste', image: { lowRes: { baseUrl: 'https://m.media-amazon.com/images/I/def', extension: 'jpg' } },
    price: { priceToPay: { price: '90.0' }, basisPrice: { price: '100.0' } }, dealDetails: { state: 'AVAILABLE' } }) + ',' +
  JSON.stringify({ asin: 'B0GGGGGGGG', title: 'Esgotado', price: { priceToPay: { price: '10.0' } }, dealDetails: { state: 'EXPIRED' } }) +
  '],"startIndex":0},"resto":"]}"} depois';
{
  const a = lerAmazonDeals(DEALS);
  caso('le os produtos (colchete dentro do texto nao atrapalha), tira o esgotado', a.length === 2 && a[0].asin === 'B0EEEEEEEE', a.map(x => x.asin));
  caso('preco, preco antes, desconto e foto', a[0].preco === 519 && a[0].precoAntes === 899 && a[0].desconto === 42 && a[0].foto === 'https://m.media-amazon.com/images/I/abc.jpg' && a[0].prime === true, a[0]);
  caso('pagina sem o JSON: lista vazia', lerAmazonDeals('<html>nada</html>').length === 0);
}

console.log('\n=== Conversao de link de terceiro ===');
{
  const a = await converterLink('https://link.amazon/Bccc', CFG, rede, true);
  caso('link.amazon: abre e sai curto, so com a sua tag', a.ok && a.url === 'https://www.amazon.com.br/dp/B0CCCCCCCC?tag=minha-20' && a.chave === 'amazon:B0CCCCCCCC', a);
  const b = await converterLink('https://pechin.co/111', CFG, rede, true);
  caso('encurtador do canal que cai em outro encurtador: segue ate a Amazon', b.ok && b.url.endsWith('B0DDDDDDDD?tag=minha-20'), b);
  const c = await converterLink('https://meli.la/zzz', CFG, rede, true);
  caso('ML de canal: nunca passa (seria comissao de outra pessoa)', !c.ok && c.motivo === 'ml_terceiro');
  const d = await converterLink('https://divulgador.magalu.com/Xyz', CFG, rede, true);
  caso('Magalu de outra loja: vira a sua', d.ok && d.url.includes('/magazineminhaloja/fone-teste/p/abc123def4/'), d);
  const e = await converterLink('https://s.shopee.com.br/x', CFG, rede, true);
  caso('Shopee sem API: nao passa', !e.ok && e.motivo !== undefined);
}

console.log('\n=== Escolha ===');
{
  const mem = memNova();
  const canais = { canalum: pagina(
    post('canalum/10', min(200), 'Velho Produto\n\n🔥 Por: R$ 10\n\n🛒 Link: https://amzn.to/aaa', 'https://cdn1.telesco.pe/file/f0'),
    post('canalum/11', min(30), 'Produto ML Teste\n\n🔥 Por: R$ 99\n\n🛒 Link: https://meli.la/m1', 'https://cdn1.telesco.pe/file/f1x'),
    post('canalum/12', min(40), P1 + '\n\n👀 Visto em https://t.me/canalum @canalum entre no grupo', 'https://cdn1.telesco.pe/file/f2')) };
  const r = await garimpar({ canais, agora: AGORA, cfg: CFG, mem, rede });
  caso('pula o ML e posta o da Amazon com a sua tag', r.acao === 'postar' && r.chave === 'amazon:B0AAAAAAAA' && r.texto.includes('https://www.amazon.com.br/dp/B0AAAAAAAA?tag=minha-20'), r);
  caso('devolve o link e o nome para a previa do link (send-link)', r.link === 'https://www.amazon.com.br/dp/B0AAAAAAAA?tag=minha-20' && r.titulo === 'Monitor Gamer Teste 25 144hz', r);
  caso('legenda no seu padrao: nome e preco; nada do canal (@, "Visto em", t.me)', /Monitor Gamer Teste/.test(r.texto) && /Por R\$458 no Pix/.test(r.texto) && !/@canalum|Visto em|t\.me|outro-20/.test(r.texto), r.texto);
  caso('vai com a foto do post', r.imagem === 'https://cdn1.telesco.pe/file/f2');
  caso('post com mais de 2 horas nao entra', !mem.vistos['canalum/10']);
  caso('os tentados ficam marcados (nao tenta de novo)', mem.vistos['canalum/11'] && mem.vistos['canalum/12']);
  registrarPostado(mem, r, AGORA);
  const de_novo = await garimpar({ canais: { canaldois: pagina(post('canaldois/5', min(3), 'Outro Canal Mesmo Produto\n\n🔥 Por: R$ 450\n\n🛒 Link: https://amzn.to/aaa')) }, agora: AGORA, cfg: CFG, mem, rede });
  caso('mesmo produto vindo de outro canal: nao repete', de_novo.acao === 'nada' && de_novo.tentou.some(x => x[1] === 'repetido'), de_novo);
}
{
  const mem = memNova();
  const r = await garimpar({ canais: { canalum: pagina(post('canalum/20', min(5), 'Whisky Teste 12 Anos\n\n🔥 Por: R$ 99\n\n🛒 Link: https://amzn.to/aaa')) }, amazonHtml: DEALS, agora: AGORA, cfg: CFG, mem, rede });
  caso('proibido no canal: pula; sem mais nada, vai para as ofertas da Amazon (maior desconto)', r.acao === 'postar' && r.chave === 'amazon:B0EEEEEEEE' && /De R\$899 por R\$519$/m.test(r.texto) && /^42% OFF/.test(r.texto) && /\u26A0\uFE0F Oferta exclusiva para assinantes Prime/u.test(r.texto), r);
  const r2 = await garimpar({ canais: {}, amazonHtml: DEALS, agora: AGORA, cfg: { ...CFG, descontoMin: 50 }, mem: memNova(), rede });
  caso('Amazon abaixo do desconto minimo: nao posta', r2.acao === 'nada');
}
{
  const mem = memNova();
  const cup = post('canalum/30', min(5), '🔥 Cupons Mercado Livre\n\n🎟 10% OFF acima de R$89, limite R$40: TESTEDOIS\n\n✅ Resgate aqui:\nhttps://meli.la/c1');
  const r = await garimpar({ canais: { canalum: pagina(cup) }, agora: AGORA, cfg: CFG, mem, rede });
  caso('cupom do ML sem link convertivel: sai so com o codigo, sem link de ninguem', r.acao === 'postar' && r.tipo === 'cupom' && /TESTEDOIS/.test(r.texto) && !/meli\.la|https?:/.test(r.texto), r);
  caso('cupom sem link: diz a loja', /CUPOM MERCADO LIVRE/.test(r.texto), r);
  const sel = await garimpar({ canais: { canalum: pagina(post('canalum/33', min(5), '🔥 Cupom Mercado Livre Produtos Selecionados\n\n▪️ 35% OFF acima de R$ 99, Limite de R$ 50 OFF\n\n🎯 Usem o cupom: TESTESELECAO\n\n🛒 https://meli.la/c2\n\n⚠️ Clique em "Mostrar Mais" para ver a lista completa!!')) }, agora: AGORA, cfg: CFG, mem: memNova(), rede });
  caso('cupom de produtos selecionados sem o link da lista: nao posta', sel.acao !== 'postar', sel);
  const sep = await garimpar({ canais: { canalum: pagina(post('canalum/34', min(5), '🔥 Cupom Mercado Livre\n\n▪️ 35% OFF acima de R$ 99, Limite de R$ 50 OFF\n\n🎯 Usem o cupom: TESTESEPARADO\n\n🛒 https://meli.la/c3')) }, agora: AGORA, cfg: CFG, mem: memNova(), rede });
  caso('cupom com o codigo em linha separada: o codigo vai no post', sep.acao === 'postar' && /TESTESEPARADO/.test(sep.texto) && /35% OFF/.test(sep.texto), sep);
  const mem2 = memNova(); mem2.cupons = 6;
  const r2 = await garimpar({ canais: { canalum: pagina(cup) }, agora: AGORA, cfg: CFG, mem: mem2, rede });
  caso('limite de cupons do dia: nao posta cupom', r2.acao === 'nada');
  const r3 = await garimpar({ canais: { canalum: pagina(post('canalum/31', min(5), '🔥 Cupom Amazon\n\n🎟 Use o cupom: CANALUM10 em tudo\n\nhttps://amzn.to/aaa')) }, agora: AGORA, cfg: CFG, mem: memNova(), rede });
  caso('cupom com o nome do canal (pessoal): nao posta', r3.acao === 'nada' && r3.tentou.some(x => x[1] === 'cupom_do_canal'), r3);
  const r4 = await garimpar({ canais: { canalum: pagina(post('canalum/32', min(5), '🚨 Cupom Magalu APP\n\n🎟 15% OFF em compras de até R$500 - TESTE15\n\n✅ Resgate aqui:\nhttps://divulgador.magalu.com/Xyz')) }, agora: AGORA, cfg: CFG, mem: memNova(), rede });
  caso('cupom Magalu: sai com o link da SUA loja', r4.acao === 'postar' && r4.texto.includes('/magazineminhaloja/') && /CUPOM MAGALU/.test(r4.texto), r4);
}
{
  const muitos = Array.from({ length: 12 }, (_, i) => post(`canalum/4${i}`, min(5 + i), `Produto ML ${i}\n\n🔥 Por: R$ 9\n\n🛒 Link: https://meli.la/x${i}`));
  const r = await garimpar({ canais: { canalum: pagina(...muitos) }, agora: AGORA, cfg: CFG, mem: memNova(), rede });
  caso('no maximo 8 tentativas por rodada (nao martela os sites)', r.acao === 'nada' && r.tentou.length === 8, r.tentou.length);
}

console.log('\n=== Nome errado e produto repetido (14/10) ===');
caso('linha de pagamento nao e nome', nomeFraco('[em até 6x sem juros]') && nomeFraco('Por R$ 99 no Pix') && !nomeFraco('Teclado Mecânico Gamer Redragon'));
caso('primeira palavra: o que e o produto', primeiraPalavra('Creatina Monohidratada Pura 300g') === 'creatina' && primeiraPalavra('Kit com 6 Cuecas Boxer') === 'cuecas');
{
  const ofertas = [
    { nome: 'Creatina Pura 300g Teste', preco: 30, desconto: 50, comissao: 20, foto: 'f', link: 'https://s.shopee.com.br/a', chave: 'shopee:1.1' },
    { nome: 'Fone Bluetooth Teste', preco: 50, desconto: 40, comissao: 10, foto: 'f', link: 'https://s.shopee.com.br/b', chave: 'shopee:2.2' },
  ];
  const r = await garimpar({ canais: {}, shopee: ofertas, agora: AGORA, cfg: { ...CFG, shopee: true }, mem: { ...memNova(), postados: 2, recentes: ['creatina'] }, rede });
  caso('Shopee: pula creatina se acabou de sair creatina', r.acao === 'postar' && r.chave === 'shopee:2.2', r);
}
{
  const PAG = '<span class="apex-pricetopay-value"><span class="a-offscreen">R$297,50</span></span><span id="productTitle">Cadeira Gamer Teste Reclinavel Preta</span> "hiRes":"https://m.media-amazon.com/images/I/x.jpg"';
  const ruim = { canalum: pagina(post('canalum/91', min(5), '🏽 [em até 6x sem juros]\n\n🔥 Por R$ 297,50 no Pix\n\n🛒 Link: https://amzn.to/aaa')) };
  const r = await garimpar({ canais: ruim, agora: AGORA, cfg: CFG, mem: memNova(), rede: { ...rede, pagina: async () => PAG } });
  caso('nome lixo do canal: usa o titulo da Amazon', r.acao === 'postar' && r.titulo === 'Cadeira Gamer Teste Reclinavel Preta' && !r.texto.includes('sem juros]'), r);
}

console.log('\n=== Travas de qualidade (16/10) ===');
{
  const PAG = (titulo, preco = '199,90') => `<span class="apex-pricetopay-value"><span class="a-offscreen">R$${preco}</span></span><span id="productTitle">${titulo}</span> "hiRes":"https://m.media-amazon.com/images/I/y.jpg"`;
  const pAmz = (txt) => ({ canalum: pagina(post('canalum/95', min(5), txt + '\n\n🛒 Link: https://amzn.to/aaa')) });
  const outro = await garimpar({ canais: pAmz('Fritadeira Air Fryer Teste 4L\n\n🔥 Por R$ 199,90'), agora: AGORA, cfg: CFG, mem: memNova(), rede: { ...rede, pagina: async () => PAG('Tênis Corrida Masculino Teste Azul') } });
  caso('link com outro produto (air fryer no texto, tenis na loja): nao posta', outro.acao !== 'postar' && JSON.stringify(outro.tentou).includes('produto_diferente_do_post'), outro);
  const kit = await garimpar({ canais: pAmz('Kit 3 Cuecas Boxer Teste Algodao\n\n🔥 Por R$ 199,90'), agora: AGORA, cfg: CFG, mem: memNova(), rede: { ...rede, pagina: async () => PAG('Cueca Boxer Teste Algodao Preta') } });
  caso('kit 3 no texto, 1 unidade na loja: nao posta', kit.acao !== 'postar' && JSON.stringify(kit.tentou).includes('produto_diferente_do_post'), kit);
  // 25/11: saiu "10x Salgadinho Cheetos" por R$15,99 e o link da Amazon era de 1 pacote.
  const dez = await garimpar({ canais: pAmz('10x Salgadinho de Milho Teste, Onda Requeijao, 250g\n\n🔥 Por R$ 199,90'), agora: AGORA, cfg: CFG, mem: memNova(), rede: { ...rede, pagina: async () => PAG('Salgadinho de Milho Teste, Onda Requeijao, 250g') } });
  caso('"10x" no texto, 1 pacote na loja: nao posta', dez.acao !== 'postar' && JSON.stringify(dez.tentou).includes('produto_diferente_do_post'), dez);
  const ok = await garimpar({ canais: pAmz('Fritadeira Air Fryer Teste 4L\n\n🔥 Por R$ 199,90'), agora: AGORA, cfg: CFG, mem: memNova(), rede: { ...rede, pagina: async () => PAG('Fritadeira Elétrica Air Fryer Teste 4L Preta 1500W') } });
  caso('mesmo produto com titulo maior na loja: posta, com o nome do post', ok.acao === 'postar' && ok.titulo === 'Fritadeira Air Fryer Teste 4L', ok);

  const CML = { ...CFG, mlEtiqueta: 'minhaetiqueta', mlTool: '12345678' };
  const LINK = 'https://produto.mercadolivre.com.br/MLB-1234567890-chaleira-teste-_JM';
  const pml = (m) => ({ canalum: pagina(post('canalum/96', min(m), 'Chaleira Eletrica Teste 1,8L\n\n🔥 Por R$ 89\n\n🛒 Link: ' + LINK, 'https://cdn1.telesco.pe/file/f96')) });
  const redeML = { ...rede, abrir: async (u) => u };
  const velho = await garimpar({ canais: pml(45), agora: AGORA, cfg: CML, mem: memNova(), rede: redeML });
  caso('ML sem como conferir e post de 45 min: nao posta', velho.acao !== 'postar' && JSON.stringify(velho.tentou).includes('ml_sem_conferir_antigo'), velho);
  const novo = await garimpar({ canais: pml(10), agora: AGORA, cfg: CML, mem: memNova(), rede: redeML });
  caso('ML sem como conferir e post de 10 min: posta', novo.acao === 'postar' && /MLB-1234567890/.test(novo.link), novo);

  caso('De crivel: 50% sim, 80% nao', deCrivel(50, 100) && !deCrivel(20, 100));
  const inflado = await garimpar({ canais: { canalum: pagina(post('canalum/97', min(5), 'Chaleira Eletrica Teste 1,8L\n\n🔥 De R$ 499 por R$ 89\n\n🛒 Link: ' + LINK, 'https://cdn1.telesco.pe/file/f97')) }, agora: AGORA, cfg: CML, mem: memNova(), rede: redeML });
  caso('De do canal com 82% OFF sem loja para conferir: sai so o Por', inflado.acao === 'postar' && /Por R\$89/.test(inflado.texto) && !/De R\$499/.test(inflado.texto), inflado.texto);
  const infLoja = conferirPreco({ preco: 100, precoAntes: 900, cupons: [] }, { preco: 100 });
  caso('De do canal exagerado com loja sem De: sai', infLoja.ok && infLoja.campos.precoAntes === null, infLoja);

  const mem = memNova();
  await garimpar({ canais: pml(45), agora: AGORA, cfg: CML, mem, rede: redeML });
  mem.resumo.lojas = { amazon: 3, shopee: 5, ml: 2 };
  const txt = textoResumo(mem, AGORA);
  caso('resumo: postados por loja e descartes com o motivo', /Postados: 10/.test(txt) && /Shopee: 5/.test(txt) && /ML sem como conferir e post antigo: 1/.test(txt), txt);
  const NOITE = new Date('2026-10-07T01:10:00Z');   // 22h10 em SP
  caso('resumo: so depois das 22h e uma vez por dia', !horaDoResumo(mem, AGORA, CFG) && horaDoResumo(mem, NOITE, CFG) && !horaDoResumo({ ...mem, resumoDia: '2026-10-06' }, NOITE, CFG));
}

console.log('\n=== Painel do resumo: ofertas mais clicadas e Shopee (17/10; grupo e anúncios no relatório do fluxo 05 desde 17/11) ===');
{
  const D1 = new Date('2026-10-06T01:10:00Z'), D2 = new Date('2026-10-07T01:10:00Z');   // 05/10 e 06/10, 22h10 em SP
  const mem = { resumo: { lojas: { amazon: 2 }, descartes: {} }, titulos: { 'https://www.mercadolivre.com.br/p/MLB1': 'Sorveteira Teste' } };
  guardarPainel(mem, D1, { membros: 100, cliques: { grupo: { status: 2 }, top: [{ url: 'https://www.mercadolivre.com.br/p/MLB1', cliques: 5 }] }, shopee: null });
  const x = guardarPainel(mem, D2, { membros: 109, cliques: { grupo: { status: 7, indicacao: 3 }, top: [{ url: 'https://www.mercadolivre.com.br/p/MLB1', cliques: 25 }, { url: 'https://www.mercadolivre.com.br/p/MLB2', cliques: 4 }] },
    shopee: { pedidos: 2, valor: 80.5, comissao: 6.1 } });
  caso('ofertas mais clicadas no dia, pelo nome', x.topOfertas[0].titulo === 'Sorveteira Teste' && x.topOfertas[0].cliques === 20 && x.topOfertas[1].cliques === 4, x.topOfertas);
  const t = textoResumo(mem, D2, x);
  caso('resumo com o painel: mais clicadas e Shopee', /Sorveteira Teste: 20/.test(t) && /2 pedidos, R\$ 80,50 em compras, comissão estimada R\$ 6,10/.test(t), t);
  caso('grupo e anúncios não saem mais no resumo (vão no relatório do dia, fluxo 05)', !/Membros|Cliques no convite|Anúncios|Custo por membro/.test(t), t);
  caso('sem painel: resumo como antes', !/Mais clicadas|Shopee hoje/.test(textoResumo(mem, D2)));
  caso('uma foto por dia (rodar de novo no mesmo dia troca a foto)', (guardarPainel(mem, D2, { membros: 110, cliques: null, shopee: null }), mem.historico.filter(h => h.dia === '2026-10-06').length === 1 && mem.historico.length === 2));
  const primeiro = guardarPainel({}, D2, { membros: 14, cliques: { grupo: { status: 1 }, top: [] }, shopee: { pedidos: 0, valor: 0, comissao: 0 } });
  const tp = textoResumo({ resumo: { lojas: {}, descartes: {} } }, D2, primeiro);
  caso('primeiro dia: Shopee sem venda', /Nenhuma venda/.test(tp) && !/Mais clicadas/.test(tp), tp);
  caso('somar vendas da Shopee', JSON.stringify(somarVendasShopee([{ estimatedTotalCommission: '3.5', orders: [{ items: [{ actualAmount: '20' }, { actualAmount: '10.5' }] }] }, { totalCommission: '1', orders: [{ items: [{ actualAmount: '9.99' }] }] }])) === JSON.stringify({ pedidos: 2, valor: 40.49, comissao: 4.5 }));
  const falha = await coletarPainel({ membrosDoGrupo: async () => { throw new Error('x'); }, cliques: async () => ({ grupo: {}, top: [] }), shopeeVendas: async () => null }, ['g1'], D2);
  caso('coletar: o que falha fica de fora', falha.membros === null && falha.cliques && falha.shopee === null, falha);
  const dois = await coletarPainel({ membrosDoGrupo: async (g) => (g === 'g1' ? 10 : 5), cliques: async () => null, shopeeVendas: async (ini, fim) => ({ ini, fim }) }, ['g1', 'g2'], D2);
  caso('coletar: soma os grupos e pede a Shopee desde o dia 1º do mês em SP (15/11)', dois.membros === 15 && dois.shopee.ini === Date.parse('2026-10-01T03:00:00Z') / 1000, dois);
  caso('coletar: não lê mais os anúncios (o relatório do fluxo 05 lê)', !('anuncios' in dois));
  // A lista de membros (27/10) fica guardada só para as boas-vindas das 19h, sem telefone.
  const tel = (n) => Array.from({ length: n }, (_, k) => '5500000000' + String(k).padStart(3, '0'));
  const lista = await coletarPainel({ membrosDoGrupo: async () => tel(5), cliques: async () => null, shopeeVendas: async () => null }, ['g1'], D2);
  caso('coletar: lista vira contagem e resumos', lista.membros === 5 && lista.ids.length === 5 && lista.ids.every(x => /^[0-9a-f]{12}$/.test(x)), lista);
  caso('coletar: telefone nao fica guardado', !JSON.stringify(lista).includes('5500000000'));
  const me = { membrosAntes: { dia: '2026-10-01', ids: ['velho'] } };
  guardarPainel(me, D2, { membros: 5, ids: tel(5).map(idDoMembro), cliques: null, shopee: null });
  caso('guarda a lista de hoje para as boas-vindas das 19h', me.membrosIds.dia === '2026-10-06' && me.membrosIds.ids.length === 5 && !me.membrosAntes, me);
  caso('memoria so guarda resumos', !JSON.stringify(me).includes('55000'));
}

console.log('\n=== Conferir preco com a loja (16/10) ===');
{
  const sem = conferirPreco({ preco: 90, cupons: [] }, { preco: 100 });
  caso('canal 10% mais barato sem cupom: nao posta', !sem.ok && sem.motivo === 'preco_diferente_da_loja');
  const com = conferirPreco({ preco: 90, cupons: ['DESC10'] }, { preco: 100 });
  caso('canal mais barato com cupom: preco com cupom e mostra o sem cupom', com.ok && com.campos.semCupom === 100 && com.campos.preco === undefined);
  const igual = conferirPreco({ preco: 99.9, pagamento: 'no Pix', cupons: [] }, { preco: 99.42, precoDe: 150 });
  caso('quase igual: vale o preco da loja, sem a forma de pagamento do canal', igual.ok && igual.campos.preco === 99.42 && igual.campos.pagamento === null && igual.campos.precoAntes === 150);
  const subiu = conferirPreco({ preco: 80, cupons: [] }, { preco: 75 });
  caso('loja mais barata que o canal: vale o da loja', subiu.ok && subiu.campos.preco === 75);
  caso('sem preco da loja: segue como o canal', conferirPreco({ preco: 50 }, null).ok);
  const txt = legendaAchado({ nome: 'Fone Teste Bluetooth', preco: 90, semCupom: 100, cupons: ['DESC10'], link: 'L', chamada: 'X TESTE CHAMADA' });
  caso('legenda com cupom mostra o preco sem cupom', txt.includes('Por R$90') && txt.includes('Sem cupom: R$100') && txt.includes('Use o cupom `DESC10`'), txt);
}

console.log('\n=== Mercado Livre de catalogo pela API (16/10) ===');
{
  const prod = { id: 'MLB12345678', name: 'Air Fryer Teste 4L', pictures: [{ url: 'http://http2.mlstatic.com/teste.jpg' }], buy_box_winner: null };
  const l = lerProdutoML(prod, [{ price: 340, original_price: 500 }, { price: 299.9, original_price: 450 }, { price: 0 }]);
  caso('sem buy box: o vendedor mais barato, com o preco antigo dele e foto https', l.preco === 299.9 && l.precoDe === 450 && l.foto === 'https://http2.mlstatic.com/teste.jpg' && l.aberta, l);
  const bb = lerProdutoML({ ...prod, buy_box_winner: { price: 310, original_price: 300 } }, []);
  caso('com buy box: o preco dele; "de" menor que o preco nao vale', bb.preco === 310 && bb.precoDe === null, bb);
  caso('sem vendedor: aberta sem preco (descarta)', lerProdutoML(prod, []).preco === null);
  const CML = { ...CFG, mlEtiqueta: 'minhaetiqueta', mlTool: '12345678' };
  const LINK = 'https://www.mercadolivre.com.br/air-fryer-teste/p/MLB12345678';
  const pedidos = [];
  const redeML = { ...rede, abrir: async (u) => u, mlCatalogo: async (id) => { pedidos.push(id); return { nome: 'Air Fryer Teste 4L Oficial', foto: 'https://http2.mlstatic.com/oficial.jpg', preco: 299.9, precoDe: 450, aberta: true }; } };
  const barato = await garimpar({ canais: { canalum: pagina(post('canalum/71', min(5), 'Air Fryer Teste 4L\n\n🔥 Por: R$ 199\n\n🛒 Link: ' + LINK, 'https://cdn1.telesco.pe/file/f71')) }, agora: AGORA, cfg: CML, mem: memNova(), rede: redeML });
  caso('canal bem mais barato que o ML sem cupom: nao posta', barato.acao !== 'postar' && JSON.stringify(barato.tentou).includes('preco_diferente_da_loja'), barato);
  const certo = await garimpar({ canais: { canalum: pagina(post('canalum/72', min(5), 'Air Fryer Teste 4L\n\n🔥 Por: R$ 305 no Pix\n\n🛒 Link: ' + LINK, 'https://cdn1.telesco.pe/file/f72')) }, agora: AGORA, cfg: CML, mem: memNova(), rede: redeML });
  caso('ML confere: preco da API, De/Por e foto oficial', certo.acao === 'postar' && pedidos.includes('MLB12345678') && certo.preco_loja === 299.9
    && /De R\$450 por R\$299,90/.test(certo.texto) && certo.imagem === 'https://http2.mlstatic.com/oficial.jpg', certo);
  // 21/10: foto de ambiente da galeria oficial do ML, escolhida pela IA; na duvida, a principal
  const g = lerProdutoML({ ...prod, pictures: [{ url: 'http://x/1.jpg' }, { url: 'https://x/2.jpg' }, { url: 'https://x/3.jpg' }] }, [{ price: 10 }]);
  caso('le a galeria do ML (https, a principal primeiro)', g.foto === 'https://x/1.jpg' && g.fotos.length === 3 && g.fotos[0] === g.foto, g);
  caso('resposta da IA: numero valido ou 0', escolhaDaGaleria('2', 4) === 2 && escolhaDaGaleria('Foto 3.', 4) === 3 && escolhaDaGaleria('0', 4) === 0 && escolhaDaGaleria('9', 4) === 0 && escolhaDaGaleria('nenhuma', 4) === 0);
  const pg = pedidoGaleria(['https://x/2.jpg', 'https://x/3.jpg']);
  caso('pedido leva todas as fotos e proibe fundo branco e texto', pg.messages[0].content.length === 3 && /fundo branco/.test(pg.messages[0].content[0].text) && /texto/.test(pg.messages[0].content[0].text));
  const GAL = ['https://http2.mlstatic.com/oficial.jpg', 'https://http2.mlstatic.com/branco.jpg', 'https://http2.mlstatic.com/sala.jpg'];
  const redeG = (escolher) => ({ ...redeML, escolherFoto: escolher, mlCatalogo: async () => ({ nome: 'Air Fryer Teste 4L Oficial', foto: GAL[0], fotos: GAL, preco: 299.9, precoDe: 450, aberta: true }) });
  const pc = (id) => ({ canalum: pagina(post('canalum/' + id, min(5), 'Air Fryer Teste 4L\n\n🔥 Por: R$ 305 no Pix\n\n🛒 Link: ' + LINK, 'https://cdn1.telesco.pe/file/f' + id)) });
  let viu = null;
  const amb = await garimpar({ canais: pc(73), agora: AGORA, cfg: CML, mem: memNova(), rede: redeG(async (u) => { viu = u; return 2; }) });
  caso('galeria: usa a foto de ambiente que a IA escolheu (so entre as outras fotos da loja)', amb.acao === 'postar' && amb.imagem === GAL[2] && viu.length === 2 && !viu.includes(GAL[0]), { img: amb.imagem, viu });
  const nenhuma = await garimpar({ canais: pc(74), agora: AGORA, cfg: CML, mem: memNova(), rede: redeG(async () => 0) });
  caso('galeria: IA diz nenhuma, fica a principal', nenhuma.imagem === GAL[0], nenhuma.imagem);
  const erro = await garimpar({ canais: pc(75), agora: AGORA, cfg: CML, mem: memNova(), rede: redeG(async () => { throw new Error('openrouter fora'); }) });
  caso('galeria: IA fora do ar, fica a principal e posta igual', erro.acao === 'postar' && erro.imagem === GAL[0], erro.imagem);
}

console.log('\n=== ML de catalogo com a API sem mostrar o preco, e descartes por loja (23/12) ===');
{
  // Rede de verdade (redeN8n) com respostas falsas: o que muda é o que a API do ML responde.
  const PROD = { id: 'MLB12345678', name: 'Air Fryer Teste 4L Oficial', pictures: [{ url: 'http://http2.mlstatic.com/api.jpg' }], buy_box_winner: null };
  const api = (vendedores, prod = PROD, stProd = 200) => redeN8n({ httpRequest: async (o) => {
    if (/ml-token/.test(o.url)) return { token: 'teste' };
    if (/\/items\?/.test(o.url)) { if (vendedores === 'caiu') throw new Error('timeout'); return vendedores; }
    if (/\/products\/MLB\d+$/.test(o.url)) return { statusCode: stProd, body: JSON.stringify(prod) };
    throw new Error('nao previsto: ' + o.url);
  } }, { ML_SECRET: 'teste', ML_TOKEN_URL: 'https://n8n.example/ml-token' });
  const NEGADO = { statusCode: 403, body: '{"message":"At least one policy returned UNAUTHORIZED."}' };
  const VAZIO = { statusCode: 200, body: '{"results":[]}' };
  const COM = { statusCode: 200, body: '{"results":[{"price":299.9,"original_price":450}]}' };
  const ler = (...a) => api(...a).mlCatalogo('MLB12345678');

  const neg = await ler(NEGADO), vaz = await ler(VAZIO), com = await ler(COM);
  caso('vendedores com 403: precoOculto, com o nome e a foto da API', neg.precoOculto === true && neg.preco === null && neg.aberta && neg.nome === PROD.name && neg.foto === 'https://http2.mlstatic.com/api.jpg', neg);
  caso('vendedores com 200 e lista vazia: sem precoOculto (nao tem vendedor)', vaz.preco === null && vaz.aberta && !('precoOculto' in vaz), vaz);
  const sem = await ler({ statusCode: 404, body: '{"message":"No winners found"}' });
  caso('vendedores com 404: produto sem vendedor, sem precoOculto', sem.preco === null && sem.aberta && !('precoOculto' in sem), sem);
  caso('vendedores com preco: retorno igual ao de antes', com.preco === 299.9 && com.precoDe === 450 && !('precoOculto' in com), com);
  caso('chamada dos vendedores caiu ou veio sem lista: precoOculto', (await ler('caiu')).precoOculto === true && (await ler({ statusCode: 200, body: '{}' })).precoOculto === true);
  const bb = await ler('caiu', { ...PROD, buy_box_winner: { price: 310 } });
  caso('com buy box: nem pergunta os vendedores', bb.preco === 310 && !('precoOculto' in bb), bb);

  const CML = { ...CFG, mlEtiqueta: 'minhaetiqueta', mlTool: '12345678' };
  const URLP = 'www.mercadolivre.com.br/air-fryer-teste/p/MLB12345678';
  const VIT = '<html><head><meta property="og:image" content="https://http2.mlstatic.com/cartao.webp"/></head><body>'
    + `<a href="https://${URLP}?x=1#c_id=/home/card-featured/element">x</a><script>{"unique_id":"u","metadata":{"id":"MLB777777777","product_id":"MLB12345678","url":"${URLP}"},"components":[{"type":"title","title":{"text":"Air Fryer Teste 4L Preta"}},{"type":"price","price":{"previous_price":{"value":500},"current_price":{"value":289.9}}}]}</script></body></html>`;
  const redeDe = (r, vitrine = VIT) => ({ ...rede, mlCatalogo: r.mlCatalogo,
    abrir: async (u) => (u === 'https://meli.la/af' ? 'https://www.mercadolivre.com.br/social/outrocanal?matt_word=outro&matt_tool=999' : u),
    pagina: async (u) => (/social\/outrocanal/.test(u) ? vitrine : '') });
  const pAF = (id, { por = 295, m = 45, nome = 'Air Fryer Teste 4L', link = 'https://meli.la/af' } = {}) => ({ canalum: pagina(post('canalum/' + id, min(m), `${nome}\n\n🔥 Por: R$ ${por}\n\n🛒 Link: ${link}`, 'https://cdn1.telesco.pe/file/f' + id)) });
  const vai = async (r, opc, vitrine) => { const mem = memNova(); return { mem, r: await garimpar({ canais: pAF(200, opc), agora: AGORA, cfg: CML, mem, rede: redeDe(r, vitrine) }) }; };
  const so = (x, motivo) => x.r.acao === 'nada' && x.r.tentou.length === 1 && x.r.tentou[0][1] === motivo;
  const DIRETO = { link: 'https://' + URLP };

  let x = await vai(api(NEGADO));
  caso('catalogo, API sem preco, cartao com preco: posta com o preco e o "De" do cartao', x.r.acao === 'postar' && x.r.preco_loja === 289.9 && /De R\$500 por R\$289,90/.test(x.r.texto) && /\/p\/MLB12345678\?matt_word=minhaetiqueta/.test(x.r.link), x.r);
  caso('e com a foto da API, nao a do cartao', x.r.imagem === 'https://http2.mlstatic.com/api.jpg', x.r.imagem);
  x = await vai(api(NEGADO, { ...PROD, name: '', pictures: [] }));
  caso('API sem nome e sem foto: usa os do cartao', x.r.acao === 'postar' && x.r.imagem === 'https://http2.mlstatic.com/cartao.webp', x.r);
  x = await vai(api(NEGADO, PROD, 500));
  caso('API do produto fora do ar: vale o cartao (antes virava "sem como conferir")', x.r.acao === 'postar' && x.r.preco_loja === 289.9, x.r);
  x = await vai(api(NEGADO), { por: 199 });
  caso('preco do cartao tambem confere o canal: canal bem mais barato sem cupom nao posta', so(x, 'preco_diferente_da_loja'), x.r);
  x = await vai(api(NEGADO, { ...PROD, name: 'Tenis Corrida Masculino Azul' }));
  caso('nome da API de outro produto: nao posta, mesmo com preco no cartao', so(x, 'produto_diferente_do_post'), x.r);
  x = await vai(api(NEGADO), { ...DIRETO, m: 5 });
  caso('catalogo sem cartao e API sem preco: motivo proprio, mesmo com post de 5 min', so(x, 'ml_catalogo_sem_preco') && !x.mem.resumo.descartes.sem_preco_na_loja, x.r);
  caso('motivo novo com nome no resumo da noite', /Mercado Livre não mostrou o preço para conferir: 1/.test(textoResumo(x.mem, AGORA)), textoResumo(x.mem, AGORA));
  x = await vai(api(VAZIO));
  caso('produto sem vendedor: descarta como hoje, mesmo com preco no cartao', so(x, 'sem_preco_na_loja'), x.r);
  x = await vai(api({ statusCode: 404, body: '{}' }));
  caso('404 nos vendedores: descarta como hoje, mesmo com preco no cartao', so(x, 'sem_preco_na_loja'), x.r);
  x = await vai(api(COM), { por: 305 });
  caso('API com preco: vale o da API, nao o do cartao', x.r.acao === 'postar' && x.r.preco_loja === 299.9 && /De R\$450 por R\$299,90/.test(x.r.texto), x.r);
  x = await vai(api(NEGADO, PROD, 500), { ...DIRETO, m: 45 });
  caso('API do produto fora do ar e sem cartao: regra dos 30 min como hoje', so(x, 'ml_sem_conferir_antigo'), x.r);

  // Descartes por loja
  const mem = memNova();
  const varios = { canalum: pagina(
    post('canalum/301', min(5), 'Air Fryer Teste 4L\n\n🔥 Por: R$ 295\n\n🛒 Link: https://' + URLP, 'https://f/1'),
    post('canalum/302', min(6), 'Monitor Teste 25 144hz\n\n🔥 Por: R$ 458\n\n🛒 Link: https://amzn.to/aaa', 'https://f/2'),
    post('canalum/303', min(7), 'Pistola Teste Airsoft Municao\n\n🔥 Por: R$ 99\n\n🛒 Link: https://exemplo.com/x', 'https://f/3')) };
  const rv = await garimpar({ canais: varios, agora: AGORA, cfg: { ...CML, proibido: ['airsoft'] }, mem,
    rede: { ...redeDe(api(NEGADO)), abrir: rede.abrir, pagina: async () => '<html><body><span id="productTitle">Monitor Teste 25 144hz</span></body></html>' } });
  const pl = mem.resumo.descartesPorLoja;
  caso('descartes por loja: ml, amazon e link que nao diz a loja', rv.acao === 'nada' && JSON.stringify(pl.ml) === '{"ml_catalogo_sem_preco":1}' && JSON.stringify(pl.amazon) === '{"sem_preco_na_loja":1}' && JSON.stringify(pl.sem_loja) === '{"proibido":1}', { pl, t: rv.tentou });
  const soma = {};
  for (const l of Object.values(pl)) for (const [k, v] of Object.entries(l)) soma[k] = (soma[k] || 0) + v;
  caso('formato antigo igual: descartes soma o mesmo e tentou continua [id, motivo]', Object.entries(mem.resumo.descartes).every(([k, v]) => soma[k] === v) && Object.keys(soma).length === Object.keys(mem.resumo.descartes).length && rv.tentou.every(l => l.length === 2), { soma, d: mem.resumo.descartes });
  const u = mem.ultimosDescartes.find(d => d.id === 'canalum/301');
  caso('ultimos descartes: loja, chave, nome e motivo', u && u.loja === 'ml' && u.chave === 'ml:12345678' && u.nome === 'Air Fryer Teste 4L' && u.motivo === 'ml_catalogo_sem_preco' && u.quando === AGORA.getTime(), u);
  caso('ultimos descartes nao guardam endereco nem etiqueta', !/https?:|matt_|minhaetiqueta|tag=/.test(JSON.stringify(mem.ultimosDescartes)));
  for (let i = 0; i < 40; i++) anotarDescarte(mem, { quando: i, id: 'x/' + i, motivo: 'repetido', loja: 'shopee', chave: 'shopee:1.' + i, nome: 'N'.repeat(200) });
  caso('memoria: so os 30 mais recentes, nome curto', mem.ultimosDescartes.length === 30 && mem.ultimosDescartes[29].id === 'x/39' && mem.ultimosDescartes[29].nome.length === 60 && pl.shopee.repetido === 40);
  arrumarMemoria(mem, new Date(AGORA.getTime() + 864e5));
  caso('dia novo: a conta por loja zera junto com a do resumo', !mem.resumo.descartesPorLoja && Object.keys(mem.resumo.descartes).length === 0, mem.resumo);

  // No nó, como vai para o n8n: os descartes saem na rodada que posta e na que não acha nada.
  const cod = pegarCodigo('03-garimpo.json', 'Garimpa');
  const naRodada = async (...posts) => (await rodar(cod, { env: { AMAZON_TAG: 'minha-20', GRUPO_OFERTAS: '120363000000000002-group', GARIMPO_CANAIS: 'canalum' }, memoria: {}, agora: AGORA, http: [
    { quando: /t\.me\/s\/canalum/, responde: { statusCode: 200, body: pagina(...posts) } },
    { quando: /amazon\.com\.br\/deals/, responde: { statusCode: 200, body: '<html></html>' } },
    { quando: /amzn\.to\/aaa/, responde: { statusCode: 301, headers: { location: 'https://www.amazon.com.br/dp/B0AAAAAAAA?tag=outro-20' } } }] })).saida[0].json;
  const ruim = post('canalum/310', min(3), 'Monitor Gamer Outro 27 165hz\n\n🔥 Por: R$ 700\n🎯 Use o cupom: CANALUM10\n\n🛒 Link: https://meli.la/x', 'https://f/4');
  const nada = await naRodada(ruim), postou = await naRodada(ruim, post('canalum/311', min(5), P1, 'https://cdn1.telesco.pe/file/f9'));
  caso('no: rodada sem oferta mostra os descartes por loja, e tentou igual', nada.postar === false && nada.tentou[0].length === 2 && nada.descartes_por_loja.ml.cupom_do_canal === 1 && nada.ultimos_descartes.length === 1, nada);
  caso('no: rodada que posta tambem mostra', postou.acao === 'postar' && postou.chave === 'amazon:B0AAAAAAAA' && postou.descartes_por_loja.ml.cupom_do_canal === 1, postou);
}

console.log('\n=== Propaganda do canal e Amazon que nao e produto (21/10) ===');
{
  const pub = post('canalum/90', min(5), '#publi · você me paga um café sem custo extra!\n\nPor R$ 194,92 no Pix\nFrete grátis\n\n🛒 https://www.amazon.com.br/gp/goldbox?tag=outro-20', 'https://cdn1.telesco.pe/file/f90');
  const r = await garimpar({ canais: { canalum: pagina(pub) }, agora: AGORA, cfg: CFG, mem: memNova(), rede });
  caso('#publi com link /gp/goldbox: nao posta, motivo no resumo', r.acao !== 'postar' && JSON.stringify(r.tentou).includes('amazon_sem_produto'), r);
  caso('desconto, "Mais na Amazon" e "Vendido por" em linha solta nao sao nome; "100% Whey" e',
    ['33% de desconto', 'Até 50% OFF', '10 % desconto', 'Mais na Amazon', 'Vendido por Loja Oficial no ML', 'Vendido e entregue por Loja X'].every(nomeFraco)
    && !['100% Whey Protein Concentrado 900g', 'Creme 50% Ureia Hidratante', 'Mais Leite Integral em Pó 400g'].some(nomeFraco));
  {
    // formato do canal em 23/12/2026: chamada, "De", "Por" e o desconto sozinho numa linha
    const post = (chamada) => lerPost(`💥 ${chamada}\n\n❌ De: R$99,00\n✅ Por: R$54,00\n🔻 45% de desconto\n\n🏪 Loja: #MercadoLivre\n\n🔗 PEGAR OFERTA: 👇\nhttps://meli.la/2AbCdEf\n\nVendido por Loja Oficial no ML\nMais na Amazon`);
    caso('desconto sozinho na linha: fica sem nome (vale o da loja), com preco e link certos',
      ['Chinelo Marca Teste Masculino - R$54,99', 'PRESENTE PRO SEU PAI'].every(c => { const l = post(c); return l.nome === '' && l.preco === 54 && l.precoAntes === 99 && l.link === 'https://meli.la/2AbCdEf'; }));
  }
  caso('"#publi ... cafe" nao e nome de produto', nomeFraco('#publi · você me paga um café sem custo extra!') && !nomeFraco('Cafeteira Expresso Oster Teste'));
}

console.log('\n=== Cupom da Amazon na pagina (16/10) ===');
{
  // Recorte do HTML real (B0DHWFBYVC, 16/10), com o texto escondido que repete o codigo.
  const bloco = (miolo) => `<div id="apex_desktop"></div><div id="promoPriceBlockMessage_feature_div" class="celwidget" data-feature-name="promoPriceBlockMessage" data-csa-c-slot-id="promoPriceBlockMessage_feature_div" data-csa-c-asin="B0TESTE001"> <div> ${miolo} </div></div><div id="availability_feature_div"><span>Em estoque. Cupom de 50% em outro produto</span></div>`;
  const codigo = bloco('<span class="a-size-small">Faça login para resgatar. </span><span>R$20 off. Insira o c&oacute;digo COMPRANOAPP na finaliza&ccedil;&atilde;o.</span> <a data-selector="cxcwPopoverLink" href="#">Termos</a> <span id="doneMessagepctch1" class="aok-hidden">&nbsp;off. O cupom de desconto COMPRANOAPP foi salvo na sua conta.</span>');
  const c1 = lerCupomAmazon(codigo, 829);
  caso('codigo: le COMPRANOAPP, R$20 off e o preco com cupom', c1 && c1.codigo === 'COMPRANOAPP' && c1.desconto === 20 && c1.precoCom === 809, c1);
  const real = lerCupomAmazon(bloco('<span>Faça login para resgatar. </span><span>R$20 off. Insira o c&oacute;digo COMPRANOAPP na finaliza&ccedil;&atilde;o da compra. V&aacute;lido na sua primeira compra na Amazon, pelo App</span>'), 829);
  caso('texto real de 16/10: primeira compra pelo app e restrito', real && real.restrito && real.app && real.codigo === 'COMPRANOAPP', real);
  const pa = conferirPreco({ preco: 829, cupons: [] }, { preco: 829, cupom: real });
  caso('cupom de primeira compra: preco normal e o cupom vira aviso', pa.ok && pa.campos.preco === 829 && !pa.campos.semCupom && /Primeira compra no app\? Cupom COMPRANOAPP d. mais R\$20 off/.test(pa.campos.avisos.join()), pa);
  const pb = conferirPreco({ preco: 809, cupons: [] }, { preco: 829, cupom: real });
  caso('canal com o preco de primeira compra: sai o preco normal (829), com o aviso', pb.ok && pb.campos.preco === 829 && pb.campos.avisos.length === 1, pb);
  const c2 = lerCupomAmazon(bloco('<span>Aplicar cupom de 10%</span> <span>Termos</span>'), 250);
  caso('cupom de marcar: 10% de R$250 = R$225, sem codigo', c2 && !c2.codigo && c2.precoCom === 225 && c2.texto === '10%', c2);
  caso('pedido minimo acima do preco: nao vale', lerCupomAmazon(bloco('<span>Economize R$ 30 com cupom em compras acima de R$ 300</span>'), 199) === null);
  caso('bloco sem cupom (Amazon Music gratis): nada', lerCupomAmazon(bloco('Oferta 90 dias de Amazon Music grátis incluso'), 2999) === null);
  caso('cupom fora do bloco nao conta', lerCupomAmazon('<div id="availability_feature_div">Aplicar cupom de 10%</div>', 100) === null);
  const semMencao = conferirPreco({ preco: 809, cupons: [] }, { preco: 829, cupom: c1 });
  caso('canal com o preco do cupom sem falar dele: posta com o cupom da loja', semMencao.ok && semMencao.campos.preco === 809 && semMencao.campos.semCupom === 829 && semMencao.campos.cupons.join() === 'COMPRANOAPP', semMencao);
  const marcar = conferirPreco({ preco: 250, cupons: [] }, { preco: 250, cupom: c2 });
  caso('cupom de marcar: preco com cupom e a dica', marcar.ok && marcar.campos.preco === 225 && /Marque o cupom de 10%/.test(marcar.campos.dicaCupom), marcar);
  caso('canal bem abaixo ate do preco com cupom, sem cupom: nao posta', !conferirPreco({ preco: 600, cupons: [] }, { preco: 829, cupom: c1 }).ok);
  const txt = legendaAchado({ nome: 'Fone Teste Bluetooth', ...semMencao.campos, link: 'L', chamada: 'X TESTE CHAMADA' });
  caso('legenda: Por R$809, Sem cupom R$829, Use o cupom COMPRANOAPP', txt.includes('Por R$809') && txt.includes('Sem cupom: R$829') && txt.includes('Use o cupom `COMPRANOAPP`'), txt);
}

console.log('\n=== Horario e limite ===');
{
  const mem = memNova();
  caso('12h em SP: pode', podeAgora(mem, AGORA, CFG).ok);
  // 14/10: madrugada nao e mais fechada; so tem um intervalo maior (umas 4 por noite).
  const NOITE = new Date('2026-10-07T02:00:00Z');   // 23h em SP
  caso('23h em SP sem post recente: pode (e e noite)', podeAgora(mem, NOITE, CFG).ok && podeAgora(mem, NOITE, CFG).noite === true);
  caso('noite: post ha 60 min, intervalo de 150: ainda nao', podeAgora({ ...mem, ultimo: NOITE.getTime() - 60 * 6e4 }, NOITE, CFG).motivo === 'cedo');
  caso('noite: post ha 151 min: pode', podeAgora({ ...mem, ultimo: NOITE.getTime() - 151 * 6e4 }, NOITE, CFG).ok);
  const C110 = { ...CFG, porDia: 110 };
  // 14/11: janela até a meia-noite e sem post de madrugada (GARIMPO_FIM=24, GARIMPO_INTERVALO_NOITE=0).
  const C24 = { ...CFG, fim: 24, intervaloNoite: 0, porDia: 80 };
  caso('fim 24: 23h ainda é dia e pode postar', podeAgora(mem, NOITE, C24).ok && podeAgora(mem, NOITE, C24).noite === false);
  const MADRUGADA = new Date('2026-10-07T06:00:00Z');   // 3h em SP
  caso('intervalo da noite 0: madrugada não posta', podeAgora(mem, MADRUGADA, C24).motivo === 'fora_da_janela');
  caso('fim 24: 80/dia ao meio-dia espalha até a meia-noite (1 a cada ~9 min)', podeAgora({ ...mem, ultimo: AGORA.getTime() - 7 * 6e4 }, AGORA, C24).motivo === 'cedo' && podeAgora({ ...mem, ultimo: AGORA.getTime() - 10 * 6e4 }, AGORA, C24).ok);
  caso('fim 24: resumo às 23h50, não às 23h30', !horaDoResumo(mem, new Date('2026-10-07T02:30:00Z'), C24) && horaDoResumo(mem, new Date('2026-10-07T02:51:00Z'), C24));
  caso('dia: post ha 5 min, intervalo de 8: ainda nao; ha 9: pode', podeAgora({ ...mem, ultimo: AGORA.getTime() - 5 * 6e4 }, AGORA, C110).motivo === 'cedo' && podeAgora({ ...mem, ultimo: AGORA.getTime() - 9 * 6e4 }, AGORA, C110).ok);
  // 12h, 25 por dia, nada postado: 600 min para 24 posts = 1 a cada 25 min.
  caso('espalha o limite ate as 22h (25/dia ao meio-dia: 1 a cada 25 min)', podeAgora({ ...mem, ultimo: AGORA.getTime() - 20 * 6e4 }, AGORA, CFG).motivo === 'cedo' && podeAgora({ ...mem, ultimo: AGORA.getTime() - 26 * 6e4 }, AGORA, CFG).ok);
  caso('guarda 1 para a noite: 24 de 25 as 12h, nao posta de dia', podeAgora({ ...mem, postados: 24 }, AGORA, CFG).motivo === 'reserva_da_noite');
  mem.postados = 25;
  caso('25 no dia: para', podeAgora(mem, AGORA, CFG).motivo === 'limite_do_dia');
  arrumarMemoria(mem, new Date('2026-10-07T12:00:00Z'));
  caso('dia novo: zera a conta', mem.postados === 0 && mem.dia === '2026-10-07');
  mem.produtos['amazon:X'] = AGORA.getTime() - 8 * 864e5; mem.produtos['amazon:Y'] = AGORA.getTime();
  arrumarMemoria(mem, AGORA);
  caso('esquece produto com mais de 7 dias, guarda o recente', !mem.produtos['amazon:X'] && mem.produtos['amazon:Y']);
  registrarPostado(mem, { chave: 'cupom:A', tipo: 'cupom' }, AGORA);
  caso('registrar: conta post e cupom e guarda a hora', mem.postados === 1 && mem.cupons === 1 && mem.produtos['cupom:A'] && mem.ultimo === AGORA.getTime());
}
caso('legenda de cupom sem link nao fala de afiliado', !/afiliado/.test(legendaCupom({ cupons: ['X1234'] })));

console.log('\n=== Shopee oficial (14/10) ===');
{
  const RESP = { data: { productOfferV2: { nodes: [
    { productName: 'Creatina Teste 300g', priceMin: '39.9', priceDiscountRate: 47, commissionRate: '0.26', imageUrl: 'https://cf.shopee.com.br/file/a', productLink: 'https://shopee.com.br/product/1/11', offerLink: 'https://s.shopee.com.br/A' },
    { productName: 'Power Bank Teste 10000mAh', priceMin: '31.99', priceDiscountRate: 45, commissionRate: '0.28', imageUrl: 'https://cf.shopee.com.br/file/b', productLink: 'https://shopee.com.br/product/2/22', offerLink: 'https://s.shopee.com.br/B' },
    { productName: 'Fone Teste Pouco Desconto', priceMin: '20', priceDiscountRate: 10, commissionRate: '0.50', imageUrl: 'https://cf.shopee.com.br/file/c', productLink: 'https://shopee.com.br/product/3/33', offerLink: 'https://s.shopee.com.br/C' },
    { productName: 'Vodka Teste 1L', priceMin: '30', priceDiscountRate: 60, commissionRate: '0.40', imageUrl: 'https://cf.shopee.com.br/file/d', productLink: 'https://shopee.com.br/product/4/44', offerLink: 'https://s.shopee.com.br/D' } ] } } };
  const L = lerOfertasShopee(JSON.stringify(RESP));
  caso('le a lista oficial: nome, preco, desconto, comissao, foto, seu link e a chave do produto', L.length === 4 && L[1].preco === 31.99 && L[1].comissao === 0.28 && L[1].link === 'https://s.shopee.com.br/B' && L[1].chave === 'shopee:2.22');
  const m2 = { ...memNova(), postados: 2 };
  const r = await garimpar({ canais: { canalum: pagina(post('canalum/99', min(5), P1, 'https://cdn1.telesco.pe/file/f99')) }, shopee: L, agora: AGORA, cfg: CFG, mem: m2, rede });
  caso('3o post: vem da Shopee, desconto de 30%+ e a MAIOR comissao (nao a proibida nem a de 10%)', r.acao === 'postar' && r.fonte === 'shopee/ofertas' && r.link === 'https://s.shopee.com.br/B' && r.imagem === 'https://cf.shopee.com.br/file/b', r);
  caso('legenda da Shopee: De/Por calculado pelo desconto', /De R\$58 por R\$31,99/.test(r.texto), r.texto);
  caso('Shopee avisa que e o valor da opcao mais barata', r.texto.includes('Valor da opção mais barata'), r.texto);
  const r1 = await garimpar({ canais: { canalum: pagina(post('canalum/99', min(5), P1, 'https://cdn1.telesco.pe/file/f99')) }, shopee: L, agora: AGORA, cfg: CFG, mem: memNova(), rede });
  caso('fora da vez da Shopee: vem do canal', r1.acao === 'postar' && r1.fonte === 'canalum/99', r1);
  const r3 = await garimpar({ canais: {}, shopee: L, agora: AGORA, cfg: CFG, mem: memNova(), rede });
  caso('canal sem nada (madrugada): a Shopee completa', r3.acao === 'postar' && r3.fonte === 'shopee/ofertas', r3);
  const m4 = memNova(); m4.produtos['shopee:2.22'] = AGORA.getTime();
  const r4 = await garimpar({ canais: {}, shopee: L, agora: AGORA, cfg: CFG, mem: m4, rede });
  caso('Shopee ja postado na semana: vai para o proximo da lista', r4.link === 'https://s.shopee.com.br/A', r4);
}

console.log('\n=== Loja confiavel na Shopee (18/10) ===');
{
  const L = lerOfertasShopee({ data: { productOfferV2: { nodes: [
    { productName: 'iPhone Teste 256GB', priceMin: '7700', priceDiscountRate: 49, commissionRate: '0.05', imageUrl: 'https://cf.shopee.com.br/file/i', productLink: 'https://shopee.com.br/product/9/99', offerLink: 'https://s.shopee.com.br/I', ratingStar: '4.9', sales: 1200, shopName: 'Loja Indicada', shopType: [2] } ] } } });
  caso('le nota, vendas, nome e tipo da loja', L[0].nota === 4.9 && L[0].vendas === 1200 && L[0].loja === 'Loja Indicada' && L[0].tipoLoja[0] === 2, L[0]);
  const C = {};
  caso('caro em loja indicada, nota e vendas boas: passa', lojaConfiavel(L[0], C));
  caso('caro em loja comum: nao passa', !lojaConfiavel({ ...L[0], tipoLoja: [] }, C));
  caso('barato em loja comum, nota e vendas boas: passa', lojaConfiavel({ preco: 40, nota: 4.8, vendas: 2000, tipoLoja: [] }, C));
  caso('nota baixa: nao passa', !lojaConfiavel({ preco: 40, nota: 4.2, vendas: 2000, tipoLoja: [1] }, C));
  caso('poucas vendas: nao passa', !lojaConfiavel({ preco: 40, nota: 4.9, vendas: 10, tipoLoja: [1] }, C));
  caso('sem os dados na resposta: nao barra', lojaConfiavel({ preco: 9000, nota: null }, C));
  caso('limites pela configuracao', lojaConfiavel({ preco: 40, nota: 4.2, vendas: 10, tipoLoja: [] }, { notaMinShopee: 4, vendasMinShopee: 0 }) && lojaConfiavel({ preco: 1500, nota: 4.9, vendas: 99, tipoLoja: [] }, { caroShopee: 2000 }));
  const lista = [{ nome: 'Fone Ruim Teste', preco: 30, desconto: 60, comissao: 0.5, foto: 'f', link: 'https://s.shopee.com.br/R', chave: 'shopee:1.1', nota: 3.9, vendas: 500, tipoLoja: [] },
    { nome: 'Creatina Boa Teste', preco: 40, desconto: 45, comissao: 0.2, foto: 'f', link: 'https://s.shopee.com.br/B', chave: 'shopee:2.2', nota: 4.9, vendas: 5000, tipoLoja: [1] }];
  const r = await garimpar({ canais: {}, shopee: lista, agora: AGORA, cfg: { ...CFG, shopee: true }, mem: { ...memNova(), postados: 2 }, rede });
  caso('lista da Shopee: pula a loja ruim mesmo com comissao maior', r.link === 'https://s.shopee.com.br/B', r);
  const pc = post('canalum/77', min(5), 'iPhone Teste 256GB Novo\n\n🔥 Por: R$ 7700\n\n🛒 Link: https://s.shopee.com.br/canal', 'https://cdn1.telesco.pe/file/f77');
  const redeS = { ...rede, abrir: async (u) => (u === 'https://s.shopee.com.br/canal' ? 'https://shopee.com.br/product/9/99' : rede.abrir(u)), shopee: async () => 'https://s.shopee.com.br/MEU',
    shopeeProduto: async () => ({ ...L[0], tipoLoja: [] }) };
  const rc = await garimpar({ canais: { canalum: pagina(pc) }, agora: AGORA, cfg: { ...CFG, shopee: true }, mem: memNova(), rede: redeS });
  caso('canal com iPhone de loja comum: nao posta, motivo no resumo', rc.acao === 'nada' && rc.tentou.some(([, m]) => m === 'loja_pouco_confiavel'), rc);
  const ri = await garimpar({ canais: { canalum: pagina(pc) }, agora: AGORA, cfg: { ...CFG, shopee: true }, mem: memNova(), rede: { ...redeS, shopeeProduto: async () => L[0] } });
  caso('canal com iPhone de loja indicada: posta', ri.acao === 'postar' && ri.link === 'https://s.shopee.com.br/MEU', ri);
  // 19/10: link do canal abria a campanha /m/espaco-tecnologia, nao o produto
  const redeC = { ...redeS, abrir: async (u) => (u === 'https://s.shopee.com.br/canal' ? 'https://shopee.com.br/m/espaco-tecnologia' : rede.abrir(u)), shopeeProduto: async () => L[0] };
  const rs = await garimpar({ canais: { canalum: pagina(pc) }, agora: AGORA, cfg: { ...CFG, shopee: true }, mem: memNova(), rede: redeC });
  caso('Shopee de campanha sem busca: nao posta', rs.acao === 'nada' && rs.tentou.some(([, m]) => m === 'shopee_sem_produto'), rs);
  const etq = async (u) => (/^https:\/\/s\.shopee\.com\.br\/[A-Z]$/.test(u) ? u + 'grupo' : 'https://s.shopee.com.br/MEU');
  const rb = await garimpar({ canais: { canalum: pagina(pc) }, agora: AGORA, cfg: { ...CFG, shopee: true }, mem: memNova(), rede: { ...redeC, shopee: etq, shopeeBusca: async () => [{ ...L[0], nome: 'Capinha iPhone Teste' }, L[0]] } });
  caso('Shopee de campanha: acha o produto pelo nome e posta o link dele, com a etiqueta do grupo', rb.acao === 'postar' && rb.link === 'https://s.shopee.com.br/Igrupo' && rb.chave === 'shopee:9.99', rb);
  const rbf = await garimpar({ canais: { canalum: pagina(pc) }, agora: AGORA, cfg: { ...CFG, shopee: true }, mem: memNova(), rede: { ...redeC, shopee: async (u) => { if (/^https:\/\/s\.shopee\.com\.br\/[A-Z]$/.test(u)) throw new Error('fora do ar'); return 'https://s.shopee.com.br/MEU'; }, shopeeBusca: async () => [L[0]] } });
  caso('Shopee de campanha com a etiqueta fora do ar: posta o link do produto assim mesmo', rbf.acao === 'postar' && rbf.link === 'https://s.shopee.com.br/I', rbf);
  const rn = await garimpar({ canais: { canalum: pagina(pc) }, agora: AGORA, cfg: { ...CFG, shopee: true }, mem: memNova(), rede: { ...redeC, shopeeBusca: async () => [{ ...L[0], nome: 'Capinha Silicone Teste' }] } });
  caso('Shopee de campanha: busca sem o mesmo produto, nao posta', rn.acao === 'nada', rn);
  // 17/11: o link da lista de ofertas saia sem a etiqueta "grupo" e o painel da Shopee nao separava os cliques do grupo
  const naVez = () => ({ canais: {}, shopee: lista, agora: AGORA, cfg: { ...CFG, shopee: true }, mem: { ...memNova(), postados: 2 } });
  const pedidos = [];
  const re1 = await garimpar({ ...naVez(), rede: { ...rede, shopee: async (u) => { pedidos.push(u); return etq(u); } } });
  caso('lista da Shopee: o post sai com o link de etiqueta, no campo e na legenda', re1.acao === 'postar' && re1.link === 'https://s.shopee.com.br/Bgrupo' && re1.texto.includes('https://s.shopee.com.br/Bgrupo') && !/s\.shopee\.com\.br\/B(?!grupo)/.test(re1.texto), re1);
  caso('a etiqueta e pedida em cima do proprio link da oferta, uma vez so', pedidos.length === 1 && pedidos[0] === 'https://s.shopee.com.br/B', pedidos);
  caso('a etiqueta nao muda a chave do produto nem a foto', re1.chave === 'shopee:2.2' && re1.imagem === 'f', re1);
  const re2 = await garimpar({ ...naVez(), rede: { ...rede, shopee: async () => { throw new Error('fora do ar'); } } });
  caso('Shopee fora do ar na hora da etiqueta: o post sai com o link da oferta', re2.acao === 'postar' && re2.link === 'https://s.shopee.com.br/B' && re2.texto.includes('https://s.shopee.com.br/B'), re2);
  for (const ruim of ['https://outro.exemplo/x', 'http://s.shopee.com.br/x', 'https://s.shopee.com.br/', 'https://s.shopee.com.br/a b', '', null, undefined, 42, {}]) {
    const r9 = await garimpar({ ...naVez(), rede: { ...rede, shopee: async () => ruim } });
    caso(`resposta estranha na etiqueta (${JSON.stringify(ruim)}): fica o link da oferta`, r9.acao === 'postar' && r9.link === 'https://s.shopee.com.br/B', r9);
  }
  caso('etiqueta: sem link devolve o que recebeu e nem chama a Shopee', (await comEtiquetaShopee(null, { shopee: async () => { throw new Error('nao era para chamar'); } })) === null && (await comEtiquetaShopee('', { shopee: async () => 'https://s.shopee.com.br/x' })) === '');
  caso('etiqueta: sem acesso a Shopee devolve o link que recebeu', (await comEtiquetaShopee('https://s.shopee.com.br/B', {})) === 'https://s.shopee.com.br/B' && (await comEtiquetaShopee('https://s.shopee.com.br/B', null)) === 'https://s.shopee.com.br/B');
  caso('etiqueta: link curto de verdade passa (letras, numeros, - e _)', (await comEtiquetaShopee('https://s.shopee.com.br/B', { shopee: async () => 'https://s.shopee.com.br/gRfZ-YF_pN9' })) === 'https://s.shopee.com.br/gRfZ-YF_pN9');
}

console.log('\n=== Vez do eletronico (17/10) ===');
{
  caso('eletronico pelo nome', ['Smartphone Xiaomi Poco X7 Pro', 'Samsung Smart TV 75" Mini LED', 'Fone de Ouvido Sem Fio', 'Monitor Gamer 27', 'Power Bank 10000mAh', 'Philco TV 50'].every(ehEletronico));
  caso('nao eletronico pelo nome', !['Kit Sabonete Phebo 720g', 'Mousse de Chocolate', 'Lixeira 16 Litros', 'Top Alpha Basic', 'Kit 12 Potes Herméticos'].some(ehEletronico));
  const SAB = 'Kit Sabonete Teste 720g\n\n🔥 Por: R$ 32\n\n🛒 Link: https://link.amazon/Bccc';
  const canais = () => ({ canalum: pagina(post('canalum/70', min(20), P1, 'https://cdn1.telesco.pe/file/f70'), post('canalum/71', min(5), SAB, 'https://cdn1.telesco.pe/file/f71')) });
  const C2 = { ...CFG, eletronicoACada: 2 };
  const fora = await garimpar({ canais: canais(), agora: AGORA, cfg: C2, mem: { ...memNova(), semEletronico: 0 }, rede });
  caso('fora da vez: o mais novo (sabonete)', fora.chave === 'amazon:B0CCCCCCCC', fora);
  const na = await garimpar({ canais: canais(), agora: AGORA, cfg: C2, mem: { ...memNova(), semEletronico: 1 }, rede });
  caso('na vez: o eletronico primeiro, mesmo mais velho (monitor)', na.chave === 'amazon:B0AAAAAAAA', na);
  const desl = await garimpar({ canais: canais(), agora: AGORA, cfg: { ...CFG, eletronicoACada: 0 }, mem: { ...memNova(), semEletronico: 9 }, rede });
  caso('GARIMPO_ELETRONICO_A_CADA 0: desligado', desl.chave === 'amazon:B0CCCCCCCC', desl);
  const sem = await garimpar({ canais: { canalum: pagina(post('canalum/72', min(5), SAB, 'https://cdn1.telesco.pe/file/f72')) }, agora: AGORA, cfg: C2, mem: { ...memNova(), semEletronico: 5 }, rede });
  caso('na vez sem eletronico: sai o de sempre', sem.chave === 'amazon:B0CCCCCCCC', sem);
  const SH = [
    { nome: 'Creatina Teste 300g', preco: 39.9, desconto: 47, comissao: 0.40, foto: 'f', link: 'https://s.shopee.com.br/A', chave: 'shopee:1.11' },
    { nome: 'Fone Bluetooth Teste', preco: 20, desconto: 45, comissao: 0.10, foto: 'f', link: 'https://s.shopee.com.br/B', chave: 'shopee:2.22' } ];
  const s1 = await garimpar({ canais: {}, shopee: SH, agora: AGORA, cfg: { ...C2, shopee: true }, mem: { ...memNova(), postados: 2, semEletronico: 1 }, rede });
  caso('Shopee na vez: o eletronico, mesmo com comissao menor', s1.link === 'https://s.shopee.com.br/B', s1);
  const s0 = await garimpar({ canais: {}, shopee: SH, agora: AGORA, cfg: { ...C2, shopee: true }, mem: { ...memNova(), postados: 2, semEletronico: 0 }, rede });
  caso('Shopee fora da vez: a maior comissao', s0.link === 'https://s.shopee.com.br/A', s0);
  const s2 = await garimpar({ canais: canais(), shopee: [SH[0]], agora: AGORA, cfg: { ...C2, shopee: true }, mem: { ...memNova(), postados: 2, semEletronico: 1 }, rede });
  caso('vez da Shopee e do eletronico, Shopee sem eletronico: vai o eletronico do canal', s2.chave === 'amazon:B0AAAAAAAA', s2);
  const m = memNova();
  registrarPostado(m, { chave: 'amazon:X', tipo: 'produto' }, AGORA);
  registrarPostado(m, { chave: 'amazon:Y', tipo: 'produto' }, AGORA);
  caso('conta posts seguidos sem eletronico', m.semEletronico === 2);
  registrarPostado(m, { chave: 'cupom:Z', tipo: 'cupom' }, AGORA);
  registrarPostado(m, { chave: 'amazon:W', tipo: 'produto', eletronico: true }, AGORA);
  caso('cupom nao conta; eletronico zera', m.semEletronico === 0);
}

console.log('\n=== Banco de cupons (27/10) ===');
{
  const c1 = condicaoCupom('R$20 OFF nas compras acima de R$60');
  caso('condicao: R$ OFF e minimo', c1 && c1.tipo === 'R$' && c1.valor === 20 && c1.minimo === 60, c1);
  const c2 = condicaoCupom('15% OFF acima de R$ 99, Limite de R$ 50 OFF');
  caso('condicao: % OFF, minimo e limite', c2 && c2.tipo === '%' && c2.valor === 15 && c2.minimo === 99 && c2.limite === 50, c2);
  caso('condicao: sem valor, null', condicaoCupom('Cupom bom hoje') === null);
  const CUP = (id, texto) => post(id, min(300), texto);
  const shopeeCupom = '☑️ Cupom Shopee!!!\n\n▪️ R$10 OFF nas compras acima de R$30\n\n🎯 Usem o Cupom: TESTESHP10\n\n🛒 Resgate aqui: https://s.shopee.com.br/cupomtst';
  const ps = lerCanalTelegram(pagina(CUP('canalum/c1', shopeeCupom),
    CUP('canalum/c2', '🔥 Cupom Mercado Livre\n\n▪️ 20% OFF acima de R$ 99\n\n🎯 Usem o cupom: TESTEMLB20\n\n🛒 https://meli.la/mlcupom'),
    CUP('canalum/c3', '☑️ Cupom Shopee\n\n▪️ R$15 OFF em produtos selecionados\n\n🎯 Usem o Cupom: TESTESELEC\n\n🛒 https://s.shopee.com.br/sel'),
    CUP('canalum/c4', '☑️ Cupom Shopee\n\n▪️ R$30 OFF na primeira compra\n\n🎯 Usem o Cupom: TESTE1COMPRA\n\n🛒 https://s.shopee.com.br/pri'))).map(p => ({ ...p, ...lerPost(p.texto) }));
  caso('loja do cupom pelo link', lojaDoCupom(ps[0]) === 'shopee' && lojaDoCupom(ps[1]) === null, [lojaDoCupom(ps[0]), lojaDoCupom(ps[1])]);
  const mem = memNova();
  colherCupons(mem, ps, AGORA);
  caso('banco: guarda so o cupom geral da Shopee (ML, selecionados e primeira compra ficam de fora)', mem.cuponsBanco.length === 1 && mem.cuponsBanco[0].codigo === 'TESTESHP10' && mem.cuponsBanco[0].minimo === 30, mem.cuponsBanco);
  colherCupons(mem, ps, AGORA);
  caso('banco: nao repete o mesmo codigo', mem.cuponsBanco.length === 1);
  caso('banco: cupom com o nome do canal nao entra', colherCupons(memNova(), [{ ...ps[0], cupons: ['CANALUM10'] }], AGORA, (c) => /CANALUM/.test(c)).length === 0);
  const m1 = melhorCupom(mem, 'shopee', 50, AGORA);
  caso('melhor cupom: preco acima do minimo, preco final calculado', m1 && m1.codigo === 'TESTESHP10' && m1.precoCom === 40 && m1.texto === 'R$10 OFF acima de R$30', m1);
  caso('melhor cupom: preco abaixo do minimo, nenhum', melhorCupom(mem, 'shopee', 25, AGORA) === null);
  caso('melhor cupom: outra loja, nenhum', melhorCupom(mem, 'amazon', 50, AGORA) === null);
  caso('melhor cupom: vencido (mais de 24h), nenhum', melhorCupom(mem, 'shopee', 50, new Date(AGORA.getTime() + 25 * 36e5)) === null);
  const pc = { ...memNova(), cuponsBanco: [{ codigo: 'PCT', loja: 'shopee', tipo: '%', valor: 20, minimo: null, limite: 15, visto: AGORA.getTime() }] };
  caso('melhor cupom: % respeita o limite', melhorCupom(pc, 'shopee', 200, AGORA).desconto === 15);
  // Amazon (02/11): o código só vale até 3h depois da última vez que um canal postou.
  const amzCupom = '☑️ Cupom Amazon\n\n▪️ R$20 OFF acima de R$100\n\n🎯 Usem o Cupom: TESTEAMZ20\n\n🛒 Resgate aqui: https://amzn.to/cupomtst';
  const amz = (quando) => lerCanalTelegram(pagina(CUP('canalum/a' + quando, amzCupom).replace(/datetime="[^"]+"/, `datetime="${new Date(AGORA.getTime() - quando * 6e4).toISOString()}"`))).map(p => ({ ...p, ...lerPost(p.texto) }));
  const ma = memNova();
  colherCupons(ma, amz(120), AGORA);
  caso('banco Amazon: postado ha 2h, vale', melhorCupom(ma, 'amazon', 150, AGORA) && melhorCupom(ma, 'amazon', 150, AGORA).codigo === 'TESTEAMZ20', ma.cuponsBanco);
  caso('banco Amazon: 3h depois do post, nao vale mais', melhorCupom(ma, 'amazon', 150, new Date(AGORA.getTime() + 61 * 6e4)) === null);
  const mb = memNova();
  colherCupons(mb, amz(240), AGORA);
  caso('banco Amazon: post de 4h atras nem entra', mb.cuponsBanco.length === 0, mb.cuponsBanco);
  colherCupons(ma, amz(10), AGORA);
  caso('banco Amazon: canal postou de novo, o prazo renova', ma.cuponsBanco.length === 1 && melhorCupom(ma, 'amazon', 150, new Date(AGORA.getTime() + 150 * 6e4)) !== null, ma.cuponsBanco);
  caso('banco Shopee: post de 5h atras continua valendo 24h', melhorCupom(mem, 'shopee', 50, new Date(AGORA.getTime() + 18 * 36e5)) !== null);
  const leg = legendaAchado({ nome: 'Fone Teste', preco: 50, link: 'https://x', cupomBanco: m1 });
  caso('legenda: cupom do banco com o preco final', leg.includes('Use o cupom `TESTESHP10` e pague R$40 (R$10 OFF acima de R$30)'), leg);
  caso('legenda: cupom proprio do post ganha do banco', !legendaAchado({ nome: 'Fone Teste', preco: 50, link: 'https://x', cupons: ['PROPRIO'], cupomBanco: m1 }).includes('TESTESHP10'));

  const ofertas = [{ nome: 'Fone Bluetooth Teste', preco: 50, desconto: 40, comissao: 10, foto: 'f', link: 'https://s.shopee.com.br/b', chave: 'shopee:2.2' }];
  const r = await garimpar({ canais: { canalum: pagina(CUP('canalum/c1', shopeeCupom)) }, shopee: ofertas, agora: AGORA, cfg: { ...CFG, shopee: true }, mem: { ...memNova(), postados: 2 }, rede });
  caso('garimpo: produto da API da Shopee sai com o cupom geral que um canal postou', r.acao === 'postar' && r.fonte === 'shopee/ofertas' && r.comCupom === true && r.texto.includes('`TESTESHP10` e pague R$40'), r);

  const semCupom = 'Monitor Teste Um 24 75hz\n\n🔥 Por: R$ 458 no Pix\n\n🛒 Link: https://amzn.to/aaa';
  const comCupom = 'Fone Teste Dois Bluetooth\n\n🔥 Por: R$ 99 no Pix\n🎯 Use o cupom: TESTEFONE10\n\n🛒 Link: https://link.amazon/Bccc';
  const rp = await garimpar({ canais: { canalum: pagina(post('canalum/p1', min(5), semCupom, 'https://cdn1.telesco.pe/file/p1'), post('canalum/p2', min(40), comCupom, 'https://cdn1.telesco.pe/file/p2')) }, agora: AGORA, cfg: CFG, mem: memNova(), rede: { ...rede, fotoLimpa: async () => true } });
  caso('prioridade: post com cupom passa na frente do mais novo sem cupom', rp.acao === 'postar' && rp.chave === 'amazon:B0CCCCCCCC' && rp.comCupom === true, rp);

  const mr = memNova(); mr.resumo.lojas = { shopee: 3, amazon: 1 }; mr.resumo.comCupom = 3;
  caso('resumo: mostra quantos sairam com cupom', textoResumo(mr, AGORA).includes('Com cupom: 3 de 4 (75%)'), textoResumo(mr, AGORA));
}

console.log('\n=== No "Garimpa" (como vai para o n8n) ===');
{
  const codigo = pegarCodigo('03-garimpo.json', 'Garimpa');
  const ENV = { AMAZON_TAG: 'minha-20', GRUPO_OFERTAS: '120363000000000002-group', GARIMPO_CANAIS: 'canalum' };
  const pag = pagina(post('canalum/90', min(5), P1, 'https://cdn1.telesco.pe/file/f9'));
  const http = [
    { quando: /t\.me\/s\/canalum/, responde: { statusCode: 200, body: pag } },
    { quando: /amazon\.com\.br\/deals/, responde: { statusCode: 200, body: '<html></html>' } },
    { quando: /amzn\.to\/aaa/, responde: { statusCode: 301, headers: { location: 'https://www.amazon.com.br/dp/B0AAAAAAAA?tag=outro-20' } } },
  ];
  const roda = (extra = {}) => rodar(codigo, { env: ENV, http, memoria: {}, agora: AGORA, ...extra });
  const a = await roda();
  const o = a.saida[0].json;
  caso('desligado (sem GARIMPO_LIGADO): calcula a oferta mas NAO posta', o.postar === false && o.ligado === false && o.chave === 'amazon:B0AAAAAAAA' && /tag=minha-20/.test(o.texto), o);
  const b = await roda({ env: { ...ENV, GARIMPO_LIGADO: 'sim' } });
  caso('ligado: posta no GRUPO_OFERTAS, com a foto do post', b.saida[0].json.postar === true && b.saida[0].json.grupo === ENV.GRUPO_OFERTAS && b.saida[0].json.imagem === 'https://cdn1.telesco.pe/file/f9');
  const c = await roda({ env: { ...ENV, GARIMPO_LIGADO: 'sim' }, bloquear: ['url'] });
  caso('sem o modulo url: nao estoura, diz o motivo', c.saida[0].json.postar === false && /crypto,url/.test(c.saida[0].json.motivo));
  const d = await roda({ env: { ...ENV, GARIMPO_LIGADO: 'sim' }, memoria: { dia: '2026-10-06', postados: 110 } });
  caso('limite do dia (memoria do fluxo): nem busca nos sites', d.saida[0].json.motivo === 'limite_do_dia' && d.chamadas.length === 0, d.saida[0].json);
  const MEIA = new Date('2026-10-07T03:00:00Z');
  const e = await roda({ env: { ...ENV, GARIMPO_LIGADO: 'sim' }, agora: MEIA, memoria: { dia: '2026-10-07', ultimo: MEIA.getTime() - 60 * 6e4 } });
  caso('meia-noite em SP, post ha 1h: cedo, nem busca', e.saida[0].json.motivo === 'cedo' && e.chamadas.length === 0, e.saida[0].json);
  const f = await roda({ env: { ...ENV, GARIMPO_LIGADO: 'sim', GARIMPO_INTERVALO_DIA: '30' }, memoria: { dia: '2026-10-06', ultimo: AGORA.getTime() - 20 * 6e4 } });
  caso('GARIMPO_INTERVALO_DIA muda o ritmo (30 min: ainda nao)', f.saida[0].json.motivo === 'cedo');
  const g = await roda({ memoria: { dia: '2026-10-06', postados: 25 }, modo: 'test' });
  caso('rodado na mao no editor (mode test): ignora o limite e mostra o que sairia', g.saida[0].json.chave === 'amazon:B0AAAAAAAA' && g.saida[0].json.teste === true && g.saida[0].json.postar === false, g.saida[0].json);
  const h = await roda({ env: { ...ENV, GARIMPO_LIGADO: 'sim' }, agora: MEIA, memoria: { dia: '2026-10-07', ultimo: MEIA.getTime() - 60 * 6e4 }, modo: 'production' });
  caso('no gatilho (production) antes do intervalo: nao posta', h.saida[0].json.motivo === 'cedo');
  const ia = await roda({ env: { ...ENV, OPENROUTER_API_KEY: 'chave-teste' }, http: [...http,
    { quando: /openrouter\.ai\/api\/v1\/chat\/completions/, metodo: 'POST', responde: (op) => ({ choices: [{ message: { content: JSON.stringify(op.body).includes('image_url') ? 'NAO' : 'Monitor pra jogar sem travar' } }] }) }] });
  const chamadaIA = ia.chamadas.find(c => /openrouter/.test(c.url));
  caso('no com OPENROUTER_API_KEY: pede a chamada e usa', ia.saida[0].json.texto.startsWith('MONITOR PRA JOGAR SEM TRAVAR') && chamadaIA && chamadaIA.headers.Authorization === 'Bearer chave-teste', ia.saida[0].json);
  caso('no sem OPENROUTER_API_KEY: nao chama o OpenRouter', !a.chamadas.some(c => /openrouter/.test(c.url)));
  const LIG = { ...ENV, GARIMPO_LIGADO: 'sim', GRUPO_RASCUNHO: '120363000000000001-group' };
  const SETE = new Date('2026-10-06T22:10:00Z');   // 19h10 em SP
  const cv = (await roda({ env: LIG, agora: SETE, memoria: { dia: '2026-10-06', ultimo: SETE.getTime() - 60 * 6e4 } })).saida[0].json;
  caso('19h: convite no grupo, com o link que conta a origem', cv.tipo === 'convite' && cv.postar === true && cv.grupo === ENV.GRUPO_OFERTAS && cv.texto.includes('https://temdescontos.com.br/grupo?de=indicacao') && !cv.imagem, cv);
  const cv2 = (await roda({ env: LIG, agora: SETE, memoria: { dia: '2026-10-06', conviteDia: '2026-10-06', ultimo: SETE.getTime() - 60 * 6e4 } })).saida[0].json;
  caso('convite: uma vez por dia', cv2.tipo !== 'convite', cv2);
  const cv3 = (await roda({ env: { ...LIG, GARIMPO_CONVITE_HORA: '0' }, agora: SETE, memoria: { dia: '2026-10-06', ultimo: SETE.getTime() - 60 * 6e4 } })).saida[0].json;
  caso('GARIMPO_CONVITE_HORA 0: sem convite', cv3.tipo !== 'convite', cv3);
  const melhor = { dia: '2026-10-06', desconto: 52, texto: 'FONE BOM\n\nFone Teste\n\n💵 De R$43 por R$20 (52% OFF)\n🛒 https://s.shopee.com.br/x', imagem: 'https://cf.shopee.com.br/file/f' };
  const st = (await roda({ env: LIG, memoria: { dia: '2026-10-06', melhorDoDia: melhor, ultimo: AGORA.getTime() - 60 * 6e4 } })).saida[0].json;
  caso('12h: a melhor oferta do dia vai para o rascunho, com foto e o link do grupo', st.tipo === 'status' && st.grupo === LIG.GRUPO_RASCUNHO && st.imagem === melhor.imagem && !st.link && st.texto.startsWith('FONE BOM') && st.texto.endsWith('https://temdescontos.com.br/grupo?de=status'), st);
  const st2 = (await roda({ env: LIG, memoria: { dia: '2026-10-06', melhorDoDia: { ...melhor, dia: '2026-10-05' }, ultimo: AGORA.getTime() - 60 * 6e4 } })).saida[0].json;
  caso('status: sem oferta de hoje, nao manda', st2.tipo !== 'status', st2);
  const st3 = (await roda({ env: { ...LIG, GRUPO_LINK: 'https://outro.com.br/entrar/' }, memoria: { dia: '2026-10-06', melhorDoDia: melhor } })).saida[0].json;
  caso('GRUPO_LINK troca o link do grupo', st3.texto.endsWith('https://outro.com.br/entrar?de=status'), st3.texto);
  // Card do status (27/10): melhor oferta fora da Amazon vira o card assinado do encurtador.
  const mcard = { dia: '2026-10-06', nota: 53, chave: 'ml:MLB9', quando: Date.parse('2026-10-06T14:05:00Z'), imagem: 'https://encurta.teste/foto?u=' + encodeURIComponent('https://http2.mlstatic.com/D_NQ_NP_9.jpg') + '&a=x&t=130',
    texto: 'APERTE TUDO\n\nChave De Impacto Teste\n\n💵 De R$312,33 por R$179,10 no Pix\n🛒 https://x\n\n🏷️ Use o cupom `OFFTESTE` e pague R$146,86 (R$35 OFF)' };
  const envC = { ...LIG, ENCURTADOR_URL: 'https://encurta.teste/', ENCURTADOR_SEGREDO: 'S' };
  const sc = (await roda({ env: envC, http: [...http, { quando: /encurta\.teste\/card\?d=/, responde: { statusCode: 200, body: '' } }], memoria: { dia: '2026-10-06', melhorDoDia: melhor, melhorCard: mcard, ultimo: AGORA.getTime() - 60 * 6e4 } })).saida[0].json;
  const dC = ((sc.imagem || '').match(/\/card\?d=([^&]+)&a=([0-9a-f]+)$/) || []);
  const { assinarCard } = await import('../../encurtador/card.mjs');
  const lido = dC[1] ? JSON.parse(Buffer.from(dC[1], 'base64url').toString('utf8')) : {};
  caso('12h com card: imagem e o /card assinado e a legenda curta', sc.tipo === 'status' && sc.imagem.startsWith('https://encurta.teste/card?d=') && dC[2] === assinarCard('S', dC[1]) && sc.texto.startsWith('Esse grupo de ofertas tá valendo a pena') && sc.texto.endsWith('https://temdescontos.com.br/grupo?de=status'), sc);
  caso('card: nome, de, por com o cupom, foto original, loja e hora', lido.n === 'Chave De Impacto Teste' && lido.de === 312.33 && lido.por === 146.86 && lido.f === 'https://http2.mlstatic.com/D_NQ_NP_9.jpg' && lido.l === 'Mercado Livre' && lido.v === '06/10 às 11h05', lido);
  const sc2 = (await roda({ env: LIG, memoria: { dia: '2026-10-06', melhorDoDia: melhor, melhorCard: mcard, ultimo: AGORA.getTime() - 60 * 6e4 } })).saida[0].json;
  caso('card sem o encurtador configurado: status como antes', sc2.imagem === melhor.imagem && sc2.texto.startsWith('FONE BOM'), sc2);
  const scX = (await roda({ env: envC, http: [...http, { quando: /encurta\.teste\/card\?d=/, responde: { statusCode: 404, body: '' } }], memoria: { dia: '2026-10-06', melhorDoDia: melhor, melhorCard: mcard, ultimo: AGORA.getTime() - 60 * 6e4 } })).saida[0].json;
  caso('card que nao abre (encurtador sem /card): status como antes', scX.imagem === melhor.imagem && scX.texto.startsWith('FONE BOM'), scX);
  const sc3 = (await roda({ env: envC, memoria: { dia: '2026-10-06', melhorDoDia: melhor, melhorCard: { ...mcard, dia: '2026-10-05' }, ultimo: AGORA.getTime() - 60 * 6e4 } })).saida[0].json;
  caso('card de ontem: status como antes', sc3.imagem === melhor.imagem, sc3);
  caso('dadosDoStatus: Amazon e "a partir de" nao viram card', dadosDoStatus({ ...mcard, chave: 'amazon:B1' }) === null && dadosDoStatus({ ...mcard, texto: mcard.texto.replace('por R$', 'por a partir de R$') }) === null);
  caso('dadosDoStatus: sem "De" nao vira card', dadosDoStatus({ ...mcard, texto: 'X\n\nNome\n\n💵 Por R$20' }) === null);
  const NOITE22 = new Date('2026-10-07T01:10:00Z');   // 22h10 em SP
  const httpR = [...http,
    { quando: /light-group-metadata\/120363000000000002-group/, responde: { participants: [{ phone: 'a' }, { phone: 'b' }, { phone: 'c' }] } },
    { quando: /encurta\.teste\/api\/cliques/, responde: { total: 1, top: [], grupo: { status: 4 } } },
    { quando: /open-api\.affiliate\.shopee\.com\.br\/graphql/, metodo: 'POST', responde: (op) => JSON.stringify(/conversionReport/.test(op.body)
      ? { data: { conversionReport: { nodes: [{ purchaseTime: Math.floor(Date.parse('2026-10-06T20:00:00-03:00') / 1000), estimatedTotalCommission: '2.5', orders: [{ items: [{ actualAmount: '30' }] }] }], pageInfo: { hasNextPage: false, scrollId: '' } } } } : {}) },
  ];
  const envR = { ...ENV, GARIMPO_LIGADO: 'sim', GRUPO_RASCUNHO: '120363000000000001-group', ZAPI_BASE_URL: 'https://zapi.teste', ZAPI_INSTANCE_ID: 'I', ZAPI_INSTANCE_TOKEN: 'T',
    ENCURTADOR_URL: 'https://encurta.teste', ENCURTADOR_SEGREDO: 'S', SHOPEE_APP_ID: '1', SHOPEE_SECRET: 'x' };
  const memR = { dia: '2026-10-06', postados: 3, resumo: { lojas: { amazon: 3 }, descartes: {} } };
  const rs = await rodar(codigo, { env: envR, http: httpR, memoria: memR, agora: NOITE22 });
  const jr = rs.saida[0].json;
  caso('no as 22h: resumo com Shopee, sem a parte do grupo (vai no relatório do fluxo 05)', jr.tipo === 'resumo' && !/Membros/.test(jr.texto) && /1 pedido, R\$ 30,00/.test(jr.texto) && memR.historico.length === 1 && memR.membrosIds.ids.length === 3, jr.texto);
  caso('no as 22h: Z-API e encurtador chamados com as chaves', rs.chamadas.some(c => /zapi\.teste\/instances\/I\/token\/T\/light-group-metadata/.test(c.url)) && rs.chamadas.some(c => /api\/cliques/.test(c.url) && c.headers.Authorization === 'Bearer S'));
  const semNada = await rodar(codigo, { env: { ...ENV, GARIMPO_LIGADO: 'sim', GRUPO_RASCUNHO: '120363000000000001-group' }, http, memoria: { dia: '2026-10-06', resumo: { lojas: {}, descartes: {} } }, agora: NOITE22 });
  caso('no as 22h sem as chaves: resumo sai como antes', semNada.saida[0].json.tipo === 'resumo' && !/Membros/.test(semNada.saida[0].json.texto), semNada.saida[0].json.texto);
  const anota = pegarCodigo('03-garimpo.json', 'Anota');
  const mem = { postados: 3, produtos: {} };
  await rodar(anota, { itens: [{ json: { ok: false, erro: 'x' } }], memoria: mem, nos: { 'Garimpa': [{ json: { chave: 'amazon:Z', tipo: 'produto' } }] } });
  caso('Anota: envio falhou, nao conta nem guarda', mem.postados === 3 && !mem.produtos['amazon:Z']);
  await rodar(anota, { itens: [{ json: { ok: true } }], memoria: mem, nos: { 'Garimpa': [{ json: { chave: 'cupom:Q', tipo: 'cupom' } }] } });
  caso('Anota: envio confirmado, conta e guarda', mem.postados === 4 && mem.cupons === 1 && mem.produtos['cupom:Q']);
  await rodar(anota, { itens: [{ json: { ok: true } }], memoria: mem, nos: { 'Garimpa': [{ json: { chave: 'amazon:E1', tipo: 'produto', eletronico: false } }] } });
  const semE = mem.semEletronico;
  await rodar(anota, { itens: [{ json: { ok: true } }], memoria: mem, nos: { 'Garimpa': [{ json: { chave: 'amazon:E2', tipo: 'produto', eletronico: true } }] } });
  caso('Anota: conta posts sem eletronico e zera no eletronico', semE === 1 && mem.semEletronico === 0, mem);
  const m2 = { dia: '2026-10-06', postados: 5, produtos: {} };
  await rodar(anota, { itens: [{ json: { ok: true } }], memoria: m2, nos: { 'Garimpa': [{ json: { tipo: 'convite', dia: '2026-10-06' } }] } });
  caso('Anota: convite marca o dia e nao conta como post', m2.conviteDia === '2026-10-06' && m2.postados === 5);
  const prod = (texto, imagem = 'https://f/1') => rodar(anota, { itens: [{ json: { ok: true } }], memoria: m2, nos: { 'Garimpa': [{ json: { tipo: 'produto', chave: 'amazon:' + texto.length, texto, imagem } }] } });
  await prod('A\nDe R$10 por R$5 (50% OFF)');
  await prod('B\nDe R$10 por R$8 (20% OFF)');
  caso('Anota: guarda a oferta de maior desconto do dia', m2.melhorDoDia && m2.melhorDoDia.desconto === 50 && m2.melhorDoDia.texto.startsWith('A'), m2.melhorDoDia);
  await prod('C\n70% OFF, CORRE', '');
  caso('Anota: oferta sem foto nao vira status', m2.melhorDoDia.desconto === 50);
  await rodar(anota, { itens: [{ json: { ok: true } }], memoria: m2, nos: { 'Garimpa': [{ json: { tipo: 'produto', chave: 'ml:1', link: 'https://www.mercadolivre.com.br/p/MLB1?x=1', titulo: 'Sorveteira Teste', texto: 'x', imagem: '' } }] } });
  caso('Anota: guarda o nome do link para o resumo', m2.titulos['https://www.mercadolivre.com.br/p/MLB1?x=1'] === 'Sorveteira Teste');
  const m3 = { dia: '2026-10-06', postados: 0, produtos: {}, resumo: { lojas: {}, descartes: {} } };
  await rodar(anota, { itens: [{ json: { ok: true } }], memoria: m3, nos: { 'Garimpa': [{ json: { tipo: 'produto', chave: 'shopee:9.9', comCupom: true } }] } });
  await rodar(anota, { itens: [{ json: { ok: true } }], memoria: m3, nos: { 'Garimpa': [{ json: { tipo: 'produto', chave: 'shopee:9.8' } }] } });
  caso('Anota: conta os posts com cupom', m3.resumo.comCupom === 1 && m3.postados === 2, m3.resumo);
  const m4 = { dia: '2026-10-06', postados: 0, produtos: {}, resumo: { lojas: {}, descartes: {} } };
  const pc = (chave, texto) => rodar(anota, { itens: [{ json: { ok: true } }], memoria: m4, nos: { 'Garimpa': [{ json: { tipo: 'produto', chave, texto, imagem: 'https://f/1' } }] } });
  await pc('amazon:B1', 'X\n\nTV\n\n💵 De R$5.000 por R$1.000 (80% OFF)');
  caso('Anota: Amazon nao vira card', !m4.melhorCard && m4.melhorDoDia.desconto === 80, m4);
  await pc('ml:1', 'X\n\nFone\n\n💵 De R$400 por R$200 (50% OFF)');
  await pc('shopee:1.1', 'X\n\nCapinha\n\n💵 De R$40 por R$10 (75% OFF)');
  caso('Anota: card prefere o de R$60 para cima ao barato com mais %', m4.melhorCard && m4.melhorCard.chave === 'ml:1' && m4.melhorCard.quando > 0, m4.melhorCard);
  await pc('ml:2', 'X\n\nCaixa de som\n\n💵 De R$1.000 por R$400 (60% OFF)');
  caso('Anota: card troca para o de maior %', m4.melhorCard.chave === 'ml:2', m4.melhorCard);
}

{
  console.log('\n# Story no Instagram (09/11)');
  const st = pedidosStoryIG('1789', 'TOKEN_TESTE', 'https://enc.test/card?d=x&a=y');
  caso('story: contêiner STORIES com a imagem do card', st && /\/1789\/media$/.test(st.criar.url) && st.criar.body.media_type === 'STORIES' && st.criar.body.image_url === 'https://enc.test/card?d=x&a=y');
  caso('story: publica o contêiner criado', st.publicar('55').body.creation_id === '55' && /media_publish$/.test(st.publicar('55').url));
  caso('story: sem conta, token ou imagem https, nada', pedidosStoryIG('', 'T', 'https://x') === null && pedidosStoryIG('1', '', 'https://x') === null && pedidosStoryIG('1', 'T', 'http://x') === null);
}

{
  console.log('\n# Feed do Instagram pelo Anota (12/11)');
  const anota = pegarCodigo('03-garimpo.json', 'Anota');
  const CARD = 'https://enc.test/card?d=abc&a=def';
  const mc = { dia: '2026-11-12', texto: 'CHAMADA\n\nFone JBL Tune 520BT\n\n\u{1F4B5} De R$349 por R$189 (46% OFF)', chave: 'ml:1' };
  const env = { INSTAGRAM_FEED: 'sim', META_IG_USER_ID: '1789', META_ACCESS_TOKEN: 'TOKEN_TESTE' };
  const http = [
    { quando: /\/1789\/media$/, metodo: 'POST', responde: { id: 'C1' } },
    { quando: /\/C1\?fields=status_code/, metodo: 'GET', responde: { status_code: 'FINISHED' } },
    { quando: /\/1789\/media_publish$/, metodo: 'POST', responde: { id: 'P9' } },
  ];
  const roda = (g, memoria, e = env, h = http, ok = true) => rodar(anota, { itens: [{ json: { ok } }], nos: { Garimpa: [{ json: g }] }, memoria, env: e, http: h });
  const status = { tipo: 'status', dia: '2026-11-12', imagem: CARD, texto: 'x' };
  let m = { melhorCard: mc };
  let r = await roda(status, m);
  const criar = r.chamadas.find(c => /\/media$/.test(c.url));
  caso('feed: publica o card no formato do feed com a legenda', r.saida[0].json.feed === 'P9' && m.feedDia === '2026-11-12' && criar.body.image_url === CARD + '&f=feed' && /Oferta do dia: Fone JBL Tune 520BT/.test(criar.body.caption), { s: r.saida, criar: criar && criar.body });
  caso('feed: legenda sem link, com #publi e aviso de preço', !/https?:/.test(criar.body.caption) && /#publi/.test(criar.body.caption) && /Pode mudar/.test(criar.body.caption));
  caso('feed: status continua marcado', m.statusDia === '2026-11-12' && r.saida[0].json.status === true);
  r = await roda(status, m);
  caso('feed: só uma vez por dia', r.chamadas.length === 0 && r.saida[0].json.feed === undefined);
  m = { melhorCard: mc };
  r = await roda(status, m, { ...env, INSTAGRAM_FEED: '' });
  caso('feed: desligado sem INSTAGRAM_FEED=sim', r.chamadas.length === 0 && !m.feedDia && m.statusDia === '2026-11-12');
  m = { melhorCard: mc };
  r = await roda({ ...status, imagem: 'https://loja.test/foto.jpg' }, m);
  caso('feed: sem card (foto do produto), não posta', r.chamadas.length === 0 && !m.feedDia);
  m = { melhorCard: mc };
  r = await roda(status, m, env, http, false);
  caso('feed: status não enviado, não posta', r.chamadas.length === 0 && !m.feedDia);
  m = { melhorCard: mc };
  r = await roda(status, m, env, [{ quando: /\/media$/, metodo: 'POST', responde: () => { throw new Error('fora do ar'); } }]);
  caso('feed: Meta fora do ar não derruba o Anota', r.saida[0].json.ok === true && r.saida[0].json.feed === false && m.statusDia === '2026-11-12', r.saida);
  m = { melhorCard: mc };
  r = await roda({ tipo: 'resumo', dia: '2026-11-12' }, m);
  caso('feed: resumo e convite não postam', r.chamadas.length === 0 && m.resumoDia === '2026-11-12');
}

console.log('\n  foto em cena (15/11)');
{
  caso('alto valor: TV, celular, notebook, geladeira', ['Smart TV Samsung 55" MiniLED', 'Celular Motorola Moto G85', 'Notebook Asus Vivobook', 'Geladeira Brastemp Frost Free', 'Air Fryer Mondial 4L'].every(ehAltoValor));
  caso('alto valor: não pega fone, capinha, cabo', !['Fone Bluetooth JBL', 'Capinha para celular', 'Cabo USB-C', 'Perfume Quasar'].some(n => ehAltoValor(n) && !/celular/.test(n)) && !ehAltoValor('Fone Bluetooth JBL'));
  caso('preço e % da legenda', JSON.stringify(precoEOffDaLegenda('💵 De R$189 por R$76 no Pix (60% OFF)')) === '{"preco":76,"off":60}' && precoEOffDaLegenda('💵 Por R$2.849').preco === 2849);
  const base = { acao: 'postar', tipo: 'produto', chave: 'ml:1', imagem: 'https://http2.mlstatic.com/f.jpg', titulo: 'Toalha de banho', texto: '💵 Por R$40' };
  caso('destaque: TV', ehDestaque({ ...base, titulo: 'Smart TV LG 50"' }));
  caso('destaque: 40% OFF ou R$300', ehDestaque({ ...base, texto: '💵 De R$100 por R$60 (40% OFF)' }) && ehDestaque({ ...base, texto: '💵 Por R$349' }));
  caso('não destaque: barato sem desconto', !ehDestaque(base));
  caso('não destaque: Amazon, cupom, sem foto https', !ehDestaque({ ...base, titulo: 'Smart TV LG', chave: 'amazon:B0AAAAAAAA' }) && !ehDestaque({ ...base, tipo: 'cupom', titulo: 'Smart TV' }) && !ehDestaque({ ...base, titulo: 'Smart TV', imagem: 'http://x/f.jpg' }));
  const A = new Date('2026-11-15T15:00:00Z');
  const cfg = { cenaPorDia: 2, cenaIntervalo: 120 };
  const m = {};
  caso('cena: desligada com 0', podeCena({}, A, { cenaPorDia: 0 }) === false);
  caso('cena: primeira do dia pode', podeCena(m, A, cfg) === true && m.cena.dia === '2026-11-15');
  m.cena.feitas = 1; m.cena.ultimo = A.getTime();
  caso('cena: respeita o intervalo', podeCena(m, new Date(A.getTime() + 60 * 6e4), cfg) === false && podeCena(m, new Date(A.getTime() + 121 * 6e4), cfg) === true);
  m.cena.feitas = 2;
  caso('cena: respeita o limite do dia', podeCena(m, new Date(A.getTime() + 300 * 6e4), cfg) === false);
  caso('cena: zera no dia seguinte', podeCena(m, new Date('2026-11-16T12:00:00Z'), cfg) === true && m.cena.feitas === 0);
  const ped = pedidoCena('https://x/f.jpg', 'TV');
  caso('pedido: modelo barato, foto da loja junto, sem texto na foto', ped.model === MODELO_CENA && /flash-lite-image/.test(MODELO_CENA) && ped.messages[0].content[1].image_url.url === 'https://x/f.jpg' && /do not add any text/.test(ped.messages[0].content[0].text));
  caso('resposta: só aceita data:image', imagemDaResposta({ choices: [{ message: { images: [{ image_url: { url: 'data:image/png;base64,AAA' } }] } }] }) === 'data:image/png;base64,AAA'
    && imagemDaResposta({ choices: [{ message: { images: [{ image_url: { url: 'https://evil/x.png' } }] } }] }) === null && imagemDaResposta({}) === null);
  caso('conferência: só true explícito', conferenciaDaResposta('```json\n{"igual": true, "motivo": "ok"}\n```').igual === true
    && conferenciaDaResposta('{"igual": "true"}').igual === false && conferenciaDaResposta('não sei').igual === false);
  const loja = textosDaResposta('```json\n{"textos": ["INDOBEST", "INDOBEST", "48V", "Imagens reais"]}\n```');
  caso('textos: lê, sem acento, mantém 48V', JSON.stringify(loja) === '["INDOBEST","INDOBEST","48V","IMAGENS","REAIS"]' && textosDaResposta('{"textos": ["2026", "ab"]}').length === 0, loja);
  caso('marca com letra trocada é pega (INOOREST, teste real 15/11)', /INDOBEST virou INOOREST/.test(problemaNoTexto(loja, textosDaResposta('{"textos": ["INOOREST", "48V"]}'))));
  caso('outras trocas reais: INDOREST, INDOORST', !!problemaNoTexto(loja, ['INDOREST']) && !!problemaNoTexto(loja, ['INDOORST', 'INDOBEST']));
  caso('marca sumida é pega', /sumiu INDOBEST/.test(problemaNoTexto(loja, ['48V'])));
  caso('propaganda da foto da loja pode sumir; cenário a mais não atrapalha', problemaNoTexto(loja, ['INDOBEST', '48V', 'VONDER']) === null);
  caso('leitura que falhou não passa', problemaNoTexto(null, ['INDOBEST']) === 'leitura falhou' && textosDaResposta('não li') === null);
  caso('pedido de leitura só da foto do produto', /PRODUTO desta foto/.test(pedidoTextos('https://x/f.jpg').messages[0].content[0].text));
  const H = new Date('2026-11-15T20:00:00Z');   // 17h de 15/11 em SP
  caso('dia de tudo: liga até o dia marcado e desliga sozinho no seguinte', cenaEmTudo(H, { cenaTodosAte: '2026-11-15' }) && cenaEmTudo(new Date('2026-11-16T02:30:00Z'), { cenaTodosAte: '2026-11-15' })
    && !cenaEmTudo(new Date('2026-11-16T03:30:00Z'), { cenaTodosAte: '2026-11-15' }) && !cenaEmTudo(H, {}) && !cenaEmTudo(H, { cenaTodosAte: 'sim' }));
  caso('dia de tudo: post comum vira destaque, Amazon não', ehDestaque(base, true) && !ehDestaque({ ...base, chave: 'amazon:B0AAAAAAAA' }, true) && !ehDestaque({ ...base, tipo: 'cupom' }, true));
  const mt = { cena: { dia: '2026-11-15', feitas: 5, tentativas: 6, ultimo: H.getTime() } };
  caso('dia de tudo: sem limite de 5 nem intervalo', podeCena(mt, H, { cenaPorDia: 5, cenaIntervalo: 120, cenaTodosAte: '2026-11-15' }) && !podeCena(mt, H, { cenaPorDia: 5, cenaIntervalo: 120 }));
  const rt = await comFotoEmCena(base, {}, H, { cenaPorDia: 5, cenaIntervalo: 120, cenaTodosAte: '2026-11-15' }, { fotoEmCena: async () => 'data:image/png;base64,QQ', confereCena: async () => ({ igual: true }) });
  caso('dia de tudo: toalha de R$40 ganha foto em cena', rt.cena === 'data:image/png;base64,QQ');
  const rc = { ...base, cena: 'data:image/png;base64,QQ' };
  caso('hospeda: troca a data:image pelo endereço guardado', (await hospedarCena(rc, { guardarImagem: async () => 'https://td.example/img/abc.jpg' })).cena === 'https://td.example/img/abc.jpg');
  caso('hospeda: encurtador fora do ar, segue com a data:image', (await hospedarCena(rc, { guardarImagem: async () => { throw new Error('x'); } })).cena === rc.cena
    && (await hospedarCena(rc, { guardarImagem: async () => null })).cena === rc.cena && (await hospedarCena(base, {})) === base);
  const ofCena = { chave: 'ml:1', texto: 'X\n\nSmart TV LG 65\n\n💵 De R$3.805,68 por R$3.261', imagem: 'https://td.example/img/abc.jpg', cena: true };
  caso('card do status com foto em cena leva c=1; sem cena, não', dadosDoStatus(ofCena).c === 1 && dadosDoStatus({ ...ofCena, cena: false }).c === undefined, dadosDoStatus(ofCena));
  const tv = { ...base, titulo: 'Smart TV LG 50"' };
  const rede = (igual, img = 'data:image/png;base64,QQ') => ({ fotoEmCena: async () => img, confereCena: async () => ({ igual, motivo: igual ? 'ok' : 'marca trocada' }) });
  let mm = {};
  let r = await comFotoEmCena(tv, mm, A, cfg, rede(true));
  caso('troca: conferida, vai a cena e a foto da loja fica', r.cena === 'data:image/png;base64,QQ' && r.imagem === tv.imagem && mm.cena.feitas === 1 && mm.cena.tentativas === 1, r);
  mm = {};
  r = await comFotoEmCena(tv, mm, A, cfg, rede(false));
  caso('troca: recusada duas vezes, sai a foto da loja', !r.cena && r.cena_log.length === 2 && mm.cena.feitas === 0 && mm.cena.tentativas === 2, r);
  mm = {};
  r = await comFotoEmCena(tv, mm, A, cfg, { fotoEmCena: async () => { throw new Error('fora'); }, confereCena: async () => ({ igual: true }) });
  caso('troca: IA fora do ar não derruba o post', r.titulo === tv.titulo && !r.cena);
  mm = {};
  r = await comFotoEmCena(base, mm, A, cfg, rede(true));
  caso('troca: post comum não gasta nada', r === base && !mm.cena);
  r = await comFotoEmCena(tv, {}, A, { cenaPorDia: 0 }, rede(true));
  caso('troca: GARIMPO_CENA_POR_DIA=0 desliga', r === tv);
  mm = { cena: { dia: '2026-11-15', feitas: 0, tentativas: 3, ultimo: 0 } };
  r = await comFotoEmCena(tv, mm, A, cfg, rede(false));
  caso('troca: teto de tentativas (2 por foto do dia)', mm.cena.tentativas === 4 && !r.cena, mm);
}

console.log('\n  reel das ofertas do dia (15/11)');
{
  const D = '2026-11-15', T = new Date('2026-11-15T22:10:00Z');   // 19h10 em SP
  const of = (nome, de, por, chave = 'ml:' + nome) => ({ texto: `X\n\n${nome}\n\n💵 De R$${de} por R$${por}`, imagem: `https://td.example/img/${nome}.jpg`, chave, quando: T.getTime() });
  const mem0 = () => ({ cenasDoDia: { dia: D, lista: [of('TV', 3805, 3261), of('Lavadora', 1599, 1499), of('Perfume', 189, 76), of('Fone', 100, 50), of('TV', 3805, 3261)] } });
  const lista = ofertasDoReel(mem0(), D);
  caso('reel: as 3 de maior desconto, sem repetir', lista.length === 3 && lista[0].n === 'Perfume' && lista[1].n === 'Fone' && lista[2].n === 'TV' && lista.every(o => /^https:/.test(o.f)), lista);
  caso('reel: de ontem não entra', ofertasDoReel(mem0(), '2026-11-16').length === 0);
  const longo = ofertasDoReel({ cenasDoDia: { dia: D, lista: [of('Caixa Caixinha De Som Bluetooth Pendrive Fm Sd Portátil 50w Preto Ipx4', 199, 99), of('Fone', 100, 50)] } }, D);
  caso('reel: nome longo sai curto no video e na legenda', longo[0].n === 'Caixa Caixinha De Som Bluetooth Pendrive Fm' && /1\. Caixa Caixinha De Som Bluetooth Pendrive Fm: de/.test(legendaDoReel(longo)), longo);
  const url = linkDoReel('https://td.example', 'segredo', lista, '15/11');
  caso('reel: link assinado', /^https:\/\/td\.example\/reel\?d=[\w-]+&a=[a-f0-9]{24}$/.test(url) && linkDoReel('https://td.example', 'segredo', lista.slice(0, 1), '15/11') === null);
  const leg = legendaDoReel(lista);
  caso('reel: legenda com #publi, preço e aviso, sem travessão', /#publi/.test(leg) && /de R\$ 189 por R\$ 76/.test(leg) && /Podem mudar/.test(leg) && !/[\u2013\u2014]/.test(leg), leg);
  const env = { META_IG_USER_ID: '1', META_ACCESS_TOKEN: 't', ENCURTADOR_URL: 'https://td.example', ENCURTADOR_SEGREDO: 'segredo' };
  const cfg = { reelOfertas: true, reelHora: 19 };
  const chamadas = [];
  const http = (status = 'FINISHED') => ({ httpRequest: async (o) => { chamadas.push(o.method + ' ' + o.url.split('?')[0]);
    if (/\/reel\?/.test(o.url)) return { statusCode: 200 };
    if (/\/media$/.test(o.url)) return { id: 'C1' };
    if (/fields=status_code/.test(o.url)) return { status_code: status };
    if (/media_publish/.test(o.url)) return { id: 'R1' };
    return {}; } });
  const m = mem0();
  caso('reel: antes das 19h não faz nada', await passoDoReel(m, new Date('2026-11-15T20:00:00Z'), cfg, http(), env) === null && !m.reelOfertas);
  caso('reel: desligado não faz nada', await passoDoReel(m, T, { reelOfertas: false }, http(), env) === null);
  let r = await passoDoReel(m, T, cfg, http(), env);
  caso('reel passo 1: pede o vídeo e cria o contêiner', r.passo === 'criou' && m.reelOfertas.container === 'C1' && chamadas.some(c => /\/reel$/.test(c)), { r, chamadas });
  r = await passoDoReel(m, T, cfg, http('IN_PROGRESS'), env);
  caso('reel passo 2: Meta processando, espera', r.passo === 'processando' && !m.reelOfertas.feito);
  r = await passoDoReel(m, T, cfg, http(), env);
  caso('reel passo 3: publica uma vez', r.passo === 'publicou' && m.reelOfertas.feito === 'R1' && await passoDoReel(m, T, cfg, http(), env) === null);
  const m2 = mem0();
  await passoDoReel(m2, T, cfg, http(), env);
  r = await passoDoReel(m2, T, cfg, http('ERROR'), env);
  caso('reel: Meta recusou, tenta de novo (até 3 no dia)', r.passo === 'meta_recusou' && !m2.reelOfertas.container && m2.reelOfertas.tent === 1);
  m2.reelOfertas.tent = 3;
  caso('reel: 3 tentativas, para no dia', await passoDoReel(m2, T, cfg, http(), env) === null);
  const m3 = { cenasDoDia: { dia: D, lista: [of('TV', 3805, 3261)] } };
  caso('reel: menos de 2 ofertas com foto em cena, não sai', (await passoDoReel(m3, T, cfg, http(), env)).passo === 'poucas_ofertas' && m3.reelOfertas.tent === 0);
  const m4 = mem0();
  r = await passoDoReel(m4, T, cfg, { httpRequest: async () => { throw new Error('fora'); } }, env);
  caso('reel: erro de rede não derruba o garimpo', r.passo === 'erro' && m4.reelOfertas.tent === 1);
}

console.log('\n  vendas da Shopee por período (15/11)');
{
  const A = new Date('2026-11-15T23:00:00Z');   // 20h de 15/11 em SP
  const ts = (iso) => Math.floor(Date.parse(iso) / 1000);
  const n = (iso, v, c) => ({ purchaseTime: ts(iso), totalCommission: String(c), orders: [{ items: [{ actualAmount: String(v) }] }] });
  const nodes = [n('2026-11-14T20:00:00-03:00', 50, 4), n('2026-11-10T10:00:00-03:00', 100, 6), n('2026-11-02T10:00:00-03:00', 30, 1.5), n('2026-10-22T10:00:00-03:00', 60, 3)];
  const p = vendasPorPeriodo(nodes, A);
  caso('vendas: ontem, 7 dias e mês separados', p.periodos && p.ontem.pedidos === 1 && p.ontem.comissao === 4 && p.semana.pedidos === 2 && p.semana.valor === 150 && p.mes.pedidos === 3 && p.mes.comissao === 11.5, p);
  caso('vendas: mês passado não entra no mês', vendasPorPeriodo([nodes[3]], A).mes.pedidos === 0);
  caso('vendas: 23h de ontem em SP conta como ontem', vendasPorPeriodo([n('2026-11-14T23:30:00-03:00', 10, 1)], A).ontem.pedidos === 1);
  let pedido;
  const pc = await coletarPainel({ membrosDoGrupo: async () => 5, cliques: async () => null, shopeeVendas: async (ini, fim) => { pedido = { ini, fim }; return nodes; } }, ['g1'], A);
  caso('painel: pede desde o dia 1º do mês', pedido.ini === ts('2026-11-01T00:00:00-03:00') && pc.shopee.mes.pedidos === 3, pedido);
  await coletarPainel({ membrosDoGrupo: async () => 5, cliques: async () => null, shopeeVendas: async (ini) => { pedido = { ini }; return []; } }, ['g1'], new Date('2026-12-01T15:00:00Z'));
  caso('painel: no dia 1º pede desde ontem (para mostrar ontem)', pedido.ini === ts('2026-11-30T00:00:00-03:00'));
  const t = textoResumo({ resumo: { lojas: { ml: 2 }, descartes: {} } }, A, guardarPainel({}, A, pc));
  caso('resumo: mostra ontem, 7 dias e mês', /Vendas na Shopee/.test(t) && /Ontem: 1 pedido, R\$ 50,00 em compras, comissão R\$ 4,00/.test(t) && /No mês: 3 pedidos/.test(t) && !/[\u2013\u2014]/.test(t), t);
}

console.log('\n  marca nova na foto em cena (15/11, caso AirPods)');
{
  caso('marca nova: true recusa, com o nome', marcaNovaDaResposta('```json\n{"marcaNova": true, "qual": "AirPods Pro"}\n```').nova === true && marcaNovaDaResposta('{"marcaNova": true, "qual": "AirPods Pro"}').qual === 'AirPods Pro');
  caso('marca nova: só passa com false explícito', marcaNovaDaResposta('{"marcaNova": false, "qual": "nenhuma"}').nova === false && marcaNovaDaResposta('{"marcaNova": "false"}').nova === true && marcaNovaDaResposta('não sei').nova === true);
  const pm = pedidoMarcaNova('https://x/a.jpg', 'data:image/png;base64,QQ');
  caso('pedido: as duas fotos e a pergunta de marca, inclusive em telas', pm.messages[0].content.length === 3 && /telas/.test(pm.messages[0].content[0].text) && /AirPods/.test(pm.messages[0].content[0].text));
  caso('cena: pede para não mostrar tela nem marca que não está no produto', /Never show a phone, computer or TV screen/.test(pedidoCena('https://x/a.jpg', 'Fone').messages[0].content[0].text));
}

console.log('\n  carrossel de achados (15/11)');
{
  caso('nome curto: corta no separador e em 44 letras, sem inventar', nomeCurto('Óculos De Sol Esportivos Polarizados Masculinos Para Ciclismo , Pesca') === 'Óculos De Sol Esportivos Polarizados'
    && nomeCurto('Mochila God Talent Notebook 40l Masculina Escolar Passeio') === 'Mochila God Talent Notebook 40l Masculina' && nomeCurto('Fone Bluetooth') === 'Fone Bluetooth');
  const SEG = new Date('2026-11-16T21:30:00Z');   // segunda 16/11, 18h30 em SP
  const br = (v) => String(v).replace('.', ',');   // a legenda do grupo usa vírgula: R$18,60
  const of = (nome, de, por, h = 24) => ({ texto: `X\n\n${nome}\n\n💵 De R$${br(de)} por R$${br(por)}`, imagem: `https://td.example/img/${nome}.jpg`, chave: 'ml:' + nome, quando: SEG.getTime() - h * 36e5 });
  const barato = [of('Oculos', 27, 18.6), of('Airdots', 52, 20.47), of('Carregador', 32.9, 26.99), of('Chinelo', 70, 34.9), of('Mochila', 59.9, 37.99), of('Garrafa', 40, 30)];
  let a = ofertasDosAchados({ cenasSemana: [...barato, of('TV', 3805, 3261)] }, SEG);
  caso('achados: 4+ até R$ 50 vira "abaixo de R$ 50", os 5 de maior desconto, do mais barato ao mais caro', a.t === 'abaixo de R$ 50' && a.o.length === 5 && a.o[0].n === 'Oculos' && !a.o.some(o => o.n === 'Carregador' || o.n === 'TV') && a.o.every((o, i, l) => !i || l[i - 1].por <= o.por), a);
  a = ofertasDosAchados({ cenasSemana: [of('A', 100, 60), of('B', 120, 80), of('C', 150, 90), of('D', 130, 95), of('E', 40, 30)] }, SEG);
  caso('achados: senão "abaixo de R$ 100"', a.t === 'abaixo de R$ 100' && a.o.length === 5);
  a = ofertasDosAchados({ cenasSemana: [of('TV', 3805, 3261), of('Geladeira', 4000, 3000), of('Notebook', 3000, 2500)] }, SEG);
  caso('achados: senão os maiores descontos da semana (3 ou mais)', a.t === '' && a.o.length === 3);
  caso('achados: menos de 3, não sai; mais de 7 dias e já usadas não entram', ofertasDosAchados({ cenasSemana: [of('A', 10, 5), of('B', 10, 5)] }, SEG).o.length === 0
    && ofertasDosAchados({ cenasSemana: barato.map(o => ({ ...o, quando: SEG.getTime() - 8 * 864e5 })) }, SEG).o.length === 0
    && ofertasDosAchados({ cenasSemana: barato, achadosUsados: barato.map(o => o.chave) }, SEG).o.length === 0);
  const ach = ofertasDosAchados({ cenasSemana: barato }, SEG);
  const urls = linksDosAchados('https://td.example', 'segredo', ach);
  caso('achados: uma tela por oferta mais capa e fecho, assinadas', urls.length === 7 && /^https:\/\/td\.example\/achados\?d=[\w-]+&a=[a-f0-9]{24}&i=0$/.test(urls[0]) && urls[6].endsWith('&i=6'));
  const leg = legendaDosAchados(ach);
  caso('achados: legenda com #publi, dia de cada oferta, aviso e pergunta', /#publi/.test(leg) && /em \d\d\/\d\d/.test(leg) && /Podem ter mudado/.test(leg) && /Comenta o número/.test(leg) && !/[\u2013\u2014]/.test(leg), leg);
  const env = { META_IG_USER_ID: '1', META_ACCESS_TOKEN: 't', ENCURTADOR_URL: 'https://td.example', ENCURTADOR_SEGREDO: 'segredo' };
  const cfg = { achados: true, achadosHora: 18 };
  let n = 0;
  const http = (st = 'FINISHED') => ({ httpRequest: async (o) => {
    if (/\/achados\?/.test(o.url)) return { statusCode: 200 };
    if (/\/media$/.test(o.url)) return { id: o.body.media_type === 'CAROUSEL' ? 'CAR' : 'F' + (++n) };
    if (/fields=status_code/.test(o.url)) return { status_code: st };
    if (/media_publish/.test(o.url)) return { id: 'P1' };
    return {}; } });
  const m = { cenasSemana: barato };
  caso('achados: terça não sai; antes das 18h não sai; desligado não sai', await passoDosAchados(m, new Date('2026-11-17T21:30:00Z'), cfg, http(), env) === null
    && await passoDosAchados(m, new Date('2026-11-16T19:00:00Z'), cfg, http(), env) === null && await passoDosAchados(m, SEG, { achados: false }, http(), env) === null);
  let r = await passoDosAchados(m, SEG, cfg, http(), env);
  caso('achados passo 1: pede as telas e cria os 7 itens', r.passo === 'itens' && m.achadosIG.filhos.length === 7, r);
  r = await passoDosAchados(m, SEG, cfg, http('IN_PROGRESS'), env);
  caso('achados passo 2: itens processando, espera', r.passo === 'processando_itens');
  r = await passoDosAchados(m, SEG, cfg, http(), env);
  caso('achados passo 2: cria o carrossel', r.passo === 'carrossel' && m.achadosIG.container === 'CAR');
  r = await passoDosAchados(m, SEG, cfg, http(), env);
  caso('achados passo 3: publica e marca as ofertas usadas', r.passo === 'publicou' && m.achadosIG.feito === 'P1' && m.achadosUsados.length === 5 && await passoDosAchados(m, SEG, cfg, http(), env) === null);
  const m2 = { cenasSemana: barato };
  await passoDosAchados(m2, SEG, cfg, http(), env);
  r = await passoDosAchados(m2, SEG, cfg, http('ERROR'), env);
  caso('achados: Meta recusou um item, recomeça (até 3 no dia)', r.passo === 'meta_recusou_item' && !m2.achadosIG.filhos && m2.achadosIG.tent === 1);
  r = await passoDosAchados({ cenasSemana: barato }, SEG, cfg, { httpRequest: async () => { throw new Error('fora'); } }, env);
  caso('achados: erro de rede não derruba o garimpo', r.passo === 'erro');
}

console.log('\n=== Mix de categorias (19/11) ===');
{
  const exemplos = {
    mercado: ['Sabão em Pó Omo Lavagem Perfeita 1,6kg', 'Papel Higiênico Neve Folha Tripla 24 rolos', 'Café 3 Corações Tradicional 500g', 'Kit Creme Dental Colgate 4 unidades', 'Desinfetante Lysoform 1L'],
    beleza: ['Perfume Malbec Gold 100ml', 'Protetor Solar Facial La Roche-Posay', 'Secador de Cabelo Taiff 2000W', 'Hidratante Corporal Nivea Milk'],
    moda: ['Tênis Nike Revolution 7', 'Kit 3 Cuecas Boxer', 'Bermuda Tactel Masculina', 'Meias Puma Kit 6 pares'],
    games: ['Console PlayStation 5 Slim', 'Grand Theft Auto VI PS5', 'Controle Xbox Series sem fio'],
    eletro: ['Air Fryer Mondial 4L', 'Geladeira Electrolux Frost Free 431L', 'Máquina de Lavar Brastemp 12kg', 'Liquidificador Oster 1400W'],
    eletronico: ['Smart TV Samsung 55" Crystal', 'Celular Motorola Moto G85', 'Fone Bluetooth JBL Tune 520BT', 'Notebook Lenovo IdeaPad'],
    casa: ['Jogo de Panelas Tramontina 5 peças', 'Garrafa Térmica Stanley 1L', 'Jogo de Lençol Queen 400 fios'],
    esporte: ['Whey Protein Growth 1kg', 'Creatina Dark Lab 500g'],
    ferramentas: ['Parafusadeira Furadeira 48V com 2 baterias', 'Lavadora de Alta Pressão Kärcher K2'],
  };
  const erros = [];
  for (const [cat, nomes] of Object.entries(exemplos)) for (const n of nomes) if (categoriaDoItem(n) !== cat) erros.push([n, categoriaDoItem(n), cat]);
  caso('categoria pelo nome nos exemplos', !erros.length, erros);
  caso('nome vazio ou desconhecido: outros', categoriaDoItem('') === 'outros' && categoriaDoItem('Kit Misterioso Sortido') === 'outros');
  caso('metas somam 100%', Math.abs(Object.values(MIX_PADRAO).reduce((a, b) => a + b, 0) - 1) < 1e-9);

  const cfgMix = { mix: MIX_PADRAO, carosPorDia: 6 };
  caso('sem nada no dia: mercado falta mais que eletrônico', faltaNoMix('mercado', {}, cfgMix, 13) > faltaNoMix('eletronico', {}, cfgMix, 13));
  caso('com muito mercado no dia: eletrônico passa na frente', faltaNoMix('eletronico', { mix: { mercado: 8 } }, cfgMix, 13) > faltaNoMix('mercado', { mix: { mercado: 8 } }, cfgMix, 13));
  caso('de manhã o dia a dia ganha um empurrão; à noite, o desejo', faltaNoMix('mercado', {}, cfgMix, 9) > faltaNoMix('mercado', {}, cfgMix, 15)
    && faltaNoMix('games', {}, cfgMix, 20) > faltaNoMix('games', {}, cfgMix, 15));
  caso('caro: só depois do teto do dia', !caroDemais(1500, { caros: 5 }, cfgMix) && caroDemais(1500, { caros: 6 }, cfgMix) && !caroDemais(900, { caros: 9 }, cfgMix) && !caroDemais(1500, { caros: 9 }, { carosPorDia: 0 }));

  const SAB = 'Kit Sabonete Dove 6 unidades\n\n🔥 Por: R$ 32\n\n🛒 Link: https://link.amazon/Bccc';
  const canais = () => ({ canalum: pagina(post('canalum/70', min(5), P1, 'https://cdn1.telesco.pe/file/f70'), post('canalum/71', min(20), SAB, 'https://cdn1.telesco.pe/file/f71')) });
  const C = { ...CFG, eletronicoACada: 2, mix: MIX_PADRAO, carosPorDia: 6 };
  const r1 = await garimpar({ canais: canais(), agora: AGORA, cfg: C, mem: { ...memNova(), semEletronico: 1 }, rede });
  caso('mix ligado: o sabonete (mercado) antes do monitor mais novo, mesmo na vez do eletrônico', r1.chave === 'amazon:B0CCCCCCCC', r1);
  const r2 = await garimpar({ canais: canais(), agora: AGORA, cfg: C, mem: { ...memNova(), mix: { mercado: 9, beleza: 3 } }, rede });
  caso('mix ligado com mercado de sobra: vai o monitor', r2.chave === 'amazon:B0AAAAAAAA', r2);
  const r3 = await garimpar({ canais: canais(), agora: AGORA, cfg: { ...C, mix: null }, mem: { ...memNova(), semEletronico: 1 }, rede });
  caso('GARIMPO_MIX=nao: volta a vez do eletrônico', r3.chave === 'amazon:B0AAAAAAAA', r3);
  const TV = 'Smart TV Teste 65 4K\n\n🔥 Por: R$ 2.999 no Pix\n\n🛒 Link: https://amzn.to/aaa';
  const SAB2 = 'Kit Sabonete Dove 6 unidades\n\n🔥 Por: R$ 32\n\n🛒 Link: https://link.amazon/Bccc';
  const canais2 = () => ({ canalum: pagina(post('canalum/80', min(5), TV, 'https://cdn1.telesco.pe/file/f80'), post('canalum/81', min(20), SAB2, 'https://cdn1.telesco.pe/file/f81')) });
  const r4 = await garimpar({ canais: canais2(), agora: AGORA, cfg: C, mem: { ...memNova(), mix: { mercado: 9 }, caros: 6 }, rede });
  caso('teto de caros atingido: a TV vai para o fim mesmo com eletrônico faltando', r4.chave === 'amazon:B0CCCCCCCC', r4);
  const SH = [
    { nome: 'Fone Bluetooth Teste', preco: 20, desconto: 45, comissao: 0.40, foto: 'f', link: 'https://s.shopee.com.br/B', chave: 'shopee:2.22' },
    { nome: 'Detergente Ypê Kit 6', preco: 12, desconto: 40, comissao: 0.05, foto: 'f', link: 'https://s.shopee.com.br/A', chave: 'shopee:1.11' } ];
  const s1 = await garimpar({ canais: {}, shopee: SH, agora: AGORA, cfg: { ...C, shopee: true }, mem: { ...memNova(), postados: 2 }, rede });
  caso('Shopee com mix: o detergente (mercado) antes da maior comissão', s1.link === 'https://s.shopee.com.br/A', s1);

  const m = memNova();
  caso('memória do dia começa com o mix zerado', JSON.stringify(m.mix) === '{}' && m.caros === 0);
  registrarPostado(m, { chave: 'amazon:A', tipo: 'produto', categoria: 'mercado' }, AGORA);
  registrarPostado(m, { chave: 'amazon:B', tipo: 'produto', categoria: 'eletronico', caro: true }, AGORA);
  registrarPostado(m, { chave: 'cupom:C', tipo: 'cupom', categoria: 'outros' }, AGORA);
  caso('conta categoria e caro; cupom fica fora', m.mix.mercado === 1 && m.mix.eletronico === 1 && !m.mix.outros && m.caros === 1, m);
  const novoDia = arrumarMemoria({ ...m }, new Date(AGORA.getTime() + 864e5));
  caso('no dia seguinte o mix zera', JSON.stringify(novoDia.mix) === '{}' && novoDia.caros === 0);
  caso('anotarMix sem categoria não faz nada', JSON.stringify(anotarMix({}, { tipo: 'produto' })) === '{}');
}

console.log('\n=== Canal oficial da Magalu no WhatsApp (20/11) ===');
{
  const MAGALU = Object.keys(CANAIS_OFICIAIS).find(k => CANAIS_OFICIAIS[k] === 'magalu-oficial');
  const LEGENDA = 'Olha que legal esses potes! Sua cozinha vai ficar super organizada! 📦✨\n\n*Produto:* Jogo de Potes de Vidro Teste com Tampa 7 Peças\n\n💰 *Preço:* ```R$ 77,50```\n\n_👉 Garanta o seu agora:_\n\nhttps://maga.lu/teste1';
  const corpo = (extra = {}) => ({ isNewsletter: true, isGroup: false, fromMe: false, isEdit: false, phone: MAGALU, messageId: '3EB0TESTE000000001', momment: AGORA.getTime() - 10 * 6e4,
    chatName: 'Magalu', image: { imageUrl: 'https://f004.example.com/file/temp/foto-teste.jpg', caption: LEGENDA, mimeType: 'image/jpeg' }, ...extra });
  const p = postDoCanalOficial(corpo());
  caso('post do canal da Magalu vira post no formato do canal', p && p.id === 'magalu-oficial/3EB0TESTE000000001' && p.foto === 'https://f004.example.com/file/temp/foto-teste.jpg'
    && p.quando === min(10) && p.links.join() === 'https://maga.lu/teste1' && p.canal === 'magalu-oficial', p);
  caso('canal que nao esta na lista (Mercado Livre, Amazon): fica de fora', postDoCanalOficial(corpo({ phone: '120363000000000099@newsletter' })) === null);
  caso('post so de texto, sem foto, ou editado: fica de fora', postDoCanalOficial(corpo({ image: undefined, text: { message: LEGENDA } })) === null
    && postDoCanalOficial(corpo({ isEdit: true })) === null && postDoCanalOficial(corpo({ image: { imageUrl: 'https://x.example/f.jpg', caption: '' } })) === null);
  caso('mensagem de grupo (nao canal): fica de fora', postDoCanalOficial(corpo({ isNewsletter: false, isGroup: true })) === null);
  const l = lerPost(LEGENDA);
  caso('le o post da Magalu: nome sem o rotulo "Produto:", preco e link', l.tipo === 'produto' && l.nome === 'Jogo de Potes de Vidro Teste com Tampa 7 Peças' && l.preco === 77.5 && l.link === 'https://maga.lu/teste1', l);
  const r = await garimpar({ canais: {}, oficiais: [p], agora: AGORA, cfg: CFG, mem: memNova(), rede });
  caso('garimpo posta a oferta do canal com o link da SUA loja', r.acao === 'postar' && r.link.startsWith('https://www.magazinevoce.com.br/magazineminhaloja/jogo-de-potes-teste-7-pecas/p/111222333/') && r.chave === 'magalu:111222333', r);
  caso('o link sai sem o rastreio da Magalu (partner_id, utm) e com o vendedor', !/partner_id|utm_/.test(r.link) && /seller_id=magazineluiza/.test(r.link) && r.texto.includes(r.link), r.link);
  caso('sai com a foto do post, o preco do post e nada da conversa do canal', r.imagem === p.foto && /R\$77,50|R\$ ?77,5/.test(r.texto) && !/Olha que legal|Garanta o seu/.test(r.texto), r.texto);
  const velho = await garimpar({ canais: {}, oficiais: [{ ...p, id: 'magalu-oficial/3EB0TESTE000000002', quando: min(150) }], agora: AGORA, cfg: CFG, mem: memNova(), rede });
  caso('post do canal com mais de 2 horas: nao posta (preco pode ter mudado)', velho.acao !== 'postar', velho);
  const mem = memNova(); mem.vistos[p.id] = AGORA.getTime() - 6e4;
  caso('post do canal ja visto: nao tenta de novo', (await garimpar({ canais: {}, oficiais: [p], agora: AGORA, cfg: CFG, mem, rede })).acao !== 'postar');
}

console.log(`\n  ${ok}/${ok + mau} PASS`);
if (mau) process.exitCode = 1;
