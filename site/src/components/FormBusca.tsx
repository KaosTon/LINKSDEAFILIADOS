import type { SubmitEventHandler } from "react";
import { BUSCA } from "@/data/busca";

// Campo da busca de produtos, na home e em /buscar. E um formulario comum que leva a /buscar?q=: funciona antes do
// JavaScript carregar. Em /buscar, BuscaProdutos.tsx controla o valor e busca sem recarregar a pagina.
export default function FormBusca({
  id,
  valor,
  aoDigitar,
  aoEnviar,
  erro,
}: {
  id: string;
  valor?: string;
  aoDigitar?: (v: string) => void;
  aoEnviar?: SubmitEventHandler<HTMLFormElement>;
  erro?: string;
}) {
  return (
    <form action="/buscar" method="get" role="search" onSubmit={aoEnviar} noValidate>
      <label htmlFor={id} className="block text-sm font-semibold text-tinta">
        {BUSCA.campo.rotulo}
      </label>
      <div className="mt-2 flex items-center gap-2 rounded-full border border-tinta-3 bg-white p-1.5 focus-within:border-marca-escura focus-within:ring-2 focus-within:ring-marca-escura/25">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="ml-3 w-5 h-5 shrink-0 text-tinta-3" fill="none" stroke="currentColor" strokeWidth={1.8}>
          <circle cx="11" cy="11" r="6.5" />
          <path strokeLinecap="round" d="m16 16 4.5 4.5" />
        </svg>
        <input
          id={id}
          name="q"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          maxLength={80}
          placeholder={BUSCA.campo.exemplo}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? `${id}-erro` : undefined}
          {...(aoDigitar ? { value: valor ?? "", onChange: (e) => aoDigitar(e.target.value) } : {})}
          className="min-w-0 flex-1 h-11 bg-transparent text-base text-tinta placeholder:text-tinta-3 outline-none"
        />
        <button type="submit" className="shrink-0 h-11 botao-marca font-semibold px-5 sm:px-7 cursor-pointer">
          {BUSCA.campo.botao}
        </button>
      </div>
      {erro ? (
        <p id={`${id}-erro`} role="alert" className="mt-3 text-sm font-semibold text-marca-escura">
          {erro}
        </p>
      ) : null}
    </form>
  );
}
