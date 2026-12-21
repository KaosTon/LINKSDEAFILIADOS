import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumb, { urlAbsoluta } from "@/components/Breadcrumb";
import { IconeWhats } from "@/components/Icones";
import { ID_ORGANIZACAO } from "@/components/Schemas";
import { SITE, TEXTOS, linkWhats } from "@/data/site";
import { MENSAGENS_ROTA } from "@/data/whatsapp";

// Cupons do Mercado Livre de hoje (21/12/2026). O HTML daqui e estatico; a lista do dia entra no lugar de
// #cupons-lista pela funcao do Cloudflare Pages em functions/cupons/mercado-livre.js, que le o encurtador
// (GET /api/cupons). Quem atualiza a lista e o fluxo 10 do n8n, a cada 30 minutos: canal oficial de afiliados
// do ML e canais publicos de cupons do Telegram. Os fatos de como usar vem do post de cupons (fontes oficiais
// do ML la): mudou a regra do ML, mudar nos dois lugares.

const URL_PAGINA = "/cupons/mercado-livre";
const TITULO = "Cupom Mercado Livre hoje: códigos do dia e como usar";
const DESCRICAO =
  "Cupons do Mercado Livre de hoje, com o desconto, a compra mínima e o limite de cada código. A lista se atualiza a cada 30 minutos e o carrinho confirma.";

// A lista e a hora entram pela funcao do Pages no HTML ja pronto. Com dangerouslySetInnerHTML, o React nao compara
// nem refaz o que esta dentro desses dois elementos ao hidratar: sem isso, ele trocava a lista de volta pelo aviso
// (erro 418 de hidratacao, visto na previa de 21/12).
const AVISO_LISTA =
  '<p class="rounded-2xl border border-linha bg-fundo p-6 text-tinta-2 leading-relaxed">A lista de hoje não carregou agora. Atualize a página em alguns minutos, ou entre no grupo para receber os cupons junto com as ofertas.</p>';
const AVISO_HORA = "A lista se atualiza sozinha a cada 30 minutos.";

const FAQ = [
  {
    q: "Esses cupons do Mercado Livre funcionam?",
    a: "Cada código foi divulgado pelo canal oficial de afiliados do Mercado Livre, dentro da validade informada, ou hoje por canais públicos de cupons, com o desconto e a regra que vieram na divulgação. Não testamos cada código: cupom acaba quando o estoque dele termina, e só o carrinho confirma se ele vale para os seus produtos.",
  },
  {
    q: "Onde coloco o código do cupom no Mercado Livre?",
    a: "No campo Inserir código do cupom, na parte de cima da página de Cupons, ou antes de finalizar, nos detalhes do carrinho ou no resumo da compra, segundo as páginas oficiais do Mercado Livre. O desconto só aparece na finalização da compra, não no preço do anúncio.",
  },
  {
    q: "Posso usar mais de um cupom na mesma compra?",
    a: "Depende da campanha. Em campanhas como Cupons todos os dias, o Mercado Livre informa 1 cupom por carrinho e 1 uso por CPF. A regra de cada cupom aparece nas condições dele.",
  },
  {
    q: "De quanto em quanto tempo a lista muda?",
    a: "A lista se atualiza sozinha a cada 30 minutos. Cupom de canal público fica só no dia em que foi visto; cupom do canal oficial fica até a validade informada, por até 10 dias.",
  },
];

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRICAO,
  alternates: { canonical: URL_PAGINA },
  openGraph: {
    title: TITULO,
    description: DESCRICAO,
    url: URL_PAGINA,
    type: "website",
    locale: "pt_BR",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: `${SITE.nome}, ${SITE.titulo}` }],
  },
};

export default function CuponsMercadoLivre() {
  const grupo = linkWhats(MENSAGENS_ROTA[URL_PAGINA]);
  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: TITULO,
      description: DESCRICAO,
      url: urlAbsoluta(URL_PAGINA),
      inLanguage: "pt-BR",
      publisher: { "@id": ID_ORGANIZACAO },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <Breadcrumb items={[{ name: "Início", href: "/" }, { name: "Cupons do Mercado Livre", href: URL_PAGINA }]} />

      <section className="grao">
        <div className="max-w-6xl mx-auto px-4 pt-12 pb-10 md:pt-20 md:pb-14 grid lg:grid-cols-[1.15fr_0.85fr] gap-x-14 gap-y-8 items-start">
          <div>
            <p className="eyebrow mb-5">Cupons de hoje</p>
            <h1 className="font-display text-[2.4rem] sm:text-5xl md:text-6xl font-extrabold leading-[1.04]">
              Cupons do Mercado Livre
              <span className="block texto-degrade pb-1">de hoje</span>
            </h1>
            <p className="mt-7 text-lg md:text-xl text-tinta leading-relaxed max-w-2xl">
              <strong>
                Os códigos abaixo vêm do canal oficial de afiliados do Mercado Livre e de canais públicos de cupons, com o
                desconto, a compra mínima e o limite de cada um.
              </strong>{" "}
              Cupom é da loja: pode acabar antes do prazo e só vale em produtos que participam. Quem confirma é o carrinho.
            </p>
            <p id="cupons-hora" className="mt-4 text-sm text-tinta-3" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: AVISO_HORA }} />
          </div>
          {/* No celular a caixa do grupo vem depois da lista: quem chega quer o código primeiro (o topo já tem o botão Entrar). */}
          <aside className="hidden lg:block rounded-[2rem] bg-escuro text-white p-7 md:p-8 relative overflow-hidden">
            <div className="absolute inset-0 brilho-marca" aria-hidden="true" />
            <div className="relative">
              <p className="text-[10px] uppercase tracking-[0.18em] text-white/60">No WhatsApp</p>
              <p className="mt-4 font-display text-2xl font-extrabold leading-tight">Cupom e oferta conferida, direto no seu celular</p>
              <p className="mt-3 text-sm text-white/75 leading-relaxed">No grupo, o cupom sai junto com a oferta em que ele vale.</p>
              <a href={grupo} className="mt-5 w-full inline-flex items-center justify-center gap-2 botao-marca font-semibold px-6 py-4">
                <IconeWhats />
                {TEXTOS.agendar}
              </a>
              <p className="mt-3 text-xs text-white/60 text-center">{SITE.horario}. Grátis.</p>
            </div>
          </aside>
        </div>
      </section>

      <section className="bg-white border-y border-linha">
        <div className="max-w-6xl mx-auto px-4 py-12 md:py-16">
          <h2 className="font-display text-3xl md:text-4xl font-extrabold leading-tight">Os cupons de agora</h2>
          <div id="cupons-lista" className="mt-8" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: AVISO_LISTA }} />
          <div className="lg:hidden mt-8 rounded-[2rem] bg-escuro text-white p-7 relative overflow-hidden">
            <div className="absolute inset-0 brilho-marca" aria-hidden="true" />
            <div className="relative">
              <p className="font-display text-2xl font-extrabold leading-tight">Cupom e oferta conferida, direto no seu celular</p>
              <p className="mt-3 text-sm text-white/75 leading-relaxed">No grupo, o cupom sai junto com a oferta em que ele vale.</p>
              <a href={grupo} className="mt-5 w-full inline-flex items-center justify-center gap-2 botao-marca font-semibold px-6 py-4">
                <IconeWhats />
                {TEXTOS.agendar}
              </a>
              <p className="mt-3 text-xs text-white/60 text-center">{SITE.horario}. Grátis.</p>
            </div>
          </div>
          <p className="mt-6 text-xs text-tinta-3 leading-relaxed max-w-3xl">
            Quando o cupom tem botão, o link é de afiliado: a loja nos paga uma comissão e o preço para você é o mesmo. O link dos
            canais públicos não vem para cá; desses, a página mostra só o código e a regra.
          </p>
        </div>
      </section>

      <section>
        <div className="max-w-6xl mx-auto px-4 py-16 md:py-20 grid lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-14">
          <div>
            <p className="eyebrow mb-4">Passo a passo</p>
            <h2 className="font-display text-3xl md:text-5xl font-extrabold leading-tight">Como usar o cupom no Mercado Livre?</h2>
          </div>
          <div>
            <ol className="divide-y divide-linha border-y border-linha">
              {[
                ["Monte o carrinho", "Junte produtos que participam até passar da compra mínima do cupom. Categoria e limite estão no cartão de cada um."],
                ["Digite o código", "Na finalização, use o campo Inserir código do cupom. Ele também fica na parte de cima da página de Cupons do Mercado Livre."],
                ["Confira antes de pagar", "O desconto só aparece na finalização da compra, não no preço do anúncio. Se não apareceu, o cupom não valeu para esse carrinho."],
              ].map(([nome, desc], i) => (
                <li key={nome} className="py-5 grid grid-cols-[3rem_1fr] gap-4">
                  <span className="font-display text-3xl font-extrabold text-marca-escura leading-none tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="font-semibold text-tinta">{nome}</h3>
                    <p className="mt-1 text-sm text-tinta-2 leading-relaxed">{desc}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-tinta-2 leading-relaxed">
              Cupom indisponível, valor mínimo, categoria que não participa e os tipos de cupom do Mercado Livre estão explicados em{" "}
              <Link href="/blog/cupom-shopee-e-mercado-livre-como-usar" className="font-semibold text-marca-escura underline underline-offset-2">
                cupom da Shopee e do Mercado Livre: como usar e por que às vezes não funciona
              </Link>
              . Antes de comprar com cupom, vale também{" "}
              <Link href="/guias/como-saber-se-a-promocao-e-verdadeira" className="font-semibold text-marca-escura underline underline-offset-2">
                conferir se a promoção é verdadeira
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white border-y border-linha">
        <div className="max-w-3xl mx-auto px-4 py-16 md:py-20">
          <p className="eyebrow mb-4">Dúvidas</p>
          <h2 className="font-display text-3xl md:text-5xl font-extrabold leading-tight">Perguntas frequentes</h2>
          <div className="mt-10 divide-y divide-linha">
            {FAQ.map((f) => (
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
