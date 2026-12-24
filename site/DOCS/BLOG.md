# Blog: protocolo e índice

O método completo está no `METODO.md` do fabrica-sites (§3). Aqui fica o que é específico deste
site e o índice que as travas conferem. Desde 30/11/2026 o blog também publica sozinho, com escrita e
revisão por agentes separados: o roteiro é `DOCS/BLOG-AUTOMATICO.md`.

## 1. Antes de escrever

1. Rode `npm run check:indice -- --tema "palavra chave"` para ver se algum post ou página já
   responde essa busca. Se já existe dono, reforce o dono em vez de criar outro (§3 abaixo).
2. Pesquisa com fonte. Número, estatística e norma só com fonte e ano, conferidos na fonte
   original (não em blog que cita a fonte). O que não confirmar: "varia", ou fica de fora.
3. Regras do segmento (preço, antes e depois, promessa): BRIEFING.md §4 e `SEGMENTOS.md` do
   fabrica-sites.

## 2. Como o post entra

- Dado em `src/data/blog.ts`. Corpo em HTML, tabela com dado real quando houver. Padrão Virtus
  (18/10/2026): o corpo abre com um parágrafo de gancho na voz do autor e a resposta em `<strong>`,
  antes do primeiro `<h2>`; lei citada entre aspas, com o artigo. Markdown trava o build (`scripts/check-markdown.mjs`).
- `resumoRapido` (2 a 4 tópicos, resposta direta), FAQ de 3 a 5 itens, fontes com link.
- `servico`: a página de serviço dona do assunto. Ela lista o post (link de entrada) e o post
  aponta pra ela (link de saída). No corpo, pelo menos dois links internos.
- Mensagem de WhatsApp própria, citando o post, em `MENSAGENS_POST` no `src/data/whatsapp.ts`
  (a trava `check-whatsapp` barra post sem mensagem).
- `revisadoEm` só depois que o autor revisar. Até lá a tela mostra "revisão pendente".
- `tags`: as buscas de que o post trata. Se o post é DONO de alguma busca, acrescente a tag em
  `src/data/tag-destinos.ts` apontando pra ele. Não existe página de tag.
- `imagem`: capa 1200x675 em `public/blog/{slug}.webp`, própria e casada com o tema. Nunca
  repetir fundo entre posts.
- `dataRevisao` (AAAA-MM-DD) quando o conteúdo mudar: vira `dateModified`.
- Registrar no índice abaixo (trava `scripts/check-indice-blog.mjs`).

## 3. Índice anti-canibalização

Um item por post publicado, na ordem de publicação: o slug, de que buscas ele é dono e com o que
ele NÃO deve ser confundido. As páginas de serviço também são donas de busca: o post não
disputa com elas.

Página que não é post e também é dona de busca: `/cupons/mercado-livre` (21/12/2026), dona de "cupom mercado livre
hoje", "cupom mercado livre", "código de cupom mercado livre". Lista do dia, atualizada a cada 30 minutos (fluxo 10).
Não confundir com /blog/cupom-shopee-e-mercado-livre-como-usar (dono de "como usar cupom" e "cupom não funciona": a
página só resume o passo a passo e linka o post).

1. `black-friday-2026-quando-e`: dono de "black friday 2027" (virado em 24/12/2026, mesmo slug), "quando é a black friday", "como se preparar para a black friday". Não confundir com /guias/como-saber-se-a-promocao-e-verdadeira (o guia é dono de "De" inflado e promoção falsa; o post só resume em 1 frase e linka) nem com /guias/grupo-de-ofertas-no-whatsapp-e-seguro (golpe em grupo; o post só lista sinais de site falso da Senacon/Procon-SP e linka).
2. `direito-de-arrependimento-compra-online`: dono de "direito de arrependimento", "devolver compra online", "prazo de 7 dias para devolução", "frete de devolução quem paga", "devolução de produto comprado pela internet", "prazo para devolução de produto", "arrependimento de compra", "direito de arrependimento inclui frete" (as quatro últimas entraram na melhoria de 14/12/2026; "prazo para devolução do dinheiro" é do post do estorno). Não confundir com /guias/grupo-de-ofertas-no-whatsapp-e-seguro (o guia é dono de golpe e segurança do grupo; o post só cita em 1 parágrafo e linka) nem com /blog/produto-com-defeito-comprado-online (defeito tem prazo de 30/90 dias, outro assunto).
3. `produto-com-defeito-comprado-online`: dono de "produto com defeito comprado online", "prazo para reclamar de defeito", "garantia legal", "garantia legal e contratual". Não confundir com /guias/grupo-de-ofertas-no-whatsapp-e-seguro (segurança do grupo, só citado no fim) nem com /blog/direito-de-arrependimento-compra-online (7 dias sem motivo; aqui é defeito, 30/90 dias).
4. `taxa-de-importacao-compra-internacional`: dono de "taxa de importação", "taxa das blusinhas 2026", "remessa conforme", "icms compra internacional". Não confundir com /guias/como-saber-se-a-promocao-e-verdadeira (o guia trata de preço falso e "De" inflado; aqui o assunto é imposto no checkout, o guia só é linkado na dica de olhar o total).
5. `pix-ou-cartao-compra-online`: dono de "pix ou cartão", "pix é seguro para compra online", "med pix", "desconto no pix vale a pena", "estorno pix". Não confundir com /guias/grupo-de-ofertas-no-whatsapp-e-seguro (o guia é dono de golpe e link falso; aqui o golpe de Pix em link falso tem 1 parágrafo e linka o guia).
6. `como-saber-se-loja-da-shopee-e-confiavel`: dono de "loja oficial da shopee é confiável", "loja da shopee é confiável", "vendedor da shopee é confiável", "garantia shopee", "loja oficial shopee", "vendedor indicado shopee". Não confundir com /guias/grupo-de-ofertas-no-whatsapp-e-seguro (o guia trata de golpe e link falso no grupo; aqui é a reputação da loja dentro da Shopee, e o golpe de link só aparece em 1 frase com link para o guia).
7. `cupom-shopee-e-mercado-livre-como-usar`: dono de "cupom shopee", "cupom não funciona", "cupom indisponível", "moedas shopee", "cupom primeira compra" ("cupom mercado livre" e "cupom mercado livre hoje" passaram para a página /cupons/mercado-livre em 21/12/2026; "cupom não funciona" entrou na melhoria de 21/12/2026). Não confundir com /guias/cupom-da-amazon-como-usar (o guia é só Amazon; aqui Amazon aparece em 1 frase com link) nem com /cupons/mercado-livre (lista dos códigos do dia; aqui é o como usar e o porquê de não funcionar, com 1 parágrafo e link para lá).
8. `compra-garantida-mercado-livre`: dono de "compra garantida mercado livre", "como pedir reembolso no mercado livre", "mediação mercado livre". Não confundir com /guias/grupo-de-ofertas-no-whatsapp-e-seguro (o guia trata do golpe e da segurança do grupo; aqui o assunto é o programa de proteção do Mercado Livre e o passo a passo da reclamação, e o golpe fora da plataforma aparece em 1 parágrafo com link para o guia).
9. `garantia-de-a-a-z-amazon`: dono de "garantia de a a z amazon", "como acionar garantia amazon", "reembolso amazon vendedor parceiro". Não confundir com /guias/cupom-da-amazon-como-usar (o guia trata de cupom e desconto; aqui é proteção pós-compra) nem com /guias/grupo-de-ofertas-no-whatsapp-e-seguro (golpe fora da Amazon só em 1 parágrafo com link).
10. `link-de-afiliado-o-preco-muda`: dono de "link de afiliado", "link de afiliado muda o preço", "como funciona link de afiliado". Não confundir com /guias/grupo-de-ofertas-no-whatsapp-e-seguro (o guia é dono de golpe e link falso; aqui o assunto é como funciona a comissão e a transparência, e o golpe aparece em 1 frase com link).
11. `historico-de-preco-como-consultar`: dono de "histórico de preço", "como ver histórico de preço", "gráfico de preço", "alerta de preço". Não confundir com /guias/como-saber-se-a-promocao-e-verdadeira (o guia é dono de preço riscado e "De" inflado; aqui o assunto é a ferramenta e a leitura do gráfico, e o "De" inflado só tem 1 frase com link) nem com /blog/black-friday-2026-quando-e (lá o histórico é 1 passo da preparação).
12. `esquenta-black-friday-comprar-antes-ou-esperar`: dono de "esquenta black friday", "esquenta black friday 2027" (virado em 24/12/2026, mesmo slug), "black november", "comprar antes da black friday", "preço caiu depois da compra", "agora ou nunca black friday". Não confundir com /blog/black-friday-2026-quando-e (dono da data e da preparação; aqui é só a decisão entre comprar antes ou no dia, com o que os preços de 2026 mostraram), com /blog/historico-de-preco-como-consultar (a ferramenta; aqui 1 frase com link) nem com /blog/direito-de-arrependimento-compra-online (os 7 dias aparecem em 1 seção com link).
13. `cyber-monday-2026-quando-e`: dono de "cyber monday 2027" (virado em 24/12/2026, mesmo slug), "quando é a cyber monday", "diferença entre black friday e cyber monday". Não confundir com /blog/black-friday-2026-quando-e (dono da sexta; aqui é a segunda-feira seguinte).
14. `frete-gratis-amazon-mercado-livre-shopee`: dono de "frete grátis", "frete grátis amazon", "frete grátis mercado livre", "frete grátis shopee". Não confundir com /blog/cupom-shopee-e-mercado-livre-como-usar (dono de cupom; aqui o cupom de frete da Shopee tem 1 seção e linka) nem com /blog/direito-de-arrependimento-compra-online (dono de "frete de devolução quem paga").
15. `cashback-como-funciona`: dono de "cashback", "cashback como funciona", "cashback não caiu", "cashback ou cupom". Não confundir com /blog/link-de-afiliado-o-preco-muda (dono de link de afiliado; aqui a comissão só explica de onde vem o dinheiro) nem com /blog/cupom-shopee-e-mercado-livre-como-usar (dono de "moedas shopee"; aqui as moedas têm 1 item com link).
16. `calendario-de-promocoes-datas-de-desconto`: dono de "calendário de promoções", "calendário de promoções 2027", "datas duplas", "11.11", "12.12", "dia do consumidor 2027". Não confundir com /blog/black-friday-2026-quando-e nem com /blog/cyber-monday-2026-quando-e (donos de cada data, inclusive "black friday 2027" e "cyber monday 2027"; o calendário só lista e linka).
17. `como-saber-se-um-site-e-confiavel`: dono de "site confiável", "como saber se um site é confiável", "site falso", "consultar cnpj de loja", "evite esses sites procon". Não confundir com /guias/grupo-de-ofertas-no-whatsapp-e-seguro (o guia é dono de golpe e link falso em grupo; aqui é a checagem da loja antes de pagar), com /blog/como-saber-se-loja-da-shopee-e-confiavel (reputação de vendedor dentro da Shopee) nem com /blog/pix-ou-cartao-compra-online (dono de "med pix"; aqui o MED tem 1 passo e linka).
18. `compra-online-nao-chegou-o-que-fazer`: dono de "compra não chegou", "pedido atrasado o que fazer", "atraso na entrega", "produto não entregue". Não confundir com /blog/compra-garantida-mercado-livre e /blog/garantia-de-a-a-z-amazon (donos do programa de cada loja; aqui só a linha da tabela e o link) nem com /blog/direito-de-arrependimento-compra-online (desistir de compra que chegou).
19. `loja-cancelou-compra-preco-errado`: dono de "loja cancelou minha compra", "preço errado loja é obrigada a vender", "erro de preço", "oferta não cumprida". Não confundir com /guias/como-saber-se-a-promocao-e-verdadeira (preço riscado inflado; aqui é a loja que não cumpre o preço anunciado) nem com /blog/compra-online-nao-chegou-o-que-fazer (atraso; aqui é cancelamento pela loja).
20. `tv-box-homologado-anatel-como-saber`: dono de "tv box homologado anatel", "como saber se tv box é homologada", "tv box pirata", "selo anatel tv box". Não confundir com /blog/como-saber-se-um-site-e-confiavel (checagem da loja; aqui é a regularidade do aparelho na Anatel), com /blog/como-saber-se-loja-da-shopee-e-confiavel (reputação do vendedor; aqui só a régua em 1 parágrafo com link) nem com /blog/direito-de-arrependimento-compra-online (dono dos 7 dias; aqui 1 parágrafo com link). Tem 1 link de ponte para iptvdacasa.com.br (player, do mesmo dono): nunca indicar fornecedor de lista, canal ou conteúdo.
21. `garantia-estendida-vale-a-pena`: dono de "garantia estendida vale a pena", "garantia estendida o que cobre", "cancelar garantia estendida", "garantia estendida venda casada". Não confundir com /blog/produto-com-defeito-comprado-online (dono de "garantia legal" e "garantia legal e contratual"; aqui as duas têm 1 tabela e 1 parágrafo com link) nem com /blog/garantia-de-a-a-z-amazon e /blog/compra-garantida-mercado-livre (proteção da plataforma, não seguro). Tem 1 link de ponte para virtuscorretora.com.br (corretora de seguros do mesmo dono, dito na frase).
22. `whey-e-creatina-como-saber-se-e-original`: dono de "como saber se whey é original", "suplemento falsificado como identificar", "whey registrado na anvisa", "creatina falsificada", "custo por grama de proteína". Não confundir com /guias/como-saber-se-a-promocao-e-verdadeira (dono de preço riscado; aqui a conta é por grama de proteína e o preço riscado só tem 1 frase com link) nem com /blog/como-saber-se-loja-da-shopee-e-confiavel (reputação da loja; aqui 1 item com link). Tem 1 link de ponte para evolprot.com (sistema para nutricionistas e personal trainers, do mesmo dono, dito na frase): não indicar marca nem dose.
23. `celulares-mais-vendidos-mercado-livre`: dono de "celulares mais vendidos", "celular mais vendido mercado livre", "celulares mais vendidos mercado livre". Post de lista com produtos reais (ranking oficial de mais vendidos do ML em 30/11/2026, ficha conferida no fabricante, sem preço). Não confundir com /blog/compra-garantida-mercado-livre (dono da proteção do ML; aqui 1 item da lista de segurança com link), com /guias/como-saber-se-a-promocao-e-verdadeira (desconto falso; aqui 1 item com link) nem com /blog/garantia-estendida-vale-a-pena (seguro no carrinho; aqui 1 parágrafo com link). Ranking muda: atualizar no mesmo endereço, com nova data, em vez de criar outro post.
24. `gta-5-em-cada-console`: dono de "gta 5 em cada console", "gta 5 roda em quais consoles", "gta 5 ps5 ou ps4", "gta 5 xbox series s", "gta 5 roda no xbox series s", "gta 5 ps4 no ps5", "upgrade gta 5 ps5 grátis". Post de lista com produtos reais por console (grupos ps5, ps4, xbox-series, xbox-one, cartoes), números da Rockstar e regras da Sony e da Microsoft, sem preço. Não confundir com /blog/compra-garantida-mercado-livre (dono da proteção do ML; aqui 1 item da lista de segurança com link), com /guias/como-saber-se-a-promocao-e-verdadeira (desconto falso; aqui 1 item com link) nem com /blog/garantia-estendida-vale-a-pena (aqui 1 frase com link). "cartão psn" e "cartão xbox" são só tags, sem dono: se um dia houver post de cartão-presente, ele vira o dono e este linka. Upgrade, GTA Online e GTA 6 mudam: atualizar no mesmo endereço.
25. `gta-6-em-qual-console-jogar`: dono de "gta 6 em qual console", "gta 6 roda no ps4", "gta 6 roda no xbox series s", "gta 6 ps5 pro", "gta 6 tamanho", "gta 6 tem para pc", "gta 6 ultimate edition", "gta 6 precisa de ps plus", "gta 6 mídia física". Post de lista com produtos reais por console (grupos ps5, xbox, cartoes; ranking oficial de mais vendidos do ML em 30/11/2026), dados da Rockstar (Newswire e site do VI), da Sony e da Microsoft, sem preço e sem resolução que a Rockstar não deu. Não confundir com /blog/gta-5-em-cada-console (dono do GTA V em cada console, upgrade e GTA Online do V; lá o GTA 6 tem 1 seção e link para cá, e aqui o GTA V tem 1 frase com link), com /blog/compra-garantida-mercado-livre (1 item da lista de segurança com link) nem com /guias/como-saber-se-a-promocao-e-verdadeira (1 item com link). PC, GTA Online do VI e preço mudam: atualizar no mesmo endereço.
26. `troca-de-presente-de-natal-loja-e-obrigada`: dono de "troca de presente de natal", "loja é obrigada a trocar presente", "troca por tamanho", "cupom de troca", "trocar presente comprado online", "troca em liquidação". Não confundir com /blog/direito-de-arrependimento-compra-online (dono dos 7 dias do art. 49 e de "direito de arrependimento loja física"; aqui os 7 dias têm 1 seção com a data do Natal e link), com /blog/produto-com-defeito-comprado-online (dono de garantia legal e prazos de defeito; aqui 1 seção curta com link) nem com /blog/calendario-de-promocoes-datas-de-desconto (dono das datas; a linha do Natal de lá linka para cá). Post datado do Natal: atualizar no mesmo endereço no ano seguinte.
27. `estorno-de-compra-prazo-para-o-dinheiro-voltar`: dono de "prazo para estorno de compra", "quanto tempo a loja tem para estornar", "prazo para devolução do dinheiro", "reembolso compra online prazo", "estorno no cartão de crédito", "estorno não caiu". Só a última etapa (o dinheiro voltar): o que a lei diz sobre o prazo e quanto demora em cada forma de pagamento. Não confundir com /blog/direito-de-arrependimento-compra-online (dono dos 7 dias, do frete de devolução e do vale-compra; aqui 1 linha da tabela e link), com /blog/produto-com-defeito-comprado-online, /blog/loja-cancelou-compra-preco-errado e /blog/compra-online-nao-chegou-o-que-fazer (donos de cada motivo; aqui 1 linha da tabela e link) nem com /blog/pix-ou-cartao-compra-online (dono de "estorno pix" e "med pix" no golpe; aqui o Pix só aparece como forma de devolução e o golpe tem 1 frase com link).
28. `lista-de-material-escolar-o-que-a-escola-nao-pode-pedir`: dono de "lista de material escolar", "o que a escola não pode pedir", "material escolar de uso coletivo", "escola pode exigir marca", "selo do inmetro material escolar", "comprar material escolar online". Não confundir com /guias/como-saber-se-a-promocao-e-verdadeira (dono de preço riscado; aqui 1 parágrafo com link), com /blog/frete-gratis-amazon-mercado-livre-shopee (dono de frete; aqui 1 item com link), com /blog/direito-de-arrependimento-compra-online e /blog/produto-com-defeito-comprado-online (donos dos 7 dias e dos 30/90 dias; aqui 1 parágrafo com link) nem com /blog/calendario-de-promocoes-datas-de-desconto (dono das datas; a linha de janeiro de lá linka para cá). Mensalidade, reajuste e matrícula não são deste post (só o art. 2º em 1 frase). Post de volta às aulas: atualizar no mesmo endereço a cada ano, com os folhetos novos do Procon e a lista do Inmetro.
29. `liquidacao-de-janeiro-produto-em-promocao-tem-garantia`: dono de "liquidação de janeiro", "produto em promoção tem garantia", "produto de mostruário tem garantia", "não trocamos peças em promoção", "preço da etiqueta diferente do caixa", "queima de estoque", "saldão de janeiro", "ponta de estoque". Não confundir com /blog/troca-de-presente-de-natal-loja-e-obrigada (dono de "troca em liquidação", "troca por tamanho" e do valor que vale na troca; aqui a troca por gosto tem 1 linha da tabela, 1 parágrafo e link), com /blog/produto-com-defeito-comprado-online (dono de "garantia legal" e dos prazos de defeito; aqui os prazos têm 1 parágrafo e link), com /blog/loja-cancelou-compra-preco-errado (dono de "erro de preço" e "oferta não cumprida"; aqui só a divergência entre etiqueta e caixa da mesma loja, art. 5º da Lei 10.962/2004, com 1 frase e link), com /guias/como-saber-se-a-promocao-e-verdadeira (dono de preço riscado; aqui 1 seção curta com link) nem com /blog/calendario-de-promocoes-datas-de-desconto (dono das datas; a linha de janeiro de lá linka para cá). Sem data de campanha de loja no texto. Post de início de ano: atualizar no mesmo endereço a cada janeiro.
30. `meli-mais-vale-a-pena`: dono de "meli+ vale a pena", "o que é meli+", "planos meli+", "quanto custa o meli+", "meli+ frete grátis", "cancelar meli+", "cashback meli+". Não confundir com /blog/frete-gratis-amazon-mercado-livre-shopee (dono de "frete grátis mercado livre", a regra para quem não assina; lá o Meli+ tem 1 parágrafo e link para cá, e aqui o frete comum tem 1 parágrafo e link), com /blog/cashback-como-funciona (dono de "cashback" em geral; aqui só o cashback da assinatura, com link), com /blog/direito-de-arrependimento-compra-online (dono dos 7 dias; aqui 1 frase na tabela de devoluções agilizadas e o art. 49 aplicado à assinatura, com link) nem com /blog/compra-garantida-mercado-livre (proteção da compra, não assinatura). Preço de plano e limites mudam (os termos permitem mudar com 10 dias de aviso): atualizar no mesmo endereço, com a data da consulta. "amazon prime vale a pena" segue sem dono: se nascer, este post linka.
31. `como-reclamar-de-compra-online`: dono de "como reclamar de compra online", "onde reclamar de loja online", "consumidor.gov.br como funciona", "prazo de resposta consumidor.gov.br", "reclamar no procon compra online", "juizado especial sem advogado". Só os canais de reclamação e a ordem entre eles (loja, consumidor.gov.br, Procon, Juizado). Não confundir com /blog/direito-de-arrependimento-compra-online, /blog/produto-com-defeito-comprado-online, /blog/compra-online-nao-chegou-o-que-fazer e /blog/loja-cancelou-compra-preco-errado (donos de cada problema e do direito em si; aqui 1 linha da tabela e link para cada um), com /blog/estorno-de-compra-prazo-para-o-dinheiro-voltar (dono de "estorno não caiu" e de "prazo para devolução do dinheiro"; lá os canais têm 1 lista e link para cá), com /blog/compra-garantida-mercado-livre e /blog/garantia-de-a-a-z-amazon (programa de cada loja; aqui 1 frase com link) nem com /guias/grupo-de-ofertas-no-whatsapp-e-seguro (golpe; aqui 1 parágrafo com link). A lista de empresas do consumidor.gov.br e os canais do Procon-SP mudam: atualizar no mesmo endereço, com a data da consulta.
32. `ssd-para-ps5-qual-comprar`: dono de "ssd para ps5", "qual ssd serve no ps5", "ssd compatível com ps5", "ssd para ps5 precisa de dissipador", "ps5 aceita qualquer ssd m.2", "ps5 slim aceita ssd", "tamanho máximo de ssd no ps5". Post de dúvida de compra com cards de SSD e dissipador (rankings do ML de 23/12/2026). Não confundir com /blog/gta-6-em-qual-console-jogar (dono de "gta 6 tamanho"; aqui os 212 GB só servem de régua de capacidade, com link) nem com /blog/gta-5-em-cada-console (qual console comprar). Requisitos da Sony, ranking e links mudam: atualizar no mesmo endereço, com a data da consulta. SSD para Xbox é do post 33.
33. `hd-externo-ou-cartao-de-expansao-xbox-series`: dono de "cartão de expansão xbox series s", "hd externo xbox series s", "hd externo xbox series x", "ssd para xbox series s", "xbox series s 512 gb é suficiente", "como aumentar a memória do xbox series s". Post de dúvida de compra com 3 cards de HD externo (ranking do ML de 24/12/2026), sem card do cartão de expansão: em 24/12 ele não apareceu nem na busca da Shopee nem nos mais vendidos do ML. Não confundir com /blog/ssd-para-ps5-qual-comprar (o mesmo assunto no PlayStation; aqui 1 frase com link) nem com /blog/gta-6-em-qual-console-jogar (dono de "gta 6 tamanho" e de qual console comprar; aqui os 212 GB só servem de régua, com link; a seção do Series S de lá linka para cá). Capacidades à venda, regras do suporte do Xbox, ranking e links mudam: atualizar no mesmo endereço, com a data da consulta.

Donos de busca que os posts não disputam: `/guias/como-saber-se-a-promocao-e-verdadeira` (promoção falsa, preço riscado, "De" inflado), `/guias/grupo-de-ofertas-no-whatsapp-e-seguro` (golpe, link falso, segurança do grupo) e `/guias/cupom-da-amazon-como-usar` (tipos de cupom da Amazon).

## 4. Ritmo e tamanho do blog (17/11/2026)

Conversa com o Wellington em 17/11/2026, com o blog em 22 posts e o site com um mês de vida.

- **Ritmo sugerido:** dois posts por semana, em dias fixos, em vez de vários de uma vez (os 22
  primeiros saíram em dois blocos: 10 em 18/10 e 12 entre 10 e 13/11). Nenhum post novo antes da
  Black Friday de 27/11/2026: não daria tempo de aparecer na busca.
- **Tema:** prioridade para quem está para comprar (cupom de loja, "vale a pena", datas do
  calendário de promoções). Tema de quem está com problema (defeito, atraso) ajuda na confiança do
  site, mas traz pouca gente para o grupo.
- **Um post por busca** (§3). Post datado é atualizado no mesmo endereço no ano seguinte, em vez de
  nascer outro.
- **Post parado:** se em uns 6 meses não aparecer em busca nenhuma (Search Console), reescrever ou
  juntar com outro.
- **Post recusado pelo Google (24/12/2026):** o Search Console diz, página por página, o que o Google fez com ela.
  "Rastreada, mas não indexada" quer dizer que ele leu e não quis: não adianta esperar nem pedir de novo, é preciso
  melhorar o texto. Em 24/12, das 39 páginas do sitemap, 26 estavam no Google, 11 tinham sido recusadas e 2 ele ainda
  não tinha visitado. Esses posts vêm primeiro na melhoria da semana (`BLOG-AUTOMATICO.md` §4).
- **Post datado:** vira o ano na segunda quinzena de dezembro, no mesmo endereço (`QUALIDADE.md` §2, "Ano no título").
- **Peso:** quantidade de posts não deixa o site lento. Cada post é uma página própria e o texto
  dos posts não entra no JavaScript das outras páginas (nenhum componente de cliente importa
  `src/data/blog.ts`; se um dia importar, o texto de todos os posts vai junto: não fazer).
- **Lista do blog:** a página `/blog` mostra todos os posts em card, de uma vez. Vale a regra do
  `METODO.md` da fábrica (§3, "Blog que vai passar de 50 posts", caso EvolProt de 08/10/2026):
  perto dos 50 posts a `/blog` passa a mostrar os 12 mais recentes em card e, embaixo, o índice
  completo em texto agrupado por tema; página de tema só a partir de 3 posts. Não é paginação:
  todo post continua a um clique da `/blog`. Medido em 17/11/2026: aqui, 22 posts em card dão
  100 KB de HTML (12 KB compactado); na Virtus, 93 posts em card dão 708 KB (46 KB compactado); no
  EvolProt, com a regra aplicada, 79 KB (12,5 KB compactado).
- **Trava:** a conferência automática disso é código de motor (`scripts/check-indice-blog.mjs`) e
  por isso nasce na fábrica, não aqui. Em 17/11/2026 ela ainda não existe lá: a regra está só no
  `METODO.md`. Proposta de 17/11/2026, a subir por PR na fábrica: barrar o build quando o blog
  passar de 50 posts e a `/blog` ainda mostrar todos em card. Chega neste site pelo
  `atualizar-motor`. Até lá, quem escrever o post 50 confere esta seção.
- **Arquivo dos posts:** `src/data/blog.ts` é um arquivo só (290 KB com 22 posts). Não pesa no
  site, só fica ruim de editar: junto com a divisão da lista, vale separar um arquivo por post.

## 6. Post de lista com produtos reais (30/11/2026)

Pedido do Wellington: lista de produto "com a realidade", que valha a pena ler e indicar. Modelo:
`celulares-mais-vendidos-mercado-livre`.

1. **Ranking com fonte.** "Mais vendidos" só com a lista oficial da loja, citada com data e hora. Fluxo 95 do n8n
   do Railway (`[Ofertas] 95 Blog: mais vendidos do ML com link`, manual): troque `CATEGORIA`, `TOPO` e `CAMPANHA`
   no nó, rode com `ENCURTAR = false` para ler o ranking e a ficha, depois com `true` para gerar os links curtos
   (com os ids escolhidos em `SO_IDS`, só eles são encurtados; lista vazia encurta todos). O campo `fotos` traz
   até 8 fotos do anúncio: para o card, escolher a do produto em fundo branco (a primeira às vezes é foto de
   vendedor, com mão ou mesa aparecendo). Para rever os links de um post já publicado, `CONFERIR` recebe os ids
   dos produtos e o fluxo lê só eles (campo `situacao`); estoque e número de anúncios a API não informa. Os mesmos
   ids em `CONFERIR` e em `SO_IDS`, com `ENCURTAR = true`, geram só os links escolhidos sem ler o ranking de novo.
   O fluxo 95 fica sempre despublicado e igual ao do repositório: anote a versão antes de mexer e volte a ela no fim.
2. **Ficha do fabricante, não a do anúncio.** A ficha de catálogo do ML tem erro (peso da caixa, câmera trocada).
   Todo número sai da página oficial do fabricante; o que não confirmar fica "não informado". Conta de "quantos jogos
   cabem" em HD ou SSD: a caixa conta 1 GB como 1 bilhão de bytes e o Xbox e o Windows contam uns 7% a mais, então
   arredonde para baixo (HD de 2 TB aparece com 1,81 TB: cabem 8 jogos de 212 GB, não 9).
3. **Sem preço no texto.** O botão "Ver preço de hoje" leva ao link curto (etiqueta + `utm_campaign` do post, para
   os cliques do blog contarem a parte no encurtador). Amazon nunca.
4. **Campo `produtos`** do post (tipo `ProdutoPost`), com o marcador `<!--produtos-->` no `conteudo`. Os cards e o
   aviso de link de afiliado no topo saem sozinhos (`src/components/ProdutosDoPost.tsx`). Fotos 600x600 em
   `public/blog/produtos/`.
5. **Honestidade:** cada card tem "Para quem é" e, quando houver, "Atenção" com o ponto fraco real. Tabela
   comparativa e um "como escolher" com critério; lista rasa de link não passa na revisão.
6. **Atualizar** a cada 1 a 2 meses (ranking novo, `dataRevisao`), como melhoria de segunda.
