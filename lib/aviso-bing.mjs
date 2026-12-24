// Aviso ao Bing (fluxo 13, 24/12/2026): conta aos buscadores que usam o IndexNow (Bing, Yandex, Naver, Seznam, Yep; o
// Google não usa) cada página nova, alterada ou retirada do Tem Descontos e do IA Novidades, sem ninguém pedir.
//
// Como sabe o que mudou: lê o mapa de cada site no ar, compara com o que guardou da última vez e avisa só a diferença.
//
// Regras do protocolo (indexnow.org/documentation e indexnow.org/faq, lidas em 24/12/2026):
// - a posse do site se prova com um arquivo de texto na raiz, {chave}.txt, com a chave dentro;
// - só página que mudou de verdade; o que mudou antes de o aviso existir vai pelo mapa do site, não por aqui;
// - 200 é recebido; 202, recebido com a chave ainda por conferir; 403, chave não achada; 429, pedidos demais.
//
// Só 200 vale como avisado. Em 24/12/2026 o primeiro lote do Tem Descontos (6 páginas) voltou 202 e não apareceu na
// lista do Bing Webmaster; o seguinte (2 páginas, 200) apareceu. Então 202 conta como falha: a hora seguinte manda de novo.
//
// A chave não é senha: o arquivo dela fica aberto no site, e com ela só dá para avisar de página do próprio site. Para
// trocar: arquivo novo em public/ do site, chave nova aqui, publicar o site e só depois o fluxo.

export const SITES_AVISO = [
  { nome: 'Tem Descontos', host: 'www.temdescontos.com.br', mapa: '/sitemap.xml', chave: 'temdescontos-itgljttnfjenlfpcgzhi' },
  { nome: 'IA Novidades', host: 'ianovidades.com.br', mapa: '/sitemap-index.xml', chave: 'ianovidades-jvhldtwcyqmatfimelly' },
];

/** O dia em que o aviso começou. */
export const AVISO_DESDE = '2026-12-24';

/** Falhas seguidas (uma por hora) até avisar no celular: um dia inteiro sem conseguir. */
export const FALHAS_PARA_AVISAR = 24;

/**
 * Lê um mapa do site: { paginas: { caminho: data }, filhos: [caminhos de outros mapas] }. Só entra endereço do próprio
 * site. Página de erro ou resposta cortada no meio devolve null.
 */
export function lerMapa(xml, host) {
  const t = String(xml || '').trim();
  const raiz = 'https://' + host;
  const caminho = (bloco) => {
    const m = bloco.match(/<loc>\s*([^<\s]+)\s*<\/loc>/);
    const u = m ? m[1].replace(/&amp;/g, '&') : '';
    return u === raiz ? '/' : u.startsWith(raiz + '/') ? u.slice(raiz.length) : null;
  };
  if (/<sitemapindex[\s>]/.test(t) && t.endsWith('</sitemapindex>')) {
    return { paginas: {}, filhos: [...t.matchAll(/<sitemap>([\s\S]*?)<\/sitemap>/g)].map((m) => caminho(m[1])).filter(Boolean) };
  }
  if (!/<urlset[\s>]/.test(t) || !t.endsWith('</urlset>')) return null;
  const paginas = {};
  for (const m of t.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const c = caminho(m[1]);
    const d = m[1].match(/<lastmod>\s*(\d{4}-\d{2}-\d{2})/);
    if (c) paginas[c] = d ? d[1] : '';
  }
  return { paginas, filhos: [] };
}

/**
 * Na primeira vez, só página com data a partir do começo do aviso, e nunca mais de 2 dias para trás: se a memória se
 * perder um dia, o fluxo não manda o site inteiro de novo.
 */
export function corteDoAviso(agoraMs, desde = AVISO_DESDE) {
  const doisDias = new Date(agoraMs - 2 * 864e5).toISOString().slice(0, 10);
  return doisDias > desde ? doisDias : desde;
}

/**
 * Os caminhos a avisar. `antes` é a lista guardada da última vez, ou null na primeira. Avisa página nova, página com
 * data mais nova que a guardada e página que saiu do mapa (retirada ou com noindex: o buscador precisa saber também).
 */
export function mudancasDoMapa(antes, agora, corte) {
  const lista = [];
  for (const [c, d] of Object.entries(agora)) {
    const nova = antes && !(c in antes);
    const mudou = d && (antes && antes[c] ? d > antes[c] : d >= corte);
    if (nova || mudou) lista.push(c);
  }
  if (antes) for (const c of Object.keys(antes)) if (!(c in agora)) lista.push(c);
  return lista;
}

/** O pedido ao IndexNow. O endereço geral repassa para todos os buscadores que participam. */
export function pedidoIndexNow(site, caminhos) {
  const raiz = 'https://' + site.host;
  return { method: 'POST', url: 'https://api.indexnow.org/indexnow', json: true, returnFullResponse: true, ignoreHttpStatusErrors: true, timeout: 20000,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: { host: site.host, key: site.chave, keyLocation: `${raiz}/${site.chave}.txt`, urlList: caminhos.map((c) => raiz + c) } };
}

/**
 * Confere um site e avisa o que mudou. Só mexe em `mem` (o que fica guardado dele) quando deu certo: se algo falhar, a
 * hora seguinte tenta de novo a mesma diferença.
 */
export async function avisarSite(site, mem, http, agoraMs) {
  const abrir = async (caminho) => {
    const r = await http({ method: 'GET', url: `https://${site.host}${caminho}`, json: false, returnFullResponse: true, ignoreHttpStatusErrors: true, timeout: 20000 });
    return r && r.statusCode === 200 ? String(r.body || '') : '';
  };
  const paginas = {}, mapas = [site.mapa];
  for (let i = 0; i < mapas.length && i < 20; i++) {
    const m = lerMapa(await abrir(mapas[i]), site.host);
    if (!m) throw new Error(`o mapa ${mapas[i]} não abriu inteiro`);
    Object.assign(paginas, m.paginas);
    for (const f of m.filhos) if (!mapas.includes(f)) mapas.push(f);
  }
  const antes = mem.paginas || null, total = Object.keys(paginas).length;
  // Mapa vazio ou com menos da metade das páginas de antes é erro de publicação, e não página retirada.
  if (!total || (antes && total < Object.keys(antes).length / 2)) throw new Error(`o mapa veio com ${total} páginas`);
  const lista = mudancasDoMapa(antes, paginas, corteDoAviso(agoraMs));
  let codigo = null;
  if (lista.length) {
    if ((await abrir(`/${site.chave}.txt`)).trim() !== site.chave) throw new Error('o arquivo da chave não está no ar');
    const r = await http(pedidoIndexNow(site, lista));
    codigo = (r && r.statusCode) || 0;
    if (codigo !== 200) throw new Error(`o IndexNow respondeu ${codigo}${codigo === 202 ? ', chave por conferir' : ''}`);
    mem.ultimo = { quando: new Date(agoraMs).toISOString(), quantas: lista.length, codigo };
  }
  mem.paginas = paginas;
  return { site: site.nome, paginas: total, avisadas: lista, codigo };
}

/** Todos os sites, um de cada vez: a falha de um não segura o outro. Devolve { sites, push }. */
export async function avisarBuscadores(mem, http, { agora, sites = SITES_AVISO }) {
  const saida = [], parados = [];
  mem.sites = mem.sites || {};
  for (const s of sites) {
    const m = (mem.sites[s.host] = mem.sites[s.host] || {});
    try {
      saida.push(await avisarSite(s, m, http, agora));
      m.falhas = 0;
    } catch (e) {
      m.falhas = (m.falhas || 0) + 1;
      const erro = String((e && e.message) || e).slice(0, 140);
      saida.push({ site: s.nome, erro, falhas: m.falhas });
      if (m.falhas === FALHAS_PARA_AVISAR) parados.push(`${s.nome} (${erro})`);
    }
  }
  const push = parados.length ? { titulo: 'Aviso ao Bing parado há um dia', prioridade: 2,
    texto: `As páginas novas não estão sendo avisadas ao Bing: ${parados.join('; ')}. Os sites continuam no ar. Mostre esta mensagem ao chat que cuida deles.` } : null;
  return { sites: saida, push };
}
