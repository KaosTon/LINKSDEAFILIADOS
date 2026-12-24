// Trava deste site (nao e motor): tamanho do post e post esquecido fora do Google.
//
// 1. TAMANHO. Regra da fabrica (METODO §2.1 e §3, medida na Virtus em 11/11/2026): faixa fixa de palavras por site, e
//    limite que so avisa nao segura. Medido aqui em 24/12/2026 pela inspecao do Search Console, nos 28 posts que o
//    Google ja tinha lido: com menos de 1.200 palavras ele leu e nao indexou 4 de 6; com 1.200 ou mais, 5 de 22.
//    Amostra pequena (vale como indicio): remedir em junho de 2027. O numero mora aqui e e repetido em
//    DOCS/QUALIDADE.md §2 e DOCS/BLOG-AUTOMATICO.md §2: mudou aqui, muda la.
//    So barra post NOVO. Post antigo nao se mexe por causa de tamanho; quem escolhe o que melhorar e o Search Console.
//
// 2. POST ESCONDIDO. Post sem `revisadoEm` e sem `conferidoEm` sai com noindex. Tres posts prontos de 13/11/2026 ficaram
//    40 dias assim sem ninguem perceber. Aqui e AVISO, nao erro: a saida certa e revisar (BLOG-AUTOMATICO §3), nunca
//    preencher o campo para o build passar.
//
// 3. FAQ E RESUMO. De 3 a 5 perguntas, de 2 a 4 topicos, e nenhuma resposta abrindo com "Sim.", "Não." ou "Depende."
//    sozinho (DOCS/QUALIDADE.md §2). So post NOVO. Em 24/12/2026 uma melhoria pos a 6a pergunta e o 5o topico num
//    post, e so o revisor viu.
//
// Roda dentro do `npm run build`, 100% estatico, sem rede.
import { readFileSync } from "node:fs";

const MINIMO = 1200;
const MAXIMO = 3000;
const VALE_DESDE = "2026-12-24";

const texto = readFileSync("src/data/blog.ts", "utf8");
const posts = texto.split(/(?=\n    slug: ")/).slice(1);

const erros = [];
const escondidos = [];
let novos = 0;

for (const bloco of posts) {
  const campo = (nome) => (bloco.match(new RegExp(`\\n    ${nome}:\\s*"([^"]*)"`)) || [])[1] || "";
  const slug = campo("slug");
  const publicado = campo("dataPublicacao");
  const corpo = (bloco.match(/\n    conteudo: `([\s\S]*?)`/) || [])[1];
  if (!slug || !publicado || corpo === undefined) {
    erros.push(`${slug || "(post sem slug)"}: nao achei slug, dataPublicacao ou conteudo no formato esperado`);
    continue;
  }
  if (!campo("revisadoEm") && !campo("conferidoEm")) escondidos.push(`${slug} (publicado em ${publicado})`);
  if (publicado < VALE_DESDE) continue;
  novos++;
  const palavras = corpo.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  if (palavras < MINIMO || palavras > MAXIMO) {
    erros.push(`${slug}: ${palavras} palavras no corpo; a faixa deste site e de ${MINIMO} a ${MAXIMO}. Engordar so com substancia, ou juntar com outro post.`);
  }
  const lista = (nome) => (bloco.match(new RegExp(`\\n    ${nome}: \\[([\\s\\S]*?)\\n    \\]`)) || [])[1] || "";
  const perguntas = (lista("faq").match(/\bq:\s*"/g) || []).length;
  const topicos = (lista("resumoRapido").match(/^\s*"/gm) || []).length;
  if (perguntas < 3 || perguntas > 5) erros.push(`${slug}: ${perguntas} perguntas no FAQ; sao de 3 a 5.`);
  if (topicos < 2 || topicos > 4) erros.push(`${slug}: ${topicos} topicos no resumo rapido; sao de 2 a 4.`);
  const seca = (lista("faq") + lista("resumoRapido")).match(/"(?:Sim|Não|Depende)\.\s[^"]{0,50}/);
  if (seca) erros.push(`${slug}: resposta abre com uma palavra sozinha (${seca[0].slice(1)}...). A primeira frase ja diz do que e o sim ou o nao.`);
}

if (escondidos.length) {
  console.warn(`! check-posts: ${escondidos.length} post(s) fora do Google por falta de revisao: ${escondidos.join("; ")}`);
}
if (erros.length) {
  console.error(`✖ check-posts: ${erros.length} problema(s):\n  ${erros.join("\n  ")}`);
  process.exit(1);
}
console.log(`✓ check-posts: ${posts.length} posts, ${novos} novo(s) dentro da faixa de ${MINIMO} a ${MAXIMO} palavras, com FAQ e resumo no tamanho.`);
