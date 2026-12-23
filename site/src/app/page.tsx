import type { Metadata } from "next";
import Link from "next/link";
import FormBusca from "@/components/FormBusca";
import OfertasHome from "@/components/OfertasHome";
import { IconeWhats } from "@/components/Icones";
import { Monograma } from "@/components/Marca";
import { CATEGORIAS, POSTS_ORDENADOS, dataPorExtenso, type Categoria } from "@/data/blog";
import { BUSCA } from "@/data/busca";
import { HOME } from "@/data/home";
import { PAGINAS_SERVICO, paginaServico } from "@/data/paginas-servico";
import { FAQ, LOJAS, PRINCIPAIS, SITE, TEXTOS, linkWhats } from "@/data/site";
import { MENSAGENS_CTA } from "@/data/whatsapp";

// Home (redesenho de 23/12/2026: foto no topo, ofertas grandes, guias e blog com capa). O texto mora em
// src/data/home.ts; foco, entrada do topo e "menos movimento" ficam em globals.css (.pagina-home).
// Fundos alternados: textura, escuro, branco, liso, branco, textura, branco, liso.

export const metadata: Metadata = { alternates: { canonical: "/" } };

const TITULO_SECAO = "font-display text-3xl md:text-4xl lg:text-[2.75rem] font-extrabold leading-[1.12]";

/** temas do blog que ja tem post, na ordem de CATEGORIAS (as secoes do /blog tem o id do tema) */
const TEMAS = (Object.keys(CATEGORIAS) as Categoria[]).filter((c) => POSTS_ORDENADOS.some((p) => p.categoria === c));

/** valor de um numero da faixa escura: palavra-chave vira contagem do dado, o resto e texto */
function valorNumero(v: string): string {
  if (v === "lojas") return String(LOJAS.length);
  if (v === "conferencias") return String(PAGINAS_SERVICO[0].tabela.linhas.length);
  return v;
}

export default function Home() {
  return (
    <div className="pagina-home">
      <Topo />
      <Numeros />
      <section className="bg-white">
        <div className="max-w-6xl mx-auto py-14 md:py-20">
          <OfertasHome />
        </div>
      </section>
      <Ferramentas />
      <ComoFunciona />
      <Guias />
      <Blog />
      <Duvidas />
      <Chamada />
    </div>
  );
}

function Topo() {
  const { hero, ficha } = HOME;
  return (
    <section className="relative overflow-hidden grao">
      <div className="absolute -top-40 -right-40 w-[36rem] h-[36rem] rounded-full halo-marca opacity-40 pointer-events-none" aria-hidden="true" />
      <div className="relative max-w-6xl mx-auto px-4 pt-8 pb-12 md:pt-12 lg:pt-14 lg:pb-24 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-center lg:gap-x-24">
        <div>
          <p className="eyebrow mb-4 lg:mb-6">{hero.eyebrow}</p>
          <h1 className="font-display text-[length:clamp(1.6rem,8vw,2.3rem)] sm:text-5xl lg:text-[length:clamp(2.1rem,3.4vw,2.85rem)] font-extrabold leading-[1.06] text-tinta">
            {hero.h1}{" "}
            <span className="block texto-degrade pb-1">{hero.h1Destaque}</span>
          </h1>
          <p className="mt-4 lg:mt-6 text-[1.0625rem] lg:text-lg text-tinta-2 leading-relaxed text-pretty max-w-xl">{hero.lead}</p>
          <div className="mt-6 lg:mt-8 flex flex-col sm:flex-row gap-3">
            <a
              href={linkWhats(MENSAGENS_CTA.heroHome)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 botao-marca font-semibold px-7 min-h-14"
            >
              <IconeWhats />
              {TEXTOS.agendar}
            </a>
            <Link
              href={hero.ctaSecundario.href}
              className="inline-flex items-center justify-center border border-tinta/25 hover:border-tinta text-tinta font-semibold px-7 min-h-12 sm:min-h-14 rounded-full transition-colors"
            >
              {hero.ctaSecundario.label}
            </Link>
          </div>
        </div>

        {/* Foto com a ficha por cima: o que conferimos de verdade antes de cada post */}
        <div className="mt-8 lg:mt-0 lg:col-start-2 relative">
          <div className="entra relative overflow-hidden rounded-[2rem] shadow-[0_30px_60px_-34px_rgba(3,36,81,0.55)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={hero.foto.grande}
              srcSet={`${hero.foto.pequena} 640w, ${hero.foto.grande} 960w`}
              sizes="(min-width: 1024px) 26rem, calc(100vw - 2rem)"
              alt={hero.foto.alt}
              width={960}
              height={1200}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="w-full aspect-[5/4] sm:aspect-[16/10] lg:aspect-[4/5] object-cover object-[50%_30%]"
            />
            <span className="absolute inset-0 rounded-[2rem] ring-1 ring-inset ring-black/[0.08] pointer-events-none" aria-hidden="true" />
          </div>
          <div className="entra entra-depois relative mx-4 -mt-12 sm:mx-8 sm:max-w-sm lg:absolute lg:-left-20 lg:-bottom-10 lg:m-0 lg:w-[19rem] rounded-[1.5rem] bg-escuro text-white overflow-hidden shadow-[0_24px_48px_-24px_rgba(2,23,51,0.75)]">
            <div className="absolute inset-0 brilho-marca" aria-hidden="true" />
            <div className="foco-claro relative px-5 pt-5 pb-2">
              <h2 className="font-display text-lg font-bold leading-tight">{ficha.titulo}</h2>
              <ol className="mt-3 space-y-2">
                {ficha.itens.map((t, i) => (
                  <li key={t} className="flex items-start gap-2.5 text-sm leading-snug">
                    <span className="mt-px w-5 h-5 rounded-full bg-white/15 flex items-center justify-center text-[0.7rem] font-bold shrink-0 tabular-nums">{i + 1}</span>
                    <span>{t}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/15 text-sm">
                <p className="text-white/75">{ficha.rodape}</p>
                <Link href={hero.ctaSecundario.href} className="inline-flex min-h-11 items-center whitespace-nowrap font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">
                  {ficha.link}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Numeros reais, do dado */
function Numeros() {
  return (
    <section className="bg-tinta text-white relative overflow-hidden">
      <div className="absolute inset-0 brilho-marca" aria-hidden="true" />
      <div className="relative max-w-6xl mx-auto px-4 py-7 grid grid-cols-2 lg:grid-cols-[auto_auto_auto_auto] lg:justify-between gap-x-6 gap-y-6">
        {HOME.numeros.map((n) => (
          <div key={n.rotulo} className="lg:flex lg:items-center lg:gap-3">
            <p className="font-display text-3xl lg:text-4xl font-extrabold leading-none text-laranja whitespace-nowrap">{valorNumero(n.valor)}</p>
            <p className="mt-1.5 lg:mt-0 text-sm text-white/80">{n.rotulo}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Busca de produtos (o campo leva a /buscar?q=) e cupons do dia */
function Ferramentas() {
  const { home, sugestoes, cupons } = BUSCA;
  return (
    <section className="max-w-6xl mx-auto px-4 py-14 md:py-20 grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-4 lg:gap-5">
      <div className="rounded-[2rem] bg-marca-clara border border-marca/20 p-6 md:p-10">
        <h2 className="font-display text-2xl md:text-3xl font-extrabold leading-tight">{home.titulo}</h2>
        <p className="mt-2 mb-6 text-tinta-2 leading-relaxed text-pretty">{home.texto}</p>
        <FormBusca id="busca-home" />
        <div className="mt-6 sm:flex sm:gap-4">
          <p id="home-sugestoes" className="mb-2 sm:mb-0 text-sm text-tinta-2 sm:leading-[2.75rem]">{sugestoes.titulo}</p>
          <ul aria-labelledby="home-sugestoes" className="flex flex-wrap gap-2">
            {sugestoes.termos.slice(0, 6).map((t) => (
              <li key={t}>
                <Link
                  href={`/buscar?q=${encodeURIComponent(t)}`}
                  rel="nofollow"
                  prefetch={false}
                  className="inline-flex min-h-11 items-center rounded-full border border-linha bg-white px-4 text-sm font-semibold text-tinta hover:border-marca-escura hover:text-marca-escura transition-colors"
                >
                  {t}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Cara de cupom: linha picotada e os dois recortes na cor do fundo da secao */}
      <div className="cartao-link foco-claro group relative overflow-hidden rounded-[2rem] bg-escuro text-white flex flex-col">
        <div className="absolute inset-0 brilho-marca" aria-hidden="true" />
        <div className="relative flex-1 flex flex-col justify-center p-6 md:p-10">
          <h2 className="font-display text-2xl md:text-3xl lg:text-[2rem] font-extrabold leading-tight">{cupons.titulo}</h2>
          <p className="mt-3 text-white/80 leading-relaxed text-pretty">{cupons.texto}</p>
        </div>
        <div className="relative mx-7 border-t-2 border-dashed border-white/25" aria-hidden="true">
          <span className="absolute -left-10 -top-[0.8rem] w-6 h-6 rounded-full bg-fundo" />
          <span className="absolute -right-10 -top-[0.8rem] w-6 h-6 rounded-full bg-fundo" />
        </div>
        <Link href="/cupons/mercado-livre" className="flex min-h-11 items-center justify-between gap-4 px-6 py-5 md:px-10 md:py-7 font-semibold after:absolute after:inset-0">
          <span className="relative">{cupons.link}</span>
          <span className="relative text-xl leading-none text-laranja transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}

function ComoFunciona() {
  const { passos } = HOME;
  return (
    <section id="como-funciona" className="bg-white border-y border-linha scroll-mt-16">
      <div className="max-w-6xl mx-auto px-4 py-14 md:py-20 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-16 lg:items-center">
        <div className="relative overflow-hidden rounded-[2rem] order-last lg:order-first">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={passos.foto.src} alt={passos.foto.alt} width={960} height={720} loading="lazy" decoding="async" className="w-full aspect-[16/10] lg:aspect-square object-cover" />
          <span className="absolute inset-0 rounded-[2rem] ring-1 ring-inset ring-black/[0.08] pointer-events-none" aria-hidden="true" />
        </div>
        <div>
          <h2 className={TITULO_SECAO}>{passos.titulo}</h2>
          <ol className="mt-8">
            {passos.itens.map((p, i) => (
              <li key={p.titulo} className="relative flex gap-4 pb-6 last:pb-0">
                {i < passos.itens.length - 1 ? <span className="absolute left-5 top-10 bottom-0 w-px bg-tinta/20" aria-hidden="true" /> : null}
                <span className="relative inline-flex w-10 h-10 shrink-0 items-center justify-center rounded-full bg-marinho text-white font-display font-extrabold">{i + 1}</span>
                <div className="pt-1.5">
                  <h3 className="font-semibold text-tinta text-lg leading-snug">{p.titulo}</h3>
                  <p className="mt-1 text-tinta-2 leading-relaxed text-pretty">{p.desc}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-7 text-sm text-tinta-3">{SITE.horario}.</p>
        </div>
      </div>
    </section>
  );
}

function Guias() {
  const { guias } = HOME;
  return (
    <section id="guias" className="grao scroll-mt-16">
      <div className="max-w-6xl mx-auto px-4 py-14 md:py-20">
        <div className="max-w-2xl">
          <h2 className={TITULO_SECAO}>{guias.titulo}</h2>
          <p className="mt-4 text-tinta-2 leading-relaxed text-pretty">{guias.lead}</p>
        </div>
        <div className="mt-8 md:mt-10 grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5">
          {PRINCIPAIS.map((g) => {
            const pagina = paginaServico(g.slug);
            return (
              <article key={g.slug} className="cartao-link group relative flex lg:flex-col overflow-hidden rounded-[1.5rem] border border-linha bg-white">
                {g.foto ? (
                  <div className="relative w-[38%] shrink-0 overflow-hidden lg:w-full lg:aspect-[4/3]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={g.foto} alt="" width={800} height={600} loading="lazy" decoding="async" className="foto-zoom absolute inset-0 h-full w-full object-cover" />
                  </div>
                ) : null}
                <div className="flex flex-1 flex-col p-4 sm:p-6">
                  <h3 className="font-display text-lg sm:text-xl font-bold leading-tight">
                    <Link href={`/guias/${g.slug}`} className="after:absolute after:inset-0 group-hover:text-marca-escura transition-colors">
                      {pagina ? pagina.h1 : g.nome}
                    </Link>
                  </h3>
                  <p className="mt-2 text-sm text-tinta-2 leading-relaxed text-pretty flex-1">{g.desc}</p>
                  <p className="mt-3 lg:mt-5 text-sm font-semibold text-marca-escura">
                    {guias.link} <span aria-hidden="true">→</span>
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Blog: o post mais novo grande e os tres seguintes em linhas (some enquanto nao houver post) */
function Blog() {
  const [destaque, ...outros] = POSTS_ORDENADOS.slice(0, 4);
  if (!destaque) return null;
  return (
    <section className="bg-white border-y border-linha">
      <div className="max-w-6xl mx-auto px-4 py-14 md:py-20">
        <div className="flex items-center justify-between gap-6">
          <h2 className={TITULO_SECAO}>{HOME.blog.titulo}</h2>
          <Link href="/blog" className="inline-flex min-h-11 items-center font-semibold text-marca-escura underline decoration-marca/40 underline-offset-4 hover:decoration-marca-escura">
            {HOME.blog.link}
          </Link>
        </div>
        <div className="mt-6 md:mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_1fr] lg:gap-10">
          <article className="cartao-link group relative overflow-hidden rounded-[1.5rem] border border-linha bg-fundo">
            <div className="relative aspect-video overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={destaque.imagem} alt="" width={1200} height={675} loading="lazy" decoding="async" className="foto-zoom h-full w-full object-cover" />
            </div>
            <div className="p-5 md:p-7">
              <p className="text-sm font-semibold text-marca-escura">{CATEGORIAS[destaque.categoria].nome}</p>
              <h3 className="mt-2 font-display text-xl md:text-2xl font-extrabold leading-tight">
                <Link href={`/blog/${destaque.slug}`} className="after:absolute after:inset-0 group-hover:text-marca-escura transition-colors">
                  {destaque.titulo}
                </Link>
              </h3>
              <p className="mt-2 text-tinta-2 leading-relaxed text-pretty">{destaque.resumo}</p>
            </div>
          </article>
          <ul className="grid content-start gap-5 lg:content-stretch lg:grid-rows-3 lg:gap-0 lg:divide-y lg:divide-linha">
            {outros.map((p) => (
              <li key={p.slug} className="cartao-link group relative flex items-center gap-4 lg:gap-5">
                <div className="relative w-32 sm:w-44 shrink-0 aspect-video overflow-hidden rounded-2xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.imagem} alt="" width={1200} height={675} loading="lazy" decoding="async" className="foto-zoom h-full w-full object-cover" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-base lg:text-lg font-bold leading-snug">
                    <Link href={`/blog/${p.slug}`} className="after:absolute after:inset-0 group-hover:text-marca-escura transition-colors">
                      {p.titulo}
                    </Link>
                  </h3>
                  <p className="mt-1 text-sm text-tinta-3">
                    <time dateTime={p.dataPublicacao}>{dataPorExtenso(p.dataPublicacao)}</time>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <p id="temas-do-blog" className="mr-1 text-sm text-tinta-2">{HOME.blog.temas}</p>
          <ul aria-labelledby="temas-do-blog" className="contents">
            {TEMAS.map((c) => (
              <li key={c}>
                <Link
                  href={`/blog#${c}`}
                  className="inline-flex min-h-11 items-center rounded-full border border-linha bg-fundo px-4 text-sm font-semibold text-tinta hover:border-marca-escura hover:text-marca-escura transition-colors"
                >
                  {CATEGORIAS[c].nome}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Duvidas() {
  const { faq } = HOME;
  return (
    <section id="duvidas" className="scroll-mt-16">
      <div className="max-w-6xl mx-auto px-4 py-14 md:py-20 grid grid-cols-1 gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 className={TITULO_SECAO}>{faq.titulo}</h2>
          <p className="mt-4 text-tinta-2 leading-relaxed text-pretty max-w-sm">
            {faq.leia}{" "}
            <Link href={faq.link.href} className="font-semibold text-marca-escura underline decoration-marca/40 underline-offset-4 hover:decoration-marca-escura">
              {faq.link.label}
            </Link>
          </p>
        </div>
        <div className="divide-y divide-linha rounded-[1.5rem] border border-linha bg-white px-5 md:px-7">
          {FAQ.map((f) => (
            <details key={f.q} className="group">
              <summary className="cursor-pointer list-none flex justify-between items-center gap-4 py-5 font-semibold [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="text-marca-escura text-2xl leading-none group-open:rotate-45 transition-transform" aria-hidden="true">+</span>
              </summary>
              <p className="pb-5 text-tinta-2 leading-relaxed text-pretty">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Chamada() {
  const { cta } = HOME;
  return (
    <section className="max-w-6xl mx-auto px-4">
      <div className="foco-claro relative overflow-hidden rounded-[2rem] bg-escuro text-white px-6 py-10 md:p-14 lg:px-16">
        <div className="absolute inset-0 brilho-marca" aria-hidden="true" />
        <div className="relative grid grid-cols-1 gap-6 md:grid-cols-[1fr_auto] md:items-center md:gap-12">
          <Monograma className="w-24 md:w-56 lg:w-72 h-auto md:order-last" claro />
          <div>
            <h2 className={TITULO_SECAO}>{cta.titulo}</h2>
            <p className="mt-4 text-white/80 leading-relaxed text-pretty max-w-lg">{cta.texto}</p>
            <a
              href={linkWhats(MENSAGENS_CTA.fimHome)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-7 inline-flex w-full sm:w-auto items-center justify-center gap-2 botao-marca font-semibold px-4 sm:px-8 min-h-14"
            >
              <IconeWhats />
              {TEXTOS.agendar} {cta.botaoFim}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
