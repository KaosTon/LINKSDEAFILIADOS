// Bateria dos mais vendidos do Mercado Livre na busca do site (fluxo 12), sem rede: a API é simulada, com categorias
// e produtos inventados. O que não pode: responder sem a chave, mostrar o que não é produto de catálogo, aceitar um
// id de categoria vindo de fora, sair link sem a etiqueta, ou contar o acesso (token) ou o erro cru na resposta.
import crypto from 'node:crypto';
import { mlIndice, mlTexto, mlPalavras, mlCategorias, mlEscolher, mlOrdenar, mlRanking, mlFoto, mlLink, mlItem, mlMaisVendidos } from '../../lib/busca-ml.mjs';
import { buscaModelos } from '../../lib/busca-site.mjs';
import { chaveInterna } from '../../lib/mercadolivre.mjs';
import { rodar, pegarCodigo, caso, igual, verdade, placar } from './executar.mjs';

const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
const ENV = { ML_SECRET: 'segredo-do-ml', ML_ETIQUETA: 'etiquetateste', ML_MATT_TOOL: '123456', AMAZON_TAG: 'tagteste-20', MAGALU_LOJA: 'lojateste' };
const T0 = Date.parse('2026-12-23T18:00:00Z');
const TOKEN = 'token-de-mentira';
const CATEGORIAS = [{ domain_id: 'MLB-A', domain_name: 'Air fryers', category_id: 'MLB111', category_name: 'De Ar' }, { domain_id: 'MLB-B', domain_name: 'Fornos', category_id: 'MLB222', category_name: 'Outros' }, { domain_id: 'MLB-C', category_id: 'MLB333', category_name: 'Panelas' }];
// 3 votos para a primeira categoria, 2 para a segunda e 1 para a terceira: a ordem fica a do Mercado Livre
const VOTOS = ['MLB-A', 'MLB-A', 'MLB-A', 'MLB-B', 'MLB-B', 'MLB-C'].map(domain_id => ({ id: 'MLB777', name: 'Só vota', domain_id }));
const produto = (id, extra = {}) => ({ id, name: `Produto ${id}`, pictures: [{ url: `http://http2.mlstatic.com/D_${id}-F.jpg` }], ...extra });
const lista = (n, tipo = 'PRODUCT', de = 1) => Array.from({ length: n }, (_, i) => ({ id: `MLB${de + i}`, position: i + 1, type: tipo }));
const resposta = (body, statusCode = 200) => ({ statusCode, body: JSON.stringify(body) });

// A API de mentira. muda: { categorias, busca, ranking, produto, token } troca a resposta de cada etapa (valor ou função).
const redeCom = (muda = {}) => {
  const chamadas = [];
  const usar = (v, padrao, ...a) => (v === undefined ? padrao() : typeof v === 'function' ? v(...a) : v);
  return { chamadas, http: async (op) => {
    chamadas.push(op);
    const u = op.url;
    if (u.endsWith('/webhook/ml-token')) return usar(muda.token, () => ({ token: TOKEN }));
    if (u.includes('/domain_discovery/search?')) return usar(muda.categorias, () => resposta(CATEGORIAS), op);
    if (u.includes('/products/search?')) return usar(muda.busca, () => resposta({ results: VOTOS }), op);
    if (u.includes('/highlights/MLB/category/')) return usar(muda.ranking, () => resposta({ content: lista(20) }), op);
    const p = u.match(/\/products\/(.+)$/);
    if (p) return usar(muda.produto, () => resposta(produto(p[1])), p[1], op);
    throw new Error(`endereço não previsto: ${u}`);
  } };
};
const cfg = (extra = {}) => ({ env: ENV, relogio: () => T0, pausa: async () => {}, ...extra });

console.log('\n=== Peças ===');
await caso('índice da categoria: só 0, 1 ou 2; sem nada, 0; id de categoria ou outra coisa, null', async () => {
  for (const [c, e] of [[undefined, 0], [null, 0], ['', 0], ['0', 0], ['1', 1], [2, 2], ['3', null], ['-1', null], ['MLB222', null], ['1.5', null], [['1', '2'], null], ['01', null]]) igual(mlIndice(c), e, JSON.stringify(c));
});
await caso('categorias: até 4, na ordem, sem repetir, só com id no formato e nome (o do domínio; sem ele, o da categoria)', async () => {
  igual(mlCategorias(CATEGORIAS), [{ id: 'MLB111', nome: 'Air fryers', dominio: 'MLB-A' }, { id: 'MLB222', nome: 'Fornos', dominio: 'MLB-B' }, { id: 'MLB333', nome: 'Panelas', dominio: 'MLB-C' }]);
  igual(mlCategorias([{ category_id: 'MLB1', category_name: 'x' }]), [{ id: 'MLB1', nome: 'x', dominio: '' }]);
  igual(mlCategorias(Array.from({ length: 8 }, (_, i) => ({ category_id: `MLB${i}`, domain_name: `C${i}` }))).length, 4);
  igual(mlCategorias([{ category_id: 'MLA1', category_name: 'x' }, { category_id: 'MLB1/../x', category_name: 'x' }, { category_id: 'MLB1' }, null, CATEGORIAS[0], CATEGORIAS[0], { category_id: 'MLB9', category_name: 'Air fryers' }]), [{ id: 'MLB111', nome: 'Air fryers', dominio: 'MLB-A' }]);
  for (const r of [null, undefined, {}, 'x', { vazio: true }]) igual(mlCategorias(r), []);
});
await caso('ranking: só PRODUCT com MLB e números, na ordem, sem repetir', async () => {
  igual(mlRanking({ content: [{ id: 'MLB5', type: 'PRODUCT' }, { id: 'MLBU6', type: 'USER_PRODUCT' }, { id: 'MLB7', type: 'ITEM' }, { id: 'MLBU8', type: 'PRODUCT' }, { id: 'MLB3', type: 'PRODUCT' }, { id: 'MLB5', type: 'PRODUCT' }, null, {}] }), ['MLB5', 'MLB3']);
  for (const r of [null, {}, { content: 'x' }, { vazio: true }]) igual(mlRanking(r), []);
});
await caso('foto: sempre https e só do endereço de fotos do Mercado Livre', async () => {
  igual(mlFoto(produto('MLB1')), 'https://http2.mlstatic.com/D_MLB1-F.jpg');
  igual(mlFoto({ pictures: [{ url: 'https://golpe.example/a.jpg' }, null, {}, { url: 'https://http2.mlstatic.com.golpe.example/a.jpg' }, { url: 'https://http2.mlstatic.com/b.jpg' }] }), 'https://http2.mlstatic.com/b.jpg');
  for (const p of [null, {}, { pictures: [] }, { pictures: 'x' }]) igual(mlFoto(p), null);
});
await caso('link: página do produto com a mesma etiqueta do botão da busca; sem etiqueta ou com id torto, null', async () => {
  const l = mlLink('MLB123', ENV), botao = buscaModelos(ENV).mercadolivre;
  igual(l, 'https://www.mercadolivre.com.br/p/MLB123?matt_word=etiquetateste&matt_tool=123456');
  igual(l.split('?')[1], botao.split('?')[1], 'a etiqueta do botão');
  igual([mlLink('MLB123', { ...ENV, ML_ETIQUETA: '' }), mlLink('MLB123', {}), mlLink('MLBU123', ENV), mlLink('MLB1/../x', ENV)], [null, null, null, null]);
});
await caso('texto: sem traço longo, sem espaço sobrando e cortado; item sem nome ou sem foto fica fora', async () => {
  igual(mlTexto('  Air \u2013  Fryer\n4L ', 140), 'Air - Fryer 4L');
  igual([...mlTexto('é'.repeat(200), 140)].length, 140);
  igual([mlItem('MLB1', produto('MLB1', { name: ' ' }), ENV), mlItem('MLB1', produto('MLB1', { pictures: [] }), ENV), mlItem('MLB1', null, ENV)], [null, null, null]);
});

console.log('\n=== A busca inteira ===');
await caso('categoria, ranking e produtos: 10 itens na ordem do Mercado Livre, no formato combinado', async () => {
  const rede = redeCom();
  const r = await mlMaisVendidos('  Air   FRYER! ', undefined, rede, cfg());
  igual(Object.keys(r), ['ok', 'termo', 'categorias', 'escolhida', 'itens', 'visto']);
  igual([r.ok, r.termo, r.categorias, r.escolhida, r.visto], [true, 'air fryer', [{ nome: 'Air fryers' }, { nome: 'Fornos' }, { nome: 'Panelas' }], 0, '2026-12-23T18:00:00.000Z']);
  igual(r.itens.map(i => i.id), lista(10).map(x => x.id));
  igual(r.itens[0], { id: 'MLB1', nome: 'Produto MLB1', foto: 'https://http2.mlstatic.com/D_MLB1-F.jpg', link: 'https://www.mercadolivre.com.br/p/MLB1?matt_word=etiquetateste&matt_tool=123456' });
  igual(rede.chamadas.length, 1 + 2 + 3 + 20, 'token, categorias, busca de produtos, 3 rankings e 20 produtos');
  igual(rede.chamadas[1].url, 'https://api.mercadolibre.com/sites/MLB/domain_discovery/search?limit=8&q=air%20fryer');
  igual(rede.chamadas[2].url, 'https://api.mercadolibre.com/products/search?status=active&site_id=MLB&limit=20&q=air%20fryer');
  igual(rede.chamadas.slice(3, 6).map(c => c.url.split('/').pop()), ['MLB111', 'MLB222', 'MLB333']);
});
await caso('o acesso vem do fluxo 04, com a chave derivada do ML_SECRET, e vai só para a API', async () => {
  const rede = redeCom();
  const r = await mlMaisVendidos('mochila', 0, rede, cfg());
  igual(rede.chamadas[0].headers, { 'x-chave': chaveInterna(ENV.ML_SECRET) });
  verdade(rede.chamadas.slice(1).every(c => c.headers.Authorization === `Bearer ${TOKEN}` && c.url.startsWith('https://api.mercadolibre.com/')), 'token fora da API');
  verdade(!/segredo-do-ml|token-de-mentira/.test(JSON.stringify(r)), 'saiu segredo na resposta');
  const outro = redeCom({ token: { token: 'x' } });
  await mlMaisVendidos('mochila', 0, { http: outro.http }, cfg({ env: { ...ENV, ML_TOKEN_URL: 'https://n8n.example/webhook/ml-token' } }));
  igual(outro.chamadas[0].url, 'https://n8n.example/webhook/ml-token', 'ML_TOKEN_URL');
});
await caso('c escolhe a categoria da lista do termo', async () => {
  for (const [c, id] of [['0', 'MLB111'], ['1', 'MLB222'], ['2', 'MLB333']]) {
    const rede = redeCom({ ranking: (op) => resposta({ content: lista(5, 'PRODUCT', Number(op.url.split('/MLB').pop()) * 100) }) });
    const r = await mlMaisVendidos('air fryer', c, rede, cfg());
    igual([r.ok, r.escolhida, r.itens[0].id], [true, Number(c), `${id}00`]);
  }
});
await caso('c fora da lista: motivo "categoria"; id de categoria vindo de fora nem é consultado', async () => {
  const rede = redeCom({ categorias: resposta(CATEGORIAS.slice(0, 1)) });
  igual(await mlMaisVendidos('air fryer', '1', rede, cfg()), { ok: false, motivo: 'categoria' });
  igual(rede.chamadas.length, 4, 'nenhum produto pedido');
  const nada = redeCom();
  igual(await mlMaisVendidos('air fryer', 'MLB999', nada, cfg()), { ok: false, motivo: 'categoria' });
  igual(nada.chamadas.length, 0);
});
await caso('produto sem foto, sem nome ou que não abre sai, e o próximo da lista entra no lugar', async () => {
  const ruins = { MLB1: resposta({ message: 'x' }, 404), MLB2: resposta(produto('MLB2', { pictures: [] })), MLB3: resposta(produto('MLB3', { name: '' })), MLB4: { statusCode: 200, body: '<html>' } };
  const r = await mlMaisVendidos('air fryer', 0, redeCom({ produto: (id) => ruins[id] || resposta(produto(id)) }), cfg());
  igual(r.itens.map(i => i.id), lista(10, 'PRODUCT', 5).map(x => x.id));
});
await caso('entrada que não é produto de catálogo não vira pedido', async () => {
  const rede = redeCom({ ranking: resposta({ content: [...lista(3, 'ITEM'), ...lista(3, 'USER_PRODUCT', 10), ...lista(4, 'PRODUCT', 20)] }) });
  const r = await mlMaisVendidos('air fryer', 0, rede, cfg());
  igual([r.itens.map(i => i.id), rede.chamadas.length], [['MLB20', 'MLB21', 'MLB22', 'MLB23'], 1 + 2 + 3 + 4]);
});

console.log('\n=== A escolha da categoria (termos medidos em 23/12/2026) ===');
// [nome, votos entre os 20 da busca de produtos, PRODUCT no ranking; null = 404], na ordem do Mercado Livre
const MEDIDOS = {
  notebook: ['Notebooks', [['Cadernos e cadernetas', 2, 9], ['Agendas e diários pessoais', 0, 5], ['Notebooks', 13, 20]]],
  fralda: ['Fraldas descartáveis para bebês', [['Fraldas ecológicas para bebês', 1, 3], ['Calcinhas higiênicas para cães e gatos', 0, 0], ['Fraldas descartáveis para bebês', 3, 20], ['Fraldas para animais de estimação', 1, 8], ['Fraldas para adultos', 5, 20]]],
  ventilador: ['Ventiladores', [['Ventiladores portáteis', 9, null], ['Ventiladores', 9, 20], ['Eletroventiladores completos para veículos', 0, 0]]],
  'tenis masculino': [null, [['Tênis', 20, 1], ['Shorts y bermudas esportivas', 0, 0]]],
  cafeteira: ['Cafeteiras elétricas', [['Cafeteiras manuais', 3, 13], ['Jarras de reposição para cafeteiras', 0, 8], ['Cafeteiras elétricas', 17, 20], ['Cafeteiras industriais', 0, null]]],
  'ssd 1tb': ['HDs e SSDs', [['HDs e SSDs', 17, 19], ['Caddies para HDs e SSDs', 0, 6]]],
  'celular samsung': ['Celulares', [['Celulares', 20, 20]]],
  'tv 50 polegadas': ['Televisores', [['Televisores', 1, 20], ['Produtos eletrônicos', 0, null]]],
  'perfume masculino': ['Perfumes', [['Perfumes', 20, 13], ['Perfumes eróticos', 0, null]]],
  furadeira: ['Furadeiras elétricas', [['Furadores de papel', 0, 11], ['Brocas', 10, 13], ['Furadeiras elétricas', 5, 18], ['Furadeiras a combustão', 0, 5]]],
  'panela de pressao': ['Panelas de cozinha', [['Açúcar', 0, 17], ['Artigos de cozinha', 0, null], ['Panelas de cozinha', 15, 20], ['Jogos de panelas de cozinha', 1, 14]]],
  'iphone 13': ['Celulares', [['Celulares', 4, 20]]],
  'whey protein': ['Suplementos', [['Suplementos', 20, 20], ['Batidos e smoothies', 0, null]]],
  'mala de viagem': ['Malas', [['Malas', 14, 9], ['Bolsas de viagem e treinamento', 0, 10]]],
  'cadeira gamer': ['Cadeiras de escritório', [['Cadeiras de escritório', 20, 18]]],
  geladeira: ['Geladeiras', [['Geladeiras', 19, 19], ['Geladeiras de brinquedo', 0, 8], ['Geladeiras eléctricas para veículos', 0, 5], ['Motores de geladeiras e freezers', 0, 13]]],
  'air fryer': ['Air fryers', [['Air fryers', 20, 20], ['Acessórios e peças de reposição para eletrodomésticos', 0, 0], ['Fritadeiras de óleo', 0, 14]]],
  'fone bluetooth': ['Fones de ouvido', [['Fones de ouvido', 16, 19], ['Caixas de som', 0, 17]]],
  'xqzv wkjp': [null, [['Luminárias de mesa e escritório', 0, 8], ['Camisetas', 0, 0]]],
};
const redeMedida = (cats, muda = {}) => redeCom({
  categorias: resposta(cats.map(([nome], i) => ({ domain_id: `MLB-D${i}`, domain_name: nome, category_id: `MLB${i + 1}` }))),
  busca: resposta({ results: cats.flatMap(([, votos], i) => Array.from({ length: votos }, () => ({ id: 'MLB777', name: 'Só vota', domain_id: `MLB-D${i}` }))) }),
  ranking: (op) => { const n = cats[Number(op.url.split('/MLB').pop()) - 1][2]; return n === null ? resposta({}, 404) : resposta({ content: lista(n) }); },
  ...muda,
});
for (const [termo, [certa, cats]] of Object.entries(MEDIDOS)) await caso(`${termo}: ${certa || 'nenhuma, o bloco não aparece'}`, async () => {
  const r = await mlMaisVendidos(termo, 0, redeMedida(cats), cfg());
  if (!certa) return igual(r, { ok: false, motivo: 'vazio' });
  igual([r.ok, r.categorias[0].nome, r.itens.some(i => i.id === 'MLB777')], [true, certa, false]);
  const fora = cats.filter(x => x[2] === null || x[2] < 4).map(x => x[0]);
  verdade(r.categorias.length <= 3 && !r.categorias.some(x => fora.includes(x.nome)), 'botão de categoria sem lista');
});
await caso('os botões saem na ordem da nota, e c é a posição nela', async () => {
  const r = await mlMaisVendidos('cafeteira', 1, redeMedida(MEDIDOS.cafeteira[1]), cfg());
  igual([r.categorias.map(x => x.nome), r.escolhida], [['Cafeteiras elétricas', 'Cafeteiras manuais', 'Jarras de reposição para cafeteiras'], 1]);
});
await caso('palpite sem voto e sem palavra do termo não vira botão; com a palavra no nome, vira', async () => {
  const botoes = async (termo, muda) => (await mlMaisVendidos(termo, 0, redeMedida(MEDIDOS[termo][1], muda), cfg())).categorias.map(x => x.nome);
  igual(await botoes('panela de pressao'), ['Panelas de cozinha', 'Jogos de panelas de cozinha'], 'sem Açúcar');
  igual(await botoes('fone bluetooth'), ['Fones de ouvido'], 'sem Caixas de som');
  igual(await botoes('mala de viagem'), ['Malas', 'Bolsas de viagem e treinamento']);
});
await caso('busca de produtos com 429, erro ou resposta torta: só a categoria mais provável pelo nome, provisória', async () => {
  for (const busca of [resposta({}, 429), () => { throw new Error('caiu'); }, { statusCode: 200, body: '<html>' }, resposta({ results: 'x' })]) {
    const muda = { busca }, rede = redeMedida(MEDIDOS.notebook[1], muda);
    const r = await mlMaisVendidos('notebook', 0, rede, cfg());
    igual([r.ok, r.categorias, r.provisoria], [true, [{ nome: 'Notebooks' }], true]);
    igual(await mlMaisVendidos('notebook', 1, redeMedida(MEDIDOS.notebook[1], muda), cfg()), { ok: false, motivo: 'categoria' }, 'sem voto, a posição 1 não vale');
  }
});
await caso('recusada na hora, a busca de produtos é tentada mais uma vez, depois de uma pausa; demorou, não', async () => {
  const votos = resposta({ results: Array.from({ length: 17 }, () => ({ domain_id: 'MLB-D2' })) });
  const vezes = (rede) => rede.chamadas.filter(c => c.url.includes('/products/search?')).length;
  let n = 0; const pausas = [];
  const rede = redeMedida(MEDIDOS.cafeteira[1], { busca: () => (n++ ? votos : resposta({}, 429)) });
  const r = await mlMaisVendidos('cafeteira', 0, rede, cfg({ pausa: async (ms) => { pausas.push(ms); } }));
  igual([r.categorias[0].nome, r.categorias.length, 'provisoria' in r, vezes(rede), pausas], ['Cafeteiras elétricas', 3, false, 2, [500]]);
  const recusa = redeMedida(MEDIDOS.cafeteira[1], { busca: resposta({}, 429) });
  await mlMaisVendidos('cafeteira', 0, recusa, cfg());
  igual(vezes(recusa), 2, 'só duas');
  let t = T0;
  const lenta = redeMedida(MEDIDOS.cafeteira[1], { busca: () => { t += 2500; throw new Error('tempo'); } });
  igual([(await mlMaisVendidos('cafeteira', 0, lenta, cfg({ relogio: () => t }))).ok, vezes(lenta)], [true, 1]);
});
await caso('categoria repetida (mesmo nome, outro id) vira uma só, a primeira', async () => {
  const rede = redeMedida([['Cadeiras de escritório', 20, 18], ['Cadeiras de escritório', 0, 16]]);
  const r = await mlMaisVendidos('cadeira gamer', 0, rede, cfg());
  igual([r.categorias, rede.chamadas.filter(c => c.url.includes('/highlights/')).length], [[{ nome: 'Cadeiras de escritório' }], 1]);
});
await caso('ranking de uma categoria com erro: ela sai e as outras ficam', async () => {
  const r = await mlMaisVendidos('air fryer', 0, redeCom({ ranking: (op) => (op.url.endsWith('MLB111') ? resposta({}, 500) : resposta({ content: lista(5) })) }), cfg());
  igual(r.categorias, [{ nome: 'Fornos' }, { nome: 'Panelas' }]);
});
await caso('menos de 4 itens com nome, foto e link: vazio', async () => {
  igual(await mlMaisVendidos('air fryer', 0, redeCom({ produto: (id) => resposta(produto(id, Number(id.slice(3)) > 3 ? { pictures: [] } : {})) }), cfg()), { ok: false, motivo: 'vazio' });
});
await caso('palavras: sem acento, sem plural, sem ligação, com a medida junta', async () => {
  igual(mlPalavras('Panelas de Pressão'), mlPalavras('panela pressao'));
  for (const [a, b] of [['ventiladores', 'ventilador'], ['torres', 'torre'], ['televisões', 'televisao'], ['papéis', 'papel'], ['1 TB', '1tb'], ['HDs', 'hd'], ['fones', 'fone']]) igual(mlPalavras(a), mlPalavras(b), a);
  verdade(mlPalavras('Furadores')[0] !== mlPalavras('furadeira')[0], 'furador não é furadeira');
  igual([mlEscolher('', [{ id: 'MLB1', nome: 'De', dominio: '' }], null)[0].nota, mlEscolher('', [{ id: 'MLB1', nome: 'De', dominio: '' }], { results: [{}] })], [0, []]);
});
await caso('itens: primeiro os que têm mais palavras do termo; empate na ordem do ranking; corta em 10 depois de ordenar', async () => {
  const nomes = ['SSD 240GB', 'HD Externo 1TB', 'Ssd Kingston 1 Tb', 'HD 2TB', 'SSD 1TB Nvme'];
  igual(mlOrdenar('ssd 1tb', nomes.map(nome => ({ nome }))).map(i => i.nome), ['Ssd Kingston 1 Tb', 'SSD 1TB Nvme', 'SSD 240GB', 'HD Externo 1TB', 'HD 2TB']);
  const r = await mlMaisVendidos('ssd 1tb', 0, redeCom({ produto: (id) => resposta(produto(id, id === 'MLB19' ? { name: 'SSD 1TB' } : {})) }), cfg());
  igual(r.itens.map(i => i.id), ['MLB19', ...lista(9).map(x => x.id)]);
});

console.log('\n=== Quando não dá ===');
await caso('termo que não vale: sem consulta', async () => {
  const rede = redeCom();
  igual([await mlMaisVendidos('!', 0, rede, cfg()), rede.chamadas.length], [{ ok: false, motivo: 'termo' }, 0]);
});
await caso('interruptores: BUSCA_SITE_LIGADO=nao ou BUSCA_ML_LIGADO=nao desligam; ausente ou outro valor, ligado', async () => {
  for (const extra of [{ BUSCA_SITE_LIGADO: 'nao' }, { BUSCA_ML_LIGADO: ' NAO ' }]) {
    const rede = redeCom();
    igual([await mlMaisVendidos('mochila', 0, rede, cfg({ env: { ...ENV, ...extra } })), rede.chamadas.length], [{ ok: false, motivo: 'desligada' }, 0], JSON.stringify(extra));
  }
  for (const extra of [{}, { BUSCA_ML_LIGADO: '' }, { BUSCA_ML_LIGADO: 'sim', BUSCA_SITE_LIGADO: 'sim' }]) verdade((await mlMaisVendidos('mochila', 0, redeCom(), cfg({ env: { ...ENV, ...extra } }))).ok, JSON.stringify(extra));
});
await caso('nada achado: categoria vazia, ranking vazio, 404 ou só anúncio comum', async () => {
  igual(await mlMaisVendidos('xqzv', 0, redeCom({ categorias: resposta([]) }), cfg()), { ok: false, motivo: 'vazio' });
  for (const ranking of [resposta({ content: [] }), resposta({ message: 'x' }, 404), resposta({ content: lista(20, 'ITEM') }), resposta({ content: [...lista(3), ...lista(17, 'ITEM', 50)] })]) igual(await mlMaisVendidos('mochila', 0, redeCom({ ranking }), cfg()), { ok: false, motivo: 'vazio' });
});
await caso('erro em qualquer etapa: sem_resposta, sem estourar e sem o erro cru', async () => {
  const cai = () => { throw new Error('detalhe interno com token-de-mentira'); };
  for (const muda of [{ token: cai }, { token: {} }, { token: null }, { categorias: cai }, { categorias: resposta({}, 403) }, { categorias: { statusCode: 200, body: '<html>' } }, { ranking: cai }, { ranking: resposta({}, 500) }, { produto: cai }, { produto: resposta({}, 401) }]) {
    igual(await mlMaisVendidos('mochila', 0, redeCom(muda), cfg()), { ok: false, motivo: 'sem_resposta' });
  }
});
await caso('sem ML_SECRET ou sem etiqueta de afiliado: nada é consultado', async () => {
  for (const falta of ['ML_SECRET', 'ML_ETIQUETA', 'ML_MATT_TOOL']) {
    const rede = redeCom();
    igual([await mlMaisVendidos('mochila', 0, rede, cfg({ env: { ...ENV, [falta]: '' } })), rede.chamadas.length], [{ ok: false, motivo: 'sem_resposta' }, 0], falta);
  }
});
await caso('tempo esgotado: para de chamar, e o limite de cada chamada nunca passa do prazo de 8 s', async () => {
  let t = T0;
  const lenta = redeCom({ categorias: () => { t += 3900; return resposta(CATEGORIAS); }, ranking: () => { t += 3900; return resposta({ content: lista(20) }); } });
  igual(await mlMaisVendidos('mochila', 0, lenta, cfg({ relogio: () => t })), { ok: false, motivo: 'sem_resposta' });
  igual(lenta.chamadas.map(c => c.timeout), [4000, 4000, 2500, 4000], 'nenhum produto pedido com 0,2 s de sobra');
  t = T0;
  const quase = redeCom({ categorias: () => { t += 3000; return resposta(CATEGORIAS.slice(0, 1)); }, ranking: () => { t += 3000; return resposta({ content: lista(4) }); } });
  verdade((await mlMaisVendidos('mochila', 0, quase, cfg({ relogio: () => t }))).ok, 'ainda dava tempo');
  igual(quase.chamadas.at(-1).timeout, 2000);
});

console.log('\n=== O nó do fluxo 12 (código do export) ===');
const ORIGINAL = pegarCodigo('12-busca-ml.json', 'Mais vendidos');
const LINHA_HASH = /const HASH = '([a-f0-9]+)' \+ '([a-f0-9]+)';/;
const CHAVE = 'chave-de-teste';
const CODIGO = ORIGINAL.replace(LINHA_HASH, `const HASH = '${sha(CHAVE)}';`);
const HTTP = [{ quando: /./, metodo: 'GET', responde: (op) => redeCom().http(op) }];
const pedido = (query, chave) => [{ json: { headers: chave === undefined ? {} : { 'x-chave': chave }, params: {}, query, body: {}, webhookUrl: 'https://n8n.example/webhook/busca-ml', executionMode: 'production' } }];
await caso('confere a mesma chave do fluxo 11, e não leva código da Shopee', async () => {
  const m = ORIGINAL.match(LINHA_HASH), do11 = pegarCodigo('11-busca-site.json', 'Buscar').match(LINHA_HASH);
  verdade(m && do11 && m[0] === do11[0] && CODIGO !== ORIGINAL, 'os dois fluxos têm que guardar o mesmo sha256');
  verdade(!/graphql|SHOPEE/.test(ORIGINAL), 'sobrou código da Shopee no nó');
});
await caso('sem chave, com chave errada, com o próprio hash ou sem cabeçalhos: nada é consultado', async () => {
  for (const itens of [undefined, '', 'errada', sha(CHAVE)].map(k => pedido({ q: 'mochila' }, k)).concat([[{ json: { query: { q: 'mochila' }, webhookUrl: 'https://n8n.example/x' } }]])) {
    const { saida, chamadas } = await rodar(CODIGO, { itens, env: ENV, http: HTTP });
    igual([saida, chamadas.length], [[{ json: { dados: { ok: false, motivo: 'chave' } } }], 0]);
  }
});
await caso('com a chave certa: a lista da categoria pedida, sem memória e sem segredo na resposta', async () => {
  const memoria = {};
  const { saida, chamadas } = await rodar(CODIGO, { itens: pedido({ q: 'Mochila', c: '1' }, CHAVE), env: ENV, http: HTTP, memoria });
  const d = saida[0].json.dados;
  igual([saida.length, d.ok, d.termo, d.escolhida, d.itens.length, chamadas.length, memoria], [1, true, 'mochila', 1, 10, 26, {}]);
  verdade(!/segredo-do-ml|token-de-mentira|chave-de-teste/.test(JSON.stringify(saida)), 'saiu segredo na resposta');
});
await caso('sem crypto liberado no n8n: nenhuma chave confere', async () => {
  const { saida, chamadas } = await rodar(CODIGO, { itens: pedido({ q: 'mochila' }, CHAVE), env: ENV, http: HTTP, bloquear: ['crypto'] });
  igual([saida[0].json.dados, chamadas.length], [{ ok: false, motivo: 'chave' }, 0]);
});
{
  const { saida } = await rodar(ORIGINAL, { itens: [{ json: {} }], env: ENV, http: HTTP });
  await caso('ensaio (Rodar na mão): resumo de cada termo, sem mostrar a etiqueta', async () => {
    const d = saida[0].json.dados;
    igual([d.ensaio, d.resumo.length, d.resumo[0].quantos, d.resumo[0].comEtiqueta, d.resumo[0].categorias[0]], [true, 19, 10, 10, 'Air fryers']);
    verdade(!/etiquetateste|123456|segredo-do-ml|token-de-mentira/.test(JSON.stringify(saida)), 'o ensaio mostrou etiqueta ou segredo');
  });
  // É o que o ensaio do n8n tem que mostrar depois de subir o fluxo.
  console.log(`\n  impressão digital do nó "Mais vendidos" (export): ${saida[0].json.dados.impressao}`);
}

placar();
