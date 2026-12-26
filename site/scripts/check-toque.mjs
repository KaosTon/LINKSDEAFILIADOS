// Trava deste site (nao e motor): toda pagina com link do grupo sai com a marca do toque.
//
// 26/12/2026: o relatorio do grupo passou a contar como clique de gente so o link que chega ao encurtador
// com a marca que o site poe na hora do toque. O link de botao sai com "toque=0" (linkWhats, em
// src/data/site.ts) e o script de src/lib/toque.mjs, montado no layout por components/ToqueNoGrupo.tsx,
// troca o 0 por um numero sorteado quando alguem toca. Se o script sumir de uma pagina, todo toque de
// verdade nos botoes dela passa a contar como acesso automatico e o relatorio diz "nenhum clique" com
// gente clicando. Calado. Se o "toque=0" sumir de um link, o contrario: programa que le a pagina passa por gente.
//
// O build FALHA se, no site ja exportado (out/):
//   1. alguma pagina com link do grupo estiver sem o script, com mais de um, ou com ele depois do link;
//   2. o texto do script na pagina for diferente do que src/lib/toque.mjs gera (alguem mexeu no meio);
//   3. algum link do grupo numa pagina sair sem "toque=0" ou sem a origem, ou escrito de outro jeito
//      (com www ou so o caminho /grupo): tudo isso e link montado fora do linkWhats;
//   4. nenhuma pagina tiver link do grupo (a trava ficou cega: mudou o link ou a pasta).
//
// Roda depois do `next build`, no fim do `npm run build`. 100% local, sem rede.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { PARAMETRO_DO_TOQUE, SEM_TOQUE, scriptDoToque } from "../src/lib/toque.mjs";

const OUT = "out";
const grupo = /\bgrupo:\s*"(https:\/\/[^"]+)"/.exec(readFileSync("src/data/site.ts", "utf8"))?.[1];
if (!grupo) { console.error("✖ check-toque: nao achei o link do grupo em src/data/site.ts"); process.exit(1); }
if (!existsSync(OUT)) { console.error("✖ check-toque: pasta out/ nao existe (o next build rodou?)"); process.exit(1); }

function paginas(dir, lista = []) {
  for (const nome of readdirSync(dir)) {
    const c = join(dir, nome);
    if (statSync(c).isDirectory()) paginas(c, lista);
    else if (nome.endsWith(".html")) lista.push(c);
  }
  return lista;
}

const esperado = scriptDoToque(grupo);
const erros = [];
let comLink = 0, links = 0;
const escapa = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// O link do grupo como o linkWhats escreve e tambem as outras formas que caem no mesmo lugar (com www, sem o
// dominio): assim link montado a mao nao passa calado.
const { hostname, pathname } = new URL(grupo);
const LINK = new RegExp(`href="((?:(?:https?:)?//(?:www\\.)?${escapa(hostname.replace(/^www\./, ""))})?${escapa(pathname)}(?:[?#][^"]*)?)"`, "g");
for (const arq of paginas(OUT)) {
  const html = readFileSync(arq, "utf8");
  const achados = [...html.matchAll(LINK)];
  if (!achados.length) continue;
  const link = achados[0].index;
  comLink++;
  const scripts = [...html.matchAll(/<script\b[^>]*\bdata-toque-no-grupo\b[^>]*>([\s\S]*?)<\/script>/g)];
  if (scripts.length !== 1) { erros.push(`${arq}: ${scripts.length} script(s) da marca do toque (tem que ser 1)`); continue; }
  if (scripts[0][1] !== esperado) erros.push(`${arq}: o script da marca do toque nao e o de src/lib/toque.mjs`);
  if (scripts[0].index > link) erros.push(`${arq}: o script da marca do toque vem depois do link do grupo`);
  for (const m of achados) {
    links++;
    let u = null;
    try { u = new URL(m[1].replace(/&amp;/g, "&"), grupo); } catch { u = null; }
    if (!u || !m[1].startsWith(grupo) || u.searchParams.get(PARAMETRO_DO_TOQUE) !== SEM_TOQUE || !u.searchParams.get("de")) {
      erros.push(`${arq}: link do grupo fora do padrao (sem "${PARAMETRO_DO_TOQUE}=${SEM_TOQUE}", sem origem, com www ou so o caminho; use linkWhats, de src/data/site.ts): ${m[1].slice(0, 90)}`);
    }
  }
}
if (!comLink) erros.push(`nenhuma pagina de ${OUT}/ tem link para ${grupo}: a trava nao conferiu nada`);

if (erros.length) {
  console.error(`✖ check-toque: ${erros.length} problema(s)`);
  for (const e of erros.slice(0, 20)) console.error("  " + e);
  console.error("  O ToqueNoGrupo fica no layout (src/app/layout.tsx), antes de tudo no <body>.");
  process.exit(1);
}
console.log(`✓ check-toque: ${comLink} pagina(s) e ${links} link(s) do grupo, todos com a marca do toque`);
