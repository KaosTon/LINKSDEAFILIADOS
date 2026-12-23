"use client";

import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type Ref } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import FormBusca from "@/components/FormBusca";
import { IconeWhats } from "@/components/Icones";
import MaisVendidosML, { useMaisVendidos } from "@/components/MaisVendidosML";
import { BUSCA } from "@/data/busca";
import { SITE, TEXTOS, linkWhats } from "@/data/site";
import { MENSAGENS_ROTA } from "@/data/whatsapp";
import { emReais, horaSP, leiturasDoTermo, normalizarTermo, notaEscrita, vendasEscritas, type ItemShopee, type LeituraDoSite, type Loja, type RespostaBusca, type RespostaLojas } from "@/lib/busca";

// A busca da pagina /buscar (23/12/2026). Quem manda e o endereco: buscar troca o ?q=, e a mudanca do ?q= dispara o
// pedido a /api/busca. Assim o link compartilhado, o voltar do navegador e o item do menu funcionam do mesmo jeito.

// lojas = os botoes das outras lojas, que chegam antes da lista da Shopee e valem mesmo se ela falhar
type Estado =
  | { fase: "inicio" }
  | { fase: "termo" }
  | { fase: "carregando"; termo: string; lojas: Loja[] }
  | { fase: "falha"; termo: string; semInternet: boolean; lojas: Loja[] }
  | { fase: "pronto"; dados: RespostaBusca };

type TextoAviso = { titulo: string; texto: string; comLojas?: string };

/** cartoes na tela antes do "Mostrar mais": 24 de uma vez enterram o resto da pagina no celular */
const PRIMEIROS = 12;
/** a funcao espera a busca por ate 17 s; aqui, um pouco depois */
const ESPERA_MS = 20000;
// Busca feita na home abre /buscar?q= do zero, e o HTML e um so para qualquer endereco: a apresentacao aparecia inteira e
// encolhia quando o React lia o ?q=. Este script roda antes do primeiro desenho e deixa a tela ja compacta, com o
// esqueleto no lugar do resultado. Dali em diante quem cuida do atributo e o React.
const COMPACTA_ANTES_DO_REACT = `if(new URLSearchParams(location.search).get("q"))document.currentScript.parentElement.setAttribute("data-compacta","")`;
const CLASSE_GRADE = "grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4";
const CLASSE_LOJA = "flex items-center justify-center text-center rounded-full border border-tinta/25 bg-white min-h-12 px-2 text-sm font-semibold text-tinta";

/** O aviso no lugar da lista da Shopee, quando ela nao veio ou veio vazia. null = ha lista. */
function avisoDaShopee({ shopee }: RespostaBusca): TextoAviso | null {
  const { avisos } = BUSCA;
  if (!shopee.ok) return shopee.motivo === "limite" ? avisos.limite : shopee.motivo === "desligada" ? avisos.pausa : avisos.fora;
  return shopee.itens.length ? null : avisos.vazio;
}

const textoDoAviso = (aviso: TextoAviso, temLojas: boolean) => (temLojas && aviso.comLojas ? aviso.comLojas : aviso.texto);

/** Le o ?q=. Separado e dentro de Suspense para o resto da pagina sair pronto no HTML (export estatico). */
function LeitorDoEndereco({ aoMudar }: { aoMudar: (q: string | null) => void }) {
  const q = useSearchParams().get("q");
  // antes de desenhar: quem chega por um link do site nao ve a apresentacao piscar
  useLayoutEffect(() => {
    aoMudar(q);
  }, [q, aoMudar]);
  return null;
}

export default function BuscaProdutos({ leituras }: { leituras: LeituraDoSite[] }) {
  const [campo, setCampo] = useState("");
  const [estado, setEstado] = useState<Estado>({ fase: "inicio" });
  const pedido = useRef<AbortController | null>(null);
  const regiao = useRef<HTMLElement>(null);
  const topo = useRef<HTMLElement>(null);

  const buscar = useCallback(async (texto: string, deNovo = false) => {
    pedido.current?.abort();
    // sem isto, o pedido cancelado acima ainda se acharia o atual e trocaria o aviso de termo por um de falha
    pedido.current = null;
    const termo = normalizarTermo(texto);
    if (!termo) {
      setEstado({ fase: "termo" });
      return;
    }
    const meu = new AbortController();
    pedido.current = meu;
    setEstado({ fase: "carregando", termo, lojas: [] });
    const limite = setTimeout(() => meu.abort(), ESPERA_MS);
    const endereco = `/api/busca?q=${encodeURIComponent(termo)}`;
    // Os botoes das outras lojas nao dependem da Shopee: chegam antes e ja ficam valendo, mesmo se a lista falhar.
    fetch(`${endereco}&so=lojas`, { signal: meu.signal })
      .then((r) => (r.ok ? (r.json() as Promise<RespostaLojas>) : null))
      .then((d) => {
        const lojas = d && Array.isArray(d.lojas) ? d.lojas : [];
        if (lojas.length && pedido.current === meu) setEstado((e) => ((e.fase === "carregando" || e.fase === "falha") && e.termo === termo ? { ...e, lojas } : e));
      })
      .catch(() => {
        // sem os botoes adiantados: eles vem junto com a lista
      });
    const lojasDe = (e: Estado) => (e.fase === "carregando" && e.termo === termo ? e.lojas : []);
    try {
      // "Tentar de novo" nao pode receber de volta a falha que o navegador guardou
      const r = await fetch(endereco, { signal: meu.signal, cache: deNovo ? "reload" : "default" });
      const dados = r.status === 400 ? null : ((await r.json()) as RespostaBusca);
      if (pedido.current !== meu) return;
      if (!dados) setEstado({ fase: "termo" });
      else if (dados.ok && dados.shopee && Array.isArray(dados.lojas)) setEstado({ fase: "pronto", dados });
      else setEstado((e) => ({ fase: "falha", termo, semInternet: false, lojas: lojasDe(e) }));
    } catch {
      if (pedido.current !== meu) return;
      setEstado((e) => ({ fase: "falha", termo, semInternet: navigator.onLine === false, lojas: lojasDe(e) }));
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

  const inicio = estado.fase === "inicio" || estado.fase === "termo";
  // no inicio o esqueleto ja esta no HTML, escondido: ele aparece se a pagina abrir com uma busca
  const esperando = inicio || estado.fase === "carregando";
  useLayoutEffect(() => {
    // o endereco trouxe um termo que nao da para buscar: volta a apresentacao
    if (estado.fase === "termo") topo.current?.removeAttribute("data-compacta");
  }, [estado.fase]);
  const termo = estado.fase === "pronto" ? estado.dados.termo : estado.fase === "carregando" || estado.fase === "falha" ? estado.termo : "";
  // sai junto com o pedido da Shopee e chega bem antes
  const ml = useMaisVendidos(termo);

  function ir(texto: string) {
    const termo = normalizarTermo(texto);
    if (termo && termo !== new URLSearchParams(window.location.search).get("q")) {
      window.history.pushState(null, "", `/buscar?${new URLSearchParams({ q: termo })}`);
    } else {
      buscar(texto);
      ml.deNovo();
    }
  }

  function deNovo(texto: string) {
    // o botao some junto com o aviso: o foco vai para a area do resultado, em vez de se perder
    regiao.current?.focus();
    buscar(texto, true);
    ml.deNovo();
  }

  const lojas = estado.fase === "pronto" ? estado.dados.lojas : estado.fase === "carregando" || estado.fase === "falha" ? estado.lojas : [];
  const relacionadas = useMemo(() => (termo ? leiturasDoTermo(termo, leituras) : []), [termo, leituras]);
  const falha: TextoAviso | null = estado.fase === "falha" ? (estado.semInternet ? BUSCA.avisos.semInternet : BUSCA.avisos.fora) : null;
  const avisoPronto = estado.fase === "pronto" ? avisoDaShopee(estado.dados) : null;
  // Um lugar so fala com o leitor de tela, e ele ja esta na pagina antes da busca: aviso que nasce pronto nem sempre e
  // lido. Do aviso vai so o titulo; o resto esta escrito logo abaixo, e repetir faria o leitor ouvir duas vezes.
  const anuncio =
    estado.fase === "carregando"
      ? BUSCA.carregando(estado.termo)
      : estado.fase === "falha" && falha
        ? falha.titulo
        : estado.fase === "pronto"
          ? (avisoPronto?.titulo ?? BUSCA.achou(estado.dados.shopee.itens.length))
          : "";

  return (
    <>
      <Suspense fallback={null}>
        <LeitorDoEndereco aoMudar={aoMudarEndereco} />
      </Suspense>

      {/* o atributo pode ter vindo do script: o React nao o conhece no primeiro desenho */}
      <section ref={topo} data-compacta={inicio ? undefined : ""} suppressHydrationWarning className="grao group/topo peer/topo">
        <script dangerouslySetInnerHTML={{ __html: COMPACTA_ANTES_DO_REACT }} />
        <div className="max-w-6xl mx-auto px-4 pt-10 pb-12 md:pt-20 md:pb-16 group-data-[compacta]/topo:pt-7 group-data-[compacta]/topo:pb-8 md:group-data-[compacta]/topo:pt-12 md:group-data-[compacta]/topo:pb-10">
          <p className="eyebrow mb-4">{BUSCA.eyebrow}</p>
          <h1 className="font-display font-extrabold leading-[1.06] text-[2.05rem] sm:text-5xl md:text-6xl group-data-[compacta]/topo:text-[1.7rem] sm:group-data-[compacta]/topo:text-4xl">
            {BUSCA.h1} <span className="block texto-degrade pb-1">{BUSCA.h1Destaque}</span>
          </h1>
          <p className="mt-5 text-lg text-tinta-2 leading-relaxed max-w-2xl group-data-[compacta]/topo:hidden">{BUSCA.lead}</p>
          <div className="max-w-2xl mt-7 group-data-[compacta]/topo:mt-5">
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
          <div className="mt-6 max-w-2xl group-data-[compacta]/topo:hidden">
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
        </div>
      </section>

      <p role="status" className="sr-only">{anuncio}</p>

      <section ref={regiao} tabIndex={-1} aria-label={BUSCA.resultado} className="hidden peer-data-[compacta]/topo:block bg-white border-t border-linha outline-none">
        <div className="max-w-6xl mx-auto px-4 py-8 md:py-12">
          {/* os botoes e o bloco do Mercado Livre ficam fora das fases da Shopee: a lista dela chega sem mexer neles */}
          {lojas.length || esperando ? <Lojas termo={termo} lojas={lojas.length ? lojas : null} /> : null}
          <MaisVendidosML ml={ml} />
          {esperando ? <Esqueleto /> : null}
          {estado.fase === "falha" && falha ? <Aviso titulo={falha.titulo} texto={textoDoAviso(falha, lojas.length > 0)} deNovo={() => deNovo(estado.termo)} /> : null}
          {estado.fase === "pronto" ? <Resultado key={`${estado.dados.termo}|${estado.dados.visto}`} dados={estado.dados} deNovo={() => deNovo(estado.dados.termo)} /> : null}
          {lojas.length || ml.dados || (estado.fase === "pronto" && !avisoPronto) ? <Afiliado /> : null}
        </div>
      </section>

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

/** Os botoes das outras lojas. lojas null = ainda nao chegaram: o mesmo desenho, vazio, para a tela nao pular. */
function Lojas({ termo, lojas }: { termo: string; lojas: Loja[] | null }) {
  return (
    <div className="mb-9">
      <TituloLojas termo={termo} />
      {lojas ? (
        <ul className="mt-3 grid grid-cols-3 gap-2 max-w-2xl">
          {lojas.map((l) => (
            <li key={l.id}>
              <a href={l.url} target="_blank" rel="sponsored nofollow noopener" className={`${CLASSE_LOJA} hover:border-marca-escura hover:text-marca-escura transition-colors`}>
                {l.nome}
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <div aria-hidden="true" className="mt-3 grid grid-cols-3 gap-2 max-w-2xl motion-safe:animate-pulse">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 rounded-full bg-fundo-2" />
          ))}
        </div>
      )}
      <p className="mt-3 text-sm text-tinta-3 text-pretty">{BUSCA.lojas.nota}</p>
    </div>
  );
}

/** O aviso de link de afiliado: aparece sempre que ha botao de loja ou produto na tela */
function Afiliado() {
  return <p className="mt-3 text-sm text-tinta-2 leading-relaxed max-w-3xl text-pretty">{BUSCA.afiliado}</p>;
}

function Resultado({ dados, deNovo }: { dados: RespostaBusca; deNovo: () => void }) {
  const { shopee, lojas } = dados;
  const [ordem, setOrdem] = useState<keyof typeof BUSCA.shopee.ordens>("relevancia");
  const [tudo, setTudo] = useState(false);
  const primeiroNovo = useRef<HTMLAnchorElement>(null);
  // "Mostrar mais" some ao ser tocado: o foco segue para o primeiro cartao novo
  useEffect(() => {
    if (tudo) primeiroNovo.current?.focus();
  }, [tudo]);
  // O produto buscado vem sempre antes dos acessorios; "menor preco" ordena dentro de cada grupo.
  const itens = ordem === "preco" ? [...shopee.itens].sort((a, b) => Number(a.outro === true) - Number(b.outro === true) || a.preco - b.preco) : shopee.itens;
  const naTela = tudo ? itens : itens.slice(0, PRIMEIROS);
  const produtos = naTela.filter((x) => x.outro !== true);
  const outros = naTela.filter((x) => x.outro === true);
  const soOutros = itens.length > 0 && itens.every((x) => x.outro === true);
  const aviso = avisoDaShopee(dados);
  // nas duas ordens o produto vem antes do acessorio: o primeiro cartao novo e sempre o de numero PRIMEIROS
  const cartao = (x: ItemShopee) => <Cartao key={x.link} item={x} refLink={tudo && x === itens[PRIMEIROS] ? primeiroNovo : undefined} />;

  return (
    <>
      {aviso ? (
        // lista pausada: tentar de novo nao adianta
        <Aviso titulo={aviso.titulo} texto={textoDoAviso(aviso, lojas.length > 0)} deNovo={shopee.ok || shopee.motivo === "desligada" ? undefined : deNovo} />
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
            <ul className={`mt-5 ${CLASSE_GRADE}`}>{produtos.map(cartao)}</ul>
          ) : null}
          {outros.length ? (
            <>
              {soOutros ? null : (
                <h3 id="busca-outros" className="mt-10 font-display text-lg md:text-xl font-extrabold leading-tight">
                  {BUSCA.shopee.outros}
                </h3>
              )}
              <ul aria-labelledby={soOutros ? undefined : "busca-outros"} className={`${soOutros ? "mt-5" : "mt-4"} ${CLASSE_GRADE}`}>
                {outros.map(cartao)}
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
    </>
  );
}

function Cartao({ item, refLink }: { item: ItemShopee; refLink?: Ref<HTMLAnchorElement> }) {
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
          ref={refLink}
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

/** Quem avisa o leitor de tela e o anuncio la de cima, que ja esta na pagina; aqui e so o desenho. */
function Aviso({ titulo, texto, deNovo }: { titulo: string; texto: string; deNovo?: () => void }) {
  return (
    <div className="rounded-2xl border border-linha bg-fundo p-6 md:p-8">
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

/** A tela enquanto a lista da Shopee nao chega: o desenho do resultado, vazio, para ela nao pular depois. */
function Esqueleto() {
  return (
    <>
      {/* a mesma linha do resultado: o aviso ocupa o lugar e a altura do seletor de ordem, e nada muda de lugar depois */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <h2 className="font-display text-2xl md:text-3xl font-extrabold leading-tight">{BUSCA.shopee.titulo}</h2>
        <p className="flex items-center min-h-[50px] text-tinta-2 leading-snug">{BUSCA.shopee.buscando}</p>
      </div>
      <div aria-hidden="true" className={`mt-5 ${CLASSE_GRADE} motion-safe:animate-pulse`}>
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
    </>
  );
}
