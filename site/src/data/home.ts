// Texto das secoes da home, na ordem em que aparecem. O desenho fica em src/app/page.tsx; o que
// a secao DIZ fica aqui. Numeros so do dado (site.ts, paginas-servico.ts) ou do robo, com data.

export const HOME = {
  hero: {
    eyebrow: "Grupo de ofertas no WhatsApp",
    /** Titulo em 3 linhas em qualquer tela: a 1a e esta frase inteira; o destaque quebra em duas.
     *  Se mudar o texto, medir de novo: o tamanho da letra no celular (page.tsx) foi calculado para
     *  "As melhores ofertas," caber em uma linha de 320 px para cima. */
    h1: "As melhores ofertas,",
    h1Destaque: "conferidas antes de chegar em você",
    /** ate 20 palavras. O "grátis, sem cadastro" fica aqui, colado no botao (antes era uma linha solta embaixo) */
    lead: "Promoções da Amazon, do Mercado Livre e da Shopee com o preço conferido na loja, e também da Magalu. Grátis, sem cadastro.",
    ctaSecundario: { label: "Como conferimos", href: "/guias/como-saber-se-a-promocao-e-verdadeira" },
    /** foto do topo, 4:5, em dois tamanhos (public/home/) */
    foto: {
      grande: "/home/hero.webp",
      pequena: "/home/hero-640.webp",
      alt: "Mulher sorrindo no sofá de casa, olhando o celular, ao lado de uma caixa de papelão aberta",
    },
  },
  /** cartao por cima da foto do topo: as conferencias de verdade (lib/ofertas.mjs, 16/10/2026) */
  ficha: {
    titulo: "Antes de postar, conferimos",
    itens: [
      "O preço na Amazon, no Mercado Livre e na Shopee",
      "Se o produto é o mesmo do anúncio",
      "Se o kit tem a mesma quantidade",
      "Se o preço riscado faz sentido",
      "Se o cupom vale para todo mundo",
    ],
    rodape: "Oferta que falha, não sai.",
    link: "Ver todas",
  },
  /** faixa escura de numeros. Cada valor sai do dado ou do robo. */
  numeros: [
    { valor: "lojas", rotulo: "lojas grandes" },
    { valor: "conferencias", rotulo: "conferências por oferta" },
    { valor: "8h-0h", rotulo: "todos os dias" },
    { valor: "R$ 0", rotulo: "para entrar e ficar" },
  ] as { valor: "lojas" | "conferencias" | string; rotulo: string }[],
  passos: {
    titulo: "Do convite à compra, sem intermediário",
    itens: [
      { titulo: "Entre pelo convite", desc: "Um toque no botão e você está no grupo. Sem cadastro e sem custo." },
      { titulo: "Receba a oferta", desc: "Foto, preço conferido, frete e cupom quando houver, uma oferta por vez." },
      { titulo: "Abra na loja oficial", desc: "O link leva para a página do produto na própria loja." },
      { titulo: "Compre lá", desc: "Pagamento, entrega e troca são com a loja, com as regras e a garantia dela." },
    ],
    foto: { src: "/home/passos.webp", alt: "Mãos segurando um celular, com caixas de papelão ao fundo" },
  },
  guias: {
    titulo: "Para comprar sem cair em promoção de mentira",
    lead: "O que aprendemos conferindo oferta todo dia, explicado para você repetir em qualquer loja.",
    link: "Ler o guia",
  },
  ofertas: {
    titulo: "Ofertas que já passaram no grupo",
    /** nome da faixa que rola para o lado no celular, para leitor de tela */
    faixa: "Fotos das ofertas que já passaram no grupo",
    lojas: "Ofertas de",
  },
  /** temas: rotulo dos atalhos para as secoes do /blog (um por tema com post) */
  blog: { titulo: "Do blog", link: "Ver todos", temas: "Por tema" },
  faq: {
    titulo: "Antes de entrar",
    leia: "Mais sobre segurança em",
    link: { label: "grupo de ofertas no WhatsApp é seguro?", href: "/guias/grupo-de-ofertas-no-whatsapp-e-seguro" },
  },
  cta: {
    titulo: "Entre no grupo e deixe a gente garimpar",
    texto: "As ofertas saem das 8h à meia-noite. Silencie se quiser e abra quando for comprar alguma coisa.",
    /** vem depois de TEXTOS.agendar: "Entrar no grupo no WhatsApp" */
    botaoFim: "no WhatsApp",
  },
};
