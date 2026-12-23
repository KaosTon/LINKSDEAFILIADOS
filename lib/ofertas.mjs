// Funções puras da esteira de ofertas. Elas vão para os nós Code do n8n
// (copiadas no SDK) e são testadas aqui, offline, antes de subir.
//
// Nada aqui chama rede: separar o que decide (texto, link, plataforma,
// assinatura) do que faz chamada deixa a parte que erra calada testável.
import crypto from 'node:crypto';
import nodeUrl from 'node:url';

// No nó Code do n8n (task runner) NÃO existe URL global (ensaio 98, 06/10):
// vem do módulo 'url', que precisa estar liberado em
// NODE_FUNCTION_ALLOW_BUILTIN=crypto,url. Toda a lib usa novaURL.
const URLC = typeof URL !== 'undefined' ? URL : ((nodeUrl && nodeUrl.URL) || null);
export const urlDisponivel = () => !!URLC;
function novaURL(u, base) {
  if (!URLC) throw new Error('URL bloqueado no n8n: falta NODE_FUNCTION_ALLOW_BUILTIN=crypto,url');
  return base === undefined ? new URLC(u) : new URLC(u, base);
}

const URL_RE = /https?:\/\/[^\s<>"']+/gi;


/** Todos os links do texto, sem a pontuação que gruda no fim ("...link)." ). */
export function extrairLinks(texto) {
  return (String(texto || '').match(URL_RE) || []).map(u => u.replace(/[).,;!?]+$/, ''));
}

/** De qual loja é o link. Encurtadores contam: meli.la, amzn.to, s.shopee. */
export function plataformaDe(url) {
  let h;
  try { h = novaURL(url).hostname.toLowerCase(); } catch { return null; }
  if (/(^|\.)shopee\.com\.br$|(^|\.)shope\.ee$/.test(h)) return 'shopee';
  if (/(^|\.)mercadolivre\.com\.br$|(^|\.)mercadolibre\.com$|(^|\.)meli\.la$/.test(h)) return 'mercadolivre';
  if (/(^|\.)amazon\.com\.br$|(^|\.)amzn\.to$|(^|\.)a\.co$/.test(h)) return 'amazon';
  return 'outra';
}

/** Link encurtado precisa ser aberto (seguir o redirecionamento) antes de virar link de afiliado. */
export function eEncurtado(url) {
  try { return /^(amzn\.to|a\.co|meli\.la|s\.shopee\.com\.br|shope\.ee)$/.test(novaURL(url).hostname.toLowerCase()); }
  catch { return false; }
}

/**
 * Amazon: o link de afiliado é o link do produto com ?tag=SUA-TAG.
 * Troca a tag de quem postou a oferta pela sua e tira os rastreios de afiliado
 * dele. Link encurtado (amzn.to) volta null: abra antes.
 */
export function amazonComTag(url, tag) {
  if (!tag) throw new Error('falta a tag da Amazon');
  let u;
  try { u = novaURL(url); } catch { return null; }
  if (!/(^|\.)amazon\.com\.br$/.test(u.hostname.toLowerCase())) return null;
  for (const p of ['tag', 'linkCode', 'linkId', 'ascsubtag', 'ref_', 'creative', 'creativeASIN', 'camp'])
    u.searchParams.delete(p);
  u.searchParams.set('tag', tag);
  return u.toString();
}

/**
 * Shopee (API oficial de afiliados, GraphQL): o corpo do pedido de link curto.
 * Endpoint Brasil: https://open-api.affiliate.shopee.com.br/graphql
 */
export function shopeeCorpo(originUrl, subIds = []) {
  const ids = subIds.slice(0, 5).map(s => JSON.stringify(String(s)));
  const q = `mutation{generateShortLink(input:{originUrl:${JSON.stringify(originUrl)},subIds:[${ids.join(',')}]}){shortLink}}`;
  return JSON.stringify({ query: q });
}

/**
 * Shopee: o cabeçalho Authorization. A assinatura é o SHA256 de
 * AppId + Timestamp + Payload + Secret, com o MESMO texto do corpo que vai na
 * requisição (qualquer espaço diferente invalida). Conferir com a
 * documentação do painel de afiliados no primeiro teste real.
 */
export function shopeeAutorizacao(appId, secret, payload, timestamp = Math.floor(Date.now() / 1000)) {
  if (!appId || !secret) throw new Error('falta AppId ou Secret da Shopee');
  if (!crypto) throw new Error('crypto bloqueado no n8n: falta NODE_FUNCTION_ALLOW_BUILTIN=crypto');
  const assinatura = crypto.createHash('sha256').update(`${appId}${timestamp}${payload}${secret}`).digest('hex');
  return `SHA256 Credential=${appId}, Timestamp=${timestamp}, Signature=${assinatura}`;
}

/** Preço em reais no formato brasileiro: 1234.5 -> "1.234,50". */
export function reais(v) {
  const n = typeof v === 'number' ? v : Number(String(v).replace(/\./g, '').replace(',', '.'));
  if (!isFinite(n)) return null;
  return n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** A legenda da foto no grupo. Sem preço confiável, sai sem preço (nunca inventa). */
export function legenda({ nome, preco, precoAntes, link, loja }) {
  if (!nome || !link) throw new Error('legenda precisa de nome e link');
  const linhas = ['\u{1F525} *OFERTA* \u{1F525}', '', `*${String(nome).trim()}*`];
  const p = preco != null ? reais(preco) : null;
  const a = precoAntes != null ? reais(precoAntes) : null;
  if (p && a && a !== p) linhas.push('', `De ~R$ ${a}~ por *R$ ${p}*`);
  else if (p) linhas.push('', `Por *R$ ${p}*`);
  if (loja) linhas.push(`\u{1F6D2} ${loja}`);
  linhas.push('', `\u{1F449} ${link}`, '', '_Link de afiliado. Preço sujeito a alteração._');
  return linhas.join('\n');
}

// ------------------------------------------------------------ a entrada (Z-API)

/** O que importa do webhook "Ao receber" da Z-API. */
export function lerMensagemZapi(b) {
  b = b || {};
  const img = b.image || null;
  return {
    instancia: b.instanceId || null,
    chat: String(b.phone || ''),                        // grupo: 120363...-group
    grupo: b.isGroup === true,
    autor: String(b.participantPhone || (b.isGroup ? '' : b.phone) || '').replace(/\D/g, ''),
    deMim: b.fromMe === true,
    daApi: b.fromApi === true,
    texto: String((b.text && b.text.message) || (img && img.caption) || '').trim(),
    // Encaminhada de outro grupo, a oferta chega como prévia de link: a foto
    // vem em text.thumbnailUrl, não em image.
    imagem: img ? (img.imageUrl || img.url || null) : ((b.text && b.text.thumbnailUrl) || null),
    // A da prévia é miniatura (17/10: 106x140, sai borrada no post): a foto oficial vem primeiro.
    miniatura: !img && !!(b.text && b.text.thumbnailUrl),
    messageId: b.messageId || null,
  };
}

const ultimos8 = (t) => String(t || '').replace(/\D/g, '').slice(-8);

/**
 * Só vale mensagem do rascunho, de quem pode postar. Ignora o que o próprio
 * robô mandou (fromApi), senão ele posta a própria confirmação.
 */
export function aceitarDoRascunho(m, cfg) {
  if (!cfg || !cfg.rascunho) return { ok: false, motivo: 'rascunho_nao_configurado' };
  if (cfg.instancia && m.instancia && m.instancia !== cfg.instancia) return { ok: false, motivo: 'outra_instancia' };
  if (m.daApi) return { ok: false, motivo: 'enviada_pelo_robo' };
  if (m.chat !== cfg.rascunho) return { ok: false, motivo: 'fora_do_rascunho' };
  // Quem pode postar: o autor (pelo telefone, DDD + 8 dígitos tolera o nono
  // dígito) ou o próprio número do robô digitado no celular (fromMe).
  const doAutor = !!cfg.autor && !!m.autor && ultimos8(m.autor) === ultimos8(cfg.autor);
  if (!doAutor && !m.deMim) return { ok: false, motivo: 'autor_nao_autorizado' };
  if (!m.texto && !m.imagem) return { ok: false, motivo: 'vazia' };
  return { ok: true };
}

/** Troca cada link original pelo convertido, no texto que o autor escreveu. */
export function trocarLinks(texto, mapa) {
  let t = String(texto || '');
  // O mais longo primeiro: um link que é começo de outro não estraga o maior.
  const pares = Object.entries(mapa).sort((a, b) => b[0].length - a[0].length);
  for (const [de, para] of pares) t = t.split(de).join(para);
  return t;
}

/** Garante o aviso de afiliado no fim, sem duplicar. */
export function comAviso(texto) {
  const t = String(texto || '').trim();
  return /afiliad/i.test(t) ? t : `${t}\n\n_Link de afiliado. Preço sujeito a alteração._`;
}

/**
 * A conversão que não precisa de rede. Amazon recebe o link já aberto (sem
 * amzn.to). Shopee volta { rede: 'shopee' }: quem chama a API é o nó.
 * Mercado Livre só passa link meli.la (o que sai do painel de afiliados);
 * link comum do ML não rende comissão e é recusado com o motivo.
 */
export function converterSemRede(url, cfg) {
  const loja = plataformaDe(url);
  if (loja === 'amazon') {
    if (eEncurtado(url)) return { ok: false, loja, motivo: 'amazon_encurtado' };
    if (!cfg.amazonTag) return { ok: false, loja, motivo: 'falta_AMAZON_TAG' };
    return { ok: true, loja, url: amazonComTag(url, cfg.amazonTag) };
  }
  if (loja === 'shopee') return { ok: false, loja, rede: 'shopee' };
  if (loja === 'mercadolivre') {
    if (/(^|\.)meli\.la$/i.test(novaURL(url).hostname)) return { ok: true, loja, url };
    const meu = mlAfiliado(url, cfg);
    return meu ? { ok: true, loja, url: meu } : { ok: false, loja, motivo: 'ml_precisa_link_do_painel' };
  }
  if (/(^|\.)magazinevoce\.com\.br$/i.test(novaURL(url).hostname)) return { ok: true, loja: 'magalu', url: magaluNaMinhaLoja(url, cfg.magaluLoja) };
  if (/(^|\.)magazineluiza\.com\.br$/i.test(novaURL(url).hostname)) {
    return cfg.magaluLoja && /\/p\//.test(novaURL(url).pathname)
      ? { ok: true, loja: 'magalu', url: magaluNaMinhaLoja(url, cfg.magaluLoja) }
      : { ok: false, loja: 'magalu', motivo: 'magalu_precisa_link_da_sua_loja' };
  }
  return { ok: false, loja, motivo: 'loja_desconhecida' };
}

/**
 * Magalu (Influenciador Magalu): o link da loja é
 * magazinevoce.com.br/magazineSUALOJA/produto/p/ID/cat/sub/. O link de outra
 * loja vira da sua trocando o primeiro pedaço do caminho; o link do site
 * (magazineluiza.com.br/produto/p/ID/...) vira da sua loja ganhando esse
 * pedaço na frente. MAGALU_LOJA vale com ou sem o "magazine" na frente.
 */
export function lojaMagalu(loja) {
  const l = String(loja || '').trim().replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!l) return '';
  return l.startsWith('magazine') ? l : `magazine${l}`;
}

// Rastreio de quem divulgou antes (20/11: o canal oficial manda partner_id e utm_*): sai do link, para a venda
// ficar só com a sua loja. O seller_id fica: é ele que diz de qual vendedor é a oferta.
const RASTREIO_MAGALU = /^(partner_id|utm_\w+|promoter_id|tag|origem|campaign|cmp|fbclid|gclid)$/i;
export function magaluNaMinhaLoja(url, loja) {
  const minha = lojaMagalu(loja);
  if (!minha) return url;
  const u = novaURL(url);
  for (const k of [...u.searchParams.keys()]) if (RASTREIO_MAGALU.test(k)) u.searchParams.delete(k);
  const partes = u.pathname.split('/');
  if (/(^|\.)magazineluiza\.com\.br$/i.test(u.hostname)) {
    u.hostname = 'www.magazinevoce.com.br';
    u.pathname = `/${minha}${u.pathname}`;
    return u.toString();
  }
  if (partes.length > 2 && partes[1]) partes[1] = minha;
  u.pathname = partes.join('/');
  return u.toString();
}

/**
 * Mercado Livre: link de produto + ?matt_word=ETIQUETA&matt_tool=ID dele.
 * Testado em 06/10: o clique nesse link contou nas Métricas dele. Só página de
 * produto (/p/MLB..., /up/MLBU..., produto.mercadolivre.com.br/MLB-...);
 * perfil social, lista e busca voltam null.
 */
export function mlAfiliado(url, cfg) {
  if (!cfg || !cfg.mlEtiqueta || !cfg.mlTool) return null;
  let u; try { u = novaURL(url); } catch { return null; }
  if (!/(^|\.)mercadolivre\.com\.br$/i.test(u.hostname)) return null;
  if (!/\/(p|up)\/MLBU?\d+|\/MLB-\d+/i.test(u.pathname)) return null;
  // Link curto: o nome do produto no endereço é enfeite, /p/MLB123 abre o mesmo produto.
  const cat = u.pathname.match(/\/(p\/MLB\d+|up\/MLBU\d+)/i);
  if (cat) { u.hostname = 'www.mercadolivre.com.br'; u.pathname = `/${cat[1]}`; }
  u.search = ''; u.hash = '';
  u.searchParams.set('matt_word', String(cfg.mlEtiqueta).trim());
  u.searchParams.set('matt_tool', String(cfg.mlTool).trim());
  return u.toString();
}

const semAcento = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const PALAVRAS_VAZIAS = new Set(['com', 'para', 'pra', 'de', 'do', 'da', 'dos', 'das', 'em', 'cor', 'kit', 'e', 'o', 'a', 'and', 'the']);
const palavras = (t) => semAcento(t).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !PALAVRAS_VAZIAS.has(w));

/**
 * Na página do perfil de outro afiliado (onde o meli.la dele cai), acha o
 * produto da oferta comparando o nome do post com o endereço de cada produto.
 * Só aceita se pelo menos 60% das palavras do nome estão no endereço; na
 * dúvida volta null (melhor descartar que postar produto errado).
 */
/** Quantas unidades o nome diz ("Kit 3", "2 unidades", "com 4"); 1 se não diz. */
export function quantidade(nome) {
  const t = semAcento(nome);
  const m = t.match(/\b(?:kit|combo|pack|c\/)\s*(?:com\s*)?(\d{1,2})\b/) || t.match(/\b(\d{1,2})\s*(?:un|unid|unidades|pecas|pares|pcs|latas|rolos|pacotes|caixas|frascos|potes)\b/)
    // "10x Salgadinho..." no começo do nome (25/11: saiu "10x Cheetos" e o link era de 1 pacote), "Leve 3",
    // "10 x 250g". Parcela ("10x sem juros", "em 10x de R$") não conta.
    || t.match(/^\s*(\d{1,2})\s*x\s+(?!sem\b|de\b|r\$)[a-z]/) || t.match(/\bleve\s+(\d{1,2})\b/)
    || t.match(/\b(\d{1,2})\s*x\s*\d+(?:[.,]\d+)?\s*(?:g|kg|ml|l|un)\b/);
  return m ? Number(m[1]) : 1;
}

/**
 * Vitrine de afiliado do ML (mercadolivre.com.br/social/fulano?ref=...): o meli.la
 * de outro canal cai aqui, e o produto divulgado é o card em destaque
 * (c_id=/home/card-featured), com preço. O resto da página é recomendação.
 */
export function lerVitrineML(html) {
  const b = String(html || '').replace(/\\u002F/gi, '/').replace(/\\\//g, '/');
  const dest = b.match(/href="(https?:\/\/[^"]*?MLB-?(\d{6,})[^"]*?card-featured[^"]*)"/);
  if (!dest) return null;
  const id = `MLB${dest[2]}`;
  // Card novo (18/10): metadata.id é o anúncio e o do produto de catálogo vem em product_id.
  let k = b.indexOf(`"metadata":{"id":"${id}"`);
  if (k < 0) k = b.indexOf(`"product_id":"${id}"`);
  if (k < 0) return null;
  const card = b.slice(k, k + 4000);
  const titulo = (card.match(/"title":\{"text":"([^"]+)"/) || [])[1];
  const preco = Number((card.match(/"current_price":\{"value":([\d.]+)/) || [])[1]) || null;
  const antes = Number((card.match(/"previous_price":\{"value":([\d.]+)/) || [])[1]) || null;
  const url = dest[1].replace(/&amp;/g, '&').split(/[?#]/)[0];
  if (!titulo || !preco) return null;
  const og = (b.match(/property="og:image" content="(https:\/\/[^"]+)"/) || [])[1] || null;
  return { id, url, nome: titulo, preco, precoDe: antes && antes > preco && antes <= preco * 5 ? antes : null, foto: og };
}

export function escolherProdutoML(html, nome) {
  const b = String(html || '').replace(/\\u002F/gi, '/').replace(/\\\//g, '/').replace(/&amp;/g, '&');
  if (/abuse-captcha/.test(b.slice(0, 2000))) return null;
  // No JSON da página o endereço vem sem "https://" (www.mercadolivre.com.br/...).
  // produto.mercadolivre.com.br/MLB-123-... vem logo depois do domínio (sem outra barra):
  // até 16/10 esse formato nunca casava e sobravam só as recomendações da vitrine.
  const achados = [...b.matchAll(/(?:https?:\/\/)?(?:www\.|produto\.)mercadolivre\.com\.br\/(?:[^"'\s<>]*?\/)?(?:p\/MLB\d+|up\/MLBU\d+|MLB-\d+[^"'\s<>?#]*)/g)]
    .map(m => (/^https?:/.test(m[0]) ? m[0] : `https://${m[0]}`));
  const alvo = palavras(nome);
  if (alvo.length < 2) return null;
  const q = quantidade(nome);
  let melhor = null, nota = 0;
  const vistos = new Set();
  for (const url of achados) {
    const id = (url.match(/MLBU?-?\d+/i) || [''])[0].replace('-', '');
    if (vistos.has(id)) continue;
    vistos.add(id);
    // "Kit 3 Legging" não pode virar a legging avulsa (16/10).
    if (quantidade(url.split('mercadolivre.com.br/')[1].replace(/[-_/]/g, ' ')) !== q) continue;
    const doLink = new Set(palavras(url.split('mercadolivre.com.br/')[1]));
    const n = alvo.filter(w => doLink.has(w)).length / alvo.length;
    if (n > nota) { nota = n; melhor = url; }
  }
  return nota >= 0.6 ? melhor : null;
}

/** Shopee: tira o que vem depois do "?" (rastreio de quem divulgou antes). */
export function limparShopee(url) {
  const u = novaURL(url);
  u.search = ''; u.hash = '';
  return u.toString();
}

/** O motivo em português, para a resposta no rascunho. */
export const MOTIVOS = {
  amazon_encurtado: 'não consegui abrir o link curto da Amazon',
  falta_AMAZON_TAG: 'falta configurar a sua tag da Amazon (AMAZON_TAG)',
  ml_precisa_link_do_painel: 'Mercado Livre: mande o link do produto (ou o meli.la do seu painel); falta ML_ETIQUETA e ML_MATT_TOOL',
  magalu_precisa_link_da_sua_loja: 'Magalu: mande o link da sua loja (magazinevoce.com.br) ou configure MAGALU_LOJA',
  loja_desconhecida: 'não sei converter links desta loja',
  falta_shopee: 'falta configurar a Shopee (SHOPEE_APP_ID e SHOPEE_SECRET)',
  shopee_recusou: 'a Shopee não gerou o link',
  sem_link: 'não achei link na mensagem (para cupom sem link, comece com CUPOM)',
  nao_abriu: 'não consegui abrir um link curto',
  falta_GRUPO_OFERTAS: 'falta configurar o grupo de ofertas (GRUPO_OFERTAS)',
  ml_terceiro: 'Mercado Livre: não achei o produto para montar o seu link',
  ml_de_outra_pessoa: 'Mercado Livre: esse meli.la é de outra pessoa e não achei o produto para trocar pelo seu link; gere o link no seu painel',
  sem_url: 'o n8n está sem o módulo url (NODE_FUNCTION_ALLOW_BUILTIN=crypto,url)',
};

// ------------------------------------------------------------ a esteira (fluxo 01)

/**
 * Da mensagem do rascunho até a oferta pronta para o grupo. A rede vem de fora
 * (rede.abrir segue link curto, rede.shopee gera o link curto da Shopee), para
 * o teste trocar por falsos.
 *
 * Volta { acao: 'ignorar' } (não responde nada), { acao: 'recusar', resposta }
 * (responde no rascunho e não posta) ou { acao: 'postar', grupo, texto, imagem }.
 * Se um link não converteu, não posta nada: postar com o link de outra pessoa
 * é pior do que não postar.
 */
/**
 * Prévia no rascunho (19/10, pedido do Wellington): com cfg.previa, a oferta pronta volta primeiro
 * para o rascunho, igual vai sair no grupo, e fica guardada em estado.pendente. "sim" posta no grupo,
 * "não" cancela. Só a última oferta fica esperando; depois de PREVIA_VALIDADE ela vence.
 */
const PREVIA_VALIDADE = 6 * 3600e3;
const SIM = /^\s*(sim|s|ok|pode|posta|pode postar|manda)\s*[.!]*\s*$/i;
const NAO = /^\s*(n[aã]o|n|cancela|cancelar)\s*[.!]*\s*$/i;

export async function prepararOferta(body, cfg, rede, vistos = [], estado = null) {
  const m = lerMensagemZapi(body);
  const a = aceitarDoRascunho(m, cfg);
  if (!a.ok) return { acao: 'ignorar', motivo: a.motivo };
  if (m.messageId) {
    if (vistos.includes(m.messageId)) return { acao: 'ignorar', motivo: 'repetida' };
    vistos.push(m.messageId);
    if (vistos.length > 200) vistos.splice(0, vistos.length - 200);
  }
  const previa = !!(cfg.previa && estado);
  const agora = cfg.agora || Date.now();
  if (previa && !m.imagem && (SIM.test(m.texto) || NAO.test(m.texto))) {
    const p = estado.pendente;
    estado.pendente = null;
    if (!p || agora - p.quando > PREVIA_VALIDADE)
      return { acao: 'recusar', postar: false, resposta: '\u2139\uFE0F Não tem oferta esperando confirmação. Mande a oferta de novo.' };
    if (NAO.test(m.texto)) return { acao: 'recusar', postar: false, resposta: '\u{1F6AB} Cancelado, não postei.' };
    return { ...p.oferta, acao: 'postar', postar: true, grupo: cfg.grupo, aviso: '' };
  }
  const pronta = (r) => {
    if (!previa) return r;
    estado.pendente = { quando: agora, oferta: r };
    return { ...r, previa: true, grupo: cfg.rascunho };
  };
  const recusa = (motivos) => ({ acao: 'recusar', postar: false,
    resposta: ['\u274C Não postei.', ...[...new Set(motivos)].map(k => `\u2022 ${MOTIVOS[k] || k}`)].join('\n') });
  if (!urlDisponivel()) return recusa(['sem_url']);
  if (!cfg.grupo) return recusa(['falta_GRUPO_OFERTAS']);
  const links = [...new Set(extrairLinks(m.texto))];
  // CUPOM: mensagem que começa com "CUPOM" vai para o grupo mesmo sem link.
  // Se tiver link, ele é convertido como numa oferta.
  const cupom = eCupom(m.texto);
  if (!links.length && cupom) return pronta({ acao: 'postar', postar: true, grupo: cfg.grupo, texto: m.texto, imagem: m.imagem || '' });
  if (!links.length) return recusa(['sem_link']);

  const mapa = {}, chaves = {}, problemas = [];
  const lido = lerPost(m.texto);
  const nomePost = lido.nome;
  for (const de of links) {
    const c = await converterLink(de, cfg, rede, false, nomePost);
    if (c.ok) { mapa[de] = c.url; chaves[de] = c.chave || ''; } else problemas.push(c.motivo);
  }
  if (problemas.length) return recusa(problemas);
  const principal = (lido.link && mapa[lido.link]) ? lido.link : links[links.length - 1];
  const nome = nomePost || String(m.texto).split('\n').map(s => s.trim()).find(s => s && !/https?:/i.test(s)) || '';
  // Sem foto na mensagem (texto puro, 14/10): busca a foto oficial na loja.
  // Foto mandada com marca de outro grupo (18/10): a IA confere; com marca, vale a foto da loja ou nenhuma. Se a IA falhar, fica a foto.
  let propria = m.imagem && !m.miniatura ? m.imagem : '', marcada = false;
  if (propria && rede.fotoLimpa) {
    let limpa = true;
    try { limpa = await rede.fotoLimpa(propria); } catch (e) { limpa = true; }
    if (!limpa) { propria = ''; marcada = true; }
  }
  // A loja é aberta sempre (16/11): dá a foto oficial quando falta e o preço de agora para conferir o do texto.
  const daLoja = await produtoNaLoja(chaves[principal], rede, mapa[principal], !propria);
  const imagem = propria || daLoja.foto || (marcada ? '' : m.imagem);
  // Só a miniatura da prévia do link (02/11, 140x64): sai borrada. Avisa na prévia para mandar com a foto.
  const soMiniatura = !!imagem && imagem === m.imagem && m.miniatura;
  const avisoFoto = marcada ? (imagem
    ? '\u{1F4F7} A sua foto tinha a marca de outro grupo; usei a foto da loja.'
    : '\u{1F4F7} A sua foto tinha a marca de outro grupo e não achei a foto da loja; saiu sem foto. Se quiser, mande de novo com uma foto limpa.')
    : soMiniatura ? '\u{1F4F7} Só tenho a miniatura do link: a foto vai sair borrada. Mande de novo com a foto do produto anexada.' : '';
  const aviso = [avisoDoPreco(cupom ? null : lido.preco, daLoja), avisoFoto].filter(Boolean).join('\n');
  // Com nome e preço lidos, sai no padrão do grupo (o mesmo do garimpo); senão, o texto como veio.
  let texto = trocarLinks(m.texto, mapa).trim();
  const padrao = !cupom && lido.tipo === 'produto' && !!nomePost && !!lido.preco;
  if (padrao) {
    // 09/11: a primeira linha em MAIÚSCULA no rascunho é a chamada que você escolheu; a IA só entra sem ela.
    const chamada = chamadaDoRascunho(m.texto, nomePost) || await pedirChamada(rede, nomePost);
    const linhas = String(m.texto).split('\n');
    const outros = links.filter(l => l !== principal).map(l => {
      const k = linhas.findIndex(x => x.includes(l));
      const perto = `${linhas[k] || ''} ${linhas[k - 1] || ''}`;
      return /cupo/i.test(perto) ? `\u{1F3F7}\uFE0F Resgate o cupom: ${mapa[l]}` : `\u{1F517} ${mapa[l]}`;
    });
    texto = legendaAchado({ ...lido, nome: nomePost, link: mapa[principal], chave: chaves[principal], chamada });
    if (outros.length) texto += `\n\n${outros.join('\n')}`;
  }
  // Com foto, sai como prévia grande do link (send-link) com o nome como título.
  return pronta({ acao: 'postar', postar: true, grupo: cfg.grupo, texto, imagem: imagem || '',
    link: imagem ? (mapa[principal] || '') : '', titulo: nome.slice(0, 100), aviso,
    tipo: padrao ? 'produto' : 'texto', chave: chaves[principal] || '', miniatura: soMiniatura });
}

/**
 * Foto do mesmo produto fora da Amazon (16/11): busca o nome na Shopee, fica com quem tem quase todas as
 * palavras do nome (60%) e a mesma quantidade no nome; a IA confere com a foto da Amazon (marca, modelo,
 * quantidade, cor) e a marca escrita nas duas fotos tem que bater (problemaEntreLojas). A foto da Amazon só
 * é olhada para comparar, nunca alterada nem postada no lugar. Sem certeza, null (vai a foto original).
 */
export function nomesParecidos(nome, outro) {
  const a = palavras(nome), b = new Set(palavras(outro));
  if (!a.length || a.filter(w => b.has(w)).length / a.length < 0.6) return false;
  const q = quantidade(nome);
  return q <= 1 || new RegExp(`(^|[^\\d])${q}([^\\d]|$)`).test(semAcento(outro));
}
/**
 * Marca e modelo escritos no produto (16/11, pedido do Wellington: "não pode postar um produto e falar que é outro"):
 * as palavras do nome da oferta que aparecem escritas na foto da Amazon têm que aparecer na foto da outra loja.
 * Sem nenhuma (produto sem marca escrita), não dá para ter certeza: volta o motivo e fica a foto original.
 * Palavra parecida no lugar ("A15" e "A25") recusa; falta de mais de 1/3 das palavras também.
 */
export function problemaEntreLojas(nome, daAmazon, daOutra) {
  if (!daAmazon || !daOutra) return 'leitura falhou';
  const doNome = new Set(semAcento(nome).toUpperCase().split(/[^A-Z0-9]+/).filter(w => w.length >= 3 && /[A-Z]/.test(w)));
  const chave = [...new Set(daAmazon)].filter(w => doNome.has(w));
  if (!chave.length) return 'sem marca escrita para conferir';
  const outra = new Set(daOutra);
  const faltam = chave.filter(w => !outra.has(w));
  const trocada = faltam.find(w => [...outra].some(o => distancia(o, w) <= (w.length >= 5 ? 2 : 1)));
  if (trocada) return `${trocada} diferente na outra loja`;
  if (faltam.length > chave.length / 3) return `faltou ${faltam.slice(0, 2).join(', ')}`;
  return null;
}
export async function fotoDeOutraLoja(nome, fotoAmazon, rede) {
  if (!nome || !fotoAmazon || !rede || !rede.shopeeBusca || !rede.mesmoProdutoFoto || !rede.textosDaFoto) return null;
  let lista = [];
  try { lista = (await rede.shopeeBusca(nome)) || []; } catch (e) { return null; }
  const candidatos = lista.filter(x => x.foto && nomesParecidos(nome, x.nome)).slice(0, 2);
  if (!candidatos.length) return null;
  let daAmazon = null;
  try { daAmazon = await rede.textosDaFoto(fotoAmazon); } catch (e) { return null; }
  for (const o of candidatos) {
    try {
      const [v, daOutra] = await Promise.all([rede.mesmoProdutoFoto(fotoAmazon, o.foto), rede.textosDaFoto(o.foto)]);
      if (v && v.igual && !problemaEntreLojas(nome, daAmazon, daOutra)) return o.foto;
    } catch (e) { /* tenta o próximo */ }
  }
  return null;
}
export function pedidoMesmoProduto(fotoA, fotoB, modelo) {
  const texto = 'Imagem 1 e imagem 2 são fotos de produto de lojas diferentes. As duas mostram exatamente o mesmo produto à venda: '
    + 'mesma marca, mesmo modelo ou versão, mesma quantidade de itens e mesma cor? Ignore fundo, ângulo, iluminação, selos de promoção '
    + 'e pequenas mudanças de embalagem. Diga false se for outro modelo, outra versão, outra quantidade, outra cor, ou se uma delas tiver '
    + 'itens a mais (kit, brinde). Responda só JSON: {"igual": true ou false, "motivo": "curto"}';
  return { model: modelo || MODELO_CHAMADA, temperature: 0,
    messages: [{ role: 'user', content: [{ type: 'text', text: texto }, { type: 'image_url', image_url: { url: fotoA } }, { type: 'image_url', image_url: { url: fotoB } }] }] };
}

/**
 * Foto em cena no rascunho (16/11): a oferta que o Wellington manda ganha a foto em cena, com a mesma
 * conferência do garimpo. Na Amazon a cena sai da foto do mesmo produto na Shopee (fotoDeOutraLoja), e fica de fora o post que
 * não saiu no padrão do grupo ou que só tem a miniatura do link. Limite próprio por dia (cfg.cenaPorDia,
 * RASCUNHO_CENA_POR_DIA, 20; 0 desliga). Sai já na prévia; com "sim", vai ao grupo como foto com legenda.
 */
export async function cenaNoRascunho(r, estado, agora, cfg, rede) {
  if (!r || r.acao !== 'postar' || !r.previa || r.tipo !== 'produto' || r.miniatura || !cfg.cenaPorDia || !estado) return r;
  const junta = (x) => [r.aviso, x].filter(Boolean).join('\n');
  // Amazon (16/11): a foto da Amazon não pode ser alterada. A cena sai da foto do MESMO produto em outra
  // loja (Shopee), conferida com a da Amazon; o post leva o link da Amazon. Sem achar, vai a foto original.
  const amazon = /^amazon:/.test(r.chave || '');
  let base = r;
  if (amazon) {
    const outra = await fotoDeOutraLoja(r.titulo, r.imagem, rede);
    if (!outra) return { ...r, aviso: junta('\u{1F4F8} Amazon: a foto deles não pode ser alterada e não achei o mesmo produto na Shopee para fazer a foto em cena. Vai a foto original.') };
    base = { ...r, imagem: outra, chave: 'outra-loja:' + r.chave };
  }
  const feito = await hospedarCena(await comFotoEmCena(base, estado, agora, { ...cfg, cenaSempre: true, cenaIntervalo: 0 }, rede), rede);
  // Sem cena, a Amazon volta com a foto dela (nunca a da outra loja).
  const c = amazon ? { ...r, cena: feito.cena, cena_log: feito.cena_log } : feito;
  // Só com endereço https: a data:image (1,5 MB) não vai para a memória do fluxo.
  if (/^https:\/\//.test(c.cena || '')) {
    if (estado.pendente && estado.pendente.oferta) estado.pendente.oferta = { ...estado.pendente.oferta, imagem: c.cena, link: '', cena: c.cena };
    return { ...c, imagem: c.cena, link: '', aviso: junta(amazon
      ? '\u{1F4F8} Foto em cena feita a partir da foto do mesmo produto na Shopee (a da Amazon não pode ser alterada). Confira se é o mesmo produto antes do sim.'
      : '\u{1F4F8} Foto em cena feita pela IA e conferida com a foto da loja. Não gostou? Responda não e mande de novo.') };
  }
  const log = c.cena_log || [];
  if (log.some(x => /^recusada/.test(x))) return { ...c, aviso: junta('\u{1F4F8} A foto em cena não passou na conferência; vai a foto da loja.') };
  if (log.length) return { ...c, aviso: junta('\u{1F4F8} Não consegui fazer a foto em cena agora; vai a foto da loja.') };
  return c;
}

/**
 * Preço do texto longe do da loja (15/11: o rascunho leu "Por R$1,13" num papel de R$27): avisa na prévia.
 * Abaixo de 70% do preço da loja ou acima de 150% (cupom e programe e poupe ficam dentro). Na Shopee
 * a API dá o preço da opção mais barata, então só o preço abaixo dela é aviso.
 */
export function avisoDoPreco(preco, daLoja) {
  if (!preco || !daLoja || !daLoja.preco) return '';
  const r = preco / daLoja.preco;
  if (r >= 0.7 && (r <= 1.5 || daLoja.menorOpcao)) return '';
  return `⚠️ Confira o preço: no texto está R$${reaisCurto(preco)} e na loja agora está R$${reaisCurto(daLoja.preco)}.`;
}

/**
 * Foto e preço oficiais do produto: API da Shopee (por loja e item), catálogo do ML ou página da Amazon.
 * A foto só é buscada quando falta (no ML, a escolha da foto da galeria passa pela IA). Sem nada, {}.
 */
async function produtoNaLoja(chave, rede, url, querFoto = true) {
  const k = String(chave || '');
  const cat = String(url || '').match(/mercadolivre\.com\.br\/p\/(MLB\d+)/i);
  try {
    if (k.startsWith('shopee:') && rede.shopeeProduto) {
      const [loja, item] = k.slice(7).split('.');
      const o = await rede.shopeeProduto(loja, item);
      return o ? { foto: o.foto || '', preco: o.preco || null, menorOpcao: true } : {};
    }
    if (cat && rede.mlCatalogo) {
      const d = (await rede.mlCatalogo(cat[1].toUpperCase())) || {};
      return { foto: querFoto ? await fotoDaGaleria(d, rede) : '', preco: d.preco || null };
    }
    if (k.startsWith('amazon:') && rede.pagina) {
      const d = lerPaginaAmazon(await rede.pagina(`https://www.amazon.com.br/dp/${k.slice(7)}`));
      return { foto: d.foto || '', preco: d.preco || null };
    }
  } catch (e) { /* sem dados da loja, segue sem */ }
  return {};
}

/** Resumo do dia para o rascunho (22h): o que saiu por loja e o que foi descartado e por quê. */
const MOTIVO_RESUMO = {
  preco_diferente_da_loja: 'Preço do canal diferente da loja', produto_diferente_do_post: 'Link com produto diferente do texto',
  ml_sem_conferir_antigo: 'ML sem como conferir e post antigo', sem_preco_na_loja: 'Sem preço ou estoque na loja',
  ml_catalogo_sem_preco: 'Mercado Livre não mostrou o preço para conferir',
  sem_foto: 'Sem foto', foto_de_outro_grupo: 'Foto com marca de outro grupo', sem_nome: 'Sem nome de produto',
  repetido: 'Repetido (já saiu na semana)', parecido_com_recente: 'Parecido com um post recente', proibido: 'Categoria proibida',
  cupom_do_canal: 'Cupom pessoal do canal', ml_terceiro: 'ML de outro canal sem achar o produto', nao_abriu: 'Link que não abriu',
  loja_desconhecida: 'Loja que não converto', ml_de_outra_pessoa: 'ML de outra pessoa', sem_link: 'Sem link',
  loja_pouco_confiavel: 'Shopee: nota ou vendas baixas, ou produto caro em loja comum',
  shopee_sem_produto: 'Shopee: link de campanha, sem achar o produto',
  amazon_sem_produto: 'Amazon: link que não é de produto (página de ofertas)',
};
const LOJA_RESUMO = { amazon: 'Amazon', shopee: 'Shopee', ml: 'Mercado Livre', magalu: 'Magalu', cupom: 'Cupons' };
export function lojaDaChave(chave) {
  const k = String(chave || '').split(':')[0];
  return LOJA_RESUMO[k] ? k : 'outra';
}
/** Story no Instagram (09/11): o card do status, 1080x1920, sem legenda (story não tem). */
export function pedidosStoryIG(igUser, token, imagem) {
  if (!igUser || !token || !/^https:\/\//.test(String(imagem || ''))) return null;
  const raiz = `https://graph.facebook.com/v21.0/${encodeURIComponent(igUser)}`;
  return {
    criar: { url: `${raiz}/media`, body: { image_url: imagem, media_type: 'STORIES', access_token: token } },
    publicar: (id) => ({ url: `${raiz}/media_publish`, body: { creation_id: id, access_token: token } }),
  };
}

/**
 * Painel do resumo (17/10): cliques nas ofertas (encurtador) e vendas da Shopee (conversionReport).
 * Cada parte que falhar fica de fora, o resumo sai igual. Os contadores do encurtador são acumulados:
 * o do dia sai da diferença para a foto da véspera, guardada em mem.historico (um registro por dia, 40 dias).
 * A lista de membros (Z-API) só é guardada para as boas-vindas das 19h. Grupo e anúncios saem no
 * relatório do dia do fluxo 05 (17/11), com a origem de cada pessoa.
 */
export async function coletarPainel(rede, grupos, agora) {
  const p = { membros: null, cliques: null, shopee: null, ids: null };
  try {
    // A rede devolve a lista de participantes (ou só o número, nos testes antigos).
    const n = [], ids = [];
    for (const g of grupos) {
      const x = await rede.membrosDoGrupo(g);
      if (Array.isArray(x)) { n.push(x.length); ids.push(...x.map(idDoMembro)); } else n.push(x);
    }
    if (n.length && n.every(x => Number.isInteger(x))) p.membros = n.reduce((a, b) => a + b, 0);
    if (ids.length && ids.length === p.membros) p.ids = [...new Set(ids)];
  } catch (e) { /* sem membros */ }
  try { p.cliques = (await rede.cliques()) || null; } catch (e) { /* sem cliques */ }
  try {
    // Desde o dia 1º do mês, ou desde ontem se hoje é dia 1º (15/11: o resumo só via o dia de hoje,
    // e a Shopee leva horas para mostrar a venda; as de 22/10 nunca apareceram).
    const dia = diaSP(agora), desde = dia.slice(8) === '01' ? menosDias(dia, 1) : dia.slice(0, 8) + '01';
    const ini = Math.floor(Date.parse(`${desde}T00:00:00-03:00`) / 1000);
    const r = await rede.shopeeVendas(ini, Math.floor(agora.getTime() / 1000));
    p.shopee = Array.isArray(r) ? vendasPorPeriodo(r, agora) : (r || null);
  } catch (e) { /* sem Shopee */ }
  return p;
}

/** Quem entrou e saiu (27/10): só um resumo curto do telefone fica guardado, nunca o número. */
export function idDoMembro(telefone) {
  const t = String(telefone || '');
  return crypto ? crypto.createHash('sha256').update('membro:' + t).digest('hex').slice(0, 12) : t.slice(-6);
}

const menosDias = (dia, n) => new Date(Date.parse(`${dia}T12:00:00Z`) - n * 864e5).toISOString().slice(0, 10);
const diferenca = (agora, antes) => Object.fromEntries(Object.entries(agora || {})
  .map(([k, v]) => [k, v - ((antes || {})[k] || 0)]).filter(([, v]) => v > 0));

/** Guarda a foto do dia em mem.historico e devolve o que o resumo mostra. */
export function guardarPainel(mem, agora, p) {
  const dia = diaSP(agora);
  const links = {};
  for (const l of (p.cliques && p.cliques.top) || []) links[l.url] = l.cliques;
  const hoje = { dia, membros: p.membros, links: p.cliques ? links : null };
  const hist = (mem.historico || []).filter(h => h.dia !== dia);
  const ontem = [...hist].reverse().find(h => h.dia < dia) || null;
  mem.historico = [...hist, hoje].slice(-40);
  // A lista de hoje fica para as boas-vindas das 19h de amanhã (chegaramDesde, fluxo 03).
  if (p.ids) mem.membrosIds = { dia, ids: p.ids };
  delete mem.membrosAntes;
  const titulo = (url) => (mem.titulos || {})[url] || url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40);
  return {
    topOfertas: hoje.links && ontem && ontem.links
      ? Object.entries(diferenca(hoje.links, ontem.links)).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([url, n]) => ({ titulo: titulo(url), cliques: n }))
      : null,
    shopee: p.shopee,
  };
}

function linhasPainel(x) {
  const l = [];
  if (x.topOfertas && x.topOfertas.length) {
    l.push('', '\u{1F525} *Mais clicadas hoje*');
    for (const o of x.topOfertas) l.push(`\u2022 ${o.titulo.slice(0, 50)}: ${o.cliques}`);
  }
  if (x.shopee && x.shopee.periodos) {
    const s = x.shopee;
    const linha = (rot, v) => `\u2022 ${rot}: ${v.pedidos ? `${v.pedidos} ${v.pedidos === 1 ? 'pedido' : 'pedidos'}, R$ ${reais(v.valor)} em compras, comissão R$ ${reais(v.comissao)}` : 'nenhuma venda'}`;
    l.push('', '\u{1F6CD}\uFE0F *Vendas na Shopee*', linha('Ontem', s.ontem), linha('Últimos 7 dias', s.semana), linha('No mês', s.mes),
      '(comissão estimada; a Shopee confirma depois da entrega e leva algumas horas para mostrar a venda)');
  } else if (x.shopee) {
    const s = x.shopee;
    l.push('', '\u{1F6CD}\uFE0F *Shopee hoje*', s.pedidos
      ? `\u2022 ${s.pedidos} ${s.pedidos === 1 ? 'pedido' : 'pedidos'}, R$ ${reais(s.valor)} em compras, comissão estimada R$ ${reais(s.comissao)}`
      : '\u2022 Nenhuma venda registrada ainda (a Shopee pode levar algumas horas para mostrar)');
  }
  return l;
}

/** As vendas da Shopee separadas em ontem, últimos 7 dias e mês (pela hora da compra, horário de SP). */
export function vendasPorPeriodo(nodes, agora) {
  const hoje = diaSP(agora), ontem = menosDias(hoje, 1), semana = menosDias(hoje, 6), mes = hoje.slice(0, 8) + '01';
  const dia = (n) => diaSP(new Date(Number(n.purchaseTime) * 1000));
  const de = (f) => somarVendasShopee((nodes || []).filter(n => n && n.purchaseTime && f(dia(n))));
  return { periodos: true, ontem: de(d => d === ontem), semana: de(d => d >= semana && d <= hoje), mes: de(d => d >= mes && d <= hoje) };
}

/** Vendas da Shopee no período (conversionReport): pedidos, valor das compras e comissão estimada. */
export function somarVendasShopee(nodes) {
  let pedidos = 0, valor = 0, comissao = 0;
  for (const n of nodes || []) {
    pedidos += (n.orders || []).length || 1;
    comissao += Number(n.estimatedTotalCommission || n.totalCommission) || 0;
    for (const o of n.orders || []) for (const i of o.items || []) valor += Number(i.actualAmount) || 0;
  }
  return { pedidos, valor: Math.round(valor * 100) / 100, comissao: Math.round(comissao * 100) / 100 };
}

export function textoResumo(mem, agora, painel = null) {
  const r = mem.resumo || { lojas: {}, descartes: {} };
  const dia = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' }).format(agora);
  const lojas = Object.entries(r.lojas).sort((a, b) => b[1] - a[1]);
  const desc = Object.entries(r.descartes).sort((a, b) => b[1] - a[1]);
  const total = (l) => l.reduce((n, [, v]) => n + v, 0);
  const linhas = [`\u{1F4CA} *Resumo do robô (${dia})*`, '', `\u2705 Postados: ${total(lojas)}`];
  for (const [k, v] of lojas) linhas.push(`\u2022 ${LOJA_RESUMO[k] || 'Outras'}: ${v}`);
  // Quanto saiu com cupom (27/10: meta perto dos 70% dos concorrentes).
  if (total(lojas)) linhas.push(`\u{1F3F7}\uFE0F Com cupom: ${r.comCupom || 0} de ${total(lojas)} (${Math.round(100 * (r.comCupom || 0) / total(lojas))}%)`);
  linhas.push('', `\u{1F6AB} Descartados: ${total(desc)}`);
  for (const [k, v] of desc.slice(0, 8)) linhas.push(`\u2022 ${MOTIVO_RESUMO[k] || k}: ${v}`);
  if (painel) linhas.push(...linhasPainel(painel));
  return linhas.join('\n');
}
// Resumo na hora do fim da janela. Janela até a meia-noite (GARIMPO_FIM=24, 14/11): sai às 23h50,
// ainda no mesmo dia (depois da meia-noite a memória do dia já zerou).
export const horaDoResumo = (mem, agora, cfg) => horaSP(agora) * 60 + minutoSP(agora) >= Math.min(cfg.fim * 60, 23 * 60 + 50) && mem.resumoDia !== diaSP(agora);

/** Dentro da janela do dia, a partir da hora h (0 desliga) e ainda não feito hoje (campo `${qual}Dia`). */
const naHora = (mem, agora, cfg, h, qual) => h > 0 && horaSP(agora) >= h && horaSP(agora) < cfg.fim && mem[`${qual}Dia`] !== diaSP(agora);

/**
 * Convite diário (17/10): uma vez por dia, a partir de cfg.conviteHora (19h), o grupo recebe o
 * pedido para compartilhar, com o link de entrada que conta a origem no encurtador (?de=indicacao).
 */
export const horaDoConvite = (mem, agora, cfg) => naHora(mem, agora, cfg, cfg.conviteHora, 'convite');
export function textoConvite(link) {
  return ['\u{1F4F2} *Gostou das ofertas?*', '', 'Manda o grupo para quem também ama promoção. É grátis e dá para sair quando quiser:',
    `\u{1F449} ${link}?de=indicacao`].join('\n');
}

/**
 * Sugestão de status (17/10): a Z-API só tem o número do robô, e o status dele quase ninguém vê
 * (só quem tem o número salvo). Então, a partir de cfg.statusHora (12h), a oferta de maior desconto
 * do dia até ali (mem.melhorDoDia, guardada no nó Anota) vai para o rascunho com o link do grupo no
 * fim, pronta para o Wellington encaminhar para "Meu status".
 */
export const horaDoStatus = (mem, agora, cfg) => naHora(mem, agora, cfg, cfg.statusHora, 'status')
  && !!(mem.melhorDoDia && mem.melhorDoDia.dia === diaSP(agora) && mem.melhorDoDia.imagem);
export function textoStatus(oferta, link) {
  return `${String(oferta.texto || '').trim()}\n\n\u{1F4F2} Mais ofertas assim, todo dia, no grupo grátis:\n\u{1F449} ${link}?de=status`;
}

/**
 * Card do status (27/10): a melhor oferta do dia que não é da Amazon (a regra dela não deixa mexer
 * na foto) vira o card aprovado no S25 (de, por e % OFF), feito no /card do encurtador.
 * Lê da legenda do post: nome (3ª linha), "De R$X por R$Y" e, com cupom do banco, o "pague R$Z".
 * Preço "a partir de" ou sem o "De" não vira card: o status sai como antes.
 */
export function dadosDoStatus(oferta) {
  if (!oferta || !oferta.texto || /^amazon:/.test(oferta.chave || '')) return null;
  const t = String(oferta.texto);
  if (/a partir de/i.test(t)) return null;
  const P = 'R\\$\\s?([\\d.]+(?:,\\d{1,2})?)';
  const m = t.match(new RegExp(`De ${P} por ${P}`));
  if (!m) return null;
  const de = numero(m[1]);
  let por = numero(m[2]);
  const pague = numero((t.match(new RegExp(`e pague ${P}`)) || [])[1]);
  if (pague && por && pague < por) por = pague;
  const nome = (t.split('\n')[2] || '').trim();
  if (!nome || !(de > por && por > 0)) return null;
  let foto = String(oferta.imagem || '');
  const orig = foto.match(/\/foto\?u=([^&]+)/);
  if (orig) foto = decodeURIComponent(orig[1]);
  const quando = oferta.quando ? new Date(oferta.quando) : null;
  const v = quando ? `${new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' }).format(quando)} às ${String(horaSP(quando)).padStart(2, '0')}h${String(minutoSP(quando)).padStart(2, '0')}` : '';
  const l = LOJA_RESUMO[lojaDaChave(oferta.chave)] || '';
  const f = /^https:\/\//.test(foto) ? foto : '';
  // Foto em cena (15/11): o card do feed põe a foto inteira no topo.
  return { n: nome.slice(0, 80), de, por, f, l: l === 'Cupons' ? '' : l, v, ...(oferta.cena && f ? { c: 1 } : {}) };
}

// Sem Buffer (o nó Code do n8n pode não ter): UTF-8 e base64url na mão.
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function base64url(texto) {
  const b = unescape(encodeURIComponent(String(texto)));
  let s = '';
  for (let i = 0; i < b.length; i += 3) {
    const n = (b.charCodeAt(i) << 16) | ((b.charCodeAt(i + 1) || 0) << 8) | (b.charCodeAt(i + 2) || 0);
    s += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < b.length ? B64[(n >> 6) & 63] : '') + (i + 2 < b.length ? B64[n & 63] : '');
  }
  return s;
}

/** O endereço do card no encurtador, assinado (HMAC com ENCURTADOR_SEGREDO, igual o /card confere). */
export function linkDoCard(base, segredo, dados) {
  if (!base || !segredo || !dados || !crypto) return null;
  const d = base64url(JSON.stringify(dados));
  const a = crypto.createHmac('sha256', String(segredo)).update('card:' + d).digest('hex').slice(0, 24);
  return `${String(base).replace(/\/+$/, '')}/card?d=${d}&a=${a}`;
}

/** A legenda do card: curta, a frase que o Wellington aprovou e o link do grupo. */
export function textoStatusCard(link) {
  return `Esse grupo de ofertas tá valendo a pena \u{1F440}\n\u{1F449} ${link}?de=status`;
}

/**
 * Encurtador próprio (temdescontos.com.br/a7k2p), 16/10: só os links do
 * Mercado Livre, que são os enormes. Amazon fica direto (a regra dela pede
 * que fique claro que o link vai para a Amazon) e a Shopee já vem curta.
 * Se o encurtador falhar, o link original fica: post nunca sai com link curto que não abre.
 */
export const ehLinkML = (u) => /^https:\/\/(?:www\.|produto\.)?mercadolivre\.com\.br\//i.test(String(u || ''));
export async function encurtarLinks(msg, encurtar) {
  const urls = [...new Set([...extrairLinks(msg.message), ...(msg.link ? [msg.link] : [])].filter(ehLinkML))];
  const mapa = {};
  for (const u of urls) {
    try { const c = await encurtar(u); if (/^https:\/\/\S+$/.test(String(c || ''))) mapa[u] = c; } catch (e) { /* fica o original */ }
  }
  return { ...msg, message: trocarLinks(msg.message, mapa), link: msg.link ? (mapa[msg.link] || msg.link) : msg.link, encurtados: Object.keys(mapa).length };
}

/** Mensagem de cupom: começa com CUPOM (com ou sem negrito ou emoji na frente). */
export function eCupom(texto) {
  return /^[\s*_~\p{Extended_Pictographic}\uFE0F]*cupo(m|ns)\b/iu.test(String(texto || ''));
}

/** Endereço que já é da loja (não precisa abrir). meli.la não conta: abrir mostra a etiqueta. */
export function lojaFinal(url) {
  let h;
  try { h = novaURL(url).hostname.toLowerCase(); } catch { return false; }
  return /(^|\.)amazon\.com\.br$|^(www\.)?shopee\.com\.br$|(^|\.)mercadolivre\.com\.br$|(^|\.)magazinevoce\.com\.br$|(^|\.)magazineluiza\.com\.br$/.test(h);
}

/**
 * Segue o redirecionamento de qualquer link curto (amzn.to, link.amazon,
 * meli.la, pechin.co, cupom.cc, divulgador.magalu.com...) até chegar na loja.
 * No máximo 6 saltos; não abre a página da loja em si.
 */
/**
 * Página de oferta da Pechinchou (pechin.co/N abre pechinchou.com.br/oferta/N, não a loja; 27/10: 22% dos
 * posts dos canais caíam em "Loja que não converto"). O link da oferta principal está nos dados da página:
 * o "offers.url" do schema.org, senão o "long_url". A página também lista outras ofertas: não usar aquelas.
 */
export function linkDaPechinchou(html) {
  const b = String(html || '');
  const m = b.match(/"offers":\{"@type":"Offer","url":"(https?:[^"]+)"/) || b.match(/"long_url":"(https?:[^"]+)"/);
  if (!m) return null;
  const u = m[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/').replace(/&amp;/g, '&');
  return /pechinchou\.com\.br|pechin\.co/i.test(u) ? null : u;
}

export async function abrirLink(url, pedir) {
  let atual = url;
  for (let i = 0; i < 6 && !lojaFinal(atual); i++) {
    const r = await pedir(atual);
    const h = (r && r.headers) || {};
    let destino = h.location || h.Location;
    if (!destino && /(^|\.)pechinchou\.com\.br$/i.test(novaURL(atual).hostname) && /^\/oferta\//.test(novaURL(atual).pathname))
      destino = linkDaPechinchou(r && r.body);
    if (!destino) break;
    atual = novaURL(destino, atual).toString();
  }
  if (!lojaFinal(atual)) throw new Error('link curto não abriu');
  return atual;
}

/** A chave do produto, para não repetir: amazon:ASIN, magalu:ID, shopee:ID, ou o endereço. */
export function chaveProduto(url) {
  let u; try { u = novaURL(url); } catch { return String(url); }
  const h = u.hostname.toLowerCase(), p = u.pathname;
  let m;
  if (/amazon\.com\.br$/.test(h) && (m = p.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})/i))) return `amazon:${m[1].toUpperCase()}`;
  if (/magazine(voce|luiza)\.com\.br$/.test(h) && (m = p.match(/\/p\/([a-z0-9]+)\//i))) return `magalu:${m[1].toLowerCase()}`;
  if (/shopee\.com\.br$/.test(h) && (m = p.match(/i\.(\d+)\.(\d+)/) || p.match(/product\/(\d+)\/(\d+)/) || p.match(/\/(\d{5,})\/(\d{5,})(?:\/|$)/))) return `shopee:${m[1]}.${m[2]}`;
  if (/mercadolivre\.com\.br$/.test(h) && (m = p.match(/MLBU?-?(\d{6,})/i))) return `ml:${m[1]}`;
  return `${h}${p}`;
}

/**
 * ML de canal de outra pessoa: o link cai no perfil social dela. Abre a
 * página, acha o produto pelo nome do post e monta o SEU link.
 */
async function mlDeTerceiro(url, cfg, rede, nome) {
  if (!cfg.mlEtiqueta || !cfg.mlTool || !nome || !rede.pagina) return { ok: false, motivo: 'ml_terceiro' };
  let destino = url;
  if (!lojaFinal(url)) {
    try { destino = await rede.abrir(url); } catch (e) { return { ok: false, motivo: 'nao_abriu' }; }
  }
  const direto = mlAfiliado(destino, cfg);
  if (direto) return { ok: true, loja: 'mercadolivre', url: direto, chave: chaveProduto(destino) };
  let html = '';
  try { html = await rede.pagina(destino); } catch (e) { html = ''; }
  const v = lerVitrineML(html);
  if (v && mesmoProduto(nome, v.nome) && quantidade(v.nome) === quantidade(nome))
    return { ok: true, loja: 'mercadolivre', url: mlAfiliado(v.url, cfg), chave: chaveProduto(v.url), vitrine: v };
  const produto = escolherProdutoML(html, nome);
  if (!produto) return { ok: false, motivo: 'ml_terceiro' };
  return { ok: true, loja: 'mercadolivre', url: mlAfiliado(produto, cfg), chave: chaveProduto(produto) };
}

/** Amazon de outra pessoa: link curto e limpo, só com a sua tag. */
export function amazonCanonico(url, tag) {
  const k = chaveProduto(url);
  if (k.startsWith('amazon:')) return `https://www.amazon.com.br/dp/${k.slice(7)}?tag=${encodeURIComponent(tag)}`;
  return amazonComTag(url, tag);
}

/**
 * Converte UM link. `terceiro` = veio de canal de outra pessoa (garimpo):
 * aí Mercado Livre nunca passa (o link do ML só sai do seu painel) e o link
 * da Amazon sai no formato curto. Volta { ok, url, chave } ou { ok:false, motivo }.
 */
export async function converterLink(de, cfg, rede, terceiro, nome) {
  let url = de;
  // Mercado Livre: o meli.la abre com matt_word=ETIQUETA de quem gerou.
  if (plataformaDe(url) === 'mercadolivre' && eEncurtado(url)) {
    if (terceiro) return mlDeTerceiro(de, cfg, rede, nome);
    if (!cfg.mlEtiqueta) return { ok: true, url: de, chave: de };
    let destino;
    try { destino = await rede.abrir(url); } catch (e) { return { ok: false, motivo: 'nao_abriu' }; }
    const dono = novaURL(destino).searchParams.get('matt_word') || '';
    if (dono.toLowerCase() !== String(cfg.mlEtiqueta).trim().toLowerCase()) {
      // meli.la de outro afiliado (encaminhado de outro grupo): acha o produto
      // pelo nome, igual ao garimpo, e monta o link com a sua etiqueta.
      if (nome && cfg.mlTool) { const c = await mlDeTerceiro(destino, cfg, rede, nome); if (c.ok) return c; }
      return { ok: false, motivo: 'ml_de_outra_pessoa' };
    }
    return { ok: true, url: de, chave: de };
  }
  if (!lojaFinal(url)) {
    try { url = await rede.abrir(url); }
    catch (e) { return { ok: false, motivo: plataformaDe(de) === 'outra' ? 'loja_desconhecida' : 'nao_abriu' }; }
  }
  if (terceiro && plataformaDe(url) === 'mercadolivre' && !mlAfiliado(url, cfg)) return mlDeTerceiro(url, cfg, rede, nome);
  // Rascunho (18/10): link escondido (cutt.ly, bit.ly) que cai na vitrine de outro afiliado: acha o produto pelo nome.
  if (!terceiro && nome && cfg.mlTool && plataformaDe(url) === 'mercadolivre' && !mlAfiliado(url, cfg)) {
    const c = await mlDeTerceiro(url, cfg, rede, nome);
    if (c.ok) return c;
  }
  let c = converterSemRede(url, cfg);
  if (c.rede === 'shopee') {
    if (!cfg.shopee) return { ok: false, motivo: 'falta_shopee' };
    let curto = null;
    try { curto = await rede.shopee(limparShopee(url)); } catch (e) { curto = null; }
    c = curto ? { ok: true, loja: 'shopee', url: curto } : { ok: false, motivo: 'shopee_recusou' };
  }
  if (!c.ok) return c;
  // Amazon sai sempre no formato limpo /dp/ASIN?tag=, sem o rastreio de quem postou antes.
  if (c.loja === 'amazon') c.url = amazonCanonico(url, cfg.amazonTag);
  return { ...c, chave: chaveProduto(url) };
}

// ------------------------------------------------------------ a saída (Z-API)

/**
 * Foto no formato da prévia grande do WhatsApp (1200x630, deitada) com borda branca:
 * sem isso a foto quadrada do produto sai cortada (teste no grupo, 14/10).
 * Se o serviço de imagem cair, o send-link falha e o gateway manda a foto original (plano B).
 */
export function enquadrar(foto, marca) {
  if (!foto || /images\.weserv\.nl|\/foto\?u=/.test(foto)) return foto;
  // Logo TD no canto (18/10, tamanho médio): o /foto do encurtador enquadra e põe o logo. Amazon fica
  // sem logo (a regra da Amazon não deixa alterar a foto do produto); o /foto só aceita https.
  if (marca && marca.base && marca.segredo && crypto && /^https:\/\//.test(foto) && !/(^|\.)(media-amazon|ssl-images-amazon|images-amazon)\.com\//i.test(foto.replace(/^https:\/\//, '').split('/')[0] + '/')) {
    const a = crypto.createHmac('sha256', String(marca.segredo)).update('foto:' + foto).digest('hex').slice(0, 24);
    return `${String(marca.base).replace(/\/+$/, '')}/foto?u=${encodeURIComponent(foto)}&a=${a}&t=${marca.tamanho || 130}`;
  }
  return `https://images.weserv.nl/?url=${encodeURIComponent(foto)}&w=1200&h=630&fit=contain&cbg=white&output=jpg`;
}

/**
 * O pedido de envio. Com link e foto: send-link (a prévia grande do link com a
 * foto, como nos grupos de oferta). Só foto: send-image com legenda. Senão,
 * send-text. `forma: 'imagem'` força o send-image (plano B do gateway).
 */
export function pedidoZapi({ phone, message, image, link, titulo, forma }, cfg) {
  if (!cfg.base || !cfg.instancia || !cfg.token) throw new Error('falta ZAPI_BASE_URL, ZAPI_INSTANCE_ID ou ZAPI_INSTANCE_TOKEN');
  const raiz = `${String(cfg.base).replace(/\/+$/, '')}/instances/${cfg.instancia}/token/${cfg.token}`;
  if (image && link && forma !== 'imagem')
    return { url: `${raiz}/send-link`, body: { phone, message: message || '', image: enquadrar(image, cfg.marca), linkUrl: link,
      title: String(titulo || '').slice(0, 100), linkDescription: '', linkType: 'LARGE' } };
  return image
    ? { url: `${raiz}/send-image`, body: { phone, image, caption: message || '' } }
    : { url: `${raiz}/send-text`, body: { phone, message } };
}

/**
 * Vários grupos de ofertas (17/10): GRUPO_OFERTAS aceita mais de um id,
 * separados por vírgula, ponto e vírgula ou quebra de linha. Um grupo só
 * continua funcionando igual.
 */
export function listaDeGrupos(texto) {
  return [...new Set(String(texto || '').split(/[\s,;]+/).map(g => g.trim()).filter(Boolean))];
}

/**
 * Espera entre um grupo e o próximo, em ms: o intervalo pedido com variação de
 * 30% para cima ou para baixo (mandar tudo no mesmo segundo, sempre no mesmo
 * ritmo, tem cara de disparo). O total fica abaixo de 200 s para o nó do n8n
 * não estourar o tempo, mesmo com muitos grupos.
 */
export function pausaEntreGrupos(qtd, segundos = 15, sorteio = Math.random) {
  if (qtd < 2 || !(segundos > 0)) return 0;
  const teto = 200000 / (qtd - 1);
  return Math.floor(Math.min(segundos * 1000 * (0.7 + 0.6 * sorteio()), teto));
}

/** Saiu de verdade só se a Z-API devolveu o id. 200 com erro no corpo não conta. */
export function idDoEnvio(r) {
  return (r && (r.zaapId || r.messageId || r.id)) ? String(r.zaapId || r.messageId || r.id) : null;
}

// ------------------------------------------------------------ o garimpo (fluxo 03)

const desfazHtml = (h) => String(h || '')
  .replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')
  .replace(/&#036;/g, '$').replace(/&#33;/g, '!').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));

/**
 * Os posts da página pública de um canal (t.me/s/CANAL), do mais velho para o
 * mais novo: { id, quando, foto, texto, links }.
 */
export function lerCanalTelegram(html) {
  return String(html || '').split('tgme_widget_message_wrap').slice(1).map(x => {
    const id = (x.match(/data-post="([^"]+)"/) || [])[1] || null;
    const quando = (x.match(/<time datetime="([^"]+)"/) || [])[1] || null;
    // Só foto de verdade (cdn*.telesco.pe/file/...): post sem foto traz um emoji no lugar.
    const foto = (x.match(/tgme_widget_message_photo_wrap[^>]*background-image:url\('(https:\/\/cdn\d*\.telesco\.pe\/file\/[^']+)'\)/) || [])[1] || null;
    const th = (x.match(/<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/) || [])[1] || '';
    const texto = desfazHtml(th).trim();
    const hrefs = [...th.matchAll(/href="(https?:[^"]+)"/g), ...x.matchAll(/tgme_widget_message_inline_button[^>]*href="(https?:[^"]+)"/g)]
      .map(m => m[1].replace(/&amp;/g, '&'));
    const links = [...new Set([...hrefs, ...extrairLinks(texto)])].filter(l => !/^https?:\/\/(t\.me|telegram\.me)\//i.test(l));
    return { id, quando, foto, texto, links };
  }).filter(p => p.id);
}

// postDoCanalOficial (canal oficial de loja no WhatsApp, 20/11) mora em lib/aviso-entrada.mjs: o nó do fluxo 01
// que guarda o post é pequeno e não precisa desta biblioteca inteira.

const PRECO_RE = /R\$\s*([\d.]+(?:,\d{1,2})?)/;
const numero = (t) => { const n = Number(String(t).replace(/\./g, '').replace(',', '.')); return isFinite(n) && n > 0 ? n : null; };

/**
 * A linha de preço: "De R$456 por R$266 pix" -> { precoAntes: 456, preco: 266,
 * pagamento: 'no Pix' }. Só "Por: R$ 458 no Pix" -> { preco: 458 }.
 */
export function lerPreco(linha) {
  const l = String(linha || '');
  const de = l.match(/\bde\s*R\$\s*([\d.]+(?:,\d{1,2})?).*?\bpor\b.*?R\$\s*([\d.]+(?:,\d{1,2})?)/i);
  const m = l.match(PRECO_RE);
  const preco = de ? numero(de[2]) : (m ? numero(m[1]) : null);
  const precoAntes = de ? numero(de[1]) : null;
  const resto = l.slice(l.lastIndexOf('R$'));
  let pagamento = null;
  if (/pix/i.test(resto)) pagamento = 'no Pix';
  else if (/[àa] vista/i.test(resto)) pagamento = 'à vista';
  else if (/(at[ée]\s*)?(\d{1,2})x\s*sem juros/i.test(resto)) pagamento = `em até ${resto.match(/(\d{1,2})x\s*sem juros/i)[1]}x sem juros`;
  else if (/parcelad/i.test(resto)) pagamento = 'parcelado';
  // "Ou 12x de R$ 333,32 no cartão" (19/10): o número de parcelas vem antes do R$.
  const px = l.match(/(\d{1,2})\s*x\s*(?:de\s*)?R\$/i);
  const parcelas = !de && px ? Number(px[1]) : null;
  if (parcelas && !pagamento && /cart[aã]o/i.test(resto)) pagamento = 'no cartão';
  return { preco, precoAntes: precoAntes && preco && precoAntes > preco ? precoAntes : null, pagamento, aPartir: /a partir de/i.test(l), parcelas };
}

/**
 * O que importa num post de canal: tipo (produto ou cupom), nome, preço,
 * cupons e as linhas dos cupons. Nome: a linha com "-" ou "•" na frente, ou a
 * primeira linha que não é chamada ("PRECINHO", "BAIXOU"...).
 */
// Palavra em maiúscula depois de "CUPOM" que não é código (27/10: "Ative o CUPOM ABAIXO do produto" saiu
// no grupo como "Use o cupom `ABAIXO`").
const NAO_E_CODIGO = /^(OFF|PIX|FULL|APP|ABAIXO|ACIMA|AQUI|ATIVO|ATIVE|APLICADO|AUTOMATICO|AUTOMÁTICO|DESCONTO|EXCLUSIVO|VALIDO|VÁLIDO|SHOPEE|AMAZON|MERCADO|MAGALU|LOJA|PRODUTO|PAGINA|PÁGINA|NOVO|NOVOS|HOJE|GERAL|DISPONIVEL|DISPONÍVEL|RELAMPAGO|RELÂMPAGO|PRIME|FRETE|GRATIS|GRÁTIS)$/;

// Preço por unidade numa linha de preço: "o rolo tá saindo por R$ 1,13", "R$ 0,89 cada", "R$ 2,50/un", "R$ 30 o kg".
const UNITARIO = /\b(?:o|a|cada|por)\s+(?:rolo|unidade|und|un|lata|garrafa|fralda|c[aá]psula|sach[eê]|barra|kg|quilo|litro|metro|dose|pe[cç]a|par)(?![\p{L}\d])|\bcada\b|\/\s*(?:un|und|unid|unidade|kg|rolo|litro)(?![\p{L}\d])/iu;
// Chamada em maiúscula com preço: pelo menos 3 palavras que não são do próprio preço ("SÓ R$ 27 NO PIX" não é chamada).
const PALAVRA_DO_PRECO = /^(de|por|pix|no|na|s[oó]|apenas|vista|em|at[eé]|sem|juros|cart[aã]o|parcelado|reais|off)$/i;
function chamadaComPreco(t) {
  if (!/\p{Lu}/u.test(t) || t !== t.toUpperCase()) return false;
  return (t.match(/\p{L}{2,}/gu) || []).filter(w => !PALAVRA_DO_PRECO.test(w)).length >= 3;
}

export function lerPost(texto) {
  // *negrito*, ~riscado~ e _itálico_ do WhatsApp (18/10: "De ~R$4.899~ Por *R$ 3.899*" lia 4.899 como preço).
  // `crase` (fonte de código) também (26/10: "Use o cupom `MODA2510`" perdia o cupom).
  const semMarcas = (l) => l.replace(/(^|[\s(|:])[*~_`]+/g, '$1').replace(/[*~_`]+(?=[\s)|:.,!]|$)/g, '');
  const linhas = String(texto || '').split('\n').map(l => semMarcas(l.replace(/[\u2060\u200D]/g, '')).trim()).filter(Boolean);
  const semEmoji = (l) => l.replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F]/gu, '').trim();
  // Linha de preço: não confundir com condição de cupom ("acima de R$89", "limite R$30", "R$30 OFF").
  const eLinhaPreco = (l) => PRECO_RE.test(l) && !/OFF|acima|limite|cupo|frete/i.test(l);
  const linhaDe = linhas.find(l => /^[^\p{L}\d]*de\s*:?\s*R\$/iu.test(l) && !/\bpor\b/i.test(l));
  // 15/11: "CORRE PQ O ROLO TÁ SAINDO POR R$ 1,13" (chamada com o preço do rolo) virou "Por R$1,13 ou R$27"
  // e o "De R$46 por R$27" sumiu. Preço por unidade e chamada em maiúscula só valem se não houver outra linha de preço.
  const candidatas = linhas.filter(l => l !== linhaDe && eLinhaPreco(l));
  const boa = (l) => !UNITARIO.test(l) && !chamadaComPreco(semEmoji(l));
  const marcada = (l) => /\bpor\b|🔥|✅|💵|💰|💸/iu.test(l);
  const precoLinha = candidatas.find(l => boa(l) && marcada(l)) || candidatas.find(boa) || candidatas.find(marcada) || candidatas[0];
  const lido = lerPreco(precoLinha);
  const { preco, pagamento, aPartir } = lido;
  let precoAntes = lido.precoAntes;
  if (!precoAntes && linhaDe) { const a = numero((linhaDe.match(PRECO_RE) || [])[1]); if (a && preco && a > preco) precoAntes = a; }
  // Segundo preço (pix e parcelado): "R$ 395,91 em até 7x sem juros".
  const outra = candidatas.find(l => l !== precoLinha && boa(l));
  const o = outra ? lerPreco(outra) : null;
  // O segundo preço é o mesmo produto em outra forma de pagar: longe demais do primeiro (menos da metade, mais do dobro), não é.
  const total = o && o.preco ? o.preco * (o.parcelas || 1) : 0;
  const perto = !preco || (total >= preco * 0.5 && total <= preco * 2);
  const outroPreco = o && o.preco && o.preco !== preco && perto ? { preco: o.preco, pagamento: o.pagamento, parcelas: o.parcelas } : null;
  const linhaFrete = linhas.find(l => /(frete|entrega) gr[aá]tis/i.test(l));
  const frete = linhaFrete ? `Frete grátis${/prime/i.test(linhaFrete) ? ' para assinantes Prime' : /meli\s*\+/i.test(linhaFrete) ? ' para assinantes Meli+' : ''}` : null;
  // Código de cupom: SÓ MAIÚSCULAS e números, depois de "cupom:", de ":" ou de " - " no fim da linha.
  const cupons = [...linhas.join('\n').matchAll(/(?:[Cc][Uu][Pp][Oo][Mm]|[Cc][OoÓó][Dd][Ii][Gg][Oo])\s*:?\s*([A-Z0-9]{4,24})\b|(?::|\s-)\s*([A-Z][A-Z0-9]{3,23})\s*$/gm)]
    .map(m => m[1] || m[2]).filter(c => c && /[A-Z]/.test(c) && !NAO_E_CODIGO.test(c));
  // "Use o cupom MELIX + OUTRO": o segundo código vem depois do "+".
  // "Use o cupom MELHORDOML ou ESPORTE0911" (09/11): um OU outro; saía "`TECH0911` + ou PRESENTE".
  let cuponsOu = false;
  linhas.forEach((l, k) => {
    if (!/cupo/i.test(l) && !(/^\+/.test(l) && /cupo/i.test(linhas[k - 1] || ''))) return;
    for (const m of l.matchAll(/\+\s*([A-Z][A-Z0-9]{3,23})\b/g)) if (!NAO_E_CODIGO.test(m[1])) cupons.push(m[1]);
    for (const m of l.matchAll(/\b[A-Z0-9]{4,24}\s+ou\s+([A-Z][A-Z0-9]{3,23})\b/g)) if (!NAO_E_CODIGO.test(m[1])) { cupons.push(m[1]); cuponsOu = true; }
  });
  const bullet = linhas.find(l => /^[-•▪\uFE0E·]\s*\S/.test(l) && !/OFF|R\$/i.test(l));
  const chamada = (l) => { const t = semEmoji(l); return !t || /^(no precinho|precinho|baixou+|preç[aã]o|muito barat|corre|urgente|novo cupom|cupo(m|ns))/i.test(t) || t === t.toUpperCase(); };
  let nome = bullet ? bullet.replace(/^[-•▪\uFE0E·]\s*/, '') : (linhas.find(l => !chamada(l) && !PRECO_RE.test(l) && !/https?:/i.test(l) && !/link|loja:|frete|entrega/i.test(l) && !nomeFraco(semEmoji(l))) || '');
  // Formato "CHAMADA / frase de efeito / Nome / preço" (13/10): o nome é a linha logo antes do preço.
  const antes = linhas[linhas.indexOf(linhaDe || precoLinha) - 1];
  let usouAntes = false;
  // "Compatível com...", "Ideal para...": descrição do produto, não o nome.
  const descricao = (l) => /^(compat[ií]vel|ideal|perfeit[oa]|indicad[oa]|feit[oa] para|[oó]tim[oa]|excelente|para |pra |com )/i.test(semEmoji(l));
  if (!bullet && antes && !descricao(antes) && !chamada(antes) && !PRECO_RE.test(antes) && !/^https?:|link|loja:|frete/i.test(antes) && !nomeFraco(semEmoji(antes))
    && !/^\(.*\)$/.test(antes.trim())) { nome = antes; usouAntes = true; }
  // "*NINTENDO SWITCH 2* / 256GB - 12 Meses Garantia / ~De~ ..." (22/10): a linha antes do preço é a versão,
  // o nome é a linha em maiúscula logo acima (a primeira linha do post é a chamada).
  if (usouAntes && /^\d+\s*(gb|tb|ml|l|kg|w)\b|garantia|\bmeses\b/i.test(semEmoji(antes))) {
    const k = linhas.indexOf(antes) - 1;
    const acima = k > 0 ? semEmoji(linhas[k]) : '';
    if (/\p{L}/u.test(acima) && acima === acima.toUpperCase() && !PRECO_RE.test(acima) && !/https?:|link|frete|cupo/i.test(acima) && !nomeFraco(acima)) {
      const cap = acima.toLowerCase().split(/\s+/).map(w => /\d/.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      const capacidade = (semEmoji(antes).match(/^\d+\s*(gb|tb)\b/i) || [''])[0].toUpperCase().replace(/\s+/g, '');
      nome = capacidade ? `${cap} ${capacidade}` : cap;
    }
  }
  // Nome e preço na mesma linha ("TV 65 Samsung | De R$4.899 Por R$3.899", 18/10): o nome é o que vem antes.
  const antesDoPreco = precoLinha ? semEmoji(precoLinha.split(/\s*[|:]?\s*\b(?:de|por)\s*:?\s*R\$/i)[0]).replace(/[\s|:]+$/, '').replace(/^\([^)]*\)\s*/, '') : '';
  // Sem linha de nome antes do preço, o nome na própria linha do preço ganha da primeira linha
  // solta (19/10: "Soundbar JBL ... | De R$6.799 Por R$3.799" saiu como "Entrega Grátis (para Prime)").
  if ((!nome || /https?:/i.test(nome) || (!bullet && !usouAntes)) && antesDoPreco && !PRECO_RE.test(antesDoPreco) && !chamada(antesDoPreco) && !nomeFraco(antesDoPreco)) nome = antesDoPreco;
  // "*Produto:* Nome" (canal oficial da Magalu, 20/11): o rótulo não faz parte do nome.
  nome = semEmoji(nome).replace(/\s+/g, ' ').trim().replace(/^(produto|item)\s*:\s*/i, '');
  const eCupomPost = !preco && (eCupom(semEmoji(linhas[0] || '')) || /novos? cupo|cupons? /i.test(linhas[0] || '') || linhas.some(l => /🎟/.test(l)));
  const linhasCupom = linhas.filter(l => /OFF|🎟|▪\uFE0F/i.test(l) && !/^https?:/i.test(l)).map(l => semEmoji(l).replace(/^[▪\uFE0E•-]\s*/, ''));
  // O link da oferta: o da linha "Link:"/"🛒"/"PEGAR OFERTA" (ou a de baixo); senão o último.
  let link = null;
  for (let k = 0; k < linhas.length && !link; k++) {
    const u = extrairLinks(linhas[k]).find(x => !/t\.me\//i.test(x));
    if (u && (/link|🛒|oferta|compr/i.test(linhas[k]) || /link|🛒|oferta|compr/i.test(linhas[k - 1] || ''))) link = u;
  }
  if (!link) link = extrairLinks(texto).filter(x => !/t\.me\//i.test(x)).pop() || null;
  // Dica do cupom: o que vem junto do código ("+ Selecione PIX", "+ Aplicar cupom de 10% abaixo do valor").
  const codigos = [...new Set(cupons)];
  let dicaCupom = null;
  const linhaCupom = linhas.findIndex(l => codigos.some(c => l.includes(c)));
  if (linhaCupom >= 0) {
    let resto = linhas[linhaCupom] + (/^\+/.test(linhas[linhaCupom + 1] || '') ? ' ' + linhas[linhaCupom + 1] : '');
    resto = semEmoji(resto).replace(/^[^\p{L}]*/u, '').replace(/^(usem?|use|utilize)?\s*(o\s*)?(cupom|c[oó]digo)\s*:?\s*/i, '');
    for (const c of codigos) resto = resto.split(c).join('');
    if (cuponsOu) resto = resto.replace(/^\s*ou\b/i, '');
    resto = resto.replace(/(^|\s)\+(\s*\+)*/g, ' + ').replace(/^[\s+]+|[\s+]+$/g, '').replace(/\s+/g, ' ').trim();
    if (resto.length >= 4 && !PRECO_RE.test(resto)) dicaCupom = resto;
  }
  let linhaInstrucao = null;
  if (!codigos.length) {
    linhaInstrucao = linhas.find(l => /cupo/i.test(l) && /aplique|aplicar|ative|ativar|resgate|resgatar|selecione/i.test(l) && !eLinhaPreco(l)) || null;
    if (linhaInstrucao) dicaCupom = semEmoji(linhaInstrucao).replace(/^[^\p{L}\d]+/u, '').replace(/[!.]+$/, '').trim();
  }
  // "Resgate todos os cupons aqui:" apontava para um link do canal, que não vai junto (14/10).
  if (dicaCupom && /(aqui|abaixo|link)\s*:?\s*$|:\s*$/i.test(dicaCupom)) dicaCupom = null;
  // Avisos que mudam o preço: Prime, Meli+, desconto só no pix, cupom que não aparece pra todos.
  const LIXO = /#publi|caf[eé]|tempo limitado|visto em|grupo|canal|t\.me|siga|whats|https?:/i;
  const avisos = [...new Set(linhas
    .filter(l => l !== linhaFrete && l !== linhaInstrucao && !codigos.some(c => l.includes(c)) && !eLinhaPreco(l) && l !== linhaDe && !LIXO.test(l))
    .filter(l => /exclusiv|assinantes|tela de pagamento|alterar para (o )?pix|n[aã]o aparecer|resgat\w* (o |os )?cupo|aplic\w* (o )?cupo|ative o cupo|selecione/i.test(l))
    .map(l => { const t = semEmoji(l).replace(/^[^\p{L}\d]+/u, '').replace(/[!.]+$/, '').trim(); return t.charAt(0).toUpperCase() + t.slice(1); })
    .filter(t => t.length >= 6))].slice(0, 2);
  return { tipo: eCupomPost ? 'cupom' : (preco && (nome || link) ? 'produto' : 'outro'), nome, preco, precoAntes, pagamento, aPartir, outroPreco, frete,
    cupons: codigos, cuponsOu, dicaCupom, avisos, linhasCupom, link };
}

/** O que não vai para o grupo. Dá para trocar a lista com GARIMPO_PROIBIDO (palavras separadas por vírgula). */
export const PROIBIDO_PADRAO = ['whisky', 'whiskey', 'vodka', 'cerveja', 'vinho', ' gin ', 'licor', 'cachaça', 'tequila', 'espumante',
  'champagne', 'rum ', 'sex shop', 'vibrador', 'erótic', 'erotic', 'aposta', 'cassino', ' bet ', 'vape', 'pod descartável',
  'cigarro eletr', 'narguil', 'arma de fogo', 'munição', 'pistola', 'revólver'];
/**
 * Eletrônico pelo nome (17/10: o Wellington quer mais eletrônico no grupo; de 14 posts do dia, 4 eram).
 * Serve só para dar a vez (cfg.eletronicoACada); errar aqui não barra nenhuma oferta.
 */
const ELETRONICO = /\b(smartphones?|celular|iphone|galaxy|xiaomi|redmi|poco|motorola|smart ?tv|tv|televis|monitor|notebook|laptop|chromebook|tablet|ipad|fones?|headsets?|earbuds?|airpods|airdots|caixa de som|soundbar|jbl|smartwatch|smartband|rel[oó]gio inteligente|apple watch|console|playstation|ps5|xbox|nintendo|ssd|hd externo|pendrive|cart[aã]o de mem[oó]ria|mouse|teclado|carregador|power ?bank|c[aâ]mera|gopro|alexa|echo dot|fire tv|chromecast|roteador|kindle|impressora|placa de v[ií]deo|mem[oó]ria ram|webcam|drone|projetor|bluetooth)(?![a-zà-ú])/i;
export const ehEletronico = (nome) => ELETRONICO.test(String(nome || ''));
/**
 * Produto de valor alto que o grupo quer ver mais (15/11: o Wellington sentiu falta de TV e celular;
 * no canal de referência, eletrônico e eletro grandes são 1 em cada 4 posts). Ganha a frente na fila,
 * depois da vez do eletrônico. Errar aqui só muda a ordem, não barra nada.
 */
const ALTO_VALOR = /\b(smart ?tv|tv \d|televis|smartphones?|celular|iphone|galaxy [asz]|moto g|motorola edge|redmi note|poco [xfm]|notebook|macbook|tablet|ipad|console|playstation|ps5|xbox|nintendo switch|geladeira|refrigerador|lava e seca|lavadora|m[aá]quina de lavar|ar[- ]condicionado|air ?fryer|fritadeira el[eé]trica|cafeteira expresso|rob[oô] aspirador|soundbar)(?![a-zà-ú])/i;
export const ehAltoValor = (nome) => ALTO_VALOR.test(String(nome || ''));

/**
 * Mix de categorias (19/11, pedido do Wellington). Em 16 a 18/11 o canal de referência (Tudo na Promo,
 * 773 ofertas) postou 24% de mercado, limpeza e higiene, 18% de beleza e 16% de moda; nós postamos 41% de
 * eletrônico e 27% de eletro, e 43% acima de R$ 1.000. O dia a dia é o que faz a pessoa abrir o grupo toda
 * semana. Com cfg.mix ligado, a próxima oferta é a da categoria mais abaixo da meta do dia, e item acima
 * de R$ 1.000 sai no máximo cfg.carosPorDia vezes. Errar a categoria só muda a ordem, não barra nada.
 * A ordem importa: a primeira regra que bater define a categoria.
 */
const CATEGORIAS = [
  ['mercado', /\b(creme crocante|pasta de amendoim|ketchup|maionese|mostarda|nescau|ovomaltine|coca-cola|guaran[aá]|chicletes?|trident|mentos|kit ?kat|brigadeiro|listerine|bebidas? l[aá]ctea|pack com|ra[cç][oõ]es|golden|pedigree|whiskas|premier pet|sab[aã]o|detergente|amaciante|desinfetante|alvejante|[aá]gua sanit|limpador|limpeza|multiuso|esponja|papel higi[eê]nico|papel toalha|guardanapo|len[cç]o umedecido|fralda|absorvente|desodorante|creme dental|pasta de dente|escova de dente|fio dental|enxaguante|sabonete|shampoo|xampu|condicionador|barbeador|aparelho de barbear|gillette|l[aâ]mina|caf[eé]|achocolatado|leite|biscoito|bolacha|chocolate|bombom|cereal|granola|azeite|[oó]leo de soja|arroz|feij[aã]o|macarr[aã]o|molho|atum|sardinha|refrigerante|suco|[aá]gua mineral|energ[eé]tico|cerveja zero|salgadinho|pringles|doritos|ra[cç][aã]o|areia sanit|saco de lixo|filtro de caf[eé]|omo|ype|yp[eê]|colgate|oral-b|dove|rexona|harpic|veja|lysoform|pinho sol|comfort|downy|ariel|tixan|bom ar)(?![a-zà-ú])/i],
  ['beleza', /\b(leave-?in|body spray|k[eé]rastase|cachos|retinal|booster|cleas?nsing|antiacne|m[aá]scara capilar|spray de repara[cç][aã]o|celimax|medicube|principia|hada labo|skincare|[oó]leo capilar|creme de pentear|demaquilante|perfume|col[oô]nia|eau de|body splash|hidratante|protetor solar|filtro solar|s[eé]rum|maquiagem|batom|base l[ií]quida|r[ií]mel|m[aá]scara de c[ií]lios|delineador|esmalte|creme facial|creme para|t[oô]nico|[aá]gua micelar|secador|chapinha|prancha|modelador|escova secadora|babyliss|depilador|aparador|cetaphil|nivea|la roche|vichy|natura|botic[aá]rio|eudora|avon|mac\b|loreal|l'or[eé]al)(?![a-zà-ú])/i],
  ['moda', /\b(polo|leggings?|top fitness|top lupo|[oó]culos|pulseiras?|bracelete|colar|brincos?|an[eé]is|vivara|pandora|malas? de viagem|t[eê]nis|sapat\w*|sand[aá]lias?|chinelos?|botas?|camisetas?|camisas?|blusas?|cal[cç]as?|bermudas?|shorts?|vestidos?|saias?|jaquetas?|moletom|casacos?|blazer|cuecas?|calcinhas?|suti[aã]s?|pijamas?|meias?|bon[eé]s?|mochila|bolsa|carteira|cinto|[oó]culos de sol|rel[oó]gio(?! inteligente)|nike|adidas|puma|mizuno|olympikus|fila|new balance|havaianas|crocs)(?![a-zà-ú])/i],
  ['games', /\b(pok[eé]mon|catan|jogo de tabuleiro|cartas colecion|playstation|ps5|ps4|xbox|nintendo|switch|console|controle|joystick|game|gta|fifa|ea sports|headset gamer|cadeira gamer|placa de v[ií]deo|gift ?card)(?![a-zà-ú])/i],
  ['ferramentas', /\b(furadeira|parafusadeira|serra|esmerilhadeira|lixadeira|chave de|jogo de chaves|alicate|martelo|trena|lavadora de alta|wap|karcher|k[aä]rcher|bosch|dewalt|makita|black ?\+? ?decker|alta press[aã]o|pneus?|automotiv\w*|para carro|capacete)(?![a-zà-ú])/i],
  ['eletro', /\b(geladeira|refrigerador|freezer|fog[aã]o|cooktop|forno|micro-?ondas|lava e seca|lavadora|m[aá]quina de lavar|tanquinho|ar[- ]condicionado|ventilador|climatizador|aquecedor|air ?fryer|fritadeira|liquidificador|batedeira|processador|mixer|cafeteira|sanduicheira|panela el[eé]trica|panela de press[aã]o el|aspirador|rob[oô] aspirador|ferro de passar|purificador|bebedouro|lava-?lou[cç]as|depurador|coifa)(?![a-zà-ú])/i],
  ['eletronico', ELETRONICO],
  ['eletronico', /\b(starlink|tomada inteligente|filtro de linha|l[aâ]mpadas? smart|refletor|fechadura digital|c[aâ]mera de seguran[cç]a)(?![a-zà-ú])/i],
  ['bebe', /\b(beb[eê]|infantil|crian[cç]a|brinquedo|boneca|carrinho de beb|mamadeira|chupeta|lego|hot wheels|barbie)(?![a-zà-ú])/i],
  ['esporte', /\b(vitaminas?|multivitam\w*|[oô]mega ?3|cafe[ií]na|hipercal[oó]rico|precursor|pre-?treino|col[aá]geno|whey|creatina|suplemento|prote[ií]na|halter|anilha|esteira|bicicleta|bike|patinete|bola|academia|yoga|corrida)(?![a-zà-ú])/i],
  ['casa', /\b(aparelho de jantar|formas?|travesseiros?|mop|cestos?|torneira|chuveiro|ducha|potes?|toalhas?|churrasqueira|panela|frigideira|jogo de|faqueiro|talher|copo|caneca|garrafa|pote|organizador|toalha|len[cç]ol|edredom|travesseiro|colch[aã]o|cortina|tapete|lumin[aá]ria|l[aâ]mpada|cadeira|mesa|sof[aá]|estante|prateleira|cabide|varal|lixeira|vaso|decora|[aá]rvore de natal|stanley|tupperware|electrolux|tramontina)(?![a-zà-ú])/i],
];
export function categoriaDoItem(nome) {
  const n = String(nome || '');
  for (const [cat, re] of CATEGORIAS) if (re.test(n)) return cat;
  return 'outros';
}
/** Meta do dia por categoria (em fração), tirada do canal de referência em 16 a 18/11. */
export const MIX_PADRAO = { mercado: 0.22, beleza: 0.15, moda: 0.14, eletronico: 0.12, eletro: 0.1, casa: 0.1, games: 0.05, esporte: 0.04, ferramentas: 0.03, bebe: 0.02, outros: 0.03 };
/**
 * Quanto a categoria está abaixo da meta, com o que já saiu hoje (mem.mix). Positivo = falta.
 * Pende um pouco pela hora: de manhã (8h às 12h) o dia a dia, à noite (18h às 22h) o que é desejo.
 */
export function faltaNoMix(cat, mem, cfg, hora = 12) {
  const meta = (cfg.mix || {})[cat] || 0;
  const feito = (mem && mem.mix) || {};
  const total = Object.values(feito).reduce((s, v) => s + v, 0);
  const atual = total ? (feito[cat] || 0) / total : 0;
  let f = meta - atual;
  if (hora >= 8 && hora < 12 && ['mercado', 'beleza', 'casa'].includes(cat)) f += 0.05;
  if (hora >= 18 && hora < 22 && ['eletronico', 'games', 'eletro'].includes(cat)) f += 0.05;
  return f;
}
/** Item acima de R$ 1.000 depois do teto do dia vai para o fim da fila. */
export const caroDemais = (preco, mem, cfg) => !!(cfg.carosPorDia && Number(preco) > 1000 && (mem.caros || 0) >= cfg.carosPorDia);

export function proibido(texto, lista = PROIBIDO_PADRAO) {
  const t = ` ${String(texto || '').toLowerCase()} `;
  return lista.some(p => p && t.includes(String(p).toLowerCase()));
}

/** Preço curto, como nos grupos: 456 -> "456", 67.6 -> "67,60", 2667 -> "2.667". */
export function reaisCurto(v) {
  const n = typeof v === 'number' ? v : numero(v);
  if (n == null) return null;
  return Number.isInteger(n) ? n.toLocaleString('pt-BR') : reais(n);
}

const GANCHOS = ['PREÇO DE QUEIMA', 'BAIXOU DEMAIS', 'CORRE QUE ACABA', 'ACHADO DO DIA', 'MENOR PREÇO QUE EU VI',
  'TÁ QUASE DE GRAÇA', 'OFERTA RELÂMPAGO', 'APROVEITA ENQUANTO DURA', 'PREÇÃO PRA LEVAR HOJE', 'ESSE VALE A PENA'];

export const descontoDe = (preco, antes) => (antes && preco && antes > preco ? Math.round((1 - preco / antes) * 100) : 0);

/** A chamada em maiúscula: com desconto grande, o desconto; senão uma da lista (a mesma para o mesmo produto). */
export function gancho(chave, desconto) {
  if (desconto >= 25) return `${desconto}% OFF, CORRE`;
  let h = 0;
  for (const ch of String(chave || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return GANCHOS[h % GANCHOS.length];
}

// ------------------------------------------------------------ a chamada criativa (IA)

export const MODELO_CHAMADA = 'google/gemini-3.1-flash-lite';

/** O pedido ao OpenRouter: uma frase em maiúscula, sem inventar fato nenhum. */
export function pedidoChamada(nome, modelo) {
  // 09/11: "SEU MÚSCULO VAI AMAR ESSE CHOCOLATE" (whey sabor chocolate): a IA tratava o sabor como o produto.
  // Regras mais claras, exemplos de suplemento e roupa, e menos sorteio (0.9 -> 0.6).
  const sistema = [
    'Você escreve a CHAMADA de uma oferta para um grupo de promoções no WhatsApp.',
    'Regras: uma frase só, em português do Brasil, de 3 a 8 palavras, criativa e bem-humorada,',
    'falando do uso ou do benefício do produto, como gente falando com gente.',
    'Primeiro entenda O QUE é o produto e PARA QUE serve; sabor, cor, tamanho, voltagem e modelo são só detalhes, nunca o assunto da frase',
    '(whey sabor chocolate é suplemento de proteína para treino, não é chocolate).',
    'A frase precisa fazer sentido sozinha para quem lê sem ver o produto. Na dúvida, prefira uma frase simples e clara a uma piada confusa.',
    'Exemplos de estilo: air fryer -> VOU APOSENTAR O ÓLEO DA SUA CASA; moto elétrica infantil -> MOTINHA ELÉTRICA PRA CRIANÇADA;',
    'regata feminina -> REGATA DA INSIDER PRA ELAS; whey protein sabor chocolate -> PROTEÍNA PRO TREINO RENDER MAIS;',
    'creatina -> MAIS FORÇA NO TREINO; tênis de corrida -> PRA CORRER COM CONFORTO.',
    'Proibido: preço, número, porcentagem, frete, "menor preço", "último dia", "grátis", urgência falsa,',
    'qualquer fato que não esteja no nome do produto, emoji, aspas, hashtag.',
    'Responda só a frase.',
  ].join(' ');
  return { model: modelo || MODELO_CHAMADA, max_tokens: 40, temperature: 0.6,
    messages: [{ role: 'system', content: sistema }, { role: 'user', content: `Produto: ${String(nome).slice(0, 200)}` }] };
}

/**
 * Confere a frase da IA. Volta a chamada em MAIÚSCULA ou null (aí entra a da
 * lista). Barra número que não está no nome, R$, %, promessa e frase grande.
 */
export function limparChamada(texto, nome) {
  let t = String(texto || '').split('\n').map(x => x.trim()).find(Boolean) || '';
  t = t.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').replace(/["'“”‘’*_#`]/g, '').replace(/^chamada\s*:\s*/i, '')
    .replace(/\s+/g, ' ').trim().replace(/[.!]+$/, '').trim().toUpperCase();
  if (t.length < 8 || t.length > 60 || t.split(' ').length > 10) return null;
  if (/R\$|%|FRETE|GR[AÁ]TIS|MENOR PRE[CÇ]O|[UÚ]LTIM[OA]|S[OÓ] HOJE|ACABA HOJE/.test(t)) return null;
  const numsNome = new Set(String(nome || '').match(/\d+/g) || []);
  if ((t.match(/\d+/g) || []).some(n => !numsNome.has(n))) return null;
  return t;
}

/** O pedido para a IA olhar a foto: tem marca de outro canal/grupo de ofertas? */
export function pedidoFoto(url, modelo) {
  const pergunta = 'Esta foto vai ser usada num grupo de ofertas. Ela tem logo, nome, marca d\'água, banner ou texto de um CANAL ou GRUPO DE PROMOÇÕES '
    + '(nome de grupo, @canal, site de cupons, "link do grupo")? A marca do PRODUTO ou da loja (Amazon, Mercado Livre, Magalu) não conta. '
    + 'Responda numa linha: SIM ou NAO, e se SIM, qual texto aparece.';
  return { model: modelo || MODELO_CHAMADA, max_tokens: 60, temperature: 0,
    messages: [{ role: 'user', content: [{ type: 'text', text: pergunta }, { type: 'image_url', image_url: { url } }] }] };
}

/**
 * Foto da galeria oficial (21/10, Mercado Livre): a IA olha as outras fotos da própria loja e escolhe
 * uma de ambiente ou de uso, mais chamativa que o produto no fundo branco. Só foto da loja (o produto
 * exato do link); na dúvida, fica a principal. Volta o número da foto (1 a n) ou 0.
 */
export function pedidoGaleria(urls, modelo) {
  const pergunta = `Estas ${urls.length} fotos são do mesmo produto, da página da loja. Para um post de oferta no WhatsApp, `
    + 'qual mostra o produto EM USO ou NUM AMBIENTE REAL (casa, pessoa usando, ligado), bonita e nítida? '
    + 'Não serve: fundo branco ou liso, foto com texto, preço, selo, tabela de medidas, infográfico, montagem de várias fotos, close de detalhe ou embalagem. '
    + 'Responda só o número da foto (1 a ' + urls.length + '), ou 0 se nenhuma servir.';
  return { model: modelo || MODELO_CHAMADA, max_tokens: 5, temperature: 0,
    messages: [{ role: 'user', content: [{ type: 'text', text: pergunta }, ...urls.map(url => ({ type: 'image_url', image_url: { url } }))] }] };
}
export function escolhaDaGaleria(texto, n) {
  const m = String(texto || '').trim().match(/^\D*(\d{1,2})\b/);
  const i = m ? Number(m[1]) : 0;
  return i >= 1 && i <= n ? i : 0;
}
/** A foto do ML para o post: uma de ambiente da galeria, se a IA achar; senão a principal. */
async function fotoDaGaleria(d, rede) {
  const outras = (d.fotos || []).slice(1, 6);
  if (!outras.length || !rede || !rede.escolherFoto) return d.foto || '';
  try { const i = await rede.escolherFoto(outras); return i ? outras[i - 1] : d.foto || ''; } catch (e) { return d.foto || ''; }
}

/** "NAO" = foto limpa. "SIM" ou resposta estranha = não usa (na dúvida, sem foto). */
export function fotoLimpaDaResposta(texto) {
  return /^\W*N[AÃ]O\b/i.test(String(texto || '').trim());
}

/** A foto que vai no post: só se a IA disse que está limpa. Sem IA configurada, vai como veio. */
async function fotoDoPost(rede, foto) {
  if (!foto) return '';
  if (!rede || !rede.fotoLimpa) return foto;
  try { return (await rede.fotoLimpa(foto)) ? foto : ''; } catch (e) { return ''; }
}

/**
 * Confere o preço do canal com o da loja (página da Amazon ou API da Shopee) e decide o que vai no post.
 * - Canal mais barato que a loja (mais de 3%) sem cupom no post: preço velho ou condição escondida, não posta.
 * - Canal mais barato com cupom: vale o preço com cupom e mostra o preço sem cupom.
 * - Senão: vale o preço da loja (a forma de pagamento do canal sai, porque não é dela).
 */
/** "De R$X" do canal com mais de 70% de desconto: provável preço inflado, sai do post (16/10). */
export const deCrivel = (preco, antes) => !!(preco && antes && preco / antes >= 0.3);

export function conferirPreco(post, loja) {
  if (!loja || !loja.preco) return { ok: true, campos: {} };
  const temCupom = (post.cupons || []).length > 0 || !!post.dicaCupom;
  // Cupom da própria loja (Amazon, 16/10): a referência passa a ser o preço com ele.
  const cp = loja.cupom && loja.cupom.precoCom && !loja.cupom.restrito ? loja.cupom : null;
  const so1a = loja.cupom && loja.cupom.restrito && loja.cupom.codigo ? loja.cupom : null;
  const ref = cp ? cp.precoCom : loja.preco;
  if (post.preco && post.preco < ref * 0.97) {
    if (!temCupom) return { ok: false, motivo: 'preco_diferente_da_loja' };
    return { ok: true, campos: { semCupom: loja.preco } };
  }
  const antes = loja.precoDe || (post.precoAntes && post.precoAntes > loja.preco && deCrivel(loja.preco, post.precoAntes) ? post.precoAntes : null);
  const campos = { preco: ref, precoAntes: antes, pagamento: null, menorOpcao: !!loja.menorOpcao, outroPreco: null };
  if (cp) {
    campos.semCupom = loja.preco;
    if (cp.codigo) campos.cupons = [cp.codigo, ...(post.cupons || []).filter(c => c !== cp.codigo)].slice(0, 2);
    else campos.dicaCupom = `Marque o cupom de ${cp.texto} na página do produto`;
    if (cp.app) campos.avisos = [...(post.avisos || []), 'Cupom válido no app da Amazon'].slice(-2);
  }
  if (so1a) campos.avisos = [...(post.avisos || []), `Primeira compra${so1a.app ? ' no app' : ''}? Cupom ${so1a.codigo} dá mais ${so1a.texto} off`].slice(-2);
  return { ok: true, campos };
}

/**
 * A legenda de um achado, no padrão dos grupos de oferta:
 *   CHAMADA / Nome / 💵 De R$X por R$Y pix / 🛒 link / 🏷️ Use o cupom A + B
 * Nada do texto de quem postou antes vai junto (a chamada é nossa).
 */
export function legendaAchado({ nome, preco, precoAntes, pagamento, aPartir, outroPreco, semCupom, menorOpcao, frete, link, cupons, cuponsOu, dicaCupom, avisos, chave, prime, chamada, cupomBanco }) {
  const p = reaisCurto(preco), a = precoAntes && precoAntes > preco ? reaisCurto(precoAntes) : null;
  const linhas = [chamada || gancho(chave || nome, descontoDe(preco, precoAntes)), '', String(nome).trim().slice(0, 110), ''];
  // A porcentagem chama atenção: vai junto do "De/por" (se a chamada já não falou dela).
  const off = a ? descontoDe(preco, precoAntes) : 0;
  const pct = off >= 5 && !/%/.test(linhas[0]) ? ` (${off}% OFF)` : '';
  if (p) linhas.push(`\u{1F4B5} ${a ? `De R$${a} por ` : 'Por '}${aPartir ? 'a partir de ' : ''}R$${p}${pagamento ? ' ' + pagamento : ''}${pct}`);
  // Shopee: o preço da API é o da opção mais barata (cor, tamanho); avisa para não parecer preço errado.
  if (menorOpcao) linhas.push('\u{1F4CC} Valor da opção mais barata');
  if (semCupom) linhas.push(`\u{1F4B3} Sem cupom: R$${reaisCurto(semCupom)}`);
  if (outroPreco && outroPreco.preco) linhas.push(`\u{1F4B3} ou ${outroPreco.parcelas ? `${outroPreco.parcelas}x de ` : ''}R$${reaisCurto(outroPreco.preco)}${outroPreco.pagamento ? ' ' + outroPreco.pagamento : ''}`);
  if (frete) linhas.push(`\u{1F69A} ${frete}`);
  linhas.push(`\u{1F6D2} ${link}`);
  const c = (cupons || []).slice(0, 2);
  const extra = [];
  // O código em `crase`: fonte de código no WhatsApp, como nos outros grupos (26/10).
  if (c.length) extra.push(`\u{1F3F7}\uFE0F Use o cupom ${c.map(x => '`' + x + '`').join(cuponsOu && c.length > 1 ? ' ou ' : ' + ')}${dicaCupom ? ' + ' + dicaCupom : ''}`);
  else if (dicaCupom) extra.push(`\u{1F3F7}\uFE0F ${dicaCupom}`);
  // Cupom geral da loja, do banco de cupons (27/10): o post de produto sem cupom ganha um, com o preço final.
  if (!c.length && cupomBanco) extra.push(`\u{1F3F7}\uFE0F Use o cupom \`${cupomBanco.codigo}\` e pague R$${reaisCurto(cupomBanco.precoCom)} (${cupomBanco.texto})`);
  const av = [...(avisos || [])];
  if (prime && !av.some(x => /prime/i.test(x))) av.unshift('Oferta exclusiva para assinantes Prime');
  for (const x of av.slice(0, 2)) extra.push(`\u26A0\uFE0F ${x}`);
  if (extra.length) linhas.push('', ...extra);
  return linhas.join('\n');
}

/** A legenda de um post de cupom. */
export function legendaCupom({ loja, linhasCupom, cupons, link }) {
  const linhas = [`\u{1F39F} *CUPOM${loja ? ' ' + loja.toUpperCase() : ''}*`, ''];
  const corpo = (linhasCupom || []).slice(0, 6);
  linhas.push(...corpo);
  // O código numa linha só dele ("Usem o cupom: X", 26/10) não entra nas linhas de cupom: vai à parte.
  for (const c of cupons || []) if (!corpo.some(l => l.includes(c))) linhas.push(`Cupom: \`${c}\``);
  if (link) linhas.push('', `\u{1F449} ${link}`);
  return linhas.join('\n');
}

const NOME_LOJA = { amazon: 'Amazon', magalu: 'Magalu', shopee: 'Shopee', mercadolivre: 'Mercado Livre' };

/** Ofertas da página da Amazon (/deals): o JSON productSearchResponse. */
/** Nome que não é de produto: curto demais ou frase de canal ("Ofertas por tempo limitado"). */
export function nomeFraco(nome) {
  const n = String(nome || '').trim();
  if (n.replace(/[^\p{L}]/gu, '').length < 6 || n.split(/\s+/).length < 2) return true;
  // Linha de pagamento ou de aviso no lugar do nome ("[em até 6x sem juros]", 14/10).
  // "#publi · você me paga um café sem custo extra!" (21/10): propaganda do próprio canal, não nome de produto.
  // "45% de desconto", "Mais na Amazon" e "Vendido por Loja Oficial no ML" em linha solta (23/12): viravam o nome, não
  // batiam com o da loja e a oferta caía. "100% Whey" é nome.
  if (/^\W*(at[eé]\s+)?\d{1,3}\s*%\s*(de\s+)?(desconto|off)\b|^\W*(mais n[ao] (amazon|shopee|magalu|mercado|ml)|vendido (e entregue )?por)\b/i.test(n)) return true;
  return /tempo limitado|^ofertas?\b|^promo|^achad|grupo|canal|cupo|^[\[(]|sem juros|no pix|[àa] vista|parcel|frete|R\$|#publi|me paga um caf[eé]|sem custo extra/i.test(n);
}

/** Primeira palavra que diz o que é o produto ("creatina", "fone"): para não postar 3 iguais seguidos. */
export function primeiraPalavra(nome) {
  return palavras(nome).find(w => !/^\d/.test(w)) || '';
}

/** O nome do post e o da loja falam do mesmo produto? (pelo menos 30% das palavras do post na loja) */
function mesmoProduto(doPost, daLoja) {
  const a = palavras(doPost), b = new Set(palavras(daLoja));
  return a.length > 0 && a.filter(w => b.has(w)).length / a.length >= 0.3;
}

/** Nome e foto da página de produto da Amazon. Página de captcha volta vazia (não dribla). */
/**
 * Produto de catálogo do ML (link /p/MLB…) pela API, com o acesso do fluxo 04.
 * Preço: o do vendedor que ganha a página (buy box); sem ele, o mais barato
 * entre os vendedores. Anúncio comum (MLB-123) a API não abre para terceiros.
 * `itens` = null: a API não deixou ver os vendedores (23/12/2026: 403). Sem buy box, volta com
 * precoOculto, para não confundir com produto sem vendedor (lista que veio vazia).
 */
export function lerProdutoML(prod, itens) {
  if (!prod || !prod.id) return {};
  const nome = String(prod.name || '').trim();
  const fotos = (prod.pictures || []).map(x => String((x && x.url) || '').replace(/^http:/, 'https:')).filter(Boolean).slice(0, 8);
  const foto = fotos[0] || '';
  const bb = prod.buy_box_winner && prod.buy_box_winner.price ? prod.buy_box_winner : null;
  const ofertas = (itens || []).filter(x => x && Number(x.price) > 0).sort((a, b) => a.price - b.price);
  const v = bb || ofertas[0] || null;
  const preco = v ? Number(v.price) : null;
  const de = v && Number(v.original_price) > preco && Number(v.original_price) <= preco * 5 ? Number(v.original_price) : null;
  return { nome, foto, fotos, preco, precoDe: de, aberta: true, ...(!preco && itens === null ? { precoOculto: true } : {}) };
}

/**
 * Cupom da Amazon na página do produto (bloco promoPriceBlockMessage), 16/10:
 *   "R$20 off. Insira o código COMPRANOAPP na finalização"  (código)
 *   "Aplicar cupom de 10%" / "Economize R$ 15 com cupom"     (cupom de marcar)
 * Devolve o preço com o cupom. Pedido mínimo acima do preço: não vale.
 */
const ENTIDADES = { aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', atilde: 'ã', otilde: 'õ', ccedil: 'ç', acirc: 'â', ecirc: 'ê', ocirc: 'ô', agrave: 'à' };
export function lerCupomAmazon(html, preco) {
  const b = String(html || '');
  const i = b.indexOf('id="promoPriceBlockMessage_feature_div"');
  if (i < 0 || !preco) return null;
  // Começa depois da tag de abertura (ela repete o nome em data-csa-c-slot-id)
  // e para no próximo bloco <div id="..._feature_div">.
  let bloco = b.slice(b.indexOf('>', i) + 1, i + 20000);
  const fim = bloco.search(/<div id="[A-Za-z]+_feature_div"/);
  if (fim > 0) bloco = bloco.slice(0, fim);
  const t = desfazHtml(bloco.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<span[^>]*aok-hidden[^>]*>[\s\S]*?<\/span>/g, ' '))
    .replace(/&([a-z]+);/g, (m, e) => ENTIDADES[e] || m).replace(/\s+/g, ' ');
  if (!/cupom|c[óo]digo/i.test(t)) return null;
  const codigo = (t.match(/c[óo]digo\s+([A-Z0-9]{4,24})\b/) || [])[1] || null;
  const v = t.match(/R\$\s*([\d.]+(?:,\d{1,2})?)\s*(?:off|de desconto)/i) || t.match(/(?:Aplicar cupom de|Economize)\s*R\$\s*([\d.]+(?:,\d{1,2})?)/i);
  const pc = t.match(/(?:Aplicar cupom de|Economize)\s*(\d{1,2})\s*%/i) || t.match(/(\d{1,2})\s*%\s*(?:off|de desconto)/i);
  const desconto = v ? numero(v[1]) : (pc ? Math.round(preco * Number(pc[1])) / 100 : null);
  if (!desconto || desconto >= preco * 0.7) return null;
  const minimo = numero((t.match(/(?:acima de|a partir de|m[íi]nim[oa] de)\s*R\$\s*([\d.]+(?:,\d{1,2})?)/i) || [])[1] || '');
  if (minimo && preco < minimo) return null;
  // "Válido na sua primeira compra na Amazon, pelo App" (B0DHWFBYVC, 16/10): não é o
  // preço de quase ninguém do grupo. Vira aviso, e o preço fica o normal.
  const restrito = /primeir[ao] (compra|pedido)|novos? clientes?|clientes? novos?/i.test(t);
  const app = /pelo app|no app/i.test(t);
  return { codigo, desconto, texto: v ? `R$${reaisCurto(desconto)}` : `${pc[1]}%`, restrito, app,
    precoCom: Math.round((preco - desconto) * 100) / 100 };
}

export function lerPaginaAmazon(html) {
  const b = String(html || '');
  if (!b || /validateCaptcha|api-services-support@amazon/i.test(b)) return {};
  const nome = desfazHtml((b.match(/id="productTitle"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || '').replace(/\s+/g, ' ').trim() || null;
  const foto = (b.match(/"hiRes":"(https:\/\/[^"]+)"/) || b.match(/data-old-hires="(https:\/\/[^"]+)"/)
    || b.match(/id="landingImage"[^>]*src="(https:\/\/[^"]+)"/) || b.match(/property="og:image" content="(https:\/\/[^"]+)"/) || [])[1] || null;
  // Preço de compra: o JSON do buybox (priceAmount) ou o bloco apex-pricetopay (ensaio 96, 13/10).
  // Sem nenhum dos dois, a página abriu mas o produto não está à venda direto (só "outras ofertas"):
  // a promoção acabou (Pampers e frasqueira, 13/10).
  const apex = numero((b.match(/apex-pricetopay-value[^>]*><span class="a-offscreen">\s*R\$\s*([\d.]+,\d{2})/) || [])[1] || '');
  const json = Number((b.match(/"desktop_buybox_group_1":\[\{[^}]*?"priceAmount":([\d.]+)/) || [])[1]);
  const preco = apex || (json > 0 ? json : null);
  // Preço "De" (riscado): só vale se for maior que o de compra e não absurdo (até 5x).
  const risco = numero((b.match(/a-text-price"[^>]*data-a-strike="true"[^>]*><span class="a-offscreen">\s*R\$\s*([\d.]+,\d{2})/) || [])[1] || '');
  const precoDe = preco && risco > preco && risco <= preco * 5 ? risco : null;
  return { nome, foto, preco, precoDe, cupom: lerCupomAmazon(b, preco), aberta: !!nome };
}

export function lerAmazonDeals(html) {
  const b = String(html || '');
  const i = b.indexOf('"productSearchResponse":');
  if (i < 0) return [];
  const ini = b.indexOf('[', b.indexOf('"products":', i));
  if (ini < 0) return [];
  let prof = 0, fim = -1, emTexto = false;
  for (let k = ini; k < b.length; k++) {
    const ch = b[k];
    if (emTexto) { if (ch === '\\') k++; else if (ch === '"') emTexto = false; continue; }
    if (ch === '"') emTexto = true;
    else if (ch === '[' || ch === '{') prof++;
    else if (ch === ']' || ch === '}') { prof--; if (prof === 0) { fim = k; break; } }
  }
  if (fim < 0) return [];
  let produtos;
  try { produtos = JSON.parse(b.slice(ini, fim + 1)); } catch (e) { return []; }
  return produtos.map(p => {
    const preco = Number(p.price && p.price.priceToPay && p.price.priceToPay.price);
    const antes = Number(p.price && p.price.basisPrice && p.price.basisPrice.price);
    const img = p.image && (p.image.hiRes || p.image.lowRes);
    const prime = /prime/i.test(JSON.stringify((p.dealBadge && p.dealBadge.messaging) || ''));
    return {
      asin: p.asin, nome: p.title, preco: isFinite(preco) && preco > 0 ? preco : null,
      precoAntes: isFinite(antes) && antes > 0 ? antes : null,
      desconto: isFinite(preco) && isFinite(antes) && antes > preco ? Math.round((1 - preco / antes) * 100) : 0,
      foto: img ? `${img.baseUrl}.${img.extension || 'jpg'}` : null,
      disponivel: !p.dealDetails || p.dealDetails.state === 'AVAILABLE', prime,
    };
  }).filter(p => p.asin && p.nome && p.preco && p.disponivel);
}

const diaSP = (agora) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(agora);
const minutoSP = (agora) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', minute: '2-digit' }).format(agora));
const horaSP = (agora) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false }).format(agora));

/** Arruma a memória do fluxo: zera a conta no dia novo e esquece o velho. */
export function arrumarMemoria(mem, agora) {
  const dia = diaSP(agora), t = agora.getTime();
  if (mem.dia !== dia) { mem.dia = dia; mem.postados = 0; mem.cupons = 0; mem.resumo = { lojas: {}, descartes: {} }; mem.mix = {}; mem.caros = 0; }
  mem.resumo = mem.resumo || { lojas: {}, descartes: {} };
  mem.vistos = mem.vistos || {}; mem.produtos = mem.produtos || {};
  for (const [k, v] of Object.entries(mem.vistos)) if (t - v > 3 * 864e5) delete mem.vistos[k];
  for (const [k, v] of Object.entries(mem.produtos)) if (t - v > 7 * 864e5) delete mem.produtos[k];
  return mem;
}

/** Pode postar agora? Janela de horário (SP) e limite do dia. */
/**
 * Ritmo (14/10, medido no canal de referência: 85 a 146 posts por dia, das 8h
 * às 22h): de dia um post a cada cfg.intervaloDia minutos, de madrugada um a
 * cada cfg.intervaloNoite (umas 4 ofertas), até cfg.porDia no dia.
 */
export function podeAgora(mem, agora, cfg) {
  const h = horaSP(agora), noite = h < cfg.inicio || h >= cfg.fim;
  if ((mem.postados || 0) >= cfg.porDia) return { ok: false, motivo: 'limite_do_dia' };
  // GARIMPO_INTERVALO_NOITE=0 (14/11): não posta fora da janela (madrugada sem post, como os grupos grandes).
  if (noite && cfg.intervaloNoite === 0) return { ok: false, motivo: 'fora_da_janela', noite };
  let intervalo = (noite ? (cfg.intervaloNoite || 150) : (cfg.intervaloDia || 8)) * 6e4;
  // De dia, espalha o que sobrou do limite até o fim da janela (senão acaba às 16h e
  // o horário nobre fica sem post, 14/10). Guarda 1 para depois das 22h.
  if (!noite) {
    const sobram = cfg.porDia - (mem.postados || 0) - (cfg.intervaloNoite === 0 ? 0 : (cfg.reservaNoite ?? 1));
    if (sobram <= 0) return { ok: false, motivo: 'reserva_da_noite' };
    const faltam = (cfg.fim - h) * 60 - minutoSP(agora);
    intervalo = Math.max(intervalo, (faltam / sobram) * 6e4);
  }
  if (mem.ultimo && agora.getTime() - mem.ultimo < intervalo) return { ok: false, motivo: 'cedo', noite };
  return { ok: true, noite };
}

/** A lista oficial de ofertas da Shopee (productOfferV2) no formato do garimpo. */
export function lerOfertasShopee(resposta) {
  let r = resposta;
  if (typeof r === 'string') { try { r = JSON.parse(r); } catch (e) { return []; } }
  const nodes = (r && r.data && r.data.productOfferV2 && r.data.productOfferV2.nodes) || [];
  return nodes.map(n => ({
    nome: String(n.productName || '').trim(), preco: Number(n.priceMin) || null,
    desconto: Number(n.priceDiscountRate) || 0, comissao: Number(n.commissionRate) || 0,
    foto: n.imageUrl || null, link: n.offerLink || null, chave: chaveProduto(n.productLink || ''),
    nota: n.ratingStar != null ? Number(n.ratingStar) || 0 : null, vendas: n.sales != null ? Number(n.sales) || 0 : null,
    loja: n.shopName || null, tipoLoja: Array.isArray(n.shopType) ? n.shopType : [],
  })).filter(o => o.nome && o.preco && o.link && o.foto && o.chave.startsWith('shopee:'));
}

/**
 * Loja confiável na Shopee (18/10), pelos dados da API: nota do produto (cfg.notaMinShopee, 4.5),
 * vendas do produto (cfg.vendasMinShopee, 50) e, para produto caro (cfg.caroShopee, R$1.000),
 * loja oficial (Shopee Mall, tipo 1) ou indicada (tipos 2 e 4). Sem esses dados na resposta, não barra.
 */
const SHOPEE_LOJA_BOA = [1, 2, 4];
export function lojaConfiavel(o, cfg = {}) {
  if (!o || o.nota == null) return true;
  if (o.nota > 0 && o.nota < (cfg.notaMinShopee || 4.5)) return false;
  if ((o.vendas || 0) < (cfg.vendasMinShopee ?? 50)) return false;
  if ((o.preco || 0) >= (cfg.caroShopee || 1000) && !(o.tipoLoja || []).some(t => SHOPEE_LOJA_BOA.includes(Number(t)))) return false;
  return true;
}

/** Da lista da Shopee: desconto mínimo e, entre esses, a maior comissão (na vez do eletrônico, eletrônico primeiro). */
function escolherShopee(lista, mem, cfg, proibidos, querEletronico = false, hora = 12) {
  const vez = (o) => (querEletronico && ehEletronico(o.nome) ? 1 : 0);
  // Com o mix ligado (19/11), a categoria que mais falta no dia vem antes da comissão.
  const mix = (o) => (cfg.mix ? (caroDemais(o.preco, mem, cfg) ? -1 : faltaNoMix(categoriaDoItem(o.nome), mem, cfg, hora)) : 0);
  return (lista || [])
    .filter(o => o.desconto >= (cfg.descontoShopee || 30) && !mem.produtos[o.chave] && !proibido(o.nome, proibidos) && lojaConfiavel(o, cfg)
      && !(mem.recentes || []).includes(primeiraPalavra(o.nome)))
    .sort((a, b) => (mix(b) - mix(a)) || (vez(b) - vez(a)) || (b.comissao - a.comissao) || (b.desconto - a.desconto))[0] || null;
}

/**
 * Etiqueta "grupo" no link da Shopee (17/11). O link que a API devolve na lista de ofertas (offerLink)
 * sai sem sub_id, e o painel da Shopee nao separava os cliques do grupo dos outros. Pedir o link curto
 * em cima dele devolve o mesmo link (mesma conta e mesma campanha, conferido em 17/11), so com a etiqueta.
 * Se a Shopee nao responder ou devolver outra coisa, fica o link da oferta: o post nunca deixa de sair por isso.
 */
export async function comEtiquetaShopee(link, rede) {
  if (!link || !rede || !rede.shopee) return link;
  try {
    const c = await rede.shopee(link);
    return /^https:\/\/s\.shopee\.com\.br\/[A-Za-z0-9_-]+$/.test(String(c || '')) ? c : link;
  } catch (e) { return link; }
}

async function postShopee(o, rede, cupomBanco = null) {
  const chamada = await pedirChamada(rede, o.nome);
  const antes = o.desconto > 0 && o.desconto < 100 ? Math.round(o.preco / (1 - o.desconto / 100)) : null;
  const link = await comEtiquetaShopee(o.link, rede);
  return { acao: 'postar', tipo: 'produto', chave: o.chave, fonte: 'shopee/ofertas', imagem: o.foto, link, titulo: o.nome, chamada_ia: !!chamada,
    comCupom: !!cupomBanco,
    texto: legendaAchado({ nome: o.nome, preco: o.preco, precoAntes: antes, menorOpcao: true, link, chave: o.chave, chamada, cupomBanco }) };
}

// ------------------------------------------------------------ banco de cupons (27/10)
// Os concorrentes postam ~70% dos produtos com cupom; nós ~10%. Os canais postam cupons GERAIS
// da loja o dia todo ("Cupom Shopee: R$20 OFF acima de R$60, código X"): o banco guarda esses
// por 24h e o post de produto da mesma loja, sem cupom próprio, ganha o melhor que couber no preço.
// Só Shopee e Amazon: cupom do ML quase sempre é de vendedor ou de lista, e cupom no produto
// errado queima o grupo. Cupom com restrição (selecionados, primeira compra, categoria) não entra.
export const CUPOM_RESTRITO = /selecionad|lista|primeira compra|primeiro pedido|novos? (usu[aá]ri|client)|clientes? novos?|categoria|loja oficial|lojas? participantes|vendedor|moda|beleza|frete|moedas|cashback|meli\s*\+|prime|cart[aã]o|nubank|mercado pago|assinantes|exclusiv/i;
const BANCO_HORAS = 24;
// Amazon (02/11): o código geral funciona na hora em que sai e esgota em poucas horas. Só vale
// até 3h depois da última vez que um canal postou; a Shopee segue 24h.
const BANCO_HORAS_LOJA = { amazon: 3 };
const validadeBanco = (loja) => (BANCO_HORAS_LOJA[loja] || BANCO_HORAS) * 36e5;

/** De qual loja é o post de cupom (pelo link, senão pelo texto): 'shopee', 'amazon' ou null. */
export function lojaDoCupom(p) {
  const hosts = (p.links || []).map(u => { try { return novaURL(u).hostname.toLowerCase(); } catch { return ''; } });
  if (hosts.some(h => /(^|\.)shopee\.com\.br$|(^|\.)shope\.ee$/.test(h))) return 'shopee';
  if (hosts.some(h => /(^|\.)amazon\.com\.br$|(^|\.)amzn\.to$|(^|\.)a\.co$|(^|\.)link\.amazon$/.test(h))) return 'amazon';
  const t = String(p.texto || '');
  if (/cupo\w* shopee/i.test(t)) return 'shopee';
  if (/cupo\w* amazon/i.test(t)) return 'amazon';
  return null;
}

/** "R$20 OFF nas compras acima de R$60", "15% OFF, limite de R$50": { tipo: 'R$'|'%', valor, minimo, limite } ou null. */
export function condicaoCupom(texto) {
  const t0 = String(texto || '').replace(/\s+/g, ' ');
  const limite = numero((t0.match(/(?:limite|m[aá]ximo)\s*(?:de)?\s*R\$\s*([\d.]+(?:,\d{1,2})?)/i) || [])[1] || '');
  // "Limite de R$ 50 OFF" é o teto do %, não o valor do cupom.
  const t = t0.replace(/(?:limite|m[aá]ximo)\s*(?:de)?\s*R\$\s*[\d.]+(?:,\d{1,2})?(?:\s*OFF)?/gi, '');
  const rs = t.match(/R\$\s*([\d.]+(?:,\d{1,2})?)\s*(?:OFF|de desconto)/i);
  const pc = t.match(/(\d{1,2})\s*%\s*(?:OFF|de desconto)/i);
  if (!rs && !pc) return null;
  const minimo = numero((t.match(/(?:acima de|a partir de|m[ií]nim[oa] de|compras? de)\s*R\$\s*([\d.]+(?:,\d{1,2})?)/i) || [])[1] || '');
  return rs ? { tipo: 'R$', valor: numero(rs[1]), minimo, limite: null } : { tipo: '%', valor: Number(pc[1]), minimo, limite };
}

/** Guarda em mem.cuponsBanco os cupons gerais dos posts de cupom dos canais (24h, Amazon 3h, sem repetir código). */
export function colherCupons(mem, posts, agora, pessoal = () => false) {
  const t = agora.getTime();
  const banco = (mem.cuponsBanco || []).filter(c => t - c.visto < validadeBanco(c.loja));
  for (const p of posts) {
    if (p.tipo !== 'cupom' || (p.cupons || []).length !== 1) continue;
    const codigo = p.cupons[0];
    if (pessoal(codigo) || CUPOM_RESTRITO.test(p.texto || '')) continue;
    const loja = lojaDoCupom(p);
    const cond = condicaoCupom([...(p.linhasCupom || []), p.texto].join(' '));
    if (!loja || !cond || !(cond.valor > 0)) continue;
    // "Visto" é a hora do post no canal, não a hora em que o robô leu (post de 20h atrás não é fresco).
    const visto = Math.min(t, Date.parse(p.quando) || t);
    if (t - visto >= validadeBanco(loja)) continue;
    const ja = banco.find(c => c.codigo === codigo && c.loja === loja);
    if (ja) { ja.visto = Math.max(ja.visto, visto); continue; }
    banco.push({ codigo, loja, ...cond, visto, fonte: p.id || null });
  }
  mem.cuponsBanco = banco.slice(-40);
  return mem.cuponsBanco;
}

/** O cupom do banco que dá mais desconto neste preço, ou null. { codigo, desconto, precoCom, texto } */
export function melhorCupom(mem, loja, preco, agora) {
  if (!preco || !loja) return null;
  const t = agora.getTime();
  let melhor = null;
  for (const c of mem.cuponsBanco || []) {
    if (c.loja !== loja || t - c.visto >= validadeBanco(c.loja) || (c.minimo || 0) > preco) continue;
    const desconto = c.tipo === 'R$' ? c.valor : Math.min(preco * c.valor / 100, c.limite || Infinity);
    if (!(desconto >= 3) || desconto >= preco * 0.6) continue;
    if (!melhor || desconto > melhor.desconto) melhor = { c, desconto };
  }
  if (!melhor) return null;
  const { c, desconto } = melhor;
  const texto = (c.tipo === 'R$' ? `R$${reaisCurto(c.valor)} OFF` : `${c.valor}% OFF`)
    + (c.minimo ? ` acima de R$${reaisCurto(c.minimo)}` : '') + (c.tipo === '%' && c.limite ? `, limite R$${reaisCurto(c.limite)}` : '');
  return { codigo: c.codigo, desconto: Math.round(desconto * 100) / 100, precoCom: Math.round((preco - desconto) * 100) / 100, texto };
}

/** A loja que o endereço mostra; '' quando não dá para saber (link curto de outro site, sem link). */
function lojaDoLink(link) {
  if (/^https?:\/\/(?:[\w-]+\.)*(?:magazineluiza\.com\.br|magazinevoce\.com\.br|magalu\.com|maga\.lu)(?:[/?#]|$)/i.test(String(link || ''))) return 'magalu';
  if (/^https?:\/\/link\.amazon(?:[/?#]|$)/i.test(String(link || ''))) return 'amazon';
  const l = link ? plataformaDe(link) : '';
  return l && l !== 'outra' ? l : '';
}

/**
 * Anota de que loja era cada descarte (23/12/2026). Só acrescenta: resumo.descartes continua igual.
 * resumo.descartesPorLoja[loja][motivo] = quantidade no dia, com os nomes de loja de resumo.lojas
 * (ml, amazon, shopee, magalu) mais "sem_loja" (link que não diz a loja).
 * mem.ultimosDescartes: os 30 mais recentes, para achar o produto depois.
 */
export function anotarDescarte(mem, { quando, id, motivo, loja, chave, nome }) {
  const l = loja === 'mercadolivre' ? 'ml' : loja || 'sem_loja';
  const porLoja = mem.resumo.descartesPorLoja || (mem.resumo.descartesPorLoja = {});
  const doDia = porLoja[l] || (porLoja[l] = {});
  doDia[motivo] = (doDia[motivo] || 0) + 1;
  mem.ultimosDescartes = [...(mem.ultimosDescartes || []),
    { quando, id, loja: l, chave: String(chave || '').slice(0, 80), nome: String(nome || '').slice(0, 60), motivo }].slice(-30);
}

/**
 * Escolhe e prepara UMA oferta. Ordem: produto de canal (mais novo primeiro),
 * depois produto da Amazon (maior desconto), depois cupom (até cfg.cuponsPorDia).
 * Todo post de canal tentado fica em mem.vistos (não tenta de novo). Volta
 * { acao: 'postar', tipo, chave, texto, imagem, fonte } ou { acao: 'nada', motivo, tentou }.
 */
export async function garimpar({ canais = {}, oficiais = [], amazonHtml = '', shopee = [], agora, cfg, mem, rede }) {
  const t = agora.getTime(), tentou = [];
  const lista = cfg.proibido || PROIBIDO_PADRAO;
  const resumo = mem.resumo || (mem.resumo = { lojas: {}, descartes: {} });
  // `prod` é o link já convertido (loja e chave certas); antes disso, a loja sai do link do post.
  const pula = (p, motivo, prod = null) => {
    tentou.push([p.id, motivo]); resumo.descartes[motivo] = (resumo.descartes[motivo] || 0) + 1;
    const link = p.link || (p.links || [])[(p.links || []).length - 1];
    anotarDescarte(mem, { quando: t, id: p.id, motivo, loja: prod ? prod.loja : lojaDoLink(link), chave: prod && prod.chave, nome: p.nome });
  };
  // Vez do eletrônico (17/10): depois de cfg.eletronicoACada - 1 posts sem eletrônico, o
  // próximo tenta eletrônico primeiro (canal, Shopee e Amazon). Sem nenhum, sai o de sempre.
  // Com o mix de categorias ligado (19/11), a vez do eletrônico e a frente do alto valor saem de cena.
  const querEletronico = !cfg.mix && cfg.eletronicoACada > 0 && (mem.semEletronico || 0) >= cfg.eletronicoACada - 1;
  const vez = (nome) => (querEletronico && ehEletronico(nome) ? 1 : 0);
  const hora = horaSP(agora);
  const mixDe = (nome, preco) => (cfg.mix ? (caroDemais(preco, mem, cfg) ? -1 : faltaNoMix(categoriaDoItem(nome), mem, cfg, hora)) : 0);
  // A cada 3 posts, 1 vem da lista oficial da Shopee (14/10). Na vez do eletrônico, só se for eletrônico.
  const pessoal = (c) => (cfg.canais || Object.keys(canais)).some(n => c.toUpperCase().includes(String(n).toUpperCase().slice(0, 5)));
  // Banco de cupons (27/10): lê os posts de cupom das últimas 24h de todos os canais, mesmo os já vistos.
  const recentes = [];
  for (const [canal, html] of Object.entries(canais))
    for (const p of lerCanalTelegram(html)) {
      const idade = p.quando ? t - Date.parse(p.quando) : Infinity;
      if (idade <= BANCO_HORAS * 36e5) recentes.push({ ...p, canal, ...lerPost(p.texto) });
    }
  // Posts dos canais oficiais (20/11), guardados pelo fluxo 01 no encurtador: entram como mais um canal.
  for (const p of oficiais || []) {
    if (!p || !p.id || !p.texto) continue;
    const idade = p.quando ? t - Date.parse(p.quando) : Infinity;
    if (idade <= BANCO_HORAS * 36e5) recentes.push({ ...p, links: p.links || [], ...lerPost(p.texto) });
  }
  colherCupons(mem, recentes, agora, pessoal);
  const daShopee = escolherShopee(shopee, mem, cfg, lista, querEletronico, hora);
  if (daShopee && (mem.postados || 0) % 3 === 2 && (!querEletronico || ehEletronico(daShopee.nome))) return postShopee(daShopee, rede, melhorCupom(mem, 'shopee', daShopee.preco, agora));
  const posts = recentes.filter(p => (p.quando ? t - Date.parse(p.quando) : Infinity) <= cfg.idadeMaxMin * 6e4 && !mem.vistos[p.id]);
  // Oferta com cupom passa na frente (27/10), depois da vez do eletrônico; empate, a mais nova.
  const temCupom = (p) => ((p.cupons || []).length || p.dicaCupom ? 1 : 0);
  // TV, celular, notebook e eletro grande (15/11) vêm logo depois da vez do eletrônico.
  const alto = (p) => (!cfg.mix && ehAltoValor(p.nome || p.texto) ? 1 : 0);
  // Com o mix (19/11): a categoria que mais falta no dia; empate, a que mostra "De R$ X por R$ Y".
  const mixP = (p) => mixDe(p.nome || p.texto, p.preco);
  const comDe = (p) => (cfg.mix && p.precoAntes && p.preco && p.precoAntes > p.preco ? 1 : 0);
  posts.sort((a, b) => (mixP(b) - mixP(a)) || (vez(b.nome || b.texto) - vez(a.nome || a.texto)) || (alto(b) - alto(a)) || (comDe(b) - comDe(a)) || (temCupom(b) - temCupom(a)) || (Date.parse(b.quando) - Date.parse(a.quando)));

  const converterTodos = async (links, nomePost) => {
    const out = [];
    for (const l of links) { const c = await converterLink(l, cfg, rede, true, nomePost); if (!c.ok) return { ok: false, motivo: c.motivo }; out.push(c); }
    return { ok: true, out };
  };

  let tentativas = 0;
  for (const tipo of ['produto', 'cupom']) {
    if (tipo === 'cupom' && (mem.cupons || 0) >= cfg.cuponsPorDia) continue;
    for (const p of posts.filter(x => x.tipo === tipo)) {
      if (tentativas >= cfg.maxTentativas) break;
      mem.vistos[p.id] = t;
      if (proibido(p.texto, lista)) { pula(p, 'proibido'); continue; }
      if (p.cupons.some(pessoal)) { pula(p, 'cupom_do_canal'); continue; }
      tentativas++;
      const principal = p.link || p.links[p.links.length - 1];
      if (!principal && tipo === 'produto') { pula(p, 'sem_link'); continue; }
      const c = principal ? await converterTodos([principal], p.nome) : { ok: false, motivo: 'sem_link' };
      if (!c.ok) {
        // Cupom sem link convertível: sai só com o código e a loja. Cupom de "produtos selecionados"
        // (26/10) não: sem a lista do link, ninguém acha onde usar.
        const loja = NOME_LOJA[plataformaDe(principal || '')] || '';
        if (tipo === 'cupom' && p.cupons.length && loja && !/selecionad|lista completa|mostrar mais/i.test(p.texto)) {
          return { acao: 'postar', tipo, chave: `cupom:${p.cupons.join(',')}`, fonte: p.id, imagem: '',
            texto: legendaCupom({ loja, linhasCupom: p.linhasCupom, cupons: p.cupons }) };
        }
        pula(p, c.motivo); continue;
      }
      let [prim] = c.out;
      if (tipo === 'produto') {
        // Shopee que cai numa página de campanha (19/10: canal mandou a TV LG e o link
        // abria /m/espaco-tecnologia): não é produto. Acha o produto pelo nome na API
        // (o offerLink já sai com o nosso ID); sem achar, não posta.
        if (prim.loja === 'shopee' && !/^shopee:\d+\.\d+$/.test(prim.chave)) {
          let achado = null;
          if (rede.shopeeBusca && !nomeFraco(p.nome)) {
            let lista = [];
            try { lista = (await rede.shopeeBusca(p.nome)) || []; } catch (e) { lista = []; }
            achado = lista.find(o => mesmoProduto(p.nome, o.nome) && quantidade(o.nome) === quantidade(p.nome)) || null;
          }
          if (!achado) { pula(p, 'shopee_sem_produto', prim); continue; }
          prim = { ...prim, url: await comEtiquetaShopee(achado.link, rede), chave: achado.chave };
        }
        // Amazon que não é produto (21/10: /gp/goldbox, a página geral de ofertas, saiu como post): não posta.
        if (prim.loja === 'amazon' && !/^amazon:[A-Z0-9]{10}$/.test(prim.chave)) { pula(p, 'amazon_sem_produto', prim); continue; }
        if (mem.produtos[prim.chave]) { pula(p, 'repetido', prim); continue; }
        // Post de produto só sai com foto e com nome de produto de verdade
        // (13/10: saiu "Ofertas por tempo limitado." sem foto). Faltando um dos
        // dois, a página da Amazon completa; senão pula para o próximo post.
        // Amazon: a página do produto é a fonte de verdade. O preço do canal
        // tem que bater com o da loja (13/10: canal postou R$2 num item de
        // R$258) e a foto oficial vem primeiro (a do canal saiu em branco).
        let nome = p.nome, d = {};
        // ML de outro canal pela vitrine: o card em destaque já traz preço e foto.
        if (prim.vitrine && prim.vitrine.preco) d = { nome: prim.vitrine.nome, foto: prim.vitrine.foto, preco: prim.vitrine.preco, precoDe: prim.vitrine.precoDe, aberta: true };
        if (prim.loja === 'amazon' && rede.pagina) {
          let html = '';
          try { html = await rede.pagina(`https://www.amazon.com.br/dp/${prim.chave.slice(7)}`); } catch (e) { html = ''; }
          d = lerPaginaAmazon(html);
        }
        // Mercado Livre de catálogo: preço, nome e foto oficiais pela API.
        const cat = prim.loja === 'mercadolivre' && rede.mlCatalogo && String(prim.url).match(/\/p\/(MLB\d+)/i);
        if (cat) {
          const cartao = d;
          try { d = (await rede.mlCatalogo(cat[1].toUpperCase())) || {}; } catch (e) { d = {}; }
          // A API não deixou ver o preço (23/12/2026: 403 nos vendedores): vale o do card da página de
          // afiliado, com nome e fotos da API quando vieram. Lista de vendedores vazia não entra aqui.
          if (!d.preco && (d.precoOculto || !d.aberta)) {
            if (cartao.preco) d = { ...d, nome: d.nome || cartao.nome, foto: d.foto || cartao.foto, preco: cartao.preco, precoDe: cartao.precoDe, aberta: true };
            else if (d.precoOculto) { pula(p, 'ml_catalogo_sem_preco', prim); continue; }
          }
        }
        if (d.aberta && !d.preco) { pula(p, 'sem_preco_na_loja', prim); continue; }
        // Shopee: preço e foto oficiais pela API (por loja e item).
        let sh = null;
        if (prim.loja === 'shopee' && rede.shopeeProduto && /^shopee:\d+\.\d+$/.test(prim.chave)) {
          const [lj, it] = prim.chave.slice(7).split('.');
          try { sh = await rede.shopeeProduto(lj, it); } catch (e) { sh = null; }
          if (sh && !lojaConfiavel(sh, cfg)) { pula(p, 'loja_pouco_confiavel', prim); continue; }
        }
        // ML que não deu para conferir (anúncio comum): só post bem novo (30 min).
        const idadePost = p.quando ? t - Date.parse(p.quando) : Infinity;
        if (prim.loja === 'mercadolivre' && !d.preco && idadePost > (cfg.idadeSemConferirMin || 30) * 6e4) { pula(p, 'ml_sem_conferir_antigo', prim); continue; }
        const daLoja = d.preco ? { preco: d.preco, precoDe: d.precoDe, cupom: d.cupom } : (sh ? { preco: sh.preco, menorOpcao: true } : null);
        const pr = conferirPreco(p, daLoja);
        if (!pr.ok) { pula(p, pr.motivo, prim); continue; }
        // O link tem que ser o produto do texto (16/10): nome que não bate ou
        // quantidade diferente ("Kit 3" no post, 1 unidade na loja) não sai.
        if (d.nome && !nomeFraco(nome)) {
          const qp = quantidade(nome), ql = quantidade(d.nome);
          if (!mesmoProduto(nome, d.nome) || (qp > 1 && ql !== qp)) { pula(p, 'produto_diferente_do_post', prim); continue; }
        }
        if (d.nome && nomeFraco(nome)) nome = d.nome;
        if ((mem.recentes || []).includes(primeiraPalavra(nome))) { pula(p, 'parecido_com_recente', prim); continue; }
        if (cat && d.foto) d.foto = await fotoDaGaleria(d, rede);
        let imagem = d.foto || (sh && sh.foto) || await fotoDoPost(rede, p.foto);
        const descartada = !d.foto && !(sh && sh.foto) && !!p.foto && !imagem;
        if (nomeFraco(nome)) { pula(p, 'sem_nome', prim); continue; }
        if (!imagem) { pula(p, descartada ? 'foto_de_outro_grupo' : 'sem_foto', prim); continue; }
        const chamada = await pedirChamada(rede, nome);
        const campos = { ...p, ...(daLoja || deCrivel(p.preco, p.precoAntes) ? {} : { precoAntes: null }), ...pr.campos };
        const proprio = (campos.cupons || []).length > 0 || !!campos.dicaCupom;
        const cupomBanco = proprio ? null : melhorCupom(mem, prim.loja, campos.preco, agora);
        return { acao: 'postar', tipo, chave: prim.chave, fonte: p.id, imagem, link: prim.url, titulo: nome, foto_descartada: descartada, chamada_ia: !!chamada,
          preco_post: p.preco || null, preco_loja: daLoja ? daLoja.preco : null, comCupom: proprio || !!cupomBanco,
          texto: legendaAchado({ ...campos, nome, link: prim.url, chave: prim.chave, chamada, cupomBanco }) };
      }
      const chave = `cupom:${p.cupons.join(',') || prim.chave}`;
      if (mem.produtos[chave]) { pula(p, 'repetido', prim); continue; }
      return { acao: 'postar', tipo, chave, fonte: p.id, imagem: '',
        texto: legendaCupom({ loja: NOME_LOJA[prim.loja] || '', linhasCupom: p.linhasCupom, cupons: p.cupons, link: prim.url }) };
    }
    if (tipo === 'produto' && daShopee) return postShopee(daShopee, rede, melhorCupom(mem, 'shopee', daShopee.preco, agora));
    if (tipo === 'produto' && cfg.amazonTag) {
      const achados = lerAmazonDeals(amazonHtml)
        .filter(a => a.desconto >= cfg.descontoMin && !mem.produtos[`amazon:${a.asin}`] && !proibido(a.nome, lista))
        .sort((a, b) => (mixDe(b.nome, b.preco) - mixDe(a.nome, a.preco)) || (vez(b.nome) - vez(a.nome)) || (b.desconto - a.desconto));
      if (achados.length) {
        const a = achados[0];
        const chamada = await pedirChamada(rede, a.nome);
        const link = `https://www.amazon.com.br/dp/${a.asin}?tag=${encodeURIComponent(cfg.amazonTag)}`;
        const cupomBanco = melhorCupom(mem, 'amazon', a.preco, agora);
        return { acao: 'postar', tipo: 'produto', chave: `amazon:${a.asin}`, fonte: 'amazon/deals', imagem: a.foto || '', link, titulo: a.nome, chamada_ia: !!chamada,
          comCupom: !!cupomBanco,
          texto: legendaAchado({ nome: a.nome, preco: a.preco, precoAntes: a.precoAntes, prime: a.prime, chave: `amazon:${a.asin}`, chamada, cupomBanco,
            link: `https://www.amazon.com.br/dp/${a.asin}?tag=${encodeURIComponent(cfg.amazonTag)}` }) };
      }
    }
  }
  return { acao: 'nada', motivo: 'sem_oferta_convertivel', tentou };
}

// ------------------------------------------------------------ foto em cena (IA)

/**
 * Foto em cena (15/11): nos destaques do dia, a foto da loja (fundo branco) vira uma foto do mesmo
 * produto em uso, em casa, na loja ou na mão, como nos grandes grupos de oferta. Custa uns R$ 0,19
 * por foto (gemini-3.1-flash-lite-image no OpenRouter), por isso só GARIMPO_CENA_POR_DIA (5) por dia,
 * com GARIMPO_CENA_INTERVALO (120) minutos entre uma e outra. Aos 100 membros, o fluxo 05 avisa para
 * ligar em todos. A foto nova só sai se a conferência disser que o produto é o mesmo (marca letra por
 * letra, cor, formato, quantidade); senão sai a foto da loja. Amazon nunca: a regra dela não deixa
 * mexer na foto do produto.
 */
export const MODELO_CENA = 'google/gemini-3.1-flash-lite-image';

export function precoEOffDaLegenda(texto) {
  const t = String(texto || '');
  const por = t.match(/\b[Pp]or R\$ ?([\d.]+(?:,\d{1,2})?)/);
  const off = t.match(/(\d{1,2})% OFF/);
  return { preco: por ? numero(por[1]) : null, off: off ? Number(off[1]) : 0 };
}

/**
 * Dia de foto em cena em tudo (15/11, para o Wellington gravar o grupo): GARIMPO_CENA_TODOS_ATE=AAAA-MM-DD
 * liga a foto em cena em todo post de produto (Amazon continua fora), sem limite nem intervalo, até
 * aquele dia (horário de SP). No dia seguinte volta sozinho ao normal (só os destaques).
 */
export function cenaEmTudo(agora, cfg) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(cfg.cenaTodosAte || '')) && diaSP(agora) <= cfg.cenaTodosAte;
}

/** O post merece foto em cena? TV, celular e eletro grande, desconto de 40% ou mais, ou R$ 300 ou mais. */
export function ehDestaque(r, todos = false) {
  if (!r || r.acao !== 'postar' || r.tipo !== 'produto') return false;
  if (/^amazon:/.test(r.chave || '') || !/^https:\/\//.test(r.imagem || '')) return false;
  if (todos) return true;
  const { preco, off } = precoEOffDaLegenda(r.texto);
  return ehAltoValor(r.titulo) || off >= 40 || (preco || 0) >= 300;
}

/** Ainda cabe foto em cena hoje? Conta tentativas (cada uma custa), até 2 por foto. */
export function podeCena(mem, agora, cfg) {
  if (cenaEmTudo(agora, cfg)) cfg = { ...cfg, cenaPorDia: 150, cenaIntervalo: 0 };
  const n = cfg.cenaPorDia || 0;
  if (!n) return false;
  const dia = diaSP(agora);
  if (!mem.cena || mem.cena.dia !== dia) mem.cena = { dia, feitas: 0, tentativas: 0, ultimo: 0 };
  if (mem.cena.feitas >= n || mem.cena.tentativas >= n * 2) return false;
  return agora.getTime() - (mem.cena.ultimo || 0) >= (cfg.cenaIntervalo || 0) * 6e4;
}

export function pedidoCena(foto, titulo) {
  const texto = `Product: ${String(titulo || '').slice(0, 120)}. Use the product in the attached photo EXACTLY as it is: same shape, colors, logos, labels, `
    + 'screen content style and number of items. Do not add, remove or change any part of the product, do not invent accessories or decorations, '
    + 'and do not add any text, price or watermark. Create a realistic square photo, like taken with a good smartphone by a real person in Brazil '
    + '(natural light, slight depth of field), showing this exact product in the most natural setting for it: in use at home, on display in a store, '
    + 'or held in a hand. Never show a phone, computer or TV screen (unless the product itself is that device) and never show any brand name, logo or product name that is not printed on the product itself. '
    + 'Scene objects are fine in the background, but nothing may touch, cover or sit on top of the product. '
    + 'The product must be the clear hero of the photo, large and in focus.';
  return { model: MODELO_CENA, modalities: ['image', 'text'],
    messages: [{ role: 'user', content: [{ type: 'text', text: texto }, { type: 'image_url', image_url: { url: foto } }] }] };
}

export function imagemDaResposta(r) {
  const m = r && r.choices && r.choices[0] && r.choices[0].message;
  const url = m && m.images && m.images[0] && m.images[0].image_url && m.images[0].image_url.url;
  return typeof url === 'string' && /^data:image\/(png|jpe?g|webp);base64,/.test(url) ? url : null;
}

export function pedidoConferencia(foto, nova, modelo) {
  const texto = 'Imagem 1: foto original do produto, da loja. Imagem 2: foto nova em cena. O produto da imagem 2 é exatamente o mesmo da imagem 1? '
    + 'Confira marca e letras escritas no produto (idênticas, letra por letra), cores, formato e quantidade de itens. '
    + 'Ignore objetos do cenário (móveis, plantas, roupas, objetos de fundo) que claramente não fazem parte do que é vendido. '
    + 'Diga false se o produto mudou, se apareceu algo que parece vir junto com o produto, ou se a imagem 2 for igual à imagem 1 sem cena nenhuma. '
    + 'Responda só JSON: {"igual": true ou false, "motivo": "curto"}';
  return { model: modelo || MODELO_CHAMADA, temperature: 0,
    messages: [{ role: 'user', content: [{ type: 'text', text: texto }, { type: 'image_url', image_url: { url: foto } }, { type: 'image_url', image_url: { url: nova } }] }] };
}

/**
 * A conferência visual sozinha deixou passar "INOOREST" no lugar de "INDOBEST" (teste de 15/11).
 * Por isso também se lê o texto escrito no produto em cada foto, separado, e o código compara
 * (problemaNoTexto).
 */
export function pedidoTextos(url, modelo) {
  const texto = 'Transcreva, letra por letra, exatamente como aparece, todo texto escrito no PRODUTO desta foto (marca, modelo, rótulos; '
    + 'ignore textos do cenário e o que aparece na tela). Não corrija grafia. Responda só JSON: {"textos": ["..."]}';
  return { model: modelo || MODELO_CHAMADA, temperature: 0,
    messages: [{ role: 'user', content: [{ type: 'text', text: texto }, { type: 'image_url', image_url: { url } }] }] };
}

/** As palavras lidas (3 letras ou mais, sem acento, maiúsculas, com repetição); null se a resposta não deu para ler. */
export function textosDaResposta(texto) {
  const t = String(texto || '');
  try {
    const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
    if (!Array.isArray(j.textos)) return null;
    const palavras = j.textos.join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().split(/[^A-Z0-9]+/);
    return palavras.filter(w => w.length >= 3 && /[A-Z]/.test(w));
  } catch (e) { return null; }
}

function distancia(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let ant = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const at = [i];
    for (let j = 1; j <= b.length; j++) at[j] = Math.min(ant[j] + 1, at[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    ant = at;
  }
  return ant[b.length];
}

/**
 * O texto do produto mudou? Texto de propaganda da foto da loja some na cena e tudo bem; o que não
 * pode: (1) palavra com 1 ou 2 letras trocadas (INDOBEST virou INOOREST, 15/11); (2) sumir a marca,
 * que é a palavra que aparece repetida no produto. Leitura que falhou conta como problema.
 */
export function problemaNoTexto(daLoja, daNova) {
  if (!daLoja || !daNova) return 'leitura falhou';
  const loja = new Set(daLoja), nova = new Set(daNova);
  for (const w of nova) {
    if (loja.has(w) || w.length < 4) continue;
    const parecida = [...loja].find(o => o.length >= 4 && distancia(o, w) <= 2);
    if (parecida) return `${parecida} virou ${w}`;
  }
  const conta = {};
  for (const w of daLoja) conta[w] = (conta[w] || 0) + 1;
  const marca = Object.keys(conta).filter(w => conta[w] >= 2 && !nova.has(w));
  return marca.length ? `sumiu ${marca.slice(0, 2).join(', ')}` : null;
}

/**
 * Marca nova na cena (15/11): um fone genérico virou "AirPods Pro", com a tela de um iPhone escrita
 * "AirPods Pro conectado", e as outras conferências deixaram passar. Pergunta direta: a foto nova mostra
 * marca ou nome de produto que não está na foto da loja (inclusive em telas e caixas)? Testado com 7 casos
 * reais: pegou o AirPods e uma bateria com marca no cenário; deixou passar as 5 corretas.
 */
export function pedidoMarcaNova(foto, nova, modelo) {
  const texto = 'Imagem 1: foto original do produto, da loja. Imagem 2: foto nova em cena, feita por IA. '
    + 'Leia todo texto visível nas duas (produto, caixa, embalagem, telas, etiquetas, cenário). '
    + 'A imagem 2 mostra algum NOME DE MARCA ou NOME DE PRODUTO (ex.: AirPods, iPhone, Samsung, Nike) que NÃO aparece na imagem 1? '
    + 'Palavras comuns do cenário (livro, caneca, placa de rua) não contam, só marca ou nome de produto. '
    + 'Responda só JSON: {"marcaNova": true ou false, "qual": "curto"}';
  return { model: modelo || MODELO_CHAMADA, temperature: 0,
    messages: [{ role: 'user', content: [{ type: 'text', text: texto }, { type: 'image_url', image_url: { url: foto } }, { type: 'image_url', image_url: { url: nova } }] }] };
}

/** Só passa com "marcaNova": false com todas as letras; resposta ilegível conta como marca nova. */
export function marcaNovaDaResposta(texto) {
  const t = String(texto || '');
  try { const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); return { nova: j.marcaNova !== false, qual: String(j.qual || '').slice(0, 60) }; }
  catch (e) { return { nova: true, qual: 'resposta ilegível' }; }
}

/** Só true quando a resposta diz true com todas as letras; qualquer outra coisa é false. */
export function conferenciaDaResposta(texto) {
  const t = String(texto || '');
  try { const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); return { igual: j.igual === true, motivo: String(j.motivo || '').slice(0, 120) }; }
  catch (e) { return { igual: false, motivo: 'resposta ilegível' }; }
}

/**
 * Troca a foto do destaque pela foto em cena (campo cena; imagem continua a da loja, para o card do
 * Instagram e o status). Qualquer falha devolve o post como veio.
 */
export async function comFotoEmCena(r, mem, agora, cfg, rede) {
  if (!rede || !rede.fotoEmCena || !rede.confereCena || !ehDestaque(r, cfg.cenaSempre || cenaEmTudo(agora, cfg)) || !podeCena(mem, agora, cfg)) return r;
  const log = [];
  for (let i = 0; i < 2 && podeCena(mem, agora, cfg); i++) {
    mem.cena.tentativas++;
    try {
      const nova = await rede.fotoEmCena(r.imagem, r.titulo);
      if (!nova) { log.push('sem imagem'); continue; }
      const c = await rede.confereCena(r.imagem, nova);
      if (c.igual) { mem.cena.feitas++; mem.cena.ultimo = agora.getTime(); return { ...r, cena: nova, cena_log: log.concat('ok') }; }
      log.push('recusada: ' + c.motivo);
    } catch (e) { log.push('erro'); }
  }
  return { ...r, cena_log: log };
}

/**
 * A foto em cena sai da IA como data:image (1,5 MB). O encurtador guarda e devolve um endereço (15/11):
 * o envio fica leve e o card do Instagram usa a mesma foto. Falhou: segue com a data:image (o WhatsApp aceita).
 */
export async function hospedarCena(r, rede) {
  if (!r || !/^data:image\//.test(r.cena || '') || !rede || !rede.guardarImagem) return r;
  try { const url = await rede.guardarImagem(r.cena); return /^https:\/\//.test(url || '') ? { ...r, cena: url } : r; }
  catch (e) { return r; }
}

// ------------------------------------------------------------ Reel das ofertas do dia (Instagram)

/**
 * Reel automático (15/11, escolha do Wellington): todo dia, a partir de INSTAGRAM_REEL_OFERTAS_HORA (19h),
 * um Reel com as 3 ofertas de maior desconto que saíram com foto em cena no grupo (nunca Amazon). O vídeo
 * é feito no /reel do encurtador. Em passos, uma rodada de 5 min por vez: (1) pede o vídeo e cria o
 * contêiner no Instagram, (2) nas rodadas seguintes confere se a Meta terminou e publica. Até 3 tentativas
 * por dia; com menos de 2 ofertas com foto em cena, não sai Reel naquele dia.
 */
export function ofertasDoReel(mem, dia) {
  const c = mem.cenasDoDia && mem.cenasDoDia.dia === dia ? mem.cenasDoDia.lista || [] : [];
  const vistos = new Set();
  return c.map(x => ({ x, d: dadosDoStatus({ ...x, cena: true }) }))
    .filter(({ d }) => d && d.f && !vistos.has(d.n) && vistos.add(d.n))
    .sort((a, b) => (1 - a.d.por / a.d.de) < (1 - b.d.por / b.d.de) ? 1 : -1)
    // Nome curto (15/11): "Caixa Caixinha De Som Bluetooth Pendrive Fm Sd Portátil 50w Preto Ipx4" não cabia no vídeo nem na legenda.
    .slice(0, 3).map(({ d }) => ({ n: nomeCurto(d.n), de: d.de, por: d.por, f: d.f, l: d.l }));
}

export function linkDoReel(base, segredo, ofertas, v) {
  if (!base || !segredo || !crypto || !Array.isArray(ofertas) || ofertas.length < 2) return null;
  const d = base64url(JSON.stringify({ o: ofertas, v }));
  const a = crypto.createHmac('sha256', String(segredo)).update('reel:' + d).digest('hex').slice(0, 24);
  return `${String(base).replace(/\/+$/, '')}/reel?d=${d}&a=${a}`;
}

export function legendaDoReel(ofertas) {
  return [`\u{1F525} ${ofertas.length} achados que passaram hoje no grupo:`, '',
    ...ofertas.map((o, i) => `${i + 1}. ${o.n}: de R$ ${reaisCurto(o.de)} por R$ ${reaisCurto(o.por)}`), '',
    'Preços vistos hoje nas lojas. Podem mudar a qualquer momento.', '',
    '\u{1F449} O link do grupo grátis de ofertas no WhatsApp está na bio.', '',
    '#publi #ofertas #promocao #achadinhos #descontos'].join('\n');
}

export async function passoDoReel(mem, agora, cfg, http, env) {
  if (!cfg.reelOfertas || !env.META_IG_USER_ID || !env.META_ACCESS_TOKEN) return null;
  const dia = diaSP(agora);
  if (horaSP(agora) < (cfg.reelHora || 19)) return null;
  let st = mem.reelOfertas && mem.reelOfertas.dia === dia ? mem.reelOfertas : { dia, tent: 0 };
  mem.reelOfertas = st;
  if (st.feito || st.tent >= 3) return null;
  const G = 'https://graph.facebook.com/v21.0/', tok = encodeURIComponent(env.META_ACCESS_TOKEN);
  try {
    if (!st.container) {
      const ofertas = ofertasDoReel(mem, dia);
      if (ofertas.length < 2) return { passo: 'poucas_ofertas', n: ofertas.length };
      const v = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' }).format(agora);
      const url = linkDoReel(env.ENCURTADOR_URL, env.ENCURTADOR_SEGREDO, ofertas, v);
      if (!url) return { passo: 'sem_encurtador' };
      st.tent++;
      // Pede o vídeo antes (o encurtador leva uns 20 s para montar e guarda): a Meta baixa pronto.
      const t = await http.httpRequest({ method: 'GET', url, returnFullResponse: true, ignoreHttpStatusErrors: true, encoding: 'arraybuffer', timeout: 170000 });
      if (t.statusCode !== 200) return { passo: 'video_falhou', status: t.statusCode };
      const c = await http.httpRequest({ method: 'POST', url: `${G}${encodeURIComponent(env.META_IG_USER_ID)}/media`, json: true, timeout: 60000,
        body: { media_type: 'REELS', video_url: url, caption: legendaDoReel(ofertas), share_to_feed: true, access_token: env.META_ACCESS_TOKEN } });
      if (!c || !c.id) return { passo: 'conteiner_falhou' };
      st.container = c.id;
      return { passo: 'criou', ofertas: ofertas.length };
    }
    const sc = await http.httpRequest({ method: 'GET', json: true, timeout: 15000, url: `${G}${st.container}?fields=status_code&access_token=${tok}` });
    const status = sc && sc.status_code;
    if (status === 'ERROR' || status === 'EXPIRED') { st.container = null; return { passo: 'meta_recusou' }; }
    if (status !== 'FINISHED') return { passo: 'processando' };
    const r = await http.httpRequest({ method: 'POST', url: `${G}${encodeURIComponent(env.META_IG_USER_ID)}/media_publish`, json: true, timeout: 60000,
      body: { creation_id: st.container, access_token: env.META_ACCESS_TOKEN } });
    if (r && r.id) { st.feito = r.id; return { passo: 'publicou', id: r.id }; }
    return { passo: 'publicar_falhou' };
  } catch (e) { return { passo: 'erro' }; }
}

// ------------------------------------------------------------ carrossel de achados (Instagram)

/**
 * Achados da semana (15/11, grade aprovada pelo Wellington): seg, qua, sex e dom, a partir de
 * INSTAGRAM_ACHADOS_HORA (18h), um carrossel com 3 a 5 ofertas da semana que saíram com foto em cena
 * (nunca Amazon), sem repetir as que já foram em outro carrossel. Tema: "abaixo de R$ 50" se tiver 4 ou mais
 * até R$ 50; senão "abaixo de R$ 100"; senão os maiores descontos ("da semana"). As telas são feitas no
 * /achados do encurtador. Publica em passos, uma rodada de 5 min por vez: (1) pede as telas e cria os
 * itens no Instagram, (2) cria o carrossel quando os itens ficam prontos, (3) publica. Até 3 tentativas.
 */
export const DIAS_ACHADOS = [0, 1, 3, 5];   // dom, seg, qua, sex
const diaDaSemanaSP = (agora) => ({ Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 })[new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short' }).format(agora)];

/** Nome curto e sem invenção: corta no primeiro separador (vírgula, " - ", " para ", " com ") e em 44 letras. */
export function nomeCurto(nome) {
  let n = String(nome || '').replace(/\s+/g, ' ').trim();
  const corte = n.search(/,| - | \| | para | com /i);
  if (corte > 12) n = n.slice(0, corte);
  if (n.length <= 44) return n;
  const p = n.slice(0, 45).split(' '); p.pop();
  return p.join(' ');
}

export function ofertasDosAchados(mem, agora) {
  const limite = agora.getTime() - 7 * 864e5, usados = new Set(mem.achadosUsados || []);
  const vistos = new Set();
  const lista = (mem.cenasSemana || []).filter(x => x && x.quando > limite && !usados.has(x.chave))
    .map(x => ({ x, d: dadosDoStatus({ ...x, cena: true }) }))
    .filter(({ d }) => d && d.f && !vistos.has(d.n) && vistos.add(d.n))
    .map(({ x, d }) => ({ chave: x.chave, n: nomeCurto(d.n), de: d.de, por: d.por, f: d.f, l: d.l,
      v: new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' }).format(new Date(x.quando)), off: 1 - d.por / d.de }));
  const melhores = (l) => [...l].sort((a, b) => b.off - a.off).slice(0, 5).sort((a, b) => a.por - b.por);
  const ate = (v) => lista.filter(o => o.por <= v);
  let t = '', esc;
  if (ate(50).length >= 4) { t = 'abaixo de R$ 50'; esc = melhores(ate(50)); }
  else if (ate(100).length >= 4) { t = 'abaixo de R$ 100'; esc = melhores(ate(100)); }
  else esc = melhores(lista);
  return { t, o: esc.length >= 3 ? esc.map(({ off, ...o }) => o) : [] };
}

export function linksDosAchados(base, segredo, achados) {
  if (!base || !segredo || !crypto || !achados || achados.o.length < 3) return null;
  const d = base64url(JSON.stringify({ t: achados.t, o: achados.o.map(({ chave, ...o }) => o) }));
  const a = crypto.createHmac('sha256', String(segredo)).update('achados:' + d).digest('hex').slice(0, 24);
  const raiz = `${String(base).replace(/\/+$/, '')}/achados?d=${d}&a=${a}&i=`;
  return Array.from({ length: achados.o.length + 2 }, (_, i) => raiz + i);
}

export function legendaDosAchados(achados) {
  const titulo = achados.t ? `${achados.o.length} achados ${achados.t}` : `${achados.o.length} achados da semana`;
  return [`\u{1F525} ${titulo} que passaram no nosso grupo:`, '',
    ...achados.o.map((o, i) => `${i + 1}. ${o.n}: R$ ${reaisCurto(o.por)} (de R$ ${reaisCurto(o.de)}), em ${o.v}`), '',
    'Preços vistos nas lojas nos dias indicados. Podem ter mudado.', '',
    'Qual você levaria? Comenta o número \u{1F447}', '',
    '\u{1F449} O link do grupo grátis de ofertas no WhatsApp está na bio.', '',
    '#publi #achados #achadinhos #ofertas #promocao'].join('\n');
}

export async function passoDosAchados(mem, agora, cfg, http, env) {
  if (!cfg.achados || !env.META_IG_USER_ID || !env.META_ACCESS_TOKEN) return null;
  if (!DIAS_ACHADOS.includes(diaDaSemanaSP(agora)) || horaSP(agora) < (cfg.achadosHora || 18)) return null;
  const dia = diaSP(agora);
  const st = mem.achadosIG && mem.achadosIG.dia === dia ? mem.achadosIG : { dia, tent: 0 };
  mem.achadosIG = st;
  if (st.feito || st.tent >= 3) return null;
  const G = 'https://graph.facebook.com/v21.0/', ig = encodeURIComponent(env.META_IG_USER_ID), tok = env.META_ACCESS_TOKEN;
  const status = async (id) => { const r = await http.httpRequest({ method: 'GET', json: true, timeout: 15000, url: `${G}${id}?fields=status_code&access_token=${encodeURIComponent(tok)}` }); return r && r.status_code; };
  try {
    if (!st.filhos) {
      const ach = ofertasDosAchados(mem, agora);
      if (ach.o.length < 3) return { passo: 'poucas_ofertas', n: ach.o.length };
      const urls = linksDosAchados(env.ENCURTADOR_URL, env.ENCURTADOR_SEGREDO, ach);
      if (!urls) return { passo: 'sem_encurtador' };
      st.tent++;
      // Pede as telas antes (o encurtador monta e guarda): a Meta baixa pronto.
      for (const u of urls) {
        const t = await http.httpRequest({ method: 'GET', url: u, returnFullResponse: true, ignoreHttpStatusErrors: true, encoding: 'arraybuffer', timeout: 60000 });
        if (t.statusCode !== 200) return { passo: 'tela_falhou', status: t.statusCode };
      }
      const filhos = [];
      for (const u of urls) {
        const c = await http.httpRequest({ method: 'POST', url: `${G}${ig}/media`, json: true, timeout: 60000, body: { image_url: u, is_carousel_item: true, access_token: tok } });
        if (!c || !c.id) return { passo: 'item_falhou' };
        filhos.push(c.id);
      }
      st.filhos = filhos; st.legenda = legendaDosAchados(ach); st.chaves = ach.o.map(o => o.chave);
      return { passo: 'itens', n: filhos.length };
    }
    if (!st.container) {
      const sts = [];
      for (const f of st.filhos) sts.push(await status(f));
      if (sts.some(x => x === 'ERROR' || x === 'EXPIRED')) { st.filhos = null; return { passo: 'meta_recusou_item' }; }
      if (sts.some(x => x && x !== 'FINISHED')) return { passo: 'processando_itens' };
      const c = await http.httpRequest({ method: 'POST', url: `${G}${ig}/media`, json: true, timeout: 60000,
        body: { media_type: 'CAROUSEL', children: st.filhos.join(','), caption: st.legenda, access_token: tok } });
      if (!c || !c.id) return { passo: 'carrossel_falhou' };
      st.container = c.id;
      return { passo: 'carrossel' };
    }
    const sc = await status(st.container);
    if (sc === 'ERROR' || sc === 'EXPIRED') { st.container = null; st.filhos = null; return { passo: 'meta_recusou' }; }
    if (sc && sc !== 'FINISHED') return { passo: 'processando' };
    const r = await http.httpRequest({ method: 'POST', url: `${G}${ig}/media_publish`, json: true, timeout: 60000, body: { creation_id: st.container, access_token: tok } });
    if (r && r.id) {
      st.feito = r.id;
      mem.achadosUsados = [...(mem.achadosUsados || []), ...(st.chaves || [])].slice(-60);
      return { passo: 'publicou', id: r.id };
    }
    return { passo: 'publicar_falhou' };
  } catch (e) { return { passo: 'erro' }; }
}

/** A chamada da IA, se houver; qualquer falha vira null (o post sai com a chamada da lista). */
/** A primeira linha da mensagem do rascunho, se for uma chamada em MAIÚSCULA (passa pelas mesmas regras da IA). */
export function chamadaDoRascunho(texto, nome) {
  const l = String(texto || '').split('\n').map(x => x.trim()).find(Boolean) || '';
  const t = l.replace(/[\p{Extended_Pictographic}\uFE0F*_~]/gu, '').trim();
  if (!/\p{Lu}/u.test(t) || t !== t.toUpperCase() || /https?:|R\$/i.test(t)) return null;
  if (nome && t.toUpperCase() === String(nome).trim().toUpperCase()) return null;
  return limparChamada(t, nome);
}

async function pedirChamada(rede, nome) {
  if (!rede || !rede.chamada) return null;
  try { return await rede.chamada(nome); } catch (e) { return null; }
}

/** Conta a categoria e o item caro do dia (mix de categorias, 19/11). Cupom não entra na conta. */
export function anotarMix(mem, { tipo, categoria, caro }) {
  if (tipo === 'cupom' || !categoria) return mem;
  mem.mix = mem.mix || {};
  mem.mix[categoria] = (mem.mix[categoria] || 0) + 1;
  if (caro) mem.caros = (mem.caros || 0) + 1;
  return mem;
}

/** Depois que o gateway confirmou: conta e guarda o produto. */
export function registrarPostado(mem, { chave, tipo, eletronico, categoria, caro }, agora) {
  mem.postados = (mem.postados || 0) + 1;
  anotarMix(mem, { tipo, categoria, caro });
  if (tipo !== 'cupom') mem.semEletronico = eletronico ? 0 : (mem.semEletronico || 0) + 1;
  mem.ultimo = agora.getTime();
  if (tipo === 'cupom') mem.cupons = (mem.cupons || 0) + 1;
  if (chave) mem.produtos[chave] = agora.getTime();
  return mem;
}

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0 Safari/537.36';

/** A rede de verdade dentro do nó Code: http = this.helpers, env = $env. */
export function redeN8n(http, env) {
  let mlToken;   // undefined: ainda não pediu ao fluxo 04 nesta execução
  return {
    abrir: (url) => abrirLink(url, (u) => http.httpRequest({ method: 'GET', url: u, disableFollowRedirect: true,
      returnFullResponse: true, ignoreHttpStatusErrors: true, timeout: 15000, headers: { 'User-Agent': UA } })),
    async shopee(url) {
      const corpo = shopeeCorpo(url, ['grupo']);
      const auth = shopeeAutorizacao(env.SHOPEE_APP_ID, env.SHOPEE_SECRET, corpo);
      let r = await http.httpRequest({ method: 'POST', url: 'https://open-api.affiliate.shopee.com.br/graphql',
        headers: { Authorization: auth, 'Content-Type': 'application/json' }, body: corpo, json: false, timeout: 15000 });
      if (typeof r === 'string') r = JSON.parse(r);
      return (r && r.data && r.data.generateShortLink && r.data.generateShortLink.shortLink) || null;
    },
    async chamada(nome) {
      if (!env.OPENROUTER_API_KEY) return null;
      const r = await http.httpRequest({ method: 'POST', url: 'https://openrouter.ai/api/v1/chat/completions', json: true, timeout: 12000,
        headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}`, 'Content-Type': 'application/json', 'X-Title': 'Ofertas' },
        body: pedidoChamada(nome, env.OPENROUTER_MODELO) });
      const texto = r && r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content;
      return limparChamada(texto, nome);
    },
    async fotoLimpa(url) {
      if (!env.OPENROUTER_API_KEY) return true;
      const r = await http.httpRequest({ method: 'POST', url: 'https://openrouter.ai/api/v1/chat/completions', json: true, timeout: 20000,
        headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}`, 'Content-Type': 'application/json', 'X-Title': 'Ofertas' },
        body: pedidoFoto(url, env.OPENROUTER_MODELO) });
      return fotoLimpaDaResposta(r && r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content);
    },
    async guardarImagem(dados) {
      if (!env.ENCURTADOR_URL || !env.ENCURTADOR_SEGREDO) return null;
      const r = await http.httpRequest({ method: 'POST', url: String(env.ENCURTADOR_URL).replace(/\/+$/, '') + '/api/imagem', json: true, timeout: 30000,
        headers: { Authorization: 'Bearer ' + env.ENCURTADOR_SEGREDO, 'Content-Type': 'application/json' }, body: { dados } });
      return (r && r.url) || null;
    },
    async fotoEmCena(foto, titulo) {
      if (!env.OPENROUTER_API_KEY) return null;
      const r = await http.httpRequest({ method: 'POST', url: 'https://openrouter.ai/api/v1/chat/completions', json: true, timeout: 90000,
        headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}`, 'Content-Type': 'application/json', 'X-Title': 'Ofertas' },
        body: pedidoCena(foto, titulo) });
      return imagemDaResposta(r);
    },
    async confereCena(foto, nova) {
      if (!env.OPENROUTER_API_KEY) return { igual: false, motivo: 'sem chave' };
      const r = await http.httpRequest({ method: 'POST', url: 'https://openrouter.ai/api/v1/chat/completions', json: true, timeout: 45000,
        headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}`, 'Content-Type': 'application/json', 'X-Title': 'Ofertas' },
        body: pedidoConferencia(foto, nova, env.OPENROUTER_MODELO) });
      const ver = conferenciaDaResposta(r && r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content);
      if (!ver.igual) return ver;
      // Marca e rótulos letra por letra (15/11): lê o texto de cada foto separado e compara aqui.
      const ler = async (url) => {
        const x = await http.httpRequest({ method: 'POST', url: 'https://openrouter.ai/api/v1/chat/completions', json: true, timeout: 45000,
          headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}`, 'Content-Type': 'application/json', 'X-Title': 'Ofertas' },
          body: pedidoTextos(url, env.OPENROUTER_MODELO) });
        return textosDaResposta(x && x.choices && x.choices[0] && x.choices[0].message && x.choices[0].message.content);
      };
      const marca = async () => {
        const x = await http.httpRequest({ method: 'POST', url: 'https://openrouter.ai/api/v1/chat/completions', json: true, timeout: 45000,
          headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}`, 'Content-Type': 'application/json', 'X-Title': 'Ofertas' },
          body: pedidoMarcaNova(foto, nova, env.OPENROUTER_MODELO) });
        return marcaNovaDaResposta(x && x.choices && x.choices[0] && x.choices[0].message && x.choices[0].message.content);
      };
      const [a, b, m] = await Promise.all([ler(foto), ler(nova), marca()]);
      const problema = problemaNoTexto(a, b);
      if (problema) return { igual: false, motivo: 'texto do produto: ' + problema };
      return m.nova ? { igual: false, motivo: 'marca nova na foto: ' + m.qual } : ver;
    },
    async textosDaFoto(url) {
      if (!env.OPENROUTER_API_KEY) return null;
      const r = await http.httpRequest({ method: 'POST', url: 'https://openrouter.ai/api/v1/chat/completions', json: true, timeout: 45000,
        headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}`, 'Content-Type': 'application/json', 'X-Title': 'Ofertas' },
        body: pedidoTextos(url, env.OPENROUTER_MODELO) });
      return textosDaResposta(r && r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content);
    },
    async mesmoProdutoFoto(a, b) {
      if (!env.OPENROUTER_API_KEY) return { igual: false, motivo: 'sem chave' };
      const r = await http.httpRequest({ method: 'POST', url: 'https://openrouter.ai/api/v1/chat/completions', json: true, timeout: 45000,
        headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}`, 'Content-Type': 'application/json', 'X-Title': 'Ofertas' },
        body: pedidoMesmoProduto(a, b, env.OPENROUTER_MODELO) });
      return conferenciaDaResposta(r && r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content);
    },
    async escolherFoto(urls) {
      if (!env.OPENROUTER_API_KEY || !urls.length) return 0;
      const r = await http.httpRequest({ method: 'POST', url: 'https://openrouter.ai/api/v1/chat/completions', json: true, timeout: 25000,
        headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}`, 'Content-Type': 'application/json', 'X-Title': 'Ofertas' },
        body: pedidoGaleria(urls, env.OPENROUTER_MODELO) });
      return escolhaDaGaleria(r && r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content, urls.length);
    },
    async shopeeProduto(loja, item) {
      if (!/^\d+$/.test(String(loja)) || !/^\d+$/.test(String(item))) return null;
      const corpo = JSON.stringify({ query: `{productOfferV2(shopId:${loja},itemId:${item}){nodes{productName priceMin priceDiscountRate commissionRate imageUrl productLink offerLink ratingStar sales shopName shopType}}}` });
      const auth = shopeeAutorizacao(env.SHOPEE_APP_ID, env.SHOPEE_SECRET, corpo);
      const r = await http.httpRequest({ method: 'POST', url: 'https://open-api.affiliate.shopee.com.br/graphql',
        headers: { Authorization: auth, 'Content-Type': 'application/json' }, body: corpo, json: false, timeout: 15000 });
      return lerOfertasShopee(r)[0] || null;
    },
    async shopeeBusca(nome) {
      const corpo = JSON.stringify({ query: `{productOfferV2(keyword:${JSON.stringify(String(nome).slice(0, 80))},limit:10){nodes{productName priceMin priceDiscountRate commissionRate imageUrl productLink offerLink ratingStar sales shopName shopType}}}` });
      const auth = shopeeAutorizacao(env.SHOPEE_APP_ID, env.SHOPEE_SECRET, corpo);
      const r = await http.httpRequest({ method: 'POST', url: 'https://open-api.affiliate.shopee.com.br/graphql',
        headers: { Authorization: auth, 'Content-Type': 'application/json' }, body: corpo, json: false, timeout: 15000 });
      return lerOfertasShopee(r);
    },
    async shopeeOfertas() {
      const corpo = JSON.stringify({ query: `{productOfferV2(page:${1 + Math.floor(Math.random() * 3)},limit:50,sortType:2){nodes{productName priceMin priceDiscountRate commissionRate imageUrl productLink offerLink ratingStar sales shopName shopType}}}` });
      const auth = shopeeAutorizacao(env.SHOPEE_APP_ID, env.SHOPEE_SECRET, corpo);
      const r = await http.httpRequest({ method: 'POST', url: 'https://open-api.affiliate.shopee.com.br/graphql',
        headers: { Authorization: auth, 'Content-Type': 'application/json' }, body: corpo, json: false, timeout: 20000 });
      return lerOfertasShopee(r);
    },
    async mlCatalogo(id) {
      if (!env.ML_SECRET || !/^MLB\d+$/.test(String(id))) return null;
      if (mlToken === undefined) {
        mlToken = null;
        try {
          const t = await http.httpRequest({ method: 'GET', url: env.ML_TOKEN_URL || 'https://n8n-production-4226.up.railway.app/webhook/ml-token',
            headers: { 'x-chave': crypto.createHash('sha256').update('ml-token:' + env.ML_SECRET).digest('hex') }, json: true, timeout: 10000 });
          mlToken = (t && t.token) || null;
        } catch (e) { mlToken = null; }
      }
      if (!mlToken) return null;
      const api = async (p, naoTem = null) => {
        const r = await http.httpRequest({ method: 'GET', url: 'https://api.mercadolibre.com' + p, json: false, returnFullResponse: true,
          ignoreHttpStatusErrors: true, timeout: 15000, headers: { Authorization: `Bearer ${mlToken}`, Accept: 'application/json' } });
        if (r.statusCode === 404) return naoTem;
        if (r.statusCode !== 200) return null;
        return typeof r.body === 'string' ? JSON.parse(r.body) : r.body;
      };
      const prod = await api(`/products/${id}`);
      if (!prod) return null;
      if (prod.buy_box_winner && prod.buy_box_winner.price) return lerProdutoML(prod, []);
      // Recusa, erro ou queda: null, "não deu para ver os vendedores". 404: o produto não tem vendedor, não posta.
      let lista = null;
      try { lista = await api(`/products/${id}/items?limit=20`, { results: [] }); } catch (e) { lista = null; }
      return lerProdutoML(prod, lista && Array.isArray(lista.results) ? lista.results : null);
    },
    /** Quantos participantes o grupo tem (Z-API light-group-metadata, conferido em 17/10). */
    async membrosDoGrupo(grupo) {
      if (!env.ZAPI_BASE_URL || !env.ZAPI_INSTANCE_ID || !env.ZAPI_INSTANCE_TOKEN) return null;
      const raiz = `${String(env.ZAPI_BASE_URL).replace(/\/+$/, '')}/instances/${env.ZAPI_INSTANCE_ID}/token/${env.ZAPI_INSTANCE_TOKEN}`;
      const r = await http.httpRequest({ method: 'GET', url: `${raiz}/light-group-metadata/${encodeURIComponent(grupo)}`, json: true, timeout: 15000,
        headers: env.ZAPI_CLIENT_TOKEN ? { 'client-token': env.ZAPI_CLIENT_TOKEN } : {} });
      return r && Array.isArray(r.participants) ? r.participants.map(x => (x && (x.phone || x.lid)) || JSON.stringify(x)) : null;
    },
    /** Contadores do encurtador (acumulados): cliques no convite por origem e nos links. */
    async cliques() {
      if (!env.ENCURTADOR_URL || !env.ENCURTADOR_SEGREDO) return null;
      return http.httpRequest({ method: 'GET', url: String(env.ENCURTADOR_URL).replace(/\/+$/, '') + '/api/cliques', json: true, timeout: 10000,
        headers: { Authorization: 'Bearer ' + env.ENCURTADOR_SEGREDO } });
    },
    /** Vendas da Shopee entre ini e fim (segundos), até 5 páginas de 500: a lista crua (com purchaseTime). */
    async shopeeVendas(ini, fim) {
      if (!env.SHOPEE_APP_ID || !env.SHOPEE_SECRET) return null;
      const nodes = [];
      let scroll = '';
      for (let i = 0; i < 5; i++) {
        const corpo = JSON.stringify({ query: `{conversionReport(purchaseTimeStart:${ini},purchaseTimeEnd:${fim},limit:500${scroll ? `,scrollId:${JSON.stringify(scroll)}` : ''}){nodes{purchaseTime totalCommission estimatedTotalCommission orders{items{actualAmount}}} pageInfo{hasNextPage scrollId}}}` });
        const auth = shopeeAutorizacao(env.SHOPEE_APP_ID, env.SHOPEE_SECRET, corpo);
        let r = await http.httpRequest({ method: 'POST', url: 'https://open-api.affiliate.shopee.com.br/graphql',
          headers: { Authorization: auth, 'Content-Type': 'application/json' }, body: corpo, json: false, timeout: 20000 });
        if (typeof r === 'string') r = JSON.parse(r);
        const c = r && r.data && r.data.conversionReport;
        if (!c) return null;
        nodes.push(...(c.nodes || []));
        if (!c.pageInfo || !c.pageInfo.hasNextPage || !c.pageInfo.scrollId) break;
        scroll = c.pageInfo.scrollId;
      }
      return nodes;   // coletarPainel separa em ontem, 7 dias e mês (vendasPorPeriodo)
    },
    async storyInstagram(imagem) {
      const p = pedidosStoryIG(env.META_IG_USER_ID, env.META_ACCESS_TOKEN, imagem);
      if (!p) return null;
      const c = await http.httpRequest({ method: 'POST', url: p.criar.url, body: p.criar.body, json: true, timeout: 60000 });
      if (!c || !c.id) return null;
      // A Meta baixa a imagem antes de publicar: espera o contêiner ficar pronto (até ~30s).
      for (let i = 0; i < 6; i++) {
        const st = await http.httpRequest({ method: 'GET', json: true, timeout: 15000,
          url: `https://graph.facebook.com/v21.0/${c.id}?fields=status_code&access_token=${encodeURIComponent(env.META_ACCESS_TOKEN)}` });
        if (!st || st.status_code === 'FINISHED') break;
        if (st.status_code === 'ERROR') return null;
        if (typeof setTimeout === 'function') await new Promise(r => setTimeout(r, 5000));
      }
      const pub = p.publicar(c.id);
      const r = await http.httpRequest({ method: 'POST', url: pub.url, body: pub.body, json: true, timeout: 60000 });
      return (r && r.id) || null;
    },
    async pagina(url) {
      const r = await http.httpRequest({ method: 'GET', url, returnFullResponse: true, ignoreHttpStatusErrors: true, json: false,
        timeout: 20000, headers: { 'User-Agent': UA, 'Accept-Language': 'pt-BR,pt;q=0.9' } });
      return r && r.statusCode === 200 && typeof r.body === 'string' ? r.body : '';
    },
  };
}
