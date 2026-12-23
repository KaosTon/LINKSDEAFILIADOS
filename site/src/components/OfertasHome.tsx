import { ENTRAR } from "@/data/entrar";
import { HOME } from "@/data/home";
import { LOJAS } from "@/data/site";

// Ofertas reais que já passaram no grupo, no desenho da home (os dados sao os da /entrar). Ate o lg, faixa que rola
// para o lado; do lg em diante, a primeira oferta grande e as outras quatro em 2x2. Os cards nao sao links: sem
// efeito ao passar o mouse, para nao prometer um clique.
export default function OfertasHome() {
  const { provas } = ENTRAR;
  return (
    <div className="grid grid-cols-1 gap-y-6 lg:grid-cols-[1fr_auto] lg:gap-x-10 lg:gap-y-8">
      <div className="px-4">
        <h2 className="font-display text-3xl md:text-4xl font-extrabold leading-tight">{HOME.ofertas.titulo}</h2>
        <p className="mt-3 text-tinta-2 leading-relaxed text-pretty">{provas.nota}</p>
      </div>

      <div
        role="region"
        aria-label={HOME.ofertas.faixa}
        tabIndex={0}
        className="min-w-0 overflow-x-auto snap-x snap-mandatory scroll-px-4 pb-8 -mb-5 lg:col-span-2 lg:row-start-2 lg:overflow-visible lg:pb-0 lg:mb-0"
      >
        <ul className="flex w-max gap-4 px-4 lg:grid lg:w-auto lg:grid-cols-4 lg:grid-rows-2">
          {provas.itens.map((p, i) => (
            <li key={p.img} className={`snap-start shrink-0 w-[min(76vw,20rem)] lg:w-auto ${i === 0 ? "lg:col-span-2 lg:row-span-2" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.img}
                alt={p.alt}
                width={720}
                height={900}
                loading="lazy"
                decoding="async"
                className="h-full w-full rounded-[1.5rem] border border-linha object-cover shadow-[0_18px_40px_-28px_rgba(3,36,81,0.45)]"
              />
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-4 lg:col-start-2 lg:row-start-1 lg:self-end">
        <p id="lojas-das-ofertas" className="mr-1 text-sm text-tinta-2">{HOME.ofertas.lojas}</p>
        <ul aria-labelledby="lojas-das-ofertas" className="contents">
          {LOJAS.map((l) => (
            <li key={l} className="rounded-full bg-fundo-2 px-4 py-1.5 font-display text-sm font-bold text-marinho">{l}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
