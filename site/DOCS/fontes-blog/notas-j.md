# Notas da rodada de 17/12/2026 (quinta, automática): 1 post novo

## Search Console (90 dias, 16/09 a 14/12/2026)

19 cliques, 7.716 impressões, posição média 8,9; 31 páginas com impressão, 23 com zero clique.
Nenhuma busca com impressão ficou sem dono no índice ("amazon warranty", 1.432 impr., é do post da Garantia de A a Z;
as da Shopee são do post da loja confiável; "amazon prime brasil frete gratis", 14 impr., é vizinha do post de frete).
Data comercial das próximas 3 a 6 semanas sem post: nenhuma (liquidação de janeiro e material escolar saíram em 10 e
14/12). O tema saiu pelo 3º critério, com prioridade para quem está para comprar (BLOG.md §4): a assinatura do
Mercado Livre, que os posts de frete e de cashback citavam sem explicar.

## Post novo: meli-mais-vale-a-pena

`check:indice --tema "meli+"`: tema livre. Candidato descartado: "Amazon Prime vale a pena" (as páginas da Amazon
respondem 503 a acesso automático nesta sessão, e o valor da assinatura da Amazon não entraria no texto).

Fontes abertas em 17/12/2026 (as páginas do Mercado Livre só mostram o conteúdo com navegador; abertas com o
Chromium da sessão):
- Planos do Meli+ (`/assinaturas/melimais/planos`): Essencial R$ 12,90/mês; Total a partir de R$ 27,90/mês; Mega a
  partir de R$ 74,90/mês; lista de benefícios de cada plano.
- Página do Meli+ (`/assinaturas/melimais`), perguntas frequentes e notas de rodapé: frete grátis para produtos
  selecionados com a etiqueta Meli+; até R$ 15 de desconto no envio rápido em algumas áreas; cobrança de streaming já
  contratado (pausa automática ou não); limite do cashback de R$ 5 por compra e R$ 15 por mês; Cofrinhos 120% do CDI
  até R$ 10 mil.
- Termos e condições da Contratação de Assinaturas (central de ajuda, "Última alteração: 30/10/2026"), lidos
  inteiros: cláusulas 1.1 (frete: Full e cross docking, exclusões, teto de R$ 15), 1.2 e 1.3 (cashback em Meli Dólar:
  3% na parcela padrão e 0,5% nas parcelas extras desde 21/08/2026, tetos, itens usados, Ripio), 1.4 (105% do CDI até
  R$ 20 mil, 120% até R$ 10 mil), 1.6 (devoluções agilizadas e requisitos), 1.7, 2 e 3 (Skeelo, Disney+, pacotes do
  Mega), condições gerais (18 anos, renovação a cada 30 dias, cobrança em outro meio de pagamento, cancelamento sem
  reembolso proporcional, campanhas) e disposições finais (mudança de preço com 10 dias corridos).
- Central de ajuda, artigo 18160: "Ao cancelar uma assinatura, você continua tendo acesso até o período já pago."
- Central de Vendedores: "Implementação permanente do Frete Grátis a partir de R$ 19" (frete para quem não assina).
- CDC, art. 49, texto compilado (Planalto), sem nota de revogação.

Contas nossas (ditas como conta no texto): 12 x 12,90 = 154,80; 5 / 0,03 = 166,67; 3 compras para o teto de R$ 15.

NÃO CONFIRMEI (ficou de fora ou está dito no texto):
- a página `mercadolivre.com.br/l/fretegratis` não abriu hoje (pede login a acesso automático); a regra do frete
  para quem não assina ficou em 1 parágrafo, apoiada na Central de Vendedores e com link para o post de frete;
- passo a passo do cancelamento (a central de ajuda não publica; o post diz isso);
- quanto do catálogo tem a etiqueta Meli+ e quanto o assinante economiza em média (nenhuma página oficial informa);
- valor do CDI e do Disney+ avulso (fora do texto);
- os termos lidos não tratam do prazo de 7 dias; a aplicação do art. 49 à assinatura está marcada como leitura nossa.

Capa: tipográfica (`capas-blog.py`), porque o Gemini recusou de novo a geração (erro 402, créditos da conta). A cena
já está em `CENAS` de `capas-gemini.py`.

## Revisão independente (agente B, 17/12/2026)

1ª volta: as 6 fontes abriram; números, valores, prazos, citações e o art. 49 bateram com a fonte e as contas foram
refeitas. REPROVADO por 1 ponto de tom: o gancho dizia, em primeira pessoa, que o autor leu os termos (fato sobre o
autor sem ele confirmar). Corrigido para forma impessoal. Sugestões de precisão aplicadas: cabeçalho da tabela ("o
programa promete"), "preço final na tela" atribuído ao pacote personalizado do Mega (cláusula 3.3), cashback em
anúncio com parcelas sem juros só em 1 parcela (cláusula 1.2), parágrafo único do art. 49, "a página de ajuda que
consultamos", e os requisitos que faltavam nas devoluções agilizadas (cláusula 1.6).
2ª volta: APROVADO. `conferidoEm` preenchido depois disso.
