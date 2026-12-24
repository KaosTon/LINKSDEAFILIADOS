# Blog automático: escrever, revisar e publicar sem o Wellington no meio (30/11/2026)

Decisão do Wellington em 30/11/2026: o blog publica sozinho, **com revisão do mesmo nível da que é feita na
sessão**. Ritmo: **2 posts novos + 2 melhorias por semana até 28/02/2027** (a melhoria de quinta entrou em
23/12/2026, a pedido do Wellington); a partir de 01/03/2027, **1 novo + 1 melhoria**. "O Google pune porcaria, não
blog bom": o que segura o padrão é este roteiro, não a pressa.

Quem roda: uma sessão agendada (segunda e quinta). Segunda: 1 post novo + 1 melhoria. Quinta: 1 post novo + 1
melhoria (a partir de 01/03/2027 a quinta não faz nada).

## 0. Antes de tudo

1. Ler `site/CLAUDE.md`, `site/DOCS/QUALIDADE.md`, `site/DOCS/BLOG.md` (protocolo e índice) e `site/BRIEFING.md`.
2. Branch nova a partir do `main`: `blog/auto-AAAA-MM-DD`. Nunca commitar no `main`.
3. Regras que não mudam: sem travessão (en/em dash) em lugar nenhum; no texto do site nunca "robô"; nada de
   preço de produto da Amazon; nada de promessa, urgência inventada ou número sem fonte; nenhum dado pessoal.

## 1. Escolher o tema (post novo)

1. Search Console pelo fluxo `[GSC] Consulta Search Console` (n8n da Virtus, `8TjMGJwoWDsZrj1d`, webhook
   `gsc-consulta`, body `{acao:"resumo", site:"temdescontos.com.br", dias:90, top:50}`, header `x-gsc-chave`
   com o valor do nó "Preparar"; **nunca escrever essa chave em arquivo, commit ou mensagem**).
2. Candidatos, nesta ordem:
   - busca em que o site já aparece (impressão) e que **nenhum** post é dono no índice de `BLOG.md`;
   - data comercial das próximas 3 a 6 semanas que ainda não tem post (`calendario-de-promocoes...` lista e linka);
   - dúvida recorrente de quem compra online (direito do consumidor, segurança, como usar cupom, frete, pagamento).

   **Quem está para comprar vem antes (23/12/2026).** O Wellington já tinha pedido essa prioridade (`BLOG.md` §4) e
   o roteiro vinha escapando dela: dos 6 últimos posts novos, 5 foram de direito ou de problema de compra. Leitura do
   Search Console de 22/09 a 20/12/2026: 20 cliques em 10.889 impressões; as páginas que mais aparecem ficam entre a
   posição 5 e a 10, onde quase ninguém clica, e 3.685 dessas impressões são de uma busca em inglês ("amazon
   warranty", zero clique) que não é público do site. Os dois posts de decisão de compra de dezembro apareceram
   rápido: `meli-mais-vale-a-pena` teve 253 impressões e 1 clique nos 4 primeiros dias e `gta-5-em-cada-console`, 695
   impressões em três semanas. Na hora de escolher entre os candidatos acima:
   - **decisão de compra antes de problema de compra:** "vale a pena", "qual escolher", "X ou Y", "serve em", "roda
     em", como funciona um programa de loja (assinatura, frete, cashback, cupom), data comercial. Post de direito ou
     de problema (defeito, atraso, reclamação, estorno): no máximo 1 a cada 3 posts novos;
   - **busca com recorte antes da genérica:** um produto, uma loja, um programa, uma pergunta fechada. Em termo
     genérico o topo é de portal grande e o site fica da posição 18 para baixo ("frete grátis" 18,1; "black friday
     2026" 28,1; "compra garantida" 44,1); em pergunta fechada ele já está na primeira página ("gta 5 roda em quais
     consoles" 7,9; "qual a diferença entre loja oficial e indicado na shopee" 8,3);
   - busca que já tem dono entre a posição 4 e a 15 não vira post novo: vira a melhoria da semana (§4).

   São poucos cliques para tirar prova: é indício somado ao pedido do dono. Rever com o número de fevereiro de 2027.
   Post com cards de produto e link de compra (`BLOG.md` §6) depende do fluxo 95 do n8n do Railway, que a rodada
   agendada não alcança: esse formato é feito na sessão de conversa, não aqui.
3. `npm run check:indice -- --tema "palavra chave"`: se já existe dono, **não** criar outro post; vira melhoria do dono.
4. Assunto com risco (saúde, dinheiro, lei) só com fonte oficial lida inteira. Sem fonte oficial, escolher outro tema.

## 2. Escrever (agente A)

Seguir `BLOG.md` §1 e §2 à risca:
- pesquisa com **fonte aberta e lida na página oficial** (lei no Planalto, regra na central de ajuda da loja,
  órgão público no gov.br). Número e prazo só com fonte e ano. O que não confirmar: "varia", ou fica de fora;
- corpo em HTML no `src/data/blog.ts`: parágrafo de gancho na voz do autor e a resposta em `<strong>` antes do
  primeiro `<h2>`; tabela com dado real quando houver; pelo menos 2 links internos; `servico` dono do assunto;
- **1.200 a 3.000 palavras no corpo** (alvo até 2.500; a trava `check-posts` barra post novo fora da faixa). Faltou
  texto: responder outra dúvida real do tema com fonte, nunca repetir com outras palavras;
- nenhuma resposta começa com "Não.", "Sim." ou "Depende." sozinho: a primeira frase já diz do que é o não ou o sim
  (QUALIDADE.md §2). A `metaDescription` responde a pergunta principal logo no começo;
- ano no título só quando é o ano corrente, e já com o ano seguinte a partir de 15 de dezembro (QUALIDADE.md §2);
- `resumoRapido` (2 a 4 tópicos), FAQ de 3 a 5, `fontes` com link, `tags`, `metaTitle` (até 60) e
  `metaDescription` (140 a 160), `dataPublicacao` de hoje;
- mensagem de WhatsApp do post em `MENSAGENS_POST` (`src/data/whatsapp.ts`);
- item no índice anti-canibalização de `BLOG.md` §3 (dono de quais buscas e com o que não confundir);
- capa própria em **foto realista** (QUALIDADE.md §2), **sem Gemini** (decisão do Wellington, 17/12/2026): escrever a
  cena nova em `CENAS` de `scripts/capas-gemini.py`, gerar a capa tipográfica provisória (`capas-blog.py`) e rodar
  `python3 scripts/capas-fila.py <slug>`: ele pede a foto ao porteiro da máquina de GPU e espera até 12 minutos.
  Saiu: olhar a imagem; com texto, logo ou defeito, rodar de novo (pede outra). Não saiu (máquina ligando ou AWS
  sem vaga): o post sai com a tipográfica e, depois de publicar, a rodada **continua tentando** (§5, passo 6); o
  pedido fica em `capas-fila.json`. Precisa de Pillow (`python3 -m venv /tmp/v && /tmp/v/bin/pip install pillow`).
  Post de lista com produtos: `node scripts/capas-produtos.mjs <slug>`, sem fila;
- **no começo de toda rodada:** `python3 scripts/capas-fila.py --coletar` instala as capas pedidas antes que já
  ficaram prontas; olhar cada uma e incluir no PR do dia, junto com o `capas-fila.json`;
- **não** preencher `revisadoEm` (isso é só quando o Wellington lê). Preencher `conferidoEm` ("dezembro de 2026")
  **só depois** da aprovação do agente B. Post que o Wellington já leu e que foi **reescrito** depois (texto novo, não
  uma frase): manter o `revisadoEm` como está e preencher também o `conferidoEm`. Com os dois, a página diz "Fontes
  conferidas em ... A versão anterior foi revisada por ..." e não afirma para o Google que o autor revisou o texto novo.

## 3. Revisar (agente B, separado)

Um agente novo (ferramenta Agent), **sem ver o raciocínio do A**, recebe só o slug e este roteiro. Ele:
1. abre **cada** fonte citada e confere **cada** afirmação factual, número, prazo e nome de lei/artigo do texto;
2. confere tom (voz do autor, sem exagero, sem promessa), gancho, resposta direta no começo, FAQ útil, nenhuma
   resposta que comece com "Não." ou "Sim." sozinho e ano do título certo;
3. confere canibalização contra o índice e as páginas de guia;
4. confere links internos e externos (abrem, apontam para o que dizem);
5. devolve uma lista objetiva: APROVADO, ou cada problema com a frase e a correção.

O A corrige e o B revisa de novo. **No máximo 2 voltas**: se o B não aprovar, o post **não sai** (PR aberto sem
mesclar, com o motivo) e a sessão avisa no resumo final.

## 4. Melhoria (segunda e quinta)

Antes de escolher, olhar a tabela "Fatos com data marcada" (fim desta seção): data que já passou é corrigida na mesma
rodada, em poucas linhas e com a fonte aberta, e **não conta** como a melhoria.

Escolher **1 página**, nesta ordem (24/12/2026):

1. **Post escondido.** O build avisa (`check-posts`) quando existe post sem `revisadoEm` e sem `conferidoEm`: ele está
   com `noindex`. A melhoria da rodada é passar esse post pelo agente B (§3) e preencher `conferidoEm` se for aprovado.
   Três posts prontos ficaram 40 dias escondidos até 24/12 porque ninguém voltou neles.
2. **De 15/12 a 31/01, post com data comercial que já passou** (Black Friday, Cyber Monday, calendário): virar para a
   próxima edição no mesmo slug, com a data conferida em calendário e o que aconteceu na edição passada como histórico.
   Black Friday e Cyber Monday já viraram para 2027 (24/12/2026). Falta `esquenta-black-friday-comprar-antes-ou-esperar`,
   que ainda fala só de 2026, tem menos de 1.200 palavras e foi recusado pelo Google: é o primeiro da fila.
   Atenção nele: abre com "Faltam poucos dias para a Black Friday" e dá R$ 4,76 bilhões para a sexta de 2025, número que
   não combina com os R$ 5,46 bilhões (+3%) de 2026 da Confi Neotrust. Usar uma fonte só para comparar os dois anos.
3. **Página que o Google leu e recusou.** Mesmo webhook do §1, body `{acao:"inspecionar", site:"temdescontos.com.br",
   url:"<url completa>"}`, uma chamada por URL do `sitemap.xml` (no máximo 6 ao mesmo tempo); a resposta vem em
   `inspecao.coverageState`. "Rastreada, mas não indexada no momento" = leu e não quis. Melhorar de verdade: responder
   mais dúvidas do tema com fonte oficial, dado próprio, tabela, e um link de entrada novo a partir de página que está
   no Google. Leitura de 24/12/2026: `produto-com-defeito-comprado-online`, `pix-ou-cartao-compra-online`,
   `link-de-afiliado-o-preco-muda`, `como-saber-se-um-site-e-confiavel`, `compra-online-nao-chegou-o-que-fazer`,
   `esquenta-black-friday-comprar-antes-ou-esperar`, `cyber-monday-2026-quando-e` (reescrito em 24/12/2026),
   `gta-6-em-qual-console-jogar` e
   `direito-de-arrependimento-compra-online` (este foi mexido em 14/12: esperar os 28 dias).
4. **Página com muita impressão e pouco clique** no Search Console (100+ impressões e 0 clique, ou posição 4 a 15).
   Mexer em: `metaTitle` e `metaDescription` (mais específicos, com a resposta), abertura do post e FAQ com a pergunta
   exata da busca.

Sempre: atualizar `dataRevisao`, mesma revisão do agente B (§3), nunca mudar o slug e nunca mexer só no tamanho de post
que já tem clique. Posts em que ainda há resposta começando com "Não." sozinho, para trocar quando forem mexidos:
`compra-garantida-mercado-livre`, `frete-gratis-amazon-mercado-livre-shopee` e `direito-de-arrependimento-compra-online`.

**Uma página diferente a cada rodada (23/12/2026).** Não escolher página com `dataRevisao` nos últimos 28 dias: o
Google leva de 3 a 4 semanas para mostrar o efeito de uma mudança, e mexer de novo antes disso apaga a medida. Se
todas as candidatas foram mexidas há menos de 28 dias, a rodada não faz melhoria e diz isso no resumo.

**Fatos com data marcada (24/12/2026).** Passou a data: conferir na fonte, trocar o texto e apagar a linha. Post novo que
cite algo que vai mudar em data certa ganha uma linha aqui. Correção desta tabela pode ser feita mesmo em post mexido há
menos de 28 dias: fato errado não espera medida.

| A partir de | O que muda | Post |
|---|---|---|
| 05/01/2027 | Resolução CNSP 496/2026 passa a valer para contratos novos de seguro: conferir se muda algo da garantia estendida (Resolução CNSP 436/2022 e Circular SUSEP 659/2022) | `garantia-estendida-vale-a-pena` |
| 01/03/2027 | Acaba o prazo de 180 dias dos rótulos sem "Alimento notificado na Anvisa": trocar a frase que diz que um pote regular ainda pode chegar sem ela | `whey-e-creatina-como-saber-se-e-original` |
| 01/03/2027 | PL 5229/2025, sobre suplementos, foi da Câmara ao Senado em dezembro de 2026: se virou lei, revisar o post | `whey-e-creatina-como-saber-se-e-original` |
| 01/06/2027 | Situação dos aparelhos citados na base da Anatel (S3L46N, E4GE9R, MW50230 e 3940X2), lida em 23/12/2026: consultar de novo e trocar a data | `tv-box-homologado-anatel-como-saber` |

## 5. Travas e publicação

1. `cd site && npm ci && npm run lint && npm run build` (o build roda todas as travas: copy, robô, links internos,
   markdown, índice, tamanho dos posts, WhatsApp, páginas). Erro: corrigir; não dá para corrigir: não publica.
2. Na raiz do repo: `node testes/bateria/todas.mjs` (sem travessão e sem dado real no repositório).
3. Commit (com a linha `Co-Authored-By` e `Claude-Session` combinadas), push da branch, PR com: tema e por que
   foi escolhido (número do Search Console), fontes abertas, resultado da revisão do B, travas.
4. Esperar os checks do PR (Cloudflare Pages) ficarem verdes e **mesclar** pela API
   (`gh api -X PUT repos/KaosTon/LINKSDEAFILIADOS/pulls/<n>/merge -f merge_method=merge`).
5. Depois do deploy (uns 3 minutos), abrir `https://www.temdescontos.com.br/blog/<slug>`: tem que responder 200,
   sem `noindex`, e aparecer no `sitemap.xml` e no `https://www.temdescontos.com.br/llms.txt` (o índice do site para
   assistentes de IA, gerado no build a partir do sitemap).
6. **Capa na fila: a rodada não termina aqui** (23/12/2026). Se o `site/capas-fila.json` do `main` não estiver
   vazio depois de publicar, voltar ao `main` atualizado, abrir a branch `capas/AAAA-MM-DD` e rodar, em `site/`,
   `python3 scripts/capas-fila.py --coletar --esperar 9` (com o limite do comando em 10 minutos), repetindo até a
   fila esvaziar ou completar 60 minutos. A cada "capa pronta": olhar a imagem, repetir os passos 1 e 2, commit, PR
   só com a capa e o `capas-fila.json`, checks verdes, merge e conferir que o post mostra a foto. Imagem ruim:
   ajustar a cena em `CENAS`, pedir outra com `capas-fila.py <slug>` e não publicar a ruim. Passou dos 60 minutos:
   encerrar; o pedido continua na fila e a próxima rodada coleta no começo dela. Motivo: em 23/12 uma capa do IA
   Novidades ficou pronta 16 minutos depois da publicação e ficou parada até ser instalada à mão.
7. Resumo final da sessão (vai para o celular do Wellington): o que saiu, link, tema e motivo, se a capa saiu em
   foto ou ficou na fila, e o que ficou de fora e por quê. Sempre com o bloco **"Para indexar"**: o link completo
   de cada página nova ou melhorada, um por linha, e o lembrete: Search Console, "Inspeção de URL" no topo, colar o link, "Solicitar indexação".
   O post entra no `sitemap.xml` sozinho; pedir a indexação só acelera (o Google não deixa fazer isso pela API).

## 6. Quando parar e não publicar

- fonte oficial não abre ou não confirma o ponto central do post;
- o tema já tem dono no índice;
- trava do build falha e não dá para corrigir sem mexer em arquivo de motor (`fabrica.json`);
- o agente B não aprovou em 2 voltas.

Nesses casos: PR aberto sem mesclar, explicando o motivo, e o resumo final diz o que faltou.
