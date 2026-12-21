/* global HTMLRewriter */
// Funcao do Cloudflare Pages para /cupons/mercado-livre (21/12/2026).
//
// O HTML da pagina e estatico (Next, out/cupons/mercado-livre.html). Esta funcao pega esse HTML e poe dentro de
// #cupons-lista os cupons do dia, lidos no encurtador (GET /api/cupons, sem senha; o fluxo 10 do n8n atualiza a cada
// 30 minutos). Assim quem abre a pagina, e o Google, ja recebe a lista no HTML, sem rebuild do site.
// Se o encurtador nao responder em 2,5 s ou a lista vier vazia, a pagina sai como foi gerada, com o aviso dela.
// Todo texto que vem da lista passa por esc(): nada de HTML de fora entra na pagina.

const API = "https://temdescontos.com.br/api/cupons";

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const naHoraSP = (iso, opcoes) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", ...opcoes }).format(new Date(iso));
const hora = (iso) => naHoraSP(iso, { hour: "2-digit", minute: "2-digit" }).replace(":", "h");
const dia = (iso) => naHoraSP(iso, { day: "2-digit", month: "2-digit" });
const hojeSP = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
const ddmm = (aaaammdd) => `${aaaammdd.slice(8, 10)}/${aaaammdd.slice(5, 7)}`;

function cartao(c, geral) {
  const oficial = c.fonte === "oficial";
  const detalhes = [c.categoria ? `Em ${c.categoria}` : null, c.obs ? c.obs.charAt(0).toUpperCase() + c.obs.slice(1) : null].filter(Boolean).join(". ");
  const prazo = oficial && c.ate > hojeSP()
    ? `Vale até ${ddmm(c.ate)}, enquanto durar o estoque do cupom. Divulgado em ${dia(c.visto)}, às ${hora(c.visto)}.`
    : `Visto hoje, às ${hora(c.visto)}. Pode acabar a qualquer momento.`;
  const link = c.link || geral;
  const botao = link
    ? `<a href="${esc(link)}" target="_blank" rel="sponsored nofollow noopener" class="mt-auto inline-flex items-center justify-center rounded-full bg-tinta text-white text-sm font-semibold px-5 py-3 hover:bg-marca-escura">${
        c.link ? "Ver os produtos do cupom" : "Abrir o Mercado Livre"
      }</a>`
    : "";
  return `<li class="rounded-2xl border border-linha bg-fundo p-5 flex flex-col gap-2">
<p class="text-[11px] uppercase tracking-[0.14em] text-tinta-3">${oficial ? "Canal oficial de afiliados do ML" : "Canal público de cupons"}</p>
<p class="font-display text-3xl font-extrabold leading-none text-marca-escura">${esc(c.desconto)}</p>
<p class="text-sm text-tinta-2 leading-relaxed">${esc(c.condicao.charAt(0).toUpperCase() + c.condicao.slice(1))}.${detalhes ? ` ${esc(detalhes)}.` : ""}</p>
<p class="mt-1 flex items-center justify-between gap-3 rounded-xl border-2 border-dashed border-marca-escura/40 bg-white px-4 py-3"><span class="font-mono text-lg font-bold tracking-wider text-tinta select-all">${esc(c.codigo)}</span><span class="text-xs text-tinta-3">código</span></p>
<p class="text-xs text-tinta-3">${esc(prazo)}</p>
${botao}
</li>`;
}

export async function onRequestGet(context) {
  const resposta = await context.next();
  if (!(resposta.headers.get("content-type") || "").includes("text/html")) return resposta;
  let dados = null;
  try {
    const r = await fetch(API, { signal: AbortSignal.timeout(2500) });
    if (r.ok) dados = await r.json();
  } catch {
    dados = null;
  }
  const cupons = dados && Array.isArray(dados.cupons) ? dados.cupons.filter((c) => c && c.codigo && c.desconto && c.condicao) : [];
  if (!cupons.length) return resposta;
  const geral = typeof dados.geral === "string" && /^https:\/\//.test(dados.geral) ? dados.geral : null;
  const lista = `<ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">${cupons.map((c) => cartao(c, geral)).join("")}</ul>`;
  const quando = dados.atualizado
    ? `Atualizada às ${hora(dados.atualizado)} de ${dia(dados.atualizado)}, com ${cupons.length} ${cupons.length === 1 ? "cupom" : "cupons"}. A lista se atualiza sozinha a cada 30 minutos.`
    : "A lista se atualiza sozinha a cada 30 minutos.";
  return new HTMLRewriter()
    .on("#cupons-lista", { element(e) { e.setInnerContent(lista, { html: true }); } })
    .on("#cupons-hora", { element(e) { e.setInnerContent(quando); } })
    .transform(resposta);
}
