// Origem de cada botao "Entrar no grupo", num lugar so (METODO §6 do fabrica-sites).
//
// No site-modelo, cada botao abre uma conversa com uma frase que diz de onde a pessoa veio.
// Aqui o botao abre o GRUPO (linkWhats em site.ts leva ao temdescontos.com.br/grupo), e o
// texto abaixo vai como ?de=, que o encurtador conta antes de mandar para o convite. Assim se
// sabe qual pagina ou post trouxe gente para o grupo. Formato curto: letras, numeros, "-", ":".
//
// Trava: scripts/check-whatsapp.mjs. Barra o build se um post, um guia ou uma rota ficar sem
// origem aqui, se sobrar origem de pagina que nao existe, ou se algum componente escrever a
// origem solta em linkWhats("...").

import { linkWhats } from "./site";

export const MENSAGEM_PADRAO = "site";

/** paginas fixas: a chave e a rota */
export const MENSAGENS_ROTA: Record<string, string> = {
  "/": "home",
  "/sobre": "sobre",
  "/autor/wellington-santos": "autor",
  "/blog": "blog",
  "/links": "links",
  "/entrar": "anuncio",
  "/politica-de-privacidade": "privacidade",
  "/oferta-encerrada": "oferta-encerrada",
  "/cupons/mercado-livre": "cupons:mercado-livre",
  "/buscar": "busca",
};

/** /guias/{slug}: um por guia (paginas-servico.ts) */
export const MENSAGENS_SERVICO: Record<string, string> = {
  "como-saber-se-a-promocao-e-verdadeira": "guia:promocao-verdadeira",
  "grupo-de-ofertas-no-whatsapp-e-seguro": "guia:grupo-seguro",
  "cupom-da-amazon-como-usar": "guia:cupom-amazon",
};

/** /blog/{slug}: um por post (blog.ts) */
export const MENSAGENS_POST: Record<string, string> = {
  "black-friday-2026-quando-e": "post:black-friday-2026",
  "direito-de-arrependimento-compra-online": "post:arrependimento-7-dias",
  "produto-com-defeito-comprado-online": "post:produto-com-defeito",
  "taxa-de-importacao-compra-internacional": "post:taxa-importacao",
  "pix-ou-cartao-compra-online": "post:pix-ou-cartao",
  "como-saber-se-loja-da-shopee-e-confiavel": "post:loja-shopee-confiavel",
  "cupom-shopee-e-mercado-livre-como-usar": "post:cupom-shopee-ml",
  "compra-garantida-mercado-livre": "post:compra-garantida-ml",
  "garantia-de-a-a-z-amazon": "post:garantia-a-a-z",
  "link-de-afiliado-o-preco-muda": "post:link-de-afiliado",
  "historico-de-preco-como-consultar": "post:historico-de-preco",
  "esquenta-black-friday-comprar-antes-ou-esperar": "post:esquenta-black-friday",
  "cyber-monday-2026-quando-e": "post:cyber-monday-2026",
  "frete-gratis-amazon-mercado-livre-shopee": "post:frete-gratis",
  "cashback-como-funciona": "post:cashback",
  "calendario-de-promocoes-datas-de-desconto": "post:calendario-promocoes",
  "como-saber-se-um-site-e-confiavel": "post:site-confiavel",
  "compra-online-nao-chegou-o-que-fazer": "post:compra-nao-chegou",
  "loja-cancelou-compra-preco-errado": "post:preco-errado",
  "tv-box-homologado-anatel-como-saber": "post:tv-box-anatel",
  "garantia-estendida-vale-a-pena": "post:garantia-estendida",
  "whey-e-creatina-como-saber-se-e-original": "post:whey-creatina",
  "celulares-mais-vendidos-mercado-livre": "post:celulares-mais-vendidos-ml",
  "gta-5-em-cada-console": "post:gta-5-consoles",
  "gta-6-em-qual-console-jogar": "post:gta-6-console",
  "troca-de-presente-de-natal-loja-e-obrigada": "post:troca-presente-natal",
  "estorno-de-compra-prazo-para-o-dinheiro-voltar": "post:estorno-prazo",
  "lista-de-material-escolar-o-que-a-escola-nao-pode-pedir": "post:material-escolar",
  "liquidacao-de-janeiro-produto-em-promocao-tem-garantia": "post:liquidacao-janeiro",
  "meli-mais-vale-a-pena": "post:meli-mais",
  "como-reclamar-de-compra-online": "post:como-reclamar",
  "ssd-para-ps5-qual-comprar": "post:ssd-ps5",
  "hd-externo-ou-cartao-de-expansao-xbox-series": "post:hd-ou-cartao-xbox",
  "amazon-prime-vale-a-pena": "post:amazon-prime",
  "shopeevip-vale-a-pena": "post:shopeevip",
};

/** botoes com assunto proprio dentro de uma pagina */
export const MENSAGENS_CTA = {
  heroHome: "home:topo",
  fimHome: "home:fim",
  naoEncontrada: "nao-encontrada",
  /** balao que aparece ao lado do botao flutuante depois de um tempo lendo (15/11) */
  balao: "balao",
  /** link do grupo no /llms.txt: quem chegou por um assistente de IA (24/12/2026) */
  assistentes: "assistente-ia",
};

/** origem certa pra qualquer rota do site; cai na padrao se a rota nao tiver uma propria */
export function mensagemDaRota(pathname: string | null): string {
  const rota = (pathname || "/").replace(/\/$/, "") || "/";
  if (MENSAGENS_ROTA[rota]) return MENSAGENS_ROTA[rota];
  const [, secao, slug] = rota.split("/");
  if (secao === "guias" && MENSAGENS_SERVICO[slug]) return MENSAGENS_SERVICO[slug];
  if (secao === "blog" && MENSAGENS_POST[slug]) return MENSAGENS_POST[slug];
  return MENSAGEM_PADRAO;
}

export function whatsDaRota(pathname: string | null): string {
  return linkWhats(mensagemDaRota(pathname));
}

/**
 * Origem do botao da pagina /entrar: "anuncio" ou "anuncio:codigo" quando o anuncio manda ?c=codigo
 * (um codigo por criativo). So letras, numeros e "-", no maximo 20, para nao virar lixo na contagem.
 */
export function origemAnuncio(codigo: string | null): string {
  const c = (codigo || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 20);
  return c ? `${MENSAGENS_ROTA["/entrar"]}:${c}` : MENSAGENS_ROTA["/entrar"];
}
