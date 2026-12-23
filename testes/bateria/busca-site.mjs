// Bateria da busca do site (fluxo 11), sem rede: a Shopee é simulada, com produtos e lojas inventados.
// O que não pode: responder sem a chave, deixar passar anúncio fora da regra que a página promete, gastar a cota
// da Shopee que o garimpo usa, ou devolver alguma senha na resposta.
import crypto from 'node:crypto';
import { buscaTermo, buscaChaveConfere, buscaCorpoShopee, buscaAssinatura, buscaChaveShopee, buscaLerShopee, buscaPassa, buscaNoNome,
  buscaItens, buscaNomeLimpo, buscaLojaMagalu, buscaModelos, buscaTemCota, buscaNoSite } from '../../lib/busca-site.mjs';
import { shopeeAutorizacao, lerOfertasShopee, lojaConfiavel, lojaMagalu, chaveProduto } from '../../lib/ofertas.mjs';
import { rodar, pegarCodigo, caso, igual, verdade, placar } from './executar.mjs';

const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
// Um anúncio como a API da Shopee devolve (tudo inventado).
const no = (n, extra = {}) => ({
  productName: `Produto ${n}`, priceMin: '100', priceMax: '100', priceDiscountRate: 10, commissionRate: '0.05',
  imageUrl: `https://down-br.img.susercontent.com/file/foto${n}`, productLink: `https://shopee.com.br/product/1000/${n}`,
  offerLink: `https://s.shopee.com.br/link${n}`, ratingStar: '4.8', sales: 300, shopName: 'Loja Teste', shopType: [], ...extra });
const resposta = (nodes) => JSON.stringify({ data: { productOfferV2: { nodes } } });
const ENV = { SHOPEE_APP_ID: '111', SHOPEE_SECRET: 'segredo-da-shopee', ML_ETIQUETA: 'etiquetateste', ML_MATT_TOOL: '123456',
  AMAZON_TAG: 'tagteste-20', MAGALU_LOJA: 'lojateste' };
const T0 = Date.parse('2026-12-23T18:00:00Z');

console.log('\n=== Termo ===');
await caso('minúsculo, sem símbolo, espaços juntos', async () => {
  igual(buscaTermo('  Air   FRYER!!  '), 'air fryer');
  igual(buscaTermo('fone <script>alert(1)</script>'), 'fone script alert 1 script');
  igual(buscaTermo('cafeteira elétrica 110v'), 'cafeteira elétrica 110v');
  igual(buscaTermo('ssd 1tb m.2 + dissipador'), 'ssd 1tb m.2 + dissipador');
});
await caso('curto demais, vazio, só símbolo ou longo demais: null', async () => {
  for (const t of ['', ' ', 'a', '!!!', null, undefined, 'x'.repeat(61)]) igual(buscaTermo(t), null, JSON.stringify(t));
});
await caso('só pontuação, ou uma letra com pontuação, não é busca; duas letras ou números já valem', async () => {
  for (const t of ['..', '--', '+ +', ', ,', '.-+,', 'c++', 'a.']) igual(buscaTermo(t), null, JSON.stringify(t));
  for (const t of ['tv', '4k', 'a1', 'c++ livro', 'ó2']) igual(buscaTermo(t), t, t);
});
await caso('no máximo 8 palavras, e normalizar de novo não muda nada', async () => {
  igual(buscaTermo('um dois tres quatro cinco seis sete oito nove dez'), 'um dois tres quatro cinco seis sete oito');
  for (const t of ['Air Fryer 4L', 'Tênis  Nike "Air"', 'c++ livro']) igual(buscaTermo(buscaTermo(t)), buscaTermo(t));
});

console.log('\n=== Chave ===');
await caso('só a chave certa confere', async () => {
  const h = sha('chave-de-teste');
  verdade(buscaChaveConfere('chave-de-teste', h), 'a chave certa tinha que passar');
  verdade(buscaChaveConfere('chave-de-teste', h.toUpperCase()), 'hash em maiúscula também vale');
  for (const k of ['chave-de-teste ', 'outra', '', null, undefined, h]) verdade(!buscaChaveConfere(k, h), `passou com ${JSON.stringify(k)}`);
});
await caso('hash torto ou vazio nunca confere', async () => {
  for (const h of ['', null, 'abc', 'z'.repeat(64)]) verdade(!buscaChaveConfere('qualquer', h), `conferiu com hash ${JSON.stringify(h)}`);
});

console.log('\n=== Leitura e regra ===');
await caso('o pedido leva o termo entre aspas seguras e a ordem', async () => {
  const c = JSON.parse(buscaCorpoShopee('fone "x"', 1, 30)).query;
  verdade(c.includes('keyword:"fone \\"x\\""') && c.includes('sortType:1') && c.includes('limit:30') && c.includes('priceMax'), c);
});
await caso('lê preço, nota, vendas e o preço máximo', async () => {
  const [a] = buscaLerShopee(resposta([no(1, { priceMin: '209.9', priceMax: '259.9', sales: 16881, ratingStar: '4.9', shopType: [1] })]));
  igual([a.preco, a.precoMax, a.vendas, a.nota, a.tipoLoja], [209.9, 259.9, 16881, 4.9, [1]]);
  igual(buscaLerShopee('nao é json'), []);
  igual(buscaLerShopee({ errors: [{ message: 'error [10000]: System Error' }] }), []);
});
await caso('fora: nota baixa, sem nota, nota zero, poucas vendas, caro em loja comum', async () => {
  const o = (x) => buscaLerShopee(resposta([no(1, x)]))[0];
  verdade(buscaPassa(o({})), 'o anúncio bom tinha que passar');
  verdade(!buscaPassa(o({ ratingStar: '4.4' })), 'nota 4,4 passou');
  verdade(!buscaPassa(o({ ratingStar: '0' })), 'sem avaliação (nota 0) passou');
  verdade(!buscaPassa(o({ ratingStar: null })), 'sem nota na resposta passou');
  verdade(!buscaPassa(o({ sales: 49 })), '49 vendas passou');
  verdade(!buscaPassa(o({ sales: null })), 'sem vendas na resposta passou');
  verdade(!buscaPassa(o({ priceMin: '1000' })), 'R$ 1.000 em loja comum passou');
  verdade(buscaPassa(o({ priceMin: '1000', shopType: [1] })) && buscaPassa(o({ priceMin: '2500', shopType: [4] })), 'caro em loja oficial ou indicada tinha que passar');
  verdade(buscaPassa(o({ priceMin: '999.99' })), 'R$ 999,99 em loja comum tinha que passar');
});
await caso('de R$ 1.000 para cima vale também para a opção mais cara do anúncio', async () => {
  const o = (x) => buscaLerShopee(resposta([no(1, x)]))[0];
  verdade(!buscaPassa(o({ priceMin: '999', priceMax: '4500' })), 'opção de R$ 4.500 em loja comum passou por causa da opção de R$ 999');
  verdade(buscaPassa(o({ priceMin: '999', priceMax: '4500', shopType: [1] })) && buscaPassa(o({ priceMin: '999', priceMax: '4500', shopType: [2] })), 'em loja oficial ou indicada tinha que passar');
  verdade(buscaPassa(o({ priceMin: '120', priceMax: '999.99' })), 'opções até R$ 999,99 em loja comum tinham que passar');
  verdade(buscaPassa({ nota: 4.8, vendas: 300, preco: 500, tipoLoja: [] }) && !buscaPassa({ nota: 4.8, vendas: 300, preco: 500, precoMax: 1000, tipoLoja: [] }), 'sem preço máximo vale o preço; com ele, o maior');
});
console.log('\n=== O nome do anúncio: é o produto buscado, um acessório ou outra coisa? ===');
const nome = (n, t) => { const a = buscaNoNome(n, t); return !a.tem ? 'sem o termo' : a.acessorio ? 'acessório' : 'produto'; };
await caso('o produto, com o termo no começo ou depois da marca e do tipo', async () => {
  for (const [n, t] of [['Air Fryer Britânia 4,2L', 'air fryer'], ['Fritadeira Elétrica Air Fryer 5L', 'air fryer'], ['Fone de Ouvido Bluetooth Sem Fio', 'fone bluetooth'],
    ['SPOETRY M16 Fone de ouvido Bluetooth', 'fone bluetooth'], ['Console PlayStation 5 Slim Edição Disk 1TB SSD - PS5', 'ps5'], ['Usado: iPhone 13 128GB Estelar', 'iphone 13'],
    ['2026 Novo Relógio Smartwatch S20', 'smartwatch']]) igual(nome(n, t), 'produto', n);
});
await caso('acessório: "para", "pra", "p/" ou "compatível com" antes do termo', async () => {
  for (const [n, t] of [['Forma de Silicone para Air Fryer', 'air fryer'], ['Papel Manteiga P/ Air Fryer 100un', 'air fryer'], ['Capa pra iPhone 13', 'iphone 13'],
    ['Película compatível com iPhone 13', 'iphone 13'], ['AIM THUMBSTICKS para Playstation Ps4 e Ps5', 'ps5'],
    ['Pururuca Listrada OU LISA Pellet para Fritar | Óleo, Air Fryer', 'air fryer']]) igual(nome(n, t), 'acessório', n);
});
await caso('acessório: nome de acessório abrindo o anúncio, antes do termo', async () => {
  for (const [n, t] of [['Suporte PS5 Base De Mesa Vertical', 'ps5'], ['Controle sem fio PS5 DualSense Gray Camouflage', 'ps5'], ['Logo Playstation 5 - Ps5 retrô 3D', 'ps5'],
    ['50 Forma Air Fryer Descartável Protetora Redonda', 'air fryer'], ['Botão Airfryer Regulador Timer Temperatura', 'air fryer'],
    ['Mochila Bolsa Reforçada Notebook Resistente', 'notebook'], ['Teclado e mouse sem fio\u2014Compatível com tablet，Notebook e celular', 'notebook'],
    ['Kit Mousepad Cores mais Suporte Notebook Tablet', 'notebook'], ['Pulseira Relogio Smartwatch Nylon Sport', 'smartwatch'],
    ['Kit 2 Películas De Vidro 3D iPhone 11 12 13 Pro Max', 'iphone 13']]) igual(nome(n, t), 'acessório', n);
});
await caso('acessório colado logo depois do termo; mais longe no nome não conta', async () => {
  igual(nome('iPhone 13 Capa Silicone Aveludada', 'iphone 13'), 'acessório');
  igual(nome('PS5 Suporte Vertical com Cooler', 'ps5'), 'acessório');
  igual(nome('Smartwatch WL23 PRO 46mm 2026 3 Pulseiras inteligente GPS', 'smartwatch'), 'produto');
  igual(nome('Relógio Smartwatch 7 Pulseiras Smartwatch 7 Em 1', 'smartwatch'), 'produto');
  igual(nome('Apple iPhone 13 128GB + Capa de brinde', 'iphone 13'), 'produto');
});
await caso('quem busca o próprio acessório acha o acessório como produto', async () => {
  for (const [n, t] of [['Capa para iPhone 13 Silicone', 'capa para iphone 13'], ['Capa iPhone 13 Silicone', 'capa iphone 13'], ['Suporte PS5 Vertical', 'suporte ps5'],
    ['Controle sem fio PS5 DualSense', 'controle ps5'], ['Forma de Silicone para Air Fryer', 'forma para air fryer'], ['Mochila para Notebook 15.6', 'mochila']])
    igual(nome(n, t), 'produto', `${n} / ${t}`);
});
await caso('junto ou separado, singular ou plural: o termo é achado do mesmo jeito', async () => {
  igual(nome('Kit 100 Forma Airfryer Quadrada Descartável', 'air fryer'), 'acessório');
  igual(nome('Airfryer Mondial 4L', 'air fryer'), 'produto');
  igual(nome('T55 Pro Max Smart Watch Com 4 Earbuds', 'smartwatch'), 'produto');
  igual(nome('SSD NVMe 1 TB Kingston NV3', 'ssd 1tb'), 'produto');
  igual(nome('Senbenbao X55 Fones De Ouvido TWS Sem Fio Bluetooth', 'fone bluetooth'), 'produto');
  igual(nome('Fone Bluetooth Sem Fio TWS', 'fones bluetooth'), 'produto');
});
await caso('pedaço de outra palavra não é o termo; faltou palavra do termo, não tem o termo', async () => {
  for (const [n, t] of [['Microfone Bluetooth de Lapela', 'fone bluetooth'], ['Airpods Pro 2 Fryer', 'air fryer'], ['TVBox 4K Android', 'tv'], ['Caixa de Som Portátil', 'fone bluetooth'],
    ['Pulseira Silicone para Apple Watch 38 40 41mm', 'smartwatch'], ['SSD 480GB Kingston', 'ssd 1tb'], ['iPhone 12 64GB', 'iphone 13'], ['', 'air fryer']])
    igual(nome(n, t), 'sem o termo', n);
});

// Anúncio no formato que buscaLerShopee devolve. Os nomes abaixo foram lidos na Shopee em 23/12/2026 (cortados; onde o
// corte tirou o termo, ele voltou para o fim do nome). Lojas e links são inventados.
let serie = 0;
const an = (n, preco, vendas, nota = 4.8, tipoLoja = []) => { serie++; return { nome: n, preco, precoMax: preco, foto: `https://cf.shopee.com.br/file/f${serie}`,
  link: `https://s.shopee.com.br/l${serie}`, chave: `shopee:1.${serie}`, nota, vendas, loja: 'Loja Teste', tipoLoja }; };
const resumo = (r) => r.itens.map(i => `${i.outro ? 'outro' : 'produto'} ${i.nome.slice(0, 22)}`);

await caso('plural e singular: quem busca "ventiladores" acha "Ventilador", e o contrário', async () => {
  for (const [n, t] of [['Ventilador de Mesa 40cm', 'ventiladores'], ['Kit 2 Ventiladores de Mesa', 'ventilador'], ['Colchões Casal Mola', 'colchão'],
    ['Colchão Casal Mola', 'colchões'], ['Anel de Prata 925', 'anéis'], ['Kit Anéis Femininos', 'anel'], ['Batom Matte Vermelho', 'batons'],
    ['Kit 3 Batons Matte', 'batom'], ['Fone de Ouvido Bluetooth', 'fones bluetooth'], ['Celulares Xiaomi 128GB', 'celular xiaomi'],
    ['Kit 10 Peças Cueca Boxer', 'cueca boxer']]) igual(nome(n, t), 'produto', `${t} / ${n}`);
  for (const [n, t] of [['Tênis Red Nike', 'redes'], ['Microfone de Lapela', 'fones'], ['Papel de Parede Sala', 'sala papeis picados'], ['Anelar Luz LED', 'anel']])
    igual(nome(n, t), 'sem o termo', `${t} / ${n}`);
});

console.log('\n=== A ordem na tela (nomes reais) ===');
await caso('ps5: o console na frente; grip, suporte, capa, controle e o resto depois, pelos mais vendidos', async () => {
  const parecidos = [an('Console PlayStation 5 Slim Edição Disk 1TB SSD - PS5', 5399, 204, 5, [1])];
  const vendidos = [an('Par de Grip borracha Protetora de Silicone para Analógicos de Controles PS5', 4, 2290, 4.9, [2]),
    an('Suporte Gamer Porta Controle Videogame Para Ps4 Xbox Ps5 Fone', 15, 1224, 4.5, [2]), an('Cabo de Energia 2 Pinos Bipolar 1,5m P/ Ps3 Ps4 Ps5 TV Monitor', 13, 1565, 4.9),
    an('Grip Silicone Analógico PS5 PS4 Xbox Series One 360 Switch Wii', 13, 1477, 5, [2]), an('Logo Playstation 5 - Ps5 retrô 3D', 13, 517, 4.9, [2]),
    an('Chave Torx T8 com furo guia para abrir console PS3 PS4 PS5 Xbox', 13, 981, 4.9), an('Capa para PS5 Horizontal Preta Impermeável FAT Slim Antipoeira', 18, 913, 4.7, [2]),
    an('Controle sem fio PS5 DualSense Gray Camouflage', 439, 258, 5, [1]), an('Headset Gamer RGB Sem Fio Wireless 2.4GHz Bluetooth 5.3 PS5', 207, 283, 4.9, [2]),
    an('Controle Playstation 5 Sem Fio Dualsense Branco - PS5', 520, 84, 5, [1])];
  const r = buscaItens([parecidos, vendidos], 'ps5');
  igual(resumo(r).slice(0, 4), ['produto Console PlayStation 5 ', 'outro Par de Grip borracha P', 'outro Cabo de Energia 2 Pino', 'outro Grip Silicone Analógic']);
  igual([r.itens.length, r.itens.filter(i => !i.outro).length], [11, 1], 'o headset de R$ 207 custa 26 vezes menos que o console: desce para os outros');
});
await caso('air fryer: as fritadeiras pelos mais vendidos; forma, botão e brinquedo depois; o que nem cita o termo sai', async () => {
  const parecidos = [an('50 Forma Air Fryer Descartável Protetora Redonda Airfryer 16cm', 12, 162, 4.7), an('Botão Airfryer Regulador Timer Temperatura Air Fryer Cadence', 13, 135, 4.9)];
  const vendidos = [an('Kit 50 a 300 Formas Descartável Para Airfryer Antiaderente', 12, 9867, 4.8, [2]), an('Air Fryer Britânia 4,2L Dura Mais 1500W BFR38', 210, 16881, 4.9, [1]),
    an('Fritadeira Air Fryer Itatiaia 3,5 Litros 127V Sem Óleo', 180, 3963, 4.9, [1]), an('Fritadeira Elétrica Air Fryer Mondial Family AF-30 3,5L Preta', 218, 2719, 4.9, [1]),
    an('Pururuca Listrada OU LISA Pellet para Fritar | Óleo, Air Fryer', 10, 1267, 4.9), an('Kit 12/24/36 Forminhas Silicone Cupcake Empadinha Air Fryer', 12, 4781, 4.9),
    an('Air Fryer Mondial Forno Oven AFON-12L-BI Preto e Inox 12L', 526, 2979, 5, [1]), an('Kit Cozinha Brinquedo Infantil Fogão Forno Panelinhas Air Fryer', 30, 1719, 4.7, [2]),
    an('Fritadeira Air Fryer Fmaxx Smart Fry 3,5 Litros Preto', 180, 2394, 4.9), an('Adaptador de Tomada Ultra Resistente de Porcelana para Secador', 13, 2283, 4.8, [2]),
    an('Kit 12/24/36 Forminhas Silicone Cupcake Empadinha Air Fryer', 10, 841, 4.9)];
  const r = buscaItens([parecidos, vendidos], 'air fryer');
  igual(resumo(r), ['produto Air Fryer Britânia 4,2', 'produto Fritadeira Air Fryer I', 'produto Air Fryer Mondial Forn', 'produto Fritadeira Elétrica Ai', 'produto Fritadeira Air Fryer F',
    'outro Kit 50 a 300 Formas De', 'outro Kit 12/24/36 Forminhas', 'outro Kit Cozinha Brinquedo ', 'outro Pururuca Listrada OU L', 'outro 50 Forma Air Fryer Des', 'outro Botão Airfryer Regulad']);
  igual([r.achados, r.itens.find(i => i.nome.startsWith('Kit 12')).vendas], [13, 4781], 'o anúncio repetido fica só no mais vendido');
});
await caso('notebook: os notebooks, depois mochila e teclado; o lixo da lista de mais vendidos não entra', async () => {
  const parecidos = [an('Notebook ASUS Vivobook Go15 Rose E510KA Intel Celeron Dual Core', 2479, 303, 4.9, [1]), an('Notebook Lenovo IdeaPad Slim 3 AMD Ryzen 5 7535HS, 8GB, SSD 512GB', 3822, 487, 5, [1]),
    an('Kit Mousepad Cores mais Suporte Notebook Tablet Regulável', 23, 120, 4.8, [2]), an('Notebook Chromebook Multi | Tablet 360 ou Tradicional', 599, 126, 4.8),
    an('Notebook Dell Core i5 16GB RAM SSD 256GB + Touch Screen', 2499, 118, 4.9, [2]), an('Notebook 2 em 1 Positivo Duo Intel Celeron N4500 4GB 128GB W11', 1955, 62, 4.9, [1])];
  const vendidos = [an('Mini Jesus Sentado 3,5cm Boneco Decorativo Religioso para Monitor', 13, 11091, 4.7), an('Papel Sulfite Report Multi A4 Branco 75g com 500 Folhas', 50, 4373, 4.9, [1]),
    an('Mochila Bolsa Reforçada Notebook Resistente Trabalho Faculdade', 30, 3854, 4.5, [2]), an('Teclado e mouse sem fio\u2014Compatível com tablet，Notebook e celular', 40, 3395, 4.9)];
  igual(resumo(buscaItens([parecidos, vendidos], 'notebook')), ['produto Notebook Lenovo IdeaPa', 'produto Notebook ASUS Vivobook', 'produto Notebook Chromebook Mu', 'produto Notebook Dell Core i5 ',
    'produto Notebook 2 em 1 Positi', 'outro Mochila Bolsa Reforçad', 'outro Teclado e mouse sem fi', 'outro Kit Mousepad Cores mai']);
});
await caso('nome com traço longo do vendedor vai para a tela com hífen comum e sem espaço sobrando', async () => {
  const r = buscaItens([[an('Teclado e mouse sem fio\u2014Compatível com tablet', 40, 3395, 4.9), an('Mouse  sem fio \u2013 Preto\u2015USB', 30, 900, 4.8)], []], 'mouse sem fio');
  igual(r.itens.map(i => i.nome).sort(), ['Mouse sem fio - Preto - USB', 'Teclado e mouse sem fio - Compatível com tablet']);
  igual(buscaNomeLimpo(null), '', 'sem nome não estoura');
});
await caso('smartwatch: relógio barato não vira acessório, e o mesmo anúncio repetido aparece uma vez', async () => {
  const d20 = 'Smartwatch D20 - Relógio Inteligente y68 Esportivo Bluetooth Android iOS';
  const parecidos = [an('ZL02 Relógio Inteligente Smartwatch Relogio', 124, 580), an('Pulseira Relogio Smartwatch Nylon Sport', 15, 163, 4.9), an('d20 Para Pulseira Smartwatch D20 Y68 D28', 13, 112, 4.9)];
  const vendidos = [an(d20, 23, 5514, 4.6, [2]), an(d20, 23, 206, 4.6), an(d20, 23, 6017, 4.6, [2]), an('Smartwatch WL23 PRO(46mm)2026 3 Pulseiras inteligente GPS', 53, 3321, 4.9, [1]),
    an('Smartwatch GPS BETTDOW com aplicativo de IA integrado', 325, 2444, 4.9, [1]), an('Pulseira Silicone para Apple Watch 38 40 41 42 44 45 49mm', 15, 1882, 4.8, [2]),
    an('Pulseira Oceano Silicone Para Smart Watch e Iwo 38mm 40mm 41mm', 11, 1269, 4.8, [2]), an('T55 Pro Max Smart Watch Com 4 Earbuds Set', 56, 1197, 4.6)];
  const r = buscaItens([parecidos, vendidos], 'smartwatch');
  igual(resumo(r), ['produto Smartwatch D20 - Relóg', 'produto Smartwatch WL23 PRO(46', 'produto Smartwatch GPS BETTDOW', 'produto T55 Pro Max Smart Watc', 'produto ZL02 Relógio Inteligen',
    'outro Pulseira Oceano Silico', 'outro Pulseira Relogio Smart', 'outro d20 Para Pulseira Smar']);
  igual(r.itens[0].vendas, 6017);
});
await caso('iphone 13: caro em loja comum não passa; sobra o de loja oficial e, depois, as capas', async () => {
  const parecidos = [an('Celular iPhone 13 / 13 Pro/ 13 Pro Max 128gb', 2359, 300, 4.9), an('Usado: iPhone 13 128GB Estelar Bom - bateria 70%', 1960, 59, 4.9, [1])];
  const vendidos = [an('Capa Capinha Para iPhone 13 Silicone Aveludada', 15, 9000, 4.8, [2]), an('Kit 2 Películas De Vidro 3D iPhone 11 12 13 Pro Max', 12, 7000, 4.7),
    an('iPhone 13 Capa Transparente Anti Impacto', 14, 3000)];
  igual(resumo(buscaItens([parecidos, vendidos], 'iphone 13')), ['produto Usado: iPhone 13 128GB', 'outro Capa Capinha Para iPho', 'outro Kit 2 Películas De Vid', 'outro iPhone 13 Capa Transpa']);
});
await caso('busca sem acessório no meio: um produto bem mais caro não rebaixa os outros', async () => {
  const vendidos = [an('Fone Bluetooth JBL Tune 720BT', 350, 900, 4.9, [1]), ...[19, 21, 25, 40, 43, 67].map((p, i) => an(`Fone De Ouvido Bluetooth Sem Fio Modelo ${i}`, p, 1000 + i))];
  const r = buscaItens([[], vendidos], 'fone bluetooth');
  igual([r.itens.length, r.itens.filter(i => i.outro).length], [7, 0]);
});
await caso('um modelo caro no meio de vários baratos não rebaixa os baratos, mesmo com acessório na lista', async () => {
  const vendidos = [...[60, 90, 180, 220].map((p, i) => an(`Smartwatch Esportivo Modelo ${i}`, p, 900 - i)), an('Smartwatch Premium GPS Titânio', 1100, 300, 4.9, [1]),
    an('Pulseira Silicone para Smartwatch 22mm', 15, 800), an('Película para Smartwatch 44mm', 9, 700), an('Carregador Magnético para Smartwatch', 19, 600)];
  const r = buscaItens([[], vendidos], 'smartwatch');
  igual([r.itens.length, r.itens.filter(i => !i.outro).length, r.itens[4].nome], [8, 5, 'Smartwatch Premium GPS Titânio']);
});
await caso('o brinquedo barato no meio dos notebooks desce para os outros', async () => {
  const parecidos = [an('Notebook Infantil Educativo Bilíngue', 79, 900), an('Notebook Lenovo IdeaPad 15', 2800, 300, 4.9, [1]), an('Notebook Acer Aspire 5', 3100, 250, 4.9, [1]),
    an('Notebook Samsung Book', 2500, 200, 4.9, [1]), an('Mochila para Notebook 15.6', 90, 800), an('Suporte para Notebook Regulável', 40, 700), an('Capa para Notebook 14', 35, 600)];
  igual(resumo(buscaItens([parecidos, []], 'notebook')), ['produto Notebook Lenovo IdeaPa', 'produto Notebook Acer Aspire 5', 'produto Notebook Samsung Book', 'outro Notebook Infantil Educ',
    'outro Mochila para Notebook ', 'outro Suporte para Notebook ', 'outro Capa para Notebook 14']);
});
await caso('repetido é o nome inteiro igual: 128GB e 256GB com o mesmo começo ficam os dois', async () => {
  const base = 'Smartphone Samsung Galaxy A15 Tela 6.5 Câmera Tripla 50MP Bateria 5000mAh';
  const vendidos = [an(`${base} 128GB`, 900, 500), an(`${base} 256GB`, 990, 400), an(`${base} 128GB`, 890, 900), an(`${base}  128gb`, 880, 100)];
  const r = buscaItens([[], vendidos], 'samsung galaxy a15');
  igual(r.itens.map(i => [i.nome.slice(-5), i.vendas]), [['128GB', 900], ['256GB', 400]]);
});
await caso('o mesmo nome nas duas listas, sem o termo: fica uma vez, com as vendas do mais vendido', async () => {
  const parecidos = [an('Caneca Personalizada Melhor Mãe do Mundo', 35, 80)];
  const vendidos = [an('Caneca Personalizada Melhor Mãe do Mundo', 33, 5000)];
  const r = buscaItens([parecidos, vendidos], 'presente dia das mães');
  igual(r.itens.map(i => [i.nome, i.vendas, i.outro]), [['Caneca Personalizada Melhor Mãe do Mundo', 5000, true]]);
});
await caso('a nota sai arredondada para baixo: 4,95 aparece como 4,9, nunca como 5', async () => {
  const notas = [4.95, 4.99, 5, 4.5, 4.59, 4.6, 4.7, 4.8, 4.9];
  const r = buscaItens([notas.map((n, i) => an(`Mochila Modelo ${i}`, 100, 1000 - i, n)), []], 'mochila');
  igual(r.itens.map(i => i.nota), [4.9, 4.9, 5, 4.5, 4.5, 4.6, 4.7, 4.8, 4.9]);
});
await caso('busca por assunto: sem o termo no nome, vale só o que a lista de parecidos trouxe, na ordem dela', async () => {
  const parecidos = [an('Caneca Personalizada Melhor Mãe do Mundo', 35, 80), an('Kit Sabonetes Artesanais Flores', 29, 900)];
  const vendidos = [an('Buquê de Rosas Artificiais Decoração', 25, 50000), an('Kit Presente Dia das Mães Caneca e Chocolate', 60, 300)];
  igual(resumo(buscaItens([parecidos, vendidos], 'presente dia das mães')), ['produto Kit Presente Dia das M', 'outro Caneca Personalizada M', 'outro Kit Sabonetes Artesana']);
});
await caso('com 8 ou mais anúncios que citam o termo, os que não citam ficam de fora', async () => {
  const parecidos = [an('Garrafa Térmica Inox 1L', 80, 500), ...Array.from({ length: 8 }, (_, i) => an(`Mochila Escolar Modelo ${i}`, 90 + i, 100 + i))];
  const r = buscaItens([parecidos, []], 'mochila');
  igual([r.itens.length, r.itens.some(i => i.nome.startsWith('Garrafa')), r.achados], [8, false, 9]);
});
await caso('monta só os campos da tela, com selo, faixa de preço e o mesmo anúncio das duas listas uma vez', async () => {
  const boa = no(1, { productName: 'Air Fryer Boa', sales: 200, shopType: [2] });
  const parecidos = buscaLerShopee(resposta([boa, no(2, { productName: 'Air Fryer Fraca', sales: 10 })]));
  const vendidos = buscaLerShopee(resposta([no(3, { productName: 'Forma para Air Fryer', sales: 90000 }), boa,
    no(4, { productName: 'Air Fryer Campeã', sales: 5000, priceMin: '199.9', priceMax: '249.9', shopType: [1] })]));
  const r = buscaItens([parecidos, vendidos], 'air fryer');
  igual(r.achados, 4, 'achados (sem repetir)');
  igual(r.itens.map(i => i.nome), ['Air Fryer Campeã', 'Air Fryer Boa', 'Forma para Air Fryer']);
  igual(r.itens[0], { nome: 'Air Fryer Campeã', preco: 199.9, precoMax: 249.9, nota: 4.8, vendas: 5000, selo: 'oficial',
    foto: 'https://down-br.img.susercontent.com/file/foto4', link: 'https://s.shopee.com.br/link4', outro: false });
  igual([r.itens[1].selo, r.itens[1].precoMax, r.itens[2].selo, r.itens[2].outro], ['indicada', null, null, true]);
});
await caso('no máximo 24, e o nome não passa de 140 letras', async () => {
  const muitos = buscaLerShopee(resposta(Array.from({ length: 40 }, (_, i) => no(i + 1, { productName: `Mochila ${i} ` + 'x'.repeat(200) }))));
  const r = buscaItens([muitos, []], 'mochila');
  igual([r.itens.length, r.achados, r.itens[0].nome.length], [24, 40, 140]);
});

console.log('\n=== Igual ao grupo (a busca repete em poucas linhas o que o grupo usa: as duas versões têm que bater) ===');
await caso('assinatura da Shopee igual à do grupo', async () => {
  igual(buscaAssinatura('111', 'segredo-da-shopee', '{"query":"x"}', 1700000000), shopeeAutorizacao('111', 'segredo-da-shopee', '{"query":"x"}', 1700000000));
});
await caso('leitura da resposta igual à do grupo, anúncio por anúncio', async () => {
  const nodes = [no(1), no(2, { imageUrl: '' }), no(3, { productLink: '' }), no(4, { productLink: 'https://loja.example/product/1/2' }),
    no(5, { productLink: 'https://shopee.com.br/Fone-Bluetooth-i.123456.7890123' }), no(6, { productLink: 'https://shopee.com.br/lojateste/1234567/7654321' }),
    no(7, { priceMin: '0' }), no(8, { offerLink: null }), no(9, { productName: '   ' }), no(10, { ratingStar: null, sales: null, shopType: null }),
    no(11, { productLink: 'https://shopee.com.br/product/55/66?utm=1' })];
  const campos = (o) => [o.nome, o.preco, o.foto, o.link, o.chave, o.nota, o.vendas, o.loja, o.tipoLoja];
  igual(buscaLerShopee(resposta(nodes)).map(campos), lerOfertasShopee(resposta(nodes)).map(campos));
  igual(buscaLerShopee(resposta(nodes)).map(o => o.nome), ['Produto 1', 'Produto 5', 'Produto 6', 'Produto 10', 'Produto 11']);
  for (const l of nodes.map(n => n.productLink).filter(l => /shopee\.com\.br/.test(l))) igual(buscaChaveShopee(l), chaveProduto(l), l);
});
await caso('regra de loja confiável: a do grupo (números padrão) mais a exigência de ter nota e vendas', async () => {
  let n = 0;
  for (const nota of [null, 0, 3.9, 4.4, 4.5, 4.9, 5]) for (const vendas of [null, 0, 49, 50, 5000])
    for (const preco of [50, 999.99, 1000, 3500]) for (const tipoLoja of [[], [1], [2], [4], [3], ['1'], [3, 4]]) {
      const o = { nota, vendas, preco, tipoLoja };
      igual(buscaPassa(o), nota != null && nota >= 4.5 && vendas != null && vendas >= 50 && lojaConfiavel(o), JSON.stringify(o));
      n++;
    }
  verdade(n === 980 && !buscaPassa(null) && !buscaPassa(undefined), 'grade incompleta');
});
await caso('nome da loja da Magalu igual ao do grupo', async () => {
  for (const l of ['lojateste', 'magazinelojateste', ' /LojaTeste/ ', 'MagazineLojaTeste', '', null, undefined]) igual(buscaLojaMagalu(l), lojaMagalu(l), JSON.stringify(l));
});

console.log('\n=== Links das outras lojas ===');
await caso('modelo de cada loja com a etiqueta e a marca do termo', async () => {
  igual(buscaModelos(ENV), {
    mercadolivre: 'https://lista.mercadolivre.com.br/{h}?matt_word=etiquetateste&matt_tool=123456',
    amazon: 'https://www.amazon.com.br/s?k={m}&tag=tagteste-20',
    magalu: 'https://www.magazinevoce.com.br/magazinelojateste/busca/{m}/' });
  igual(buscaModelos({ ...ENV, MAGALU_LOJA: 'magazinelojateste' }).magalu, 'https://www.magazinevoce.com.br/magazinelojateste/busca/{m}/');
});
await caso('loja sem a variável fica de fora (o ML precisa das duas)', async () => {
  igual(Object.keys(buscaModelos({ AMAZON_TAG: 'tagteste-20', ML_ETIQUETA: 'etiquetateste' })), ['amazon']);
  igual(buscaModelos({}), {});
  igual(buscaModelos(undefined), {});
});

console.log('\n=== Teto de chamadas ===');
await caso('teto por hora e por dia, e a conta zera na virada', async () => {
  const mem = {};
  verdade(buscaTemCota(mem, T0, { porHora: 2, porDia: 3 }), 'memória vazia tinha que liberar');
  mem.naHora = 2; mem.noDia = 2;
  verdade(!buscaTemCota(mem, T0 + 60000, { porHora: 2, porDia: 3 }), 'passou do teto da hora');
  verdade(buscaTemCota(mem, T0 + 3600000, { porHora: 2, porDia: 3 }) && mem.naHora === 0, 'na hora seguinte libera');
  mem.noDia = 3;
  verdade(!buscaTemCota(mem, T0 + 3600000, { porHora: 2, porDia: 3 }), 'passou do teto do dia');
  verdade(buscaTemCota(mem, T0 + 24 * 3600000, { porHora: 2, porDia: 3 }) && mem.noDia === 0, 'no dia seguinte libera');
});
await caso('pausa pedida pela Shopee segura as chamadas até acabar', async () => {
  const mem = { pausaAte: T0 + 600000 };
  verdade(!buscaTemCota(mem, T0 + 599000), 'chamou durante a pausa');
  verdade(buscaTemCota(mem, T0 + 600001), 'depois da pausa libera');
});

console.log('\n=== A busca inteira (lib) ===');
const redeCom = (responde) => { const chamadas = []; return { chamadas, appId: '111', secret: 'segredo-da-shopee',
  http: async (op) => { chamadas.push(op); return responde(op, chamadas.length); } }; };
const ERRO = JSON.stringify({ errors: [{ message: 'error [10000]: System Error', extensions: { code: 10000 } }] });
// Sem esperar de verdade: as pausas ficam anotadas e o relógio do teste anda sozinho.
const semEspera = (extra = {}) => { const pausas = []; return { pausas, mem: {}, env: ENV, relogio: () => T0, esperar: async (ms) => { pausas.push(ms); }, ...extra }; };
await caso('duas consultas ao mesmo tempo (parecidos e vendidos) e a resposta no formato combinado', async () => {
  const rede = redeCom((op) => resposta(op.body.includes('sortType:1') ? [no(1, { productName: 'Air Fryer A' })] : [no(2, { productName: 'Air Fryer B', sales: 900 })]));
  const cfg = semEspera();
  const r = await buscaNoSite(' AIR  fryer ', rede, cfg);
  igual(Object.keys(r), ['ok', 'termo', 'modelos', 'visto', 'chamadas', 'shopee']);
  igual(Object.keys(r.shopee), ['ok', 'parcial', 'achados', 'itens']);
  igual([r.ok, r.termo, r.visto, r.shopee.ok, r.shopee.parcial, r.shopee.achados, r.shopee.itens.map(i => i.nome)], [true, 'air fryer', '2026-12-23T18:00:00.000Z', true, false, 2, ['Air Fryer B', 'Air Fryer A']]);
  igual([rede.chamadas.length, r.chamadas, cfg.pausas.length], [2, 2, 0], 'chamadas (as feitas e as que a resposta conta) e pausas');
  igual([cfg.mem.naHora, cfg.mem.noDia], [2, 2], 'conta de chamadas');
  const c = rede.chamadas[0];
  verdade(c.url === 'https://open-api.affiliate.shopee.com.br/graphql' && c.method === 'POST' && c.timeout === 6500 && /^SHA256 Credential=111, Timestamp=\d+, Signature=[a-f0-9]{64}$/.test(c.headers.Authorization), JSON.stringify([c.timeout, c.headers]));
  verdade(!JSON.stringify(r).includes('segredo-da-shopee'), 'o segredo da Shopee apareceu na resposta');
});
await caso('rajada de "System Error": insiste com pausa curta até a Shopee responder', async () => {
  const rede = redeCom((op, n) => (n <= 10 ? ERRO : resposta([no(1, { productName: op.body.includes('sortType:1') ? 'Mochila A' : 'Mochila B' })])));
  const cfg = semEspera();
  const r = await buscaNoSite('mochila', rede, cfg);
  igual([r.shopee.ok, r.shopee.parcial, r.shopee.itens.length, rede.chamadas.length], [true, false, 1, 12], 'ok, parcial, itens (o mesmo anúncio nas duas), chamadas');
  igual([cfg.pausas.length, [...new Set(cfg.pausas)], cfg.mem.naHora, r.chamadas], [10, [600], 12, 12], 'pausas e conta');
});
await caso('uma ordem nunca responde, a outra sim: a busca vale e sai marcada como parcial', async () => {
  const rede = redeCom((op) => (op.body.includes('sortType:2') ? ERRO : resposta([no(1, { productName: 'Mochila A' })])));
  const r = await buscaNoSite('mochila', rede, semEspera());
  igual([r.shopee.ok, r.shopee.parcial, r.shopee.itens.length, rede.chamadas.length, r.chamadas], [true, true, 1, 16, 16], 'ok, parcial, itens, chamadas (1 da que respondeu + 15 da outra)');
});
await caso('Shopee fora do ar: a busca para nas 16 chamadas dela (8 por lista), sem estourar, e os botões das lojas continuam', async () => {
  const rede = redeCom(() => { throw new Error('ETIMEDOUT'); });
  const r = await buscaNoSite('mochila', rede, semEspera());
  igual([r.ok, r.shopee, Object.keys(r.modelos)], [true, { ok: false, motivo: 'sem_resposta', achados: 0, itens: [] }, ['mercadolivre', 'amazon', 'magalu']]);
  igual([rede.chamadas.length, r.chamadas, rede.chamadas.filter(c => c.body.includes('sortType:1')).length], [16, 16, 8], 'o máximo que uma busca gasta: é o que a função do Pages reserva');
  const curta = redeCom(() => { throw new Error('ETIMEDOUT'); });
  igual([(await buscaNoSite('mochila', curta, semEspera({ maxChamadas: 5 }))).chamadas, curta.chamadas.length], [5, 5], 'o máximo vem da configuração');
});
await caso('com uma lista pronta, a outra insiste até 8 s; sem nenhuma pronta, para em 6 s', async () => {
  let t = T0;
  const rede = redeCom((op) => (op.body.includes('sortType:2') ? ERRO : resposta([no(1, { productName: 'Mochila A' })])));
  const r = await buscaNoSite('mochila', rede, semEspera({ relogio: () => t, esperar: async (ms) => { t += ms + 200; } }));
  // a lista que falha tenta em 0, 0,8, 1,6 ... 8 s: 11 vezes; a outra, uma
  igual([r.shopee.parcial, rede.chamadas.length, r.chamadas, t - T0 <= 8000 + 800], [true, 12, 12, true]);
});
await caso('passou do ponto em que a resposta ainda chegaria a tempo (6 s): para de insistir', async () => {
  let t = T0;
  const rede = redeCom(() => ERRO);
  const cfg = semEspera({ relogio: () => t, esperar: async (ms) => { t += ms + 200; } });   // cada tentativa: 0,2 s de erro + 0,6 s de pausa
  const r = await buscaNoSite('mochila', rede, cfg);
  igual(r.shopee.motivo, 'sem_resposta');
  verdade(rede.chamadas.length >= 8 && rede.chamadas.length <= 16 && t - T0 <= 6000 + 2 * 800, `chamadas ${rede.chamadas.length}, tempo ${t - T0}`);
});
await caso('o tempo limite de cada chamada nunca passa do prazo da busca (12,5 s)', async () => {
  let t = T0;
  const rede = redeCom((op) => (op.body.includes('sortType:2') ? ERRO : resposta([no(1, { productName: 'Mochila A' })])));
  await buscaNoSite('mochila', rede, semEspera({ relogio: () => t, esperar: async () => { t += 3900; } }));
  for (const c of rede.chamadas) verdade(c.timeout >= 1000 && c.timeout <= 6500, `timeout ${c.timeout}`);
  igual(rede.chamadas.filter(c => c.body.includes('sortType:2')).map(c => c.timeout), [6500, 6500, 4700], 'a 7,8 s do começo sobram 4,7 s');
});
await caso('uma chamada lenta que estoura o prazo: nada mais é chamado depois', async () => {
  let t = T0;
  const lenta = redeCom(() => { t += 7000; throw new Error('demorou'); });
  const r = await buscaNoSite('mochila', lenta, semEspera({ relogio: () => t }));
  igual([r.shopee.ok, r.shopee.motivo, lenta.chamadas.length], [false, 'sem_resposta', 1]);
});
await caso('Shopee avisa que passou do limite: para, marca a pausa de 10 minutos e não insiste', async () => {
  const rede = redeCom(() => JSON.stringify({ errors: [{ message: 'error [10030]: Rate limit exceeded' }] }));
  const cfg = semEspera();
  const r = await buscaNoSite('mochila', rede, cfg);
  igual([r.shopee.ok, r.shopee.motivo, cfg.mem.pausaAte], [false, 'limite', T0 + 600000]);
  verdade(rede.chamadas.length <= 2, `insistiu: ${rede.chamadas.length} chamadas`);
  const depois = await buscaNoSite('mochila', rede, { ...cfg, relogio: () => T0 + 60000 });
  igual([depois.shopee.motivo, rede.chamadas.length <= 2], ['limite', true], 'durante a pausa não chama');
});
await caso('HTTP 429 da Shopee: para, marca a pausa de 10 minutos e não insiste', async () => {
  const erros = [Object.assign(new Error('Request failed with status code 429'), { httpCode: '429' }), new Error('Request failed with status code 429'),
    Object.assign(new Error('x'), { response: { status: 429 } })];
  for (const erro of erros) {
    const rede = redeCom(() => { throw erro; });
    const cfg = semEspera();
    const r = await buscaNoSite('mochila', rede, cfg);
    igual([r.shopee.motivo, cfg.mem.pausaAte], ['limite', T0 + 600000]);
    verdade(rede.chamadas.length <= 2, `insistiu: ${rede.chamadas.length} chamadas`);
  }
});
await caso('HTTP 401 ou 403: uma chamada por ordem, sem insistir e sem pausa', async () => {
  for (const codigo of [401, 403]) {
    const rede = redeCom(() => { throw Object.assign(new Error(`Request failed with status code ${codigo}`), { httpCode: String(codigo) }); });
    const cfg = semEspera();
    const r = await buscaNoSite('mochila', rede, cfg);
    igual([r.shopee.motivo, rede.chamadas.length, cfg.mem.pausaAte], ['sem_resposta', 2, undefined]);
  }
});
await caso('credencial recusada pela Shopee: uma chamada por ordem, sem insistir', async () => {
  const rede = redeCom(() => JSON.stringify({ errors: [{ message: 'error [10020]: Invalid Signature' }] }));
  const r = await buscaNoSite('mochila', rede, semEspera());
  igual([r.shopee.ok, r.shopee.motivo, rede.chamadas.length], [false, 'sem_resposta', 2]);
});
await caso('teto da busca atingido (900 na hora): não chama a Shopee', async () => {
  const rede = redeCom(() => resposta([no(1)]));
  const r = await buscaNoSite('mochila', rede, semEspera({ mem: { hora: Math.floor(T0 / 3600000), naHora: 900 } }));
  igual([r.shopee.ok, r.shopee.motivo, rede.chamadas.length], [false, 'limite', 0]);
  const outro = await buscaNoSite('mochila', rede, semEspera({ mem: { hora: Math.floor(T0 / 3600000), naHora: 50 }, porHora: 50 }));
  igual([outro.shopee.motivo, rede.chamadas.length], ['limite', 0], 'o teto vem da configuração');
});
await caso('teto zero vale zero: nenhuma chamada', async () => {
  const rede = redeCom(() => resposta([no(1)]));
  for (const cfg of [{ porHora: 0 }, { porDia: 0 }]) {
    const r = await buscaNoSite('mochila', rede, semEspera(cfg));
    igual([r.shopee.motivo, r.chamadas, rede.chamadas.length], ['limite', 0, 0], JSON.stringify(cfg));
  }
  verdade(!buscaTemCota({}, T0, { porHora: 0 }) && !buscaTemCota({}, T0, { porDia: 0 }) && buscaTemCota({}, T0, {}), 'buscaTemCota com teto zero');
});
await caso('busca desligada: não chama a Shopee, diz o motivo e os botões das lojas continuam', async () => {
  const rede = redeCom(() => resposta([no(1)]));
  const r = await buscaNoSite('mochila', rede, semEspera({ desligada: true }));
  igual([r.ok, r.chamadas, r.shopee, Object.keys(r.modelos).length, rede.chamadas.length], [true, 0, { ok: false, motivo: 'desligada', achados: 0, itens: [] }, 3, 0]);
});
await caso('com mais da metade do teto da hora gasto, insiste menos (6 chamadas por busca)', async () => {
  const rede = redeCom(() => ERRO);
  await buscaNoSite('mochila', rede, semEspera({ mem: { hora: Math.floor(T0 / 3600000), naHora: 451 } }));
  igual(rede.chamadas.length, 6);
});
await caso('o teto corta no meio da insistência', async () => {
  const rede = redeCom(() => ERRO);
  const cfg = semEspera({ mem: { hora: Math.floor(T0 / 3600000), naHora: 0 }, porHora: 5 });
  const r = await buscaNoSite('mochila', rede, cfg);
  igual([r.shopee.motivo, rede.chamadas.length, cfg.mem.naHora], ['limite', 5, 5]);
});
await caso('sem credencial da Shopee: não chama, e os botões das lojas continuam', async () => {
  const sem = redeCom(() => resposta([no(1)])); sem.secret = '';
  const s = await buscaNoSite('mochila', sem, semEspera());
  igual([s.shopee.ok, sem.chamadas.length, Object.keys(s.modelos).length], [false, 0, 3]);
});
await caso('termo que não vale: sem consulta', async () => {
  const rede = redeCom(() => resposta([no(1)]));
  igual(await buscaNoSite('!', rede, semEspera()), { ok: false, motivo: 'termo' });
  igual(rede.chamadas.length, 0);
});

console.log('\n=== O nó do fluxo 11 (código do export) ===');
const ORIGINAL = pegarCodigo('11-busca-site.json', 'Buscar');
const CHAVE = 'chave-de-teste';
const LINHA_HASH = /const HASH = '([a-f0-9]+)' \+ '([a-f0-9]+)';/;
const CODIGO = ORIGINAL.replace(LINHA_HASH, `const HASH = '${sha(CHAVE)}';`);
const SHOPEE = [{ quando: /open-api\.affiliate\.shopee\.com\.br\/graphql$/, metodo: 'POST', responde: () => resposta([no(1, { productName: 'Air Fryer A' })]) }];
const pedido = (q, chave) => [{ json: { headers: chave === undefined ? {} : { 'x-chave': chave }, params: {}, query: { q }, body: {}, webhookUrl: 'https://n8n.example/webhook/busca-site', executionMode: 'production' } }];
await caso('o export traz o sha256 da chave (64 letras) e nunca a chave', async () => {
  const m = ORIGINAL.match(LINHA_HASH);
  verdade(m && (m[1] + m[2]).length === 64 && CODIGO !== ORIGINAL, 'não achei o HASH no nó');
});
await caso('sem chave, com chave errada ou com o próprio hash: nada é consultado', async () => {
  for (const k of [undefined, '', 'errada', sha(CHAVE)]) {
    const { saida, chamadas } = await rodar(CODIGO, { itens: pedido('air fryer', k), env: ENV, http: SHOPEE });
    igual([saida, chamadas.length], [[{ json: { dados: { ok: false, motivo: 'chave' } } }], 0], `chave ${JSON.stringify(k)}`);
  }
});
await caso('com a chave certa: produtos e modelos, e a conta de chamadas fica na memória', async () => {
  const memoria = {};
  const { saida, chamadas } = await rodar(CODIGO, { itens: pedido('Air Fryer', CHAVE), env: ENV, http: SHOPEE, memoria });
  const d = saida[0].json.dados;
  igual([saida.length, d.ok, d.termo, d.shopee.ok, d.shopee.itens.length, Object.keys(d.modelos), chamadas.length, memoria.naHora, d.chamadas],
    [1, true, 'air fryer', true, 1, ['mercadolivre', 'amazon', 'magalu'], 2, 2, 2]);
  const texto = JSON.stringify(saida);
  verdade(!texto.includes('segredo-da-shopee') && !texto.includes(CHAVE), 'saiu segredo na resposta');
});
await caso('so=modelos com a chave certa: só os links das lojas, sem chamar a Shopee; sem a chave, nada', async () => {
  const so = (chave) => { const i = pedido('qualquer coisa', chave); i[0].json.query.so = 'modelos'; return i; };
  const { saida, chamadas } = await rodar(CODIGO, { itens: so(CHAVE), env: ENV, http: SHOPEE });
  igual([saida[0].json.dados.ok, Object.keys(saida[0].json.dados), Object.keys(saida[0].json.dados.modelos), chamadas.length], [true, ['ok', 'modelos'], ['mercadolivre', 'amazon', 'magalu'], 0]);
  const sem = await rodar(CODIGO, { itens: so('errada'), env: ENV, http: SHOPEE });
  igual([sem.saida[0].json.dados, sem.chamadas.length], [{ ok: false, motivo: 'chave' }, 0]);
});
await caso('BUSCA_SITE_LIGADO=nao: a lista da Shopee para e os botões das lojas continuam', async () => {
  for (const v of ['nao', ' NAO ']) {
    const { saida, chamadas } = await rodar(CODIGO, { itens: pedido('air fryer', CHAVE), env: { ...ENV, BUSCA_SITE_LIGADO: v }, http: SHOPEE });
    const d = saida[0].json.dados;
    igual([d.ok, d.shopee.motivo, d.chamadas, Object.keys(d.modelos).length, chamadas.length], [true, 'desligada', 0, 3, 0], v);
  }
  const ligada = await rodar(CODIGO, { itens: pedido('air fryer', CHAVE), env: { ...ENV, BUSCA_SITE_LIGADO: 'sim' }, http: SHOPEE });
  igual([ligada.saida[0].json.dados.shopee.ok, ligada.chamadas.length], [true, 2], 'qualquer outro valor deixa ligada');
});
await caso('teto pelas variáveis: 0 fecha a busca; vazio ou torto vale o padrão', async () => {
  const zero = await rodar(CODIGO, { itens: pedido('air fryer', CHAVE), env: { ...ENV, BUSCA_SHOPEE_POR_HORA: '0' }, http: SHOPEE });
  igual([zero.saida[0].json.dados.shopee.motivo, zero.chamadas.length], ['limite', 0]);
  for (const v of ['', '  ', 'abc', undefined]) {
    const r = await rodar(CODIGO, { itens: pedido('air fryer', CHAVE), env: { ...ENV, BUSCA_SHOPEE_POR_HORA: v, BUSCA_SHOPEE_POR_DIA: v }, http: SHOPEE });
    igual([r.saida[0].json.dados.shopee.ok, r.chamadas.length], [true, 2], JSON.stringify(v));
  }
  const um = await rodar(CODIGO, { itens: pedido('air fryer', CHAVE), env: { ...ENV, BUSCA_SHOPEE_POR_HORA: '1' }, http: SHOPEE });
  verdade(um.chamadas.length <= 2 && um.chamadas.length >= 1, `com teto 1: ${um.chamadas.length} chamadas`);
});
await caso('termo vazio com a chave certa: avisa, sem consultar', async () => {
  const { saida, chamadas } = await rodar(CODIGO, { itens: pedido('', CHAVE), env: ENV, http: SHOPEE });
  igual([saida[0].json.dados, chamadas.length], [{ ok: false, motivo: 'termo' }, 0]);
});
await caso('ensaio (Rodar na mão, item vazio): resumo de cada termo, sem chave, sem etiqueta e sem link', async () => {
  const { saida, chamadas } = await rodar(CODIGO, { itens: [{ json: {} }], env: ENV, http: SHOPEE });
  const d = saida[0].json.dados;
  igual([d.ensaio, d.resumo.length, chamadas.length, /^[a-f0-9]{64}$/.test(d.impressao)], [true, 8, 16, true]);
  verdade(typeof d.resumo[0].ms === 'number', 'faltou o tempo no resumo');
  igual({ ...d.resumo[0], ms: 0 }, { termo: 'air fryer', ok: true, motivo: null, parcial: false, ms: 0, chamadas: 2, achados: 1, passaram: 1, produtos: 1,
    lojas: ['mercadolivre', 'amazon', 'magalu'], enderecos: ['s.shopee.com.br down-br.img.susercontent.com'], itens: ['produto | 300 | 100 | 4.8 | - | Air Fryer A'] });
  igual(d.resumo.map(x => x.termo), ['air fryer', 'fone bluetooth', 'iphone 13', 'notebook', 'ps5', 'smartwatch', 'tênis masculino', 'mochila']);
  const texto = JSON.stringify(saida);
  for (const v of ['etiquetateste', '123456', 'tagteste-20', 'lojateste', 'segredo-da-shopee', 'link1']) verdade(!texto.includes(v), `o resumo do ensaio mostrou ${v}`);
});
await caso('quem chama de fora não vira ensaio: o item do webhook sempre tem cabeçalhos', async () => {
  const semCabecalho = [{ json: { query: { q: 'air fryer' }, webhookUrl: 'https://n8n.example/webhook/busca-site' } }];
  const { saida, chamadas } = await rodar(CODIGO, { itens: semCabecalho, env: ENV, http: SHOPEE });
  igual([saida[0].json.dados, chamadas.length], [{ ok: false, motivo: 'chave' }, 0]);
});
await caso('sem crypto liberado no n8n: nenhuma chave confere (falha fechada)', async () => {
  const { saida, chamadas } = await rodar(CODIGO, { itens: pedido('air fryer', CHAVE), env: ENV, http: SHOPEE, bloquear: ['crypto'] });
  igual([saida[0].json.dados, chamadas.length], [{ ok: false, motivo: 'chave' }, 0]);
});

// A impressão digital do nó como está no export: é o que o ensaio do n8n tem que mostrar depois de subir o fluxo.
{
  const { saida } = await rodar(ORIGINAL, { itens: [{ json: {} }], env: ENV, http: SHOPEE });
  console.log(`\n  impressão digital do nó "Buscar" (export): ${saida[0].json.dados.impressao}`);
}

placar();
