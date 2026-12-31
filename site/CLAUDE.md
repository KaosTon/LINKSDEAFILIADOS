# Site do Tem Descontos

Site feito na fábrica de sites do Wellington (repo `KaosTon/fabrica-sites`). O padrão de qualidade
e as regras de trabalho moram lá; esta pasta tem o site e o conteúdo do Tem Descontos. Ela fica
dentro do repo do robô (`LINKSDEAFILIADOS`), que trabalha direto no `main`.

## Comece por aqui, sempre
0. Leia `DOCS/QUALIDADE.md`: o padrão que todo trabalho no site segue (regras do Tem Descontos,
   padrão da Virtus e método da fábrica) e o checklist antes do PR.
1. Leia `BRIEFING.md` inteiro: o que já se sabe (não perguntar de novo), o que falta, as regras do
   segmento (§4) e o que já foi decidido (§5).
2. Leia o `metodo/METODO.md` do fabrica-sites: SEO medido, blog, design sem cara de IA, travas.
3. Dado só existe em `src/data/`. Nunca escrever nome, loja, horário ou link solto em componente.
4. O que o site diz sobre o robô (conferências, lojas, horário) sai do código do robô
   (`lib/ofertas.mjs`, `infra/n8n/sdk/03-garimpo.js`, `encurtador/servidor.mjs`). Mudou lá, muda aqui.

## O que é motor e o que é deste site

`fabrica.json` lista os arquivos do MOTOR. Eles chegam do fabrica-sites (`atualizar-motor`).
**Não editar motor aqui**, com duas exceções feitas em 16/10/2026 (também em `fabrica.json`,
campo `alteradoAqui`), que precisam virar opção na fábrica antes de o próximo `atualizar-motor`
sobrescrever:
- `scripts/check-links-internos.mjs`: aceita a rota `/guias/[slug]` além de `/servicos/[slug]`.
- `src/lib/fontes-og.ts`: `fontesOg()` lê a Montserrat (no modelo, `fontesCormorant()`) e `logoOg()` põe o logo nas imagens geradas.

Outras diferenças do modelo, todas fora do motor: o botão verde abre o grupo (`linkWhats` em
`site.ts` leva a `temdescontos.com.br/grupo?de=`), as páginas de serviço são guias
(`src/app/guias/[slug]`), não há unidades, e o schema é `Organization` + `WebSite`.

## Onde estamos (atualizar a cada entrega)
- 16/10/2026: site criado (motor 2e80b5e). Home, 3 guias, Sobre, Blog (vazio), /links,
  /oferta-encerrada, 404 e política de privacidade. Build com todas as travas passando; conferido no
  `wrangler pages dev` em 1280 e 390, console sem erro. `noindex` ligado. No ar no mesmo dia em
  `www.temdescontos.com.br` (Cloudflare Pages) e com `SITE_URL` no encurtador. Falta: BRIEFING §2.
- 18/10/2026: 10 primeiros posts no blog (rota saiu de `_post` para `src/app/blog/[slug]`), assinados
  por Wellington Santos, capas geradas por `scripts/capas-blog.py`. Pesquisa e fontes em `DOCS/fontes-blog/`.
  Nesta sessão a rede bloqueou a abertura direta dos sites oficiais: tudo foi conferido pelo trecho da
  página oficial na busca. Antes de preencher `revisadoEm`, abrir as fontes de `DOCS/REVISAO-BLOG.md`.
- **Imagem, desde 17/12/2026: sem Gemini.** Capas e fotos são geradas na máquina de GPU do Wellington pelo porteiro
  (`infra/cloudflare/gpu-porteiro.md`; `scripts/capas-fila.py` para capa do blog, `marketing/instagram/foto.py` para
  as demais). O item abaixo é histórico.
- Próximo (combinado em 18/10/2026): com a rede liberada no ambiente e `GEMINI_API_KEY` nos segredos
  do ambiente (como na Virtus, que gera a imagem pelo Gemini; ver `DOCS/PROTOCOLO_BLOG.md` §4.5 no
  projeto-virtus-site), conferir as fontes inteiras, trocar as capas tipográficas por imagem gerada e
  dar a abertura com gancho aos outros 8 posts.
- 13/11/2026: 3 posts de ponte entre os sites do Wellington (branch `blog/pontes-entre-sites`, sem push): TV box
  homologada na Anatel (1 link para iptvdacasa.com.br), garantia estendida (1 link para a Virtus Corretora) e whey e
  creatina regulares na Anvisa (1 link para o EvolProt). Cada post tem UM link externo de ponte, no meio do texto, com
  a relação de dono dita na frase. Fontes abertas na página oficial em 13/11/2026 (Anatel, SUSEP, Anvisa, Planalto).
  Capas tipográficas (`python scripts/capas-blog.py slug`, que agora aceita o slug para não regravar as capas do
  Gemini). Sem `revisadoEm`: ficam com `noindex` até o Wellington revisar. Travas para marcar a revisão em
  `DOCS/REVISAO-BLOG.md`, Lote 4 (painel da Anatel, post do IPTV da Casa no ar, post da Virtus corrigido).
- 23/12/2026: busca de produtos em `/buscar` (no ar no mesmo dia, com o ok do Wellington depois de ver a
  prévia). A página é estática (`src/app/buscar/page.tsx`) e o resultado vem de `GET /api/busca?q=`
  (`functions/api/busca.js`), que pergunta ao fluxo 11 do n8n. Da Shopee vem a lista, pela API oficial de afiliados
  (a mesma do grupo), com a regra de loja confiável do grupo: nota 4,5 ou mais, 50 vendas ou mais e, de R$ 1.000 para
  cima, só loja oficial ou indicada. O produto buscado aparece antes dos acessórios. Do Mercado Livre, da Amazon e da
  Magalu sai só o botão que abre a busca na loja, com a etiqueta de afiliado: sem produto e sem preço (preço da Amazon
  nunca entra no site). Texto em `src/data/busca.ts`, contas em `src/lib/busca.ts`, tela em
  `src/components/BuscaProdutos.tsx` e `FormBusca.tsx` (o campo também está na home). Entraram junto: "Buscar" no
  menu, `/buscar` no sitemap e dois itens novos na política de privacidade (o campo de busca é o único do site, e o
  que se digita vai ao nosso servidor e fica no endereço da página; o servidor conta as buscas por conexão com um
  código derivado do IP, guardado por pouco tempo). Os botões das lojas chegam antes da lista
  (`/api/busca?q=...&so=lojas`) e ficam na tela mesmo se a Shopee falhar. Baterias na raiz do repo:
  `testes/bateria/busca-site.mjs` (fluxo) e `testes/bateria/busca-funcao.mjs` (função).
- 23/12/2026: página inicial redesenhada (pedido do Wellington: estava simples demais e sem imagem). No ar no mesmo
  dia, com o ok dele depois de ver a prévia do branch `home/pagina-inicial-nova`. O texto mora em `src/data/home.ts`
  e o desenho em `src/app/page.tsx`; o CSS novo fica todo dentro de `.pagina-home` (`globals.css`). Ordem da página:
  topo com foto e, por cima dela, a ficha das conferências; faixa de números; ofertas do grupo (trilho no celular,
  grade de 5 no computador, em `OfertasHome.tsx`, que é só da home: o `/entrar` segue com `OfertasDoGrupo.tsx` e não
  mudou); busca e cupons; como funciona, com foto; os 3 guias com foto (campo `foto` em `SERVICOS`, arquivo em
  `public/guias/<slug>.webp`); blog com o post mais novo em destaque e atalhos por tema (`/blog#tema`); dúvidas; chamada
  final. As 5 fotos (`public/home/` e `public/guias/`) foram feitas na máquina de GPU pelo porteiro, sem logotipo e sem
  texto, e mostradas ao Wellington antes do commit. Regras que o desenho segue: um rótulo em maiúsculas na página
  inteira (o do topo), tema claro, nada de logotipo de loja, botão principal sempre "Entrar no grupo". A linha
  "Preço conferido na loja / Só link oficial / Grátis, sem cadastro" saiu do topo (`DESTAQUES_TOPO` não existe mais):
  o "grátis, sem cadastro" foi para a frase de abertura, colado no botão. O texto do bloco de busca da home passou a
  dizer o que a busca entrega (lista da Shopee; as outras três lojas abrem na loja). Conferido em 360, 390, 768, 1024
  e 1280: console sem erro, nenhum pedido para fora do site, sem rolagem lateral.
  Título do topo: "As melhores ofertas, conferidas antes de chegar em você" (o Wellington pediu a troca de "Oferta
  boa" ao ver a prévia). A mesma frase vale para `SITE.frase`, usada na imagem de compartilhamento e no `/links`.
  O título cai em 3 linhas em qualquer tela (a primeira é "As melhores ofertas," inteira): no celular a letra é
  `clamp(1.6rem, 8vw, 2.3rem)`, medida para essa linha caber de 320 px para cima. Mudou o texto, medir de novo.
- 23/12/2026: mais vendidos do Mercado Livre na busca (`/buscar`), no ar no mesmo dia, com o ok do Wellington depois de
  ver a prévia do branch `busca/ml-mais-vendidos`. O bloco fica entre os botões das lojas e a lista da Shopee
  (`src/components/MaisVendidosML.tsx`; textos em `BUSCA.ml`, `src/data/busca.ts`) e vem de `GET /api/busca?q=&so=ml&c=`
  (`functions/api/busca.js`), que pergunta ao fluxo 12 do n8n. É a lista de mais vendidos do próprio Mercado Livre, com
  foto, nome e link de afiliado, sem preço, porque a API não libera. Regras do Mercado Livre que o bloco segue: separado das outras lojas, com o nome dele no título, e com a lista
  renovada a cada 1 hora, dita no texto (o limite dele é 6 horas). As fotos vêm direto de `http2.mlstatic.com`. Sem
  lista no Mercado Livre, o bloco não aparece (caso de "tênis masculino").
  Na mesma entrega: o título da página dizia que ela buscava em quatro lojas, o que não era verdade, e virou "Busque um
  produto e veja preços e mais vendidos"; a política de privacidade passou a citar a consulta ao Mercado Livre.
  Pulo da tela: quem buscava pela home via a apresentação encolher quando o React lia o `?q=` (0,33 no celular; o limite
  bom é 0,1). Um script curto, primeiro filho do topo, põe `data-compacta` antes do primeiro desenho, e o esqueleto do
  resultado já vem no HTML, escondido até lá; dali em diante quem cuida do atributo é o React. Ficou em 0,01. Mudou o
  topo ou a ordem dos blocos, medir de novo com o JavaScript atrasado.
  Falta conferir com gente de verdade: se a página do produto abre no celular (o Mercado Livre bloqueia o nosso servidor
  de teste) e se a comissão entra no painel de afiliado. Bateria: `testes/bateria/busca-ml.mjs`.
- 24/12/2026: o que a fábrica tinha de novo (versão d740cd5) e servia para este site, trazido com o ok do Wellington:
  - **`/llms.txt`** (`src/app/llms.txt/route.ts`): índice do site para assistentes de IA (ChatGPT, Claude, Gemini).
    Gerado no build a partir do sitemap e de `src/data/*`; URL do sitemap sem rótulo quebra o build. O link do grupo
    sai com origem própria (`assistente-ia`), então o resumo da noite mostra quanta gente chega por esse caminho.
  - **Dados estruturados** sempre por `jsonLd()` (`src/lib/json-ld.ts`, motor): `JSON.stringify` puro deixava passar um
    `</script>` vindo de título ou resposta.
  - **E-mail legível** (`src/components/Email.tsx`): o Cloudflare trocava o endereço do rodapé e da política de
    privacidade por um link quebrado (`/cdn-cgi/l/email-protection`) para quem lê sem JavaScript, inclusive o Google. O
    comentário `email_off` em volta do endereço desliga isso só ali, sem mexer na conta. Usar sempre o componente.
  - **Regras do blog**: resposta nunca começa com "Não." sozinho, faixa de 1.200 a 3.000 palavras com trava
    (`scripts/check-posts.mjs`, deste site), ano novo no título desde a segunda quinzena de dezembro e melhoria da semana
    começando pelo que o Google recusou (`DOCS/QUALIDADE.md` §2 e `DOCS/BLOG-AUTOMATICO.md` §4).
  Ficaram de fora por não servirem agora: publicação agendada de post (o blog já publica sozinho), GA4 e as versões da
  fábrica de `medicao.ts`, `Medicao.tsx`, `AvisoCookies.tsx`, `WhatsFlutuante.tsx`, `fontes-og.ts` e
  `check-links-internos.mjs`, que aqui têm mudança própria: **não rodar `atualizar-motor` sem conferir esses seis**.
- 24/12/2026: Black Friday e Cyber Monday viraram para 2027 (26/11 e 29/11/2027), no mesmo endereço de antes, com o
  balanço de 2026 (Procon-SP, Confi Neotrust, Senacon, InfoMoney, Adobe) no lugar da previsão. O texto é novo, então os
  dois posts guardam as duas datas: `revisadoEm` (leitura do Wellington, em outubro e novembro, da versão antiga) e
  `conferidoEm` (fontes, dezembro). Com as duas, o rodapé fala das duas e o `reviewedBy` sai do JSON-LD até ele ler de
  novo. O revisor independente pegou frase sobre a nossa operação que o código desmentia: **a rotina não lê preço da
  Magalu, e da Amazon e da Shopee só quando a página ou a API respondem**. Texto novo sobre "o que conferimos" diz isso.
- 24/12/2026: texto do blog no celular (`globals.css` e `blog/[slug]/page.tsx`), três defeitos achados ao medir todos
  os posts em 320, 360, 390 e 430 de largura:
  - o passo a passo aparecia sem o "1, 2, 3" em 26 posts (o Tailwind zera o marcador de toda lista);
  - as 29 tabelas de 3 colunas cortavam a última coluna de 108 a 125 px, e a tabela das páginas `/guias/` (código
    próprio, largura mínima de 640) escondia a coluna "O que fazemos". Com 2 ou 3 colunas, agora cabem inteiras a
    partir de 320. Com 4 ou mais, a tabela rola de lado e a borda direita esmaece, para o leitor saber que tem mais;
  - palavra comprida no título ("consumidor.gov.br") fazia a página inteira rolar de lado em 2 posts.
  Post novo com tabela ou título comprido: medir em 360 (`scrollWidth` menos `clientWidth`, na tabela e na página). O
  olho não pega: na foto o corte parece borda.
- 24/12/2026: os 3 posts de ponte de 13/11 (TV box e Anatel, garantia estendida, whey e Anvisa) saíram do `noindex`
  depois de revisão independente, com correções grandes no passo a passo das consultas (registro em
  `DOCS/REVISAO-BLOG.md`, fim do Lote 4). Entraram com `conferidoEm`, no sitemap e no `/llms.txt`. Junto nasceu a tabela
  "Fatos com data marcada" em `DOCS/BLOG-AUTOMATICO.md` §4: o que muda em data certa e em qual post corrigir.
- 24/12/2026: a frase "com o preço conferido na loja" deixou de incluir a Magalu na home, no `/entrar` e na description
  (decisão do Wellington: a rotina não lê o preço dela). Texto novo que junte as quatro lojas com "preço conferido" segue
  a mesma forma: as três com o preço conferido, "e também da Magalu". No mesmo dia, o quadro "Antes de postar,
  conferimos" da home e a tabela do guia `como-saber-se-a-promocao-e-verdadeira` passaram a dizer de quais lojas é o
  preço conferido.
- 24/12/2026: aviso automático ao Bing de página nova, alterada ou retirada (fluxo 13 do n8n, `lib/aviso-bing.mjs`).
  Publicou, não há nada a fazer. Texto corrigido só é avisado se a `dataRevisao` do post mudar. O arquivo
  `public/temdescontos-itgljttnfjenlfpcgzhi.txt` prova ao Bing que o site é nosso: não apagar.
- 24/12/2026: o post `hd-externo-ou-cartao-de-expansao-xbox-series`, escrito pela rotina sem produto, ganhou 3 cards de
  HD externo da Seagate com link de afiliado (campo `produtos`) e a frase do Series X corrigida (existe a versão de 2 TB).
  A rotina agendada não alcança o fluxo 95 do n8n, então post com card é sempre feito na conversa. Coluna que repete o
  mesmo valor em todas as linhas sai da tabela e vira frase: com 3 colunas ela cabe inteira a partir de 320.
  O revisor pegou o que nenhuma trava pegava: a 6ª pergunta no FAQ e o 5º tópico no resumo (agora `check-posts` barra em
  post novo) e a conta de quantos jogos cabem no HD de 2 TB, feita com o número da caixa (`DOCS/BLOG.md` §6, item 2).
- 26/12/2026: marca do toque nos botões "Entrar no grupo". O relatório do grupo contava como gente quem só abria os
  links do site por programa (23/12: 10 cliques, nenhum de pessoa, conferidos com os acessos do Cloudflare). Agora:
  - todo link de botão sai com `&toque=0` (`linkWhats`, em `src/data/site.ts`): "sou de um botão do site e ainda não
    fui tocado";
  - um script pequeno, antes de tudo no `<body>` (`src/lib/toque.mjs`, montado no layout por
    `components/ToqueNoGrupo.tsx`), troca o 0 por um número sorteado na hora do toque ou do clique de verdade
    (`isTrusted`; vale também o clique que um leitor de tela ou comando de voz dispara logo depois de um gesto
    da pessoa). O encurtador e o relatório do dia só contam esse (regra no `CLAUDE.md` da raiz).
  Sem cookie, sem nada guardado no aparelho, nada de quem clicou. **Botão novo não precisa de nada** (um ouvinte só, no
  documento), mas tem que ser um `<a>` com `linkWhats(...)`: navegação por código (`window.open`) sairia sem a marca e
  não contaria. Link do grupo para ser lido fora de um botão (hoje só o `/llms.txt`) usa `linkDoGrupo(...)`, sem o
  `toque`. `scripts/check-toque.mjs` (deste site, no fim do `npm run build`) trava página com link do grupo sem o
  script e link sem o `toque=0`. Conferido em navegador de verdade, celular e computador, em 13 tipos de página: toque,
  Enter, clique do meio, botão direito, página sem o React e a página `/entrar` (mesma aba, com o id da conversão
  junto). Limites: quem está com JavaScript desligado entra no grupo mas não entra na conta; se o site ganhar
  Content-Security-Policy, liberar o script lá. A política de privacidade não mudou de texto (segue valendo: contamos
  o clique e a página, nada de quem clicou); só o comentário do topo do arquivo cita a marca.
- 26 a 28/12/2026: conferências com o Wellington, sem mudança no site.
  - A marca do toque funciona em celular de verdade: o toque do Wellington num "Entrar no grupo" chegou marcado (27/12).
  - Os links dos mais vendidos do Mercado Livre na busca abrem no celular do Wellington (26/12). Vão direto para a loja,
    com a mesma etiqueta das ofertas do grupo: no painel de afiliado os cliques da busca vêm somados aos do grupo.
  - Os 3 posts liberados em 24/12 (TV box, garantia estendida, whey) tiveram o "pode postar" do Wellington em 26/12,
    sem confirmação de leitura: seguem só com `conferidoEm`. `revisadoEm` fica para quando a leitura for confirmada.
  - O Wellington pediu no Google a indexação de 5 páginas em 26/12 (TV box, garantia estendida, whey, liquidação de
    janeiro e Cyber Monday). Black Friday e `/buscar` já estavam no Google. Nada no site segura as cinco: estão no
    mapa, abertas ao Google e cada uma recebe link de 5 a 7 páginas.
  - Em 28/12 a regra do relatório do grupo ganhou o "colado em rajada" (no `CLAUDE.md` da raiz): o link do `/llms.txt`,
    aberto por programa junto dos botões do site, tinha contado como clique de gente em 27/12.
- 31/12/2026: efeito de passar o mouse só onde existe mouse (só `src/app/globals.css`). No celular o navegador
  "prende" o `:hover` depois do toque: o botão principal ficava mais claro e 1 px acima, a foto do card da home ficava
  ampliada e o sublinhado do link do texto ficava forte até a pessoa tocar em outro lugar. As 4 regras soltas entraram
  em `@media (hover: hover) and (pointer: fine)`; as utilitárias `hover:` do Tailwind 4 já nascem dentro de
  `(hover: hover)`. Quem aperta, com dedo ou mouse, recebe o retorno no `:active`: no botão o fundo escurece por baixo
  do texto e a sombra encolhe; no card da home, o card esmaece. O botão apertado não muda de tamanho nem de lugar, de
  propósito: toque na beirada não pode cair fora do "Entrar no grupo". Vale para todo `botao-marca`, o da `/entrar`
  incluído (lá só o estado do botão mudou; texto, layout e caminho da conversão iguais).
  - Medido antes e depois em 8 páginas: regras soltas de 4 para 0; no celular emulado com o ponteiro em cima, nada
    muda; no computador, o efeito do mouse igual ao de antes; parado, as telas idênticas ponto a ponto em 390 e 1280.
  - Limite: o apertado pelo toque não aparece em emulação (pelo mouse, sim). Falta conferir em aparelho de verdade.
    Em iPhone o `:active` depende de a página escutar o toque; aqui o React escuta no documento depois de carregar.

## Caminho de volta para a fábrica (obrigatório ao fechar qualquer trabalho)

Antes de fechar uma entrega, responder: **"isso serve para outros sites?"**

| O que mudou | Para onde vai |
|---|---|
| Código de motor | PRIMEIRO na fábrica (`inicial/`), depois desce pelo `atualizar-motor`. |
| Lição de processo, SEO, design ou conversão | PR na fábrica: `metodo/METODO.md`, com data e número medido. |
| Regra de um segmento | PR na fábrica: `metodo/SEGMENTOS.md` (afiliado: linha no PR 19 de lá). |
| Hospedagem, domínio, DNS, Cloudflare | PR na fábrica: `metodo/HOSPEDAGEM.md`. |
| Texto, foto, cor, página ou dado só deste site | Fica aqui. |

Já subiu: PR 19 da fábrica (24/12/2026, o Wellington mescla lá), com as lições de 23 e 24/12, as correções de lista,
tabela e título no celular e a linha "afiliado" em SEGMENTOS. Falta subir, como opção: as duas alterações de motor acima
e a lição da marca do toque (26/12), que serve para qualquer site que conte clique de botão num servidor: link no HTML
é aberto por programa, e só o toque de verdade deve contar. Vale junto a de 28/12: link publicado para ser lido fora
de botão (o do `/llms.txt`) não tem marca, e o que chega colado numa rajada de aberturas sem toque é do mesmo programa.
E a de 31/12, de design: regra de `:hover` escrita à mão vai dentro de `@media (hover: hover) and (pointer: fine)`, com o
retorno do aperto no `:active` e sem mexer no tamanho do botão principal.

## Regras de trabalho
- Sem "robô" no site: fala da conferência, não da automação (decisão de 18/10/2026; trava
  `scripts/check-robo.mjs`; motivo em `DOCS/QUALIDADE.md` §1).
- Sem travessão (traço longo) em copy nem em código.
- Não inventar dado. Se não está em `src/data/` nem no BRIEFING, é PENDENTE.
- Preço de produto da Amazon nunca no site (BRIEFING §4).
- No Google desde 19/10/2026. Post sem `revisadoEm` (leitura do Wellington) e sem `conferidoEm` (revisor independente
  aprovou) fica com `noindex` e fora do sitemap: não deixar assim, o build avisa (`check-posts`). Página de oferta
  encerrada e /links seguem fora.
- `npm run build` tem que passar antes de subir (travas, type-check e pós-export).
- Conferir no simulador do Cloudflare: `npx wrangler pages dev out --port 8788`. Foto em 1280 e
  390, console sem erro.

## Hospedagem (Cloudflare Pages, ainda não criado)

Página com dado vivo (21/12/2026): `/cupons/mercado-livre` sai estática do Next, e a função do Cloudflare Pages em
`functions/cupons/mercado-livre.js` põe dentro dela a lista do dia (lida no encurtador, `GET /api/cupons`). Sem
resposta do encurtador em 2,5 s, a página sai como foi gerada. As classes Tailwind dos cartões estão nessa função
(o Tailwind 4 lê a pasta sozinho).

Busca (23/12/2026): `/api/busca` é função do Pages (`functions/api/busca.js`). Precisa do segredo `BUSCA_CHAVE`
(Configurações, Variáveis e segredos, em prévia e em produção; o fluxo 11 do n8n guarda só o sha256 dele). Sem o
segredo, a página mostra o aviso de que a Shopee não respondeu. `BUSCA_URL` (opcional) troca o endereço do fluxo. A
função guarda a resposta de cada termo no cache do Cloudflare (30 min; 5 min quando só uma das duas listas veio; 8 s
quando a Shopee não respondeu). Mesmo termo ao mesmo tempo: o primeiro pedido busca e os outros esperam a resposta
dele (até 17 s). `?q=...&so=lojas` devolve na hora só os botões das lojas, sem a Shopee.

Freio da busca, contado em chamadas à Shopee (cada busca nova reserva 16, o máximo que o fluxo gasta, e devolve o
que sobrou): no site todo, 96 por minuto, 800 por hora e 8000 por dia; por visitante, 48 por minuto e 160 por hora;
e no máximo 6 buscas novas ao mesmo tempo em cada cópia da função. Passou disso, a resposta sai sem a Shopee e com
os botões das lojas (`motivo: limite`). Onde a conta fica:
- **Site todo:** no banco D1 ligado ao projeto com o nome `BUSCA_DB` (conta exata; tabela em
  `infra/cloudflare/busca/esquema.sql`, na raiz do repo). Sem o banco, fica no cache de cada data center, e aí é
  aproximada: pedidos simultâneos podem passar juntos. O banco se chama `busca-temdescontos` (criado em 23/12/2026
  com o ok do Wellington) e está ligado à prévia e à produção. Para refazer: criar o banco D1, rodar o
  `esquema.sql` nele e ligar ao projeto em Configurações, Vinculações, com o nome `BUSCA_DB`; a ligação só vale
  a partir da publicação seguinte.
- **Visitante:** na memória de cada cópia da função e, o da hora, também no cache, por 2 h. Nunca no banco. O
  visitante é um código de 16 letras tirado do IP com a `BUSCA_CHAVE` (IPv6 conta pelo /64); o IP não é guardado, e
  nem ele nem o código saem em resposta ou log.
- Limites conhecidos: na virada do minuto podem sair até 12 buscas juntas; cinco conexões diferentes esgotam a hora
  (5 x 160 = 800); quem divide o mesmo IPv4 com muita gente (operadora com CGNAT) divide também os 160 por hora.
  Uma regra de limite de requisições no domínio (Cloudflare, Segurança) fecharia o resto; não foi criada.

Cabeçalhos da resposta, para conferir de fora: `x-origem` diz de onde ela saiu (`guardado`, `n8n`, `freio`, `espera`
ou `termo`) e `x-freio`, nas buscas novas, quem contou o site (`banco`, `cache` ou `nada`) ou quem segurou o pedido
antes disso (`copia`: 6 ao mesmo tempo ou teto do visitante; `fluxo`: o fluxo avisou limite ou lista desligada, e
por 1 ou 5 min nenhuma busca nova vai ao n8n). Para desligar a lista da Shopee sem mexer no site:
`BUSCA_SITE_LIGADO=nao` no Railway (a busca volta em até 10 min depois de religar).

Domínio sem www = encurtador (Railway, já no ar). `www` = este site (Pages). Passo a passo:
1. Cloudflare → Workers e Pages → Criar aplicativo → link "Continuar para o Pages" → Importar
   repositório Git → `KaosTon/LINKSDEAFILIADOS`.
2. Build: predefinição Nenhum; comando `npm run build`; saída `out`; **diretório raiz `site`**;
   variável `NODE_VERSION` = `22`. Em Configurações → Build → caminhos observados, incluir só `site/*`
   (assim commit do robô não refaz o site).
3. Domínios personalizados → `www.temdescontos.com.br` (o Cloudflare cria o CNAME sozinho).
   NÃO adicionar o domínio sem www no Pages: ele é do encurtador.
4. Railway → ENCURTADOR → Variables → `SITE_URL` = `https://www.temdescontos.com.br`.
5. Web Analytics: token em `NEXT_PUBLIC_CF_BEACON` (Produção) e refazer o deploy.
6. Conferir: `curl -sI https://temdescontos.com.br/?utm_source=t` dá 301 para o www com o `?utm`.

@AGENTS.md
