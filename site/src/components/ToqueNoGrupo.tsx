import { SITE } from "@/data/site";
import { scriptDoToque } from "@/lib/toque.mjs";

// Marca do toque no botao do grupo (26/12/2026): o porque e o como estao em lib/toque.mjs.
// Fica no layout, antes de tudo no <body>, para valer em todas as paginas e antes de o React acordar:
// quem toca no botao com a pagina ainda carregando tambem conta. Um ouvinte so, no documento, entao
// botao novo nao precisa lembrar de nada (mesmo principio do WhatsCliques).
// scripts/check-toque.mjs trava no build: pagina com link do grupo e sem este script nao sai.
export default function ToqueNoGrupo() {
  return <script data-toque-no-grupo="" dangerouslySetInnerHTML={{ __html: scriptDoToque(SITE.grupo) }} />;
}
