// Vigia da notícia do dia do IA Novidades (fluxo 14, 24/12/2026): às 9h olha se a notícia de hoje está no site e, se não
// estiver, manda um aviso no celular pelo ntfy. Em 24/12 a rotina que publica caiu no começo, por limite de uso do
// modelo, e ninguém ficou sabendo. Ela roda no Claude, e quem caiu não consegue avisar: este fluxo roda no n8n, por fora.

/** O mapa do Google Notícias do site: só as notícias dos últimos 2 dias, com a data de publicação de cada uma. */
export const MAPA_NOTICIAS = 'https://ianovidades.com.br/news-sitemap.xml';

const vigiaDia = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(ms));
const vigiaHora = (ms) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false }).format(new Date(ms)));

/** Lê o mapa: [{ dia, titulo }], da mais nova para a mais velha. Página de erro ou resposta cortada no meio: null. */
export function lerNoticias(xml) {
  const t = String(xml || '').trim();
  if (!/<urlset[\s>]/.test(t) || !t.endsWith('</urlset>')) return null;
  const limpa = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim();
  return [...t.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => ({
    dia: (m[1].match(/<news:publication_date>\s*(\d{4}-\d{2}-\d{2})/) || [])[1] || '',
    titulo: limpa((m[1].match(/<news:title>([\s\S]*?)<\/news:title>/) || [])[1] || ''),
  })).filter((n) => n.dia).sort((a, b) => (a.dia < b.dia ? 1 : a.dia > b.dia ? -1 : 0));
}

/** Abre o mapa, em até 3 tentativas com 20 segundos entre elas. Site fora do ar: null. */
export async function abrirNoticias(http) {
  for (let i = 0; i < 3; i++) {
    if (i && typeof setTimeout === 'function') await new Promise((ok) => setTimeout(ok, 20000));
    try {
      const r = await http({ method: 'GET', url: MAPA_NOTICIAS, json: false, returnFullResponse: true, ignoreHttpStatusErrors: true, timeout: 20000 });
      const lista = r && r.statusCode === 200 ? lerNoticias(r.body) : null;
      if (lista) return lista;
    } catch (e) { /* tenta de novo */ }
  }
  return null;
}

/** O aviso para o celular, ou null quando a notícia de hoje está no ar. */
export function avisoDaNoticia(noticias, agoraMs) {
  const hoje = vigiaDia(agoraMs), br = (d) => d.slice(8, 10) + '/' + d.slice(5, 7);
  if (!noticias) {
    return { tag: 'warning', titulo: 'IA Novidades: o site não respondeu',
      texto: 'Tentei 3 vezes conferir a notícia do dia e o site não abriu. Veja se ianovidades.com.br abre no seu celular. Se não abrir, mostre esta mensagem ao chat que cuida do site.' };
  }
  if (noticias.some((n) => n.dia === hoje)) return null;
  const ultima = noticias.length ? `A última é de ${br(noticias[0].dia)}: ${noticias[0].titulo}.` : 'Não saiu nenhuma nos últimos 2 dias.';
  return { tag: 'warning', titulo: `IA Novidades sem a notícia de hoje (${br(hoje)})`,
    texto: `São ${vigiaHora(agoraMs)}h e ela ainda não está no site. ${ultima} Se a rotina já te mandou o motivo, pode ignorar. Se não, mostre esta mensagem ao chat que cuida do site.` };
}

/** Rodado na mão: manda sempre, com a situação de agora, para ver se o aviso chega no celular. */
export function avisoDeTeste(noticias, agoraMs) {
  const falta = avisoDaNoticia(noticias, agoraMs);
  return { tag: 'white_check_mark', titulo: 'Teste do aviso do IA Novidades',
    texto: `É só um teste, não precisa fazer nada. ${falta ? 'Agora, a notícia de hoje ainda não está no site.' : `A notícia de hoje já está no ar: ${noticias[0].titulo}.`} Um aviso parecido com este chega às 9h nos dias em que ela não sair.` };
}
