// Bateria dos mais vendidos do Mercado Livre na busca do site (fluxo 12), sem rede: a API é simulada, com categorias
// e produtos inventados. O que não pode: responder sem a chave, mostrar o que não é produto de catálogo, aceitar um
// id de categoria vindo de fora, sair link sem a etiqueta, ou contar o acesso (token) ou o erro cru na resposta.
import crypto from 'node:crypto';
import { mlIndice, mlTexto, mlCategorias, mlRanking, mlFoto, mlLink, mlItem, mlMaisVendidos } from '../../lib/busca-ml.mjs';
import { buscaModelos } from '../../lib/busca-site.mjs';
import { chaveInterna } from '../../lib/mercadolivre.mjs';
import { rodar, pegarCodigo, caso, igual, verdade, placar } from './executar.mjs';

const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
const ENV = { ML_SECRET: 'segredo-do-ml', ML_ETIQUETA: 'etiquetateste', ML_MATT_TOOL: '123456', AMAZON_TAG: 'tagteste-20', MAGALU_LOJA: 'lojateste' };
const T0 = Date.parse('2026-12-23T18:00:00Z');
const TOKEN = 'token-de-mentira';
const CATEGORIAS = [{ domain_id: 'MLB-A', domain_name: 'Air fryers', category_id: 'MLB111', category_name: 'De Ar' }, { domain_name: 'Fornos', category_id: 'MLB222', category_name: 'Outros' }, { category_id: 'MLB333', category_name: 'Panelas' }];
const produto = (id, extra = {}) => ({ id, name: `Produto ${id}`, pictures: [{ url: `http://http2.mlstatic.com/D_${id}-F.jpg` }], ...extra });
const lista = (n, tipo = 'PRODUCT', de = 1) => Array.from({ length: n }, (_, i) => ({ id: `MLB${de + i}`, position: i + 1, type: tipo }));
const resposta = (body, statusCode = 200) => ({ statusCode, body: JSON.stringify(body) });

// A API de mentira. muda: { categorias, ranking, produto, token } troca a resposta de cada etapa (valor ou função).
const redeCom = (muda = {}) => {
  const chamadas = [];
  const usar = (v, padrao, ...a) => (v === undefined ? padrao() : typeof v === 'function' ? v(...a) : v);
  return { chamadas, http: async (op) => {
    chamadas.push(op);
    const u = op.url;
    if (u.endsWith('/webhook/ml-token')) return usar(muda.token, () => ({ token: TOKEN }));
    if (u.includes('/domain_discovery/search?')) return usar(muda.categorias, () => resposta(CATEGORIAS), op);
    if (u.includes('/highlights/MLB/category/')) return usar(muda.ranking, () => resposta({ content: lista(20) }), op);
    const p = u.match(/\/products\/(.+)$/);
    if (p) return usar(muda.produto, () => resposta(produto(p[1])), p[1], op);
    throw new Error(`endereço não previsto: ${u}`);
  } };
};
const cfg = (extra = {}) => ({ env: ENV, relogio: () => T0, ...extra });

console.log('\n=== Peças ===');
await caso('índice da categoria: só 0, 1 ou 2; sem nada, 0; id de categoria ou outra coisa, null', async () => {
  for (const [c, e] of [[undefined, 0], [null, 0], ['', 0], ['0', 0], ['1', 1], [2, 2], ['3', null], ['-1', null], ['MLB222', null], ['1.5', null], [['1', '2'], null], ['01', null]]) igual(mlIndice(c), e, JSON.stringify(c));
});
await caso('categorias: até 3, na ordem, sem repetir, só com id no formato e nome (o do domínio; sem ele, o da categoria)', async () => {
  igual(mlCategorias(CATEGORIAS), [{ id: 'MLB111', nome: 'Air fryers' }, { id: 'MLB222', nome: 'Fornos' }, { id: 'MLB333', nome: 'Panelas' }]);
  igual(mlCategorias([{ category_id: 'MLA1', category_name: 'x' }, { category_id: 'MLB1/../x', category_name: 'x' }, { category_id: 'MLB1' }, null, CATEGORIAS[0], CATEGORIAS[0], { category_id: 'MLB9', category_name: 'Air fryers' }]), [{ id: 'MLB111', nome: 'Air fryers' }]);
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
  igual(rede.chamadas.length, 1 + 1 + 1 + 14, 'token, categoria, ranking e 14 produtos');
  igual(rede.chamadas[1].url, 'https://api.mercadolibre.com/sites/MLB/domain_discovery/search?limit=3&q=air%20fryer');
  igual(rede.chamadas[2].url, 'https://api.mercadolibre.com/highlights/MLB/category/MLB111');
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
    const rede = redeCom();
    const r = await mlMaisVendidos('air fryer', c, rede, cfg());
    igual([r.ok, r.escolhida, rede.chamadas[2].url.split('/').pop()], [true, Number(c), id]);
  }
});
await caso('c fora da lista: motivo "categoria"; id de categoria vindo de fora nem é consultado', async () => {
  const rede = redeCom({ categorias: resposta(CATEGORIAS.slice(0, 1)) });
  igual(await mlMaisVendidos('air fryer', '1', rede, cfg()), { ok: false, motivo: 'categoria' });
  igual(rede.chamadas.length, 2);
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
  const rede = redeCom({ ranking: resposta({ content: [...lista(3, 'ITEM'), ...lista(3, 'USER_PRODUCT', 10), ...lista(2, 'PRODUCT', 20)] }) });
  const r = await mlMaisVendidos('air fryer', 0, rede, cfg());
  igual([r.itens.map(i => i.id), rede.chamadas.length], [['MLB20', 'MLB21'], 5]);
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
  igual(await mlMaisVendidos('xqzv', 0, redeCom({ categorias: resposta([]) }), cfg()), { ok: false, motivo: 'categoria' });
  for (const ranking of [resposta({ content: [] }), resposta({ message: 'x' }, 404), resposta({ content: lista(20, 'ITEM') })]) igual(await mlMaisVendidos('mochila', 0, redeCom({ ranking }), cfg()), { ok: false, motivo: 'vazio' });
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
  igual(lenta.chamadas.map(c => c.timeout), [4000, 4000, 4000], 'nenhum produto pedido com 0,2 s de sobra');
  t = T0;
  const quase = redeCom({ categorias: () => { t += 3000; return resposta(CATEGORIAS); }, ranking: () => { t += 3000; return resposta({ content: lista(2) }); } });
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
  igual([saida.length, d.ok, d.termo, d.escolhida, d.itens.length, chamadas.length, memoria], [1, true, 'mochila', 1, 10, 17, {}]);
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
    igual([d.ensaio, d.resumo.length, d.resumo[0].quantos, d.resumo[0].comEtiqueta, d.resumo[0].categorias[0]], [true, 9, 10, 10, 'Air fryers']);
    verdade(!/etiquetateste|123456|segredo-do-ml|token-de-mentira/.test(JSON.stringify(saida)), 'o ensaio mostrou etiqueta ou segredo');
  });
  // É o que o ensaio do n8n tem que mostrar depois de subir o fluxo.
  console.log(`\n  impressão digital do nó "Mais vendidos" (export): ${saida[0].json.dados.impressao}`);
}

placar();
