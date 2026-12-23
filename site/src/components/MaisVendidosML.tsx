"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BUSCA } from "@/data/busca";
import type { ItemMl, RespostaMl } from "@/lib/busca";

// Bloco "Mais vendidos no Mercado Livre" da pagina /buscar (23/12/2026). Vem de /api/busca?q=...&so=ml, pedido junto com
// a lista da Shopee e sem depender dela. A API do Mercado Livre nao entrega preco: o cartao tem foto e nome, e leva a
// pagina do produto. E um quadro proprio, com o nome da loja, porque os termos da API pedem para nao misturar o conteudo
// deles com o de outra loja. Falhou ou veio vazio, o bloco some sem aviso: os botoes das lojas continuam logo acima.

/** a funcao espera o fluxo por ate 10 s; aqui, um pouco depois */
const ESPERA_ML_MS = 12000;
const CLASSE_QUADRO = "mb-10 rounded-2xl border border-linha bg-fundo p-4 md:p-6 overflow-hidden";
/** a largura dos cartoes deixa sempre o ultimo cortado, para mostrar que a fileira anda */
const CLASSE_CARTAO = "snap-start shrink-0 w-[44%] sm:w-[27%] md:w-[22%] lg:w-[17.5%]";
const CLASSE_FILEIRA = "-mx-4 px-4 md:-mx-6 md:px-6 py-1 flex gap-3 md:gap-4";
const CLASSE_RODAPE = "mt-3 md:min-h-11 flex items-center justify-between gap-6";
const CLASSE_FOCO = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca-escura";

/** A lista de uma categoria, ou null se falhou, demorou ou veio vazia. */
async function pedirLista(termo: string, c: number, sinal: AbortSignal): Promise<RespostaMl | null> {
  const meu = new AbortController();
  const parar = () => meu.abort();
  sinal.addEventListener("abort", parar, { once: true });
  const limite = setTimeout(parar, ESPERA_ML_MS);
  try {
    const r = await fetch(`/api/busca?${new URLSearchParams({ q: termo, so: "ml", c: String(c) })}`, { signal: meu.signal });
    const d = r.ok ? ((await r.json()) as RespostaMl | { ok: false }) : null;
    return d?.ok && Array.isArray(d.itens) && d.itens.length && d.categorias?.[d.escolhida] ? d : null;
  } catch {
    return null;
  } finally {
    clearTimeout(limite);
    sinal.removeEventListener("abort", parar);
  }
}

type Troca = { c: number; falhou: boolean };
export type MaisVendidosDoTermo = {
  /** undefined = ainda nao chegou; null = nao ha lista */
  dados: RespostaMl | null | undefined;
  troca: Troca | null;
  trocar: (c: number) => void;
  deNovo: () => void;
};

/** Pede a lista assim que o termo muda; termo vazio nao pede nada. */
export function useMaisVendidos(termo: string): MaisVendidosDoTermo {
  const [estado, setEstado] = useState<{ termo: string; dados: RespostaMl | null; troca: Troca | null } | null>(null);
  const [vez, setVez] = useState(0);
  const pedidoDaTroca = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!termo) return;
    const meu = new AbortController();
    pedirLista(termo, 0, meu.signal).then((dados) => {
      if (!meu.signal.aborted) setEstado({ termo, dados, troca: null });
    });
    return () => {
      meu.abort();
      pedidoDaTroca.current?.abort();
    };
  }, [termo, vez]);

  // a resposta de outro termo nao vale para este
  const atual = estado?.termo === termo ? estado : null;

  const trocar = useCallback(
    (c: number) => {
      pedidoDaTroca.current?.abort();
      const meu = new AbortController();
      pedidoDaTroca.current = meu;
      setEstado((e) => (e?.termo === termo ? { ...e, troca: { c, falhou: false } } : e));
      pedirLista(termo, c, meu.signal).then((dados) => {
        if (meu.signal.aborted) return;
        // falhou: fica a lista que ja estava na tela
        setEstado((e) => (e?.termo !== termo ? e : dados ? { termo, dados, troca: null } : { ...e, troca: { c, falhou: true } }));
      });
    },
    [termo],
  );

  const semLista = atual?.dados === null;
  const deNovo = useCallback(() => {
    if (!semLista) return;
    setEstado(null);
    setVez((v) => v + 1);
  }, [semLista]);

  return { dados: atual?.dados, troca: atual?.troca ?? null, trocar, deNovo };
}

export default function MaisVendidosML({ ml }: { ml: MaisVendidosDoTermo }) {
  const { dados, troca, trocar } = ml;
  if (dados === null) return null;
  if (!dados) return <EsqueletoML />;
  const { categorias, escolhida, itens } = dados;
  const pedindo = troca && !troca.falhou ? troca.c : null;
  const marcada = pedindo ?? escolhida;
  return (
    <section aria-labelledby="mais-vendidos-ml" className={CLASSE_QUADRO}>
      <Titulo categoria={categorias[escolhida].nome} />
      {categorias.length > 1 ? (
        <div role="group" aria-label={BUSCA.ml.categorias} className="mt-3 -mx-4 px-4 md:-mx-6 md:px-6 py-1 flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {categorias.map((c, i) => (
            <button
              key={c.nome}
              type="button"
              aria-pressed={marcada === i}
              onClick={() => (marcada === i ? undefined : trocar(i))}
              className={`shrink-0 cursor-pointer rounded-full border min-h-11 px-4 text-sm font-semibold transition-colors ${CLASSE_FOCO} ${marcada === i ? "border-tinta bg-tinta text-white" : "border-linha bg-white text-tinta-2 hover:border-marca-escura hover:text-marca-escura"}`}
            >
              {c.nome}
            </button>
          ))}
        </div>
      ) : null}
      {/* so fala da troca de categoria; o texto so aparece na tela quando ela falha */}
      <p role="status" className={troca?.falhou ? "mt-3 text-sm font-semibold text-tinta" : "sr-only"}>
        {pedindo !== null ? BUSCA.carregando(categorias[pedindo]?.nome ?? "") : troca?.falhou ? BUSCA.ml.falhou : ""}
      </p>
      {/* a chave volta a fileira ao comeco quando a categoria muda */}
      <Fileira key={escolhida} itens={itens} ocupada={pedindo !== null} />
    </section>
  );
}

/** categoria ausente = ainda nao chegou: a linha dela fica reservada, para a tela nao pular */
function Titulo({ categoria }: { categoria?: string }) {
  return (
    <h2 id="mais-vendidos-ml" className="font-display text-2xl md:text-3xl font-extrabold leading-tight">
      {BUSCA.ml.titulo}{" "}
      <span className="block mt-1 text-lg md:text-xl text-marca-escura [overflow-wrap:anywhere]">
        {categoria ? BUSCA.ml.em(categoria) : <span aria-hidden="true" className="inline-block h-[0.8em] w-40 rounded bg-fundo-2 motion-safe:animate-pulse" />}
      </span>
    </h2>
  );
}

const Nota = () => <p className="text-sm text-tinta-2 leading-relaxed text-pretty">{BUSCA.ml.nota}</p>;

function Fileira({ itens, ocupada }: { itens: ItemMl[]; ocupada: boolean }) {
  const lista = useRef<HTMLUListElement>(null);
  // se ainda ha cartao para cada lado; com os dois false nao ha o que rolar e as setas nao aparecem
  const [lados, setLados] = useState({ antes: false, depois: false });
  const medir = useCallback(() => {
    const el = lista.current;
    if (!el) return;
    const antes = el.scrollLeft > 4;
    const depois = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setLados((l) => (l.antes === antes && l.depois === depois ? l : { antes, depois }));
  }, []);
  useEffect(() => {
    const el = lista.current;
    if (!el) return;
    const olho = new ResizeObserver(medir);
    olho.observe(el);
    return () => olho.disconnect();
  }, [medir]);
  const andar = (sentido: 1 | -1) => {
    const el = lista.current;
    const suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el?.scrollBy({ left: sentido * el.clientWidth * 0.8, behavior: suave ? "smooth" : "auto" });
  };
  const seta = (sentido: 1 | -1, pode: boolean, nome: string) => (
    // aria-disabled em vez de disabled: no fim da fileira, quem usa o teclado nao perde o foco
    <button type="button" aria-label={nome} aria-disabled={!pode} onClick={() => (pode ? andar(sentido) : undefined)} className={`grid place-items-center w-11 h-11 rounded-full border border-tinta/25 bg-white text-tinta font-semibold ${CLASSE_FOCO} ${pode ? "cursor-pointer hover:border-marca-escura hover:text-marca-escura transition-colors" : "opacity-40 cursor-default"}`}>
      <span aria-hidden="true">{sentido === 1 ? "→" : "←"}</span>
    </button>
  );
  return (
    <>
      <ul ref={lista} onScroll={medir} aria-labelledby="mais-vendidos-ml" aria-busy={ocupada} className={`mt-3 ${CLASSE_FILEIRA} overflow-x-auto snap-x snap-mandatory scroll-px-4 md:scroll-px-6 [scrollbar-width:none] transition-opacity ${ocupada ? "opacity-50" : ""}`}>
        {itens.map((x) => (
          <li key={x.id} className={CLASSE_CARTAO}>
            <a href={x.link} target="_blank" rel="sponsored nofollow noopener" title={x.nome} className={`group h-full flex flex-col rounded-2xl border border-linha bg-white p-3 hover:border-marca-escura transition-colors ${CLASSE_FOCO}`}>
              {/* a foto repete o nome que vem logo abaixo: alt vazio. referrerPolicy: a loja nao precisa saber a busca. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={x.foto} alt="" width={320} height={320} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="w-full aspect-square object-contain rounded-xl bg-white" />
              {/* sem preco, o nome e a informacao do cartao: no celular, mais estreito, ele ganha uma linha */}
              <span className="mt-3 text-sm font-semibold leading-snug line-clamp-3 min-h-[4.125em] sm:line-clamp-2 sm:min-h-[2.75em] [overflow-wrap:anywhere]">{x.nome}</span>
              <span className="mt-2 text-xs font-semibold text-marca-escura group-hover:underline underline-offset-2">{BUSCA.ml.ver}</span>
            </a>
          </li>
        ))}
      </ul>
      <div className={CLASSE_RODAPE}>
        <Nota />
        {lados.antes || lados.depois ? (
          <div className="hidden md:flex gap-2">
            {seta(-1, lados.antes, BUSCA.ml.anteriores)}
            {seta(1, lados.depois, BUSCA.ml.proximos)}
          </div>
        ) : null}
      </div>
    </>
  );
}

/** O desenho do bloco, vazio, enquanto a lista nao chega. */
function EsqueletoML() {
  return (
    <div className={CLASSE_QUADRO}>
      <Titulo />
      <div aria-hidden="true" className="mt-3 py-1 flex gap-2 motion-safe:animate-pulse">
        <div className="h-11 w-32 shrink-0 rounded-full bg-fundo-2" />
        <div className="h-11 w-40 shrink-0 rounded-full bg-fundo-2" />
      </div>
      <div aria-hidden="true" className={`mt-3 ${CLASSE_FILEIRA} overflow-hidden motion-safe:animate-pulse`}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className={`${CLASSE_CARTAO} rounded-2xl border border-linha bg-white p-3`}>
            <div className="aspect-square rounded-xl bg-fundo-2" />
            <div className="mt-3 h-[3.6rem] sm:h-[2.4rem] rounded bg-fundo-2" />
            <div className="mt-2 h-4 w-2/3 rounded bg-fundo-2" />
          </div>
        ))}
      </div>
      <div className={CLASSE_RODAPE}>
        <Nota />
      </div>
    </div>
  );
}
