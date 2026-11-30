import Image from "next/image";
import Link from "next/link";
import type { ProdutoPost } from "@/data/blog";

// Produtos reais dentro de um post de lista (30/11/2026, DOCS/BLOG.md §6). Entra onde o conteudo tem o marcador
// <!--produtos-->. Sem preco no card (preco muda todo dia; o botao leva ao preco de hoje na loja). O link e o
// curto do encurtador, com a etiqueta de afiliado e a campanha do post, para contar os cliques do blog a parte.
export function AvisoAfiliado({ ordem }: { ordem?: string }) {
  return (
    <p className="mt-5 rounded-2xl border border-linha bg-white p-4 text-sm text-tinta-2 leading-relaxed">
      <strong className="text-tinta">Transparência:</strong> os botões deste post são links de afiliado. Se você comprar por eles, o Tem Descontos
      pode ganhar uma comissão, sem nenhum custo a mais para você. {ordem || "A ordem da lista segue o ranking da loja, não a comissão."}{" "}
      <Link href="/blog/link-de-afiliado-o-preco-muda" className="underline decoration-linha underline-offset-4 hover:decoration-marca">
        Como funciona o link de afiliado
      </Link>
      .
    </p>
  );
}

export default function ProdutosDoPost({ produtos }: { produtos: ProdutoPost[] }) {
  return (
    <ol className="not-prose my-10 space-y-6 list-none p-0">
      {produtos.map((x, i) => (
        <li key={x.link} className="rounded-2xl border border-linha bg-white p-5 md:p-6">
          <div className="flex flex-col sm:flex-row gap-5">
            <div className="relative w-36 mx-auto sm:mx-0 sm:w-40 aspect-square shrink-0 rounded-xl overflow-hidden bg-white">
              <Image src={x.foto} alt={x.nome} fill sizes="160px" className="object-contain" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] uppercase tracking-[0.18em] font-semibold text-marca-escura">{x.posicao || `${i + 1}º`}</p>
              <h3 className="mt-1 font-display text-xl md:text-2xl font-extrabold leading-tight text-tinta">{x.nome}</h3>
              <ul className="mt-3 space-y-1.5 text-tinta-2 leading-relaxed">
                {x.destaques.map((d) => (
                  <li key={d} className="flex gap-2.5">
                    <span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-marca shrink-0" aria-hidden="true" />
                    {d}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-tinta leading-relaxed"><strong>Para quem é:</strong> {x.paraQuem}</p>
              {x.atencao ? <p className="mt-2 text-tinta-2 leading-relaxed"><strong className="text-tinta">Atenção:</strong> {x.atencao}</p> : null}
              <a
                href={x.link}
                target="_blank"
                rel="sponsored nofollow noopener"
                className="mt-4 inline-flex items-center justify-center botao-marca font-semibold px-5 py-3"
              >
                Ver preço de hoje no {x.loja}
              </a>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
