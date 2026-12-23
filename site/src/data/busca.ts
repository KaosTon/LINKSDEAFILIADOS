// Texto da pagina /buscar e do bloco da home (23/12/2026). O desenho fica em src/app/buscar/page.tsx e
// src/components/BuscaProdutos.tsx; quem busca e functions/api/busca.js.
//
// A regra da lista (nota 4,5, 50 vendas, loja oficial ou indicada de R$ 1.000 para cima) e aplicada no fluxo da busca
// no n8n. Mudou la, mudar aqui (REGRA). Preco so da Shopee: da Amazon, nunca (BRIEFING §4).
//
// O que a busca entrega, e o texto tem que dizer assim: lista com foto e preco so da Shopee; do Mercado Livre, os mais
// vendidos da categoria, com foto e sem preco; e botoes que abrem a mesma busca no Mercado Livre, na Amazon e na Magalu.
// Nunca dizer que ela procura nas quatro lojas: o Wellington leu isso no texto anterior, e nao era verdade.

/** o que so entra na lista da Shopee */
const REGRA = "Só entram anúncios com nota 4,5 ou mais e pelo menos 50 vendas. De R$ 1.000 para cima, só de loja oficial ou indicada pela Shopee.";

export const BUSCA = {
  /** ate 60 caracteres */
  titulo: "Busca de produtos: Shopee e mais vendidos do Mercado Livre",
  /** ate 155 caracteres */
  descricao: "Digite um produto e veja opções da Shopee com foto e preço, os mais vendidos do Mercado Livre e botões para buscar também na Amazon e na Magalu.",
  trilha: "Buscar",
  /** nome da area do resultado, para leitor de tela */
  resultado: "Resultado da busca",
  eyebrow: "Busca de produtos",
  h1: "Busque um produto",
  h1Destaque: "e veja preços e mais vendidos",
  lead: "Da Shopee, foto, preço e nota. Do Mercado Livre, os mais vendidos, sem preço. E um toque abre a mesma busca no Mercado Livre, na Amazon e na Magalu.",
  campo: { rotulo: "Qual produto você procura?", exemplo: "Ex.: air fryer", botao: "Buscar" },
  sugestoes: {
    titulo: "Experimente",
    termos: ["air fryer", "fone bluetooth", "smartwatch", "cafeteira", "power bank", "mochila", "ventilador", "ssd 1tb"],
  },
  lojas: {
    /** vem o termo no meio: Buscar "air fryer" em */
    antes: "Buscar",
    depois: "em",
    nota: "O botão abre a busca na própria loja, e o preço aparece lá.",
  },
  /** bloco dos mais vendidos do Mercado Livre (src/components/MaisVendidosML.tsx) */
  ml: {
    titulo: "Mais vendidos no Mercado Livre",
    /** o nome da categoria vem do Mercado Livre: "em Air fryers" */
    em: (categoria: string) => `em ${categoria}`,
    categorias: "Trocar de categoria",
    ver: "Ver preço na loja",
    anteriores: "Produtos anteriores",
    proximos: "Próximos produtos",
    /** a troca de categoria falhou; a lista que estava na tela continua */
    falhou: "Essa categoria não abriu agora. Tente de novo daqui a pouco.",
    /** 1 hora = o tempo que functions/api/busca.js guarda a lista */
    nota: "A lista é do próprio Mercado Livre, atualizada a cada 1 hora, e começa pelos que têm no nome o que você digitou. O preço aparece na página do produto.",
  },
  shopee: {
    titulo: "Na Shopee agora",
    /** enquanto a lista nao chega */
    buscando: "Buscando os anúncios. Leva alguns segundos.",
    ordenar: "Ordenar por",
    /** relevancia = a ordem que a busca devolve: o produto buscado, pelos mais vendidos, e depois os acessorios */
    ordens: { relevancia: "Mais relevantes", preco: "Menor preço" },
    /** titulo do segundo grupo da lista, quando ha produto e acessorio */
    outros: "Acessórios e itens parecidos",
    /** quando nenhum anuncio do produto em si passou na regra */
    soOutros: {
      texto: "Para esta busca, o que passou na nossa regra na Shopee foram acessórios e itens parecidos.",
      comLojas: "Para esta busca, o que passou na nossa regra na Shopee foram acessórios e itens parecidos. Se você procura o produto em si, veja nas outras lojas pelos botões acima.",
    },
    aPartirDe: "a partir de",
    nota: "Nota",
    selos: { oficial: "Loja oficial", indicada: "Loja indicada" },
    botao: "Ver na Shopee",
    verMais: "Mostrar mais",
    visto: (hora: string) => `Preço visto às ${hora}. Pode mudar a qualquer momento.`,
    regra: REGRA,
  },
  afiliado: "Os links desta página são de afiliado: se você comprar, a loja nos paga uma comissão, e o preço para você é o mesmo.",
  carregando: (termo: string) => `Buscando ${termo}`,
  achou: (n: number) => `${n} ${n === 1 ? "produto encontrado" : "produtos encontrados"} na Shopee`,
  avisos: {
    vazio: {
      titulo: "Nada na Shopee passou na nossa regra",
      texto: "Tente um nome mais simples, como só o produto e a marca.",
      comLojas: "Tente um nome mais simples, como só o produto e a marca, ou veja nas outras lojas pelos botões acima.",
    },
    fora: {
      titulo: "A Shopee não respondeu agora",
      texto: "Tente de novo daqui a pouco.",
      comLojas: "Tente de novo daqui a pouco. Os botões das outras lojas, aqui em cima, continuam funcionando.",
    },
    limite: {
      titulo: "Muita busca ao mesmo tempo",
      texto: "Tente de novo daqui a pouco.",
      comLojas: "Tente de novo daqui a pouco. Os botões das outras lojas, aqui em cima, continuam funcionando.",
    },
    /** a lista da Shopee foi pausada por nos (variavel BUSCA_SITE_LIGADO do fluxo): tentar de novo nao adianta */
    pausa: {
      titulo: "A lista da Shopee está em pausa",
      texto: "Volte mais tarde.",
      comLojas: "Volte mais tarde. Os botões das outras lojas, aqui em cima, continuam funcionando.",
    },
    semInternet: {
      titulo: "Você está sem internet",
      texto: "Confira a conexão e tente de novo.",
    },
    termo: "Digite o nome do produto, com 2 a 60 letras. Exemplo: air fryer.",
    deNovo: "Tentar de novo",
  },
  cupons: {
    titulo: "Cupons do Mercado Livre de hoje",
    texto: "Veja se tem código do dia antes de fechar a compra.",
    link: "Ver os cupons",
  },
  leituras: "Para ler antes de comprar",
  grupo: {
    titulo: "Prefere que a oferta chegue até você?",
    texto: "No grupo do WhatsApp, a oferta sai com o preço conferido na loja.",
  },
  /** texto fixo embaixo da busca */
  explica: {
    eyebrow: "Como funciona",
    titulo: "O que acontece quando você busca",
    itens: [
      {
        titulo: "O que aparece aqui e o que abre na loja",
        texto: "Aqui aparecem os anúncios da Shopee, com foto, preço, nota e vendas, e os mais vendidos do Mercado Livre, com foto e nome. Os botões do Mercado Livre, da Amazon e da Magalu abrem a loja já com o que você digitou.",
      },
      {
        titulo: "De onde vêm os mais vendidos do Mercado Livre",
        texto: "O Mercado Livre sugere as categorias do que você digitou e diz quais são os mais vendidos de cada uma. A gente abre a que mais combina e mostra primeiro os produtos que têm no nome o que você digitou. Se não for a categoria que você queria e houver outra, dá para trocar. O preço não vem nessa lista: você vê na página do produto.",
      },
      {
        titulo: "Quais anúncios da Shopee entram",
        texto: `${REGRA} O resto fica de fora, mesmo quando é mais barato. Na lista, o produto que você buscou vem primeiro, e os acessórios vêm depois.`,
      },
    ],
    leia: "Antes de comprar, veja também",
    links: [
      { label: "como saber se a promoção é verdadeira", href: "/guias/como-saber-se-a-promocao-e-verdadeira" },
      { label: "como saber se a loja da Shopee é confiável", href: "/blog/como-saber-se-loja-da-shopee-e-confiavel" },
    ],
  },
  faqTitulo: "Perguntas frequentes",
  faq: [
    {
      q: "O preço que aparece aqui é o preço final?",
      a: "É o preço do anúncio na Shopee na hora mostrada embaixo da lista. Ele pode mudar, e o que vale é o que aparece na Shopee quando você fecha a compra, com o frete do seu endereço.",
    },
    {
      q: "Pago mais caro por usar os links desta página?",
      a: "Não. Os links são de afiliado: quando você compra por eles, a loja nos paga uma comissão, e o preço para você é o mesmo.",
    },
    {
      q: "Por que o produto que eu procuro não apareceu na Shopee?",
      a: "Ou a busca não achou, ou os anúncios não passaram na regra: nota 4,5 ou mais, pelo menos 50 vendas e, de R$ 1.000 para cima, loja oficial ou indicada. Tente um nome mais simples ou use os botões das outras lojas.",
    },
    {
      q: "Preciso me cadastrar para buscar?",
      a: "Não. A busca é grátis e não pede nome, telefone nem e-mail. A compra, o pagamento, a entrega e a troca são com a loja.",
    },
  ],
  home: {
    titulo: "Procurando um produto?",
    /** diz o que a busca entrega de verdade: ver o comeco deste arquivo */
    texto: "Veja opções da Shopee com foto e preço e os mais vendidos do Mercado Livre. Um toque abre a mesma busca no Mercado Livre, na Amazon e na Magalu.",
  },
};
