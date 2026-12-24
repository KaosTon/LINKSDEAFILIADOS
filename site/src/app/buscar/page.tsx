import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumb, { urlAbsoluta } from "@/components/Breadcrumb";
import BuscaProdutos from "@/components/BuscaProdutos";
import { ID_ORGANIZACAO } from "@/components/Schemas";
import { POSTS_ORDENADOS } from "@/data/blog";
import { BUSCA } from "@/data/busca";
import { PRINCIPAIS, SITE } from "@/data/site";
import { palavrasDe, type LeituraDoSite } from "@/lib/busca";
import { jsonLd } from "@/lib/json-ld";

// Busca de produtos (23/12/2026). Da Shopee, produto e preco; do Mercado Livre, os mais vendidos da categoria, sem preco;
// e o botao que abre a busca no Mercado Livre, na Amazon e na Magalu. O HTML daqui e estatico; o resultado vem de /api/busca (functions/api/busca.js). Texto: BUSCA.

const URL_PAGINA = "/buscar";

export const metadata: Metadata = {
  title: BUSCA.titulo,
  description: BUSCA.descricao,
  alternates: { canonical: URL_PAGINA },
  openGraph: {
    title: BUSCA.titulo,
    description: BUSCA.descricao,
    url: URL_PAGINA,
    type: "website",
    locale: "pt_BR",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: `${SITE.nome}, ${SITE.titulo}` }],
  },
};

// Guias e posts que podem aparecer com o resultado: so post revisado ou conferido (os outros estao fora do Google)
const LEITURAS: LeituraDoSite[] = [
  ...PRINCIPAIS.map((g) => ({ href: `/guias/${g.slug}`, titulo: g.nome, tipo: "Guia", palavras: palavrasDe(g.nome) })),
  ...POSTS_ORDENADOS.filter((p) => p.revisadoEm || p.conferidoEm).map((p) => ({
    href: `/blog/${p.slug}`,
    titulo: p.titulo,
    tipo: "Blog",
    palavras: palavrasDe([p.titulo, ...p.tags].join(" ")),
  })),
];

export default function Buscar() {
  const { explica } = BUSCA;
  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: BUSCA.titulo,
      description: BUSCA.descricao,
      url: urlAbsoluta(URL_PAGINA),
      inLanguage: "pt-BR",
      publisher: { "@id": ID_ORGANIZACAO },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: BUSCA.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(schema)} />
      <Breadcrumb items={[{ name: "Início", href: "/" }, { name: BUSCA.trilha, href: URL_PAGINA }]} />

      <BuscaProdutos leituras={LEITURAS} />

      <section>
        <div className="max-w-6xl mx-auto px-4 py-16 md:py-20">
          <p className="eyebrow mb-4">{explica.eyebrow}</p>
          <h2 className="font-display text-3xl md:text-5xl font-extrabold leading-tight max-w-3xl">{explica.titulo}</h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {explica.itens.map((i) => (
              <div key={i.titulo} className="border-t border-linha pt-5">
                <h3 className="font-semibold text-lg leading-snug">{i.titulo}</h3>
                <p className="mt-2 text-tinta-2 leading-relaxed">{i.texto}</p>
              </div>
            ))}
          </div>
          <p className="mt-10 text-tinta-2 leading-relaxed">
            {explica.leia}{" "}
            {explica.links.map((l, i) => (
              <span key={l.href}>
                {i ? " e " : ""}
                <Link href={l.href} className="font-semibold text-marca-escura underline underline-offset-2">
                  {l.label}
                </Link>
              </span>
            ))}
            .
          </p>
        </div>
      </section>

      <section className="bg-white border-y border-linha">
        <div className="max-w-3xl mx-auto px-4 py-16 md:py-20">
          <p className="eyebrow mb-4">Dúvidas</p>
          <h2 className="font-display text-3xl md:text-5xl font-extrabold leading-tight">{BUSCA.faqTitulo}</h2>
          <div className="mt-10 divide-y divide-linha">
            {BUSCA.faq.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="cursor-pointer list-none flex justify-between items-center gap-4 font-semibold">
                  {f.q}
                  <span className="text-marca-escura text-2xl leading-none group-open:rotate-45 transition-transform" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-tinta-2 leading-relaxed">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
