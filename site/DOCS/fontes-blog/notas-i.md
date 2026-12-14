# Notas da rodada de 14/12/2026 (segunda, automática): 1 post novo + 1 melhoria

## Search Console (90 dias, 13/09 a 11/12/2026)

19 cliques, 7.092 impressões, posição média 9,1; 30 páginas com impressão, 22 com zero clique.
Nenhuma busca com impressão ficou sem dono no índice: "amazon warranty" (1.166 impr.) é busca em inglês do post da
Garantia de A a Z; as da Shopee são do post da loja confiável (melhorado em 07/12); "amazon prime brasil frete gratis"
(14 impr.) é vizinha do post de frete; "quando inciia promoções 12 12" é do calendário. Por isso o post novo saiu pelo
2º critério (data comercial das próximas 3 a 6 semanas: liquidações de janeiro, que o calendário lista sem post).

## Post novo: liquidacao-de-janeiro-produto-em-promocao-tem-garantia

`check:indice`: "saldão", "queima de estoque", "ponta de estoque" e "mostruário" livres; "liquidação" só toca o post
da troca de presente (dono de "troca em liquidação"; aqui a troca por gosto tem 1 linha de tabela, 1 parágrafo e link).

Fontes abertas em 14/12/2026:
- CDC, texto compilado (Planalto): art. 18, § 1º (30 dias para sanar; depois, substituição, restituição ou abatimento);
  art. 24 (citado inteiro); art. 26, I e II, § 1º e § 3º (30 e 90 dias, entrega, vício oculto); art. 30; art. 31
  (caput); art. 49; art. 51, I (trecho citado). Sem nota de revogação nesses artigos.
- Lei 10.962/2004 (Planalto): art. 2º, III (comércio eletrônico, incluído pela Lei 13.543/2017) e art. 5º (citado inteiro).
- Decreto 5.903/2006 (Planalto): art. 3º (total à vista), art. 9º, IV e VII, art. 10, parágrafo único (arts. 2º, 3º
  e 9º valem para o comércio eletrônico, incluído pelo Decreto 7.962/2013).
- Procon-SP, Perguntas Frequentes, pergunta 22 ("A loja pode vender peças de mostruário? Há garantia para esses
  produtos?"): defeitos informados e detalhados na nota fiscal; para eles "não caberá a garantia legal ou garantia
  contratual"; para defeito não relacionado na nota, reparo no prazo da garantia. A página não traz data.
- Agência SP (Governo de SP), 15/08/2026, "Procon-SP orienta consumidores sobre cuidados nas liquidações de inverno":
  pesquisar antes, guardar o material de divulgação, pequenos defeitos descritos na nota, troca por cor, tamanho ou
  gosto não é obrigatória, forma de pagamento, nota fiscal. É orientação para liquidação de inverno; o post a usa
  como orientação do Procon-SP para liquidações, sem dizer que é de janeiro.
- Procon-SP, release de 26/12/2024 (troca de presentes): "Na compra de itens em promoção, o consumidor também tem
  seus direitos garantidos."

NÃO CONFIRMEI (ficou de fora): data das liquidações de janeiro de 2027 de qualquer loja (nenhuma página oficial
aberta; o post diz que cada loja define); orientação do Procon-SP específica para liquidação de janeiro (o release
"liquidações pós-fim de ano" do portal do Governo de SP não abriu, bloqueio a acesso automático). A frase sobre
produto de vitrine ou reembalado vendido pela internet está marcada como leitura nossa do art. 31.

Capa: tipográfica (`capas-blog.py`), porque o Gemini recusou de novo a geração (erro 402, créditos da conta). A cena
já está em `CENAS` de `capas-gemini.py`.

## Melhoria: direito-de-arrependimento-compra-online

470 impressões, 0 clique, posição 16,9 (maior página com zero clique ainda não melhorada). Buscas: "devolução de
produto comprado pela internet" (17 impr., pos. 44,5), "arrependimento de compra" (14, pos. 16,4), "direito de
arrependimento inclui frete" (6), "direito de arrependimento valor do frete" (6), "prazo para devolução de produto" (6).
Mudou: `metaTitle`, `metaDescription`, a frase em negrito da abertura (com "prazo para devolução de produto comprado
pela internet" e "valor do frete"), duas perguntas do FAQ reescritas com a busca exata, 1 frase na seção do frete de
devolução e `dataRevisao`. Nenhum fato novo: tudo já estava no post e nas fontes dele (art. 49 e Guia de Comércio
Eletrônico do Procon-SP). Slug igual.

## Revisão independente (agente B, 14/12/2026)

Post novo: APROVADO na 1ª volta, sem erro de fato; citações e vigência conferidas na fonte. Ajustes de precisão
aplicados: atribuição à matéria da Agência SP, "uma das principais recomendações" no lugar de "a primeira", exemplos
de material de divulgação fora da atribuição ao Procon-SP, "zíper" e "confira o total" tirados da lista, título da
seção do desconto afastado do guia.
Melhoria: APROVADA na 1ª volta. O revisor achou que "dias corridos" não está no Guia de Comércio Eletrônico do
Procon-SP (a nota de `notas-a.md` estava errada); está nas Perguntas Frequentes do Procon-SP, pergunta 27, que
entrou nas fontes do post. Abertura ajustada para "nesse prazo você pode desistir".
