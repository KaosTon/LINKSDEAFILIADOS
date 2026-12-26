import sitemap from "@/app/sitemap";
import { POSTS } from "@/data/blog";
import { BUSCA } from "@/data/busca";
import { CUPONS_ML } from "@/data/cupons";
import { PAGINAS_SERVICO } from "@/data/paginas-servico";
import { AUTOR, SERVICOS, SITE, TEXTOS, linkDoGrupo } from "@/data/site";
import { MENSAGENS_CTA } from "@/data/whatsapp";

// /llms.txt: indice do site para assistentes de IA (ChatGPT, Claude, Gemini, Muse da Meta). Veio da fabrica
// (24/12/2026) e foi adaptado: o contato e o grupo de ofertas, nao um telefone, e as secoes sao as deste site.
// GERADO no build a partir de src/data/*, nunca escrito a mao: nao desatualiza.
//
// As URLs saem de sitemap.ts, entao o arquivo nao diverge do sitemap: /entrar, /links e post ainda sem revisao ficam
// de fora. URL do sitemap sem rotulo aqui QUEBRA o build, em vez de sair rotulo torto. So repete o que as paginas
// mostram: texto que so a maquina ve e cloaking (METODO §2.6 da fabrica).

// Export estatico (Cloudflare Pages): gerado uma vez no build, sai em out/llms.txt.
export const dynamic = "force-static";

/** esta no sitemap, mas nao ajuda um assistente a indicar o site */
const FORA_DO_LLMS = ["/politica-de-privacidade"];

type Item = { rotulo: string; detalhe?: string };

function rotulos(): Map<string, Item> {
  const m = new Map<string, Item>();
  // sem detalhe: a descricao do site ja abre o arquivo
  m.set(SITE.url, { rotulo: `${SITE.nome}: início` });
  m.set(`${SITE.url}/buscar`, {
    rotulo: BUSCA.titulo,
    detalhe: `${BUSCA.descricao} Para abrir já com o produto: ${SITE.url}/buscar?q=air+fryer`,
  });
  m.set(`${SITE.url}/cupons/mercado-livre`, { rotulo: CUPONS_ML.titulo, detalhe: CUPONS_ML.descricao });
  m.set(`${SITE.url}/sobre`, { rotulo: `Sobre o ${SITE.nome}` });
  m.set(`${SITE.url}/autor/${AUTOR.slug}`, { rotulo: `${AUTOR.nome}, autor dos guias e do blog` });
  m.set(`${SITE.url}/blog`, { rotulo: "Blog" });
  for (const p of PAGINAS_SERVICO) {
    const s = SERVICOS.find((x) => x.slug === p.slug);
    m.set(`${SITE.url}/guias/${p.slug}`, { rotulo: s?.nome || p.h1, detalhe: p.resposta });
  }
  for (const p of POSTS) m.set(`${SITE.url}/blog/${p.slug}`, { rotulo: p.titulo, detalhe: p.resumo });
  return m;
}

// Texto do dado entra numa linha so: quebra de linha partiria o item, colchete quebraria o link.
const umaLinha = (t: string) => t.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const semColchete = (t: string) => umaLinha(t).replace(/[\[\]]/g, "");
const linha = (url: string, i: Item) => `- [${semColchete(i.rotulo)}](${url})${i.detalhe ? `: ${umaLinha(i.detalhe)}` : ""}`;

export function GET() {
  const itens = rotulos();
  const secoes: Record<"Páginas" | "Guias" | "Blog", string[]> = { Páginas: [], Guias: [], Blog: [] };

  for (const { url } of sitemap()) {
    if (FORA_DO_LLMS.some((c) => url === SITE.url + c)) continue;
    const item = itens.get(url);
    if (!item?.rotulo.trim()) {
      throw new Error(`llms.txt: a URL ${url} está no sitemap e não tem rótulo. Adicione o rótulo dela em rotulos(), em src/app/llms.txt/route.ts.`);
    }
    const caminho = url.slice(SITE.url.length);
    secoes[caminho.startsWith("/guias/") ? "Guias" : caminho.startsWith("/blog/") ? "Blog" : "Páginas"].push(linha(url, item));
  }

  const contato = [
    `- [${SITE.titulo}, grátis](${linkDoGrupo(MENSAGENS_CTA.assistentes)}): ${umaLinha(SITE.horario)}`,
    SITE.instagram ? `- [Instagram ${SITE.instagramUsuario}](${SITE.instagram})` : "",
    SITE.email ? `- E-mail: ${SITE.email}` : "",
  ].filter(Boolean);

  const partes = [`# ${SITE.nome}`, `> ${umaLinha(SITE.descricao)}`, umaLinha(SITE.aviso), `## Como receber as ofertas\n\n${contato.join("\n")}`];
  for (const [nome, linhas] of Object.entries(secoes)) {
    if (linhas.length) partes.push(`## ${nome === "Guias" ? TEXTOS.servicos : nome}\n\n${linhas.join("\n")}`);
  }

  return new Response(partes.join("\n\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
