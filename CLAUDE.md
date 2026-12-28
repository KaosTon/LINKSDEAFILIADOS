# Leia primeiro (quem abrir este repositório)

Robô de ofertas do Wellington (GitHub KaosTon): ele escolhe a oferta, o robô
troca o link pelo link de afiliado dele e posta no grupo de WhatsApp com foto
e legenda. Respostas a ele em português, objetivas, com as perguntas no fim.

## Por onde começar

1. `PLANEJAMENTO.md`: o desenho, o que já está decidido e o que espera
   resposta dele. É o estado de verdade.
2. `LICOES-DO-NETMAX.md`: o que deu errado no projeto da NetMax (mesma
   ferramenta: n8n + Z-API) e como não repetir.
3. `MODELO-RASCUNHO.md`: como o Wellington deve escrever a oferta no Rascunho (modelo testado) e a prévia
   (19/10: a oferta volta no Rascunho e só vai ao grupo com "sim"; `RASCUNHO_PREVIA=nao` desliga).
   Post que sair torto do Rascunho: corrigir a leitura e acrescentar o caso lá e na bateria.
4. `MARKETING.md`: Instagram, status e anúncios para crescer o grupo (26/10), no método da Virtus
   (lote, mosaico, aprovação, campanha pausada até aprovar). Card de oferta em `marketing/cards/`.
5. `lib/ofertas.mjs`: as funções que viram nós Code (links, plataforma,
   Amazon, Shopee, legenda), testadas em `testes/bateria/ofertas.mjs`.

## O caminho do grupo (a prioridade, não perder)

O objetivo é o grupo de ofertas no ar, postando sozinho. Ordem:

1. Ele traz a Z-API (instância nova, número do robô) e preenche as variáveis
   que faltam de uma vez: `ZAPI_INSTANCE_ID`, `ZAPI_INSTANCE_TOKEN`,
   `ZAPI_CLIENT_TOKEN`, `AUTOR_PHONE`, `WEBHOOK_SEGREDO`.
2. Rodar o 99 (diagnóstico) e subir 01, 02 e 03 juntos com a lib atual.
3. Publicar o 01, passar a ele a URL do webhook (com `?k=`) para a Z-API.
4. "Oi" no grupo rascunho e no de teste: ler os ids na execução e pôr em
   `GRUPO_RASCUNHO` e `GRUPO_OFERTAS`.
5. Testar rascunho e garimpo no grupo de teste (send-link com foto).
6. `GARIMPO_LIGADO=sim` e trocar `GRUPO_OFERTAS` para o grupo de verdade.
7. Shopee: quando a API aprovar (pedida 06/10), `SHOPEE_APP_ID` e `SHOPEE_SECRET`.

O aprendizado deste projeto vai para o **KaosTon/opensquad-starter**, sem
dado dele: receita `_recipes/robo-ofertas-afiliado.md` (produto 42), lições
no fim de `skills/n8n/SKILL.md` e em `skills/whatsapp-zapi/SKILL.md`
(PR #19, mesclado em 07/10). Isso é registro; o trabalho principal é aqui.

## Como trabalhar aqui

- Fluxo do n8n: escrever em `infra/n8n/sdk/` (Workflow SDK), compilar com
  `node infra/n8n/compilar.mjs`, rodar `node testes/bateria/todas.mjs`, e só
  então subir (`node infra/n8n/para-sdk.mjs --todos` gera o código para o MCP
  do n8n). Fluxo publicado que é editado vira rascunho: publicar de novo.
  Ajuste do fluxo inteiro (por exemplo, não guardar a execução que deu certo)
  vai numa linha `/*AJUSTES:{...}*/` no arquivo do SDK; o compilador junta no
  `settings` do export.
- Lógica nova de nó Code nasce como função em `lib/` com teste, e o teste
  tem que falhar no código antigo antes de valer.
- Trabalho direto no `main`.
- Subir um nó Code pelo MCP do n8n (Railway): `update_workflow` com `setNodeParameter` em `/jsCode` e o código inteiro do export (`infra/n8n/exports/*.json`); depois `get_workflow_details` (sai em arquivo), comparar com o export normalizando os escapes `\u{...}` e `\u....` até dar "igual: true", e só então `publish_workflow`. Editar fluxo publicado cria rascunho: sem publicar, não vale.
- Conferir variável sem ver o valor: o Ensaio 96 (`V0XEygzTlePVkDCY`, nó "Le o post", rodar com executionMode manual) recebe um código que só devolve tem/não tem ou true/false. Nunca devolver o valor de segredo, token, `?k=` ou link de convite do grupo.
- No nó Code do n8n `URL` não é global: usar `require('url')`.
- Teste visual pedido pelo Wellington: mandar a prévia no rascunho antes de ligar no grupo (o robô ignora o que ele mesmo manda, então nada vaza para o grupo).
- Bateria: `node testes/bateria/todas.mjs` e olhar o código de saída; um `| grep` no meio já escondeu um SyntaxError.

## Regras que não mudam

- Site (`site/`): antes de qualquer página ou post, ler `site/DOCS/QUALIDADE.md` (padrão da Virtus e da
  fábrica). No texto do site, nunca "robô": falar da conferência (18/10/2026, trava no build).

- Segredo (token da Z-API, chaves das lojas, senha) nunca no chat, no git ou
  em documento. Mora nas variáveis do n8n. Se o Wellington colar um, avisar.
- Dado pessoal (telefone de membro do grupo, conversa) nunca no git. Telefone
  em teste é inventado (bloco repetido ou sequência: a bateria confere).
- O número do grupo de ofertas é separado do número da Juliana (NetMax).
- Não mexer nos projetos da NetMax (tv_netmax) nem da Virtus.
- Sem travessão em nenhum arquivo (a bateria `sem-travessao` confere).

## Fluxos no n8n (Railway, projeto pessoal 2Re5IRd41nXG21gD)

| Fluxo | id no n8n | Estado |
|---|---|---|
| 01 Entrada (rascunho -> grupo) | `Q29NVtchUBdLaeKH` | PUBLICADO 15/10. Formatação do WhatsApp (18/10): `lerPost` tira `*negrito*`, `~riscado~` e `_itálico_` antes de ler; sem isso o preço riscado virava o preço e o nome sumia (oferta da TV via cutt.ly recusada). Publicado só no 01; o 02 e o 03 levam a lib nova no próximo deploy deles (export local já está à frente do que está no ar). Webhook `/webhook/ofertas-zapi?k=` na Z-API. Com nome e preço lidos, sai no padrão do garimpo (chamada, nome, De/por, link, cupom); senão, o texto como veio com os links trocados. Mensagem só de texto (colada, sem prévia) ganha a foto oficial: API da Shopee por loja e item, ou página da Amazon. Mensagem colada com prévia (17/10): a foto da prévia é miniatura (106x140, saía borrada), então a foto oficial vem primeiro e a miniatura só se não houver outra. ML de anúncio (/up/MLBU) a API não libera foto: para foto boa, mande a foto do produto como imagem com o texto na legenda. Link escondido de outro afiliado (18/10: `cutt.ly` para `meli.la` para a vitrine `/social/` de outra pessoa): o robô abre a vitrine, confere o produto em destaque pelo nome do texto e posta com a sua etiqueta; vitrine com outro produto é recusada. O card da vitrine mudou em 18/10 (o código do catálogo vem em `product_id`). Nome e preço na mesma linha ("TV 65 | De R$X Por R$Y") também são lidos |
| 02 Gateway de saída (Z-API) | `0lJeNYqZyDG9Rq2J` | PUBLICADO 17/10. Logo TD nas fotos (18/10, tamanho médio 130, aprovado pelo Wellington nas prévias do rascunho): o send-link usa `ENCURTADOR_URL/foto?u=&a=&t=130` (assinado com HMAC de `ENCURTADOR_SEGREDO`; o encurtador enquadra em 1200x630 e põe o logo, `encurtador/foto.mjs`); foto da Amazon segue só no weserv, sem logo (regra da Amazon); `FOTO_COM_LOGO=nao` desliga. Vários grupos: `phone` (e `GRUPO_OFERTAS`) aceita ids separados por vírgula; a mesma mensagem vai para cada um com `GRUPOS_INTERVALO_SEG` (15 s, variando 30%) entre eles, total abaixo de 200 s; ok = saiu em pelo menos um. Encurta uma vez só. Links do Mercado Livre saem encurtados pelo encurtador (ENCURTADOR_URL + ENCURTADOR_SEGREDO no n8n); se o encurtador falhar, vai o link original. Amazon vai direto (regra da Amazon) e Shopee já é curto. send-link com `linkType: LARGE` e a foto enquadrada em 1200x630 (images.weserv.nl, borda branca; sem isso a foto quadrada sai cortada). Plano B: send-image com a foto original |
| 03 Garimpo automático | `w7x4LWl6wiBWRZDB` | PUBLICADO 15/10 com `GARIMPO_LIGADO=sim`. O grupo em que ele posta virou o grupo oficial (17/10: o Wellington pôs foto, nome e descrição e vai usar esse mesmo). Fontes: canais do Telegram, Shopee oficial (productOfferV2, 1 a cada 3, desconto 30%+, maior comissão), Amazon /deals. Ritmo: espalha o limite do dia até as 22h (guarda 1 para a noite), 2h30 entre posts de madrugada. Não repete o mesmo tipo de produto em 6 posts. Vez do eletrônico (17/10, `GARIMPO_ELETRONICO_A_CADA`, padrão 2, 0 desliga): depois de 1 post sem eletrônico, o próximo tenta eletrônico primeiro em todas as fontes (pelo nome, `ehEletronico`); sem nenhum, sai o de sempre. Medido antes: 4 eletrônicos em 14 posts. Convite diário (17/10, `GARIMPO_CONVITE_HORA`, 19h): pede no grupo para compartilhar, com `temdescontos.com.br/grupo?de=indicacao`. Sugestão de status (17/10, `GARIMPO_STATUS_HORA`, 12h): a oferta de maior % OFF do dia até ali vai para o rascunho com `?de=status` no fim, para o Wellington encaminhar para o status dele (o status do número do robô quase ninguém vê). `GRUPO_LINK` troca o link do grupo; 0 desliga cada um. Resumo das 22h com painel (17/10): membros do grupo (Z-API `light-group-metadata`, soma os grupos de `GRUPO_OFERTAS`) com a diferença do dia e de 7 dias, cliques no convite por origem e as 3 ofertas mais clicadas (diferença dos contadores do encurtador para a foto da véspera em `mem.historico`), e vendas da Shopee do dia (`conversionReport`: pedidos, valor e comissão estimada; são todas as suas vendas de afiliado da Shopee). Domingo: membros dia a dia. O que falhar fica de fora. Amazon, ML e Magalu: só no painel de cada loja. Loja confiável na Shopee (18/10): pela API (`ratingStar`, `sales`, `shopType`), produto da Shopee só sai com nota de 4,5 para cima (`GARIMPO_SHOPEE_NOTA_MIN`) e 50 vendas ou mais (`GARIMPO_SHOPEE_VENDAS_MIN`, 0 desliga); de R$1.000 para cima (`GARIMPO_SHOPEE_CARO`), só de loja oficial (tipo 1) ou indicada (tipos 2 e 4). Vale para a lista oficial e para Shopee vinda de canal; o descarte aparece no resumo. Amazon: confere preço e usa título e foto oficiais. Mercado Livre de catálogo (/p/MLB): confere preço, nome e foto pela API (fluxo 04; anúncio comum MLB-123 a API não abre). Preço do catálogo (23/12): a API passou a esconder o preço (403 em `/products/{id}/items`, 11 de 11 links medidos) e a oferta caía como `sem_preco_na_loja`, o motivo número 1 do resumo. Sem preço na API, vale o do card da página de afiliado que o link abre (a mesma fonte dos outros links do Mercado Livre), com nome e foto da API; sem card, cai como `ml_catalogo_sem_preco`. A trava de preço diferente do canal continua. Ensaio com 18 ofertas reais de 23/12: 5 sairiam antes e 13 depois. Nome (23/12): linha de desconto ("45% de desconto") ou de loja ("Vendido por...", "Mais na Amazon") não vira nome do produto (17 de 179 posts de um canal em 48 h). Descartes por loja (23/12): `resumo.descartesPorLoja` e `mem.ultimosDescartes` (os 30 últimos, com o produto) saem no resultado do nó Garimpa como `descartes_por_loja` e `ultimos_descartes`. Travas (16/10): link com produto diferente do texto (nome ou quantidade) não sai; ML sem como conferir só se o post tiver até 30 min (`GARIMPO_IDADE_SEM_CONFERIR`); "De" do canal com mais de 70% OFF sem a loja confirmar sai do post. Às 22h manda o resumo do dia (postados por loja, descartes por motivo) no rascunho. Rodada na mão não posta. O 01 foi republicado em 17/10 com a lib atual. Etiqueta da Shopee (17/11): o link da lista oficial (offerLink) saía sem sub_id; `comEtiquetaShopee` pede o link curto em cima dele com a etiqueta `grupo` (mesma conta e mesma campanha, só muda o `utm_content` de `----` para `grupo----`; conferido com a conta real). Se a Shopee não responder, sai o link da oferta. Para conferir um post: abrir o `s.shopee.com.br/...` e procurar `utm_content` na página |
| 04 Mercado Livre | `s3ybSgtGEWoPM3x5` | PUBLICADO 16/10. Acesso OAuth à API do ML (app no ML Developers; `ML_APP_ID` e `ML_SECRET` no Railway). Webhooks: `ml-autorizar` (página com o botão; o dono autoriza uma vez), `ml-retorno` (troca o código e guarda o token na memória do fluxo, só a primeira conta), `ml-token` (entrega o token com o cabeçalho `x-chave` = sha256 de `ml-token:` + ML_SECRET). Renova de hora em hora. Lib: `lib/mercadolivre.mjs` |
| 05 Aviso de entrada e relatório do dia | `9RaRnNbTCpxPlbAn` | PUBLICADO. A cada 5 minutos confere quem entrou na comunidade e avisa no rascunho; às 23h50 manda o relatório do dia (entradas e saídas com a origem, cliques em "Entrar no grupo", anúncios, saldo). Regras em `lib/aviso-entrada.mjs` e `lib/relatorio-grupo.mjs`. Rodado na mão devolve só a prévia, sem mandar nem gravar. 26/12: clique de botão do site só conta como gente com a marca do toque (ver o encurtador, abaixo); link de fora do site segue pela rajada e pela varredura. 28/12: na rajada, o link de fora conta também o robô já reconhecido (em 27/12 o link do `/llms.txt`, aberto no meio de 34 botões em 2 segundos, saiu como clique de gente). |
| 08 Vigia da Z-API | `hqsXL1Cxf0bLxKat` | PUBLICADO 22/11. A cada 10 min pergunta à Z-API se o WhatsApp do robô está conectado (em 21/11 caiu às 18h e ninguém soube até o dia seguinte). Caiu: push no celular pelo ntfy (tópico em `AVISO_NTFY_TOPICO`, repete a cada `AVISO_REPETIR_MIN`=180, não toca das 23h às 7h); voltou: push e aviso no rascunho. Avisa o vencimento do plano da Z-API 3 dias antes. Lógica em `lib/vigia-zapi.mjs` |
| 09 Cupons do Mercado Livre | `NQV4Ny2lWp9foGg8` | PUBLICADO 24/11. Um post por dia (a partir de 11h30, `CUPONS_HORA`) com até `CUPONS_MAX` (5) cupons do canal "Afiliados e Criadores Mercado Livre", guardados pelo fluxo 01 no encurtador com tipo cupom (`/api/canal?tipo=cupom`; o garimpo não recebe esses). Só cupom válido, sem repetir em 5 dias, link trocado pelo seu (`ML_ETIQUETA`, `ML_MATT_TOOL`). Só posta com `CUPONS_LIGADO=sim`. Lógica em `lib/cupons-ml.mjs` |
| 10 Cupons do site | `TxBpaAm2HTqKThLA` | PUBLICADO 21/12. A cada 30 min junta os cupons do Mercado Livre ainda válidos: os do canal oficial de afiliados (posts guardados pelo fluxo 01 no encurtador, agora por 10 dias; `/api/canal?tipo=cupom&horas=240`) e os códigos dos canais públicos do Telegram (`GARIMPO_CANAIS`) com desconto e regra escritos. O link dos canais do Telegram não vai: o meli.la deles abre a vitrine de afiliado do próprio canal (/social/canal); desses cupons, a página mostra só código e regra, e o botão geral leva à página de ofertas do ML com a sua etiqueta. Cupom do canal oficial leva o link dele trocado pelo seu e encurtado. Manda a lista ao encurtador (`POST /api/cupons`); a página `www.temdescontos.com.br/cupons/mercado-livre` lê o GET pela função do Cloudflare Pages (`site/functions/cupons/mercado-livre.js`), sem rebuild. `CUPONS_SITE_LIGADO=nao` desliga. Lógica em `lib/cupons-ml.mjs` (postsDoTelegram, lerCuponsTelegram, juntarCupons, cupomParaSite) |
| 11 Busca do site | `34ETHUyww5J43vX8` | PUBLICADO 23/12. Atende a página `/buscar` do site: `GET /webhook/busca-site?q=` com o cabeçalho `x-chave` (a chave é o segredo `BUSCA_CHAVE` do Cloudflare Pages; o fluxo guarda só o sha256 e, sem a chave, responde `motivo: chave` sem chamar a Shopee). Consulta a Shopee pela API oficial (`productOfferV2` com `keyword`: 40 parecidos e 40 mais vendidos, ao mesmo tempo), aplica a regra de loja confiável do grupo com números fixos (nota 4,5, 50 vendas, de R$ 1.000 para cima só loja oficial ou indicada: é o que a página promete) e devolve até 24 anúncios, o produto buscado antes dos acessórios (`buscaNoNome`; o mesmo anúncio repetido sai uma vez), e o modelo do link de busca do Mercado Livre, da Amazon e da Magalu com as etiquetas (`ML_ETIQUETA`, `ML_MATT_TOOL`, `AMAZON_TAG`, `MAGALU_LOJA`). A Shopee devolve "System Error" em rajadas de 1 a 5 s (medido em 23/12): a consulta insiste com pausa de 0,6 s por até 6 s (até 8 s na lista que falta, quando a outra já veio) e responde em até 12,5 s. Cada busca gasta no máximo 16 chamadas, somando as duas listas (6 quando mais da metade do teto da hora já foi); esse 16 é a `RESERVA` de `site/functions/api/busca.js`: mudou num, mudar no outro. Toda resposta leva `chamadas`, o que a busca gastou, para a função do site acertar a conta. Teto próprio de chamadas, para não gastar a cota do garimpo: 900 por hora e 8000 por dia (`BUSCA_SHOPEE_POR_HORA` e `BUSCA_SHOPEE_POR_DIA` mudam os dois; `0` = nenhuma chamada). Esses dois tetos são aproximados com buscas ao mesmo tempo (a memória do fluxo só é gravada no fim de cada execução); quem conta de forma exata é a função do site. Shopee avisou limite: a lista para por 10 min (`motivo: limite`). `BUSCA_SITE_LIGADO=nao` desliga a lista da Shopee (`motivo: desligada`; a página fica só com os botões das lojas). `?so=modelos` devolve só os modelos de link das lojas, sem chamar a Shopee. Não posta nada e não guarda o que foi buscado; execução que deu certo não fica na lista do n8n. "Rodar na mão" é o ensaio: buscas de verdade e a impressão digital do código, que tem que bater com a que `testes/bateria/busca-site.mjs` imprime. Lógica em `lib/busca-site.mjs` |
| 12 Busca do site: mais vendidos do Mercado Livre | `Tdk3SegM5TS6aYmj` | PUBLICADO 23/12. Atende o bloco "Mais vendidos no Mercado Livre" da página `/buscar`: `GET /webhook/busca-ml?q=&c=` com o mesmo cabeçalho `x-chave` do fluxo 11 (o fluxo guarda só o sha256). `c` (0, 1 ou 2) é o botão de categoria que a pessoa tocou. Usa a API oficial do Mercado Livre com o token do fluxo 04, em cinco passos: palpite de categoria pelo termo (`domain_discovery`), votação com os produtos do catálogo que a busca acha (`/products/search`), lista dos 20 mais vendidos de até 4 categorias (`/highlights`), leitura do nome e da foto de até 20 produtos (`/products/{id}`) e ordem: primeiro os que têm no nome o que a pessoa digitou. Devolve até 10 produtos e até 3 categorias. Não tem preço, porque a API não libera (403 em `/products/{id}/items`): o preço aparece na página do produto. O link é o do catálogo com a etiqueta (`ML_ETIQUETA`, `ML_MATT_TOOL`). Categoria sem relação com o termo não vira botão, e sem lista a resposta é `motivo: sem_lista` e o bloco some da página (caso de tênis, que o Mercado Livre não ranqueia no catálogo). A votação é a única chamada que às vezes volta 429: tenta de novo uma vez e, se falhar, usa só a categoria mais provável, com `provisoria: true`, que a função do site guarda 5 min em vez de 1 hora. Cada busca nova gasta até 27 chamadas ao Mercado Livre; a repetida sai guardada do Cloudflare. `BUSCA_ML_LIGADO=nao` desliga só este bloco e `BUSCA_SITE_LIGADO=nao` desliga os dois. Não posta nada e não guarda o que foi buscado. "Rodar na mão" é o ensaio, com a impressão digital do código, que tem que bater com a de `testes/bateria/busca-ml.mjs`. Lógica em `lib/busca-ml.mjs` |
| 13 Aviso ao Bing | `YRINfiqABkVcpX5S` | PUBLICADO 24/12. De hora em hora (minuto 17) lê o mapa do www.temdescontos.com.br e do ianovidades.com.br, compara com a última vez e avisa o Bing só das páginas novas, com data de alteração mais nova ou retiradas, pelo IndexNow (serve também Yandex, Naver e outros; o Google não usa). Nada mudou: não chama ninguém. Página já publicada só é avisada de novo se a data dela no mapa mudar (`dataRevisao`), e uma vez por dia no máximo; segunda mudança no mesmo dia, avisar à mão com o pedido de `pedidoIndexNow`. A memória é a linha `aviso-bing` da data table `vigia_memoria`. Se um site falhar, a memória dele não anda e a hora seguinte tenta de novo; 24 falhas seguidas viram um push no ntfy. Só a resposta 200 vale como avisado: 202 (chave por conferir) conta como falha e o lote vai de novo, porque em 24/12 as 6 páginas que voltaram 202 não apareceram na lista do Bing Webmaster (menu IndexNow) e as 2 seguintes, com 200, apareceram. Prova de posse: o arquivo `{chave}.txt` na raiz de cada site (`site/public/` aqui, `public/` no ianovidades), que não é senha e não pode ser apagado. Para desligar, despublicar o fluxo. Lógica em `lib/aviso-bing.mjs`, bateria em `testes/bateria/aviso-bing.mjs` |
| 14 Vigia da notícia do dia | `QZ5RAaG75Cr2Fin6` | PUBLICADO 24/12. Todo dia às 9h (fuso de Brasília na configuração do fluxo) abre o `news-sitemap.xml` do ianovidades.com.br e procura a notícia com a data de hoje. Achou: não faz nada. Não achou, ou o site não abriu em 3 tentativas: um push no celular pelo ntfy (`AVISO_NTFY_TOPICO`, o mesmo canal do fluxo 08). Existe porque em 24/12 a rotina que publica caiu no começo, por limite de uso do modelo, sem avisar ninguém. Rodado na mão manda sempre um push de teste (o de 26/12 chegou no celular do Wellington). Não guarda memória e não publica nada. Para desligar, despublicar o fluxo. Lógica em `lib/vigia-noticia.mjs`, bateria `vigia-noticia` |
| 96 Ensaio: lê um post do canal | `V0XEygzTlePVkDCY` | manual; investigar post errado (preço e foto na página da Amazon) |
| 97 Ensaio: de onde tirar ofertas | `dg95IghMfsJGlosW` | manual |
| 98 Ensaio: abre link curto | `dtJ7lwTKLItlckuD` | manual |
| 99 Diagnóstico | `ACXO2u8Hk4mjaxmm` | manual; rodar depois de mudar variável |

**Grupos (18/10):** `GRUPO_RASCUNHO` = Rascunho, `GRUPO_OFERTAS` = o grupo que era de teste e virou o oficial (17/10, com foto, nome e descrição; 14 membros em 17/10). O perfil do número do robô já se chama "Tem Descontos Oferta..."; se aparecer outro nome num celular, é o contato salvo na agenda daquele celular. Configuração do grupo recomendada: só admins editam e "Adicionar membros" desligado para membros.

**Railway (18/10):** todas as variáveis opcionais foram criadas com o valor padrão (lista em PLANEJAMENTO.md), menos `GARIMPO_PROIBIDO` (apagada de propósito), `ML_RETORNO` e `ML_TOKEN_URL`. `GARIMPO_POR_DIA=40` desde 15/10.

**Mudou a lib:** subir de novo os nós Code que a usam (01, 02 e 03) quando a mudança afetar cada um.

## Vários grupos de ofertas (estrutura pronta 17/10, em uso: 1 grupo)

Cada grupo do WhatsApp aceita até 1.024 pessoas. Quando o grupo atual estiver perto de encher:
1. Criar o grupo novo (mesmo nome com #2, #3...), pôr o número do robô como admin e o número reserva também.
2. Railway, n8n: `GRUPO_OFERTAS` = ids de todos os grupos separados por vírgula, na ordem (`id1,id2`). Deploy.
3. Railway, ENCURTADOR: `CONVITE_GRUPO` = convites de todos, na mesma ordem. O `/grupo` (site, bio, posts) abre o ÚLTIMO, o mais novo, que tem vaga; `/grupo?n=1` abre um específico.
4. Com muitos grupos, ficar de olho no volume do número (cada oferta vira uma mensagem por grupo) e no plano da Z-API.

## Domínio, encurtador e site (16/10)

- `temdescontos.com.br` (Registro.br, DNS no Cloudflare). Sem www = **encurtador** (`encurtador/`,
  serviço ENCURTADOR no Railway, volume `/data`, `BASE_URL`, `ENCURTADOR_SEGREDO`, `CONVITE_GRUPO`;
  CNAME da raiz para o Railway, proxy do Cloudflare desligado). Com `SITE_URL`, a raiz e qualquer
  caminho que não é link curto vão para o site; código vencido vai para `/oferta-encerrada`;
  `/grupo?de=` abre o convite e conta a origem (`/api/cliques`, campo `grupo`).
  **Marca do toque (26/12):** todo link de botão do site sai com `&toque=0` (`linkWhats`, em
  `site/src/data/site.ts`) e um script da página troca o 0 por um número sorteado na hora em que alguém toca
  (`site/src/lib/toque.mjs`; o número vale uma vez e nunca é gravado em disco). O encurtador anota em cada clique
  o que chegou (`grupoRecentes`: hora, origem e `toque`, nada de quem clicou): `true`, alguém tocou no botão;
  `false`, link de botão aberto sem toque (programa lendo a página); `null`, link sem o parâmetro, de fora do
  site. O relatório do dia (fluxo 05, `separarRobos` em `lib/relatorio-grupo.mjs`) conta `true` como gente (só
  não conta toque vindo de 3 páginas diferentes em 5 segundos, que é programa tocando de verdade), tira `false` e
  deixa `null` na regra antiga (rajada e varredura, medidas só entre eles), menos quando a origem é de página do
  site (endereço antigo, guardado por robô). Nasceu do relatório de 23/12: 10 cliques "de gente", todos de programa
  lendo os links. **Link para colar fora do site (bio, status, anúncio direto) é escrito à mão, com origem
  própria (`insta`, `status`, `indicacao`, `facebook`, `anuncio`), nunca copiado de um botão do site**: o copiado
  leva a marca já usada e a origem da página, e conta como acesso automático. Origem começada por `teste` fica
  fora do relatório (é a de conferência).
  **Colado em rajada (28/12):** na rajada, o `null` conta também o robô já reconhecido: link de fora no mesmo
  segundo de 2 aberturas sem toque, ou a menos de 5 segundos de 2 botões de páginas diferentes, é do mesmo
  programa. Na varredura não: ela leva horas e não pode derrubar quem veio do status no meio. Nasceu do relatório
  de 27/12 (2 cliques; um era o link do `/llms.txt` aberto junto de 34 botões em 2 segundos). Conferido em celular
  de verdade em 27/12: o toque do Wellington chegou `true`. **Limite que fica:** link de fora não tem marca; um
  programa que abre o link simples (`direto`) sozinho e devagar conta como gente (26/12: 3 acessos, um a cada
  14 minutos e meio cravados). Se voltar, a saída é olhar o intervalo igual entre os acessos da mesma origem.
  `GET /api/cupons` (sem senha, 21/12) entrega a lista da página de cupons do site; quem grava é o fluxo 10
  (`POST /api/cupons`, com a senha).
- `www.temdescontos.com.br` = **site** (`site/`, Next.js estático da fábrica de sites, Cloudflare
  Pages com diretório raiz `site`). Ler `site/CLAUDE.md` e `site/BRIEFING.md` antes de mexer.
  O que o site diz sobre o robô sai daqui (conferências, lojas, horário): mudou a regra no robô,
  mudar o guia em `site/src/data/paginas-servico.ts`.
