// Contas da pagina /buscar (23/12/2026): formato da resposta de /api/busca (functions/api/busca.js), o termo limpo,
// preco, vendas e hora como aparecem na tela, e os guias e posts que combinam com o termo. Texto: src/data/busca.ts.

export type ItemShopee = {
  nome: string;
  preco: number;
  /** so quando o anuncio tem opcoes mais caras: a tela diz "a partir de" */
  precoMax: number | null;
  nota: number | null;
  vendas: number | null;
  selo: "oficial" | "indicada" | null;
  foto: string;
  link: string;
  /** true = acessorio do produto buscado ou item parecido: a tela mostra depois, separado */
  outro: boolean;
};

/** Botao que abre a mesma busca dentro de outra loja */
export type Loja = { id: string; nome: string; url: string };

export type RespostaBusca = {
  ok: true;
  termo: string;
  /**
   * motivo, quando ok e false: "sem_resposta" (a Shopee nao respondeu), "limite" (busca demais ao mesmo tempo) ou
   * "desligada" (a lista da Shopee foi pausada por nos)
   */
  shopee: { ok: boolean; motivo?: string; achados: number; itens: ItemShopee[] };
  lojas: Loja[];
  visto: string;
};

/** Resposta de /api/busca?q=...&so=lojas: so os botoes das outras lojas, que chegam antes da lista da Shopee */
export type RespostaLojas = { ok: true; termo: string; lojas: Loja[] };

/** Produto do bloco "Mais vendidos no Mercado Livre": sem preco, que a API deles nao entrega */
export type ItemMl = { id: string; nome: string; foto: string; link: string };

/** Resposta de /api/busca?q=...&so=ml&c=0 quando ha lista; escolhida = a posicao da categoria da lista */
export type RespostaMl = { ok: true; termo: string; categorias: { nome: string }[]; escolhida: number; itens: ItemMl[]; visto: string };

/** Guia ou post do site que pode aparecer junto do resultado */
export type LeituraDoSite = { href: string; titulo: string; tipo: string; palavras: string[] };

/** Igual a de functions/api/busca.js (a bateria busca-funcao.mjs compara as duas). null = termo invalido. */
export function normalizarTermo(q: string | null): string | null {
  const termo = String(q ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N} .,+-]/gu, " ")
    .replace(/ +/g, " ")
    .trim()
    .split(" ")
    .slice(0, 8)
    .join(" ");
  // pelo menos 2 letras ou numeros: ".." ou "+ +" nao e busca
  return termo.length >= 2 && termo.length <= 60 && (termo.match(/[\p{L}\p{N}]/gu) ?? []).length >= 2 ? termo : null;
}

const REAL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const emReais = (v: number) => REAL.format(v);

const umaCasa = (v: number) => (Math.floor(v * 10) / 10).toLocaleString("pt-BR", { maximumFractionDigits: 1 });

/** 4.9 -> "4,9" (sempre com uma casa, arredondada para baixo para nunca passar da nota real) */
export const notaEscrita = (n: number) => (Math.floor(n * 10 + 1e-6) / 10).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** 254 -> "254 vendidos"; 16881 -> "16,8 mil vendidos" (para baixo, nunca mais do que vendeu) */
export function vendasEscritas(n: number): string {
  if (n < 1000) return `${n} ${n === 1 ? "vendido" : "vendidos"}`;
  if (n < 1_000_000) return `${umaCasa(n / 1000)} mil vendidos`;
  return `${umaCasa(n / 1_000_000)} ${n < 2_000_000 ? "milhão" : "milhões"} de vendidos`;
}

/** "15h04", na hora de Sao Paulo */
export function horaSP(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)).replace(":", "h");
}

// Palavras que nao dizem qual e o produto
const VAZIAS = new Set(["a", "o", "e", "as", "os", "de", "da", "do", "das", "dos", "em", "no", "na", "nos", "nas", "um", "uma", "com", "sem", "para", "pra", "por", "que", "se", "ou", "ao", "como", "qual", "quem", "mais", "melhor", "vale", "pena", "compra", "comprar", "online"]);

/** As palavras que contam, sem acento e sem repetir */
export function palavrasDe(texto: string): string[] {
  const limpo = texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return [...new Set(limpo.split(/[^a-z0-9]+/).filter((p) => p.length >= 2 && !VAZIAS.has(p)))];
}

/** Mesma palavra, ou singular e plural ("celular" e "celulares") */
const mesma = (a: string, b: string) => {
  if (a === b) return true;
  const [curta, longa] = a.length < b.length ? [a, b] : [b, a];
  return curta.length >= 4 && (longa === `${curta}s` || longa === `${curta}es`);
};

/**
 * Ate `max` guias e posts sobre o termo. So entra se bater a primeira palavra (em portugues, e ela que diz o que a
 * coisa e) ou mais da metade: "garrafa black" nao traz a Black Friday.
 */
export function leiturasDoTermo(termo: string, leituras: LeituraDoSite[], max = 3): LeituraDoSite[] {
  const busca = palavrasDe(termo);
  if (!busca.length) return [];
  return leituras
    .map((leitura) => {
      const bateu = busca.map((p) => leitura.palavras.some((q) => mesma(p, q)));
      const n = bateu.filter(Boolean).length;
      return { leitura, pontos: bateu[0] || n > busca.length / 2 ? n : 0 };
    })
    .filter((x) => x.pontos > 0)
    .sort((a, b) => b.pontos - a.pontos)
    .slice(0, max)
    .map((x) => x.leitura);
}
