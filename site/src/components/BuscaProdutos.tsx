"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import FormBusca from "@/components/FormBusca";
import { IconeWhats } from "@/components/Icones";
import { BUSCA } from "@/data/busca";
import { SITE, TEXTOS, linkWhats } from "@/data/site";
import { MENSAGENS_ROTA } from "@/data/whatsapp";
import { emReais, horaSP, leiturasDoTermo, normalizarTermo, notaEscrita, vendasEscritas, type ItemShopee, type LeituraDoSite, type RespostaBusca } from "@/lib/busca";

// A busca da pagina /buscar (23/12/2026). Quem manda e o endereco: buscar troca o ?q=, e a mudanca do ?q= dispara o
// pedido a /api/busca. Assim o link compartilhado, o voltar do navegador e o item do menu funcionam do mesmo jeito.

type Estado =
  | { fase: "inicio" }
  | { fase: "termo" }
  | { fase: "carregando"; termo: string }
  | { fase: "falha"; termo: string; semInternet: boolean }
  | { fase: "pronto"; dados: RespostaBusca };

/** cartoes na tela antes do "Mostrar mais": 24 de uma vez enterram o resto da pagina no celular */
const PRIMEIROS = 12;
/** a funcao desiste em 13 s; aqui, um pouco depois */
const ESPERA_MS = 20000;
const CLASSE_GRADE = "grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4";
const CLASSE_LOJA = "flex items-center justify-center text-center rounded-full border border-tinta/25 bg-white min-h-12 px-2 text-sm font-semibold text-tinta";

/** Le o ?q=. Separado e dentro de Suspense para o resto da pagina sair pronto no HTML (export estatico). */
function LeitorDoEndereco({ aoMudar }: { aoMudar: (q: string | null) => void }) {
  const q = useSearchParams().get("q");
  useEffect(() => {
    aoMudar(q);
  }, [q, aoMudar]);
  return null;
}

export default function BuscaProdutos({ leituras }: { leituras: LeituraDoSite[] }) {
  const [campo, setCampo] = useState("");
  const [estado, setEstado] = useState<Estado>({ fase: "inicio" });
  const pedido = useRef<AbortController | null>(null);

  const buscar = useCallback(async (texto: string, deNovo = false) => {
    pedido.current?.abort();
    const termo = normalizarTermo(texto);
    if (!termo) {
      setEstado({ fase: "termo" });
      return;
    }
    const meu = new AbortController();
    pedido.current = meu;
    setEstado({ fase: "carregando", termo });
    const limite = setTimeout(() => meu.abort(), ESPERA_MS);
    try {
      // "Tentar de novo" nao pode receber de volta a falha que o navegador guardou
      const r = await fetch(`/api/busca?q=${encodeURIComponent(termo)}`, { signal: meu.signal, cache: deNovo ? "reload" : "default" });
      const dados = r.status === 400 ? null : ((await r.json()) as RespostaBusca);
      if (pedido.current !== meu) return;
      if (!dados) setEstado({ fase: "termo" });
      else if (dados.ok && dados.shopee && Array.isArray(dados.lojas)) setEstado({ fase: "pronto", dados });
      else setEstado({ fase: "falha", termo, semInternet: false });
    } catch {
      if (pedido.current !== meu) return;
      setEstado({ fase: "falha", termo, semInternet: navigator.onLine === false });
    } finally {
      clearTimeout(limite);
    }
  }, []);

  useEffect(
    () => () => {
      pedido.current?.abort();
      pedido.current = null;
    },
    [],
  );

  const aoMudarEndereco = useCallback(
    (q: string | null) => {
      setCampo(q ?? "");
      if (q) {
        buscar(q);
        return;
      }
      pedido.current?.abort();
      pedido.current = null;
      setEstado({ fase: "inicio" });
    },
    [buscar],
  );

  function ir(texto: string) {
    const termo = normalizarTermo(texto);
    if (termo && termo !== new URLSearchParams(window.location.search).get("q")) {
      window.history.pushState(null, "", `/buscar?${new URLSearchParams({ q: termo })}`);
    } else {
      buscar(texto);
    }
  }

  const inicio = estado.fase === "inicio" || estado.fase === "termo";
  const termo = estado.fase === "pronto" ? estado.dados.termo : estado.fase === "carregando" || estado.fase === "falha" ? estado.termo : "";
  const relacionadas = useMemo(() => (termo ? leiturasDoTermo(termo, leituras) : []), [termo, leituras]);
  const anuncio =
    estado.fase === "carregando" ? BUSCA.carregando(estado.termo) : estado.fase === "pronto" && estado.dados.shopee.ok ? BUSCA.achou(estado.dados.shopee.itens.length) : "";

  return (
    <>
      <Suspense fallback={null}>
        <LeitorDoEndereco aoMudar={aoMudarEndereco} />
      </Suspense>

      <section className="grao">
        <div className={`max-w-6xl mx-auto px-4 ${inicio ? "pt-10 pb-12 md:pt-20 md:pb-16" : "pt-7 pb-8 md:pt-12 md:pb-10"}`}>
          <p className="eyebrow mb-4">{BUSCA.eyebrow}</p>
          <h1 className={`font-display font-extrabold leading-[1.06] ${inicio ? "text-[2.05rem] sm:text-5xl md:text-6xl" : "text-[1.7rem] sm:text-4xl"}`}>
            {BUSCA.h1} <span className="block texto-degrade pb-1">{BUSCA.h1Destaque}</span>
          </h1>
          {inicio ? <p className="mt-5 text-lg text-tinta-2 leading-relaxed max-w-2xl">{BUSCA.lead}</p> : null}
          <div className={`max-w-2xl ${inicio ? "mt-7" : "mt-5"}`}>
            <FormBusca
              id="busca"
              valor={campo}
              aoDigitar={setCampo}
              erro={estado.fase === "termo" ? BUSCA.avisos.termo : undefined}
              aoEnviar={(e) => {
                e.preventDefault();
                // fecha o teclado do celular para o resultado aparecer
                if (normalizarTermo(campo) && document.activeElement instanceof HTMLElement) document.activeElement.blur();
                ir(campo);
              }}
            />
          </div>
          {inicio ? (
            <div className="mt-6 max-w-2xl">
              <p id="busca-sugestoes" className="text-sm text-tinta-3">{BUSCA.sugestoes.titulo}:</p>
              <ul aria-labelledby="busca-sugestoes" className="mt-3 flex flex-wrap gap-2">
                {BUSCA.sugestoes.termos.map((t) => (
                  <li key={t}>
                    <button type="button" onClick={() => ir(t)} className="cursor-pointer rounded-full border border-linha bg-white min-h-11 px-4 text-sm font-semibold text-tinta hover:border-marca-escura hover:text-marca-escura transition-colors">
                      {t}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </section>

      <p role="status" className="sr-only">{anuncio}</p>

      {inicio ? null : (
        <section className="bg-white border-t border-linha">
          <div className="max-w-6xl mx-auto px-4 py-8 md:py-12">
            {estado.fase === "carregando" ? <Esqueleto termo={estado.termo} /> : null}
            {estado.fase === "falha" ? (
              <Aviso {...(estado.semInternet ? BUSCA.avisos.semInternet : BUSCA.avisos.fora)} deNovo={() => buscar(estado.termo, true)} />
            ) : null}
            {estado.fase === "pronto" ? <Resultado key={`${estado.dados.termo}|${estado.dados.visto}`} dados={estado.dados} deNovo={() => buscar(estado.dados.termo, true)} /> : null}
          </div>
        </section>
      )}

      <section className="bg-white border-y border-linha">
        <div className="max-w-6xl mx-auto px-4 py-10 md:py-12 grid gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-5">
            <div className="flex-1 relative rounded-2xl border border-marca/30 bg-marca-clara p-5 md:p-6 hover:border-marca transition-colors">
              <h2 className="font-display text-xl md:text-2xl font-extrabold leading-tight">{BUSCA.cupons.titulo}</h2>
              <p className="mt-2 text-sm text-tinta-2 leading-relaxed">{BUSCA.cupons.texto}</p>
              <Link href="/cupons/mercado-livre" className="mt-3 inline-block text-sm font-semibold text-marca-escura after:absolute after:inset-0">
                {BUSCA.cupons.link} <span aria-hidden="true">→</span>
              </Link>
            </div>
            {relacionadas.length ? (
              <div className="rounded-2xl border border-linha bg-fundo p-5 md:p-6">
                <h2 className="font-display text-xl font-extrabold leading-tight">{BUSCA.leituras}</h2>
                <ul className="mt-2 divide-y divide-linha">
                  {relacionadas.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="block py-3 leading-snug hover:text-marca-escura">
                        <span className="block text-xs text-tinta-3">{l.tipo}</span>
                        <span className="font-semibold">{l.titulo}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
          <div className="rounded-[2rem] bg-escuro text-white p-7 md:p-8 relative overflow-hidden">
            <div className="absolute inset-0 brilho-marca" aria-hidden="true" />
            <div className="relative">
              <h2 className="font-display text-2xl font-extrabold leading-tight">{BUSCA.grupo.titulo}</h2>
              <p className="mt-3 text-sm text-white/75 leading-relaxed">{BUSCA.grupo.texto}</p>
              <a
                href={linkWhats(MENSAGENS_ROTA["/buscar"])}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 w-full inline-flex items-center justify-center gap-2 botao-marca font-semibold px-6 py-4"
              >
                <IconeWhats />
                {TEXTOS.agendar}
              </a>
              <p className="mt-3 text-xs text-white/60 text-center">{SITE.horario}. Grátis.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function TituloLojas({ termo }: { termo: string }) {
  return (
    <h2 className="text-tinta leading-snug [overflow-wrap:anywhere]">
      {BUSCA.lojas.antes} <strong>{termo}</strong> {BUSCA.lojas.depois}:
    </h2>
  );
}

function Resultado({ dados, deNovo }: { dados: RespostaBusca; deNovo: () => void }) {
  const { termo, shopee, lojas } = dados;
  const [ordem, setOrdem] = useState<keyof typeof BUSCA.shopee.ordens>("relevancia");
  const [tudo, setTudo] = useState(false);
  // O produto buscado vem sempre antes dos acessorios; "menor preco" ordena dentro de cada grupo.
  const itens = ordem === "preco" ? [...shopee.itens].sort((a, b) => Number(a.outro === true) - Number(b.outro === true) || a.preco - b.preco) : shopee.itens;
  const naTela = tudo ? itens : itens.slice(0, PRIMEIROS);
  const produtos = naTela.filter((x) => x.outro !== true);
  const outros = naTela.filter((x) => x.outro === true);
  const soOutros = itens.length > 0 && itens.every((x) => x.outro === true);
  const { avisos } = BUSCA;
  const aviso = !shopee.ok ? (shopee.motivo === "limite" ? avisos.limite : avisos.fora) : itens.length ? null : avisos.vazio;

  return (
    <>
      {lojas.length ? (
        <div className="mb-9">
          <TituloLojas termo={termo} />
          <ul className="mt-3 grid grid-cols-3 gap-2 max-w-2xl">
            {lojas.map((l) => (
              <li key={l.id}>
                <a href={l.url} target="_blank" rel="sponsored nofollow noopener" className={`${CLASSE_LOJA} hover:border-marca-escura hover:text-marca-escura transition-colors`}>
                  {l.nome}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-tinta-3 text-pretty">{BUSCA.lojas.nota}</p>
        </div>
      ) : null}

      {aviso ? (
        <Aviso titulo={aviso.titulo} texto={lojas.length ? aviso.comLojas : aviso.texto} deNovo={shopee.ok ? undefined : deNovo} />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
            <h2 className="font-display text-2xl md:text-3xl font-extrabold leading-tight">{BUSCA.shopee.titulo}</h2>
            <div role="group" aria-label={BUSCA.shopee.ordenar} className="inline-flex rounded-full border border-linha bg-fundo p-1">
              {(Object.keys(BUSCA.shopee.ordens) as (keyof typeof BUSCA.shopee.ordens)[]).map((o) => (
                <button
                  key={o}
                  type="button"
                  aria-pressed={ordem === o}
                  onClick={() => setOrdem(o)}
                  className={`cursor-pointer rounded-full min-h-10 px-4 text-sm font-semibold transition-colors ${ordem === o ? "bg-tinta text-white" : "text-tinta-2 hover:text-marca-escura"}`}
                >
                  {BUSCA.shopee.ordens[o]}
                </button>
              ))}
            </div>
          </div>
          {soOutros ? <p className="mt-3 text-tinta-2 leading-relaxed max-w-3xl text-pretty">{lojas.length ? BUSCA.shopee.soOutros.comLojas : BUSCA.shopee.soOutros.texto}</p> : null}
          {produtos.length ? (
            <ul className={`mt-5 ${CLASSE_GRADE}`}>
              {produtos.map((x) => (
                <Cartao key={x.link} item={x} />
              ))}
            </ul>
          ) : null}
          {outros.length ? (
            <>
              {soOutros ? null : (
                <h3 id="busca-outros" className="mt-10 font-display text-lg md:text-xl font-extrabold leading-tight">
                  {BUSCA.shopee.outros}
                </h3>
              )}
              <ul aria-labelledby={soOutros ? undefined : "busca-outros"} className={`${soOutros ? "mt-5" : "mt-4"} ${CLASSE_GRADE}`}>
                {outros.map((x) => (
                  <Cartao key={x.link} item={x} />
                ))}
              </ul>
            </>
          ) : null}
          {naTela.length < itens.length ? (
            <div className="mt-6 text-center">
              <button type="button" onClick={() => setTudo(true)} className="cursor-pointer rounded-full border border-tinta/25 min-h-12 px-7 font-semibold hover:border-tinta transition-colors">
                {BUSCA.shopee.verMais} ({itens.length - naTela.length})
              </button>
            </div>
          ) : null}
          <p className="mt-6 text-sm text-tinta font-semibold">{BUSCA.shopee.visto(horaSP(dados.visto))}</p>
          <p className="mt-1.5 text-sm text-tinta-2 leading-relaxed max-w-3xl">{BUSCA.shopee.regra}</p>
        </>
      )}
      {lojas.length || !aviso ? <p className="mt-3 text-sm text-tinta-2 leading-relaxed max-w-3xl text-pretty">{BUSCA.afiliado}</p> : null}
    </>
  );
}

function Cartao({ item }: { item: ItemShopee }) {
  const { shopee } = BUSCA;
  const numeros = [item.nota !== null ? `${shopee.nota} ${notaEscrita(item.nota)}` : null, item.vendas !== null ? vendasEscritas(item.vendas) : null].filter(Boolean);
  return (
    <li className="min-w-0 rounded-2xl border border-linha bg-white p-3 md:p-4 flex flex-col">
      {/* a foto repete o nome que vem logo abaixo: alt vazio. referrerPolicy: a loja nao precisa saber a busca. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.foto} alt="" width={320} height={320} loading="lazy" referrerPolicy="no-referrer" className="w-full aspect-square object-contain rounded-xl bg-fundo" />
      <h3 title={item.nome} className="mt-3 text-sm font-semibold leading-snug line-clamp-2 min-h-[2.75em] [overflow-wrap:anywhere]">{item.nome}</h3>
      <p className="mt-2 leading-tight">
        <span className="block text-xs text-tinta-3 min-h-4">{item.precoMax !== null ? shopee.aPartirDe : ""}</span>
        <span className="font-display text-lg md:text-xl font-extrabold tabular-nums">{emReais(item.preco)}</span>
      </p>
      <p className="mt-1.5 text-xs text-tinta-2 leading-relaxed">
        {numeros.map((n) => (
          <span key={n} className="block">{n}</span>
        ))}
      </p>
      {item.selo ? (
        <p className="mt-2">
          <span className="inline-block rounded-full bg-marca-clara border border-marca/30 px-2.5 py-0.5 text-xs font-semibold text-marca-escura">{shopee.selos[item.selo]}</span>
        </p>
      ) : null}
      <div className="mt-auto pt-3">
        <a
          href={item.link}
          target="_blank"
          rel="sponsored nofollow noopener"
          aria-label={`${shopee.botao}: ${item.nome}`}
          className="flex items-center justify-center rounded-full bg-tinta text-white text-sm font-semibold min-h-11 px-2 hover:bg-marca-escura transition-colors"
        >
          {shopee.botao}
        </a>
      </div>
    </li>
  );
}

function Aviso({ titulo, texto, deNovo }: { titulo: string; texto: string; deNovo?: () => void }) {
  return (
    <div role="status" className="rounded-2xl border border-linha bg-fundo p-6 md:p-8">
      <h2 className="font-display text-xl md:text-2xl font-extrabold leading-tight">{titulo}</h2>
      <p className="mt-2 text-tinta-2 leading-relaxed max-w-2xl">{texto}</p>
      {deNovo ? (
        <button type="button" onClick={deNovo} className="mt-5 cursor-pointer botao-marca font-semibold min-h-12 px-7">
          {BUSCA.avisos.deNovo}
        </button>
      ) : null}
    </div>
  );
}

/** O desenho do resultado, vazio, para a tela nao pular quando ele chega */
function Esqueleto({ termo }: { termo: string }) {
  return (
    <div aria-busy="true">
      <TituloLojas termo={termo} />
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="mt-3 grid grid-cols-3 gap-2 max-w-2xl">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 rounded-full bg-fundo-2" />
          ))}
        </div>
        <div className="mt-3 h-5 w-3/4 max-w-sm rounded bg-fundo-2" />
        <div className="mt-9 h-9 w-56 rounded bg-fundo-2" />
        <div className={`mt-5 ${CLASSE_GRADE}`}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl border border-linha p-3 md:p-4">
              <div className="aspect-square rounded-xl bg-fundo-2" />
              <div className="mt-3 h-4 rounded bg-fundo-2" />
              <div className="mt-2 h-4 w-2/3 rounded bg-fundo-2" />
              <div className="mt-4 h-6 w-1/2 rounded bg-fundo-2" />
              <div className="mt-4 h-11 rounded-full bg-fundo-2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
