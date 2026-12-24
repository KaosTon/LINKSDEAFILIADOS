# Padrão de qualidade do site do Tem Descontos

Lido ANTES de qualquer página, post ou ajuste no site. Junta três fontes, nesta ordem de força:
1. **As regras do Tem Descontos** (§1): decisões do Wellington para este site.
2. **O padrão da Virtus** (§2): o site que mais converte e ranqueia do Wellington
   (`projeto-virtus-site`, `DOCS/PROTOCOLO_BLOG.md`). É a régua de "ficou bom".
3. **O método da Fábrica de Sites** (§3): `fabrica-sites/metodo/METODO.md`, com os números medidos.

Se uma regra daqui brigar com o método da fábrica, vale esta página e a briga vira PR na fábrica.
Criado em 18/10/2026, a pedido do Wellington: "para nunca esquecer da qualidade que deve seguir".

## 1. Regras do Tem Descontos (não mudam sem o Wellington)

- **Sem "robô" no site.** O texto fala da conferência ("conferimos o preço na loja", "nossas regras
  de conferência"), não da automação. Motivo: "robô" soa como disparo em massa e dá a concorrente
  o argumento para denunciar o número (a Z-API não é a API oficial do WhatsApp). Também nunca o
  contrário: não escrever que uma pessoa confere cada oferta à mão. Trava: `scripts/check-robo.mjs`.
- **Preço de produto da Amazon nunca no site** (política do Programa de Associados). Falar de como
  conferir, nunca "custa R$ X".
- **Nada de promessa:** sem "menor preço garantido", sem urgência que a loja não disse.
- **Link de afiliado às claras:** o aviso do rodapé fica; "#publi" só nas redes sociais.
- **Autor:** Wellington Santos, com os dados do site da Virtus (`src/data/site.ts`, `AUTOR`).
  Nada além disso sobre ele sem ele confirmar.
- **Divulgar sempre `temdescontos.com.br/grupo`**, nunca o convite direto do WhatsApp.
- **Sem travessão** (o traço longo) em nada (trava `check-copy`).

## 2. O padrão da Virtus (o que faz o post "ficar bom")

**Texto**
- Abre com um parágrafo de gancho na voz do Wellington e a **resposta em negrito** antes do
  primeiro `<h2>`. Ex. da Virtus: "A pergunta que mais chega aqui depois de uma batida não é
  qual seguradora é melhor, é quanto tempo vai demorar."
- Tom consultivo, do lado do cliente, sem jargão sem explicar. Escrito para quem compra, nunca
  para colegas.
- **Lei citada entre aspas, com o artigo**, e explicada logo depois ("Leia de novo a parte em
  destaque..."). Uma "observação honesta" quando a regra tem limite.
- Heading em pergunta e resposta objetiva no primeiro parágrafo da seção (answer-first: IA cita).
- **Quem escolhe o trecho mostrado na busca é o Google, não a descrição** (fábrica, METODO §2.7, medido na Virtus em
  23/12/2026: para "azos é confiável" ele mostrava "Não. O seguro...", que era a resposta de outra pergunta). Por isso:
  - resposta (de FAQ, de heading ou de tópico) nunca começa com "Não.", "Sim." ou "Depende." sozinho: a primeira frase
    já diz do que é o não ou o sim ("O Meli+ não dá frete grátis em tudo: ...");
  - a `metaDescription` responde a pergunta principal na primeira palavra ou no primeiro número, em vez de repeti-la;
  - nada de rótulo visível "Resposta direta:": responder direto, sem anunciar;
  - usar no título e no começo a mesma palavra que os primeiros da busca usam.
- **Dado próprio obrigatório** em todo post (o Google premia quem origina dado): aqui, as regras
  reais de conferência (nota 4,5 e 50 vendas na Shopee, preço conferido na loja, etc.).

**Fonte e vigência (os erros que a Virtus já pagou)**
- Nenhum número, prazo, lei ou estatística sem fonte e ano, **conferido na fonte original**.
- **Vigência de norma a cada citação:** lei no Planalto em "texto compilado"; resolução no
  cadastro do órgão. A Virtus citou por 8 meses um artigo revogado.
- **Nome, regra e preço de terceiro conferidos na página dele** antes de publicar. A Virtus já
  publicou tabela com produtos que não existiam.
- **Nota de reputação** (Reclame Aqui etc.) só com a data da apuração ao lado.
- O que não confirmar: "varia", ou fica de fora, e anota NÃO CONFIRMEI nas fontes do post.

**Estrutura**
- `metaTitle` até 60 caracteres, palavra-chave na esquerda, número quando der; `metaDescription`
  de 140 a 160 com o dado na frente; sem frase repetida entre páginas.
- Tabela com dado real (é o formato que mais ganha clique, medido na Virtus).
- FAQ de 3 a 5, resumo rápido de 2 a 4 tópicos, resposta na primeira frase (post novo: trava `check-posts`).
- **Tamanho: faixa fixa de 1.200 a 3.000 palavras no corpo do post** (24/12/2026; guia, 800 ou mais). O alvo é até
  2.500; acima disso, só post de lista com produtos. Trava `scripts/check-posts.mjs`, que barra post novo fora da faixa.
  De onde saiu: a fábrica trocou a regra antiga (mediana dos 3 melhores, piso 600) pela faixa fixa por site, medida na
  Virtus (93 posts: abaixo de 1.200 palavras, 11% a 19% passam de 10 cliques; de 1.600 a 3.000, 80% a 100%; acima disso
  não melhora), e aqui o Google leu e não indexou 4 dos 6 posts com menos de 1.200 palavras, contra 5 dos 22 maiores
  (inspeção do Search Console, 24/12/2026; amostra pequena, remedir em junho de 2027). Engordar só com substância. Post
  antigo não se mexe por causa de tamanho, e menos ainda o que já tem clique.
- **Ano no título (fábrica, METODO §2.7).** O ano novo começa a valer na segunda quinzena de dezembro: quem já tem o ano
  seguinte no título aparece na frente até na busca com o ano velho. Virar só o que é "ano atual" (calendário, "quando
  é", "melhores de"). Data de coleta, lei, norma, vigência e evento que já aconteceu ficam com o ano deles. O slug com
  ano **nunca** muda.
- Pelo menos 2 links de saída para os guias e **pelo menos 1 link de entrada** de página que já
  existe (o post mais caro da Virtus nasceu órfão).
- Página do autor (`/autor/wellington-santos`) com schema `Person`; selo "revisado por" só com a
  revisão real do Wellington (`revisadoEm`).

**Imagem**
- Imagem própria por post, 1200x675, WebP, nunca repetir fundo, casada com o tema.
- Padrão da Virtus desde 20/07/2026: o agente gera a capa por IA, converte para WebP e **mostra a
  imagem antes de publicar** (no máximo 2 rodadas de ajuste). Aqui, desde 17/12/2026, **sem Gemini**
  (decisão do Wellington): a capa é gerada na máquina de GPU dele, pedida ao porteiro com
  `python3 scripts/capas-fila.py slug` (a cena de cada slug fica em `CENAS`, em `scripts/capas-gemini.py`; como
  funciona: `infra/cloudflare/gpu-porteiro.md`). Enquanto a foto não sai, a capa tipográfica de
  `scripts/capas-blog.py` segura.
- Estilo (30/11/2026, pedido do Wellington: "imagens reais das coisas"): **foto realista** de revista, cena do dia
  a dia numa casa brasileira, luz natural; pode ter gente (rosto, sorriso, criança, pet) quando ajuda a cena. Sem
  texto e sem logo na imagem (o Google pede isso para mostrar a capa grande, e o título já aparece ao lado), sem
  marca de loja e sem cena exagerada. Substituiu o objeto 3D em fundo de cor (11/11) e a capa tipográfica.
- Post de lista com produtos reais (BLOG.md §6): a capa é montada com as fotos dos próprios produtos do post,
  `node scripts/capas-produtos.mjs slug` (produtos do post no dicionário do script).

## 3. Método da Fábrica de Sites (resumo; a íntegra está no `METODO.md`)

- Dado só em `src/data/`; nunca nome, loja ou link solto em componente.
- Uma URL por intenção de busca: antes de criar, `npm run check:indice -- --tema "..."`.
- Página nova recebe link de entrada; toda página tem 2 links de saída para os guias.
- Página de categoria do blog só a partir de 3 posts no tema.
- `noindex` até o lançamento (Search Console com acesso).
- `npm run build` passa todas as travas antes de subir; conferir em 390 e 1280 px, console limpo.
- Ao fechar uma entrega: "isso serve para outros sites?" Se sim, vai para a fábrica.

## 4. Checklist antes do PR

- [ ] `npm run build` passou (travas: modelo, tema, copy, robô, links, markdown, índice, posts, WhatsApp, páginas).
- [ ] Fonte de cada número aberta e conferida; vigência da lei conferida; NÃO CONFIRMEI anotado.
- [ ] Abertura com gancho e resposta em negrito; lei entre aspas; dado próprio no texto.
- [ ] Corpo entre 1.200 e 3.000 palavras (trava `check-posts`); nenhuma resposta começa com "Não." ou "Sim." sozinho.
- [ ] Página nova listada em `out/llms.txt` (sai sozinha do sitemap; URL sem rótulo quebra o build).
- [ ] Link de entrada e 2 de saída; índice anti-canibalização; mensagem de WhatsApp do post.
- [ ] Imagem própria mostrada no chat antes do commit.
- [ ] Visto no celular (390) e no computador (1280), sem rolagem lateral e sem erro no console.
- [ ] Nenhum "robô", nenhum preço da Amazon, nenhuma promessa.
