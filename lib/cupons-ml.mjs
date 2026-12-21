// Cupons do Mercado Livre (24/11/2026). O número do robô segue o canal "Afiliados e Criadores Mercado Livre", que manda
// os cupons do dia no formato:
//   🎟️ QUEROCUPONS30 👉 30% OFF
//   Variados | Compra mínima: R$1 | Desconto máx: R$500
//   🔗 https://bit.ly/...
//   > Válidos até 20.12, ou enquanto durarem os estoques, em produtos elegíveis.
// O fluxo 09 junta os cupons ainda válidos, escolhe os melhores e posta UMA vez por dia na comunidade, com o link
// trocado pelo seu (matt_word e matt_tool). Cupom que saiu nos últimos dias não repete; vencido nunca sai.

// No nó Code do n8n URL não é global: vem do require('url').
let urlModC = null; try { urlModC = require('url'); } catch (e) { urlModC = null; }
const URLM = typeof URL !== 'undefined' ? URL : (urlModC && urlModC.URL);

const diaC = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(ms));
const limpaLinha = (l) => String(l || '').replace(/[*_~`]/g, '').replace(/^\s*>\s*/, '').trim();
const reaisNum = (t) => { const n = Number(String(t).replace(/\./g, '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; };
const CABECA = /^(?:🎟️|🎟|🎫)?\s*([A-Z0-9]{4,24})\s*👉\s*(.+)$/u;
const LINK = /https?:\/\/[^\s<>"')]+/;

/** A data (AAAA-MM-DD) até quando vale, lida do texto; sem data, vale só no dia do post. */
export function validadeDe(texto, postMs) {
  const t = String(texto || '').toLowerCase();
  const dia = diaC(postMs), ano = Number(dia.slice(0, 4)), mes = Number(dia.slice(5, 7));
  const data = (d, m) => `${m < mes - 6 ? ano + 1 : ano}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  let m = t.match(/at[eé]\s+(?:o\s+dia\s+)?(\d{1,2})[./](\d{1,2})/);
  if (m) return data(Number(m[1]), Number(m[2]));
  m = t.match(/somente\s+em\s+(\d{1,2})[./](\d{1,2})/);
  if (m) return data(Number(m[1]), Number(m[2]));
  return dia;
}

/** Os cupons de um post do canal. Linha de cabeçalho "CÓDIGO 👉 desconto", depois mínimo, máximo, categoria e link. */
export function lerCuponsML(texto, postMs) {
  const linhas = String(texto || '').split('\n').map(limpaLinha);
  const validadeGeral = validadeDe(linhas.filter(l => /v[aá]lid/i.test(l)).join(' '), postMs);
  const comLink = linhas.filter(l => LINK.test(l));
  const linkGeral = comLink.length ? comLink[comLink.length - 1].match(LINK)[0] : null;
  const cupons = [];
  let atual = null;
  for (const l of linhas) {
    const c = l.match(CABECA);
    if (c) {
      const valor = c[2].trim();
      const pct = Number((valor.match(/(\d{1,2})\s*%/) || [])[1]) || null;
      const reais = pct ? null : reaisNum((valor.match(/R\$\s*([\d.,]+)/) || [])[1]);
      if (!pct && !reais) { atual = null; continue; }
      atual = { codigo: c[1], pct, reais, minimo: null, maximo: null, categoria: null, link: null, ate: null };
      cupons.push(atual);
      continue;
    }
    if (!l) { atual = null; continue; }
    if (!atual) continue;
    const min = l.match(/compra\s+m[ií]n(?:ima|\.)?\s*:?\s*R\$\s*([\d.,]+)/i) || l.match(/a\s+partir\s+de\s+R\$\s*([\d.,]+)/i);
    if (min) atual.minimo = reaisNum(min[1]);
    const max = l.match(/desconto\s+m[aá]x(?:imo|\.)?\s*:?\s*R\$\s*([\d.,]+)/i);
    if (max) atual.maximo = reaisNum(max[1]);
    const lk = l.match(LINK);
    if (lk) atual.link = lk[0];
    if (/v[aá]lid/i.test(l)) atual.ate = validadeDe(l, postMs);
    // Categoria: o primeiro pedaço curto, sem número ("Tecnologia", "Acessórios para veículos"); "Variados" não conta.
    const pedaco = l.split('|')[0].trim();
    if (!min && !max && !lk && !/v[aá]lid|\d/i.test(pedaco) && pedaco.length <= 40 && !atual.categoria && !/^variad/i.test(pedaco)) atual.categoria = pedaco;
  }
  return cupons.map(c => ({ ...c, ate: c.ate || validadeGeral, link: c.link || linkGeral }));
}

/** Link do ML com a SUA etiqueta: tira a de quem divulgou (matt_*), utm_* e glk. Fora do ML: null. */
export function linkMLComEtiqueta(url, etiqueta, tool) {
  let u; try { u = new URLM(url); } catch { return null; }
  if (!/(^|\.)mercadolivre\.com\.br$/i.test(u.hostname) || !etiqueta || !tool) return null;
  for (const k of [...u.searchParams.keys()]) if (/^(matt_\w+|utm_\w+|glk|tracking_id)$/i.test(k)) u.searchParams.delete(k);
  u.searchParams.set('matt_word', String(etiqueta).trim());
  u.searchParams.set('matt_tool', String(tool).trim());
  u.hash = '';
  return u.toString();
}

/** Loja oficial pelo link (/loja/principia vira "Principia"). */
export function lojaDoLink(url) {
  const m = String(url || '').match(/mercadolivre\.com\.br\/loja\/([a-z0-9-]{2,40})/i);
  return m ? m[1].split('-').map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ') : null;
}

/**
 * Os cupons para postar hoje: ainda válidos, sem repetir os que saíram nos últimos `diasSemRepetir` dias, os gerais
 * primeiro (sem categoria nem loja), os que vencem hoje na frente, depois o maior desconto. No máximo `max`.
 */
export function escolherCupons(posts, agoraMs, mem, { max = 5, diasSemRepetir = 5 } = {}) {
  const hoje = diaC(agoraMs);
  const recentes = mem.cuponsPostados || {};
  const limite = diaC(agoraMs - diasSemRepetir * 864e5);
  const vistos = new Set();
  const todos = [];
  for (const p of [...(posts || [])].sort((a, b) => Date.parse(b.quando) - Date.parse(a.quando))) {
    for (const c of lerCuponsML(p.texto, Date.parse(p.quando) || agoraMs)) {
      if (vistos.has(c.codigo) || c.ate < hoje) continue;
      if (recentes[c.codigo] && recentes[c.codigo] > limite) continue;
      vistos.add(c.codigo);
      todos.push(c);
    }
  }
  // Geral (sem categoria) vale mais; o que vence hoje passa na frente (amanhã já não serve); depois o maior desconto.
  const nota = (c) => (c.categoria ? 0 : 100) + (c.ate === hoje ? 50 : 0) + (c.pct || Math.min(30, (c.reais || 0) / 20));
  return todos.sort((a, b) => nota(b) - nota(a) || (a.minimo || 0) - (b.minimo || 0)).slice(0, max);
}

const rs = (v) => `R$${Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}`;
const ddmmC = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** O texto do post. `links` = { codigo: link com a sua etiqueta }. */
export function textoCupons(cupons, agoraMs, links = {}) {
  const hoje = diaC(agoraMs);
  const linhas = ['🎟️ *CUPONS DO MERCADO LIVRE*', ''];
  // Junta os cupons do mesmo link (na ordem em que o link aparece), para o link sair uma vez só.
  const ordem = [];
  for (const c of cupons) if (!ordem.includes(links[c.codigo] || c.codigo)) ordem.push(links[c.codigo] || c.codigo);
  cupons = ordem.flatMap(k => cupons.filter(c => (links[c.codigo] || c.codigo) === k));
  cupons.forEach((c, i) => {
    const valor = c.pct ? `${c.pct}% OFF` : `${rs(c.reais)} OFF`;
    const onde = c.loja ? ` na loja oficial ${c.loja}` : c.categoria ? ` em ${c.categoria}` : '';
    const min = !c.minimo || c.minimo <= 1 ? 'sem compra mínima' : `acima de ${rs(c.minimo)}`;
    const max = c.maximo ? ` (desconto até ${rs(c.maximo)})` : '';
    const ate = c.ate === hoje ? ', só hoje' : `, até ${ddmmC(c.ate)}`;
    linhas.push(`*${c.codigo}*: ${valor}${onde}, ${min}${max}${ate}`);
    // Cupons seguidos com o mesmo link: o link sai uma vez só, depois do último deles.
    const prox = cupons[i + 1];
    if (links[c.codigo] && !(prox && links[prox.codigo] === links[c.codigo])) linhas.push(`👉 ${links[c.codigo]}`, '');
  });
  if (linhas[linhas.length - 1] !== '') linhas.push('');
  linhas.push('_Em produtos elegíveis, enquanto durarem os estoques. Use o código no carrinho._');
  return linhas.join('\n');
}

/** Hora de postar? Uma vez por dia, a partir de `hora`:`minuto` (11h30), até as 21h. */
export function horaDosCupons(mem, agoraMs, hora = 11, minuto = 30) {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(agoraMs));
  const [h, m] = f.split(':').map(Number);
  return h * 60 + m >= hora * 60 + minuto && h < 21 && mem.cuponsDia !== diaC(agoraMs);
}

/** Depois de postar: guarda o dia e os códigos (30 dias). */
export function anotarCupons(mem, codigos, agoraMs) {
  const hoje = diaC(agoraMs), limite = diaC(agoraMs - 30 * 864e5);
  mem.cuponsDia = hoje;
  mem.cuponsPostados = Object.fromEntries([...Object.entries(mem.cuponsPostados || {}).filter(([, d]) => d > limite), ...codigos.map(c => [c, hoje])]);
  return mem;
}

// ---- Página de cupons do site (21/12/2026) ----
// Além do canal oficial de afiliados, os canais públicos de cupons do Telegram (os mesmos do garimpo, GARIMPO_CANAIS)
// postam códigos do Mercado Livre em dois formatos:
//   "🎟 15% OFF acima de R$200, limite R$80: CODIGO" com "Lista: https://meli.la/..." embaixo
//   "▪ 15% OFF em compras acima de R$200, Limitado a R$80", depois "🎯 Usem o cupom: CODIGO" e "🛒 https://meli.la/..."
// Post de produto ("Achado Mercado Livre ... Cupom: CODIGO") não diz o desconto do código: fica de fora, porque a
// página só mostra cupom com desconto e regra escritos. Sem data no texto, o cupom vale só no dia em que foi visto.

const DESCONTO_TG = /(\d{1,2})\s*%\s*OFF|R\$\s*([\d.,]+)\s*OFF/i;
const NAO_E_CODIGO_TG = new Set(['OFF', 'PIX', 'FULL', 'FRETE', 'GRATIS', 'CUPOM', 'CUPONS', 'LINK', 'APP', 'MELI', 'HOJE', 'LISTA', 'NATAL', 'LOJA']);
const codigoBom = (c) => /^[A-Z0-9]{4,24}$/.test(c) && /[A-Z]/.test(c) && !NAO_E_CODIGO_TG.has(c);
// Linha de categoria: curta, sem número nem link, e não é chamada ("🔥 Cupons Mercado Livre") nem instrução.
const ehCategoria = (l) => l.length >= 3 && l.length <= 40 && !/\d|https?:/i.test(l)
  && !/cupo|mercado\s*livre|\boff\b|clique|tutorial|v[aá]lid|resgat|lista|confira|aproveit|corre|use|usem/i.test(l);
const semEnfeite = (l) => l.replace(/^[^\p{L}\p{N}]+/u, '').trim();
// "Múltiplas Categorias", "Variados", "Todo o site": vale para o site todo, não é categoria.
const categoriaGeral = (c) => /m[uú]ltipl|variad|\btod[ao]s?\b|geral/i.test(c);
// "CASA E CONSTRUÇÃO" vira "Casa e Construção".
const nomeBonito = (c) => c === c.toUpperCase()
  ? c.toLowerCase().split(' ').map((w, i) => (i && /^(e|de|da|do|das|dos|em)$/.test(w)) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
  : c;
// O link do post do Telegram NÃO vai para a página: o meli.la dos canais abre a vitrine de afiliado do próprio canal
// (/social/nome-do-canal, conferido em 21/12/2026). Da página, o cupom do Telegram sai só com código e regras.

/** Os cupons do Mercado Livre de um post de canal do Telegram, no mesmo formato de lerCuponsML. */
export function lerCuponsTelegram(texto, postMs) {
  const t = String(texto || '');
  if (!/mercado\s*livre|mercadolivre|meli\.la/i.test(t)) return [];
  const linhas = t.split('\n').map(limpaLinha);
  const validade = validadeDe(linhas.filter(l => /v[aá]lid\w*\s+(?:at[eé]|somente)/i.test(l)).join(' '), postMs);
  // "Válido em Entregas Full" vale para os cupons do post que não dizem outra coisa.
  const obsGeral = (t.match(/v[aá]lido\s+(?:s[oó]\s+)?(?:em|para|nas?|nos?)\s+([^,.:\n]{3,40})/i) || [])[1] || null;
  const cupons = [];
  let atual = null, categoria = null;
  for (const l of linhas) {
    if (!l) { atual = null; continue; }
    const d = l.match(DESCONTO_TG);
    if (d) {
      const pct = d[1] ? Number(d[1]) : null;
      const reais = pct ? null : reaisNum(d[2]);
      if (!pct && !reais) { atual = null; continue; }
      const min = l.match(/acima\s+de\s+R\$\s*([\d.,]+)/i) || l.match(/m[ií]nim[ao]\s*:?\s*(?:de\s+)?R\$\s*([\d.,]+)/i) || l.match(/a\s+partir\s+de\s+R\$\s*([\d.,]+)/i);
      const max = l.match(/limit(?:e|ado\s+a)\s*:?\s*(?:de\s+)?R\$\s*([\d.,]+)/i) || l.match(/m[aá]x(?:imo|\.)?\s*:?\s*(?:de\s+)?R\$\s*([\d.,]+)/i);
      // Categoria na própria linha: "15% OFF em CASA E CONSTRUÇÃO, limite de R$80".
      const naLinha = (l.match(/OFF\s+(?:em|no|na|nos|nas)\s+(?!compras)([^,]{3,40}?)\s*(?:,|$)/i) || [])[1];
      const cat = naLinha || categoria;
      atual = { codigo: null, pct, reais, minimo: min ? reaisNum(min[1]) : null, maximo: max ? reaisNum(max[1]) : null,
        categoria: cat && !categoriaGeral(cat) ? nomeBonito(cat.trim()) : null, link: null, ate: validade,
        obs: /meli\s*\+/i.test(l) ? 'só para assinantes Meli+' : null };
      categoria = null;
      cupons.push(atual);
      const fim = l.match(/:\s*([A-Z0-9]{4,24})\s*$/);
      if (fim && codigoBom(fim[1])) atual.codigo = fim[1];
      continue;
    }
    if (atual && !atual.codigo) {
      const c = l.match(/cupom\W*([A-Za-z0-9]{4,24})\b/i);
      if (c && codigoBom(c[1])) { atual.codigo = c[1]; if (/meli\s*\+/i.test(l)) atual.obs = 'só para assinantes Meli+'; continue; }
    }
    if (LINK.test(l)) continue;
    if (!atual && ehCategoria(semEnfeite(l))) categoria = semEnfeite(l);
  }
  return cupons.filter(c => c.codigo).map(c => ({ ...c, link: null, obs: c.obs || (obsGeral ? `vale em ${obsGeral.trim()}` : null) }));
}

/**
 * A lista da página: os cupons do canal oficial (posts do encurtador, tipo cupom) e os dos canais do Telegram
 * ({ texto, quando }), sem repetir o código. Para o mesmo código, valem as regras do canal oficial; "visto" é a última
 * vez que o código apareceu. Só cupom ainda válido; do Telegram, só post das últimas `horas`.
 */
export function juntarCupons(oficiais, telegram, agoraMs, { max = 30, horas = 24 } = {}) {
  const hoje = diaC(agoraMs);
  const porCodigo = new Map();
  const iso = (ms) => new Date(ms).toISOString();
  const poe = (c, fonte, ms) => {
    if (!c.codigo || !c.ate || c.ate < hoje) return;
    const ja = porCodigo.get(c.codigo);
    if (!ja) { porCodigo.set(c.codigo, { ...c, fonte, visto: iso(ms) }); return; }
    const visto = Date.parse(ja.visto) > ms ? ja.visto : iso(ms);
    if (fonte === 'oficial' && ja.fonte !== 'oficial') { porCodigo.set(c.codigo, { ...c, fonte, visto }); return; }
    ja.visto = visto;
    if (c.ate > ja.ate) ja.ate = c.ate;
    // Mesmo código em dois canais: o que um não disse, o outro completa (compra mínima, limite, categoria, link).
    if (fonte === ja.fonte) for (const k of ['minimo', 'maximo', 'categoria', 'obs', 'link']) if (ja[k] == null && c[k] != null) ja[k] = c[k];
  };
  for (const p of oficiais || []) {
    const ms = Date.parse(p.quando) || agoraMs;
    for (const c of lerCuponsML(p.texto, ms)) poe({ ...c, obs: null }, 'oficial', ms);
  }
  const limite = agoraMs - horas * 36e5;
  for (const p of telegram || []) {
    const ms = Date.parse(p.quando);
    if (!ms || ms < limite || ms > agoraMs + 5 * 60e3) continue;
    for (const c of lerCuponsTelegram(p.texto, ms)) poe(c, 'telegram', ms);
  }
  // Geral (sem categoria) primeiro, depois o maior desconto; empate: a menor compra mínima.
  const nota = (c) => (c.categoria ? 0 : 100) + (c.pct || Math.min(30, (c.reais || 0) / 20));
  return [...porCodigo.values()].sort((a, b) => nota(b) - nota(a) || (a.minimo || 0) - (b.minimo || 0)).slice(0, max);
}

const rsSite = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}`;

/** O cupom como a página mostra: textos prontos e o link (já com a sua etiqueta, ou null). */
export function cupomParaSite(c, link) {
  // Sem a compra mínima escrita no post, a página não diz que não tem: diz que não foi informada.
  const regras = [c.minimo == null ? 'compra mínima não informada' : c.minimo <= 1 ? 'sem compra mínima' : `em compras acima de ${rsSite(c.minimo)}`];
  if (c.maximo) regras.push(`desconto de até ${rsSite(c.maximo)}`);
  return {
    codigo: c.codigo,
    desconto: c.pct ? `${c.pct}% OFF` : `${rsSite(c.reais)} OFF`,
    condicao: regras.join(', '),
    categoria: c.categoria || null,
    obs: c.obs || null,
    ate: c.ate,
    visto: c.visto,
    fonte: c.fonte,
    link: link || null,
  };
}

/**
 * Os posts da página pública de um canal do Telegram (t.me/s/CANAL): { quando, texto }. Versão curta do lerCanalTelegram
 * de lib/ofertas.mjs, só com o que a página de cupons precisa: assim o nó do fluxo 10 não carrega a biblioteca do garimpo.
 */
export function postsDoTelegram(html) {
  return String(html || '').split('tgme_widget_message_wrap').slice(1).map(x => {
    const quando = (x.match(/<time datetime="([^"]+)"/) || [])[1] || null;
    const th = (x.match(/<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/) || [])[1] || '';
    const texto = th.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')
      .replace(/&#036;/g, '$').replace(/&#33;/g, '!').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).trim();
    return { quando, texto };
  }).filter(p => p.quando && p.texto);
}
