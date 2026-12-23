import type { MetadataRoute } from "next";
import { POSTS } from "@/data/blog";
import { PAGINAS_SERVICO } from "@/data/paginas-servico";
import { AUTOR, SITE } from "@/data/site";

// Export estatico (Cloudflare Pages): gerado uma vez no build.
export const dynamic = "force-static";

// Prioridade real (DOCS/METODO.md §2.2): home e paginas de servico em cima.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE.url, changeFrequency: "monthly", priority: 1 },
    ...PAGINAS_SERVICO.map((p) => ({
      url: `${SITE.url}/guias/${p.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
    // lista do dia, atualizada a cada 30 minutos (21/12/2026)
    { url: `${SITE.url}/cupons/mercado-livre`, changeFrequency: "daily", priority: 0.8 },
    // busca de produtos (23/12/2026)
    { url: `${SITE.url}/buscar`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE.url}/sobre`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE.url}/autor/${AUTOR.slug}`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE.url}/blog`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE.url}/politica-de-privacidade`, changeFrequency: "yearly", priority: 0.2 },
    // so post revisado pelo autor (os outros estao com noindex na pagina)
    ...POSTS.filter((p) => p.revisadoEm || p.conferidoEm).map((p) => ({
      url: `${SITE.url}/blog/${p.slug}`,
      // data da última revisão quando houver (21/12/2026): o Google usa o lastmod para saber o que mudou
      lastModified: p.dataRevisao || p.dataPublicacao,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
