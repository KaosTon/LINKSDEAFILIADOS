// Marca do toque no botao do grupo (26/12/2026).
//
// O relatorio do grupo contava como gente quem so abria os links do site por programa: em 23/12/2026
// foram 10 cliques em "Entrar no grupo" e, conferidos um a um com os acessos do site, nenhum era de pessoa.
// Programa assim le o endereco do botao no HTML e abre direto; nao toca em nada.
//
// Como funciona, em duas partes:
// 1. Todo link de botao sai do site com "toque=0" (linkWhats, em data/site.ts): "sou de um botao do site e
//    ainda nao fui tocado". Quem le o HTML e abre o endereco chega ao encurtador com esse 0.
// 2. Este script roda antes de tudo na pagina (components/ToqueNoGrupo.tsx, no layout) e, na hora em que
//    alguem toca ou clica num link do grupo, troca o 0 por um numero sorteado ali.
// O encurtador (encurtador/servidor.mjs, na raiz do repo) so conta como toque o link que chega com um numero
// novo, e cada numero vale uma vez. Nada de quem clicou: sem cookie, sem guardar nada no aparelho, e o numero
// nao diz nada sobre a pessoa nem e gravado no servidor (fica so na memoria dele, para nao valer duas vezes).
//
// - isTrusted: so evento que veio do aparelho. Clique fabricado por codigo (elemento.click()) nao marca.
//   Excecao: o fabricado que chega logo depois de um gesto de verdade da pessoa (navigator.userActivation).
//   Fica por garantia para o clique que um leitor de tela, um comando de voz ou uma extensao de teclado
//   dispara pela pessoa, caso o navegador nao o marque como vindo do aparelho (nao deu para conferir em aparelho).
//   Programa que le a pagina sozinho nao tem gesto nenhum antes, e segue sem marcar.
// - pointerdown, click, auxclick e contextmenu: toque e clique comuns, Enter no teclado, clique do meio
//   e "abrir em nova aba". O ultimo evento antes da navegacao e o que vale.
// - Os outros parametros do link ficam (a origem em ?de= e o id da conversao que o PixelMeta poe para
//   quem veio de anuncio: lib/conversao.ts).
// - Qualquer erro e engolido: a marca nunca atrapalha o clique. Sem ela a pessoa entra no grupo do mesmo
//   jeito; so nao entra na conta.
//
// E .mjs (e nao .ts) para a bateria do encurtador (testes/bateria/encurtador.mjs, na raiz do repo) rodar
// este mesmo texto e conferir que o servidor aceita a marca que o site poe.
// Se um dia o site ganhar Content-Security-Policy (public/_headers), este script precisa ser liberado la.

/** Nome do parametro da marca. O encurtador le o mesmo nome (marcaDoToque, em encurtador/servidor.mjs). */
export const PARAMETRO_DO_TOQUE = "toque";

/** O valor com que o link sai do site: botao que ainda nao foi tocado. */
export const SEM_TOQUE = "0";

/** O texto do script que vai dentro da pagina, para o link do grupo dado (SITE.grupo). */
export function scriptDoToque(linkDoGrupo) {
  const { hostname, pathname } = new URL(linkDoGrupo);
  return [
    "(function(){",
    `var H=${JSON.stringify(hostname.replace(/^www\./, ""))},P=${JSON.stringify(pathname)};`,
    "function marca(e){try{",
    "if(!e.isTrusted&&!(navigator.userActivation&&navigator.userActivation.isActive))return;",
    'var a=e.target&&e.target.closest&&e.target.closest("a[href]");',
    "if(!a)return;",
    "var u=new URL(a.href);",
    'if(u.hostname.replace(/^www\\./,"")!==H||u.pathname!==P)return;',
    `u.searchParams.set(${JSON.stringify(PARAMETRO_DO_TOQUE)},(Date.now().toString(36)+Math.random().toString(36).slice(2)+"0000000000").slice(0,20));`,
    'a.setAttribute("href",u.toString());',
    "}catch(_){}}",
    '["pointerdown","click","auxclick","contextmenu"].forEach(function(t){document.addEventListener(t,marca,true)});',
    "})();",
  ].join("");
}
