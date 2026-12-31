// Posts do blog. Regras em DOCS/BLOG.md (protocolo e indice anti-canibalizacao) e DOCS/METODO.md §3.
//
// - `conteudo` e HTML (vai pra tela com dangerouslySetInnerHTML): comeca em <h2>, nunca <h1>.
//   Markdown aparece cru na tela, e a trava scripts/check-markdown.mjs barra no build.
// - Todo post novo entra no indice do DOCS/BLOG.md (trava scripts/check-indice-blog.mjs).
// - Link interno no corpo e conferido pela trava de links (scripts/check-links-internos.mjs).
// - Nenhum numero sem fonte e ano. Regras do segmento (preco, antes e depois, promessa):
//   BRIEFING.md e metodo/SEGMENTOS.md no fabrica-sites.
// - Preco de produto da Amazon NAO vai em post (a politica do Programa de Associados so aceita
//   preco vindo da Amazon e atualizado); fale de como conferir, nunca "custa R$ X".

export type Fonte = { nome: string; url: string };

/** Temas do blog (como as categorias da Virtus): agrupam a lista do /blog e dao o rotulo do post.
 *  Pagina propria de categoria so a partir de 3 posts no tema (METODO §2.3). */
export const CATEGORIAS = {
  "ofertas-e-cupons": { nome: "Ofertas e cupons", desc: "Como aproveitar promoção, cupom e data de desconto sem cair em armadilha." },
  "garantias-das-lojas": { nome: "Garantias das lojas", desc: "O que Amazon, Mercado Livre e Shopee fazem quando a compra dá errado." },
  "seus-direitos": { nome: "Seus direitos", desc: "O que a lei garante em compra online: devolução, defeito e prazo." },
  "pagamento-e-impostos": { nome: "Pagamento e impostos", desc: "Pix, cartão e imposto de compra internacional, com a conta feita." },
} as const;

export type Categoria = keyof typeof CATEGORIAS;

/**
 * Produto real num post de lista (30/11/2026, DOCS/BLOG.md §6). Vem do fluxo 95 do n8n (ranking oficial de mais
 * vendidos do ML, ficha de catalogo e link curto com etiqueta); os numeros dos destaques sao conferidos na pagina do
 * fabricante. Sem preco: preco muda todo dia, o botao leva ao preco de hoje. Amazon nunca.
 */
export type ProdutoPost = {
  nome: string;
  loja: "Mercado Livre" | "Shopee" | "Magalu";
  /** foto 600x600 em public/blog/produtos/ */
  foto: string;
  /** link curto do encurtador (https://temdescontos.com.br/xxxxx), com etiqueta e utm_campaign do post */
  link: string;
  /** rotulo do card ("1º mais vendido"); sem isso, a ordem */
  posicao?: string;
  /** 2 a 4 pontos com dado da ficha do fabricante */
  destaques: string[];
  paraQuem: string;
  atencao?: string;
  /** grupo do card: entra no marcador <!--produtos:grupo--> (sem grupo, no <!--produtos-->) */
  grupo?: string;
};

export type Post = {
  slug: string;
  titulo: string;
  /** ate 60 caracteres */
  metaTitle: string;
  /** 140 a 160 caracteres */
  metaDescription: string;
  /** 1 a 2 frases pra lista do blog */
  resumo: string;
  /** resposta direta em topicos no topo do post (answer-first, lida por IA) */
  resumoRapido: string[];
  /** ISO AAAA-MM-DD */
  dataPublicacao: string;
  /** mes/ano da revisao tecnica do AUTOR (site.ts). Sem isso, a tela mostra revisao pendente. */
  revisadoEm?: string;
  /**
   * mes/ano da conferencia AUTOMATICA (30/11/2026, DOCS/BLOG-AUTOMATICO.md): um agente escreve, outro agente
   * separado abre cada fonte, confere cada numero e roda as travas. Libera o post para o Google, mas NAO diz
   * que o autor revisou (reviewedBy so sai com revisadoEm).
   * Os DOIS preenchidos = texto reescrito depois que o autor leu: a tela diz que as fontes foram conferidas e que a
   * versao ANTERIOR foi revisada por ele, e o reviewedBy sai do JSON-LD (24/12/2026).
   */
  conferidoEm?: string;
  /** ISO AAAA-MM-DD da ultima revisao do conteudo (vira dateModified). Sem isso, vale a publicacao. */
  dataRevisao?: string;
  /** buscas de que o post trata; tag com dono vira link (src/data/tag-destinos.ts) e keywords */
  tags: string[];
  /** URL do post no blog antigo, pra virar redirect 301 no lancamento */
  urlAntiga?: string;
  /** guia dono do assunto (slug de SERVICOS): link de saida garantido e bloco de CTA */
  servico: string;
  /** tema do post (CATEGORIAS) */
  categoria: Categoria;
  /** capa 1200x675 em public/blog/{slug}.webp (imagem propria, casada com o tema; trava check-paginas) */
  imagem: string;
  faq: { q: string; a: string }[];
  fontes: Fonte[];
  /** HTML; o marcador <!--produtos--> diz onde entram os cards de `produtos` */
  conteudo: string;
  /** post de lista com produtos reais (links de afiliado): mostra o aviso de transparencia no topo */
  produtos?: ProdutoPost[];
  /** frase do aviso de transparencia sobre a ordem dos cards; sem isso, a do ranking da loja */
  ordemProdutos?: string;
};

export const POSTS: Post[] = [
{
    slug: "black-friday-2026-quando-e",
    titulo: "Black Friday 2027: quando é e como se preparar",
    metaTitle: "Black Friday 2027: quando é e como se preparar",
    metaDescription: "A Black Friday 2027 cai na sexta, 26 de novembro. Veja o que mais deu problema em 2026, quanto o preço caiu em novembro e o que fazer desde setembro.",
    resumo: "A Black Friday 2027 cai na sexta-feira, 26 de novembro. Veja o que a edição de 2026 ensinou, com números do Procon-SP e da Neotrust, e o que fazer antes, no dia e depois.",
    resumoRapido: [
      "A Black Friday 2027 é na sexta-feira, 26 de novembro. A de 2026 foi em 27 de novembro.",
      "Os mesmos produtos, nas mesmas lojas, ficaram 3,5% mais baratos em novembro de 2026 do que em outubro (Neotrust). Essa conta é do mês inteiro, sem separar a sexta.",
      "Entrega é o que mais dá problema: 675 das 2.337 reclamações de Black Friday no Procon-SP, até 30/11/2026, foram de atraso ou falta de entrega.",
      "Comece a anotar os preços em setembro e compare no dia: é o histórico que mostra se o desconto é real."
    ],
    dataPublicacao: "2026-10-18",
    revisadoEm: "outubro de 2026",
    conferidoEm: "dezembro de 2026",
    dataRevisao: "2026-12-24",
    tags: ["black friday 2027", "quando é a black friday", "como se preparar para a black friday", "black friday golpe site falso"],
    servico: "como-saber-se-a-promocao-e-verdadeira",
    categoria: "ofertas-e-cupons",
    imagem: "/blog/black-friday-2026-quando-e.webp",
    faq: [
      { q: "Quando é a Black Friday 2027?", a: "A Black Friday 2027 é na sexta-feira, 26 de novembro de 2027, a última sexta do mês. Muitas lojas começam ofertas antes e esticam até o fim de semana, mas isso varia de loja para loja." },
      { q: "Quando foi a Black Friday 2026?", a: "Em 27 de novembro de 2026, também uma sexta-feira. Segundo a Confi Neotrust, o e-commerce brasileiro vendeu R$ 5,46 bilhões naquele dia, 3% a mais que na Black Friday de 2025." },
      { q: "Como saber se o desconto da Black Friday é real?", a: "Compare o preço do dia com o histórico do mesmo produto nas semanas anteriores. A Senacon orienta pesquisar o histórico porque há lojas que sobem o preço dias antes para o desconto parecer maior." },
      { q: "Como saber se um site de Black Friday é falso?", a: "Confira se o endereço é exatamente o da loja oficial e consulte a lista \"Evite esses Sites e Perfis Digitais\" do Procon-SP. A Senacon também recomenda procurar CNPJ, endereço e canais de atendimento, e avisa que CNPJ ativo, sozinho, não garante a compra." },
      { q: "Qual é a reclamação mais comum na Black Friday?", a: "Atraso ou falta de entrega. Em novembro de 2026, foram 675 das 2.337 reclamações de Black Friday registradas no Procon-SP, 28,88% do total. Em seguida vieram produto diferente ou danificado e pedido cancelado depois da compra." },
    ],
    fontes: [
      { nome: "Procon-SP: Black Friday 2026, monitoramento de preços e balanço de reclamações até 30/11 (2026)", url: "https://www.procon.sp.gov.br/black-friday-procon-sp-monitora-precos-e-orienta-consumidores-nesta-semana/" },
      { nome: "Procon-SP: consulta sobre o consumidor na Black Friday, 585 respostas (2026)", url: "https://www.procon.sp.gov.br/black-friday-consumidor-esta-mais-atento-e-desconfiado-das-ofertas-avalia-procon-sp/" },
      { nome: "Procon-SP: pós-Black Friday, direito de arrependimento e troca (2026)", url: "https://www.procon.sp.gov.br/pos-black-friday-procon-sp-orienta-consumidores-em-relacao-ao-direito-de-arrependimento-e-troca-de-presentes/" },
      { nome: "E-Commerce Brasil: resultado da Black Friday 2026, dados da Confi Neotrust (2026)", url: "https://www.ecommercebrasil.com.br/noticias/black-friday-movimenta-r-1166-bilhoes-no-e-commerce-alta-de-44-segundo-confi" },
      { nome: "E-Commerce Brasil: preços e vendas de novembro de 2026, dados da Confi Neotrust (2026)", url: "https://www.ecommercebrasil.com.br/noticias/cyber-monday-cresce-232-e-avanca-mais-que-a-black-friday-aponta-neotrust" },
      { nome: "Confi Neotrust: horário de pico da Black Friday 2026 (2026)", url: "https://www.confi.com.vc/blog/black-friday-2026-neotrust-registra-r-5-45-bi-e-ticket-5-5-menor" },
      { nome: "Lei 4.749/1965, prazo do 13º salário (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l4749.htm" },
      { nome: "Senacon, Ministério da Justiça: lançamento da cartilha Black Friday nas compras on-line (2026)", url: "https://www.gov.br/mj/pt-br/assuntos/noticias/senacon-lanca-cartilha-com-orientacoes-para-compras-seguras-na-black-friday" },
      { nome: "Senacon: cartilha Black Friday nas compras on-line, em PDF (2026)", url: "https://www.gov.br/mj/pt-br/assuntos/seus-direitos/consumidor/cartilha-black-friday-nas-compras-on-line.pdf" },
      { nome: "Procon-SP: folheto Black Friday, com os sinais de golpe, em PDF (2025)", url: "https://www.procon.sp.gov.br/wp-content/uploads/2025/11/Folder-Black-Friday-2025-1.pdf" },
      { nome: "Procon-SP: Portaria Normativa 01/2026, regras da lista Evite esses Sites e Perfis Digitais, em PDF (2026)", url: "https://www.procon.sp.gov.br/wp-content/uploads/2026/10/Portaria_Normativa_n__01_2026.pdf" },
      { nome: "Procon-SP: lista Evite esses Sites e Perfis Digitais", url: "https://sistemas.procon.sp.gov.br/evitesite/list/evitesites.php" },
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
      { nome: "Decreto 7.962/2013, comércio eletrônico (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm" },
    ],
    conteudo: `<p>Na Black Friday o número de ofertas sobe, e com ele o de ofertas ruins: preço que sobe dias antes para o desconto parecer maior, site copiado de loja famosa, cupom que não funciona na hora de pagar. <strong>Em 2027 a data é sexta-feira, 26 de novembro, e quem compra bem é quem anotou o preço semanas antes.</strong> Este guia mostra o que a edição de 2026 ensinou, o que fazer mês a mês até lá, como reconhecer o site falso e o que a lei garante se a compra der errado.</p>

<h2>Quando é a Black Friday 2027?</h2>
<p>A Black Friday 2027 é na <strong>sexta-feira, 26 de novembro de 2027</strong>. A data segue a tradição americana: é a sexta depois do Dia de Ação de Graças, que cai sempre na quarta quinta-feira de novembro (dia 25 em 2027).</p>
<table>
<thead><tr><th>Ano</th><th>Black Friday</th><th>Cyber Monday</th></tr></thead>
<tbody>
<tr><td>2026</td><td>Sexta, 27 de novembro</td><td>Segunda, 30 de novembro</td></tr>
<tr><td>2027</td><td>Sexta, 26 de novembro</td><td>Segunda, 29 de novembro</td></tr>
<tr><td>2028</td><td>Sexta, 24 de novembro</td><td>Segunda, 27 de novembro</td></tr>
</tbody>
</table>
<p>Muita gente guarda a data como "a última sexta de novembro". Costuma dar certo, mas nem sempre: em 2029 a Black Friday cai no dia 23, e a última sexta do mês é o dia 30.</p>
<p>Não existe lei que fixe a data, é uma convenção do comércio. Por isso cada loja decide quando começa e quando termina. Algumas fazem "esquenta" dias antes, outras esticam até o domingo ou a segunda seguinte. Não conte com isso como regra: o que vale é o que a loja anuncia para aquele produto.</p>
<p>Com a hora é igual: não existe horário oficial de início. O pico de vendas da sexta foi das 19h às 19h59 em 2026 e das 11h às 11h59 em 2025, segundo a Neotrust.</p>

<h2>O que a Black Friday de 2026 ensinou?</h2>
<p>Três coisas que mudam o jeito de se preparar: na média do mês o preço caiu pouco, o problema mais comum foi a entrega e a promoção se espalhou por novembro.</p>
<p><strong>Na média do mês, o preço caiu pouco.</strong> A Neotrust, que mede o e-commerce brasileiro, comparou os mesmos produtos nas mesmas lojas: em novembro de 2026 eles ficaram 3,5% mais baratos do que em outubro. A queda foi de 11,8% em esporte e lazer, 9,9% em moda e 3,4% em eletrônicos. É a conta do mês inteiro, sem separar a sexta-feira: naquele dia, um produto pode ter caído bem mais, ou nada. Por isso a comparação que vale é a do seu produto, com o preço que você anotou.</p>
<p><strong>O problema mais comum foi a entrega.</strong> O Procon-SP registrou 2.337 reclamações de Black Friday entre 1º e 30 de novembro de 2026. Estas foram as cinco mais frequentes:</p>
<table>
<thead><tr><th>Problema relatado</th><th>Reclamações</th><th>Parte do total</th></tr></thead>
<tbody>
<tr><td>Não entrega ou demora na entrega</td><td>675</td><td>28,88%</td></tr>
<tr><td>Produto diferente do pedido, incompleto ou danificado</td><td>402</td><td>17,20%</td></tr>
<tr><td>Pedido cancelado depois da compra</td><td>338</td><td>14,46%</td></tr>
<tr><td>Maquiagem de desconto</td><td>186</td><td>7,96%</td></tr>
<tr><td>Mudança de preço ao finalizar a compra</td><td>186</td><td>7,96%</td></tr>
</tbody>
</table>
<p>São queixas de consumidores do estado de São Paulo, classificadas por eles mesmos. Some as três primeiras linhas: seis em cada dez reclamações são de coisa que acontece depois de pagar. Por isso, nos passos abaixo, a escolha da loja e o prazo de entrega pesam tanto quanto o preço.</p>
<p><strong>A promoção se espalhou pelo mês.</strong> Segundo a Neotrust, os quatro dias da Black Friday ficaram com 21,5% das vendas online de novembro de 2026, fatia menor que a do ano anterior. A sexta-feira vendeu R$ 5,46 bilhões, 3% a mais que no ano anterior. O 11.11 vendeu R$ 3,79 bilhões em um dia só, alta de 44,6%: essa e as outras datas estão no <a href="/blog/calendario-de-promocoes-datas-de-desconto">calendário de promoções</a>. Se vale comprar antes da sexta, explicamos em <a href="/blog/esquenta-black-friday-comprar-antes-ou-esperar">esquenta Black Friday: comprar antes ou esperar</a>.</p>

<h2>O que fazer antes da Black Friday de 2027?</h2>
<p>Comece em setembro: faça a lista, anote o preço de cada item uma vez por semana e compare com o do dia 26. O Procon-SP faz parecido: acompanha os preços desde setembro, dois meses antes da data, para achar oferta enganosa. Mês a mês, fica assim:</p>
<table>
<thead><tr><th>Quando</th><th>O que fazer</th></tr></thead>
<tbody>
<tr><td>Setembro</td><td>Lista com o modelo exato e o primeiro preço anotado, com data</td></tr>
<tr><td>Outubro</td><td>Um preço por semana de cada item e a checagem das lojas que você não conhece</td></tr>
<tr><td>11 de novembro (11.11)</td><td>Primeiro teste: preço igual ou menor que o menor anotado já pode ser a compra</td></tr>
<tr><td>Semana da Black Friday</td><td>Login, endereço, limite do cartão e regras dos cupons conferidos</td></tr>
<tr><td>Sexta, 26 de novembro</td><td>Comparar com o histórico, ver prazo e frete, guardar prints</td></tr>
<tr><td>Depois</td><td>Acompanhar a entrega e contar os 7 dias do arrependimento</td></tr>
</tbody>
</table>
<h3>1. Faça a lista do que você realmente precisa</h3>
<p>Escreva o produto, o modelo exato e a quantidade. "Fone bluetooth" é vago demais; "modelo X, cor preta, 1 unidade" é comparável. Isso segura a compra por impulso e ajuda a perceber o anúncio que troca o modelo ou a quantidade.</p>
<h3>2. Anote o preço, com data</h3>
<p>Pegue cada item da lista e anote o preço em cada loja onde ele aparece, com a data. Repita uma vez por semana até a Black Friday. Isso é o seu histórico de preço. A Senacon, órgão do Ministério da Justiça, recomenda, na cartilha de Black Friday de 2026, consultar o histórico e ver quanto o produto custava nos dias anteriores, porque há lojas que aumentam o preço antes para o desconto parecer maior. O Procon-SP vai na mesma linha: guardar prints e usar comparador nas semanas anteriores.</p>
<p>Como engenheiro, eu desconfio de número sem conta. Um "50% OFF" só significa alguma coisa quando você sabe de qual preço partiu. O seu caderninho (ou planilha, ou print com data) é essa conta. Se preferir um gráfico pronto, veja <a href="/blog/historico-de-preco-como-consultar">histórico de preço: como consultar e ler</a>.</p>
<h3>3. Cuidado com o "De" inflado</h3>
<p>O preço riscado nem sempre é o preço que o produto tinha de verdade. Explicamos como checar isso passo a passo no guia <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a>.</p>
<h3>4. Escolha a loja pelo prazo, não só pelo preço</h3>
<p>Com a entrega na frente das reclamações, confira antes de pagar: o prazo para o seu CEP, o valor do frete e quem é o vendedor. No marketplace, o site e o vendedor podem ser empresas diferentes. O Procon-SP recomenda exigir clareza no frete e no prazo antes do pagamento. Se der errado mesmo assim, veja o que fazer quando <a href="/blog/compra-online-nao-chegou-o-que-fazer">a compra online não chegou</a> e quando <a href="/blog/loja-cancelou-compra-preco-errado">a loja cancelou a compra</a>.</p>
<h3>5. Deixe a conta e o pagamento prontos</h3>
<p>Faça login nas lojas onde pretende comprar, confira o endereço de entrega e veja se o cartão está com limite. Se você conta com o 13º, planeje antes: a primeira parcela pode sair até 30 de novembro, que em 2027 é uma terça, depois da Black Friday e da Cyber Monday. Na hora da oferta, quanto menos campos você precisar preencher, menor a chance de clicar em algo errado com pressa. Se for parcelar, confira o total: em uma consulta do Procon-SP respondida por 585 pessoas em 2026, 44,44% contaram que já parcelaram achando que era sem juros e só depois viram que o valor final era maior. Entre Pix e cartão, veja o que muda em <a href="/blog/pix-ou-cartao-compra-online">Pix ou cartão na compra online</a>.</p>
<h3>6. Saiba como funciona cada cupom</h3>
<p>Cupom tem regra: valor mínimo, categoria, limite por conta. Se a sua lista tem item da Amazon, leia antes o guia de <a href="/guias/cupom-da-amazon-como-usar">cupom da Amazon</a>. Para Shopee e Mercado Livre, temos o post <a href="/blog/cupom-shopee-e-mercado-livre-como-usar">cupom da Shopee e do Mercado Livre</a>.</p>

<h2>Como se proteger de site falso na Black Friday?</h2>
<p>Confira o endereço do site antes de pagar e desconfie de preço muito abaixo do que você anotou. O passo a passo completo está em <a href="/blog/como-saber-se-um-site-e-confiavel">como saber se um site é confiável</a>. O resumo para novembro:</p>
<ul>
<li><strong>Endereço exato.</strong> A Senacon alerta para anúncio que usa a marca de uma empresa conhecida, mas leva a outro endereço. Confira se o site é o oficial: uma letra trocada já é suficiente para ser outro.</li>
<li><strong>Lista do Procon-SP.</strong> A lista "Evite esses Sites e Perfis Digitais" reúne sites e perfis de rede social com reclamação que não respondem ao Procon-SP, não foram encontrados ou têm indício de fraude. Vale consultar antes de comprar em loja que você não conhece, mas estar fora da lista não é selo de aprovação.</li>
<li><strong>CNPJ e atendimento.</strong> A Senacon recomenda procurar loja que informe CNPJ, endereço e canais de atendimento e ler avaliações em mais de um lugar. Ela avisa que CNPJ ativo ou avaliação positiva, sozinhos, não garantem a compra.</li>
<li><strong>Forma de pagamento.</strong> O Procon-SP recomenda desconfiar de loja que só aceita Pix ou boleto. Antes de confirmar um dos dois, a Senacon orienta conferir o nome e o CPF ou CNPJ de quem vai receber: se for diferente do esperado, fale com a loja pelo canal oficial antes de pagar.</li>
<li><strong>Prints.</strong> Guarde print da oferta, da página do produto e do pagamento. Se der problema, é a sua prova.</li>
</ul>
<p>Golpe também chega por mensagem: link que não termina na loja, "cupom exclusivo" no privado, pedido de código. O Procon-SP pede cuidado com link de oferta recebido por e-mail, SMS e rede social, e recomenda consultar o site oficial da empresa. Resumimos o que é sinal de alerta em grupo de ofertas no guia <a href="/guias/grupo-de-ofertas-no-whatsapp-e-seguro">grupo de ofertas no WhatsApp é seguro?</a></p>

<h2>O que conferimos antes de postar uma oferta?</h2>
<p>Conferimos o preço, o produto, o tamanho do desconto, a nota na Shopee e o destino do link. Nem sempre dá para ler os dados do produto na loja: quando não dá, essa parte fica de fora, e o que vale é a página da loja, na hora da compra. As regras são as mesmas dos outros meses:</p>
<table>
<thead><tr><th>O que conferimos</th><th>O que acontece se falhar</th></tr></thead>
<tbody>
<tr><td>Preço na própria loja (página da Amazon, API oficial de afiliados da Shopee, dados do próprio Mercado Livre)</td><td>Se o preço anunciado está mais de 3% abaixo do preço da loja e nenhum cupom explica, a oferta é descartada</td></tr>
<tr><td>Se o link leva ao mesmo produto do texto (nome e quantidade, como kit com 3 contra 1 unidade)</td><td>Produto diferente do anunciado: descartada</td></tr>
<tr><td>Preço "De" com mais de 70% de desconto</td><td>Se a loja não confirma, o "De" sai do post</td></tr>
<tr><td>Shopee: nota e vendas do produto</td><td>Só posta com nota 4,5 ou mais e 50 vendas ou mais; de R$ 1.000 para cima, só de Loja Oficial ou loja indicada</td></tr>
<tr><td>Mercado Livre que não dá para conferir</td><td>Só sai se a oferta tem até 30 minutos</td></tr>
<tr><td>Destino do link</td><td>Sempre a página da loja. O do Mercado Livre passa antes pelo nosso link curto (temdescontos<wbr>.com.br/...), que só abre loja da nossa lista</td></tr>
</tbody>
</table>
<p>E uma regra que vale o ano todo: o grupo não pede dado pessoal, Pix ou código no privado. Se alguém fizer isso usando o nosso nome, não é a gente. As ofertas saem das 8h à meia-noite. Mais sobre quem somos em <a href="/sobre">sobre o Tem Descontos</a>.</p>

<h2>Quais são os seus direitos na compra da Black Friday?</h2>
<p>São os mesmos de qualquer dia do ano: Black Friday não suspende o Código de Defesa do Consumidor (Lei 8.078/1990).</p>
<h3>Arrependimento em 7 dias</h3>
<p>O art. 49 do CDC diz que "o consumidor pode desistir do contrato, no prazo de 7 dias a contar de sua assinatura ou do ato de recebimento do produto ou serviço, sempre que a contratação de fornecimento de produtos e serviços ocorrer fora do estabelecimento comercial, especialmente por telefone ou a domicílio". Compra pela internet entra aí, e a loja devolve o que você pagou, atualizado. O Decreto 7.962/2013, que trata do comércio eletrônico, obriga a loja a informar de forma clara como exercer esse direito e permite que você desista pela mesma ferramenta usada na compra. Explicamos prazo, frete e o caminho em cada loja em <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento na compra online</a>.</p>
<p>Dentro da loja física é diferente. O Procon-SP lembra que ali a lei não dá os 7 dias: se o produto não tem defeito, a troca por tamanho, cor ou gosto depende da política da loja. Pergunte antes e peça o prazo por escrito.</p>
<h3>Produto com defeito</h3>
<p>Para produto durável (eletrônico, eletrodoméstico), o art. 26 do CDC dá 90 dias, contados da entrega, para reclamar de defeito fácil de ver (a lei chama de vício aparente); para não durável, 30 dias. Se o defeito estava escondido, o prazo conta de quando ele aparece. O passo a passo está em <a href="/blog/produto-com-defeito-comprado-online">produto com defeito comprado online</a>.</p>
<h3>Onde reclamar</h3>
<p>Se a loja não resolver, a Senacon indica o consumidor.gov.br ou o Procon do seu estado. Ter os prints da oferta faz diferença nessa hora. O caminho completo está em <a href="/blog/como-reclamar-de-compra-online">como reclamar de compra online</a>.</p>

<h2>Checklist para o dia 26 de novembro</h2>
<ol>
<li>Lista pronta, com modelo e quantidade de cada item.</li>
<li>Histórico de preço anotado, com data, de pelo menos algumas semanas.</li>
<li>Login feito, endereço e cartão conferidos.</li>
<li>Regras dos cupons lidas antes, não na hora.</li>
<li>Endereço do site conferido letra por letra antes de pagar.</li>
<li>Prazo de entrega e frete conferidos para o seu CEP.</li>
<li>Print da oferta e do pagamento guardados.</li>
<li>Prazo de 7 dias anotado a partir do dia em que o pacote chegar.</li>
</ol>
<p>Se o preço do dia não for melhor do que o que você anotou, não é promoção para você, mesmo com etiqueta de Black Friday. Esperar também é uma opção: a segunda seguinte é a <a href="/blog/cyber-monday-2026-quando-e">Cyber Monday 2027</a>, em 29 de novembro.</p>`,
  },
  {
    slug: "direito-de-arrependimento-compra-online",
    titulo: "Direito de arrependimento: como devolver compra online em 7 dias",
    metaTitle: "Direito de arrependimento: 7 dias e frete de volta na compra",
    metaDescription: "Devolução de produto comprado pela internet: 7 dias corridos depois de receber, sem dar motivo e com o frete de volta (CDC, art. 49). Como pedir em cada loja.",
    resumo: "Comprou pela internet e se arrependeu? O art. 49 do CDC dá 7 dias a partir do recebimento para desistir. Veja quem paga o frete e como pedir na Amazon, Mercado Livre, Shopee e Magalu.",
    resumoRapido: [
      "Prazo: 7 dias a partir do recebimento do produto (art. 49 do CDC), sem precisar dar motivo.",
      "Você recebe de volta os valores pagos a qualquer título, atualizados, o que inclui o frete da compra.",
      "O Procon-SP orienta que a loja não pode cobrar frete de devolução no arrependimento.",
      "Peça pelo mesmo canal da compra (Decreto 7.962/2013) e guarde o protocolo."
    ],
    dataPublicacao: "2026-10-18",
    revisadoEm: "outubro de 2026",
    dataRevisao: "2026-12-14",
    tags: ["direito de arrependimento", "devolver compra online", "prazo de 7 dias para devolução", "frete de devolução quem paga", "art. 49 cdc", "direito de arrependimento loja física", "reembolso em vale-compra"],
    servico: "grupo-de-ofertas-no-whatsapp-e-seguro",
    categoria: "seus-direitos",
    imagem: "/blog/direito-de-arrependimento-compra-online.webp",
    faq: [
      { q: "Qual é o prazo para devolução de produto comprado pela internet?", a: "São 7 dias, contados do recebimento do produto, para desistir sem dar motivo. O art. 49 do CDC diz \"a contar de sua assinatura ou do ato de recebimento do produto ou serviço\", e o Procon-SP orienta que são dias corridos." },
      { q: "O direito de arrependimento inclui o valor do frete?", a: "Inclui. O art. 49 do CDC manda devolver os valores pagos \"a qualquer título\", o que abrange o frete que você pagou na compra. E o frete da devolução é por conta da loja: o Procon-SP orienta que o fornecedor não pode cobrar nada por ele." },
      { q: "O direito de arrependimento vale para compra em loja física?", a: "Não. O art. 49 do CDC vale para compra feita fora do estabelecimento comercial, como internet e telefone. Em loja física, a troca de produto sem defeito é cortesia da loja, e vale a política que ela anunciou." },
      { q: "A loja pode devolver o dinheiro em vale-compra?", a: "Não pode impor. A Senacon orienta que, no arrependimento, a loja não pode obrigar o consumidor a aceitar o reembolso em créditos ou vale-compra, nem recusar a devolução alegando que o produto não tem defeito." },
      { q: "Posso devolver se já abri a embalagem?", a: "Pode. O Procon-SP orienta que a loja não pode exigir embalagem não violada para aceitar o arrependimento; as lojas pedem o produto completo, com acessórios e manual." },
    ],
    fontes: [
      { nome: "Senacon: cartilha Black Friday, boas compras exigem atenção (edição 2025)", url: "https://www.gov.br/mj/pt-br/assuntos/arquivos-imprensa/senacon/cartilha-black-friday-senacon-2025" },
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, art. 49, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
      { nome: "Decreto 7.962/2013, comércio eletrônico, art. 5º (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm" },
      { nome: "Procon-SP: Guia de Comércio Eletrônico (2024)", url: "https://www.procon.sp.gov.br/wp-content/uploads/2024/08/Guia_de_Comercio_Eletronico.pdf" },
      { nome: "Procon-SP: Perguntas Frequentes, pergunta 27, prazo de arrependimento em dias corridos (consultada em 14/12/2026)", url: "https://www.procon.sp.gov.br/perguntas-frequentes/" },
      { nome: "Ministério da Justiça: consumidor tem direito ao arrependimento em compras on-line", url: "https://www.gov.br/mj/pt-br/assuntos/noticias/consumidor-tem-direito-ao-arrependimento-em-compras-on-line" },
      { nome: "Amazon.com.br: política de devolução (ajuda)", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=GKM69DUUYKQWKWX7" },
      { nome: "Amazon.com.br: frete de devolução (ajuda)", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=GFLBEJCLHMVFEPA8" },
      { nome: "Mercado Livre: Compra Garantida", url: "https://www.mercadolivre.com.br/compra-garantida" },
      { nome: "Mercado Livre: como funciona a devolução (ajuda)", url: "https://www.mercadolivre.com.br/ajuda/devolucoes-expressas_3448" },
      { nome: "Shopee: como solicitar devolução/reembolso (central de ajuda)", url: "https://help.shopee.com.br/portal/4/article/133441" },
      { nome: "Shopee: devolução via Correios ou Agência Shopee (central de ajuda)", url: "https://help.shopee.com.br/portal/4/article/156247" },
      { nome: "Magalu: Me arrependi da compra. E agora? (atendimento)", url: "https://atendimento.magazineluiza.com.br/hc/pt-br/articles/360045957712-Me-arrependi-da-compra-E-agora" },
      { nome: "Magalu: prazo para devolver o produto nos Correios (atendimento)", url: "https://atendimento.magazineluiza.com.br/hc/pt-br/articles/34393198524301-Qual-o-prazo-para-devolver-meu-produto-nos-correios" },
    ],
    conteudo: `<p>O pacote chegou, você abriu e não era bem aquilo: a cor é outra, o tamanho não serve ou você simplesmente se arrependeu da compra. <strong>O prazo para devolução de produto comprado pela internet é de 7 dias corridos depois de receber: nesse prazo você pode desistir, sem precisar dar motivo, e tem de volta tudo o que pagou, inclusive o valor do frete.</strong> Não é favor da loja, é lei. Este guia mostra de quando contam os 7 dias, quem paga a devolução e o caminho em cada loja, com o artigo da lei ao lado para você conferir.</p>

<h2>O que é o direito de arrependimento?</h2>
<p>É o direito de desistir de uma compra feita fora da loja física, sem dar motivo, em até 7 dias. Ele está no art. 49 do Código de Defesa do Consumidor (Lei 8.078/1990), que continua vigente no texto compilado do Planalto: "O consumidor pode desistir do contrato, no prazo de 7 dias a contar de sua assinatura ou do ato de recebimento do produto ou serviço, sempre que a contratação de fornecimento de produtos e serviços ocorrer fora do estabelecimento comercial, especialmente por telefone ou a domicílio."</p>
<p>A lei é de 1990, quando não existia loja online, mas compra pela internet é justamente o caso típico de compra "fora do estabelecimento". Você não pegou o produto na mão antes de pagar, e a lei dá esse período para ver de perto e decidir.</p>
<p>Repare que o arrependimento não depende de defeito. O produto pode estar perfeito: você só não quer mais. Se o problema é defeito, a regra é outra, com outros prazos, e explicamos em <a href="/blog/produto-com-defeito-comprado-online">produto com defeito comprado online</a>.</p>

<h2>Os 7 dias contam a partir de quando?</h2>
<p>Do dia em que você recebe o produto. O art. 49 fala em "assinatura ou ato de recebimento"; na compra online, o que vale para produto físico é a entrega. O Procon-SP orienta que são <strong>dias corridos</strong>, ou seja, sábado, domingo e feriado contam.</p>
<p>Dica prática: quando o pacote chegar, anote a data (ou tire foto da tela de rastreio com "entregue"). Se a entrega atrasar e o pacote chegar só no dia 10, o seu prazo começa no dia 10, não no dia em que você pagou.</p>

<h2>O que você recebe de volta?</h2>
<p>Tudo o que pagou, atualizado. O parágrafo único do art. 49 diz que os valores "eventualmente pagos, a qualquer título, durante o prazo de reflexão, serão devolvidos, de imediato, monetariamente atualizados". "A qualquer título" quer dizer que não é só o preço do produto: o frete que você pagou na compra também entra.</p>
<p>O Decreto 7.962/2013, que regulamenta o comércio eletrônico, completa a regra no art. 5º:</p>
<ul>
<li>A loja precisa informar, de forma clara e ostensiva, como você exerce o arrependimento.</li>
<li>Você pode desistir <strong>pela mesma ferramenta usada para comprar</strong> (o site ou o app), sem prejuízo de outros meios.</li>
<li>O arrependimento cancela também os contratos acessórios, sem custo para você.</li>
<li>A loja deve avisar imediatamente o banco ou a administradora do cartão para que a cobrança não seja lançada na fatura ou, se já foi, para que o valor seja estornado.</li>
</ul>

<h2>A loja pode devolver em vale-compra ou recusar porque não há defeito?</h2>
<p>Não. A cartilha de Black Friday da Senacon (edição 2025) orienta dois pontos sobre o arrependimento: a loja não pode recusar a devolução alegando que o produto não tem defeito, porque esse direito não depende de motivo, e não pode impor que o reembolso seja feito em créditos ou vale-compra.</p>
<p>Se a loja oferecer um vale e você preferir, tudo bem: a escolha é sua. O que ela não pode é transformar o vale na única saída. O dinheiro volta pela forma de pagamento usada, e o prazo para aparecer varia com o meio (o estorno no cartão depende da data da fatura); quanto demora em cada um está em <a href="/blog/estorno-de-compra-prazo-para-o-dinheiro-voltar">prazo do estorno</a>.</p>

<h2>O direito de arrependimento vale para compra em loja física?</h2>
<p>Não. O art. 49 fala em contratação "fora do estabelecimento comercial". Quem comprou dentro da loja viu o produto antes de pagar, e a lei não dá os 7 dias. A Senacon registra isso de forma direta na cartilha de 2025: o direito de arrependimento não vale para compras feitas em lojas físicas.</p>
<table>
<thead><tr><th>Onde você comprou</th><th>Tem os 7 dias do art. 49?</th></tr></thead>
<tbody>
<tr><td>Site ou aplicativo da loja</td><td>Sim</td></tr>
<tr><td>Marketplace (Amazon, Mercado Livre, Shopee, Magalu)</td><td>Sim</td></tr>
<tr><td>Telefone ou venda em domicílio</td><td>Sim</td></tr>
<tr><td>Dentro da loja física</td><td>Não. Troca de produto sem defeito é cortesia, e vale a política que a loja anunciou</td></tr>
</tbody>
</table>
<p>Em loja física, o que a lei garante é outra coisa: a solução para produto com defeito, que tem prazos próprios. Está em <a href="/blog/produto-com-defeito-comprado-online">produto com defeito comprado online</a>.</p>

<h2>Quem paga o frete de devolução?</h2>
<p>A loja. O arrependimento inclui o frete nas duas pontas: o da compra volta junto com o preço, como manda o art. 49, e o da devolução não pode ser cobrado de você. O Guia de Comércio Eletrônico do Procon-SP (2024) diz que, no arrependimento, o fornecedor não pode cobrar qualquer quantia a título de frete de devolução, nem exigir que a embalagem não tenha sido violada como condição para aceitar o pedido.</p>
<p>Isso não quer dizer que você pode devolver o produto de qualquer jeito. As lojas pedem o item completo, com acessórios e manual, e sem sinal de mau uso. Abrir a caixa para ver o produto é normal; usar até gastar é outra coisa.</p>

<h2>Como pedir a devolução em cada loja?</h2>
<p>Pelo app ou site da loja, na área do pedido. Abaixo, só o que a página oficial de ajuda de cada uma confirma. As regras mudam, então confira na tela do seu pedido antes de enviar o produto.</p>
<table>
<thead><tr><th>Loja</th><th>Prazo informado pela loja</th><th>Frete de devolução</th><th>Onde pedir</th></tr></thead>
<tbody>
<tr><td>Amazon</td><td>A maioria dos produtos físicos em até 30 dias após a entrega; vendedores parceiros devem aceitar devolução pedida em até 7 dias após a entrega (arrependimento)</td><td>Pedido enviado pela Amazon: envio pré-pago pelos Correios. Vendedor parceiro: paga o frete na devolução em até 7 dias após a entrega</td><td>Pela área de pedidos da conta, seguindo a página de política de devolução</td></tr>
<tr><td>Mercado Livre</td><td>Pela Compra Garantida, 30 dias corridos a partir da entrega para arrependimento ou produto diferente, incompleto ou com defeito; 7 dias para usado ou recondicionado</td><td>Gratuita no arrependimento, segundo a ajuda do Mercado Livre</td><td>Minhas compras, escolher a compra e "Devolver produto"</td></tr>
<tr><td>Shopee</td><td>7 dias corridos a partir do recebimento, com base no art. 49 do CDC</td><td>Gratuita na postagem pelos Correios ou em Agência Shopee</td><td>Pelo app da Shopee, no pedido; depois de gerar o código, você tem 7 dias para postar</td></tr>
<tr><td>Magalu</td><td>7 dias corridos após receber o produto, com base no art. 49 do CDC</td><td>A página de ajuda não detalha; pela orientação do Procon-SP, a loja não pode cobrar</td><td>Pedidos, depois "Trocar ou devolver produto"; o código de postagem vale 6 dias corridos</td></tr>
</tbody>
</table>
<p>Dois detalhes que pegam muita gente. Na Shopee, a central de ajuda diz que o pedido precisa ser feito pelo app, mesmo que você já tenha combinado algo com o vendedor no chat; e o produto precisa estar sem uso, na embalagem original e com todas as peças. No Magalu, o código de postagem vale 6 dias corridos e, segundo a ajuda, depois disso não dá para gerar outro: poste logo.</p>
<p>Prazo maior que 7 dias, como os 30 dias da Amazon e do Mercado Livre, é benefício da loja, não da lei. É bom, mas não conte com ele sem conferir: o mínimo garantido em lei para qualquer loja que vende online no Brasil é o de 7 dias. Para entender as proteções próprias de cada plataforma, veja <a href="/blog/compra-garantida-mercado-livre">Compra Garantida do Mercado Livre</a> e <a href="/blog/garantia-de-a-a-z-amazon">Garantia de A a Z da Amazon</a>.</p>

<h2>Passo a passo para devolver sem dor de cabeça</h2>
<ol>
<li><strong>Anote a data de entrega</strong> e conte 7 dias corridos.</li>
<li><strong>Peça pelo mesmo canal da compra</strong> (app ou site), como permite o Decreto 7.962/2013. Escolha o motivo "arrependimento" ou "não quero mais", não "defeito", se o produto está bom.</li>
<li><strong>Guarde o protocolo</strong> ou print da tela de solicitação, com data e hora. Se o prazo for discutido depois, é o que prova que você pediu a tempo.</li>
<li><strong>Embale o produto completo</strong>, com acessórios, manual e nota.</li>
<li><strong>Poste dentro do prazo do código</strong> (Shopee: 7 dias depois de gerar; Magalu: 6 dias corridos) e guarde o comprovante de postagem.</li>
<li><strong>Acompanhe o estorno.</strong> Se a cobrança continuar na fatura, lembre a loja de que ela deve avisar a operadora do cartão (art. 5º do Decreto 7.962/2013).</li>
</ol>

<h2>E se a loja recusar?</h2>
<p>Responda por escrito citando o art. 49 do CDC e o art. 5º do Decreto 7.962/2013, e anexe o print com a data do pedido. Se não resolver, registre reclamação no consumidor.gov.br (se a empresa participa da plataforma) ou no Procon do seu estado.</p>
<p>Um cuidado: o direito de arrependimento só ajuda se você consegue identificar e acionar a loja. Se o "vendedor" pediu pagamento por fora, em Pix para pessoa física ou por link mandado no privado, o problema é maior que devolução. Por isso, no Tem Descontos o link vai sempre para a loja oficial e o grupo nunca pede Pix ou dado no privado; explicamos os sinais de golpe em <a href="/guias/grupo-de-ofertas-no-whatsapp-e-seguro">grupo de ofertas no WhatsApp é seguro?</a></p>
<p>Três situações parecidas que têm regra própria, cada uma com o seu post:</p>
<ul>
<li>O produto nem chegou: <a href="/blog/compra-online-nao-chegou-o-que-fazer">compra online não chegou ou atrasou</a>.</li>
<li>A loja cancelou o pedido por conta própria: <a href="/blog/loja-cancelou-compra-preco-errado">loja cancelou a compra por preço errado</a>.</li>
<li>O preço caiu logo depois que você comprou: <a href="/blog/esquenta-black-friday-comprar-antes-ou-esperar">esquenta Black Friday: comprar antes ou esperar</a>.</li>
</ul>
<p>E se você vai comprar muito em novembro, anote este post junto com o guia da <a href="/blog/black-friday-2026-quando-e">Black Friday</a>: os 7 dias valem igualzinho para compra feita em promoção.</p>`,
  },
  {
    slug: "produto-com-defeito-comprado-online",
    titulo: "Produto com defeito comprado online: o que fazer",
    metaTitle: "Produto com defeito comprado online: o que fazer",
    metaDescription: "Pelo CDC, a loja tem 30 dias para consertar produto com defeito, e você tem 30 ou 90 dias para reclamar. Veja o passo a passo e quando pedir troca ou dinheiro.",
    resumo: "Chegou com defeito ou quebrou pouco depois? Veja os prazos do CDC para reclamar, o que a loja é obrigada a fazer e o passo a passo até o consumidor.gov.br.",
    resumoRapido: [
      "Você tem 30 dias (produto não durável) ou 90 dias (durável) para reclamar do defeito (art. 26 do CDC).",
      "A loja e o fabricante respondem juntos e têm até 30 dias para resolver (art. 18).",
      "Se não resolverem, você escolhe: troca, dinheiro de volta atualizado ou abatimento no preço.",
      "Defeito escondido: o prazo começa quando o defeito aparece, não na entrega."
    ],
    dataPublicacao: "2026-10-18",
    revisadoEm: "outubro de 2026",
    dataRevisao: "2026-10-19",
    tags: ["produto com defeito comprado online", "prazo para reclamar de defeito", "garantia legal", "garantia legal e contratual", "troca de produto com defeito"],
    servico: "grupo-de-ofertas-no-whatsapp-e-seguro",
    categoria: "seus-direitos",
    imagem: "/blog/produto-com-defeito-comprado-online.webp",
    faq: [
      { q: "Qual o prazo para reclamar de produto com defeito?", a: "Pelo art. 26 do CDC, 30 dias para produto não durável e 90 dias para produto durável, contados da entrega. Se o defeito é oculto, o prazo começa quando ele aparece." },
      { q: "A loja pode me mandar falar com o fabricante?", a: "Pode sugerir, mas não pode se recusar a atender: o art. 18 do CDC diz que os fornecedores respondem solidariamente pelo vício do produto. Você pode cobrar a loja, o fabricante ou os dois." },
      { q: "Quando posso pedir o dinheiro de volta?", a: "Se o defeito não for resolvido em até 30 dias, o art. 18 permite escolher entre troca, devolução do valor atualizado ou abatimento. Em produto essencial, pode pedir isso de imediato." },
      { q: "A garantia do fabricante substitui a garantia da lei?", a: "A garantia do fabricante não substitui a da lei: o art. 50 do CDC diz que a garantia contratual é complementar à legal. A garantia de 30 ou 90 dias da lei existe mesmo sem termo de garantia." },
    ],
    fontes: [
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, arts. 18, 26 e 50, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
      { nome: "Consumidor.gov.br: como funciona", url: "https://www.consumidor.gov.br/pages/conteudo/publico/1" },
      { nome: "Ministério da Justiça: como registrar uma reclamação no Consumidor.gov.br", url: "https://www.gov.br/mj/pt-br/assuntos/noticias-1/consumidor-gov-br-saiba-como-registrar-uma-reclamacao-pela-plataforma" },
    ],
    conteudo: `<h2>O que fazer primeiro quando o produto chega com defeito?</h2>
<p>Registre o defeito e avise a loja por escrito, pelo app ou site onde comprou, o quanto antes. Foto, vídeo curto mostrando o problema e print da página do pedido são o seu material de prova. Não jogue fora a caixa nem a nota.</p>
<p>Antes de qualquer coisa, olhe a data de entrega. Se ainda está dentro de 7 dias, você tem um caminho mais rápido: o direito de arrependimento do art. 49 do CDC, que permite devolver sem discutir defeito. Explicamos em <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento na compra online</a>. Passou dos 7 dias, ou você quer o produto consertado ou trocado, vale o que está abaixo.</p>

<h2>Qual é o prazo para reclamar de defeito?</h2>
<p>30 dias para produto não durável e 90 dias para produto durável. É o art. 26 do Código de Defesa do Consumidor (Lei 8.078/1990), vigente no texto compilado do Planalto. A lei chama esses prazos de garantia legal: eles existem mesmo que a loja não entregue termo de garantia nenhum.</p>
<table>
<thead><tr><th>Situação</th><th>Prazo para reclamar</th><th>Começa a contar</th><th>Base</th></tr></thead>
<tbody>
<tr><td>Produto não durável (alimento, cosmético, item de consumo rápido) com defeito aparente</td><td>30 dias</td><td>Na entrega efetiva do produto</td><td>CDC, art. 26, I e § 1º</td></tr>
<tr><td>Produto durável (eletrônico, eletrodoméstico, móvel) com defeito aparente</td><td>90 dias</td><td>Na entrega efetiva do produto</td><td>CDC, art. 26, II e § 1º</td></tr>
<tr><td>Defeito oculto (só aparece com o uso)</td><td>30 ou 90 dias, conforme o tipo de produto</td><td>No momento em que o defeito ficar evidenciado</td><td>CDC, art. 26, § 3º</td></tr>
<tr><td>Loja ou fabricante tentando consertar</td><td>Até 30 dias para resolver</td><td>A partir da reclamação ao fornecedor ou da entrega na assistência técnica (guarde a ordem de serviço)</td><td>CDC, art. 18, § 1º</td></tr>
</tbody>
</table>
<p>Um detalhe que protege você: pelo art. 26, § 2º, I, a reclamação feita ao fornecedor, comprovada, impede que o prazo acabe até a resposta negativa dele, que precisa ser clara. Por isso a reclamação por escrito, com protocolo, é tão importante. Se você só ligou e não tem registro, fica mais difícil provar que reclamou a tempo.</p>

<h2>A loja pode dizer que o problema é do fabricante?</h2>
<p>Pode dizer, mas não pode se livrar de você. O art. 18 do CDC diz que os fornecedores de produtos duráveis ou não duráveis "respondem solidariamente pelos vícios de qualidade ou quantidade". Na prática: loja e fabricante respondem juntos, e você escolhe de quem cobrar.</p>
<p>Em marketplace (Amazon, Mercado Livre, Shopee, Magalu) o vendedor muitas vezes é uma loja parceira. Cada plataforma tem um programa próprio de proteção ao comprador, além da lei. Veja como funcionam em <a href="/blog/garantia-de-a-a-z-amazon">Garantia de A a Z da Amazon</a> e <a href="/blog/compra-garantida-mercado-livre">Compra Garantida do Mercado Livre</a>. Na Shopee, ajuda muito comprar de vendedor bem avaliado; explicamos como checar em <a href="/blog/como-saber-se-loja-da-shopee-e-confiavel">como saber se a loja da Shopee é confiável</a>.</p>

<h2>O que a loja é obrigada a fazer?</h2>
<p>Resolver o defeito em até 30 dias. Se não resolver nesse prazo, a escolha passa a ser sua. O art. 18, § 1º, do CDC dá três opções, "alternativamente e à sua escolha":</p>
<ol>
<li><strong>Troca</strong> por outro produto da mesma espécie, em perfeitas condições de uso.</li>
<li><strong>Dinheiro de volta</strong>, de forma imediata, com correção monetária, sem prejuízo de eventuais perdas e danos.</li>
<li><strong>Abatimento proporcional</strong> do preço, se você prefere ficar com o produto.</li>
</ol>
<p>Quem escolhe é você, não a loja. Se a loja oferece só vale-compra e você quer o dinheiro, depois dos 30 dias sem solução você pode exigir o dinheiro.</p>
<h3>Quando não precisa esperar os 30 dias?</h3>
<p>O § 3º do art. 18 permite pedir troca, dinheiro ou abatimento de imediato quando consertar as partes com defeito puder comprometer a qualidade ou as características do produto, diminuir o valor dele, ou quando se tratar de produto essencial.</p>
<h3>A loja pode mudar o prazo de 30 dias?</h3>
<p>Só por acordo e dentro de limites. O § 2º do art. 18 permite que as partes combinem um prazo diferente, mas nunca menor que 7 nem maior que 180 dias. Em contrato de adesão (aquele que você só aceita), essa cláusula tem que ser combinada em separado, com sua manifestação expressa.</p>

<h2>Garantia legal e garantia contratual: qual a diferença?</h2>
<p>A garantia legal é a da lei (30 ou 90 dias, art. 26) e vale sempre. A garantia contratual é a que a loja ou o fabricante oferece por conta própria, como "1 ano de garantia do fabricante". O art. 50 do CDC diz que a garantia contratual é complementar à legal e é dada por escrito. Ou seja, ela não substitui a da lei.</p>
<p>O parágrafo único do art. 50 manda que o termo de garantia explique em que ela consiste, a forma, o prazo e o lugar para usar, e o que fica por conta do consumidor, e que seja entregue preenchido no ato da compra, com manual de instrução. Guarde o termo e a nota juntos. Garantia estendida vendida à parte é outro produto, com regras próprias: leia o contrato antes de pagar.</p>

<h2>Passo a passo: do defeito à solução</h2>
<ol>
<li><strong>Prove o defeito.</strong> Foto, vídeo e descrição curta do que acontece e desde quando.</li>
<li><strong>Confira os prazos.</strong> Até 7 dias da entrega: arrependimento. Até 30 ou 90 dias: garantia legal. Dentro do termo de garantia: garantia contratual.</li>
<li><strong>Reclame por escrito no canal da loja</strong> (app ou site, na área do pedido) e guarde o protocolo. É ele que segura o prazo do art. 26, § 2º, I.</li>
<li><strong>Siga as instruções de envio</strong> da loja ou da assistência técnica e guarde o comprovante de postagem ou entrega.</li>
<li><strong>Conte 30 dias</strong> a partir da reclamação ou da entrega na assistência (guarde a ordem de serviço). Sem solução, escolha troca, dinheiro ou abatimento (art. 18, § 1º) e peça por escrito.</li>
<li><strong>Sem resposta, vá ao consumidor.gov.br</strong> ou ao Procon do seu estado.</li>
</ol>

<h2>Como funciona o consumidor.gov.br?</h2>
<p>É a plataforma pública do governo federal em que você reclama direto com a empresa. Segundo a página oficial, a empresa tem até 10 dias para analisar e responder, contados do registro. Depois da resposta, você tem até 20 dias para comentar, dizer se ficou resolvido ou não e avaliar o atendimento.</p>
<ul>
<li>Precisa de conta gov.br nível prata ou ouro.</li>
<li>Só recebe reclamação de empresa participante: procure o nome da loja antes de começar.</li>
<li>Anexe nota, protocolos, fotos e prints. Quanto mais organizado, mais fácil a análise.</li>
</ul>
<p>Se a empresa não está na plataforma, o caminho é o Procon do seu estado.</p>

<h2>Como diminuir a chance de dor de cabeça?</h2>
<p>Comprar de loja oficial ou vendedor bem avaliado reduz o risco, mas não zera. No Tem Descontos, só postamos produto da Shopee com nota 4,5 ou mais e 50 vendas ou mais, e produto de R$ 1.000 para cima só de Loja Oficial ou loja indicada. Também conferimos se o link leva ao mesmo produto do texto, inclusive a quantidade. Isso ajuda a evitar o "veio diferente do anunciado", mas defeito pode acontecer em qualquer loja, e aí valem os prazos acima. Veja como o grupo funciona em <a href="/guias/grupo-de-ofertas-no-whatsapp-e-seguro">grupo de ofertas no WhatsApp é seguro?</a> e em <a href="/sobre">sobre o Tem Descontos</a>.</p>`,
  },
{
    slug: "taxa-de-importacao-compra-internacional",
    titulo: "Taxa de importação em compra internacional: quanto paga e como evitar surpresa",
    metaTitle: "Taxa de importação 2026: quanto paga na compra internacional",
    metaDescription: "Desde 12/05/2026, compra de até US$ 50 no Remessa Conforme tem imposto federal zero, mas o ICMS de 17% a 20% continua. Veja a conta e como evitar surpresa.",
    resumo: "O que mudou na taxa das compras internacionais em 2026, quanto de imposto federal e de ICMS entra na conta e como conferir o valor antes de pagar.",
    resumoRapido: [
      "Desde 12/05/2026, compra de pessoa física até US$ 50 em site do Remessa Conforme tem imposto de importação zero (Receita Federal).",
      "De US$ 50,01 a US$ 3.000 no Remessa Conforme: 60% de imposto de importação, com desconto de US$ 30 no imposto.",
      "O ICMS continua em qualquer faixa, de 17% a 20% conforme o estado, e é calculado por dentro.",
      "Em site fora do programa, a alíquota é de 60% sem o desconto, mesmo abaixo de US$ 50."
    ],
    dataPublicacao: "2026-10-18",
    revisadoEm: "outubro de 2026",
    dataRevisao: "2026-10-19",
    tags: ["taxa de importação", "taxa das blusinhas", "remessa conforme", "icms compra internacional", "imposto compra internacional"],
    servico: "como-saber-se-a-promocao-e-verdadeira",
    categoria: "pagamento-e-impostos",
    imagem: "/blog/taxa-de-importacao-compra-internacional.webp",
    faq: [
      { q: "Compra internacional de até 50 dólares paga imposto em 2026?", a: "Paga só o ICMS, se o site for do Remessa Conforme. Desde 12/05/2026 o imposto de importação nessa faixa é zero para pessoa física em site certificado, segundo a Receita Federal, mas o ICMS estadual de 17% a 20% continua." },
      { q: "Quanto é a taxa de importação acima de 50 dólares?", a: "No Remessa Conforme, de US$ 50,01 a US$ 3.000, a alíquota é de 60% com desconto de US$ 30 no valor do imposto. Em site fora do programa, são 60% sem esse desconto." },
      { q: "Qual o ICMS da compra internacional no meu estado?", a: "Varia de 17% a 20%, conforme o estado de destino, de acordo com a Receita Federal. A calculadora da Receita usa 17%, então ajuste a conta se o seu estado cobra mais." },
      { q: "Posso ser taxado de novo quando a encomenda chegar?", a: "Em site do Remessa Conforme, o imposto é pago no momento da compra e repassado à Receita, então a cobrança não deveria aparecer de novo na entrega. Fora do programa, o imposto pode ser cobrado depois, na chegada." }
    ],
    fontes: [
      { nome: "Receita Federal, Novas Regras de remessas (2026)", url: "https://www.gov.br/receitafederal/pt-br/assuntos/aduana-e-comercio-exterior/manuais/remessas-postal-e-expressa/regras-futuras" },
      { nome: "Receita Federal, Tributação de remessas (2026)", url: "https://www.gov.br/receitafederal/pt-br/assuntos/aduana-e-comercio-exterior/manuais/remessas-postal-e-expressa/topicos/tributacao" },
      { nome: "Receita Federal, Quais são os impostos devidos (2026)", url: "https://www.gov.br/receitafederal/pt-br/assuntos/aduana-e-comercio-exterior/manuais/remessas-postal-e-expressa/preciso-pagar-impostos-nas-compras-internacionais/quais-sao-os-impostos-devidos" },
      { nome: "Receita Federal, Programa Remessa Conforme: o que é e como funciona", url: "https://www.gov.br/receitafederal/pt-br/assuntos/aduana-e-comercio-exterior/manuais/remessas-postal-e-expressa/programa-remessa-conforme-o-que-e-como-funciona" },
      { nome: "Medida Provisória nº 1.357, de 12 de maio de 2026 (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/mpv/mpv1357impressao.htm" },
      { nome: "Lei nº 15.502, de 10 de setembro de 2026 (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/l15502.htm" },
      { nome: "Lei nº 14.902, de 27 de junho de 2024 (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2024/lei/l14902.htm" },
      { nome: "Shopee, Central de Ajuda: impostos na compra internacional", url: "https://help.shopee.com.br/portal/4/article/134145" }
    ],
    conteudo: `<h2>Quanto se paga de taxa de importação em 2026?</h2><p>Depende do valor e do site. Desde 12 de maio de 2026, a compra de pessoa física de até US$ 50 feita em site certificado no Programa Remessa Conforme tem imposto de importação <strong>zero</strong>, segundo a <a href="https://www.gov.br/receitafederal/pt-br/assuntos/aduana-e-comercio-exterior/manuais/remessas-postal-e-expressa/regras-futuras" rel="noopener">página de novas regras da Receita Federal</a>. De US$ 50,01 até US$ 3.000, a alíquota é de 60%, com um desconto de US$ 30 no valor do imposto. E em qualquer faixa entra o ICMS do seu estado, que vai de 17% a 20%.</p><p>Ou seja: a famosa "taxa das blusinhas" de 20% sobre compras pequenas deixou de existir para quem compra em site certificado, mas a compra internacional não ficou livre de imposto. O ICMS continua lá, e é ele que costuma surpreender quem faz a conta de cabeça.</p><h2>O que mudou de 2024 para cá?</h2><p>Mudou duas vezes em pouco tempo, por isso tanta gente se confunde. A <a href="https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2024/lei/l14902.htm" rel="noopener">Lei nº 14.902/2024</a> alterou o Decreto-Lei nº 1.804/1980 e criou a cobrança de 20% para remessas de até US$ 50 e de 60% acima disso, até US$ 3.000. Pela Receita Federal, essa regra valeu de 1º de agosto de 2024 a 11 de maio de 2026, com desconto de US$ 20 na faixa de 60%.</p><p>Em 12 de maio de 2026 foi publicada a <a href="https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/mpv/mpv1357impressao.htm" rel="noopener">Medida Provisória nº 1.357/2026</a>, que permitiu reduzir a zero o imposto de importação na faixa de até US$ 50. A Receita passou a aplicar a alíquota zero no Remessa Conforme para declarações registradas a partir dessa data, e a dedução na faixa de 60% subiu para US$ 30. A redução não é retroativa: quem pagou os 20% antes de 12/05/2026 não tem direito a restituição por causa da mudança.</p><p>Em 10 de setembro de 2026, a MP foi convertida na <a href="https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/l15502.htm" rel="noopener">Lei nº 15.502/2026</a>. A lei também autoriza o Ministério da Fazenda a reduzir para até 30% a alíquota da faixa de até US$ 3.000, mas isso depende de ato da Fazenda. Até outubro de 2026, segue valendo a regra de 60% com desconto de US$ 30.</p><h3>Tabela das regras vigentes (Remessa Conforme, pessoa física)</h3><table><thead><tr><th>Valor da compra</th><th>Imposto de importação</th><th>ICMS</th></tr></thead><tbody><tr><td>Até US$ 50</td><td>0%</td><td>17% a 20%, conforme o estado</td></tr><tr><td>De US$ 50,01 a US$ 3.000</td><td>60%, menos US$ 30 no imposto</td><td>17% a 20%, conforme o estado</td></tr><tr><td>Site fora do programa (qualquer valor até US$ 3.000)</td><td>60%, sem desconto</td><td>17% a 20%, conforme o estado</td></tr></tbody></table><p>Fonte: Receita Federal, páginas de novas regras e de tributação de remessas, 2026.</p><h2>O que é o Remessa Conforme e por que ele importa?</h2><p>É um programa da Receita Federal que certifica sites de compra internacional que seguem regras próprias de importação. Segundo a <a href="https://www.gov.br/receitafederal/pt-br/assuntos/aduana-e-comercio-exterior/manuais/remessas-postal-e-expressa/programa-remessa-conforme-o-que-e-como-funciona" rel="noopener">Receita</a>, no site certificado você paga o imposto de importação e o ICMS <strong>no momento da compra</strong>, e a plataforma repassa os valores. Em troca, a encomenda tende a passar mais rápido pela alfândega, e o site precisa mostrar o valor total com frete, seguro e impostos.</p><p>Fora do programa, a regra é outra: 60% de imposto de importação sem o desconto de US$ 30, mesmo numa compra de US$ 10. E o imposto pode ser cobrado só quando a encomenda chega, o que é a surpresa clássica de "comprei barato e paguei a taxa na entrega".</p><h2>Como o ICMS entra na conta?</h2><p>O ICMS é estadual e calculado "por dentro", ou seja, ele faz parte da própria base de cálculo. A fórmula publicada pela <a href="https://www.gov.br/receitafederal/pt-br/assuntos/aduana-e-comercio-exterior/manuais/remessas-postal-e-expressa/topicos/tributacao" rel="noopener">Receita Federal</a> é: (valor dos bens + frete + seguro + imposto de importação) dividido por (1 menos a alíquota do ICMS), e o resultado multiplicado pela alíquota.</p><p>Na prática, um ICMS de 17% "por dentro" pesa cerca de 20,5% sobre o valor antes dele, e um de 20% pesa 25%. A alíquota <strong>varia por estado</strong>: a Receita informa a faixa de 17% a 20% e diz que a calculadora oficial usa 17%. Se o seu estado cobra mais, a conta da calculadora vai sair menor do que o valor real.</p><h2>Exemplo de conta: quanto fica cada compra?</h2><p>Os valores abaixo são <strong>hipotéticos</strong>, só para mostrar a mecânica. Usamos um câmbio de exemplo de R$ 5,00 por dólar e já colocamos o frete dentro do valor da compra. O câmbio real é o da data de registro da declaração, então o seu resultado vai ser diferente.</p><table><thead><tr><th>Situação (exemplo)</th><th>Compra com frete</th><th>Imposto de importação</th><th>ICMS 17%</th><th>Total com ICMS 17%</th><th>Total com ICMS 20%</th></tr></thead><tbody><tr><td>US$ 40 em site do Remessa Conforme</td><td>R$ 200,00</td><td>R$ 0,00</td><td>R$ 40,96</td><td>R$ 240,96</td><td>R$ 250,00</td></tr><tr><td>US$ 100 em site do Remessa Conforme</td><td>R$ 500,00</td><td>R$ 150,00 (60% de R$ 500 menos R$ 150)</td><td>R$ 133,13</td><td>R$ 783,13</td><td>R$ 812,50</td></tr><tr><td>US$ 100 em site fora do programa</td><td>R$ 500,00</td><td>R$ 300,00 (60%, sem desconto)</td><td>R$ 163,86</td><td>R$ 963,86</td><td>não calculado</td></tr></tbody></table><p>Repare em duas coisas. Primeiro, mesmo com imposto federal zero, a compra de US$ 40 sai uns 20% a 25% mais cara que o preço do anúncio por causa do ICMS. Segundo, passar de US$ 50 muda muito a conta: no exemplo, a compra de US$ 100 paga de imposto quase 57% a mais que o valor do produto com frete. Por isso, antes de juntar itens no mesmo carrinho internacional, veja se o total com frete não passou da linha dos US$ 50.</p><h2>Como a Shopee e outros sites mostram o imposto?</h2><p>Nos sites certificados, o imposto aparece antes de você pagar. A <a href="https://help.shopee.com.br/portal/4/article/134145" rel="noopener">Central de Ajuda da Shopee</a> diz que, como participante do Remessa Conforme, a loja calcula automaticamente os impostos no app, e que o imposto de importação é calculado sobre o preço do produto mais o frete. Sobre cupons, as informações da própria Shopee não são consistentes, então confira no checkout se o desconto entrou antes do cálculo do imposto.</p><p>Para outras lojas, não vamos descrever tela por tela, porque o checkout muda com frequência. A regra geral da Receita vale para todas as certificadas: o valor total com impostos tem de estar visível antes do pagamento. Se o site não mostra imposto nenhum numa compra internacional, desconfie: ou ele não é certificado, ou a cobrança vai aparecer depois.</p><h2>Como evitar surpresa na hora de pagar?</h2><ol><li><strong>Confira se o site é do Remessa Conforme.</strong> A Receita mantém no gov.br a lista de empresas certificadas. Fora dela, conte com 60% de imposto em qualquer valor.</li><li><strong>Some o frete antes de ver a faixa.</strong> A Receita calcula o imposto sobre o valor aduaneiro (produto, frete e seguro). Um produto de US$ 45 com US$ 8 de frete já pode cair na faixa de 60%.</li><li><strong>Olhe o total na última tela, não o preço do anúncio.</strong> O preço da vitrine geralmente não inclui o ICMS, e é aí que a "promoção" encolhe. Se o anúncio mostra um "De" muito alto, vale ler nosso guia sobre <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a>.</li><li><strong>Use o ICMS do seu estado.</strong> A calculadora da Receita usa 17%. Se o seu estado cobra 20%, refaça a conta.</li><li><strong>Compare com a versão nacional.</strong> Muitas vezes o mesmo produto vendido por loja brasileira, já com nota e garantia aqui, fica parecido ou mais barato depois do imposto.</li></ol><h2>E se o produto chegar com defeito ou eu desistir?</h2><p>Os direitos de troca e devolução dependem da política da loja e do Código de Defesa do Consumidor, e isso merece um texto à parte: veja <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento na compra online</a> e <a href="/blog/produto-com-defeito-comprado-online">produto com defeito comprado online</a>. Antes de comprar de vendedor internacional na Shopee, também ajuda saber <a href="/blog/como-saber-se-loja-da-shopee-e-confiavel">como saber se a loja da Shopee é confiável</a>.</p><h2>Como o Tem Descontos trata oferta internacional?</h2><p>Conferimos o preço na própria loja antes de postar. Na Shopee, consultamos a API oficial de afiliados e só postamos produto com nota 4,5 ou mais e 50 vendas ou mais; acima de R$ 1.000, só de Loja Oficial ou loja indicada. Se o preço que chegou até nós está mais de 3% abaixo do preço da loja e nenhum cupom explica a diferença, a oferta é descartada. O que não fazemos é calcular o seu ICMS, porque ele depende do seu estado. Por isso a regra de ouro continua: olhe o total no checkout antes de pagar.</p>`,
  },
  {
    slug: "pix-ou-cartao-compra-online",
    titulo: "Pix ou cartão na compra online: qual é mais seguro e quando vale o desconto",
    metaTitle: "Pix ou cartão na compra online: qual é mais seguro?",
    metaDescription: "O cartão de crédito é mais seguro se a compra der problema, porque a cobrança pode ser contestada. O Pix ganha no preço. Veja prazos, a lei e a conta.",
    resumo: "O que a lei garante a quem contesta uma compra no cartão, o que o MED do Banco Central cobre no Pix e a tabela para saber se o desconto no Pix vale mais que o parcelado sem juros.",
    resumoRapido: [
      "No cartão de crédito, o Código de Defesa do Consumidor proíbe cobrar o valor contestado enquanto a disputa não é resolvida, se você avisar o emissor pelo menos 10 dias antes do vencimento da fatura.",
      "No Pix, o dinheiro sai na hora. O MED do Banco Central só cobre fraude, golpe ou falha do banco, com pedido em até 80 dias, e depende de haver saldo na conta de quem recebeu.",
      "Dentro da Shopee, do Mercado Livre e da Amazon há também a proteção da própria loja, que só vale para compra paga pela plataforma.",
      "Desconto no Pix ganha do parcelado sem juros quando é maior que o rendimento do dinheiro parado: em 10 vezes, a 1% ao mês, o empate fica em 5,3%."
    ],
    dataPublicacao: "2026-10-18",
    revisadoEm: "outubro de 2026",
    conferidoEm: "dezembro de 2026",
    dataRevisao: "2026-12-31",
    tags: ["pix ou cartão", "pix é seguro para compra online", "med pix", "desconto no pix vale a pena", "estorno pix"],
    servico: "grupo-de-ofertas-no-whatsapp-e-seguro",
    categoria: "pagamento-e-impostos",
    imagem: "/blog/pix-ou-cartao-compra-online.webp",
    faq: [
      { q: "Pix tem estorno?", a: "O Pix não tem um estorno como o do cartão. O dinheiro volta se quem recebeu devolver, o que o Banco Central permite em até 90 dias pela função de devolução, ou pelo Mecanismo Especial de Devolução (MED), só em caso de fraude, golpe ou falha do banco." },
      { q: "Qual o prazo para pedir o MED do Pix?", a: "O prazo é de 80 dias a partir da data do Pix, segundo o Banco Central. O ideal é pedir no mesmo dia, pelo aplicativo do seu banco, porque a devolução depende de ainda haver dinheiro nas contas dos envolvidos." },
      { q: "O MED devolve o Pix de uma compra que não chegou?", a: "O MED cobre a compra que não chegou quando houve golpe, como loja falsa. Se a loja existe e atrasou, ou mandou um modelo um pouco diferente, é desacordo comercial: o caminho é a loja, a proteção da plataforma, o Procon ou a Justiça." },
      { q: "Posso deixar de pagar a fatura quando contesto uma compra?", a: "Só a parte contestada pode ser descontada da fatura. O art. 54-G do Código de Defesa do Consumidor garante esse direito a quem avisou a administradora do cartão pelo menos 10 dias antes do vencimento. O restante da fatura precisa ser pago normalmente." },
      { q: "Desconto no Pix vale mais que parcelar sem juros?", a: "O desconto no Pix vale mais quando é maior que o rendimento que o dinheiro teria durante as parcelas. No nosso exemplo, com rendimento de 1% ao mês, o empate é de cerca de 2% em 3 vezes, 3,4% em 6 vezes e 5,3% em 10 vezes." }
    ],
    fontes: [
      { nome: "Banco Central: o que é e como funciona o MED (atualizado em 18/09/2026)", url: "https://www.bcb.gov.br/meubc/faqs/p/o-que-e-e-como-funciona-o-mecanismo-especial-de-devolucao-med" },
      { nome: "Banco Central, Guia do Mecanismo Especial de Devolução (MED), versão 4.4", url: "https://www.bcb.gov.br/content/estabilidadefinanceira/pix/Guia_MED.pdf" },
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, art. 54-G, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
      { nome: "Lei nº 13.455, de 26 de junho de 2017 (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/lei/l13455.htm" },
      { nome: "Agência Brasil, Novas regras de segurança do Pix entram em vigor (fev. 2026)", url: "https://agenciabrasil.ebc.com.br/economia/noticia/2026-02/novas-regras-de-seguranca-do-pix-entram-em-vigor-veja-mudancas" },
      { nome: "Agência Brasil, Nova regra do Pix amplia prazo para contestar golpe (set. 2026)", url: "https://agenciabrasil.ebc.com.br/economia/noticia/2026-09/nova-regra-do-pix-amplia-prazo-para-contestar-golpe" },
      { nome: "Banco Central, Voto 131/2026: oferta de crédito durante um Pix (23/10/2026)", url: "https://normativos.bcb.gov.br/Votos/BCB/2026131/Voto_do_BC_131_2026.pdf" },
      { nome: "Agência Brasil, na Folha de Pernambuco: novas regras para empréstimos pelo Pix (28/12/2026)", url: "https://www.folhape.com.br/economia/banco-central-amplia-protecao-ao-consumidor-em-emprestimos-pelo-pix/531965/" },
      { nome: "Ministério da Justiça, Fizeram compras indevidas com meu cartão", url: "https://www.gov.br/mj/pt-br/acesso-a-informacao/acoes-e-programas/sofri-um-golpe-e-agora/fizeram-compras-on-line-com-os-dados-do-meu-cartao" },
      { nome: "Febraban, Confira 10 dicas para compras seguras no Dia das Mães (05/05/2026)", url: "https://portal.febraban.org.br/noticia/4445/pt-br/" },
      { nome: "Shopee, Termos de Serviço, item 12: Garantia Shopee", url: "https://help.shopee.com.br/portal/4/article/77113" },
      { nome: "Banco Central: reclamação contra bancos e outras instituições", url: "https://www.bcb.gov.br/meubc/registrar_reclamacao" }
    ],
    conteudo: `<p>Na última tela da compra, o Pix aparece com desconto e o cartão aparece com parcelas. A maioria decide pelo preço, e o preço importa mesmo. Só que a escolha também define o que você consegue fazer se o produto não chegar, e isso quase ninguém olha antes. <strong>O cartão de crédito é mais seguro quando existe risco de a compra dar problema, porque a cobrança pode ser contestada e a lei protege quem contesta no prazo. O Pix é a melhor escolha quando a loja é conhecida e o desconto é maior que o ganho de parcelar sem juros.</strong> Abaixo estão as regras de cada um e a conta pronta por número de parcelas.</p>

<h2>Pix ou cartão: o que muda se a compra der problema?</h2>
<p>Muda quem está com o dinheiro na hora da briga. No cartão, a cobrança ainda vai chegar na fatura e pode ser discutida antes. No Pix, o valor já saiu da sua conta e alguém precisa devolver.</p>
<table>
<thead><tr><th>O que aconteceu</th><th>Pagou no cartão de crédito</th><th>Pagou no Pix</th></tr></thead>
<tbody>
<tr><td>Loja falsa, golpe</td><td>Contestar com o emissor do cartão</td><td>Pedir o MED no aplicativo do banco, em até 80 dias</td></tr>
<tr><td>Loja real atrasou ou trocou o modelo</td><td>Reclamar com a loja e, sem solução, contestar com o emissor</td><td>Reclamar com a loja ou a plataforma; o MED não cobre</td></tr>
<tr><td>Compra que você não fez</td><td>Bloquear o cartão e contestar</td><td>Pedir o MED por fraude</td></tr>
<tr><td>Você se arrependeu</td><td>Pedir a devolução à loja em 7 dias</td><td>Pedir a devolução à loja em 7 dias</td></tr>
<tr><td>Você digitou a chave errada</td><td>Não se aplica</td><td>Só volta se quem recebeu devolver</td></tr>
</tbody>
</table>
<p>A linha do arrependimento é igual nas duas colunas de propósito: o direito de desistir em 7 dias não depende da forma de pagamento. As regras estão em <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento na compra online</a>, e o tempo para o dinheiro voltar, em <a href="/blog/estorno-de-compra-prazo-para-o-dinheiro-voltar">prazo para estorno de compra</a>.</p>

<h2>O que a lei garante a quem contesta no cartão?</h2>
<p>O Código de Defesa do Consumidor tem uma regra pouco conhecida sobre isso, incluída em 2021. O art. 54-G proíbe o fornecedor de crédito de cobrar "qualquer quantia que houver sido contestada pelo consumidor em compra realizada com cartão de crédito ou similar, enquanto não for adequadamente solucionada a controvérsia".</p>
<p>Leia agora a condição, que vem no mesmo trecho: "desde que o consumidor haja notificado a administradora do cartão com antecedência de pelo menos 10 (dez) dias contados da data de vencimento da fatura". Cumprido esse prazo, o artigo prevê três coisas:</p>
<ul>
<li>o valor contestado não pode ser mantido na fatura seguinte;</li>
<li>você pode descontar do total o valor em disputa e pagar só a parte não contestada;</li>
<li>se o valor já tiver sido cobrado, o emissor pode lançar um crédito em confiança até terminar a apuração.</li>
</ul>
<p>Uma observação honesta: contestar não é ganhar. O emissor analisa o caso, e a cobrança pode voltar se ele concluir que a compra foi regular. Não desconte nada da fatura sem ter o protocolo da contestação em mãos. Pagar menos sem esse registro vira atraso, com juros.</p>
<h3>Como contestar sem perder o prazo?</h3>
<ol>
<li><strong>Abra a contestação assim que notar o problema</strong>, pelo aplicativo ou telefone do banco, e guarde o protocolo com a data.</li>
<li><strong>Olhe o vencimento da fatura.</strong> Fatura que vence no dia 20 pede aviso até o dia 10 do mesmo mês.</li>
<li><strong>Junte as provas:</strong> anúncio, pedido, conversa com a loja e rastreio.</li>
<li><strong>Se for compra que você não fez</strong>, o Ministério da Justiça orienta também a bloquear o cartão, registrar boletim de ocorrência e avisar a loja.</li>
</ol>
<p>Na compra de vendedor parceiro da Amazon, comece pela loja: quem contesta com o banco deixa de ter direito à proteção dela, como explicamos em <a href="/blog/garantia-de-a-a-z-amazon">Garantia de A a Z</a>. Só depois, se ela não resolver, pense na contestação, de olho nos 10 dias antes do vencimento.</p>

<h2>Pix tem estorno? O que o MED cobre</h2>
<p>O Pix não tem um estorno como o do cartão. O próprio Banco Central escreve, no guia do Mecanismo Especial de Devolução (MED), que ele "é completamente diferente do chargeback existente nos arranjos de cartão de pagamento". Chargeback é o nome que o mercado dá à reversão de uma compra contestada no cartão.</p>
<p>O dinheiro de um Pix volta de dois jeitos. O primeiro é quem recebeu devolver, no valor total ou em parte, em até 90 dias. O segundo é o MED, que existe para "fraude, golpe ou crime" e para falha do banco, como um Pix feito em duplicidade. Funciona assim:</p>
<ol>
<li><strong>Você pede a devolução no aplicativo do banco</strong>, em até 80 dias da data do Pix.</li>
<li><strong>As contas por onde o dinheiro passou são mapeadas</strong>, e não só a primeira. Essa é a mudança do MED 2.0, obrigatório desde 2 de fevereiro de 2026.</li>
<li><strong>O saldo disponível é bloqueado</strong> e as instituições avaliam o caso em até 7 dias. O processo inteiro pode ir além disso: a Agência Brasil fala em bloqueio de até 11 dias.</li>
<li><strong>Confirmada a fraude, o dinheiro volta</strong>, inteiro ou em parte, conforme o que ainda houver nas contas.</li>
</ol>
<p>O limite está no fim da lista: se o golpista já sacou tudo, não há o que devolver. Por isso 80 dias é o prazo máximo, não a meta. Peça no mesmo dia.</p>
<p>O que fica de fora também está escrito. O Banco Central diz que o MED não se aplica a desacordo comercial, a dinheiro que foi parar com um terceiro de boa-fé nem a erro de quem pagou, "como Pix enviado para pessoa errada". O guia dá exemplos de compra: produto "fora do prazo", que não agradou ou que não era exatamente do modelo comprado.</p>

<h2>Pix é seguro para comprar em marketplace?</h2>
<p>O Pix é seguro em marketplace quando você paga dentro do aplicativo ou do site da loja, porque aí entra uma proteção que não depende do banco. A Shopee, por exemplo, diz nos termos que o pagamento ao vendedor fica bloqueado durante o período da Garantia Shopee, e que ela só é oferecida a quem pagou "por meio dos canais e métodos de pagamento" da plataforma. "Quaisquer outros acordos" entre comprador e vendedor ficam sem cobertura.</p>
<p>No Mercado Livre a lógica é a mesma, com prazos próprios: veja <a href="/blog/compra-garantida-mercado-livre">Compra Garantida do Mercado Livre</a>. A regra prática cabe numa frase: Pix gerado no carrinho da loja, sim; chave Pix mandada pelo vendedor na conversa, nunca, nem com desconto.</p>
<p>Em loja que você não conhece, faça antes a checagem de <a href="/blog/como-saber-se-um-site-e-confiavel">como saber se um site é confiável</a>. A Febraban recomenda estranhar quando o site oferece poucas opções de pagamento. Página que só aceita Pix e tem preço bom demais junta dois sinais ruins.</p>
<h3>E o cartão virtual?</h3>
<p>O cartão virtual é a recomendação da Febraban para compra pela internet. Ele é um número gerado no aplicativo do banco, separado do cartão físico. Se esse número vazar, você bloqueia o virtual e continua usando o de plástico. As regras de validade e de troca variam por banco.</p>

<h2>Quando o desconto no Pix ganha do parcelado sem juros?</h2>
<p>O desconto no Pix ganha quando é maior que o rendimento que o dinheiro teria enquanto você paga as parcelas. A loja pode cobrar preços diferentes: a Lei nº 13.455/2017 autoriza "a diferenciação de preços de bens e serviços oferecidos ao público em função do prazo ou do instrumento de pagamento utilizado" e manda informar o desconto em local visível.</p>
<p>Como engenheiro, eu desconfio de número sem conta. A tabela mostra o desconto que empata com cada parcelamento, em duas hipóteses de rendimento líquido, com a primeira parcela daqui a um mês. As taxas são exemplos; troque pela do lugar em que o seu dinheiro está:</p>
<table>
<thead><tr><th>Parcelado sem juros</th><th>Empate a 0,8% ao mês</th><th>Empate a 1% ao mês</th></tr></thead>
<tbody>
<tr><td>2 vezes</td><td>1,2%</td><td>1,5%</td></tr>
<tr><td>3 vezes</td><td>1,6%</td><td>2,0%</td></tr>
<tr><td>6 vezes</td><td>2,7%</td><td>3,4%</td></tr>
<tr><td>10 vezes</td><td>4,3%</td><td>5,3%</td></tr>
<tr><td>12 vezes</td><td>5,0%</td><td>6,2%</td></tr>
</tbody>
</table>
<p>Exemplo de leitura: um produto de R$ 1.000 em 10 vezes de R$ 100. Com o dinheiro rendendo 1% ao mês, essas parcelas equivalem a R$ 947,13 hoje. Se o Pix sai por R$ 900, ganha o Pix. Se sai por R$ 970, ganha o parcelado.</p>
<p>Isso só vale para quem tem o dinheiro guardado e vai deixá-lo rendendo. Se ele ia ficar parado na conta, sem render, qualquer desconto verdadeiro no Pix é economia.</p>
<h3>O desconto no Pix é de verdade?</h3>
<p>Nem sempre o desconto é o que parece, porque ele pode ser calculado sobre um preço que subiu antes. Compare o valor final no Pix com o de outras lojas, e não a porcentagem. O passo a passo está no guia <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a>.</p>

<h2>Parcelar no Pix é igual a parcelar no cartão?</h2>
<p>Parcelar no Pix não é o mesmo que o "sem juros" do cartão: é um empréstimo do banco. O Banco Central descreve a operação, num voto de outubro de 2026, como uma dívida a pagar "em data futura, em uma ou mais parcelas, acrescida de encargos financeiros e de demais despesas previstas em contrato, se houver". A loja recebe tudo na hora, e você fica devendo ao banco.</p>
<p>Em 28 de dezembro de 2026, o Banco Central anunciou regras novas, que deverão ser implementadas a partir de 1º de julho de 2027. Antes da contratação, o aplicativo terá de mostrar o custo total em reais e o custo efetivo total (CET). Até lá, some todas as parcelas do empréstimo antes de confirmar. Se o total passar do preço sem o desconto do Pix, a compra ficou mais cara.</p>

<h2>O banco não resolveu: a quem reclamar?</h2>
<p>O próximo passo é a ouvidoria do banco e o registro no Banco Central, que pede conta gov.br prata ou ouro com verificação em duas etapas. Passar antes pela ouvidoria não é obrigatório, mas o próprio Banco Central diz que pode ser mais rápido. Saiba o que esperar: a página avisa que "o BC não resolve casos individuais" e que a resposta da instituição pode levar até 10 dias úteis. Para cobrar solução do seu caso, use o consumidor.gov.br, o Procon ou o Juizado, na ordem que está em <a href="/blog/como-reclamar-de-compra-online">como reclamar de compra online</a>.</p>

<h2>Qual usar em cada compra?</h2>
<ul>
<li><strong>Loja nova ou desconhecida:</strong> cartão de crédito, de preferência virtual. Se só houver Pix, desista ou pesquise mais.</li>
<li><strong>Marketplace grande, dentro do aplicativo:</strong> os dois servem. Decida pela tabela do desconto.</li>
<li><strong>Produto caro, com entrega demorada:</strong> cartão, porque você ainda pode contestar enquanto espera.</li>
<li><strong>Vendedor que chama para pagar por fora:</strong> nenhum dos dois.</li>
</ul>
<p>No Tem Descontos, o link de toda oferta leva para a loja oficial, nunca para site intermediário, e o grupo não pede dado, Pix ou código no privado. Se alguém usar o nosso nome para pedir isso, é golpe; os sinais estão em <a href="/guias/grupo-de-ofertas-no-whatsapp-e-seguro">grupo de ofertas no WhatsApp é seguro?</a></p>`,
  },
{
    slug: "como-saber-se-loja-da-shopee-e-confiavel",
    titulo: "Loja oficial da Shopee é confiável? Como saber se a loja é segura",
    metaTitle: "Loja oficial da Shopee é confiável? 5 sinais para conferir",
    metaDescription: "Sim: Loja Oficial é a própria marca, com selo vermelho. Em qualquer loja, confira nota 4,5 ou mais, 50 vendas, selo, avaliações com foto e se vem do exterior.",
    resumo: "Os sinais que mostram se uma loja da Shopee merece seu dinheiro, com a mesma régua que o Tem Descontos usa antes de postar uma oferta.",
    resumoRapido: [
      "Confira nota (4,5 ou mais) e número de vendas (50 ou mais): é o mínimo que o Tem Descontos exige para postar um produto da Shopee.",
      "Produto caro (R$ 1.000 ou mais) só de Loja Oficial ou de Vendedor Indicado.",
      "Pague sempre dentro do app: a Garantia Shopee segura o pagamento ao vendedor até você confirmar que recebeu.",
      "Leia avaliações com foto e veja se o produto vem do exterior antes de fechar."
    ],
    dataPublicacao: "2026-10-18",
    revisadoEm: "outubro de 2026",
    dataRevisao: "2026-12-07",
    tags: ["loja oficial da shopee é confiável", "loja da shopee é confiável", "vendedor da shopee é confiável", "loja indicada shopee é confiável", "garantia shopee", "loja oficial shopee", "vendedor indicado shopee", "como comprar na shopee com segurança"],
    servico: "grupo-de-ofertas-no-whatsapp-e-seguro",
    categoria: "garantias-das-lojas",
    imagem: "/blog/como-saber-se-loja-da-shopee-e-confiavel.webp",
    faq: [
      { q: "Como saber se uma loja ou um vendedor da Shopee é confiável?", a: "Olhe nota, número de vendas, avaliações com foto, selo (Oficial ou Indicado) e a taxa de resposta do chat na página da loja. No Tem Descontos, só postamos produto com nota 4,5 ou mais e 50 vendas ou mais; de R$ 1.000 para cima, só de Loja Oficial ou Vendedor Indicado." },
      { q: "A Garantia Shopee protege meu dinheiro?", a: "Sim, desde que você pague pelo app: segundo a central de ajuda da Shopee, o pagamento fica retido e só é repassado ao vendedor depois da confirmação do recebimento ou do fim do prazo de autoconfirmação." },
      { q: "Loja oficial da Shopee é confiável?", a: "Sim: as Lojas Oficiais são a opção mais segura dentro da Shopee. Loja Oficial é a loja da própria marca, identificada pelo selo vermelho Oficial, e a Shopee informa que os produtos vendidos ali são oficiais das marcas. Confira se o selo aparece na página da loja e pague sempre pelo app." },
      { q: "Loja indicada da Shopee é confiável?", a: "É um bom sinal, mas não uma garantia. Vendedor Indicado é uma loja comum que a Shopee selecionou pelo desempenho em avaliações, atendimento e envio. Olhe também a nota e o número de vendas do produto." },
      { q: "Posso confirmar o recebimento antes de o produto chegar?", a: "Não faça isso. A própria Shopee orienta a nunca confirmar o recebimento de um produto que não foi entregue, mesmo que o vendedor prometa brinde ou vantagem." }
    ],
    fontes: [
      { nome: "Shopee Brasil, Central de Ajuda: Garantia Shopee, como funciona a garantia de compra segura (consulta em 2026)", url: "https://help.shopee.com.br/portal/4/article/76327" },
      { nome: "Shopee Brasil, Termos de Serviço (consulta em 2026)", url: "https://help.shopee.com.br/portal/4/article/77113" },
      { nome: "Shopee Brasil, Blog: Garantia Shopee (consulta em 2026)", url: "https://shopee.com.br/blog/o-que-e-a-garantia-shopee/" },
      { nome: "Shopee Brasil, Central de Ajuda: O que são as Lojas Oficiais (consulta em 2026)", url: "https://help.shopee.com.br/portal/4/article/78029" },
      { nome: "Shopee Brasil, Central de Ajuda: Quem são os Vendedores Indicados (consulta em 2026)", url: "https://help.shopee.com.br/4/article/76198" },
      { nome: "Shopee Brasil, Central de Ajuda: Como classifico e reviso um produto (consulta em 2026)", url: "https://help.shopee.com.br/portal/4/article/77967" },
      { nome: "Shopee Brasil, Central de Ajuda: O que é a taxa de resposta do chat (consulta em 2026)", url: "https://help.shopee.com.br/portal/4/article/129713" },
      { nome: "Shopee Brasil, Central de Ajuda: O que são produtos do exterior (consulta em 2026)", url: "https://help.shopee.com.br/portal/4/article/78028" }
    ],
    conteudo: `<p>A dúvida que mais chega antes de uma compra na Shopee é se dá para confiar na loja, principalmente quando o preço está bom demais. <strong>Sim, Loja Oficial da Shopee é confiável: é a loja da própria marca, com selo vermelho, e é a opção mais segura da plataforma. Loja indicada é um bom sinal; em loja comum, confira se o produto tem nota 4,5 ou mais, pelo menos 50 vendas e avaliações com foto que batem com o anúncio antes de pagar.</strong> Nota e vendas são a régua que usamos antes de enviar uma oferta ao grupo; abaixo está como conferir cada item.</p>

<h2>Como saber se uma loja ou um vendedor da Shopee é confiável?</h2>
<p>Olhe cinco coisas antes de pagar: a nota do produto, quantas unidades já foram vendidas, se a loja tem selo (Oficial ou Indicado), o que dizem as avaliações com foto e se o produto vem do Brasil ou do exterior. Nenhum desses sinais sozinho garante nada, mas juntos eles separam bem a loja séria da loja que apareceu ontem com preço bom demais.</p>
<p>No Tem Descontos, essa conferência não fica só no olho. Aplicamos uma régua fixa antes de mandar qualquer oferta da Shopee para o grupo, e é essa régua que vamos abrir aqui, item por item, para você usar nas suas compras também.</p>

<h2>Qual é a régua que o Tem Descontos usa na Shopee?</h2>
<p>A conferência consulta o produto direto na API oficial de afiliados da Shopee e só deixa a oferta passar se ela cumpre três condições:</p>
<table>
<thead><tr><th>Critério</th><th>Nossa regra</th><th>Por que existe</th></tr></thead>
<tbody>
<tr><td>Nota do produto</td><td>4,5 ou mais</td><td>Abaixo disso, a reclamação deixa de ser exceção</td></tr>
<tr><td>Vendas</td><td>50 ou mais</td><td>Nota alta com meia dúzia de vendas não prova nada</td></tr>
<tr><td>Produto de R$ 1.000 ou mais</td><td>Só de Loja Oficial ou Vendedor Indicado</td><td>Quanto maior o valor, maior o prejuízo se der errado</td></tr>
</tbody>
</table>
<p>Além disso, conferimos se o preço anunciado bate com o preço que a própria Shopee mostra e descartamos a oferta quando o link leva a um produto diferente do texto (por exemplo, o post fala em kit com 3 unidades e o link abre 1 unidade). Se você quer entender como pegamos o preço riscado inflado, o passo a passo está no guia <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a>.</p>
<p>Por que nota e vendas juntas? Como engenheiro, eu desconfio de número sem base. Um produto com nota 5,0 e 3 vendas pode ter 3 avaliações da família do vendedor. Um produto com nota 4,7 e 2 mil vendas tem uma média que já resistiu a muita gente diferente. O número de vendas é o tamanho da amostra; a nota só vale quando a amostra é grande.</p>

<h2>Loja Oficial da Shopee é confiável?</h2>
<p>Sim, é a opção mais segura dentro da Shopee. Loja Oficial é a loja da própria marca dentro da Shopee, marcada com um selo vermelho escrito Oficial na busca e na página da loja. A central de ajuda da Shopee descreve essas lojas como de grandes marcas, nacionais e internacionais, e a Shopee informa que os produtos vendidos ali são produtos oficiais das marcas.</p>
<p>Na prática, Loja Oficial é o lugar mais seguro para comprar eletrônico, eletrodoméstico e qualquer item em que falsificação é comum. Por isso a nossa regra: produto de R$ 1.000 para cima só sai no grupo se vier de Loja Oficial ou de Vendedor Indicado.</p>
<p>Dois cuidados que continuam valendo mesmo em Loja Oficial: confira se o selo aparece na página da loja, e não só no nome do anúncio, e chegue até ela pelo app ou pelo site da Shopee. Selo verdadeiro em link falso não protege ninguém.</p>

<h2>Loja indicada da Shopee é confiável?</h2>
<p>É um bom sinal, mas não uma garantia. Vendedor Indicado (a loja indicada) é um vendedor que a Shopee selecionou por entregar uma experiência de compra melhor, e ele aparece com um rótulo próprio na página do produto e na busca. Segundo a central de ajuda, para manter o selo a loja precisa sustentar boas avaliações, bom atendimento e envio rápido. A central de ajuda para compradores não informa a meta exata de cada indicador, então trate o selo como um bom sinal, não como garantia.</p>
<p>A diferença para a Loja Oficial: a oficial é a marca vendendo; a indicada é uma loja comum (pode ser revenda) que ganhou o selo pelo desempenho. As duas passam no nosso filtro para produtos caros. Loja sem selo nenhum só passa abaixo de R$ 1.000, e ainda assim com nota e vendas no mínimo exigido.</p>

<h2>Como funciona a Garantia Shopee?</h2>
<p>A Garantia Shopee segura o seu pagamento: o dinheiro não vai direto para o vendedor quando você paga. Pela central de ajuda e pelos Termos de Serviço da Shopee, o pagamento fica retido e só é liberado ao vendedor depois que você confirma o recebimento no app ou quando termina o prazo de autoconfirmação do sistema. Se o produto não chegou, veio errado ou com defeito, é nesse período que você pede devolução ou reembolso pelo app.</p>
<p>Três cuidados para a garantia funcionar a seu favor:</p>
<ul>
<li><strong>Pague sempre dentro do app.</strong> Vendedor que pede Pix por fora, depósito ou pagamento por link de outro site está tirando você da Garantia Shopee.</li>
<li><strong>Não confirme o recebimento antes de abrir a caixa.</strong> A própria Shopee orienta a nunca confirmar o recebimento de um produto que não foi entregue, mesmo que o vendedor prometa brinde ou vantagem em troca.</li>
<li><strong>Abra a disputa dentro do prazo.</strong> O prazo exato aparece no pedido, no app. Depois que o dinheiro foi liberado, a conversa fica mais difícil.</li>
</ul>
<p>Seus direitos de consumidor continuam valendo além da garantia da plataforma. Explicamos o prazo para desistir de uma compra online em <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento na compra online</a>.</p>

<h2>Como ler as avaliações sem cair em armadilha?</h2>
<p>Vá direto para as avaliações com foto ou vídeo. Na Shopee, só quem teve o pedido concluído consegue avaliar o produto, e pedidos cancelados, devolvidos ou reembolsados não podem ser avaliados, segundo a central de ajuda. Isso dá peso à avaliação, mas não impede avaliação genérica.</p>
<ul>
<li><strong>Foto do produto real:</strong> compare cor, tamanho e embalagem com as fotos do anúncio. Diferença grande é sinal de alerta.</li>
<li><strong>Avaliações de 1 e 2 estrelas:</strong> leia primeiro as piores. Se todas reclamam da mesma coisa (tamanho menor, peça faltando, não liga), acredite nelas.</li>
<li><strong>Variação certa:</strong> em anúncio com várias opções, veja se a avaliação é da variação que você vai comprar.</li>
<li><strong>Texto repetido:</strong> muitas avaliações curtas e iguais, sem foto, em poucos dias, merecem desconfiança.</li>
</ul>

<h2>O tempo de loja e o atendimento importam?</h2>
<p>Importam, porque histórico é a única coisa que não se compra rápido. Abra a página da loja e veja quantos produtos ela tem, quantas avaliações acumula e se há avaliações antigas além das recentes. A Shopee também mostra na página da loja a taxa de resposta do chat, calculada sobre as conversas que precisavam de resposta. Mande uma pergunta antes de comprar algo caro: loja que não responde antes da venda raramente responde depois.</p>

<h2>Produto internacional ou nacional: qual a diferença?</h2>
<p>Produto do exterior é enviado de outro país depois da compra, e a Shopee marca esses itens com a etiqueta Envio do exterior na página do produto. O prazo de entrega é bem maior que o de um vendedor brasileiro, o pedido passa pela alfândega e pode haver imposto de importação. Antes de comparar preço de produto nacional com importado, some o imposto: explicamos a conta em <a href="/blog/taxa-de-importacao-compra-internacional">taxa de importação na compra internacional</a>.</p>
<p>Importado não é sinônimo de golpe. Mas para presente com data marcada ou produto que você precisa logo, o vendedor nacional costuma ser a escolha mais segura.</p>

<h2>Sinais bons x sinais de alerta</h2>
<table>
<thead><tr><th>Sinal bom</th><th>Sinal de alerta</th></tr></thead>
<tbody>
<tr><td>Nota 4,5 ou mais com dezenas ou centenas de vendas</td><td>Nota 5,0 com poucas vendas</td></tr>
<tr><td>Selo Oficial ou Vendedor Indicado em produto caro</td><td>Produto caro em loja nova, sem selo</td></tr>
<tr><td>Avaliações com foto parecida com o anúncio</td><td>Avaliações sem foto, curtas e repetidas</td></tr>
<tr><td>Pagamento dentro do app</td><td>Pedido de Pix, depósito ou link fora da Shopee</td></tr>
<tr><td>Chat responde a pergunta objetiva</td><td>Loja não responde ou empurra para o WhatsApp</td></tr>
<tr><td>Preço abaixo do normal, mas coerente com a categoria</td><td>Preço de marca famosa muito abaixo de qualquer outra loja</td></tr>
<tr><td>Envio nacional quando você tem pressa</td><td>Envio do exterior sem você ter percebido</td></tr>
</tbody>
</table>

<h2>E se o link da oferta for falso?</h2>
<p>Link falso é outro problema, anterior à loja: antes de olhar nota e selo, confira se o endereço abre o app ou o site oficial da Shopee, e veja como reconhecer golpe de link em <a href="/guias/grupo-de-ofertas-no-whatsapp-e-seguro">grupo de ofertas no WhatsApp é seguro?</a>. Se a oferta estiver em um site fora da Shopee, as checagens são outras: <a href="/blog/como-saber-se-um-site-e-confiavel">como saber se um site de compras é confiável</a>. No Tem Descontos o link vai sempre para a loja oficial, nunca para site intermediário, e ninguém do grupo pede dado, Pix ou código no privado.</p>

<h2>Checklist rápido antes de pagar</h2>
<ol>
<li>O link abriu a Shopee de verdade?</li>
<li>Nota 4,5 ou mais e pelo menos 50 vendas?</li>
<li>Se custa R$ 1.000 ou mais, a loja é Oficial ou Indicada?</li>
<li>As avaliações com foto mostram o mesmo produto do anúncio?</li>
<li>O produto é nacional ou tem a etiqueta Envio do exterior?</li>
<li>O pagamento vai ser feito dentro do app?</li>
<li>O cupom que você quer usar vale para essa loja? (veja <a href="/blog/cupom-shopee-e-mercado-livre-como-usar">como usar cupom da Shopee e do Mercado Livre</a>)</li>
</ol>
<p>Se a resposta for sim para tudo, a chance de dor de cabeça cai muito. Se algum item falhar, não é proibido comprar, mas é exatamente o tipo de oferta que deixamos de fora.</p>`,
  },
  {
    slug: "cupom-shopee-e-mercado-livre-como-usar",
    titulo: "Cupom da Shopee e do Mercado Livre: como usar e por que às vezes não funciona",
    metaTitle: "Cupom não funciona na Shopee ou no Mercado Livre? 6 motivos",
    metaDescription: "Na Shopee dá para somar 1 cupom de vendedor, 1 de frete grátis e 1 de desconto. Veja os 6 motivos de cupom indisponível e onde ficam os cupons do Mercado Livre.",
    resumo: "Tipos de cupom da Shopee e do Mercado Livre, onde resgatar, como aplicar no carrinho e os motivos oficiais para aparecer cupom indisponível.",
    resumoRapido: [
      "Shopee: resgate em Eu > Meus Cupons ou na página da loja; dá para usar 1 cupom de vendedor, 1 de frete grátis e 1 de desconto por compra.",
      "Mercado Livre: os cupons ficam na página de Cupons e em Meus cupons; o desconto entra na finalização da compra.",
      "Cupom falha por valor mínimo, produto ou categoria fora da regra, validade, cota esgotada ou regra de novo usuário.",
      "Cupom pessoal de outro canal não é para você: no Tem Descontos esse tipo de oferta é descartado."
    ],
    dataPublicacao: "2026-10-18",
    revisadoEm: "outubro de 2026",
    dataRevisao: "2026-12-21",
    tags: ["cupom shopee", "cupom mercado livre", "cupom indisponível", "moedas shopee", "cupom primeira compra"],
    servico: "cupom-da-amazon-como-usar",
    categoria: "ofertas-e-cupons",
    imagem: "/blog/cupom-shopee-e-mercado-livre-como-usar.webp",
    faq: [
      { q: "Por que o cupom da Shopee não funciona?", a: "Na maioria das vezes o pedido não cumpre uma condição do cupom: valor mínimo, produto ou categoria, forma de pagamento ou envio, validade ou cota de uso. As condições ficam no regulamento (T&C) de cada cupom, em Eu > Meus Cupons." },
      { q: "Posso usar mais de um cupom na Shopee?", a: "Sim, até um de cada tipo: segundo a central de ajuda, no máximo 1 cupom de vendedor, 1 cupom de frete grátis e 1 cupom de desconto da Shopee por finalização de compra." },
      { q: "Onde ficam os cupons do Mercado Livre?", a: "Na página de Cupons do Mercado Livre (mercadolivre.com.br/cupons) e, depois de ativados, em Meus cupons. Alguns aparecem direto no anúncio do produto." },
      { q: "Quem pode usar cupom de primeira compra na Shopee?", a: "Só quem nunca concluiu uma transação na Shopee, segundo a central de ajuda. Compra de crédito de jogo ou produto digital também conta como transação." },
      { q: "Cupom de influenciador ou de afiliado serve para qualquer pessoa?", a: "Depende do regulamento. Cupom nominal de afiliado na Shopee é de uso do afiliado que o recebeu e dos seguidores dele, conforme os termos do programa, e pode ter cota pequena." }
    ],
    fontes: [
      { nome: "Shopee Brasil, Central de Ajuda: Quais cupons de desconto existem (consulta em 2026)", url: "https://help.shopee.com.br/portal/4/article/76177" },
      { nome: "Shopee Brasil, Central de Ajuda: Como aplicar os cupons na finalização da compra (consulta em 21/12/2026)", url: "https://help.shopee.com.br/portal/4/article/77971" },
      { nome: "Shopee Brasil, Central de Ajuda: Onde posso encontrar os cupons (consulta em 2026)", url: "https://help.shopee.com.br/portal/4/article/76217" },
      { nome: "Shopee Brasil, Central de Ajuda: Como faço para usar um código de cupom (consulta em 2026)", url: "https://help.shopee.com.br/portal/4/article/76206" },
      { nome: "Shopee Brasil, Central de Ajuda: Por que meu código promocional não está funcionando (consulta em 2026)", url: "https://help.shopee.com.br/portal/4/article/76380" },
      { nome: "Shopee Brasil, Central de Ajuda: Por que não consigo usar um cupom de desconto (consulta em 2026)", url: "https://help.shopee.com.br/portal/4/article/76296" },
      { nome: "Shopee Brasil, Central de Ajuda: Por que as promoções não são aplicáveis a certas categorias (consulta em 2026)", url: "https://help.shopee.com.br/portal/4/article/88986" },
      { nome: "Shopee Brasil, Central de Ajuda: Cupom de frete grátis abaixo do valor mínimo (consulta em 2026)", url: "https://help.shopee.com.br/portal/4/article/76298" },
      { nome: "Shopee Brasil, Central de Ajuda: Benefícios para novos usuários (consulta em 2026)", url: "https://help.shopee.com.br/portal/4/article/76186" },
      { nome: "Shopee Brasil, Central de Ajuda: Onde posso usar minhas Moedas Shopee (consulta em 2026)", url: "https://help.shopee.com.br/portal/4/article/76434" },
      { nome: "Shopee Brasil, Programa de Afiliados: Termos e Condições (consulta em 2026)", url: "https://help.shopee.com.br/portal/10/article/124094" },
      { nome: "Mercado Livre, Blog: como encontrar cupons, descontos e ofertas (consulta em 2026)", url: "https://www.mercadolivre.com.br/blog/mercado-livre-como-encontrar-cupons-descontos-e-ofertas" },
      { nome: "Mercado Livre, página Cupons todos os dias (consulta em 2026)", url: "https://www.mercadolivre.com.br/l/cupons-todos-os-dias" },
      { nome: "Mercado Livre, Blog: milhares de cupons para você economizar (consulta em 2026)", url: "https://www.mercadolivre.com.br/blog/milhares-de-cupons-para-voce-economizar-no-mercado-livre" },
      { nome: "Mercado Livre, página Conheça seus benefícios (consulta em 2026)", url: "https://www.mercadolivre.com.br/l/conheca-seus-beneficios" }
    ],
    conteudo: `<p>O cupom estava lá quando você montou o carrinho. Na hora de pagar, aparece "cupom indisponível" e o desconto some. Antes de culpar o aplicativo, vale saber que quase nunca é erro. <strong>O cupom deixa de entrar quando o pedido não cumpre uma regra dele: valor mínimo, produto ou categoria fora da campanha, forma de pagamento ou envio, validade ou cota esgotada, cupom só para primeira compra ou conta sem verificação. Na Shopee, dá para usar no máximo 1 cupom de vendedor, 1 de frete grátis e 1 de desconto por compra.</strong> Abaixo, onde pegar cada cupom na Shopee e no Mercado Livre, como aplicar e o que cada motivo quer dizer.</p>

<h2>Por que o cupom às vezes não funciona?</h2>
<p>Quase sempre porque o seu carrinho não cumpre alguma condição do cupom: valor mínimo, produto ou categoria participante, forma de pagamento, validade ou quantidade disponível. Cupom não é desconto livre; cada um tem um regulamento próprio, e o sistema da loja só aplica quando tudo bate. A boa notícia é que dá para descobrir qual regra falhou em menos de um minuto, desde que você saiba onde olhar.</p>
<p>Este texto cobre Shopee e Mercado Livre. Cupom da Amazon tem lógica própria (cupom de clicar na página, código promocional e outros), e está explicado no guia <a href="/guias/cupom-da-amazon-como-usar">cupom da Amazon: como usar</a>.</p>

<h2>Quais tipos de cupom existem na Shopee?</h2>
<p>A Shopee separa os cupons em dois grandes grupos: os da plataforma (pagos pela Shopee) e os do vendedor (pagos pela loja). Na prática, você vai encontrar quatro coisas:</p>
<ul>
<li><strong>Cupom de desconto da Shopee:</strong> vale em produtos de várias lojas, pode dar valor fixo, porcentagem ou reembolso em moedas.</li>
<li><strong>Cupom da loja (de vendedor):</strong> criado pelo vendedor e válido só nos produtos dele. Fica na página da loja; o Cupom de Seguidor é uma variação que a loja dá para quem a segue.</li>
<li><strong>Cupom de frete grátis:</strong> abate o frete em pedidos acima de um valor mínimo.</li>
<li><strong>Moedas Shopee:</strong> não são cupom, mas funcionam como desconto. Você ativa a opção de resgatar moedas no carrinho ou na finalização da compra.</li>
</ul>
<p>Segundo a central de ajuda, você pode usar <strong>no máximo 1 cupom de vendedor, 1 cupom de frete grátis e 1 cupom de desconto</strong> em cada finalização de compra. Ou seja, dá para empilhar tipos diferentes, mas não dois do mesmo tipo.</p>

<h2>Onde resgatar cupom na Shopee?</h2>
<p>Os cupons resgatados ficam em <strong>Eu > Meus Cupons</strong>. Para pegar novos, a central de ajuda indica a seção de cupons na página inicial do app (Cupons Diários, botão Eu Quero), a página do produto (quando há indicação de cupom) e a página inicial da loja, onde aparecem o cupom da loja e o Cupom de Seguidor. Na hora de pagar, toque em Cupom de desconto no checkout e escolha os cupons que quer aplicar. O cupom da loja costuma entrar sozinho no carrinho quando as condições são atendidas.</p>
<p>Para ver o regulamento de um cupom, abra Meus Cupons e toque no T&amp;C. É ali que estão o valor mínimo, os produtos participantes e a validade.</p>

<h2>Quais tipos de cupom existem no Mercado Livre?</h2>
<p>No Mercado Livre os cupons aparecem de três formas, segundo as páginas oficiais da loja:</p>
<ul>
<li><strong>Cupom de ativação:</strong> você entra na página de Cupons ou no produto com o selo Cupom, toca em Aplicar e finaliza a compra.</li>
<li><strong>Cupom com código:</strong> você digita o código no campo Inserir código do cupom, na parte de cima da página de Cupons, ou antes de finalizar, nos detalhes do carrinho ou no resumo da compra.</li>
<li><strong>Cupom no anúncio:</strong> alguns aparecem direto no anúncio do produto participante e entram na finalização.</li>
</ul>
<p>A página oficial fica em mercadolivre.com.br/cupons, com os cupons ativos depois que você faz login, e os que você já ativou ficam em Meus cupons. O desconto só aparece na finalização da compra, não no preço do anúncio. Frete grátis da primeira compra é um benefício separado, que vale para quem nunca comprou no Mercado Livre e só em produtos com a etiqueta correspondente.</p>
<p>Os códigos do Mercado Livre divulgados hoje, com a compra mínima e o limite de cada um, ficam na página <a href="/cupons/mercado-livre">cupons do Mercado Livre de hoje</a>, que se atualiza a cada 30 minutos.</p>

<h2>Shopee x Mercado Livre: como os cupons se comparam?</h2>
<table>
<thead><tr><th>Ponto</th><th>Shopee</th><th>Mercado Livre</th></tr></thead>
<tbody>
<tr><td>Onde resgatar</td><td>Página inicial (Cupons Diários), página da loja, página do produto</td><td>Página de Cupons e anúncio com selo Cupom</td></tr>
<tr><td>Onde ficam os resgatados</td><td>Eu > Meus Cupons</td><td>Meus cupons</td></tr>
<tr><td>Cupom de quem vende</td><td>Sim, cupom da loja e Cupom de Seguidor</td><td>Varia; quando há, aparece no anúncio ou na página de Cupons</td></tr>
<tr><td>Quantos cupons por compra</td><td>1 de vendedor + 1 de frete grátis + 1 de desconto</td><td>Em campanhas como Cupons todos os dias, 1 cupom por carrinho</td></tr>
<tr><td>Limite por pessoa</td><td>Cada cupom pode ser usado uma vez</td><td>Em campanhas como Cupons todos os dias, 1 uso por CPF</td></tr>
<tr><td>Valor mínimo</td><td>Varia por cupom, está no T&amp;C</td><td>Varia por cupom, está nas condições</td></tr>
<tr><td>Desconto extra além do cupom</td><td>Moedas Shopee no checkout</td><td>Varia por campanha</td></tr>
<tr><td>Primeira compra</td><td>Presente de boas-vindas para quem nunca comprou</td><td>Benefícios para novos compradores, conforme campanha</td></tr>
</tbody>
</table>

<h2>Por que aparece cupom indisponível?</h2>
<p>A resposta está quase sempre no regulamento. Estes são os motivos que as próprias lojas confirmam nas páginas de ajuda:</p>
<h3>O pedido não chegou ao valor mínimo</h3>
<p>Na Shopee, o valor que conta é o final, já com os outros descontos aplicados no checkout. Se o cupom da loja derrubou o total para baixo do mínimo do cupom de frete grátis, o frete grátis cai. No Mercado Livre, a compra também precisa atingir o mínimo exigido no cupom.</p>
<h3>O produto ou a categoria não participa</h3>
<p>Algumas categorias na Shopee ficam fora de promoções por restrição legal. Esses produtos não entram no cálculo do desconto nem do valor mínimo dos cupons (a exceção, segundo a Shopee, é o cupom de frete grátis), e um pedido só com eles não aceita cupom. No Mercado Livre, alguns vendedores e marcas não participam de determinadas campanhas de cupom.</p>
<h3>Forma de pagamento ou envio diferente da regra</h3>
<p>A Shopee lista tipo de produto, opção de pagamento ou envio e gasto mínimo entre os critérios que precisam ser cumpridos. Se o cupom é para um meio de pagamento específico, trocar o meio derruba o cupom.</p>
<h3>Cupom vencido, esgotado ou já usado</h3>
<p>Cupom tem validade e cota. Na Shopee, o código pode ter expirado, ter atingido o limite de usos ou já ter sido usado numa compra concluída. Se o cupom falhou numa tentativa de pagamento, a central de ajuda recomenda tentar de novo depois de 15 minutos.</p>
<h3>Cupom de novo usuário em conta antiga</h3>
<p>Cupom de primeira compra na Shopee é só para quem nunca concluiu uma transação na plataforma, e compra de crédito de jogo ou produto digital também conta. Também só dá para resgatar um benefício de novo usuário.</p>
<h3>Conta sem verificação</h3>
<p>A Shopee informa que o uso de cupom de desconto exige a conta verificada.</p>
<p>Se o código é válido, as regras batem e mesmo assim não entra, o caminho é o atendimento da própria plataforma: na Shopee, o chat do Atendimento ao Cliente no app; no Mercado Livre, a Ajuda do app.</p>

<h2>Cupom exclusivo de afiliado x cupom geral: qual é a diferença?</h2>
<p>Cupom geral é para qualquer cliente que cumpra a regra. Cupom exclusivo (ou nominal) é entregue a um afiliado ou influenciador para os seguidores dele, e costuma ter cota pequena. Nos termos do Programa de Afiliados da Shopee, o cupom nominal é de uso do afiliado que o recebeu, que pode compartilhá-lo com os próprios seguidores.</p>
<p>É por isso que, no Tem Descontos, descartamos oferta que depende de cupom pessoal de outro canal: se o preço só existe com o cupom de outra pessoa, a chance de você chegar e ver cupom indisponível é alta. Também conferimos o preço na própria loja antes de postar; se o preço anunciado está mais de 3% abaixo do preço da loja e não há cupom válido que explique, a oferta não sai.</p>
<p>E se você ficou com dúvida se comprar por link de oferta muda o preço, explicamos em <a href="/blog/link-de-afiliado-o-preco-muda">link de afiliado: o preço muda?</a>.</p>

<h2>Como não perder o cupom na hora de pagar</h2>
<ol>
<li>Resgate antes de ir para o carrinho e confira se ele está em Meus Cupons.</li>
<li>Leia o T&amp;C ou as condições: valor mínimo, produtos, pagamento e validade.</li>
<li>Monte o carrinho pensando no mínimo do cupom que vale mais.</li>
<li>No checkout, confira se o desconto apareceu antes de tocar em pagar.</li>
<li>Desconfie de preço que só existe com cupom que ninguém consegue usar: o preço riscado e o cupom precisam fazer sentido juntos, como mostramos em <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a>.</li>
<li>Cupom de valor alto em loja desconhecida não salva compra ruim. Antes, confira <a href="/blog/como-saber-se-loja-da-shopee-e-confiavel">se a loja da Shopee é confiável</a>.</li>
</ol>`,
  },
{
    slug: "compra-garantida-mercado-livre",
    titulo: "Compra Garantida do Mercado Livre: como funciona e como pedir o dinheiro de volta",
    metaTitle: "Compra Garantida Mercado Livre: prazos e como reclamar",
    metaDescription: "Na Compra Garantida do Mercado Livre, são 28 dias da compra se não chegar e até 30 do recebimento se vier com problema. Veja o que cobre e como reclamar.",
    resumo: "O que a Compra Garantida do Mercado Livre cobre, quais são os prazos oficiais e o passo a passo para abrir a reclamação e pedir o dinheiro de volta.",
    resumoRapido: [
      "Produto que não chegou: o Mercado Livre informa prazo de 28 dias a partir da data da compra para reclamar.",
      "Arrependimento ou problema no produto: prazo de até 30 dias a partir do recebimento, dependendo do motivo.",
      "A reclamação é aberta dentro da própria compra; se o vendedor não resolver, o Mercado Livre pode intervir.",
      "Compra combinada fora do site (Pix direto ao vendedor no WhatsApp) não tem essa proteção."
    ],
    dataPublicacao: "2026-10-18",
    revisadoEm: "outubro de 2026",
    dataRevisao: "2026-10-19",
    tags: ["compra garantida mercado livre", "como pedir reembolso no mercado livre", "produto não chegou mercado livre", "reclamação mercado livre", "mediação mercado livre"],
    servico: "grupo-de-ofertas-no-whatsapp-e-seguro",
    categoria: "garantias-das-lojas",
    imagem: "/blog/compra-garantida-mercado-livre.webp",
    faq: [
      { q: "Qual o prazo da Compra Garantida do Mercado Livre?", a: "Segundo a página oficial do programa, são 28 dias a partir da data da compra quando o produto não chega, e até 30 dias a partir do recebimento em caso de arrependimento ou problema no produto, dependendo do motivo." },
      { q: "Como pedir o dinheiro de volta no Mercado Livre?", a: "Abra a compra em Minhas compras, escolha a opção de problema com o pedido e descreva o que aconteceu. Se o vendedor não resolver, peça para o Mercado Livre intervir na reclamação." },
      { q: "A Compra Garantida vale se eu paguei o vendedor por Pix no WhatsApp?", a: "Não. O Mercado Livre condiciona a proteção a transações feitas totalmente dentro da plataforma. Pagamento combinado por fora fica sem essa cobertura." },
      { q: "Preciso pagar ou ativar a Compra Garantida?", a: "Não há nada para ativar: a proteção acompanha a compra feita e paga dentro do Mercado Livre, dentro das condições e prazos do programa." }
    ],
    fontes: [
      { nome: "Mercado Livre, página oficial Compra Garantida (consultada em 2026)", url: "https://www.mercadolivre.com.br/compra-garantida" },
      { nome: "Mercado Livre, Compra Garantida, página institucional (consultada em 2026)", url: "https://www.mercadolivre.com.br/institucional/nos-fazemos/compra-garantida" },
      { nome: "Mercado Livre, Central de ajuda: como funciona a devolução (consultada em 2026)", url: "https://www.mercadolivre.com.br/ajuda/devolucoes-expressas_3448" }
    ],
    conteudo: `<h2>O que é a Compra Garantida do Mercado Livre?</h2><p>A Compra Garantida é o programa de proteção do Mercado Livre que devolve o seu dinheiro quando a compra dá errado: o produto não chega, chega com problema ou é diferente do anunciado. Ela vem junto com a compra feita e paga dentro do site ou do app, dentro das condições do programa.</p><p>O ponto que mais confunde quem compra pela primeira vez é este: o Mercado Livre é um marketplace. Boa parte dos produtos é vendida por lojas e pessoas que anunciam lá dentro, e não pelo próprio Mercado Livre. A Compra Garantida existe justamente para que você não dependa só da boa vontade de quem vendeu. Se o vendedor some ou não resolve, a plataforma entra no meio.</p><h2>Quais são os prazos da Compra Garantida?</h2><p>A página oficial do programa informa dois prazos principais, e eles contam a partir de datas diferentes:</p><ul><li><strong>Produto que não chegou:</strong> 28 dias a partir da <strong>data da compra</strong>.</li><li><strong>Arrependimento ou produto com problema:</strong> até 30 dias a partir do <strong>recebimento</strong>, dependendo do motivo.</li></ul><p>O próprio Mercado Livre avisa que as condições de cobertura variam conforme o tipo de produto. Na prática, isso significa que a regra que vale é a que aparece na tela da sua compra. Antes de deixar o prazo correr, abra o pedido e confira o que está escrito ali. Como engenheiro, eu desconfio de número sem conta: marque no calendário o dia da compra e o dia em que o produto chegou, porque é a partir deles que os prazos andam.</p><p>Se a sua dúvida é sobre o direito de desistir da compra pela lei, e não pela regra da loja, nós explicamos à parte no post sobre <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento na compra online</a>.</p><h2>O que a Compra Garantida cobre?</h2><p>Pelo que o Mercado Livre descreve no programa, a proteção cobre três tipos de situação:</p><ol><li><strong>Não entrega:</strong> você pagou e o produto não chegou dentro do prazo.</li><li><strong>Problema no produto:</strong> chegou quebrado, com defeito, diferente do anúncio ou incompleto.</li><li><strong>Arrependimento:</strong> você desistiu e quer devolver, dentro das condições do produto.</li></ol><p>Para produto com defeito que aparece depois de um tempo de uso, as regras de garantia do fabricante e da lei também entram na conta. Nós detalhamos esse caminho no post <a href="/blog/produto-com-defeito-comprado-online">produto com defeito comprado online</a>.</p><h2>O que a Compra Garantida não cobre?</h2><p>A regra de ouro: a proteção vale para transações feitas <strong>totalmente dentro da plataforma</strong>. A página institucional do programa fala em proteção desde que a compra seja feita dentro do Mercado Livre, usando Mercado Envios e Mercado Pago.</p><p>Isso deixa de fora um golpe bem comum. O vendedor (ou alguém se passando por ele) chama você no WhatsApp, oferece um "desconto para pagar por fora", manda uma chave Pix e pronto: o dinheiro saiu do sistema que protege você. Se o produto não chegar, não existe compra no Mercado Livre para reclamar. O mesmo vale para links que imitam o site, mas levam para outro endereço. Nós explicamos como reconhecer esse tipo de abordagem no guia <a href="/guias/grupo-de-ofertas-no-whatsapp-e-seguro">grupo de ofertas no WhatsApp é seguro?</a>.</p><h2>Como abrir a reclamação e pedir o dinheiro de volta?</h2><p>A reclamação é aberta dentro da própria compra, pelo app ou pelo site. O caminho costuma ser este:</p><ol><li>Entre em <strong>Minhas compras</strong> e abra o pedido com problema.</li><li>Escolha a opção de ajuda com a compra e selecione o motivo (não chegou, chegou com defeito, é diferente do anúncio, me arrependi).</li><li>Descreva o que aconteceu de forma objetiva e anexe fotos do produto e da embalagem quando o problema for físico.</li><li>Acompanhe a conversa com o vendedor dentro da reclamação. Responda por ali, e não por WhatsApp ou e-mail.</li><li>Se o vendedor não resolver, peça para o Mercado Livre intervir (é a mediação).</li></ol><p>O nome exato dos botões muda de tempos em tempos, mas a lógica é sempre a mesma: tudo fica registrado dentro do pedido. Isso é o que dá força à sua reclamação.</p><h2>Como funciona a mediação do Mercado Livre?</h2><p>A mediação é quando o Mercado Livre entra na reclamação para decidir o caso. Segundo a página institucional do programa, se o vendedor não resolver, a equipe da Compra Garantida intervém para devolver o seu dinheiro. Até lá, vale a conversa direta com o vendedor dentro da reclamação, porque muitas vezes ele mesmo oferece troca, reenvio ou reembolso.</p><p>Três cuidados ajudam muito na mediação:</p><ul><li><strong>Prova:</strong> foto do produto, da etiqueta e da caixa, print do anúncio original.</li><li><strong>Tudo pelo chat do pedido:</strong> acordo feito por fora não aparece para quem vai analisar.</li><li><strong>Não descarte o produto</strong> antes do fim do caso, porque pode ser pedida a devolução.</li></ul><h2>Quanto tempo demora para o dinheiro voltar?</h2><p>Depende do meio de pagamento. O Mercado Livre informa que o reembolso segue o caminho do pagamento: o que foi pago com saldo volta para a conta do Mercado Pago, e o que foi pago no cartão de crédito aparece como estorno na fatura, conforme a data de fechamento. Como o prazo do banco não é igual para todo mundo, a resposta honesta é: varia. Acompanhe pela própria reclamação, que mostra quando o reembolso foi liberado.</p><h2>Situação x o que fazer</h2><table><thead><tr><th>Situação</th><th>O que fazer</th><th>Prazo informado pelo Mercado Livre</th></tr></thead><tbody><tr><td>Paguei e o produto não chegou</td><td>Abrir reclamação em Minhas compras, motivo "não recebi"</td><td>28 dias a partir da data da compra</td></tr><tr><td>Chegou com defeito ou quebrado</td><td>Abrir reclamação com fotos do produto e da embalagem</td><td>Até 30 dias a partir do recebimento, conforme o motivo</td></tr><tr><td>Chegou diferente do anúncio (cor, modelo, quantidade)</td><td>Abrir reclamação com print do anúncio e foto do que chegou</td><td>Até 30 dias a partir do recebimento, conforme o motivo</td></tr><tr><td>Me arrependi da compra</td><td>Pedir devolução pela própria compra</td><td>Até 30 dias a partir do recebimento, conforme o motivo e o produto</td></tr><tr><td>O vendedor não resolve</td><td>Pedir que o Mercado Livre intervenha na reclamação (mediação)</td><td>Dentro da reclamação já aberta</td></tr><tr><td>Paguei o vendedor por Pix ou link fora do site</td><td>Não há Compra Garantida; fale com seu banco na hora e registre boletim de ocorrência</td><td>Não se aplica</td></tr></tbody></table><h2>Como o Tem Descontos ajuda você a comprar com essa proteção?</h2><p>A forma mais simples de garantir a Compra Garantida é fechar a compra dentro do Mercado Livre. Por isso, no Tem Descontos, o link de cada oferta leva sempre para a loja oficial, nunca para site intermediário, e o grupo não pede dado, Pix ou código no privado. Se alguém chamar você em nome do grupo pedindo pagamento por fora, não é o Tem Descontos.</p><p>Também conferimos a oferta antes de postar. Para produto de catálogo do Mercado Livre (aqueles com endereço /p/MLB...), consultamos o preço na API do próprio Mercado Livre. Quando a oferta não pode ser conferida, ela só sai se tiver até 30 minutos. E se o link leva a um produto diferente do texto, por exemplo um kit com 3 unidades anunciado como 1, a oferta é descartada. Para checar um preço por conta própria, veja o guia <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a>. Quer usar cupom junto? O passo a passo está em <a href="/blog/cupom-shopee-e-mercado-livre-como-usar">cupom da Shopee e do Mercado Livre</a>.</p><h2>E na Amazon, funciona igual?</h2><p>Não exatamente. A Amazon tem um programa parecido para produtos de vendedores parceiros, com regras e prazos próprios. Explicamos tudo em <a href="/blog/garantia-de-a-a-z-amazon">Garantia de A a Z da Amazon: quando vale e como acionar</a>.</p>`,
  },
  {
    slug: "garantia-de-a-a-z-amazon",
    titulo: "Garantia de A a Z da Amazon: quando vale e como acionar",
    metaTitle: "Garantia de A a Z da Amazon: como acionar e quando vale",
    metaDescription: "Você tem 90 dias após a data máxima de entrega para pedir a Garantia de A a Z da Amazon. Veja quando ela vale, o que cobre e o passo a passo para acionar.",
    resumo: "Quando a Garantia de A a Z da Amazon protege a sua compra de vendedor parceiro, quais são os prazos oficiais e como pedir o reembolso ou recorrer.",
    resumoRapido: [
      "A Garantia de A a Z protege compras de produtos vendidos e enviados por vendedores parceiros da Amazon.",
      "O pedido de reembolso deve ser feito em até 90 dias após a data máxima estimada de entrega.",
      "Em geral, primeiro você fala com o vendedor; sem solução em 48 horas, pode acionar a garantia.",
      "Contestar a cobrança no banco ou no cartão tira a elegibilidade da Garantia de A a Z."
    ],
    dataPublicacao: "2026-10-18",
    revisadoEm: "outubro de 2026",
    dataRevisao: "2026-10-19",
    tags: ["garantia de a a z amazon", "como acionar garantia amazon", "reembolso amazon vendedor parceiro", "produto não chegou amazon", "recorrer garantia de a a z"],
    servico: "grupo-de-ofertas-no-whatsapp-e-seguro",
    categoria: "garantias-das-lojas",
    imagem: "/blog/garantia-de-a-a-z-amazon.webp",
    faq: [
      { q: "Qual o prazo para pedir a Garantia de A a Z da Amazon?", a: "São 90 dias após a data máxima estimada de entrega, segundo a central de ajuda da Amazon Brasil." },
      { q: "A Garantia de A a Z vale para produto vendido pela própria Amazon?", a: "A garantia foi feita para produtos vendidos e enviados por vendedores parceiros. Quando quem vende é a Amazon, o problema é tratado pela política de devolução e pelo atendimento da própria Amazon." },
      { q: "Preciso falar com o vendedor antes de acionar a Garantia de A a Z?", a: "Na maioria dos casos, sim. A Amazon pode pedir que você contate o vendedor e aguarde 48 horas pela resposta antes de considerar o pedido elegível." },
      { q: "Meu pedido de Garantia de A a Z foi negado. Dá para recorrer?", a: "Dá para recorrer se você tiver informações novas: o pedido é feito em até 30 dias corridos após a decisão, pela página Seus pedidos." },
      { q: "Se eu contestar no cartão, ainda tenho a Garantia de A a Z?", a: "Quem contesta no cartão perde a Garantia de A a Z: a Amazon informa que quem contesta a cobrança com o emissor do cartão ou o banco deixa de ser elegível." }
    ],
    fontes: [
      { nome: "Amazon.com.br, Central de ajuda: Garantia de A a Z (consultada em 2026)", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=GQ37ZCNECJKTFYQV" },
      { nome: "Amazon.com.br, Central de ajuda: Solicitar um reembolso da Garantia de A a Z (consultada em 2026)", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=GSZAYH7K2C2NVNC9" },
      { nome: "Amazon.com.br, Central de ajuda: Recorrer de um reembolso negado da Garantia de A a Z (consultada em 2026)", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=G9VEMT3X4FQET5DH" },
      { nome: "Amazon.com.br, Central de ajuda: Entrar em contato com um vendedor parceiro (consultada em 2026)", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=GLC8ZMBWMBTR6QZZ" },
      { nome: "Amazon.com.br, Central de ajuda: Política de devolução da Amazon (consultada em 2026)", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=GKM69DUUYKQWKWX7" }
    ],
    conteudo: `<h2>O que é a Garantia de A a Z da Amazon?</h2><p>A Garantia de A a Z é a proteção da Amazon para quem compra de <strong>vendedores parceiros</strong>, as lojas que vendem dentro da Amazon. Segundo a central de ajuda da Amazon Brasil, ela protege a compra de produtos vendidos e enviados por um vendedor parceiro, e cobre tanto a entrega no prazo quanto a condição do produto.</p><p>Na prática, ela resolve o medo mais comum de quem compra de uma loja desconhecida dentro da Amazon: "e se o vendedor sumir?". Se o vendedor não resolve, a Amazon pode analisar o caso e devolver o dinheiro.</p><h2>Vendido pela Amazon ou por vendedor parceiro: qual a diferença?</h2><p>A diferença está em quem aparece como vendedor na página do produto, logo perto do botão de compra. Há dois cenários principais:</p><ul><li><strong>Vendido pela Amazon:</strong> a própria Amazon é a loja. Problema de entrega, defeito ou devolução é tratado direto com o atendimento da Amazon, pela <a href="https://www.amazon.com.br/gp/help/customer/display.html?nodeId=GKM69DUUYKQWKWX7" rel="noopener">política de devolução da Amazon</a>.</li><li><strong>Vendido por vendedor parceiro:</strong> outra empresa é a loja. Primeiro você fala com ela; se não houver solução, entra a Garantia de A a Z.</li></ul><p>Por isso, antes de comprar, vale olhar o nome do vendedor. Não é motivo para desconfiar de todo vendedor parceiro, mas é o que define qual caminho você vai seguir se der problema.</p><h2>Quando a Garantia de A a Z vale?</h2><p>A central de ajuda da Amazon lista os casos em que o pedido pode ser elegível. Os principais são:</p><ol><li><strong>O pacote não chegou:</strong> passaram três dias da última data estimada de entrega, ou o rastreamento mostra entrega (o que ocorrer primeiro), e você falou com o vendedor há mais de 48 horas sem resposta ou sem solução.</li><li><strong>O produto chegou danificado, com defeito ou diferente da descrição.</strong></li><li><strong>Problemas com a devolução:</strong> você pediu a devolução ao vendedor e ele não respondeu em até dois dias úteis.</li></ol><p>E há uma regra que pega muita gente: se você contestar a cobrança com o emissor do cartão ou com o banco, deixa de ser elegível para a Garantia de A a Z. Ou seja, escolha um caminho. Se o pedido está dentro das regras, acionar a garantia pela Amazon costuma ser o caminho mais direto.</p><h2>Qual é o prazo para acionar?</h2><p>O prazo oficial é de <strong>90 dias após a data máxima estimada de entrega</strong>. Não é a data em que você comprou, nem a data em que o produto chegou: é a data mais tardia da estimativa de entrega que aparece no pedido. Anote essa data quando a compra for importante. Como engenheiro, eu desconfio de número sem conta, e prazo contado da data errada é o jeito mais comum de perder um direito.</p><p>Se você quer saber o que a lei garante para desistir de uma compra online, independente da regra da Amazon, explicamos no post sobre <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento</a>. E para defeito que aparece depois de um tempo de uso, veja <a href="/blog/produto-com-defeito-comprado-online">produto com defeito comprado online</a>.</p><h2>Como acionar a Garantia de A a Z, passo a passo?</h2><p>O caminho começa pelo vendedor e termina na Amazon, se precisar:</p><ol><li><strong>Fale com o vendedor</strong> pela própria Amazon: em <strong>Seus pedidos</strong>, abra o pedido e use a opção de contato com o vendedor. A Amazon pode pedir que você aguarde 48 horas pela resposta antes de aceitar o pedido de garantia.</li><li><strong>Sem solução, peça o reembolso:</strong> em Seus pedidos, localize o pedido, selecione <strong>Problema com o pedido</strong>, escolha o problema e depois <strong>Solicitação de reembolso</strong>.</li><li><strong>Explique o caso</strong> de forma objetiva e envie.</li><li><strong>Aguarde a análise:</strong> a Amazon informa que pode levar até uma semana para analisar as solicitações.</li></ol><p>Uma dica que vale ouro: mantenha toda a conversa com o vendedor dentro da Amazon. Mensagem trocada por WhatsApp ou e-mail pessoal não aparece para quem vai analisar o seu caso.</p><h2>E se o pedido for negado?</h2><p>Você pode recorrer. A central de ajuda da Amazon informa que, se o reembolso for negado e você tiver mais informações para a análise, é possível recorrer em até <strong>30 dias corridos após a decisão</strong>. O caminho é o mesmo: Seus pedidos, localizar o pedido, Problema com o pedido, <strong>Recorrer da decisão</strong>, escrever seus comentários e enviar. A Amazon diz que leva até uma semana para analisar os recursos, podendo levar mais em alguns casos, e responde pelo e-mail da conta.</p><p>Se você não precisar mais do reembolso (por exemplo, o vendedor resolveu), também dá para cancelar a solicitação antes da decisão.</p><h2>Situação x o que fazer</h2><table><thead><tr><th>Situação</th><th>O que fazer</th><th>Prazo informado pela Amazon</th></tr></thead><tbody><tr><td>Vendedor parceiro: pacote não chegou</td><td>Falar com o vendedor; sem solução, pedir reembolso da Garantia de A a Z</td><td>Três dias após a última data estimada de entrega (ou entrega no rastreio) e 48 horas sem solução do vendedor</td></tr><tr><td>Vendedor parceiro: chegou com defeito ou diferente</td><td>Falar com o vendedor; sem solução, acionar a garantia</td><td>Até 90 dias após a data máxima estimada de entrega</td></tr><tr><td>Vendido pela Amazon: qualquer problema</td><td>Usar a devolução e o atendimento da própria Amazon</td><td>Conforme a política de devolução da Amazon</td></tr><tr><td>Pedido de garantia negado</td><td>Recorrer da decisão com informação nova</td><td>Até 30 dias corridos após a decisão</td></tr><tr><td>Pensando em contestar no cartão</td><td>Saiba que isso tira a elegibilidade da Garantia de A a Z</td><td>Não se aplica</td></tr><tr><td>Pagou por fora (Pix, link fora da Amazon)</td><td>Não há compra na Amazon para proteger; fale com seu banco na hora</td><td>Não se aplica</td></tr></tbody></table><h2>A garantia protege compra fora da Amazon?</h2><p>Não. A Garantia de A a Z vale para pedidos feitos na Amazon. Golpe que começa com "o vendedor me chamou no WhatsApp" ou com um link que imita a loja não tem pedido na Amazon para reclamar. Explicamos como reconhecer esse tipo de golpe no guia <a href="/guias/grupo-de-ofertas-no-whatsapp-e-seguro">grupo de ofertas no WhatsApp é seguro?</a>.</p><h2>Como o Tem Descontos posta as ofertas da Amazon?</h2><p>Antes de qualquer oferta da Amazon sair no grupo, conferimos o preço na própria página do produto na Amazon. Se o preço que veio de outro canal está mais de 3% abaixo do preço da loja e não há cupom que explique, a oferta é descartada. Se o link leva a um produto diferente do texto (outro modelo, ou um kit no lugar de uma unidade), também descarta. E o link sempre leva para a Amazon, nunca para site intermediário.</p><p>Repare que nós não publicamos preço de produto da Amazon neste blog: o preço muda e quem manda é a página da loja. Para conferir se um desconto é real, veja <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a>. Para os tipos de cupom que aparecem na Amazon, veja <a href="/guias/cupom-da-amazon-como-usar">cupom da Amazon: como usar</a>. E se você compra também no Mercado Livre, o programa equivalente de lá está explicado em <a href="/blog/compra-garantida-mercado-livre">Compra Garantida do Mercado Livre</a>.</p>`,
  },
  {
    slug: "link-de-afiliado-o-preco-muda",
    titulo: "Link de afiliado: o preço muda para quem compra?",
    metaTitle: "Link de afiliado: o preço muda para quem compra?",
    metaDescription: "Não: no link de afiliado quem paga a comissão é a loja, e o preço é o dela. Entenda a etiqueta do link, por que grupos de oferta existem e como evitar golpe.",
    resumo: "Como funciona o link de afiliado, por que o preço é o da loja, como reconhecer link oficial e quais regras de transparência valem para quem divulga ofertas.",
    resumoRapido: [
      "Quem paga a comissão do afiliado é a loja, não o comprador.",
      "Pelo acordo da Amazon, quem chega por link de associado é cliente da Amazon e segue os preços e regras dela.",
      "O link de afiliado leva para a loja oficial; o que muda é só uma etiqueta que identifica quem indicou.",
      "O CONAR e a Amazon pedem que a publicidade seja identificada de forma clara."
    ],
    dataPublicacao: "2026-10-18",
    revisadoEm: "outubro de 2026",
    dataRevisao: "2026-10-19",
    tags: ["link de afiliado", "link de afiliado muda o preço", "como funciona link de afiliado", "amazon associados", "por que grupo de ofertas é de graça"],
    servico: "grupo-de-ofertas-no-whatsapp-e-seguro",
    categoria: "ofertas-e-cupons",
    imagem: "/blog/link-de-afiliado-o-preco-muda.webp",
    faq: [
      { q: "Comprar por link de afiliado fica mais caro?", a: "Comprar por link de afiliado não fica mais caro: a comissão é paga pela loja ao afiliado. No caso da Amazon, o acordo do Programa de Associados diz que quem chega pelo link é cliente da Amazon e segue os preços e regras da própria Amazon." },
      { q: "O que é a tag no link da Amazon?", a: "É a identificação do associado, colocada como parâmetro no endereço do link. Ela serve para a Amazon saber quem indicou a compra e pagar a comissão." },
      { q: "Como saber se o link de afiliado é seguro?", a: "Confira se o endereço que abre é o domínio oficial da loja e se a compra acontece dentro do site ou app dela. Link que leva para outro site ou pede Pix direto é sinal de golpe." },
      { q: "Grupo de ofertas precisa avisar que ganha comissão?", a: "Precisa avisar, sim: o CONAR pede identificação clara da publicidade e a Amazon exige que associados exibam o aviso de que recebem por compras qualificadas." }
    ],
    fontes: [
      { nome: "Amazon Associados, Acordo Operacional do Programa de Associados (consultado em 2026)", url: "https://associados.amazon.com.br/help/operating/agreement" },
      { nome: "Amazon Associados, Ajuda: declaração obrigatória de associado (consultada em 2026)", url: "https://associados.amazon.com.br/help/node/topic/GHQNZAU6669EZS98" },
      { nome: "Amazon.com.br, O que fazer e não fazer no Programa de Associados (consultada em 2026)", url: "https://www.amazon.com.br/b?ie=UTF8&node=104008255011" },
      { nome: "CONAR, Guia de Marketing e Publicidade por Influenciadores Digitais (edição 2026)", url: "https://www.conar.org.br/noticias/guia-de-marketing-e-publicidade-por-influenciadores-digitais" },
      { nome: "CONAR, Nossa História (lançamento do Guia em 2020)", url: "https://www.conar.org.br/nossa-historia" }
    ],
    conteudo: `<h2>O preço muda quando você compra por link de afiliado?</h2><p>O preço não muda: no link de afiliado, quem paga a comissão é a loja, e não quem compra. Você clica, cai na página oficial do produto e paga o preço que a loja está cobrando naquele momento, o mesmo que veria se tivesse chegado lá pela busca.</p><p>A Amazon deixa isso claro no Acordo Operacional do Programa de Associados: quem chega por um link de associado é cliente da Amazon, e todos os preços, termos de venda, regras e políticas da Amazon valem para essa pessoa. O afiliado não define preço, não cobra nada de você e não tem acesso ao seu pagamento.</p><h2>Como funciona um link de afiliado, de forma simples?</h2><p>Pense no link de afiliado como uma indicação com etiqueta. O endereço leva para a loja de sempre, mas carrega um pequeno código que diz "quem indicou foi fulano". Na Amazon, esse código se chama <strong>tag</strong>: é a identificação do associado, colocada como parâmetro no final do endereço. Quando alguém compra a partir daquele clique, a Amazon sabe de onde veio a venda e paga uma comissão a quem indicou.</p><p>Três coisas que a etiqueta <strong>não</strong> faz:</p><ul><li>Não muda o preço do produto.</li><li>Não muda o vendedor, o frete ou a garantia.</li><li>Não dá ao afiliado acesso ao seu cartão, ao seu endereço nem aos seus dados pessoais.</li></ul><p>A própria ajuda da Amazon Associados explica que nem é preciso que a identificação apareça no endereço até o fim da compra: a sessão de quem clicou é marcada automaticamente. Ou seja, se você apagar o final do link, nada muda para você. Só a indicação deixa de contar.</p><h2>Se o preço é o mesmo, por que grupos de oferta existem?</h2><p>Porque procurar oferta dá trabalho, e a loja paga por quem traz cliente. A Amazon descreve o seu programa como um programa de <strong>publicidade, e não de descontos</strong>. O grupo de ofertas é isso: um canal que encontra a promoção, confere e avisa você, e a loja remunera essa divulgação quando a compra acontece. Para você, o serviço sai de graça; para a loja, é um anúncio que só custa quando vende.</p><p>O que separa um grupo bom de um grupo ruim é o critério. Comissão existe nos dois. A diferença é se alguém conferiu se o desconto é real antes de postar. Para checar por conta própria, veja o guia <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a>.</p><h2>Como diferenciar link oficial da loja de link de golpe?</h2><p>O link de afiliado sério abre o site ou o app oficial da loja, e a compra acontece lá dentro; link que leva para outro endereço, pede Pix direto ou "confirmação de dados" é golpe, e explicamos os sinais no guia <a href="/guias/grupo-de-ofertas-no-whatsapp-e-seguro">grupo de ofertas no WhatsApp é seguro?</a>.</p><p>Comprar dentro da loja também mantém as proteções dela, como a <a href="/blog/garantia-de-a-a-z-amazon">Garantia de A a Z da Amazon</a> e a <a href="/blog/compra-garantida-mercado-livre">Compra Garantida do Mercado Livre</a>. Pagamento feito por fora não tem nenhuma das duas.</p><h2>Quem divulga oferta precisa avisar que ganha comissão?</h2><p>Sim, e há regra para isso em dois lugares.</p><h3>O que diz o CONAR?</h3><p>O CONAR, órgão de autorregulamentação da publicidade no Brasil, lançou em dezembro de 2020 o Guia de Publicidade por Influenciadores Digitais. Em 2026 ele ganhou uma nova edição, o Guia de Marketing e Publicidade por Influenciadores Digitais, aprovada pelo Conselho do Conteúdo do CONAR. Entre os temas está a transparência e a identificação publicitária: quem recebe para divulgar precisa deixar isso claro para quem vê.</p><h3>O que exige a Amazon?</h3><p>O Programa de Associados da Amazon Brasil exige que o associado exiba de forma clara a frase: <strong>"Como associado da Amazon, eu recebo por compras qualificadas."</strong> A Amazon também proíbe que associados ofereçam incentivos (como cashback ou doações) para alguém comprar pelo link, e pede que preços e promoções eventualmente divulgados estejam corretos e atualizados, com os links removidos quando a promoção acaba.</p><h2>O que o Tem Descontos faz com os links?</h2><table><thead><tr><th>O que nós fazemos</th><th>Por que importa para você</th></tr></thead><tbody><tr><td>Link sempre para a loja oficial, nunca para site intermediário</td><td>A compra acontece na loja, com as proteções dela</td></tr><tr><td>Aviso de afiliado no rodapé do site</td><td>Você sabe que recebemos comissão da loja</td></tr><tr><td>Confere o preço na própria loja antes de postar, sempre que a loja permite</td><td>Oferta com preço mais de 3% abaixo do da loja, sem cupom que explique, é descartada</td></tr><tr><td>Descarta link que leva a produto diferente do texto</td><td>Nada de kit com 3 anunciado como 1 unidade</td></tr><tr><td>Tira do post o preço riscado com mais de 70% de desconto que a loja não confirma</td><td>Menos "De" inflado para enganar</td></tr><tr><td>Não pede dado, Pix ou código no privado</td><td>Se alguém pedir em nosso nome, é golpe</td></tr></tbody></table><p>Na Amazon, conferimos o preço na página do produto. Na Shopee, usamos a API oficial de afiliados. No Mercado Livre, consultamos a API da loja para produtos de catálogo. A comissão não entra nessa conta: oferta que não passa na conferência não sai, mesmo que renda comissão.</p><h2>Por que eu criei o Tem Descontos?</h2><p>Sou o Wellington Santos, engenheiro de produção e no mercado de seguros desde 2015, e criei o Tem Descontos para ter um grupo de ofertas que fizesse o que eu faria por conta própria antes de comprar. Conferimos o preço na loja antes de postar, descartamos o que não bate e mandamos sempre o link direto da loja. O aviso de afiliado fica à vista porque a comissão é o que mantém o grupo de graça para quem participa. Se quiser saber mais sobre quem está por trás do grupo, está tudo em <a href="/sobre">sobre o Tem Descontos</a>.</p><h2>Resumo para não esquecer</h2><ul><li>O link de afiliado leva para a loja oficial com uma etiqueta de indicação.</li><li>Quem paga a comissão é a loja; o preço, o frete e a garantia são os da loja.</li><li>Link que sai da loja ou pede Pix direto não é link de afiliado, é golpe.</li><li>Quem divulga precisa avisar que ganha comissão, pelo CONAR e pelas regras da Amazon.</li></ul>`,
  },
  {
    slug: "historico-de-preco-como-consultar",
    titulo: "Histórico de preço: como consultar e ler antes de comprar",
    metaTitle: "Histórico de preço: como consultar e ler antes de comprar",
    metaDescription: "Veja onde consultar o histórico de preço de um produto, como ler o gráfico em 4 passos e o que fazer quando ele não existe, para saber se o desconto é real.",
    resumo: "O histórico de preço mostra quanto o produto custava antes da promoção. Veja onde consultar, como ler o gráfico e o que fazer quando o produto não tem histórico.",
    resumoRapido: [
      "Zoom e Buscapé mostram o gráfico de histórico na página do produto, de graça.",
      "Compare o preço de hoje com o menor preço do período, não com o preço riscado.",
      "Produto sem gráfico: anote o preço com data ou guarde print, como orientam os Procons.",
      "No Brasil não achamos lei que obrigue a loja a mostrar o menor preço dos últimos dias; vale a proibição de publicidade enganosa do CDC."
    ],
    dataPublicacao: "2026-11-10",
    revisadoEm: "novembro de 2026",
    tags: ["histórico de preço", "como ver histórico de preço", "gráfico de preço", "alerta de preço", "menor preço dos últimos 30 dias"],
    servico: "como-saber-se-a-promocao-e-verdadeira",
    categoria: "ofertas-e-cupons",
    imagem: "/blog/historico-de-preco-como-consultar.webp",
    faq: [
      { q: "Onde vejo o histórico de preço de um produto?", a: "Em comparadores como Zoom e Buscapé, que mostram um gráfico na página do produto. O Zoom informa períodos de 40 dias, 3 meses, 6 meses ou 1 ano. Nem todo produto tem histórico." },
      { q: "Como saber se o desconto é real pelo gráfico?", a: "Compare o preço de hoje com o menor preço do período e veja se ele subiu nas semanas antes da promoção. Se o preço \"com desconto\" está igual ou acima do que o produto custava antes, o desconto não existe." },
      { q: "A loja é obrigada a mostrar o menor preço dos últimos 30 dias?", a: "Na União Europeia, sim, quando anuncia redução de preço. No Brasil não encontramos norma federal equivalente. O que vale é o Código de Defesa do Consumidor, que proíbe publicidade enganosa (art. 37)." },
      { q: "O que fazer se o produto não tem histórico de preço?", a: "Anote o preço com a data ou guarde uma captura de tela, e repita por algumas semanas. Os Procons orientam monitorar os preços antes das promoções e guardar os registros." },
      { q: "Alerta de preço funciona?", a: "Funciona para avisar quando o produto chega ao valor que você escolheu. Zoom e Buscapé oferecem alerta por e-mail ou WhatsApp. O alerta não confere se é o mesmo modelo ou o frete: isso continua com você." },
    ],
    fontes: [
      { nome: "Senacon: cartilha Black Friday, boas compras exigem atenção (edição 2025)", url: "https://www.gov.br/mj/pt-br/assuntos/arquivos-imprensa/senacon/cartilha-black-friday-senacon-2025" },
      { nome: "Zoom, central de ajuda: histórico de preços", url: "https://tiresuaduvida.zoom.com.br/hc/pt-br/articles/360018658371" },
      { nome: "Buscapé: histórico de preços", url: "https://www.buscape.com.br/landing-page/historico-de-precos-buscape" },
      { nome: "Procon-SP: de olho na Black Friday, recomendações (2025)", url: "https://www.procon.sp.gov.br/de-olho-na-black-friday-procon-sp-promove-iniciativas-para-auxiliar-o-consumidor-paulista-que-pretende-realizar-compras-neste-periodo/" },
      { nome: "Procon-SP: consulta sobre a Black Friday com 329 consumidores (2025)", url: "https://www.procon.sp.gov.br/consulta-inedita-do-procon-sp-revela-que-consumidores-desconfiam-das-ofertas-mas-reagem-aos-gatilhos-de-marketing-da-black-friday/" },
      { nome: "Procon Vitória: pesquisa de preços antes da Black Friday (2025)", url: "https://www.vitoria.es.gov.br/noticia/black-friday-procon-vitoria-publica-pesquisa-que-aponta-aumento-de-precos-e-alerta-consumidor-55138" },
      { nome: "Procon-ES: orientação para monitorar preços antes da Black Friday (2026)", url: "https://www.es.gov.br/procon-es-orienta-consumidores-a-monitorar-precos-antes-da-black-friday" },
      { nome: "Procon-PR: cuidados essenciais na Black Friday", url: "https://www.parana.pr.gov.br/aen/Noticia/Economia-sem-dor-de-cabeca-Procon-PR-alerta-para-cuidados-essenciais-na-Black-Friday" },
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
      { nome: "Decreto 5.903/2006, oferta e afixação de preços (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2006/decreto/d5903.htm" },
      { nome: "Diretiva (UE) 2019/2161, indicação de redução de preço (EUR-Lex)", url: "https://eur-lex.europa.eu/legal-content/PT/TXT/?uri=CELEX:32019L2161" },
    ],
    conteudo: `<p>Todo "50% OFF" parte de um preço que você não viu. O histórico de preço mostra quanto o produto custava de verdade nas últimas semanas, e é a conferência que a Senacon recomenda antes de comprar em promoção. <strong>Para consultar, abra a página do produto em um comparador como Zoom ou Buscapé e veja o gráfico; para ler, compare o preço de hoje com o menor preço do período, não com o preço riscado.</strong> Abaixo estão o passo a passo e o que fazer quando o produto não tem gráfico.</p>

<h2>O que é o histórico de preço?</h2>
<p>É o registro de quanto um produto custou ao longo do tempo, normalmente em forma de gráfico: no eixo de baixo ficam as datas, no eixo do lado fica o preço. Com ele você responde a única pergunta que importa em uma promoção: o preço de hoje é baixo perto do que esse produto costuma custar?</p>
<p>A Senacon, órgão do Ministério da Justiça, coloca isso na cartilha de Black Friday (edição 2025): a orientação é pesquisar o histórico de preços para confirmar se o desconto é real.</p>

<h2>Onde consultar o histórico de preço?</h2>
<p>Em comparadores de preço, que guardam o valor do produto em várias lojas. Os dois abaixo mostram o gráfico de graça, na página do produto.</p>
<table>
<thead><tr><th>Onde</th><th>O que mostra</th><th>Período</th><th>Alerta de preço</th></tr></thead>
<tbody>
<tr><td>Zoom</td><td>Gráfico na página do produto, com o menor valor que ele já atingiu</td><td>40 dias, 3 meses, 6 meses ou 1 ano</td><td>WhatsApp e e-mail</td></tr>
<tr><td>Buscapé</td><td>Gráfico na página do produto</td><td>De 40 dias a 1 ano, conforme a página (confira na tela)</td><td>E-mail ou WhatsApp</td></tr>
<tr><td>Seu próprio registro</td><td>O preço que você anotou, com data e loja</td><td>O tempo que você acompanhar</td><td>Não tem</td></tr>
</tbody>
</table>
<p>Um aviso que o próprio Zoom faz: nem todo produto tem histórico. Produto novo, modelo pouco vendido ou vendido só em uma loja costuma ficar sem gráfico. Para esses casos vale o registro próprio, explicado mais abaixo.</p>

<h2>Como ler o gráfico em 4 passos?</h2>
<ol>
<li><strong>Escolha o período mais longo.</strong> Quarenta dias mostram só o mês da promoção. O Procon do Paraná orienta conferir os valores de três meses, seis meses ou um ano atrás.</li>
<li><strong>Ache o menor preço do período.</strong> É com ele que o preço de hoje deve ser comparado. O preço riscado ao lado do desconto é escolhido pela loja; o menor preço do gráfico é fato.</li>
<li><strong>Olhe as semanas antes da promoção.</strong> Se a linha sobe pouco antes de cair, o desconto pode ser só a devolução do aumento.</li>
<li><strong>Confirme que é o mesmo produto.</strong> Modelo, voltagem, cor e quantidade precisam bater. E some o frete: um preço menor com frete alto pode sair mais caro.</li>
</ol>
<p>Um exemplo com a conta feita. Um produto custou R$ 200 durante meses, subiu para R$ 260 e agora aparece "de R$ 260 por R$ 208, 20% OFF". O anúncio não mente na matemática, mas o gráfico mostra que R$ 208 é 4% mais caro do que os R$ 200 de antes. Como engenheiro, eu só acredito no desconto depois dessa conta.</p>
<p>O preço riscado inflado tem um guia só dele: <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a>.</p>

<h2>E quando o produto não tem histórico?</h2>
<p>Você monta o seu. É simples e é o que os Procons orientam: o Procon do Espírito Santo, em outubro de 2026, recomendou monitorar os preços antes da Black Friday e guardar capturas de tela com a data.</p>
<ul>
<li>Anote o produto com modelo exato, a loja, o preço e a data.</li>
<li>Repita uma vez por semana, no mesmo dia.</li>
<li>Guarde print da página com a data visível. Se o preço anunciado não for cumprido, é a sua prova.</li>
<li>Se a loja tiver alerta de preço ou lista de desejos, ative: ajuda a não esquecer.</li>
</ul>
<p>Quatro anotações já mostram se o preço está parado, subindo ou caindo. Quem começa no início de setembro chega na <a href="/blog/black-friday-2026-quando-e">Black Friday 2027</a> com quase três meses de histórico próprio.</p>

<h2>A loja é obrigada a mostrar o menor preço dos últimos dias?</h2>
<p>No Brasil, não encontramos norma federal que obrigue. É diferente da União Europeia, onde a Diretiva 2019/2161 determina que todo anúncio de redução indique o preço anterior, definido como o menor preço praticado pela loja em um período de pelo menos 30 dias antes da redução.</p>
<p>Por aqui o que existe é:</p>
<ul>
<li><strong>Recomendação do Procon-SP</strong> (2025), enviada a empresas com mais reclamações: aplicar o desconto sobre o menor preço praticado nos últimos 60 dias. É uma boa prática sugerida, não uma lei.</li>
<li><strong>Código de Defesa do Consumidor, art. 37:</strong> "É proibida toda publicidade enganosa ou abusiva." Desconto calculado sobre um preço que nunca foi praticado pode ser enquadrado aqui.</li>
<li><strong>Decreto 5.903/2006:</strong> a informação de preço precisa ter "correção", definida como "a informação verdadeira que não seja capaz de induzir o consumidor em erro".</li>
<li><strong>Projeto de lei:</strong> o PL 2849/2015, na Câmara dos Deputados, propõe a exibição do histórico de 30 dias. Não é lei.</li>
</ul>
<p>Encontrou desconto falso? Guarde os prints e registre a reclamação no consumidor.gov.br ou no Procon do seu estado.</p>

<h2>O preço sobe mesmo antes da Black Friday?</h2>
<p>Há levantamentos de Procons que mostram que sim, em parte dos produtos. Dois de 2025:</p>
<ul>
<li>O Procon de Vitória (ES) acompanhou 10 produtos em 5 lojas entre 30 de outubro e 24 de novembro de 2025 e informou que 80% dos produtos monitorados ficaram mais caros às vésperas da Black Friday. A amostra é pequena e local, mas é preço medido.</li>
<li>O Procon-SP ouviu 329 consumidores entre 30 de outubro e 17 de novembro de 2025: 76,47% dos que costumam comprar na Black Friday disseram já ter se sentido enganados ao menos uma vez. É uma enquete de adesão voluntária, não uma pesquisa estatística.</li>
</ul>
<p>Nenhum dos dois prova que toda oferta é falsa. Eles mostram por que vale gastar dois minutos no gráfico antes de pagar. Se a dúvida é comprar agora ou esperar a sexta, veja <a href="/blog/esquenta-black-friday-comprar-antes-ou-esperar">esquenta Black Friday: comprar antes ou esperar</a>.</p>

<h2>O que o Tem Descontos confere no preço?</h2>
<p>Não temos gráfico de histórico no grupo. O que fazemos é conferir o preço na própria loja antes de enviar a oferta, com estas regras:</p>
<table>
<thead><tr><th>O que conferimos</th><th>O que acontece se falhar</th></tr></thead>
<tbody>
<tr><td>Preço anunciado contra o preço na loja (página da Amazon, API oficial de afiliados da Shopee, API do Mercado Livre para produto de catálogo)</td><td>Mais de 3% abaixo do preço da loja sem cupom que explique: oferta descartada</td></tr>
<tr><td>Preço riscado com mais de 70% de desconto</td><td>Se a loja não confirma, o preço riscado sai do post</td></tr>
<tr><td>Produto do link contra o produto do texto (nome e quantidade)</td><td>Produto diferente: oferta descartada</td></tr>
</tbody>
</table>
<p>Essa conferência diz que o preço do post é o preço da loja naquele momento. Ela não diz se aquele é o menor preço do ano: essa parte é o histórico, e continua valendo a pena olhar. Mais sobre o nosso método em <a href="/sobre">sobre o Tem Descontos</a>.</p>

<h2>Resumo para não esquecer</h2>
<ul>
<li>Histórico de preço é o gráfico de quanto o produto custou ao longo do tempo.</li>
<li>Zoom e Buscapé mostram de graça; escolha o período mais longo.</li>
<li>Compare com o menor preço do período e desconfie de alta pouco antes da promoção.</li>
<li>Sem gráfico, anote preço e data toda semana e guarde print.</li>
<li>Desconto sobre preço que nunca existiu é publicidade enganosa (CDC, art. 37).</li>
</ul>`,
  },
  {
    slug: "esquenta-black-friday-comprar-antes-ou-esperar",
    titulo: "Esquenta Black Friday 2027: comprar antes ou esperar o dia?",
    metaTitle: "Esquenta Black Friday 2027: comprar antes ou esperar?",
    metaDescription: "Em 2026, menos da metade de 74 produtos tinha caído de preço no 11.11; na Black Friday, 58%. Veja quando comprar no esquenta de 2027 e quando esperar.",
    resumo: "O que os preços de novembro de 2026 mostraram sobre comprar no esquenta ou esperar a sexta, a regra para decidir em 2027 e o que fazer se o preço cair depois da compra.",
    resumoRapido: [
      "Na Black Friday de 2026, 43 de 74 produtos acompanhados pelo Guia de Compras (58%) estavam abaixo da média dos meses anteriores. No 11.11, eram menos da metade.",
      "Mesmo na sexta, 25 dos 74 estavam mais caros que a média, e só 13 tinham caído 10% ou mais. A data não garante o desconto.",
      "Em 2027 a Black Friday é em 26 de novembro. Compre antes se o preço já é o menor que você anotou e você precisa do produto; se não, espere.",
      "A lei não obriga a loja a devolver a diferença se o preço cair depois. Em compra online, há 7 dias para desistir, contados do recebimento."
    ],
    dataPublicacao: "2026-11-10",
    revisadoEm: "novembro de 2026",
    conferidoEm: "dezembro de 2026",
    dataRevisao: "2026-12-24",
    tags: ["esquenta black friday", "esquenta black friday 2027", "esquenta black friday vale a pena", "black november", "comprar antes da black friday", "preço caiu depois da compra", "agora ou nunca black friday"],
    servico: "como-saber-se-a-promocao-e-verdadeira",
    categoria: "ofertas-e-cupons",
    imagem: "/blog/esquenta-black-friday-comprar-antes-ou-esperar.webp",
    faq: [
      { q: "Quando começa o esquenta da Black Friday 2027?", a: "Cada loja define a sua data, e as de 2027 ainda não foram anunciadas. Em 2026, a Shopee começou a campanha do 11.11 em 28 de outubro e a da Black Friday em 13 de novembro. A Black Friday de 2027 é na sexta-feira, 26 de novembro." },
      { q: "Vale a pena comprar no esquenta da Black Friday?", a: "Vale quando o preço de hoje já é o menor que você anotou e você precisa do produto. Em 2026, esperar deu mais chance de preço baixo: de 74 produtos acompanhados, menos da metade tinha caído de preço no 11.11, contra 58% na sexta-feira da Black Friday." },
      { q: "O preço cai mais no dia da Black Friday ou antes?", a: "Em 2026, caiu em mais produtos na semana da Black Friday. O Guia de Compras contou 45 de 74 produtos abaixo da média na quinta-feira e 43 na sexta. É uma amostra pequena, de celulares, televisores, eletrodomésticos, eletroportáteis e videogames." },
      { q: "Se o preço cair depois que eu comprar, a loja devolve a diferença?", a: "Nenhuma lei obriga a loja a devolver a diferença, então depende da regra de cada oferta. O que a lei garante, em compra pela internet, é desistir em 7 dias contados do recebimento, com o dinheiro de volta." },
      { q: "O que quer dizer a oferta \"Agora ou Nunca\"?", a: "É um selo de algumas lojas que promete que aquele preço não vai cair mais na Black Friday. No regulamento de 2026 da KaBuM!, ele também garantia o menor preço dos últimos 60 dias. Cada loja escreve a própria regra: leia antes de contar com ela." },
    ],
    fontes: [
      { nome: "Mix Vale: levantamento do Guia de Compras com 74 produtos na Black Friday 2026 (27/11/2026)", url: "https://www.mixvale.com.br/2026/11/27/black-friday-2026-levantamento-mostra-58-dos-produtos-com-desconto-real-e-33/" },
      { nome: "E-Commerce Brasil: resultado da Black Friday 2026, dados da Confi Neotrust (30/11/2026)", url: "https://www.ecommercebrasil.com.br/noticias/black-friday-movimenta-r-1166-bilhoes-no-e-commerce-alta-de-44-segundo-confi" },
      { nome: "E-Commerce Brasil: fechamento de novembro de 2026 e preços contra outubro, dados da Confi Neotrust (3/12/2026)", url: "https://www.ecommercebrasil.com.br/noticias/cyber-monday-cresce-232-e-avanca-mais-que-a-black-friday-aponta-neotrust" },
      { nome: "InvestNews: quando começam as ofertas da Black Friday 2026 (5/11/2026)", url: "https://investnews.com.br/economia/quando-black-friday-2026-ofertas/" },
      { nome: "Exame: Mercado Livre na Black Friday 2026 (28/10/2026)", url: "https://exame.com/invest/mercados/mercado-livre-tera-24x-sem-juros-e-mais-de-r-100-mi-em-cupons-na-black-friday-2026/" },
      { nome: "KaBuM!: regulamento da Black Friday 2026, em PDF", url: "https://www.kabum.com.br/hotsite/blackfriday/regulamento-black-friday-kabum-2026.pdf" },
      { nome: "Overdrive: campanha do 11.11 do Magalu e o selo Agora ou Nunca (10/11/2026)", url: "https://gameoverdrive.com.br/magalu-11-11-cupons-ofertas-descontos-2026/" },
      { nome: "Procon-SP: consulta sobre o consumidor na Black Friday, 585 respostas (2026)", url: "https://www.procon.sp.gov.br/black-friday-consumidor-esta-mais-atento-e-desconfiado-das-ofertas-avalia-procon-sp/" },
      { nome: "Procon-SP: monitoramento de preços desde setembro (2026)", url: "https://www.procon.sp.gov.br/black-friday-procon-sp-monitora-precos-e-orienta-consumidores-nesta-semana/" },
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, arts. 30 e 49, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
    ],
    conteudo: `<p>Todo novembro a dúvida se repete: a loja já está em promoção, a sexta ainda está longe e ninguém quer pagar mais caro por ter comprado cedo. Em 2026 deu para medir. <strong>Esperar deu mais chance de preço baixo: no 11.11, menos da metade de 74 produtos acompanhados tinha caído de preço; na sexta da Black Friday, 58% estavam abaixo da média. Mas um terço estava mais caro até no dia. Por isso, em 2027, compre no esquenta só se o preço já for o menor que você anotou e você precisar do produto; se não, espere 26 de novembro.</strong> A seguir, os números de 2026 e como usar cada um para decidir.</p>

<h2>O que é o esquenta Black Friday?</h2>
<p>É a antecipação das ofertas nas semanas antes da data oficial, que em 2027 é sexta-feira, 26 de novembro. O mês inteiro de promoção também é chamado de Black November.</p>
<p>Nenhuma regra diz quando o esquenta começa ou termina. As datas de 2027 ainda não saíram, mas as de 2026 dão uma ideia da época:</p>
<table>
<thead><tr><th>Loja</th><th>O que foi anunciado em 2026</th><th>De onde vem a informação</th></tr></thead>
<tbody>
<tr><td>Shopee</td><td>11.11 de 28 de outubro a 12 de novembro; Black Friday de 13 a 29 de novembro</td><td>InvestNews</td></tr>
<tr><td>Amazon</td><td>Ofertas antecipadas de 3 a 19 de novembro</td><td>InvestNews, que cita levantamento de site especializado</td></tr>
<tr><td>Mercado Livre</td><td>Mais de R$ 100 milhões em cupons na temporada e até 24 vezes sem juros no cartão Mercado Pago, em compras elegíveis, a partir de 11 de novembro</td><td>Exame</td></tr>
<tr><td>Magalu</td><td>Promoções distribuídas por novembro, com campanha no 11.11</td><td>InvestNews</td></tr>
</tbody>
</table>
<p>As outras datas do ano estão no <a href="/blog/calendario-de-promocoes-datas-de-desconto">calendário de promoções 2027</a>, e a preparação mês a mês está em <a href="/blog/black-friday-2026-quando-e">Black Friday 2027: quando é e como se preparar</a>.</p>

<h2>O preço foi melhor antes ou no dia em 2026?</h2>
<p>Foi melhor perto do dia, na amostra que conseguimos encontrar. O Guia de Compras acompanhou 74 produtos desde agosto e comparou o preço de cada um com a própria média. O resultado, publicado pelo Mix Vale em 27 de novembro de 2026:</p>
<table>
<thead><tr><th>Quando</th><th>Produtos abaixo da média</th><th>O que isso diz</th></tr></thead>
<tbody>
<tr><td>11.11</td><td>Menos da metade dos 74</td><td>Naquele dia, a maioria não estava abaixo da própria média</td></tr>
<tr><td>Quinta, 26 de novembro</td><td>45 de 74 (61%)</td><td>A véspera teve quase o mesmo número de produtos em queda que a sexta</td></tr>
<tr><td>Sexta, 27 de novembro</td><td>43 de 74 (58%)</td><td>Melhor que o 11.11, mas longe de ser tudo</td></tr>
</tbody>
</table>
<p>Agora a parte que o anúncio não mostra. Na mesma sexta-feira, 25 dos 74 produtos estavam acima da média. E, dos 43 que caíram, só 13 caíram 10% ou mais; 18 tinham menos de 5% de diferença. Ou seja, desconto grande de verdade apareceu em 13 de 74 produtos, cerca de um em cada seis.</p>
<p>O limite dessa conta: são 74 produtos de cinco categorias (celulares, televisores, eletrodomésticos, eletroportáteis e videogames), com o preço no cartão. Não serve para roupa, perfume ou mercado. Não abrimos a lista completa dos produtos, só a matéria. E a contagem esconde o caso individual: o seu produto pode ter batido o menor preço justamente no 11.11.</p>
<p>Outro número ajuda a calibrar a expectativa, mas não separa o esquenta da sexta. A Confi Neotrust comparou os mesmos produtos nas mesmas lojas e achou novembro 3,5% mais barato que outubro, no mês inteiro. Nos eletrônicos, 3,4%; em moda e acessórios, 9,9%; em esporte e lazer, 11,8%. São médias: há desconto maior em produto isolado, mas metade do preço não é o comum.</p>

<h2>Por que tanta gente compra antes da sexta?</h2>
<p>Porque a promoção se espalhou, e a procura foi junto. Em 2026, segundo a Confi Neotrust:</p>
<ul>
<li>o 11.11 vendeu R$ 3,79 bilhões em um dia, alta de 44,6% sobre 2025;</li>
<li>a sexta da Black Friday vendeu R$ 5,46 bilhões, alta de 3%;</li>
<li>os quatro dias da Black Friday ficaram com 21,5% das vendas online de novembro, contra 23,7% um ano antes.</li>
</ul>
<p>Vender mais cedo não quer dizer vender mais barato: esses números medem quanto as pessoas compraram, não o desconto. Há um detalhe que ajuda a decidir, porém. O valor médio do pedido na sexta foi 49,9% maior que o da quinta. Para a Neotrust, é sinal de que muita gente ainda guarda a data para a compra mais cara.</p>

<h2>Quais compras valem no esquenta e quais valem esperar?</h2>
<p>Depende de três coisas: do preço que você já anotou, da pressa e do risco de ficar sem. O quadro abaixo é a nossa leitura dos números de 2026, não uma regra de loja:</p>
<table>
<thead><tr><th>Sua situação</th><th>O que fazer</th><th>Por quê</th></tr></thead>
<tbody>
<tr><td>O preço de hoje é o menor que você anotou, e você precisa do produto</td><td>Compre</td><td>Esperar só acrescenta o risco de acabar ou subir</td></tr>
<tr><td>O preço está igual ao das últimas semanas, com etiqueta de esquenta</td><td>Espere</td><td>No 11.11 de 2026, a maioria dos produtos não tinha caído</td></tr>
<tr><td>Eletrônico ou eletrodoméstico caro, sem pressa</td><td>Espere a semana da sexta</td><td>Foi quando mais produtos ficaram abaixo da média</td></tr>
<tr><td>Produto que quebrou e faz falta em casa</td><td>Compre no menor preço que achar</td><td>Ficar semanas sem ele pode custar mais que a diferença</td></tr>
<tr><td>Você não anotou preço nenhum</td><td>Consulte o gráfico antes</td><td>Sem comparação, não dá para saber se é desconto</td></tr>
</tbody>
</table>
<p>Para consultar o gráfico ou montar o seu próprio registro, veja <a href="/blog/historico-de-preco-como-consultar">histórico de preço: como consultar e ler</a>. O Procon-SP faz esse acompanhamento desde setembro, dois meses antes da data, para flagrar a maquiagem de preço. Copie o prazo: quem começa a anotar em setembro de 2027 chega ao 11.11 com dois meses de comparação.</p>

<h2>Como aproveitar o esquenta de 2027 sem se arrepender?</h2>
<p>Siga esta ordem. Leva poucos minutos por semana:</p>
<ol>
<li><strong>Setembro:</strong> escreva o modelo exato de cada item e o preço de hoje, com a data.</li>
<li><strong>Outubro:</strong> anote de novo uma vez por semana. O menor valor da lista é o seu preço de referência.</li>
<li><strong>11 de novembro, quinta-feira:</strong> compare com a referência. Bateu ou ficou abaixo, e você precisa do produto? Compre.</li>
<li><strong>De 12 a 24 de novembro:</strong> cuidado com aumento de véspera. O levantamento de 2026 achou produto que dobrou de preço em 24 horas. Se o preço sobe e depois "cai" para o valor antigo, não houve desconto.</li>
<li><strong>25 e 26 de novembro:</strong> olhe já na quinta. Em 2026, a véspera teve até mais produtos em queda que a sexta.</li>
</ol>
<p>Some sempre o frete e compare o preço na forma de pagamento que você vai usar. No Pix e no cartão ele costuma mudar.</p>
<p>E desconfie da pressa. Na consulta do Procon-SP com 585 pessoas em 2026, 69,85% dos que costumam comprar na Black Friday disseram já ter se sentido enganados em alguma compra na data. As respostas são de quem quis participar, então valem como sinal, não como retrato do país. O jeito de checar o preço riscado está no guia <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a>.</p>

<h2>Se o preço cair depois, a loja devolve a diferença?</h2>
<p>Nenhuma lei obriga. O que pode existir é uma promessa da própria loja, e aí ela vale. O art. 30 do Código de Defesa do Consumidor (Lei 8.078/1990) diz que "toda informação ou publicidade, suficientemente precisa", obriga o fornecedor que a fizer "e integra o contrato que vier a ser celebrado". Em outras palavras: prometeu, cumpre.</p>
<p>A promessa mais comum no esquenta é o selo "Agora ou Nunca". Veja como ele apareceu em 2026:</p>
<ul>
<li><strong>KaBuM!:</strong> o regulamento diz que os produtos com o selo têm "garantia de menor preço dos últimos 60 (sessenta) dias" e "não estarão mais baratos no período da Black Friday". O mesmo texto avisa que a loja não garante a duração nem a volta do preço. Ele não fala, nesse trecho, em devolver diferença.</li>
<li><strong>Magalu:</strong> segundo o site Overdrive, o selo era um preço promocional com compromisso de não voltar mais barato até a "Black das Blacks", a Black Friday da loja, conforme as condições da campanha. Não encontramos o regulamento para conferir.</li>
</ul>
<p>Repare na diferença: prometer que o preço não cai é uma coisa, pagar a diferença se cair é outra. Se você comprar por causa do selo, guarde o print da oferta e o regulamento do dia. Se o preço cair mesmo assim, é a sua prova para reclamar.</p>

<h2>E se eu me arrepender da compra do esquenta?</h2>
<p>Em compra pela internet, você tem 7 dias para desistir, sem explicar o motivo. O art. 49 do CDC diz: "O consumidor pode desistir do contrato, no prazo de 7 dias a contar de sua assinatura ou do ato de recebimento do produto ou serviço, sempre que a contratação de fornecimento de produtos e serviços ocorrer fora do estabelecimento comercial, especialmente por telefone ou a domicílio."</p>
<p>O prazo que interessa aqui é o do recebimento. Um pedido do 11.11 de 2027 que chegue em 19 de novembro pode ser devolvido até 26 de novembro, o próprio dia da Black Friday. Um que chegue no dia 16 já não alcança a data. Então, se você compra no esquenta, anote o dia da entrega.</p>
<p>Pese também o outro lado: devolver dá trabalho, e o produto pode acabar antes de você comprar de novo. Na loja física, esse prazo não existe por lei. Os detalhes, inclusive quem paga o frete, estão em <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento na compra online</a>.</p>

<h2>O que conferimos nas ofertas de esquenta?</h2>
<p>O mesmo que no ano todo. A régua das ofertas que garimpamos não muda porque o volume aumentou:</p>
<table>
<thead><tr><th>O que conferimos</th><th>O que acontece se falhar</th></tr></thead>
<tbody>
<tr><td>Preço anunciado contra o da loja, quando a página ou os dados da Amazon, da Shopee ou do Mercado Livre respondem</td><td>Mais de 3% abaixo do preço da loja, sem cupom que explique: oferta descartada</td></tr>
<tr><td>Preço riscado com mais de 70% de desconto</td><td>Se a loja não confirma, o preço riscado sai do post</td></tr>
<tr><td>Produto do link contra o produto do texto</td><td>Nome ou quantidade diferente: oferta descartada</td></tr>
</tbody>
</table>
<p>Quando a loja responde, essa conferência mostra se o preço do post é o dela naquele momento. Ela não diz se é o melhor do mês: isso quem responde é a sua lista de preços.</p>

<h2>Resumo para não esquecer</h2>
<ul>
<li>Black Friday 2027: sexta, 26 de novembro. 11.11: quinta, 11 de novembro.</li>
<li>Em 2026, mais produtos caíram na semana da sexta (58% a 61%) do que no 11.11 (menos da metade).</li>
<li>Desconto de 10% ou mais apareceu em 13 de 74 produtos. A data não garante nada.</li>
<li>Menor preço da sua lista e produto necessário: compre. Preço de sempre com etiqueta nova: espere.</li>
<li>Compra online: 7 dias para desistir, contados do recebimento.</li>
</ul>`,
  },
  {
    slug: "cyber-monday-2026-quando-e",
    titulo: "Cyber Monday 2027: quando é e o que muda da Black Friday",
    metaTitle: "Cyber Monday 2027: quando é e o que muda da Black Friday",
    metaDescription: "A Cyber Monday 2027 é na segunda, 29 de novembro. Veja se o preço é melhor que o da Black Friday, quanto ela vendeu no Brasil em 2026 e quando vale esperar.",
    resumo: "A Cyber Monday 2027 cai na segunda-feira, 29 de novembro, três dias depois da Black Friday. Veja a diferença entre as duas datas, o que os preços mostram e quando vale esperar.",
    resumoRapido: [
      "A Cyber Monday 2027 é na segunda-feira, 29 de novembro, a segunda-feira seguinte à Black Friday (26 de novembro).",
      "Nos eletrônicos, a sexta teve o preço melhor em 2025: 15 de 20 produtos acompanhados pela Neotrust estavam mais caros na Cyber Monday do que na Black Friday.",
      "Ela serve de segunda chance para quem perdeu a sexta: em 11 de 16 lojas analisadas pela Cuponation em 2025, o maior cupom era o mesmo nos dois dias.",
      "No e-commerce brasileiro ela vendeu R$ 1,99 bilhão em 2026, 23,2% a mais que em 2025 e pouco mais de um terço da sexta (Confi Neotrust)."
    ],
    dataPublicacao: "2026-11-10",
    revisadoEm: "novembro de 2026",
    conferidoEm: "dezembro de 2026",
    dataRevisao: "2026-12-24",
    tags: ["cyber monday 2027", "quando é a cyber monday", "o que é cyber monday", "diferença entre black friday e cyber monday", "cyber monday brasil"],
    servico: "como-saber-se-a-promocao-e-verdadeira",
    categoria: "ofertas-e-cupons",
    imagem: "/blog/cyber-monday-2026-quando-e.webp",
    faq: [
      { q: "Quando é a Cyber Monday 2027?", a: "Na segunda-feira, 29 de novembro de 2027. A Cyber Monday é sempre a segunda-feira seguinte à Black Friday, que em 2027 cai em 26 de novembro." },
      { q: "Qual a diferença entre Black Friday e Cyber Monday?", a: "A Black Friday nasceu no comércio de rua e acontece na sexta depois do Dia de Ação de Graças americano. A Cyber Monday foi criada em 2005 para as lojas online, na segunda seguinte. No Brasil, a Cyber Monday funciona como continuação da Black Friday e vende menos." },
      { q: "Os descontos da Cyber Monday são melhores que os da Black Friday?", a: "Nos eletrônicos, a sexta foi melhor em 2025. A Neotrust acompanhou 20 produtos: 15 estavam mais caros na Cyber Monday do que na Black Friday, e 14 estavam mais baratos do que a média de novembro. A segunda ganha de um dia comum, não da sexta." },
      { q: "Vale a pena esperar a Cyber Monday?", a: "Vale para quem perdeu a sexta ou não achou o preço que queria. Para quem já encontrou um bom preço na Black Friday, esperar não rendeu preço menor na maioria dos eletrônicos medidos em 2025, e ainda traz o risco de o produto acabar." },
      { q: "Quando foi a Cyber Monday 2026?", a: "Em 30 de novembro de 2026. Segundo a Confi Neotrust, foram R$ 1,99 bilhão em vendas no e-commerce brasileiro e 6,11 milhões de pedidos." },
    ],
    fontes: [
      { nome: "E-Commerce Brasil: Cyber Monday 2026, dados da Confi Neotrust (2026)", url: "https://www.ecommercebrasil.com.br/noticias/cyber-monday-cresce-232-e-avanca-mais-que-a-black-friday-aponta-neotrust" },
      { nome: "InfoMoney: vale a pena comprar na Cyber Monday?, dados da Neotrust e da Cuponation (2026)", url: "https://www.infomoney.com.br/consumo/vale-a-pena-comprar-na-cyber-monday-especialistas-respondem/" },
      { nome: "InfoMoney: Cyber Monday e a primeira parcela do 13º, dados da TOTVS (2026)", url: "https://www.infomoney.com.br/consumo/cyber-monday-faturamento-no-varejo-fisico-cresce-478-diz-totvs/" },
      { nome: "Adobe: resultado da Cyber Monday 2026 nos Estados Unidos, em inglês (2026)", url: "https://news.adobe.com/news/2026/12/us-cyber-monday-hits-record" },
      { nome: "CBS News: de onde vem a Cyber Monday, em inglês (2014)", url: "https://www.cbsnews.com/news/where-did-cyber-monday-come-from" },
      { nome: "NBC News: a evolução da Cyber Monday, em inglês (2025)", url: "https://www.nbcnews.com/select/shopping/cyber-monday-evolution-ncna1278160" },
      { nome: "IstoÉ Dinheiro: varejo segue com promoções após a Black Friday (2025)", url: "https://istoedinheiro.com.br/varejo-segue-com-promocoes-apos-black-friday" },
      { nome: "InvestNews: quando começam e terminam as ofertas da Black Friday 2026 (2026)", url: "https://investnews.com.br/economia/quando-black-friday-2026-ofertas/" },
      { nome: "Procon-SP: balanço de reclamações da Black Friday 2026, até 30/11 (2026)", url: "https://www.procon.sp.gov.br/black-friday-procon-sp-monitora-precos-e-orienta-consumidores-nesta-semana/" },
      { nome: "Senacon: cartilha Black Friday nas compras on-line, em PDF (2026)", url: "https://www.gov.br/mj/pt-br/assuntos/seus-direitos/consumidor/cartilha-black-friday-nas-compras-on-line.pdf" },
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
    ],
    conteudo: `<p>Passou a sexta e você não comprou? Ainda tem a segunda. A Cyber Monday é a data que fecha a semana de promoções de novembro, e muita gente só descobre que ela existe quando vê a oferta. <strong>Em 2027 a Cyber Monday é na segunda-feira, 29 de novembro, três dias depois da Black Friday.</strong> No Brasil ela funciona como segunda chance, não como o melhor dia: nos eletrônicos que a Neotrust acompanhou em 2025, a maioria estava mais barata na sexta.</p>

<h2>Quando é a Cyber Monday 2027?</h2>
<p>Na <strong>segunda-feira, 29 de novembro de 2027</strong>. A conta é simples: a Black Friday é a sexta depois do Dia de Ação de Graças americano (quarta quinta-feira de novembro, dia 25 em 2027), e a Cyber Monday é a segunda-feira seguinte.</p>
<table>
<thead><tr><th>Ano</th><th>Black Friday</th><th>Cyber Monday</th></tr></thead>
<tbody>
<tr><td>2026</td><td>Sexta, 27 de novembro</td><td>Segunda, 30 de novembro</td></tr>
<tr><td>2027</td><td>Sexta, 26 de novembro</td><td>Segunda, 29 de novembro</td></tr>
<tr><td>2028</td><td>Sexta, 24 de novembro</td><td>Segunda, 27 de novembro</td></tr>
</tbody>
</table>
<p>Como a Black Friday, a Cyber Monday não é fixada por lei. É uma convenção do comércio, e cada loja decide se participa e por quanto tempo. O que fazer até a sexta está em <a href="/blog/black-friday-2026-quando-e">Black Friday 2027: quando é e como se preparar</a>.</p>

<h2>O preço da Cyber Monday é melhor que o da Black Friday?</h2>
<p>Nos eletrônicos, a sexta ganhou em 2025. A Neotrust acompanhou 20 produtos e comparou o preço da segunda com o da sexta e com a média do mês. A Cuponation olhou as ofertas e os cupons das lojas nos mesmos dias. O InfoMoney publicou os dois levantamentos. Nas palavras de uma executiva da dona da Cuponation, a data "vale mais como segunda chance do que como o melhor dia para comprar":</p>
<table>
<thead><tr><th>O que foi medido em 2025</th><th>Resultado na Cyber Monday</th></tr></thead>
<tbody>
<tr><td>Eletrônicos mais caros do que na Black Friday</td><td>15 de 20</td></tr>
<tr><td>Eletrônicos mais baratos do que a média de novembro</td><td>14 de 20</td></tr>
<tr><td>Diferença típica de preço (mediana), contra a Black Friday</td><td>1,8% mais caro</td></tr>
<tr><td>Diferença típica de preço (mediana), contra a média de novembro</td><td>4% mais barato</td></tr>
<tr><td>Ofertas ativas nas 20 lojas mais buscadas na Cuponation, contra a Black Friday</td><td>19% menos</td></tr>
<tr><td>Lojas em que o maior cupom era o mesmo da Black Friday</td><td>11 de 16</td></tr>
</tbody>
</table>
<p>Fazendo a conta em um produto de R$ 2.000 na sexta: 1,8% a mais são R$ 36. Quem perdeu a Black Friday e comprou na segunda perdeu pouco. Quem já tinha visto o preço bom e esperou para ver se baixava mais, na maioria dos casos, pagou um pouco mais caro.</p>
<p>São 20 produtos de uma categoria só, em um ano só. Serve só de referência: o seu histórico do produto vale mais do que qualquer média.</p>

<h2>Quando vale a pena esperar a Cyber Monday?</h2>
<p>Só quando a sexta não resolveu. Se você achou um bom preço na sexta, compre: nos eletrônicos, a segunda saiu um pouco mais cara em 2025. A segunda-feira ajuda em três situações:</p>
<ul>
<li><strong>O produto que você queria não baixou na sexta.</strong> Se a campanha da loja vai até segunda, vale olhar de novo antes de desistir.</li>
<li><strong>Você não conseguiu comparar na sexta.</strong> O fim de semana dá tempo de consultar o gráfico em um comparador. Mostramos como em <a href="/blog/historico-de-preco-como-consultar">histórico de preço: como consultar e ler</a>.</li>
<li><strong>Acabou o estoque e voltou.</strong> Acontece, mas não dá para contar com isso.</li>
</ul>
<p>E uma situação em que esperar atrapalha: o produto já está no menor preço que você anotou e você precisa dele. Nesse caso, a segunda só acrescenta o risco de ficar sem. A mesma lógica vale para as ofertas antecipadas, que explicamos em <a href="/blog/esquenta-black-friday-comprar-antes-ou-esperar">esquenta Black Friday: comprar antes ou esperar</a>.</p>
<p>Para usar bem a segunda-feira, faça nesta ordem:</p>
<ol>
<li>Na sexta, anote o preço final de cada item que você não comprou, já com cupom e frete.</li>
<li>Na segunda, compare com esse preço, não com o preço riscado da página.</li>
<li>Teste o cupom da sexta, mas confira o valor: em 2025, o maior cupom de eletrônicos ficou igual na Amazon, no Magalu e na Casas Bahia, e caiu de 40% para 20% no Mercado Livre (Cuponation).</li>
<li>Veja o prazo de entrega para o seu CEP antes de pagar. Atraso ou falta de entrega foi a reclamação número um no Procon-SP na Black Friday de 2026.</li>
<li>Se o preço ficou acima do que você anotou, dá para esperar: o 12.12 vem 13 dias depois. As datas do ano estão no <a href="/blog/calendario-de-promocoes-datas-de-desconto">calendário de promoções</a>.</li>
</ol>
<p>O cuidado com golpe continua. Site copiado de loja famosa e link de "última chance" aparecem até o fim da campanha. Os sinais de alerta estão no guia <a href="/guias/grupo-de-ofertas-no-whatsapp-e-seguro">grupo de ofertas no WhatsApp é seguro?</a></p>

<h2>Qual a diferença entre Black Friday e Cyber Monday?</h2>
<p>A Black Friday é na sexta e nasceu na loja de rua; a Cyber Monday é na segunda seguinte e nasceu na internet. No e-commerce brasileiro, a sexta vende quase três vezes o que vende a segunda. Para quem compra, os direitos são os mesmos.</p>
<table>
<thead><tr><th></th><th>Black Friday</th><th>Cyber Monday</th></tr></thead>
<tbody>
<tr><td>Quando</td><td>Sexta depois do Dia de Ação de Graças</td><td>Segunda-feira seguinte</td></tr>
<tr><td>Data em 2027</td><td>26 de novembro</td><td>29 de novembro</td></tr>
<tr><td>Origem</td><td>Comércio de rua dos Estados Unidos</td><td>Lojas online dos Estados Unidos, em 2005</td></tr>
<tr><td>Vendas no e-commerce brasileiro em 2026</td><td>R$ 5,46 bilhões</td><td>R$ 1,99 bilhão</td></tr>
<tr><td>Crescimento sobre 2025</td><td>3%</td><td>23,2%</td></tr>
<tr><td>Seus direitos</td><td>Os do Código de Defesa do Consumidor</td><td>Os mesmos</td></tr>
</tbody>
</table>
<p>Os valores são da Confi Neotrust, que mede o e-commerce brasileiro.</p>

<h2>A Cyber Monday é grande no Brasil?</h2>
<p>É menor que a Black Friday, mas em 2026 cresceu mais. Em 30 de novembro, segundo a Confi Neotrust, foram R$ 1,99 bilhão em vendas no e-commerce e 6,11 milhões de pedidos, uma média de R$ 326,20 por pedido. O valor é pouco mais de um terço do que vendeu a sexta-feira. Um cuidado com a alta de 23,2%: em 2026 a data caiu junto com o pagamento da primeira parcela do 13º, que em 2025 saiu na sexta da Black Friday (TOTVS).</p>
<p>Nos Estados Unidos é o contrário: a segunda-feira é o dia do ano em que as lojas online mais vendem, em valor. Em 2026, a Adobe mediu US$ 15,6 bilhões na Cyber Monday e US$ 13,1 bilhões na Black Friday.</p>
<p>Por aqui, o nome "Cyber Monday" ainda aparece pouco, mas está crescendo: a Cuponation contou 7 promoções com esse nome ou "Cyber Week" em 2024 e 23 em 2025, entre os maiores varejistas que acompanha. O que mais se vê é a campanha de Black Friday esticada: em 2025, a da Amazon foi até a segunda, 1º de dezembro, e a do Mercado Livre, até o dia 2 (IstoÉ Dinheiro). Nem toda loja estica: em 2026, a da Shopee foi anunciada só até o domingo, dia 29 (InvestNews).</p>

<h2>De onde vem a Cyber Monday?</h2>
<p>O nome foi lançado em 2005 nos Estados Unidos pela Shop.org, o braço de comércio eletrônico da National Retail Federation, a federação do varejo americano. A entidade tinha notado que as vendas das lojas online subiam na segunda-feira depois do feriado de Ação de Graças. A segunda-feira ganhou um nome e virou data de promoção das lojas virtuais.</p>
<p>A divisão original era esta: Black Friday para a loja de rua, Cyber Monday para a loja online. Hoje as duas acontecem na internet e na loja física, e a diferença ficou mais no calendário do que no tipo de loja.</p>

<h2>Quais são os seus direitos na Cyber Monday?</h2>
<p>Os mesmos de qualquer dia. Em compra pela internet, o art. 49 do Código de Defesa do Consumidor dá 7 dias, contados do recebimento do produto, para desistir sem dar motivo. A Senacon explica que, na devolução da compra inteira, o reembolso inclui o frete de envio, e a loja não pode cobrar o frete da volta. Veja o caminho em cada loja em <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento na compra online</a>.</p>
<p>A oferta anunciada obriga a loja (CDC, art. 30), com uma exceção: o <a href="/blog/loja-cancelou-compra-preco-errado">erro grosseiro de preço</a>. Desconto sobre preço que nunca existiu é publicidade enganosa (art. 37). Guarde print da oferta e do pagamento. Se o pacote atrasar, o passo a passo está em <a href="/blog/compra-online-nao-chegou-o-que-fazer">compra online não chegou: o que fazer</a>.</p>

<h2>O que o Tem Descontos faz na Cyber Monday?</h2>
<p>O mesmo de todos os dias: a oferta passa pelas regras abaixo antes de ir para o grupo, das 8h à meia-noite. Quando não dá para ler os dados do produto na loja, essa parte fica de fora.</p>
<table>
<thead><tr><th>O que conferimos</th><th>O que acontece se falhar</th></tr></thead>
<tbody>
<tr><td>Preço anunciado contra o preço na própria loja</td><td>Mais de 3% abaixo do preço da loja sem cupom que explique: oferta descartada</td></tr>
<tr><td>Produto do link contra o produto do texto</td><td>Nome ou quantidade diferente: oferta descartada</td></tr>
<tr><td>Shopee: nota e vendas do produto</td><td>Só sai com nota 4,5 ou mais e 50 vendas ou mais</td></tr>
<tr><td>Destino do link</td><td>Sempre a loja oficial</td></tr>
</tbody>
</table>
<p>Quem somos e como trabalhamos está em <a href="/sobre">sobre o Tem Descontos</a>.</p>

<h2>Resumo para não esquecer</h2>
<ul>
<li>Cyber Monday 2027: segunda-feira, 29 de novembro. Em 2028: 27 de novembro.</li>
<li>Nos eletrônicos, a sexta teve o preço melhor em 2025; a segunda é a segunda chance.</li>
<li>No e-commerce brasileiro, vendeu R$ 1,99 bilhão em 2026, pouco mais de um terço da sexta de Black Friday.</li>
<li>Compare com o preço da sexta, teste o mesmo cupom e veja o prazo de entrega.</li>
<li>Os 7 dias de arrependimento valem normalmente.</li>
</ul>`,
  },
  {
    slug: "frete-gratis-amazon-mercado-livre-shopee",
    titulo: "Frete grátis na Amazon, Mercado Livre, Shopee e Magalu: valor mínimo e o que fica de fora",
    metaTitle: "Frete grátis: valor mínimo na Amazon, Shopee e Mercado Livre",
    metaDescription: "R$ 19 no Mercado Livre, R$ 99 no app do Magalu, cupom na Shopee e mínimo mostrado no carrinho na Amazon: as regras do frete grátis e o que fica de fora.",
    resumo: "Valor mínimo, teto e exceções do frete grátis em quatro lojas, o que muda com assinatura, e um roteiro para descobrir por que o seu carrinho ainda cobra entrega.",
    resumoRapido: [
      "Amazon: frete grátis a partir de um valor mínimo em produtos elegíveis enviados por ela. A central de ajuda não informa mais o número: ele aparece no fechamento do pedido.",
      "Mercado Livre: a partir de R$ 19, mas não em todo anúncio; Supermercado e Compras Internacionais ficam de fora.",
      "Shopee: funciona por cupom, só no aplicativo, com valor mínimo por loja e desconto de até R$ 20 no frete.",
      "Magalu: no aplicativo, a partir de R$ 99 na maioria das categorias, menos na região Norte e em produtos vendidos e entregues por lojas parceiras."
    ],
    dataPublicacao: "2026-11-10",
    revisadoEm: "novembro de 2026",
    conferidoEm: "dezembro de 2026",
    dataRevisao: "2026-12-28",
    tags: ["frete grátis", "frete grátis amazon", "frete grátis mercado livre", "frete grátis shopee", "frete grátis magalu", "valor mínimo frete grátis"],
    servico: "cupom-da-amazon-como-usar",
    categoria: "ofertas-e-cupons",
    imagem: "/blog/frete-gratis-amazon-mercado-livre-shopee.webp",
    faq: [
      { q: "A partir de quanto o frete é grátis na Amazon?", a: "A Amazon dá frete grátis a partir de um valor mínimo em produtos elegíveis enviados por ela, mas a central de ajuda não informava o número em 28 de dezembro de 2026. A página da promoção de primeiro pedido citava R$ 19. O mínimo que vale é o que aparece no fechamento do seu pedido." },
      { q: "A partir de quanto o frete é grátis no Mercado Livre?", a: "O frete grátis do Mercado Livre começa em compras de R$ 19, mas não vale para todo anúncio. Pela página oficial, consultada em novembro de 2026, depende de outros fatores e deixa de fora Supermercado e Compras Internacionais. O anúncio com o benefício mostra uma legenda verde." },
      { q: "Como ter frete grátis na Shopee?", a: "Com cupom de frete grátis, que só funciona no aplicativo e em pedidos acima do valor mínimo, contado por loja. Pela central de ajuda, o cupom desconta até R$ 20 do frete: acima disso, você paga a diferença." },
      { q: "Por que meu pedido passou do valor mínimo e ainda cobra frete?", a: "Os motivos estão nas regras das lojas: produto enviado pelo vendedor e não pela loja, itens de lojas diferentes somados no carrinho, categoria excluída, região não atendida ou opção de entrega rápida selecionada no lugar da grátis." },
      { q: "A loja pode cobrar frete diferente do anunciado?", a: "A loja tem que cumprir o frete que anunciou: pelo art. 30 do Código de Defesa do Consumidor, a oferta obriga quem a fez. O Decreto 7.962/2013 também exige que o site discrimine no preço as despesas de entrega." },
    ],
    fontes: [
      { nome: "Amazon, central de ajuda: pedido com frete grátis da Amazon (consultada em 28/12/2026)", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=GZXW7X6AKTHNUP6H" },
      { nome: "Amazon: regras do frete grátis no primeiro pedido (consultada em 28/12/2026)", url: "https://www.amazon.com.br/fretegratis" },
      { nome: "Amazon, central de ajuda: benefícios de entrega do Amazon Prime", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=GRPQFCNVUDYCBG24" },
      { nome: "Mercado Livre: frete grátis (consultada em novembro de 2026; hoje pede login)", url: "https://www.mercadolivre.com.br/l/fretegratis" },
      { nome: "Mercado Livre, Central de Vendedores: frete grátis a partir de R$ 19", url: "https://vendedores.mercadolivre.com.br/nota/frete-gratis-a-partir-de-r-19-o-que-muda-pro-vendedor" },
      { nome: "Mercado Livre, central de ajuda: Termos e condições da Contratação de Assinaturas (Meli+)", url: "https://www.mercadolivre.com.br/ajuda/Terminos-y-condiciones-de-Meli-mas_30487" },
      { nome: "Mercado Livre: página do Meli+", url: "https://www.mercadolivre.com.br/assinaturas/melimais" },
      { nome: "Shopee, central de ajuda: cupons de frete grátis", url: "https://help.shopee.com.br/portal/4/article/76220" },
      { nome: "Shopee, central de ajuda: ShopeeVIP", url: "https://help.shopee.com.br/portal/4/article/223874" },
      { nome: "Magazine Luiza: regra do frete grátis no aplicativo", url: "https://especiais.magazineluiza.com.br/app-webviews/regra-frete-gratis/" },
      { nome: "Mercado&Consumo: Mercado Livre zera frete para pedidos a partir de R$ 19 (2025)", url: "https://mercadoeconsumo.com.br/06/06/2025/ecommerce/na-disputa-do-e-commerce-mercado-livre-zera-frete-para-pedidos-a-partir-de-r-19/" },
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
      { nome: "Decreto 7.962/2013, comércio eletrônico (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm" },
    ],
    conteudo: `<p>O frete decide muita compra. Um produto mais barato com entrega cara perde para outro mais caro com entrega grátis, e cada loja escreve a regra de um jeito. Voltei às páginas oficiais em 28 de dezembro de 2026, e duas mudaram: a central de ajuda da Amazon não diz mais qual é o valor mínimo, e a página de frete grátis do Mercado Livre passou a pedir login. <strong>O frete grátis começa em R$ 19 no Mercado Livre e em R$ 99 no aplicativo do Magalu na maioria das categorias; na Shopee depende de um cupom que desconta até R$ 20 do frete; e na Amazon existe um valor mínimo para produtos enviados por ela, que você confere no fechamento do pedido.</strong> Nas quatro há exceções, e é nelas que o frete costuma reaparecer.</p>

<h2>A partir de quanto o frete é grátis em cada loja?</h2>
<p>A tabela resume a regra para quem não tem assinatura. Valores mudam, e o que vale é o que aparece no seu carrinho, com o seu CEP.</p>
<table>
<thead><tr><th>Loja</th><th>Valor mínimo</th><th>O que fica de fora</th></tr></thead>
<tbody>
<tr><td>Amazon</td><td>Existe, mas a ajuda não informa o número; aparece no fechamento do pedido</td><td>Produtos enviados pelo próprio vendedor</td></tr>
<tr><td>Mercado Livre</td><td>R$ 19, considerando "diversos fatores"</td><td>Supermercado e Compras Internacionais</td></tr>
<tr><td>Shopee</td><td>O do cupom de frete grátis, contado por loja</td><td>Compra pelo site; frete acima de R$ 20 (você paga a diferença); vendedores sem o cupom</td></tr>
<tr><td>Magalu</td><td>No aplicativo: R$ 99 na maioria das categorias, R$ 49 em Mercado e R$ 799 em Móveis</td><td>Região Norte e produtos vendidos e entregues por lojas parceiras</td></tr>
</tbody>
</table>

<h2>Como funciona o frete grátis na Amazon?</h2>
<p>A central de ajuda diz hoje que "todos os pedidos a partir de um determinado valor com produtos elegíveis enviados pela Amazon se qualificam para o Frete GRÁTIS". Em novembro, a mesma regra trazia o número: R$ 19. Ele saiu dessa página, mas continua em outra, a da promoção de primeiro pedido, que fala em cobrança de frete para "cada novo pedido de valor abaixo de R$ 19". Essa segunda página traz "©2020" no rodapé das regras, sinal de que pode ser antiga. Como as duas são da própria Amazon e não dizem a mesma coisa, não dá para tratar R$ 19 como garantido. A ajuda também avisa que o benefício "pode ser revogado ou alterado a qualquer momento".</p>
<p>O que está claro nas regras:</p>
<ul>
<li><strong>Quem envia decide.</strong> Produto enviado pelo vendedor parceiro não entra na soma do mínimo e pode ter frete próprio, definido por ele. Na página do produto, veja a linha que diz quem envia.</li>
<li><strong>É preciso escolher a opção grátis.</strong> No fechamento, a entrega "Frete GRÁTIS" é uma das opções da lista. Se uma mais rápida estiver marcada, o frete é cobrado.</li>
<li><strong>A opção grátis pode demorar mais.</strong> A Amazon envia o pedido quando todos os itens estiverem disponíveis, inclusive os de pré-venda.</li>
<li><strong>O primeiro pedido tem regra própria.</strong> Quem criou a conta e nunca comprou na Amazon.com.br pode ter frete grátis sem valor mínimo, uma única vez, na entrega padrão.</li>
</ul>
<p>Com o Amazon Prime, os produtos elegíveis têm entrega grátis sem valor mínimo. Para quem compra pouco ou já junta os pedidos, isso pode não pagar a mensalidade: a conta completa está em <a href="/blog/amazon-prime-vale-a-pena">Amazon Prime vale a pena?</a> Se o seu pedido vai usar cupom, veja como ele entra no total no guia <a href="/guias/cupom-da-amazon-como-usar">cupom da Amazon: como usar</a>.</p>

<h2>Como funciona o frete grátis no Mercado Livre?</h2>
<p>O mínimo é de R$ 19, mas passar dele não garante o benefício. Em 28 de dezembro de 2026, confirmamos o valor na Central de Vendedores, que fala em "implementação permanente do Frete Grátis a partir de R$ 19". As exceções vêm da nossa consulta de novembro, quando a página de frete grátis ainda abria sem login. Ela dizia que "o benefício do frete grátis está disponível em compras a partir de R$ 19 e leva em consideração diversos fatores". Antes de junho de 2025, o mínimo era de R$ 79.</p>
<p>Para saber se o anúncio tem o benefício, a orientação dessa página era procurar a legenda verde no detalhe do anúncio ou verificar no carrinho. Supermercado e Compras Internacionais ficavam de fora. Se a compra der problema na entrega, o caminho está em <a href="/blog/compra-garantida-mercado-livre">Compra Garantida do Mercado Livre</a>.</p>

<h2>Como funciona o frete grátis na Shopee?</h2>
<p>O frete grátis da Shopee é um cupom, e não uma regra automática. A central de ajuda informa que "o uso é exclusivo do aplicativo e exige gasto mínimo". Cinco detalhes explicam a maioria das surpresas:</p>
<ul>
<li><strong>O mínimo é por loja.</strong> Produtos de vendedores diferentes no mesmo carrinho não somam: cada loja tem a sua conta.</li>
<li><strong>O cupom cobre até R$ 20.</strong> Se o frete for de R$ 27, você paga R$ 7. A ajuda pede para confirmar o teto do dia na página de frete grátis.</li>
<li><strong>Há limite por semana.</strong> São 10 cupons de frete grátis por semana, e um cupom serve para até 3 pacotes do mesmo pedido.</li>
<li><strong>Nem todo vendedor participa.</strong> O cupom pode não estar disponível em todas as lojas.</li>
<li><strong>É preciso aplicar.</strong> O cupom é selecionado em "Cupom de desconto", antes de finalizar.</li>
</ul>
<p>Se o cupom aparece e não entra no pedido, os motivos estão em <a href="/blog/cupom-shopee-e-mercado-livre-como-usar">cupom da Shopee e do Mercado Livre: como usar</a>.</p>

<h2>E no Magalu?</h2>
<p>A regra publicada vale para compras no aplicativo: R$ 99 na maioria das categorias, R$ 49 em Mercado e R$ 799 em Móveis. Ela exclui a região Norte e os produtos vendidos e entregues por lojas parceiras. Como o Magalu também funciona como marketplace, veja na página do produto quem vende e quem entrega antes de contar com o frete grátis.</p>

<h2>Assinatura com frete grátis: o que cada uma promete?</h2>
<p>Amazon, Mercado Livre e Shopee têm assinatura que mexe no frete. Nenhuma das três libera tudo:</p>
<table>
<thead><tr><th>Assinatura</th><th>O que muda no frete</th><th>O limite</th></tr></thead>
<tbody>
<tr><td>Amazon Prime</td><td>Grátis sem valor mínimo e com entrega mais rápida</td><td>Só produtos com o selo Prime; envio feito pelo vendedor fica de fora</td></tr>
<tr><td>Meli+ (Mercado Livre)</td><td>Grátis nos envios rápidos a partir de R$ 19</td><td>Só produtos com a etiqueta Meli+; cobre até R$ 15 por envio</td></tr>
<tr><td>ShopeeVIP</td><td>Cupons de frete grátis sem limite de quantidade, em compras acima de R$ 10</td><td>Desconto de até R$ 20 no frete de cada pedido</td></tr>
</tbody>
</table>
<p>O ShopeeVIP custava R$ 9,90 por mês nas páginas da Shopee em 31 de dezembro de 2026, com renovação automática; os limites, a conta e o plano VIP+ estão em <a href="/blog/shopeevip-vale-a-pena">ShopeeVIP vale a pena?</a> Os planos do Mercado Livre e a conta para decidir estão em <a href="/blog/meli-mais-vale-a-pena">Meli+ vale a pena?</a> Antes de assinar qualquer uma, some o frete que você pagou nos últimos três meses naquela loja: se a média por mês for menor que a mensalidade, a assinatura não se paga só pelo frete.</p>

<h2>Por que o pedido passou do mínimo e ainda cobra frete?</h2>
<p>A resposta costuma estar em uma das regras acima. Confira nesta ordem:</p>
<ol>
<li><strong>Quem envia cada item?</strong> Na Amazon e no Magalu, o que é entregue por vendedor parceiro segue outra regra.</li>
<li><strong>Os itens são da mesma loja?</strong> Na Shopee, o mínimo é contado por vendedor.</li>
<li><strong>A categoria entra?</strong> Supermercado e Compras Internacionais ficam fora no Mercado Livre. Móveis têm mínimo bem maior no Magalu.</li>
<li><strong>Você está no aplicativo?</strong> As regras da Shopee e do Magalu valem para compras feitas nele.</li>
<li><strong>A entrega marcada é a grátis?</strong> A opção rápida pode estar selecionada no lugar dela.</li>
<li><strong>O endereço é atendido?</strong> A regra do Magalu, por exemplo, exclui a região Norte.</li>
</ol>

<h2>Frete grátis é sempre o melhor negócio?</h2>
<p>Frete grátis nem sempre é o menor preço. Entrega tem custo, e alguém paga: às vezes a loja, às vezes o vendedor, às vezes você, dentro do preço do produto. Por isso a comparação certa é pelo total.</p>
<p>Um exemplo com a conta feita. Loja A: produto por R$ 89,90 com frete grátis, total de R$ 89,90. Loja B: o mesmo produto por R$ 74,90 com frete de R$ 9,90, total de R$ 84,80. A loja com frete pago sai R$ 5,10 mais barata. Como engenheiro, eu comparo o total e o prazo, nunca só a etiqueta.</p>
<p>E cuidado com o carrinho completado só para bater o mínimo: gastar R$ 15 a mais em algo de que você não precisa, para economizar R$ 8 de frete, é prejuízo de R$ 7.</p>

<h2>O que a lei diz sobre o frete anunciado?</h2>
<p>Que ele precisa ser cumprido e estar claro antes do pagamento. O art. 30 do Código de Defesa do Consumidor diz que toda informação ou publicidade suficientemente precisa "obriga o fornecedor que a fizer veicular ou dela se utilizar e integra o contrato que vier a ser celebrado". Se o anúncio promete frete grátis e a cobrança aparece no fim, guarde o print. Os canais, na ordem certa, estão em <a href="/blog/como-reclamar-de-compra-online">como reclamar de compra online</a>.</p>
<p>O Decreto 7.962/2013, que trata do comércio eletrônico, exige no art. 2º, inciso IV, a "discriminação, no preço, de quaisquer despesas adicionais ou acessórias, tais como as de entrega ou seguros".</p>
<p>E se você desistir da compra dentro dos 7 dias do art. 49, o frete também entra na devolução. Detalhes em <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento na compra online</a>.</p>

<h2>O que o Tem Descontos confere sobre frete?</h2>
<p>Sendo direto: o frete depende do seu CEP, e isso nós não temos como conferir por você. Quando a oferta informa frete grátis, a mensagem do grupo repete a informação e, quando identificamos que é só para assinante Prime ou Meli+, avisa.</p>
<p>O que conferimos é o preço do produto nas ofertas que selecionamos nos canais: na Amazon, no Mercado Livre e na Shopee, quando a página ou o sistema da loja responde, a oferta anunciada mais de 3% abaixo do preço da loja, sem cupom que explique a diferença, é descartada. No Magalu não fazemos essa leitura de preço. O frete fica com você, em três passos: simule com o seu CEP, veja quem vende e quem envia, e confira o total na última tela.</p>

<h2>Resumo para não esquecer</h2>
<ul>
<li>Amazon: mínimo no fechamento do pedido, só em produtos enviados por ela; Prime tira o mínimo nos produtos com o selo.</li>
<li>Mercado Livre: a partir de R$ 19, com exceções; procure a legenda verde.</li>
<li>Shopee: cupom no aplicativo, mínimo por loja, desconto de até R$ 20 no frete.</li>
<li>Magalu: no aplicativo, a partir de R$ 99 na maioria das categorias, fora região Norte e lojas parceiras.</li>
<li>Compare o total, e não a etiqueta de frete grátis.</li>
</ul>`,
  },
  {
    slug: "cashback-como-funciona",
    titulo: "Cashback: como funciona e quando vale a pena usar",
    metaTitle: "Cashback: como funciona e quando vale a pena usar",
    metaDescription: "Cashback devolve parte do valor da compra, mas tem prazo, valor mínimo de resgate e regras que anulam o saldo. Veja como funciona e quando vale a pena usar.",
    resumo: "Cashback é dinheiro de volta pago com parte da comissão da loja. Veja como ativar, quanto demora, o que faz o saldo ser cancelado e quando compensa.",
    resumoRapido: [
      "Cashback é a devolução de parte do valor da compra, paga por um site ou aplicativo parceiro com o dinheiro que a loja paga a ele.",
      "Tem que ativar antes de comprar; o saldo entra como pendente e só vira dinheiro depois que a loja confirma.",
      "Cupom de fora, comparador de preço aberto no meio da compra, troca de pagamento e devolução costumam cancelar o cashback.",
      "Vale a pena quando o total com cashback é menor que o total com o melhor cupom, e só para compra que você já ia fazer."
    ],
    dataPublicacao: "2026-11-10",
    revisadoEm: "novembro de 2026",
    tags: ["cashback", "cashback como funciona", "cashback vale a pena", "cashback não caiu", "cashback ou cupom"],
    servico: "cupom-da-amazon-como-usar",
    categoria: "ofertas-e-cupons",
    imagem: "/blog/cashback-como-funciona.webp",
    faq: [
      { q: "O que é cashback?", a: "É a devolução de uma parte do valor da compra. Em sites e aplicativos de cashback, a loja paga uma comissão ao parceiro que levou o cliente, e o parceiro divide esse valor com quem comprou." },
      { q: "Quanto tempo o cashback demora para cair?", a: "Varia por programa e por loja. No Méliuz, a loja leva alguns dias para avisar da compra e o saldo fica pendente até a confirmação, que em algumas lojas leva até 90 ou 120 dias. O Inter informa que em casos excepcionais o pagamento pode demorar até 120 dias." },
      { q: "Por que meu cashback foi cancelado?", a: "Os motivos mais citados nas regras dos programas são: usar cupom que não é do programa, abrir comparador de preço ou outro link durante a compra, trocar a forma de pagamento, alterar, cancelar ou devolver o pedido." },
      { q: "Dá para usar cupom e cashback juntos?", a: "Só quando o cupom é o que o próprio programa de cashback oferece. Cupom de fora costuma anular o cashback. Por isso vale fazer a conta e escolher o que dá o menor total." },
      { q: "O Tem Descontos dá cashback?", a: "O Tem Descontos não dá cashback: nós divulgamos ofertas com link de afiliado e conferimos o preço na loja. Se você ativar um cashback antes de comprar, a comissão daquela compra vai para o programa de cashback, e está tudo certo." },
    ],
    fontes: [
      { nome: "Méliuz: como funciona", url: "https://www.meliuz.com.br/como-funciona" },
      { nome: "Méliuz, blog: o que é cashback", url: "https://www.meliuz.com.br/blog/o-que-e-cashback/" },
      { nome: "Inter, central de ajuda: como funciona o cashback no Shopping do Inter", url: "https://ajuda.inter.co/cashback/como-funciona-o-cashback-no-shopping-do-inter" },
      { nome: "Cuponomia: termos de uso", url: "https://www.cuponomia.com.br/termos-uso" },
      { nome: "Cuponomia: perguntas frequentes", url: "https://www.cuponomia.com.br/perguntas-frequentes" },
      { nome: "Magazine Luiza: Dinheiro de Volta", url: "https://especiais.magazineluiza.com.br/dinheirodevolta/" },
      { nome: "PicPay, central de ajuda: cashback nas lojas parceiras", url: "https://meajuda.picpay.com/hc/pt-br/articles/4411050744467" },
      { nome: "Shopee, central de ajuda: Moedas Shopee", url: "https://help.shopee.com.br/portal/4/article/76257" },
      { nome: "Mercado Pago, blog: como receber cashback em Meli Dólar", url: "https://www.mercadopago.com.br/blog/como-receber-cashback-meli-dolar" },
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
    ],
    conteudo: `<p>"Ganhe 10% de volta" parece desconto, mas funciona de outro jeito: você paga o preço cheio hoje e recebe uma parte depois, se cumprir as regras. <strong>Cashback é a devolução de parte do valor da compra, paga por um programa parceiro da loja; vale a pena quando o total com cashback fica menor que o total com o melhor cupom, e só em compra que você já ia fazer.</strong> O que mais dá problema é o saldo que não cai, e quase sempre por um detalhe na hora de comprar.</p>

<h2>O que é cashback e de onde vem o dinheiro?</h2>
<p>Cashback quer dizer "dinheiro de volta". Você compra, e uma parte do valor volta para você depois. O dinheiro não aparece do nada: a loja paga uma comissão a quem levou o cliente até ela, e o programa de cashback divide essa comissão com o cliente.</p>
<p>O Méliuz explica assim: "As lojas parceiras pagam para anunciar no site e no app do Méliuz e nós dividimos esse valor com quem comprou." É o mesmo mecanismo do link de afiliado, com a diferença de que parte da comissão volta para o comprador. Explicamos esse mecanismo em <a href="/blog/link-de-afiliado-o-preco-muda">link de afiliado: o preço muda para quem compra?</a></p>

<h2>Como o cashback funciona, passo a passo?</h2>
<ol>
<li><strong>Você ativa antes de comprar.</strong> Entra no site ou aplicativo do programa, escolhe a loja e clica em ativar. O programa abre a loja em uma janela própria.</li>
<li><strong>Compra nessa mesma janela.</strong> O Méliuz orienta concluir a compra no site da loja que é aberto automaticamente pela ativação. Sair dele no meio do caminho é o erro mais comum.</li>
<li><strong>O saldo aparece como pendente.</strong> A loja leva alguns dias para avisar o programa da compra.</li>
<li><strong>A loja confirma.</strong> Só depois de passar o prazo de troca e devolução a loja libera, e o saldo vira confirmado. Esse prazo varia por loja.</li>
<li><strong>Você resgata.</strong> Com saldo confirmado acima do mínimo, pede a transferência para a sua conta.</li>
</ol>
<p>O cálculo costuma ser sobre o valor dos produtos, sem o frete.</p>

<h2>Quais são os prazos e o mínimo de cada programa?</h2>
<p>Estas são as regras que as páginas oficiais informavam em novembro de 2026. Todas podem mudar.</p>
<table>
<thead><tr><th>Programa</th><th>Quando o saldo aparece</th><th>Resgate</th><th>O que as regras destacam</th></tr></thead>
<tbody>
<tr><td>Méliuz</td><td>Alguns dias para aparecer como pendente; confirmação varia por loja</td><td>Mínimo de R$ 20 em saldo confirmado</td><td>Comprar na janela aberta pela ativação</td></tr>
<tr><td>Cuponomia</td><td>Pendente em até 5 dias</td><td>Mínimo de R$ 20</td><td>Não usar outra plataforma de cupom, cashback ou comparador de preço</td></tr>
<tr><td>Shopping do Inter</td><td>No aplicativo do Inter, até 1 dia útil com cartão Inter, Pix ou débito e 30 dias com outros cartões; no site da loja, até 30 dias; em casos excepcionais, até 120 dias</td><td>Na conta do Inter</td><td>Fazer a compra do início ao fim a partir do Shopping, sem cupons de terceiros</td></tr>
<tr><td>PicPay</td><td>Varia por loja</td><td>Na conta do PicPay</td><td>Usar apenas cupons oferecidos pelo PicPay</td></tr>
</tbody>
</table>

<h2>Por que o cashback não caiu?</h2>
<p>Quase sempre porque a loja não conseguiu ligar a sua compra ao programa, ou porque o pedido mudou depois. As regras dos programas repetem os mesmos motivos:</p>
<ul>
<li><strong>Carrinho montado antes de ativar.</strong> Produto que já estava no carrinho pode não contar. Ative primeiro, monte o carrinho depois.</li>
<li><strong>Outro link no meio da compra.</strong> Abrir comparador de preço, site de cupom ou e-mail da loja depois da ativação troca a origem da visita.</li>
<li><strong>Cupom de fora.</strong> O PicPay pede para usar apenas cupons oferecidos por ele. A Cuponomia pede para não usar nenhuma outra plataforma de cupom ou cashback.</li>
<li><strong>Aplicativo da loja.</strong> Em algumas lojas, a compra pelo aplicativo não vale. A regra está na página da loja dentro do programa.</li>
<li><strong>Pedido alterado.</strong> O PicPay resume: quem altera a forma de pagamento, pede devolução, troca ou cancela a compra tem o cashback anulado.</li>
<li><strong>Bloqueador de anúncios.</strong> A Cuponomia inclui bloqueadores na lista do que não usar.</li>
</ul>
<p>Se você seguiu tudo e o saldo não apareceu no prazo, abra uma reclamação no próprio programa com o número do pedido. E guarde print das condições no dia da compra: pelo art. 30 do Código de Defesa do Consumidor, a oferta anunciada "obriga o fornecedor que a fizer veicular".</p>

<h2>Cashback da própria loja é a mesma coisa?</h2>
<p>Não exatamente. Algumas lojas devolvem em saldo que só pode ser usado nelas mesmas. Funciona mais como desconto na próxima compra do que como dinheiro.</p>
<ul>
<li><strong>Shopee.</strong> As Moedas Shopee valem desconto: cada 100 moedas equivalem a R$ 1, e podem abater até 25% do valor da compra. Não viram dinheiro na conta. Mais em <a href="/blog/cupom-shopee-e-mercado-livre-como-usar">cupom da Shopee e do Mercado Livre</a>.</li>
<li><strong>Mercado Livre e Mercado Pago.</strong> O cashback em Meli Dólar depende da assinatura Meli+ e de pagar com o cartão Mercado Pago no crédito. Percentuais e limites estão em <a href="/blog/meli-mais-vale-a-pena">Meli+ vale a pena?</a></li>
<li><strong>Magalu.</strong> O programa Dinheiro de Volta credita o valor no MagaluPay. Confira o prazo na página da oferta.</li>
</ul>
<p>Antes de contar com esse saldo, veja se ele tem validade e onde pode ser usado.</p>

<h2>Cashback ou cupom: qual escolher?</h2>
<p>O que der o menor total, lembrando que o cupom desconta na hora e o cashback só depois, e com condições. Faça a conta dos dois.</p>
<p>Um exemplo. Compra de R$ 300 em produtos. Opção 1: cupom de R$ 30, você paga R$ 270 hoje. Opção 2: cashback de 5%, você paga R$ 300 hoje e recebe R$ 15 semanas depois, se nada for cancelado. O cupom ganha por R$ 15, e sem espera. Com cashback de 12% (R$ 36), o cashback ganha por R$ 6, desde que você possa esperar e cumpra as regras.</p>
<p>Como engenheiro, eu coloco um desconto na conta do cashback: dinheiro que pode não chegar vale menos que desconto que já saiu do preço. Três perguntas ajudam:</p>
<ol>
<li>Eu já ia comprar esse produto, nessa loja, por esse preço? Cashback não transforma compra desnecessária em economia.</li>
<li>O preço da loja com cashback é o menor? Às vezes outra loja vende mais barato sem devolver nada. Veja <a href="/blog/historico-de-preco-como-consultar">como consultar o histórico de preço</a>.</li>
<li>O saldo vai passar do mínimo de resgate? R$ 6 parados em uma conta que só libera a partir de R$ 20 ainda não são seus.</li>
</ol>
<p>Um aviso sobre o nome: em 2026 a Receita Federal passou a chamar de "cashback" a restituição automática do Imposto de Renda. É outro assunto, sem relação com compra em loja.</p>

<h2>O Tem Descontos dá cashback?</h2>
<p>Não, e é melhor deixar claro. Nós ganhamos comissão das lojas quando alguém compra pelos links do grupo, e essa comissão é o que mantém o grupo de graça. Não devolvemos parte dela, e o Programa de Associados da Amazon proíbe que associados ofereçam esse tipo de incentivo.</p>
<table>
<thead><tr><th>O que nós fazemos</th><th>O que um programa de cashback faz</th></tr></thead>
<tbody>
<tr><td>Conferimos o preço na loja antes de enviar a oferta</td><td>Devolve parte do valor depois da compra confirmada</td></tr>
<tr><td>Descartamos oferta com preço mais de 3% abaixo do da loja sem cupom que explique</td><td>Não confere se o preço é bom</td></tr>
<tr><td>Mandamos o cupom junto quando ele existe</td><td>Costuma aceitar só os próprios cupons</td></tr>
<tr><td>Não pedimos cadastro nem dado pessoal</td><td>Exige conta para receber o saldo</td></tr>
</tbody>
</table>
<p>Se você viu uma oferta no grupo e preferir ativar um cashback antes de comprar, a comissão daquela compra vai para o programa de cashback, não para nós. Sem problema: a conta que importa é a sua. Quem somos está em <a href="/sobre">sobre o Tem Descontos</a>.</p>

<h2>Resumo para não esquecer</h2>
<ul>
<li>Cashback é parte da comissão da loja devolvida para você, depois da compra.</li>
<li>Ative antes, compre na janela aberta e não use cupom de fora.</li>
<li>O saldo fica pendente até a loja confirmar; o prazo varia e pode passar de três meses.</li>
<li>Compare o total: cupom desconta na hora, cashback depende de condições.</li>
<li>Saldo que só vale na própria loja funciona como desconto na próxima compra.</li>
</ul>`,
  },
  {
    slug: "calendario-de-promocoes-datas-de-desconto",
    titulo: "Calendário de promoções 2027: as datas de desconto do ano",
    metaTitle: "Calendário de promoções 2027: as datas de desconto do ano",
    metaDescription: "Em 2027, o Dia do Consumidor cai em 15 de março e a Black Friday em 26 de novembro. Veja todas as datas de promoção do ano, com o dia da semana de cada uma.",
    resumo: "As datas de desconto do e-commerce em um lugar só: o calendário de 2027, das datas duplas à Black Friday, as campanhas próprias de cada loja e as datas de 2026 para comparar.",
    resumoRapido: [
      "Em 2027: Dia do Consumidor na segunda, 15 de março; Dia das Mães em 9 de maio; Black Friday na sexta, 26 de novembro; e Cyber Monday em 29 de novembro.",
      "Datas duplas são as que repetem dia e mês (7.7, 9.9, 10.10, 11.11, 12.12); a mais conhecida, o 11.11, nasceu na China em 2009.",
      "As datas de 2026 (11.11, Black Friday, Cyber Monday e 12.12) já passaram; a tabela delas continua no post para comparar.",
      "Data de promoção não garante desconto: compare com o preço das semanas anteriores."
    ],
    dataPublicacao: "2026-11-10",
    revisadoEm: "novembro de 2026",
    dataRevisao: "2026-12-24",
    tags: ["calendário de promoções", "datas de promoção 2027", "11.11", "12.12", "datas duplas", "dia do consumidor 2027", "black friday 2027"],
    servico: "como-saber-se-a-promocao-e-verdadeira",
    categoria: "ofertas-e-cupons",
    imagem: "/blog/calendario-de-promocoes-datas-de-desconto.webp",
    faq: [
      { q: "Quais são as datas de promoção de 2027?", a: "As principais são o Dia do Consumidor (15 de março), o Dia das Mães (9 de maio), o Dia dos Namorados (12 de junho), o Dia dos Pais (8 de agosto), o Dia das Crianças (12 de outubro), a Black Friday (26 de novembro), a Cyber Monday (29 de novembro) e as datas duplas 7.7, 9.9, 10.10, 11.11 e 12.12." },
      { q: "O que são datas duplas?", a: "São as datas em que o dia e o mês têm o mesmo número, como 7.7, 9.9, 10.10, 11.11 e 12.12. Viraram dias de campanha no e-commerce, com cupons e frete grátis, principalmente em marketplaces." },
      { q: "Quando é a Black Friday 2027?", a: "Em 26 de novembro de 2027, sexta-feira. A Cyber Monday de 2027 cai em 29 de novembro." },
      { q: "Quando é o Dia do Consumidor 2027?", a: "Em 15 de março de 2027, uma segunda-feira. As lojas costumam fazer a Semana do Consumidor em torno da data." },
      { q: "Qual é a melhor data para comprar?", a: "Não existe uma resposta única. Depende do produto e da loja. A melhor data é aquela em que o preço chega ao menor valor do histórico que você acompanhou." },
    ],
    fontes: [
      { nome: "Alizila (Alibaba): histórico do 11.11", url: "https://www.alizila.com/a-brief-history-of-an-online-phenomenon/" },
      { nome: "Magazine Luiza, Blog da Lu: o que é o 11.11", url: "https://www.magazineluiza.com.br/blog-da-lu/c/dl/dlgc/o-que-e-11-11-entenda-a-data-que-virou-referencia-em-descontos/14440/" },
      { nome: "Shopee, blog: datas duplas", url: "https://shopee.com.br/blog/datas-duplas-shopee/" },
      { nome: "Shopee, blog: sobre nós", url: "https://shopee.com.br/blog/sobre-nos/" },
      { nome: "Mercado Livre: página de promoções", url: "https://www.mercadolivre.com.br/l/promocoes" },
      { nome: "Amazon, central de ajuda: Prime Day 2026", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=GUZZFPRQHPWM6DK5" },
      { nome: "Magazine Luiza: Liquidação Fantástica 2026", url: "https://especiais.magazineluiza.com.br/liquidacao-fantastica/" },
      { nome: "Confi Neotrust: projeção para a Black Friday 2026 (2026)", url: "https://www.confi.com.vc/blog/black-friday-2026-projecao-neotrust" },
      { nome: "E-Commerce Brasil: resultado da Black Friday 2026, dados da Confi Neotrust (2026)", url: "https://www.ecommercebrasil.com.br/noticias/black-friday-movimenta-r-1166-bilhoes-no-e-commerce-alta-de-44-segundo-confi" },
      { nome: "Forbes Brasil: datas duplas no e-commerce, dados Confi Neotrust (2026)", url: "https://forbes.com.br/forbes-money/2026/10/datas-duplas-e-commerce-brasil-consumo/" },
      { nome: "Senacon: Black Friday, como identificar descontos enganosos", url: "https://www.gov.br/mj/pt-br/assuntos/noticias/black-friday-saiba-como-identificar-descontos-enganosos" },
    ],
    conteudo: `<p>Promoção boa quase nunca é surpresa: o comércio repete as mesmas datas todo ano, e quem sabe quando elas chegam consegue acompanhar o preço antes. <strong>Em 2027, o calendário começa nas liquidações de janeiro, passa pelo Dia do Consumidor em 15 de março e chega à Black Friday em 26 de novembro. Do 11.11 ao 12.12, as datas de 2026 já passaram.</strong> As tabelas abaixo trazem todas as datas, conferidas no calendário.</p>

<h2>Qual é o calendário de promoções de 2027?</h2>
<p>As datas abaixo são fixas ou seguem regra de calendário (segundo domingo de maio, sexta depois do Dia de Ação de Graças americano). Conferimos uma a uma.</p>
<table>
<thead><tr><th>Mês</th><th>Data</th><th>Dia da semana</th><th>O que é</th></tr></thead>
<tbody>
<tr><td>Janeiro</td><td>Liquidações de início de ano</td><td>Cada loja define</td><td>Queima de estoque depois do Natal (veja se <a href="/blog/liquidacao-de-janeiro-produto-em-promocao-tem-garantia">produto em liquidação tem garantia</a>); é também o mês da <a href="/blog/lista-de-material-escolar-o-que-a-escola-nao-pode-pedir">lista de material escolar</a></td></tr>
<tr><td>Março</td><td>15 de março</td><td>Segunda</td><td>Dia do Consumidor, com a Semana do Consumidor em volta</td></tr>
<tr><td>Maio</td><td>9 de maio</td><td>Domingo</td><td>Dia das Mães</td></tr>
<tr><td>Junho</td><td>12 de junho</td><td>Sábado</td><td>Dia dos Namorados</td></tr>
<tr><td>Julho</td><td>7 de julho (7.7)</td><td>Quarta</td><td>Data dupla; aniversário da Shopee no Brasil</td></tr>
<tr><td>Agosto</td><td>8 de agosto</td><td>Domingo</td><td>Dia dos Pais</td></tr>
<tr><td>Setembro</td><td>9 de setembro (9.9)</td><td>Quinta</td><td>Data dupla</td></tr>
<tr><td>Outubro</td><td>10 de outubro (10.10)</td><td>Domingo</td><td>Data dupla</td></tr>
<tr><td>Outubro</td><td>12 de outubro</td><td>Terça</td><td>Dia das Crianças</td></tr>
<tr><td>Novembro</td><td>11 de novembro (11.11)</td><td>Quinta</td><td>Data dupla</td></tr>
<tr><td>Novembro</td><td>26 de novembro</td><td>Sexta</td><td>Black Friday</td></tr>
<tr><td>Novembro</td><td>29 de novembro</td><td>Segunda</td><td>Cyber Monday</td></tr>
<tr><td>Dezembro</td><td>12 de dezembro (12.12)</td><td>Domingo</td><td>Data dupla</td></tr>
<tr><td>Dezembro</td><td>25 de dezembro</td><td>Sábado</td><td>Natal</td></tr>
</tbody>
</table>
<p>Nenhuma dessas datas obriga a loja a dar desconto. São convenções do comércio, e cada loja decide se participa, quando começa e quando termina.</p>

<h2>Quais foram as datas de promoção do fim de 2026?</h2>
<p>No fim de 2026, as datas de desconto foram o 11.11 (11 de novembro), a Black Friday (27 de novembro), a Cyber Monday (30 de novembro) e o 12.12 (12 de dezembro), antes do Natal.</p>
<table>
<thead><tr><th>Data</th><th>Dia</th><th>O que é</th></tr></thead>
<tbody>
<tr><td>11.11</td><td>Quarta, 11 de novembro</td><td>Data dupla mais conhecida, com campanha em Shopee, Mercado Livre, Magalu e AliExpress</td></tr>
<tr><td>Black Friday</td><td>Sexta, 27 de novembro</td><td>Maior data de vendas do e-commerce no ano</td></tr>
<tr><td>Cyber Monday</td><td>Segunda, 30 de novembro</td><td>Fecha a semana da Black Friday</td></tr>
<tr><td>12.12</td><td>Sábado, 12 de dezembro</td><td>Última data dupla do ano; na Shopee, liquidação de Natal</td></tr>
<tr><td>Natal</td><td>Sexta, 25 de dezembro</td><td>Compras de presente; confira o prazo de entrega e a <a href="/blog/troca-de-presente-de-natal-loja-e-obrigada">regra de troca</a></td></tr>
</tbody>
</table>
<p>O que as datas de 2026 ensinaram está em <a href="/blog/black-friday-2026-quando-e">Black Friday 2027: quando é e como se preparar</a> e em <a href="/blog/cyber-monday-2026-quando-e">Cyber Monday 2027: quando é e o que muda da Black Friday</a>. Se a dúvida é levar antes da sexta, veja <a href="/blog/esquenta-black-friday-comprar-antes-ou-esperar">esquenta Black Friday: comprar antes ou esperar</a>.</p>

<h2>O que são as datas duplas e de onde vem o 11.11?</h2>
<p>Datas duplas são aquelas em que o dia e o mês têm o mesmo número: 7.7, 9.9, 10.10, 11.11, 12.12. Viraram dias de campanha no e-commerce, com cupons e frete grátis concentrados em 24 horas.</p>
<p>A origem é o 11.11. Segundo o Alibaba, a primeira edição foi em 2009, na China: uma liquidação online de 24 horas no Dia dos Solteiros, com 27 lojistas participando. A data deu tão certo que o formato foi copiado para os outros meses.</p>
<p>No Brasil, a Shopee é a loja que mais usa o calendário. Ela dá nome a cada data (o 11.11 é "A Maior Liquida do Ano" e o 12.12 é a "Liquidação de Natal") e informa já ter feito mais de 68 campanhas de datas duplas em seis anos no país. O Mercado Livre e o Magalu também fazem campanha no 11.11, e o Magalu trata a data como esquenta da Black Friday.</p>
<p>O tamanho disso, nos dados da Confi Neotrust: as nove datas duplas de janeiro a setembro de 2026 somaram R$ 14,40 bilhões no e-commerce brasileiro. No 11.11 de 2026, as vendas passaram da projeção: R$ 3,79 bilhões, contra os R$ 3,17 bilhões esperados. Nos quatro dias da Black Friday aconteceu o contrário: R$ 11,66 bilhões, contra R$ 13,3 bilhões projetados.</p>

<h2>Quais são as datas próprias de cada loja?</h2>
<p>Além do calendário comum, cada loja tem campanhas só dela. A tabela mostra quando aconteceram em 2026, para você ter uma ideia da época.</p>
<table>
<thead><tr><th>Loja</th><th>Campanha</th><th>Quando foi em 2026</th></tr></thead>
<tbody>
<tr><td>Amazon</td><td>Prime Day, para <a href="/blog/amazon-prime-vale-a-pena">assinantes Prime</a></td><td>De 1º a 7 de julho</td></tr>
<tr><td>Amazon</td><td>Mega Oferta Amazon Prime</td><td>De 5 a 11 de outubro</td></tr>
<tr><td>Shopee</td><td>7.7, aniversário da chegada ao Brasil</td><td>7 de julho</td></tr>
<tr><td>Magalu</td><td>Liquidação Fantástica</td><td>A partir de 9 de janeiro</td></tr>
<tr><td>AliExpress</td><td>Campanha de aniversário</td><td>De 16 a 25 de março</td></tr>
<tr><td>Mercado Livre</td><td>Liquida nas datas duplas (9.9, 10.10)</td><td>Nas semanas das datas duplas</td></tr>
</tbody>
</table>
<p>As lojas costumam confirmar a data poucas semanas antes. Vale conferir na página oficial de cada uma.</p>

<h2>Data de promoção garante desconto de verdade?</h2>
<p>A data garante campanha, não preço baixo. A Senacon recomenda fazer um acompanhamento prévio dos preços dos produtos que você pretende comprar, usando comparadores e sites que mostram o histórico de valor de cada item.</p>
<p>Com o calendário na mão, isso fica fácil de organizar:</p>
<ol>
<li><strong>Escolha a data pelo produto.</strong> Presente de Dia das Mães se pesquisa em abril, não na véspera.</li>
<li><strong>Comece a anotar o preço quatro semanas antes.</strong> Produto, modelo, loja, preço e data. Mostramos como em <a href="/blog/historico-de-preco-como-consultar">histórico de preço: como consultar e ler</a>.</li>
<li><strong>No dia, compare com o menor preço anotado.</strong> Se o preço da campanha não bate o menor que você já viu, a próxima data dupla chega em um mês.</li>
<li><strong>Desconfie do preço riscado.</strong> O guia <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a> mostra como checar.</li>
</ol>
<p>Como engenheiro, eu gosto do calendário por um motivo simples: ele tira a pressa. Quem sabe que tem outra data no mês seguinte não compra por medo de perder.</p>

<h2>O que o Tem Descontos faz nas datas de promoção?</h2>
<p>O mesmo que nos outros dias, com mais volume. As ofertas saem das 8h à meia-noite, e cada uma passa por esta conferência antes de ir para o grupo:</p>
<table>
<thead><tr><th>O que conferimos</th><th>O que acontece se falhar</th></tr></thead>
<tbody>
<tr><td>Preço anunciado contra o preço na própria loja</td><td>Mais de 3% abaixo do preço da loja sem cupom que explique: oferta descartada</td></tr>
<tr><td>Preço riscado com mais de 70% de desconto</td><td>Se a loja não confirma, o preço riscado sai do post</td></tr>
<tr><td>Shopee: nota e vendas do produto</td><td>Só sai com nota 4,5 ou mais e 50 vendas ou mais</td></tr>
<tr><td>Destino do link</td><td>Sempre a loja oficial, nunca site intermediário</td></tr>
</tbody>
</table>
<p>Nas datas de campanha chegam mais cupons, e eles vão junto com a oferta. Como usar cada um está em <a href="/blog/cupom-shopee-e-mercado-livre-como-usar">cupom da Shopee e do Mercado Livre</a>.</p>

<h2>Resumo para não esquecer</h2>
<ul>
<li>Em 2027: Dia do Consumidor em 15/03, Black Friday em 26/11, Cyber Monday em 29/11.</li>
<li>Datas duplas repetem dia e mês; o 11.11 nasceu na China em 2009.</li>
<li>As datas de 2026, do 11.11 ao 12.12, já passaram.</li>
<li>Cada loja tem campanhas próprias e confirma a data perto do dia.</li>
<li>Data de promoção não garante desconto: acompanhe o preço quatro semanas antes.</li>
</ul>`,
  },
  {
    slug: "como-saber-se-um-site-e-confiavel",
    titulo: "Como saber se um site de compras é confiável antes de pagar",
    metaTitle: "Como saber se um site de compras é confiável: 5 checagens",
    metaDescription: "Confira o endereço, o CNPJ na Receita, o dono do domínio, a reputação e a lista do Procon-SP antes de pagar. Veja os sinais de site falso e o que fazer.",
    resumo: "Cinco checagens gratuitas, em fontes oficiais, para saber se uma loja online existe de verdade antes de pagar. E o que fazer se o site era falso.",
    resumoRapido: [
      "Confira o endereço letra por letra: site falso costuma copiar o nome da loja com uma letra trocada.",
      "Consulte o CNPJ na Receita Federal (grátis) e o dono do domínio no Registro.br.",
      "Veja a reputação no consumidor.gov.br e a lista \"Evite esses sites\" do Procon-SP.",
      "Cadeado no navegador não prova que a loja é honesta, e site que só aceita Pix ou boleto pede cuidado dobrado."
    ],
    dataPublicacao: "2026-11-11",
    revisadoEm: "novembro de 2026",
    tags: ["site confiável", "como saber se um site é confiável", "site falso", "consultar cnpj de loja", "evite esses sites procon", "loja online é segura"],
    servico: "grupo-de-ofertas-no-whatsapp-e-seguro",
    categoria: "seus-direitos",
    imagem: "/blog/como-saber-se-um-site-e-confiavel.webp",
    faq: [
      { q: "Como saber se um site de compras é confiável?", a: "Confira se o endereço é exatamente o da loja, consulte o CNPJ na Receita Federal, veja quem registrou o domínio no Registro.br, pesquise a reputação no consumidor.gov.br e veja se o site está na lista \"Evite esses sites\" do Procon-SP." },
      { q: "O cadeado no navegador garante que o site é seguro?", a: "O cadeado não garante que a loja é de verdade: ele indica só que a conexão é criptografada. Site falso também pode ter cadeado, então ele não prova que a loja existe nem que vai entregar." },
      { q: "Onde consultar o CNPJ de uma loja online?", a: "No site da Receita Federal, no serviço de Comprovante de Inscrição e de Situação Cadastral. A consulta é gratuita e mostra se o CNPJ está ativo. O nome que aparece deve bater com o da loja." },
      { q: "Paguei por Pix em um site falso. O que fazer?", a: "Avise o seu banco o quanto antes e peça a abertura do Mecanismo Especial de Devolução (MED). Segundo o Banco Central, o pedido vale para transações feitas há no máximo 80 dias, em caso de suspeita de fraude." },
      { q: "Site que não está na lista do Procon é confiável?", a: "Ficar fora da lista não prova que o site é confiável. Ela reúne sites e perfis de rede social que não respondem às notificações do Procon-SP, não foram encontrados ou têm indício de fraude, e um golpe novo pode ainda não ter entrado." },
    ],
    fontes: [
      { nome: "Procon-SP: lista Evite esses Sites e Perfis Digitais", url: "https://sistemas.procon.sp.gov.br/evitesite/list/evitesites.php" },
      { nome: "Procon-SP: Portaria Normativa 01/2026, regras da lista, em PDF (2026)", url: "https://www.procon.sp.gov.br/wp-content/uploads/2026/10/Portaria_Normativa_n__01_2026.pdf" },
      { nome: "Decreto 7.962/2013, comércio eletrônico (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm" },
      { nome: "Receita Federal: comprovante de inscrição e de situação cadastral do CNPJ", url: "https://solucoes.receita.fazenda.gov.br/Servicos/cnpjreva/" },
      { nome: "Registro.br: consulta Whois", url: "https://registro.br/tecnologia/ferramentas/whois/" },
      { nome: "NIC.br: 8 formas de identificar se um site é seguro ou falso", url: "https://www.nic.br/noticia/na-midia/8-formas-de-identificar-se-um-site-e-seguro-ou-falso/" },
      { nome: "consumidor.gov.br: empresas participantes e indicadores", url: "https://www.consumidor.gov.br/" },
      { nome: "Senacon, Ministério da Justiça: Black Friday 2025, orientações (2025)", url: "https://www.gov.br/mj/pt-br/assuntos/noticias/black-friday-2025-senacon-orienta-consumidores-a-evitar-golpes-e-comprar-com-seguranca" },
      { nome: "Febraban: golpe da falsa venda, 1º semestre de 2025 (2025)", url: "https://portal.febraban.org.br/noticia/4381/pt-br/" },
      { nome: "Banco Central: guia do Mecanismo Especial de Devolução (MED)", url: "https://www.bcb.gov.br/content/estabilidadefinanceira/pix/Guia_MED.pdf" },
      { nome: "Google: status do site no Navegação segura", url: "https://transparencyreport.google.com/safe-browsing/search?hl=pt_BR" },
      { nome: "Serasa Experian: anúncios falsos na semana da Black Friday 2025 (2025)", url: "https://www.serasaexperian.com.br/sala-de-imprensa/prevencao-a-fraude/anuncios-falsos-disparam-147-na-semana-da-black-friday-aponta-serasa-experian/" },
      { nome: "Procon-SP: balanço da Black Friday 2025 (2025)", url: "https://www.procon.sp.gov.br/black-friday-2025-procon-sp-recebe-mais-de-3-mil-interacoes-e-encontra-irregularidades-em-mais-de-340-estabelecimentos-em-todo-o-estado/" },
    ],
    conteudo: `<p>O preço está ótimo, a loja você nunca viu, e o anúncio apareceu no meio do seu feed. Antes de digitar o cartão ou mandar o Pix, dá para descobrir em cinco minutos se aquela loja existe. <strong>Confira cinco coisas, todas de graça: o endereço do site letra por letra, o CNPJ na Receita Federal, o dono do domínio no Registro.br, a reputação no consumidor.gov.br e a lista "Evite esses sites" do Procon-SP.</strong> Se o endereço não bate, o CNPJ não existe ou o site está na lista do Procon, não compre.</p>

<h2>O que a lei obriga um site de compras a mostrar?</h2>
<p>O Decreto 7.962/2013, que regula o comércio eletrônico, determina no art. 2º que o site mostre, em local de destaque e de fácil visualização, o nome empresarial e o número do CNPJ (ou CPF) de quem vende, além do endereço físico e eletrônico e das informações para contato.</p>
<p>Na prática: role até o rodapé. Loja séria mostra razão social, CNPJ e endereço. Se não tem nada disso, ou se só existe um formulário de contato, o site já está descumprindo a regra antes de vender qualquer coisa.</p>

<h2>Como conferir a loja em 5 passos?</h2>
<table>
<thead><tr><th>O que conferir</th><th>Onde</th><th>O que você quer ver</th></tr></thead>
<tbody>
<tr><td>Endereço do site</td><td>Barra do navegador</td><td>Exatamente o endereço da loja, sem letra a mais ou trocada</td></tr>
<tr><td>CNPJ</td><td>Receita Federal, comprovante de situação cadastral</td><td>Situação ativa e nome igual ao da loja</td></tr>
<tr><td>Dono do domínio</td><td>Registro.br, consulta Whois (sites terminados em .br)</td><td>O mesmo CNPJ do rodapé e um domínio que não foi criado na semana passada</td></tr>
<tr><td>Reputação</td><td>consumidor.gov.br e sites de reclamação</td><td>Empresa que responde e resolve</td></tr>
<tr><td>Lista de sites a evitar</td><td>Procon-SP, "Evite esses sites"</td><td>O site fora da lista</td></tr>
</tbody>
</table>
<h3>1. Leia o endereço letra por letra</h3>
<p>A Febraban alerta para sites clonados com uma pequena alteração no endereço: uma letra a mais, um zero no lugar da letra "o". A orientação é digitar o endereço da loja no navegador em vez de clicar em link recebido por mensagem ou anúncio.</p>
<h3>2. Consulte o CNPJ na Receita Federal</h3>
<p>O serviço de Comprovante de Inscrição e de Situação Cadastral é gratuito e não pede login: você digita o CNPJ que está no rodapé do site e vê se ele existe e se está ativo. Compare o nome que aparece com o nome da loja. CNPJ de uma empresa que não tem relação com o que o site vende é sinal de dado copiado.</p>
<h3>3. Veja quem registrou o domínio</h3>
<p>Para sites terminados em .br, a consulta Whois do Registro.br mostra quem é o titular do domínio. Para empresa, aparecem o nome empresarial e o CNPJ. Vale olhar também há quanto tempo o domínio existe: quanto mais recente, maior o risco. Uma "loja tradicional" com domínio de poucos dias não fecha a conta.</p>
<h3>4. Pesquise a reputação</h3>
<p>No consumidor.gov.br, plataforma do governo federal, o perfil de cada empresa mostra o índice de solução das reclamações, a satisfação de quem reclamou e o prazo médio de resposta. A participação das empresas é voluntária, então não achar a loja lá não prova nada contra ela. Complete a pesquisa em sites de reclamação e leia as queixas mais recentes, não só a nota.</p>
<h3>5. Consulte a lista do Procon-SP</h3>
<p>O Procon-SP mantém a lista "Evite esses sites", hoje chamada "Evite esses Sites e Perfis Digitais", que também inclui perfis de rede social. Entra quem não responde às notificações do órgão, não é encontrado ou tem indício de fraude. Vale para o Brasil todo como consulta. Só não leia ao contrário: a própria regra da lista diz que ficar fora dela não é prova de idoneidade.</p>
<p>Um extra para quem quer ir além: a ferramenta "Navegação segura", do Google, informa se um endereço está marcado como perigoso por vírus ou roubo de dados. Ela não avalia se a loja entrega.</p>

<h2>O cadeado garante que o site é seguro?</h2>
<p>O cadeado não prova que a loja é séria. Ao lado do endereço, ele indica que a conexão entre você e o site é criptografada, e só isso. Em material divulgado pelo NIC.br, o órgão que cuida dos domínios .br, o aviso é que nada impede criminosos de usar o cadeado para o site parecer legítimo.</p>
<p>O cadeado continua sendo necessário: sem ele, não digite dado nenhum. Ele só não é suficiente. Como engenheiro, eu trato o cadeado como o cinto de segurança: obrigatório, mas não me diz quem está dirigindo.</p>

<h2>Quais sinais indicam um site falso?</h2>
<p>Os alertas da Senacon, do Ministério da Justiça, e da Febraban apontam os mesmos sinais:</p>
<ul>
<li><strong>Preço muito abaixo do mercado.</strong> Para a Senacon, oferta extremamente baixa pode indicar fraude ou produto falsificado. Se você acompanha o preço, sabe o que é baixo demais: veja <a href="/blog/historico-de-preco-como-consultar">como consultar o histórico de preço</a>.</li>
<li><strong>Só aceita Pix, boleto ou transferência.</strong> A Senacon explica que golpistas preferem esses meios porque dificultam o reembolso.</li>
<li><strong>Loja recém-criada em rede social.</strong> A Febraban cita perfis novos, com ofertas muito vantajosas e só depoimentos positivos.</li>
<li><strong>Sem CNPJ, sem endereço e sem canal de atendimento.</strong> A Senacon recomenda conferir se o CNPJ está ativo e se há canais de atendimento.</li>
<li><strong>Endereço parecido com o de loja famosa.</strong> É o site clonado do passo 1.</li>
</ul>
<p>Um sinal sozinho pode ser coincidência. Dois ou mais, feche a aba. Golpe também chega por mensagem, e os sinais em grupo de ofertas estão no guia <a href="/guias/grupo-de-ofertas-no-whatsapp-e-seguro">grupo de ofertas no WhatsApp é seguro?</a></p>

<h2>Como pagar com menos risco em loja que você não conhece?</h2>
<p>A Senacon recomenda priorizar o cartão de crédito em loja desconhecida. Se for pagar por Pix, o Banco Central orienta conferir sempre o nome do destinatário antes de confirmar: o aplicativo mostra quem vai receber. Nome de pessoa física ou de empresa diferente da loja é motivo para cancelar.</p>
<p>A comparação completa entre os dois meios está em <a href="/blog/pix-ou-cartao-compra-online">Pix ou cartão na compra online</a>.</p>

<h2>Os golpes aumentam na Black Friday?</h2>
<p>Aumentam, e há números para isso:</p>
<ul>
<li>A Serasa Experian informou que os anúncios falsos subiram 147% na semana da Black Friday de 2025, e que mapeou 103 sites falsos no período.</li>
<li>A Febraban registrou o golpe da falsa venda como o mais relatado por clientes de bancos no 1º semestre de 2025: 174 mil ocorrências, 314% a mais que no mesmo período de 2024.</li>
<li>O Procon-SP recebeu 2.979 reclamações na Black Friday de 2025, contra 2.133 no ano anterior.</li>
</ul>
<p>Em 2027 a data cai em 26 de novembro. O que fazer antes dela está em <a href="/blog/black-friday-2026-quando-e">Black Friday 2027: quando é e como se preparar</a>.</p>

<h2>Paguei e era golpe: o que fazer?</h2>
<ol>
<li><strong>Avise o seu banco na hora.</strong> No Pix, peça a abertura do Mecanismo Especial de Devolução (MED). Segundo o guia do Banco Central, o pedido vale para transações feitas há no máximo 80 dias, e o MED serve para suspeita de fraude. Ele não cobre desacordo com loja verdadeira, como atraso na entrega.</li>
<li><strong>No cartão, conteste a compra</strong> com a operadora e bloqueie o cartão se digitou os dados em site suspeito.</li>
<li><strong>Guarde as provas:</strong> prints do site, do anúncio, da conversa e do comprovante.</li>
<li><strong>Registre boletim de ocorrência</strong> e denuncie o site ao Procon do seu estado.</li>
</ol>
<p>Quanto mais rápido o aviso ao banco, maior a chance de ainda haver dinheiro na conta de destino.</p>

<h2>O que o Tem Descontos faz para você não cair em site falso?</h2>
<table>
<thead><tr><th>O que nós fazemos</th><th>Por que importa</th></tr></thead>
<tbody>
<tr><td>Link sempre para a loja oficial (Amazon, Mercado Livre, Shopee, Magalu), nunca para site intermediário</td><td>A compra acontece na loja, com as proteções dela</td></tr>
<tr><td>Conferimos o preço na própria loja antes de enviar</td><td>Preço mais de 3% abaixo do da loja sem cupom que explique: oferta descartada</td></tr>
<tr><td>Shopee: só produto com nota 4,5 ou mais e 50 vendas ou mais</td><td>Menos risco de vendedor que não entrega</td></tr>
<tr><td>Não pedimos dado pessoal, Pix ou código no privado</td><td>Se alguém pedir em nosso nome, é golpe</td></tr>
</tbody>
</table>
<p>Mesmo assim, confira o endereço antes de pagar: é um hábito de dez segundos. Quem somos está em <a href="/sobre">sobre o Tem Descontos</a>.</p>

<h2>Resumo para não esquecer</h2>
<ul>
<li>Endereço exato, CNPJ ativo, dono do domínio, reputação e lista do Procon-SP: cinco checagens grátis.</li>
<li>A lei obriga o site a mostrar nome empresarial, CNPJ e endereço.</li>
<li>Cadeado é necessário, mas não prova que a loja é honesta.</li>
<li>Preço baixo demais e pagamento só por Pix ou boleto são os sinais mais comuns.</li>
<li>Caiu em golpe no Pix: avise o banco na hora e peça o MED.</li>
</ul>`,
  },
  {
    slug: "compra-online-nao-chegou-o-que-fazer",
    titulo: "Compra online não chegou ou atrasou: o que fazer",
    metaTitle: "Compra online não chegou ou atrasou: o que fazer",
    metaDescription: "O prazo de entrega venceu e a compra não chegou? Veja os 3 direitos do art. 35 do CDC, o caminho em cada loja e como reclamar se a loja não resolver.",
    resumo: "Passou o prazo e o pedido não chegou: você pode exigir a entrega, aceitar outro produto ou cancelar e receber tudo de volta. Veja o caminho em cada loja.",
    resumoRapido: [
      "Atraso na entrega é descumprimento de oferta: pelo art. 35 do CDC você escolhe entre exigir a entrega, aceitar produto equivalente ou cancelar com o dinheiro de volta.",
      "Comece pelo canal da própria loja, por escrito, e guarde protocolo e prints.",
      "Cada loja tem prazo para abrir a reclamação: confira no seu pedido e não deixe passar.",
      "Sem solução: consumidor.gov.br (a empresa tem 10 dias para responder), Procon e Juizado Especial Cível."
    ],
    dataPublicacao: "2026-11-11",
    revisadoEm: "novembro de 2026",
    tags: ["compra não chegou", "pedido atrasado o que fazer", "atraso na entrega", "produto não entregue", "cancelar compra por atraso"],
    servico: "grupo-de-ofertas-no-whatsapp-e-seguro",
    categoria: "seus-direitos",
    imagem: "/blog/compra-online-nao-chegou-o-que-fazer.webp",
    faq: [
      { q: "A compra não chegou no prazo. Posso cancelar?", a: "Pode cancelar, sim: pelo art. 35 do Código de Defesa do Consumidor, se a loja não cumpre a oferta você pode rescindir o contrato e receber de volta o que pagou, com correção. O Procon-SP orienta que esse cancelamento é imediato à solicitação." },
      { q: "A loja pode me obrigar a esperar mais?", a: "A loja não pode obrigar você a esperar mais. A escolha é sua: exigir a entrega, aceitar outro produto equivalente ou cancelar com devolução do valor. A loja pode propor uma nova data, mas você não é obrigado a aceitar." },
      { q: "O pedido aparece como entregue, mas não recebi. E agora?", a: "Avise a loja imediatamente pelo canal oficial e peça o comprovante de entrega. O prazo para contestar costuma ser curto: no Magalu, por exemplo, são 7 dias corridos a partir da data de entrega que consta no pedido." },
      { q: "Tenho direito a indenização por atraso na entrega?", a: "Não automaticamente. O STJ entende que a falha na entrega é, em princípio, descumprimento de contrato, e que o dano moral depende de prova de uma situação excepcional. A devolução do valor pago, com correção, é direito previsto no art. 35." },
      { q: "Posso pedir estorno no cartão se o produto não chegou?", a: "Pode pedir a contestação da compra ao banco emissor, que costuma exigir prova de que você tentou resolver com a loja. Atenção: a Amazon informa que quem contesta a cobrança no cartão perde o direito à Garantia de A a Z." },
    ],
    fontes: [
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
      { nome: "Decreto 7.962/2013, comércio eletrônico (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm" },
      { nome: "Procon-SP: guia de comércio eletrônico", url: "https://www.procon.sp.gov.br/wp-content/uploads/2024/08/Guia_de_Comercio_Eletronico.pdf" },
      { nome: "Senacon, Ministério da Justiça: Black Friday 2025, orientações (2025)", url: "https://www.gov.br/mj/pt-br/assuntos/noticias/black-friday-2025-senacon-orienta-consumidores-a-evitar-golpes-e-comprar-com-seguranca" },
      { nome: "consumidor.gov.br: como funciona", url: "https://www.consumidor.gov.br/pages/principal/como-funciona" },
      { nome: "STJ: falta de estoque não impede consumidor de exigir entrega do produto anunciado (2021)", url: "https://www.stj.jus.br/sites/portalp/Paginas/Comunicacao/Noticias/26042021-Falta-de-estoque-nao-impede-consumidor-de-exigir-entrega-do-produto-anunciado.aspx" },
      { nome: "STJ: dano moral e o esforço para evitar a indústria das indenizações (2015)", url: "https://www.stj.jus.br/sites/portalp/Paginas/Comunicacao/Noticias-antigas/2015/2015-02-08_08-00_Dano-moral-o-esforco-diario-da-Justica-para-evitar-a-industria-das-indenizacoes.aspx" },
      { nome: "Amazon, central de ajuda: entregas atrasadas", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=GL669SSDXFCJ2ZA6" },
      { nome: "Amazon, central de ajuda: Garantia de A a Z", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=GQ37ZCNECJKTFYQV" },
      { nome: "Mercado Livre: Compra Garantida", url: "https://www.mercadolivre.com.br/compra-garantida" },
      { nome: "Shopee, central de ajuda: Garantia Shopee", url: "https://help.shopee.com.br/portal/4/article/76327" },
      { nome: "Magazine Luiza, atendimento: pedido consta como entregue", url: "https://atendimento.magazineluiza.com.br/hc/pt-br/articles/360045464832" },
      { nome: "Correios: rastreamento de objetos", url: "https://rastreamento.correios.com.br/" },
      { nome: "Procon-SP: balanço da Black Friday 2025 (2025)", url: "https://www.procon.sp.gov.br/black-friday-2025-procon-sp-recebe-mais-de-3-mil-interacoes-e-encontra-irregularidades-em-mais-de-340-estabelecimentos-em-todo-o-estado/" },
    ],
    conteudo: `<p>O prazo passou, o rastreio parou de atualizar e a loja responde com mensagem automática. É o problema mais comum da Black Friday: no balanço do Procon-SP de 2025, a não entrega ou a entrega com atraso respondeu por 31,62% das reclamações. <strong>Se a compra não chegou no prazo, a loja descumpriu a oferta, e o art. 35 do Código de Defesa do Consumidor deixa a escolha com você: exigir a entrega, aceitar um produto equivalente ou cancelar e receber de volta tudo o que pagou.</strong> O caminho começa na própria loja e tem prazo.</p>

<h2>O que a lei garante quando a compra não chega?</h2>
<p>Três saídas, e quem escolhe é você. O art. 35 do Código de Defesa do Consumidor (Lei 8.078/1990) diz que, se o fornecedor recusar cumprimento à oferta, o consumidor pode, "alternativamente e à sua livre escolha":</p>
<ul>
<li>"exigir o cumprimento forçado da obrigação, nos termos da oferta, apresentação ou publicidade";</li>
<li>"aceitar outro produto ou prestação de serviço equivalente";</li>
<li>"rescindir o contrato, com direito à restituição de quantia eventualmente antecipada, monetariamente atualizada, e a perdas e danos".</li>
</ul>
<p>O Procon-SP confirma, no guia de comércio eletrônico, que a não entrega caracteriza descumprimento de oferta, e que o cancelamento por esse motivo é imediato à solicitação: a loja não pode cobrar nada e deve devolver o que já foi pago.</p>
<p>Outros dois pontos da lei ajudam:</p>
<ul>
<li><strong>Prazo é obrigatório.</strong> O art. 39, inciso XII, do CDC considera prática abusiva "deixar de estipular prazo para o cumprimento de sua obrigação". E o Decreto 7.962/2013 exige que o site informe o prazo de entrega antes da compra.</li>
<li><strong>"Acabou o estoque" não encerra a conversa.</strong> O STJ decidiu em 2021 que, se a loja ainda tiver como entregar o produto, mesmo precisando comprá-lo de outra empresa, o consumidor continua podendo exigir a entrega.</li>
</ul>

<h2>O que fazer, passo a passo?</h2>
<ol>
<li><strong>Confira o prazo e o rastreio.</strong> Veja a data prometida no pedido e o último registro do rastreamento. Tire print dos dois.</li>
<li><strong>Reclame pelo canal oficial da loja, por escrito.</strong> Chat, e-mail ou a área do pedido. Diga o que você escolheu: nova data de entrega, produto equivalente ou cancelamento com reembolso. Anote o protocolo.</li>
<li><strong>Use a proteção da plataforma dentro do prazo.</strong> Em marketplace, a reclamação formal dentro do sistema é o que libera o reembolso. A tabela abaixo mostra onde.</li>
<li><strong>Sem resposta, suba a reclamação.</strong> consumidor.gov.br, Procon e, se precisar, Juizado Especial Cível.</li>
</ol>
<p>A Senacon recomenda guardar prints, e-mails e comprovantes da compra: são a prova da oferta e de que você tentou resolver.</p>

<h2>Qual é o caminho em cada loja?</h2>
<p>As regras abaixo vêm das centrais de ajuda das lojas, consultadas em novembro de 2026. Elas mudam, e o prazo que vale é o que aparece no seu pedido.</p>
<table>
<thead><tr><th>Loja</th><th>O que fazer</th><th>Prazo informado</th></tr></thead>
<tbody>
<tr><td>Amazon, pedido enviado pela Amazon</td><td>Esperar um dia útil depois da data estimada e falar com o atendimento</td><td>Até 30 dias depois da data estimada de entrega</td></tr>
<tr><td>Amazon, vendedor parceiro</td><td>Falar com o vendedor; sem solução, pedir a Garantia de A a Z</td><td>Até 90 dias depois da data máxima estimada de entrega</td></tr>
<tr><td>Mercado Livre</td><td>Abrir reclamação pela Compra Garantida</td><td>28 dias a partir da data da compra para produto que não chegou</td></tr>
<tr><td>Shopee</td><td>Pedir reembolso no aplicativo com o motivo de pedido não recebido, sem marcar o pedido como recebido</td><td>Dentro do período da Garantia Shopee, que aparece no pedido</td></tr>
<tr><td>Magalu</td><td>Em "Meus pedidos", abrir o pedido e usar a opção de entrega atrasada</td><td>Se constar como entregue, 7 dias corridos para contestar</td></tr>
</tbody>
</table>
<p>Na Shopee, o detalhe que mais custa dinheiro: o pagamento fica retido até você confirmar o recebimento ou a garantia expirar. Quem toca em "Pedido recebido" sem ter recebido libera o dinheiro para o vendedor.</p>
<p>Cada programa tem um post nosso com o passo a passo: <a href="/blog/compra-garantida-mercado-livre">Compra Garantida do Mercado Livre</a>, <a href="/blog/garantia-de-a-a-z-amazon">Garantia de A a Z da Amazon</a> e <a href="/blog/como-saber-se-loja-da-shopee-e-confiavel">como saber se uma loja da Shopee é confiável</a>.</p>

<h2>O pedido aparece como entregue e eu não recebi. E agora?</h2>
<p>Aja no mesmo dia. Esse é o caso com prazo mais curto.</p>
<ul>
<li>Confira com quem mora com você, com a portaria e com vizinhos.</li>
<li>Peça à loja o comprovante de entrega: quem assinou, onde e quando.</li>
<li>Abra a contestação pelo canal oficial e guarde o protocolo.</li>
</ul>
<p>Se a entrega foi pelos Correios, você pode acompanhar pelo site de rastreamento, com o código do objeto. A reclamação por objeto não entregue cabe a quem enviou, então o seu caminho continua sendo a loja.</p>

<h2>A loja não resolveu. Onde reclamar?</h2>
<table>
<thead><tr><th>Onde</th><th>Como funciona</th></tr></thead>
<tbody>
<tr><td>consumidor.gov.br</td><td>Plataforma do governo federal. A empresa tem até 10 dias para responder e você tem até 20 dias para avaliar se foi resolvido. Só atende empresas cadastradas</td></tr>
<tr><td>Procon do seu estado ou cidade</td><td>Registra a reclamação e notifica a empresa</td></tr>
<tr><td>Juizado Especial Cível</td><td>Para pedir na Justiça a entrega ou a devolução do valor. Em causas de até 20 salários mínimos, não precisa de advogado</td></tr>
</tbody>
</table>
<p>Esses são os três canais que a Senacon indica. Leve os prints, o protocolo da loja e o comprovante de pagamento.</p>

<h2>Posso pedir estorno no cartão?</h2>
<p>Pode pedir a contestação da compra ao banco que emitiu o cartão. Produto não recebido está entre os motivos de contestação aceitos pelas bandeiras, e os bancos costumam pedir prova de que você tentou resolver com a loja antes. O prazo varia por banco e bandeira: pergunte ao seu.</p>
<p>Um cuidado: na Amazon, quem contesta a cobrança no cartão deixa de ser elegível para o reembolso da Garantia de A a Z. Escolha um caminho de cada vez. A diferença de proteção entre os meios de pagamento está em <a href="/blog/pix-ou-cartao-compra-online">Pix ou cartão na compra online</a>.</p>

<h2>Tenho direito a indenização pelo atraso?</h2>
<p>Não automaticamente. O STJ já decidiu, em caso de produto comprado pela internet para o Natal que não chegou a tempo, que a falha na entrega é, em princípio, descumprimento de contrato, e que o dano moral só cabe em situação excepcional, com ofensa que vá além do aborrecimento. O que a lei prevê é a devolução do valor, com correção, e a reparação de prejuízo material que você conseguir comprovar.</p>
<p>Como engenheiro, eu separo o que é certo do que é possível: o reembolso é direito previsto em lei, a indenização depende do caso. Vale conversar com um advogado ou com a Defensoria se o atraso causou prejuízo real.</p>

<h2>E se a loja nem existir?</h2>
<p>Se o site sumiu, não responde e não tem CNPJ, o problema deixa de ser atraso e passa a ser golpe. Avise o banco na hora. O que conferir antes de comprar está em <a href="/blog/como-saber-se-um-site-e-confiavel">como saber se um site de compras é confiável</a>, e os sinais de golpe em grupo estão no guia <a href="/guias/grupo-de-ofertas-no-whatsapp-e-seguro">grupo de ofertas no WhatsApp é seguro?</a></p>

<h2>O que o Tem Descontos faz para reduzir esse risco?</h2>
<p>Nós não entregamos nada: a compra é feita na loja, e a entrega é responsabilidade dela. O que fazemos é escolher para onde o link aponta.</p>
<table>
<thead><tr><th>O que conferimos</th><th>O que isso evita</th></tr></thead>
<tbody>
<tr><td>Link sempre para a loja oficial, nunca para site intermediário</td><td>Compra fora das proteções da plataforma</td></tr>
<tr><td>Shopee: só produto com nota 4,5 ou mais e 50 vendas ou mais; acima de R$ 1.000, só de Loja Oficial ou loja indicada</td><td>Vendedor sem histórico de entrega</td></tr>
<tr><td>Produto do link igual ao do texto, em nome e quantidade</td><td>Receber algo diferente do anunciado</td></tr>
</tbody>
</table>
<p>Se o pedido atrasar, o caminho é o deste post, direto com a loja. Quem somos está em <a href="/sobre">sobre o Tem Descontos</a>.</p>

<h2>Resumo para não esquecer</h2>
<ul>
<li>Atraso é descumprimento de oferta: entrega, produto equivalente ou dinheiro de volta, à sua escolha (CDC, art. 35).</li>
<li>Reclame por escrito no canal da loja e guarde protocolo e prints.</li>
<li>Em marketplace, abra a reclamação dentro do prazo do programa de proteção.</li>
<li>Na Shopee, não marque o pedido como recebido antes de receber.</li>
<li>Sem solução: consumidor.gov.br, Procon e Juizado Especial Cível.</li>
</ul>`,
  },
  {
    slug: "loja-cancelou-compra-preco-errado",
    titulo: "Loja cancelou a compra por preço errado: é obrigada a vender?",
    metaTitle: "Loja cancelou a compra por preço errado: pode fazer isso?",
    metaDescription: "A oferta anunciada obriga a loja, mas erro grosseiro de preço é exceção. Veja quando a loja tem de cumprir, quando pode cancelar e como exigir seu direito.",
    resumo: "Oferta anunciada obriga a loja a cumprir, mas a Justiça abre exceção para erro grosseiro de preço. Veja a diferença e o que fazer se cancelarem o seu pedido.",
    resumoRapido: [
      "Regra: a oferta anunciada obriga a loja (CDC, art. 30), e cancelar indevidamente pedido já pago, alegando erro de sistema ou falta de estoque, é prática abusiva, segundo a Senacon.",
      "Exceção: erro grosseiro de preço, evidente para qualquer pessoa e corrigido rápido, não obriga a loja, segundo o STJ.",
      "Falta de estoque não é desculpa: o STJ decidiu que o consumidor pode exigir a entrega enquanto o produto existir no mercado.",
      "Guarde prints do anúncio e do pedido: sem prova da oferta, não há como exigir."
    ],
    dataPublicacao: "2026-11-11",
    revisadoEm: "novembro de 2026",
    tags: ["loja cancelou minha compra", "preço errado loja é obrigada a vender", "erro de preço", "oferta não cumprida", "pedido cancelado pela loja"],
    servico: "como-saber-se-a-promocao-e-verdadeira",
    categoria: "seus-direitos",
    imagem: "/blog/loja-cancelou-compra-preco-errado.webp",
    faq: [
      { q: "A loja anunciou um preço errado. Ela é obrigada a vender?", a: "Em regra, sim: pelo art. 30 do Código de Defesa do Consumidor, a oferta obriga quem a anunciou. A exceção é o erro grosseiro, quando o preço é tão baixo que qualquer pessoa percebe o engano. Nesse caso, o STJ já decidiu que a loja não é obrigada a cumprir." },
      { q: "A loja pode cancelar um pedido que eu já paguei?", a: "Não por conta própria e sem motivo justo. A Senacon classifica como prática abusiva o cancelamento depois do pagamento com alegação de erro de sistema ou falta de estoque. Você pode exigir a entrega, aceitar produto equivalente ou receber o dinheiro de volta com correção." },
      { q: "O que é erro grosseiro de preço?", a: "É o erro evidente: um preço muito abaixo do valor de mercado, que o consumidor percebe com facilidade. No caso julgado pelo STJ em 2020, pesaram também o cancelamento rápido da reserva e o fato de nada ter sido cobrado no cartão." },
      { q: "O preço no carrinho apareceu maior que o do anúncio. Qual vale?", a: "A Lei 10.962/2004 determina que, havendo divergência de preços para o mesmo produto entre os sistemas de informação do estabelecimento, o consumidor paga o menor. Guarde o print do anúncio com o preço menor." },
      { q: "Onde reclamar se a loja não cumprir a oferta?", a: "Primeiro na própria loja, por escrito. Depois no consumidor.gov.br, no Procon e, se necessário, no Juizado Especial Cível, onde causas de até 20 salários mínimos dispensam advogado." },
    ],
    fontes: [
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
      { nome: "Lei 10.962/2004, oferta e afixação de preços (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l10.962.htm" },
      { nome: "Lei 13.543/2017, preço no comércio eletrônico (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/lei/l13543.htm" },
      { nome: "Lei 9.099/1995, Juizados Especiais (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l9099.htm" },
      { nome: "STJ, Informativo 671: REsp 1.794.991/SE, erro grosseiro de preço (2020)", url: "https://scon.stj.jus.br/jurisprudencia/externo/informativo/?acao=pesquisarumaedicao&livre=%270671%27.cod." },
      { nome: "STJ: falta de estoque não impede consumidor de exigir entrega do produto anunciado (2021)", url: "https://www.stj.jus.br/sites/portalp/Paginas/Comunicacao/Noticias/26042021-Falta-de-estoque-nao-impede-consumidor-de-exigir-entrega-do-produto-anunciado.aspx" },
      { nome: "Senacon, Ministério da Justiça: Black Friday 2025, orientações (2025)", url: "https://www.gov.br/mj/pt-br/assuntos/noticias/black-friday-2025-senacon-orienta-consumidores-a-evitar-golpes-e-comprar-com-seguranca" },
      { nome: "Procon Goiás: orientação sobre divergência de preços", url: "https://goias.gov.br/procon/procon-goias-orienta-sobre-divergencia-de-precos/" },
      { nome: "consumidor.gov.br: como funciona", url: "https://www.consumidor.gov.br/pages/principal/como-funciona" },
      { nome: "Mercado Livre, central de vendedores: cancelamentos", url: "https://vendedores.mercadolivre.com.br/aprender/nota/cancelamentos-como-evita-los" },
      { nome: "Procon-SP: balanço da Black Friday 2025 (2025)", url: "https://www.procon.sp.gov.br/black-friday-2025-procon-sp-recebe-mais-de-3-mil-interacoes-e-encontra-irregularidades-em-mais-de-340-estabelecimentos-em-todo-o-estado/" },
    ],
    conteudo: `<p>Você achou o preço, pagou, comemorou, e no dia seguinte chegou o e-mail: "seu pedido foi cancelado por um erro no sistema". Na Black Friday de 2025, pedido cancelado pelo fornecedor foi o segundo motivo de reclamação no Procon-SP, com 15,51% das queixas. <strong>A regra é que a oferta anunciada obriga a loja a cumprir, e cancelar indevidamente pedido já pago é prática abusiva; a exceção é o erro grosseiro de preço, evidente para qualquer pessoa, em que a Justiça desobriga a loja.</strong> Saber de que lado o seu caso está muda o que vale a pena exigir.</p>

<h2>O que a lei diz sobre a oferta anunciada?</h2>
<p>Que ela vale como contrato. O art. 30 do Código de Defesa do Consumidor (Lei 8.078/1990) diz:</p>
<p>"Toda informação ou publicidade, suficientemente precisa, veiculada por qualquer forma ou meio de comunicação com relação a produtos e serviços oferecidos ou apresentados, obriga o fornecedor que a fizer veicular ou dela se utilizar e integra o contrato que vier a ser celebrado."</p>
<p>Se a loja se recusa a cumprir, o art. 35 dá três saídas, à escolha do consumidor: exigir o cumprimento forçado da oferta, aceitar outro produto equivalente ou rescindir o contrato, com devolução do valor pago, corrigido, e perdas e danos.</p>
<p>A Senacon, do Ministério da Justiça, aplicou isso à Black Friday na nota de 2025: cancelamento indevido depois do pagamento, com alegação de erro de sistema ou falta de estoque, configura prática abusiva.</p>

<h2>Quando a loja não é obrigada a cumprir?</h2>
<p>Quando o erro de preço é grosseiro. O caso de referência é do STJ (REsp 1.794.991, 3ª Turma, julgado em 2020): um casal reservou passagens internacionais por um preço muito baixo, a reserva foi cancelada dois dias depois e nada chegou a ser cobrado no cartão. O tribunal decidiu que as empresas não precisavam emitir os bilhetes. O entendimento foi que erro grosseiro de preço, com comunicação rápida ao consumidor, pode afastar a obrigação de cumprir a oferta.</p>
<p>Os critérios que aparecem nessa linha de decisões:</p>
<ul>
<li><strong>Preço muito abaixo do mercado</strong>, fora de qualquer promoção plausível.</li>
<li><strong>Erro que o consumidor percebe com facilidade.</strong> A boa-fé vale para os dois lados.</li>
<li><strong>Correção e aviso rápidos</strong> por parte da loja.</li>
<li><strong>Nenhuma cobrança</strong>, ou devolução imediata do que foi pago.</li>
</ul>
<p>Um exemplo com a conta feita. Uma TV que custa R$ 3.000 aparece por R$ 2.400: são 20% de desconto, coisa normal em promoção, e, em regra, a loja tem de cumprir. A mesma TV aparece por R$ 30: é 1% do preço, ninguém acredita que seja de propósito, e a tendência é a Justiça tratar como erro grosseiro. Entre um extremo e outro, a análise é caso a caso.</p>

<h2>Como saber de que lado o meu caso está?</h2>
<table>
<thead><tr><th>Situação</th><th>O que costuma valer</th></tr></thead>
<tbody>
<tr><td>Desconto alto, mas possível em promoção, e a loja cancela dizendo que errou</td><td>Em regra, a oferta obriga: você pode exigir o cumprimento</td></tr>
<tr><td>Pedido pago e cancelado por "falta de estoque"</td><td>Em regra, a oferta obriga: o STJ decidiu que o consumidor pode exigir a entrega enquanto o produto existir no mercado</td></tr>
<tr><td>Preço irrisório, evidentemente errado, cancelado logo e sem cobrança</td><td>Erro grosseiro: a loja não é obrigada a entregar, mas tem de devolver o que foi pago</td></tr>
<tr><td>Preço do carrinho maior que o do anúncio</td><td>A regra é pagar o menor preço (Lei 10.962/2004)</td></tr>
<tr><td>Vendedor de marketplace cancela a venda</td><td>O reembolso é feito pela plataforma; a oferta continua obrigando quem anunciou</td></tr>
</tbody>
</table>
<p>Sobre a falta de estoque, vale o detalhe: no REsp 1.872.048 (3ª Turma, 2021), o STJ entendeu que o cumprimento forçado só fica afastado se o produto não existir mais no mercado. Se existir, a loja pode ter de comprá-lo de outra empresa para entregar.</p>

<h2>E quando o preço muda entre o anúncio e o carrinho?</h2>
<p>A regra é pagar o menor. A Lei 10.962/2004 determina, no art. 5º, que em caso de divergência de preços para o mesmo produto entre os sistemas de informação de preços usados pelo estabelecimento, o consumidor paga o menor dentre eles. Desde 2017, a mesma lei trata do comércio eletrônico e exige que o site mostre o preço à vista de forma ostensiva, junto à imagem do produto.</p>
<p>Dois cuidados antes de reclamar:</p>
<ul>
<li>Confira se é o mesmo produto: cor, tamanho e vendedor diferentes têm preços diferentes.</li>
<li>Veja se a diferença é o frete ou um cupom que não entrou. Explicamos esses casos em <a href="/blog/frete-gratis-amazon-mercado-livre-shopee">frete grátis na Amazon, Mercado Livre e Shopee</a> e em <a href="/blog/cupom-shopee-e-mercado-livre-como-usar">cupom da Shopee e do Mercado Livre</a>.</li>
</ul>

<h2>O que fazer se a loja cancelar o seu pedido?</h2>
<ol>
<li><strong>Junte as provas.</strong> Print do anúncio com preço e data, e-mail de confirmação do pedido, comprovante de pagamento e a mensagem de cancelamento. Sem o print da oferta, fica a sua palavra contra a da loja.</li>
<li><strong>Responda por escrito e diga o que quer.</strong> Cite o art. 35 do CDC e escolha: entrega do produto pelo preço anunciado, produto equivalente ou devolução do valor corrigido.</li>
<li><strong>Dê um prazo e anote o protocolo.</strong></li>
<li><strong>Sem acordo, registre no consumidor.gov.br.</strong> A empresa tem até 10 dias para responder.</li>
<li><strong>Procon e Juizado Especial Cível.</strong> No Juizado, causas de até 20 salários mínimos não exigem advogado (Lei 9.099/1995, art. 9º).</li>
</ol>
<p>Se você só quer o dinheiro de volta, o reembolso é obrigatório em qualquer cenário, inclusive no de erro grosseiro. Se a loja reteve o valor ou demora a devolver, o caminho é parecido com o de <a href="/blog/compra-online-nao-chegou-o-que-fazer">compra online que não chegou</a>.</p>

<h2>E em marketplace, quando quem cancela é o vendedor?</h2>
<p>O dinheiro volta pela própria plataforma. A Shopee informa que processa o reembolso quando o vendedor cancela, pelo mesmo meio de pagamento. O Mercado Livre orienta abrir uma reclamação se o vendedor cancelou a compra, e avisa aos vendedores que cancelar venda por preço desatualizado prejudica a reputação e pode levar à suspensão da conta.</p>
<p>Isso resolve o reembolso. Se você quer o produto pelo preço anunciado, a discussão é com quem anunciou, pelos mesmos passos acima.</p>

<h2>Vale a pena correr atrás de erro de preço?</h2>
<p>Minha opinião, como engenheiro que desconfia de número bom demais: não. Preço irrisório tem três explicações, e só uma é boa para você. Pode ser erro que a loja vai cancelar, pode ser anúncio de vendedor que não vai entregar, ou pode ser site falso. Antes de pagar, confira o preço no <a href="/blog/historico-de-preco-como-consultar">histórico</a> e a loja em <a href="/blog/como-saber-se-um-site-e-confiavel">como saber se um site de compras é confiável</a>.</p>
<p>Promoção de verdade tem desconto que faz sentido. O guia <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a> mostra como separar uma coisa da outra.</p>

<h2>O que o Tem Descontos confere no preço?</h2>
<table>
<thead><tr><th>O que conferimos</th><th>O que acontece se falhar</th></tr></thead>
<tbody>
<tr><td>Preço anunciado contra o preço na própria loja</td><td>Mais de 3% abaixo do preço da loja sem cupom que explique: oferta descartada</td></tr>
<tr><td>Preço riscado com mais de 70% de desconto</td><td>Se a loja não confirma, o preço riscado sai do post</td></tr>
<tr><td>Produto do link contra o produto do texto</td><td>Nome ou quantidade diferente: oferta descartada</td></tr>
</tbody>
</table>
<p>Isso garante que o preço do post era o da loja na hora da conferência. Se a loja cancelar o pedido depois, o direito é seu contra ela, e o print do post ajuda como prova da oferta. Mais em <a href="/sobre">sobre o Tem Descontos</a>.</p>

<h2>Resumo para não esquecer</h2>
<ul>
<li>Oferta anunciada obriga a loja (CDC, art. 30); cancelar indevidamente pedido pago é prática abusiva.</li>
<li>Exceção: erro grosseiro de preço, evidente e corrigido rápido (STJ, 2020).</li>
<li>Falta de estoque não desobriga enquanto o produto existir no mercado (STJ, 2021).</li>
<li>Preço diferente entre anúncio e carrinho: a regra é pagar o menor.</li>
<li>Print do anúncio, pedido por escrito, consumidor.gov.br, Procon e Juizado.</li>
</ul>`,
  },
  {
    slug: "tv-box-homologado-anatel-como-saber",
    titulo: "TV box e Fire TV Stick: como saber se o aparelho é homologado pela Anatel",
    metaTitle: "TV box homologado pela Anatel: como saber antes de comprar",
    metaDescription: "Consulte o número de homologação da TV box no site da Anatel antes de pagar. Veja onde fica o selo, sinais de aparelho pirata e o que fazer se chegou sem ele.",
    resumo: "Como consultar o número de homologação de uma TV box na Anatel, que sinais do anúncio entregam o aparelho pirata e o que a lei garante se ele chegar sem selo.",
    resumoRapido: [
      "O número de homologação tem 12 dígitos e fica no aparelho, na caixa ou no manual. Na consulta pública da Anatel, digite sem os hífens e com o zero da frente.",
      "O que é homologado é o modelo: confira se o número corresponde ao modelo e ao fabricante da caixa e se a situação é \"Homologação Emitida\".",
      "Anúncio que promete canais liberados, sem autenticação, é forte indício de TV box pirata, mesmo com selo, segundo a Anatel.",
      "Chegou sem selo ou diferente do anúncio? Em compra online, o art. 49 do CDC dá 7 dias, contados do recebimento, para desistir."
    ],
    dataPublicacao: "2026-11-13",
    dataRevisao: "2026-12-24",
    conferidoEm: "dezembro de 2026",
    tags: ["tv box homologado anatel", "como saber se tv box é homologada", "tv box pirata", "fire tv stick homologado anatel", "selo anatel tv box", "consultar homologação anatel"],
    servico: "grupo-de-ofertas-no-whatsapp-e-seguro",
    categoria: "seus-direitos",
    imagem: "/blog/tv-box-homologado-anatel-como-saber.webp",
    faq: [
      { q: "Como saber se a TV box é homologada pela Anatel?", a: "Ache o número de homologação (12 dígitos, no aparelho, na caixa ou no manual) e digite sem os hífens no filtro \"Número de Homologação\" do painel de consulta de produtos da Anatel. O resultado precisa mostrar o mesmo modelo e o mesmo fabricante que estão na caixa, com a situação \"Homologação Emitida\"." },
      { q: "TV box com selo da Anatel pode ser pirata?", a: "Pode ser pirata, sim: a Anatel avisa que selo e código de homologação podem ser falsificados, e que a promessa de acesso livre e irrestrito, sem autenticação, a canais e jogos ao vivo é forte indicativo de aparelho não homologado. Por isso o número precisa ser consultado, e não só visto." },
      { q: "O Fire TV Stick é homologado pela Anatel?", a: "Depende do modelo: a homologação é dada por modelo, não por marca. Em 23 de dezembro de 2026, a base da Anatel tinha modelo da Amazon com homologação emitida (S3L46N) e modelo com homologação suspensa (E4GE9R). Consulte o número do aparelho que você vai comprar e veja a situação antes de pagar." },
      { q: "O que acontece com quem usa TV box não homologada?", a: "A Anatel informa que a comercialização e o uso de produtos irregulares podem resultar em sanções administrativas, de advertência a multa, além da apreensão do equipamento. Há também o risco de segurança: a agência identificou programas maliciosos em aparelhos não homologados." },
      { q: "Comprei uma TV box e ela chegou sem selo. Posso devolver?", a: "Sim, dá para devolver em 7 dias: se a compra foi pela internet, o art. 49 do Código de Defesa do Consumidor deixa desistir sem dar motivo, contando do recebimento, e receber de volta o que pagou." }
    ],
    fontes: [
      { nome: "Anatel: Smart TV Box homologados, lista e orientações ao consumidor", url: "https://www.gov.br/anatel/pt-br/regulado/certificacao-de-produtos/smart-tv-box-homologados" },
      { nome: "Anatel: Certificação de produtos, dúvidas frequentes", url: "https://www.gov.br/anatel/pt-br/regulado/certificacao-de-produtos/duvidas-frequentes" },
      { nome: "Anatel: painel de dados, consulta de produtos homologados pelo número, pelo solicitante ou pelo fabricante", url: "https://informacoes.anatel.gov.br/paineis/certificacao-de-produtos/consulta-de-produtos" },
      { nome: "Anatel: Anatel lança página com TV boxes homologados (notícia de 15/03/2023)", url: "https://www.gov.br/anatel/pt-br/assuntos/noticias/anatel-lanca-pagina-com-tv-boxes-homologados" },
      { nome: "Anatel: alerta sobre o malware Bad Box 2.0 em TV boxes piratas (notícia de 12/08/2025)", url: "https://www.gov.br/anatel/pt-br/assuntos/noticias/anatel-emite-alerta-sobre-malware-bad-box-2-0-em-tv-boxes-piratas" },
      { nome: "Anatel: painel com informações sobre bloqueios administrativos de TV boxes ilegais (notícia de 11/05/2026)", url: "https://www.gov.br/anatel/pt-br/assuntos/noticias/anatel-lanca-painel-com-informacoes-sobre-bloqueios-administrativos-de-tv-boxes-ilegais" },
      { nome: "Anatel: novas regras para certificação de produtos, com responsabilidade dos marketplaces (notícia de 01/08/2025)", url: "https://www.gov.br/anatel/pt-br/assuntos/noticias/anatel-aprova-novas-regras-para-certificacao-de-produtos" },
      { nome: "Advocacia-Geral da União: TRF3 e a obrigação de informar o código de homologação da Anatel nos anúncios (notícia de 08/05/2026)", url: "https://www.gov.br/agu/pt-br/comunicacao/noticias/trf3-mantem-obrigacao-da-amazon-de-informar-codigo-de-homologacao-da-anatel-1" },
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, arts. 18 e 49, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
      { nome: "Anatel: Resolução 715/2019, regulamento de homologação, arts. 55, 69 e 83 (texto compilado)", url: "https://informacoes.anatel.gov.br/legislacao/resolucoes/2019/1350-resolucao-715" },
      { nome: "Anatel: Resolução 780/2025, marketplaces e código de homologação nos anúncios", url: "https://informacoes.anatel.gov.br/legislacao/resolucoes/2025/2054-resolucao-780" },
      { nome: "Anatel: Ato 4088/2020, identificação da homologação no produto, itens 4.2 e 5.5", url: "https://informacoes.anatel.gov.br/legislacao/atos-de-certificacao-de-produtos/2020/1451-ato-4088" },
      { nome: "Anatel: painel de bloqueios de TV boxes ilegais", url: "https://informacoes.anatel.gov.br/paineis/fiscalizacao/bloqueios-tv-boxes-ilegais" }
    ],
    conteudo: `<p>Antes de olhar o preço de uma TV box, eu olho outra coisa: se aquele modelo passou pela Anatel. É uma conferência de dois minutos, e é ela que separa o aparelho regular do aparelho que pode expor a rede da sua casa. <strong>Para saber se a TV box é homologada, ache o número de homologação da Anatel (no aparelho, na caixa ou no manual) e digite os 12 dígitos, sem os hífens, na consulta pública da agência: o resultado tem de mostrar o mesmo modelo, o mesmo fabricante e a situação "Homologação Emitida". Se o número não aparece nem assim, ou é de outro produto, não trate o aparelho como homologado.</strong> Abaixo está o passo a passo, o que olhar no anúncio antes de pagar e o que fazer se o aparelho chegar sem selo.</p>

<h2>O que é uma TV box homologada?</h2>
<p>É um modelo que a Anatel avaliou e aprovou antes de ser vendido no Brasil. A agência descreve a TV box (ou Smart TV Box) como o aparelho que transforma uma TV comum em smart quando ligado à internet, em formato de caixa ou de pendrive ligado à entrada HDMI, que é o formato dos aparelhos do tipo stick.</p>
<p>Na homologação, segundo a página da Anatel sobre o tema, são verificados o uso das faixas de frequência, a compatibilidade eletromagnética, a segurança elétrica e a segurança cibernética do produto. Ou seja: não é burocracia de etiqueta. É a checagem de que o aparelho não interfere em outros equipamentos, não oferece risco elétrico e não vem com porta aberta para invasão.</p>
<p>Um limite importante: o selo não resolve tudo. A mesma página diz que a TV box só é regular quando o modelo é aprovado pela Anatel e, ao mesmo tempo, o conteúdo acessado respeita a Lei de Direitos Autorais (Lei 9.610/1998), seja a programação paga ou gratuita. Aparelho homologado não torna regular o conteúdo pirata.</p>

<h2>Como consultar se a TV box é homologada no site da Anatel?</h2>
<p>A consulta é pública, na base de produtos homologados da própria agência. O caminho:</p>
<ol>
<li><strong>Ache o número de homologação.</strong> São 12 dígitos, no formato 00000-00-00000. Pela regra de identificação da Anatel (Ato 4088/2020), ele pode vir no selo, na palavra "ANATEL" seguida do número, num QR Code ou numa tela do próprio aparelho. Quando não cabe no produto, vem no manual, e pode estar também na caixa.</li>
<li><strong>Consulte pelo número.</strong> No <a href="https://informacoes.anatel.gov.br/paineis/certificacao-de-produtos/consulta-de-produtos" rel="noopener">painel de consulta de produtos da Anatel</a>, abra o filtro "Número de Homologação" (no celular, ele fica dentro do botão com o desenho de um funil). Digite os 12 dígitos <strong>sem os hífens e com o zero da frente</strong>, se houver: 09253-20-01698 vira 092532001698. Com hífen ou sem o zero, o painel responde que não há correspondências mesmo quando o aparelho é homologado. Toque no número que aparecer e confirme. O painel também deixa pesquisar pelo fabricante ou pelo solicitante, que é a empresa que pediu a homologação.</li>
<li><strong>Compare o resultado com a caixa.</strong> Com o número escolhido, abra os filtros "Modelos" e "Fabricante": o que fica em branco, no topo da lista, é o que foi homologado, e tem de ser o do aparelho que você tem na mão ou que está no anúncio. O nome comercial nem sempre aparece: um modelo da Amazon, por exemplo, sai só como S3L46N.</li>
<li><strong>Veja se a homologação está valendo.</strong> Abra o filtro "Status do Requerimento" (se ele não estiver à vista, está dentro do botão do funil): a opção em branco tem de ser "Homologação Emitida". Se for outra, como "Homologação Suspensa", "Vencida" ou "Cancelada", peça explicação ao vendedor antes de pagar: depois da suspensão ou do vencimento, só podem continuar à venda as unidades que já tinham sido distribuídas, e só se a Anatel não mandar recolher (Resolução 715/2019, art. 69, § 1º).</li>
</ol>
<p>A Anatel também mantém uma <a href="https://www.gov.br/anatel/pt-br/regulado/certificacao-de-produtos/smart-tv-box-homologados" rel="noopener">página só de Smart TV Box homologados</a>, com número de homologação, solicitante, fabricante, modelo e nome comercial de cada um. Atenção ao limite dela: a lista reúne os modelos aprovados até julho de 2025; os homologados depois disso, segundo a própria página, ficam no painel de dados. Lá, o filtro "Tipo de Produto" tem a opção "Smart TV Box", mas ela não traz todos os aparelhos: a busca pelo número é a que vale.</p>

<h2>Fire TV Stick, Mi TV Stick e Roku são homologados?</h2>
<p>Há modelos dessas marcas na lista da Anatel, mas a homologação é por modelo, então a resposta só vale para o aparelho que você consultar. A lista traz modelos de marcas conhecidas: há aparelhos da Amazon, da Apple, da Intelbras (Izy Play), o Mi TV Stick e o Roku Express 4K, entre outros. Estar na lista não basta: na base da Anatel, em 23 de dezembro de 2026, a homologação do Mi TV Stick (modelo MW50230) aparecia como suspensa e a do Roku Express 4K (modelo 3940X2) como emitida. Mas repare no que a agência homologa: é o modelo, não a marca. O número é do certificado, e um certificado pode cobrir mais de um modelo: o que importa é o seu modelo aparecer no resultado.</p>
<p>Por isso eu não vou cravar aqui que todo aparelho de uma marca é regular. O teste é o mesmo para o aparelho famoso e para o desconhecido: número consultado, modelo conferido e homologação valendo. Marca conhecida em anúncio de loja desconhecida também pede cuidado, porque o produto pode não ser o que a foto mostra.</p>

<h2>Quais sinais no anúncio indicam TV box pirata?</h2>
<p>Antes de pagar, leia o anúncio procurando quatro coisas. As três primeiras saem das orientações da própria Anatel:</p>
<table>
<thead><tr><th>O que aparece no anúncio</th><th>Como ler</th><th>De onde vem</th></tr></thead>
<tbody>
<tr><td>Promessa de acesso livre e irrestrito, sem autenticação, a muitos canais e jogos ao vivo</td><td>Forte indicativo de TV box não homologada, mesmo que o anúncio mostre selo</td><td>Anatel, página de Smart TV Box homologados</td></tr>
<tr><td>Selo ou código na foto, mas o número não aparece na consulta ou é de outro modelo</td><td>Selo e código podem ser falsificados: vale o que a base da Anatel responde</td><td>Anatel, página de Smart TV Box homologados</td></tr>
<tr><td>Anúncio sem número de homologação</td><td>Peça o número ao vendedor pelo chat da plataforma e consulte antes de pagar</td><td>Anatel, dúvidas frequentes (o número é a chave da consulta)</td></tr>
<tr><td>Produto caro em loja nova, sem selo de loja oficial e com poucas vendas</td><td>Fora da nossa régua: é o tipo de oferta que não entra no grupo</td><td>Regras de conferência do Tem Descontos</td></tr>
</tbody>
</table>
<p>Sobre o número no anúncio: a Resolução Anatel 780/2025, de 1º de agosto de 2025, mudou o regulamento de homologação. Pela regra, desde 4 de dezembro de 2025, os marketplaces respondem solidariamente com o vendedor pela venda do produto, "inclusive pela divulgação de seu código de homologação nos anúncios" (art. 55, § 2º, da Resolução 715/2019), e anunciar sem o código é conduta passível de sanção (art. 83, VIII). A exigência do código já vinha sendo cobrada antes e é discutida na Justiça por plataformas: em maio de 2026 a Advocacia-Geral da União noticiou que o TRF3 suspendeu os efeitos de uma decisão que desobrigava uma delas, até o julgamento de um recurso no STJ. Na prática, você ainda vai encontrar anúncio sem o código. Quando for assim, peça o número ao vendedor antes de pagar.</p>
<p>A linha da tabela que é nossa: no Tem Descontos, produto da Shopee só sai no grupo com nota 4,5 ou mais e pelo menos 50 vendas, e produto de R$ 1.000 ou mais só de Loja Oficial ou de Vendedor Indicado. Explicamos essa régua em <a href="/blog/como-saber-se-loja-da-shopee-e-confiavel">como saber se uma loja da Shopee é confiável</a>. Ela não substitui a consulta na Anatel: nota alta diz que a loja entrega, não que o modelo é homologado. A mesma lógica vale para outros produtos que têm órgão regulador: <a href="/blog/whey-e-creatina-como-saber-se-e-original">whey e creatina se conferem na Anvisa</a>.</p>

<h2>O que acontece com aparelho não homologado?</h2>
<p>Risco para a rede da sua casa, bloqueio dos endereços de que ele depende e sanção administrativa. O mais sério é o primeiro.</p>
<p><strong>Risco de segurança.</strong> Em maio de 2026, a Anatel apontou a segurança cibernética como o risco mais grave do uso de TV box não homologada. Já em 2023, em estudos de engenharia reversa, a agência encontrou programas maliciosos capazes de capturar dados e arquivos de usuários da mesma rede. Em agosto de 2025, alertou para o Bad Box 2.0, que usa o aparelho como ponto de retransmissão de tráfego para fraudes e acessos a sites de bancos, e registrou que os aparelhos geram tráfego suspeito mesmo em modo de espera. É o ponto que mais me preocupa: a TV box fica ligada na mesma rede Wi-Fi do celular em que você usa o banco.</p>
<p><strong>Bloqueio.</strong> Desde 2023 a Anatel faz bloqueios administrativos, e é bom entender o que é bloqueado: não é o seu aparelho, são os endereços de internet (URLs e IPs) usados para autenticação desses equipamentos. A agência afirma que as medidas se limitam a esses endereços técnicos e não envolvem monitoramento do que o usuário assiste. O painel de bloqueios da Anatel diz que eles "visam exclusivamente atrapalhar o funcionamento de TV boxes ilegais (não homologadas) que possuem malwares instalados pelo fabricante". Na prática, e aqui é leitura minha, o aparelho que depende desses endereços pode parar de um dia para o outro, sem a quem reclamar.</p>
<p><strong>Sanção.</strong> A Anatel informa que a comercialização e o uso de produtos irregulares podem resultar em sanções administrativas, de advertência a multa, além da apreensão do equipamento. E afirma, na notícia de 2023, que o acesso a conteúdo protegido por direito autoral por esses aparelhos é crime.</p>

<h2>Aparelho homologado em casa: o que dá para usar nele?</h2>
<p>O que estiver na loja de aplicativos do próprio aparelho: os serviços de streaming que você assina, canais gratuitos, navegador.</p>
<p>Um caso que gera dúvida é o aplicativo reprodutor de IPTV. O player em si é só um programa: o que precisa ser regular é o conteúdo, ou seja, o serviço que você assina tem de ter direito de transmitir o que oferece. O IPTV da Casa, que é do mesmo dono deste site, tem um guia de <a href="https://iptvdacasa.com.br/blog/qual-aparelho-comprar-para-iptv/" rel="noopener">qual aparelho comprar para usar um player de IPTV na TV</a>; ele é só um player, não vende nem fornece listas nem canais. Aqui não indicamos fornecedor de lista, canal ou conteúdo, e vale a regra da Anatel: aparelho regular e conteúdo regular.</p>

<h2>Chegou sem selo ou diferente do anúncio: o que fazer?</h2>
<p>Não ligue o aparelho na sua rede e guarde a embalagem. Depois, você tem dois caminhos na lei, e os dois valem para compra online.</p>
<p><strong>Desistir em 7 dias.</strong> O art. 49 do Código de Defesa do Consumidor diz: "O consumidor pode desistir do contrato, no prazo de 7 dias a contar de sua assinatura ou do ato de recebimento do produto ou serviço, sempre que a contratação de fornecimento de produtos e serviços ocorrer fora do estabelecimento comercial, especialmente por telefone ou a domicílio." Repare: a lei não pede motivo. Você não precisa provar que o aparelho é pirata, basta pedir dentro do prazo. O passo a passo em cada loja está em <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento na compra online</a>.</p>
<p><strong>Reclamar de produto diferente do anunciado.</strong> Se o anúncio dizia "homologado pela Anatel" e o aparelho não é, o art. 18 do CDC trata como vício a "disparidade" com as indicações da embalagem, da rotulagem ou da "mensagem publicitária". Os prazos e o caminho estão em <a href="/blog/produto-com-defeito-comprado-online">produto com defeito comprado online</a>.</p>
<p>Em qualquer dos dois, abra o pedido pelo canal da própria plataforma, por escrito, com foto da etiqueta e print do anúncio. Se o problema começou num link recebido por mensagem, veja antes como reconhecer golpe em <a href="/guias/grupo-de-ofertas-no-whatsapp-e-seguro">grupo de ofertas no WhatsApp é seguro?</a>.</p>

<h2>Checklist antes de pagar</h2>
<ol>
<li>O anúncio informa o número de homologação? Se não, o vendedor respondeu quando você pediu?</li>
<li>O número aparece na consulta da Anatel, com o mesmo modelo, o mesmo fabricante e a situação "Homologação Emitida"?</li>
<li>O anúncio promete canais liberados ou acesso sem autenticação? Se sim, pare aqui.</li>
<li>A loja tem histórico (nota, vendas, selo de loja oficial em produto caro)?</li>
<li>O pagamento é dentro da plataforma, e não por Pix combinado no chat?</li>
<li>Você sabe a data de entrega, para contar os 7 dias de arrependimento?</li>
<li>Apareceu garantia estendida no carrinho? Ela é opcional: veja <a href="/blog/garantia-estendida-vale-a-pena">quando a garantia estendida vale a pena</a>.</li>
</ol>
<p>Se o preço parece bom demais para a marca, confira também se o desconto é real em <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a>. Se a TV box está muito mais barata que o mesmo modelo em outras lojas, faça a consulta na Anatel antes de pagar.</p>`,
  },
  {
    slug: "garantia-estendida-vale-a-pena",
    titulo: "Garantia estendida vale a pena? O que ela cobre e quando outro seguro faz mais sentido",
    metaTitle: "Garantia estendida vale a pena? O que cobre e como cancelar",
    metaDescription: "Garantia estendida vale a pena quando a de fábrica é curta e o seguro custa pouco. É opcional, cobre defeito, não roubo, e dá 7 dias para desistir.",
    resumo: "Garantia estendida é um seguro regulado pela SUSEP, opcional e com 7 dias para desistir. Veja o que ela cobre, o que não cobre e como decidir antes de aceitar.",
    resumoRapido: [
      "Garantia estendida é um seguro opcional: a loja não pode condicionar a compra nem o desconto do produto à contratação (Circular SUSEP 659/2022, art. 6º).",
      "A cobertura básica só começa quando termina a garantia do fornecedor, e em regra repete o que ela cobre: defeito, não roubo nem queda.",
      "Você pode desistir em 7 dias corridos, com devolução do valor em até 15 dias corridos.",
      "Antes de pagar, pergunte o prazo da garantia do fabricante: é ele que diz por quanto tempo o seguro fica sem uso."
    ],
    dataPublicacao: "2026-11-13",
    conferidoEm: "dezembro de 2026",
    dataRevisao: "2026-12-24",
    tags: ["garantia estendida vale a pena", "garantia estendida o que cobre", "cancelar garantia estendida", "garantia estendida é obrigatória", "garantia estendida venda casada", "seguro de garantia estendida susep"],
    servico: "como-saber-se-a-promocao-e-verdadeira",
    categoria: "garantias-das-lojas",
    imagem: "/blog/garantia-estendida-vale-a-pena.webp",
    faq: [
      { q: "Garantia estendida vale a pena?", a: "Vale a pena quando a garantia de fábrica é curta, o seguro custa pouco perto do produto e a lista de exclusões é pequena. Ela protege contra defeito depois do fim da garantia do fornecedor; não cobre roubo nem furto e, em regra, também não cobre queda." },
      { q: "A loja pode obrigar a contratar garantia estendida?", a: "A loja não pode obrigar: o art. 6º da Circular SUSEP 659/2022 veda condicionar a compra do bem à contratação do seguro e também condicionar desconto no preço à aquisição do seguro. O art. 39, I, do Código de Defesa do Consumidor proíbe a venda casada." },
      { q: "Como cancelar a garantia estendida?", a: "Em até 7 dias corridos da assinatura da proposta ou da emissão do bilhete, você pode desistir pelos canais da seguradora (0800 e canal escrito, com protocolo) e receber o valor pago em até 15 dias corridos. Depois dos 7 dias, a rescisão em regra depende de acordo com a seguradora e segue as regras de devolução do art. 18 da Circular SUSEP 659/2022." },
      { q: "Garantia estendida cobre queda, líquido ou roubo?", a: "A modalidade original não cobre queda, líquido nem roubo: ela repete as coberturas e as exclusões da garantia do fornecedor, que trata de defeito. Coberturas a mais só existem se estiverem escritas na apólice, e a SUSEP informa que o mau uso do bem é risco excluído. Roubo e furto pedem um seguro próprio para o aparelho." },
      { q: "Quando a garantia estendida começa a valer?", a: "A cobertura do risco começa no instante em que termina a garantia do fornecedor (a legal mais a do fabricante, se houver). A exceção é a cobertura de complementação de garantia, que começa junto com o contrato." }
    ],
    fontes: [
      { nome: "SUSEP: Circular SUSEP nº 659, de 4 de abril de 2022, regras do seguro de garantia estendida (texto oficial, PDF)", url: "https://www2.susep.gov.br/safe/scripts/bnweb/bnmapi.exe?router=upload%2F25873" },
      { nome: "SUSEP: Seguro de Garantia Estendida, orientações ao consumidor (página modificada em 20/12/2024)", url: "https://www.gov.br/susep/pt-br/assuntos/meu-futuro-seguro/seguros-previdencia-e-capitalizacao/seguros/seguro-de-garantia-estendida" },
      { nome: "CNSP: Resolução nº 436, de 4 de abril de 2022, diretrizes e coberturas do seguro de garantia estendida (texto oficial, PDF)", url: "https://www2.susep.gov.br/safe/scripts/bnweb/bnmapi.exe?router=upload%2F25868" },
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, arts. 26, 39, 49 e 50, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
      { nome: "STJ: fornecedor pode responder por defeito oculto fora do prazo de garantia (notícia de 11/04/2022, REsp 1.787.287)", url: "https://www.stj.jus.br/sites/portalp/Paginas/Comunicacao/Noticias/11042022-Fornecedor-pode-ser-responsabilizado-por-defeito-oculto-apresentado-em-produto-fora-do-prazo-de-garantia.aspx" }
    ],
    conteudo: `<p>Na hora de fechar a compra de um eletrônico, quase sempre aparece a mesma pergunta na tela ou no balcão: quer levar a garantia estendida? A resposta certa começa por saber o que ela é. <strong>Garantia estendida é um seguro opcional, regulado pela SUSEP, que cobre defeito do produto depois que acaba a garantia do fornecedor. Vale a pena quando a garantia de fábrica é curta, o seguro custa pouco perto do produto e as exclusões são poucas. Não cobre roubo nem furto e, em regra, também não cobre queda: para isso o caminho é outro seguro.</strong> Abaixo estão as três garantias que se somam, o que a norma da SUSEP garante a você e as perguntas para decidir.</p>

<h2>Garantia legal, de fábrica e estendida: qual a diferença?</h2>
<p>São três camadas diferentes, com donos diferentes. As duas primeiras você não paga à parte.</p>
<table>
<thead><tr><th>Garantia</th><th>Quem dá</th><th>Prazo</th><th>Base</th></tr></thead>
<tbody>
<tr><td>Legal</td><td>A lei, por meio da loja e do fabricante</td><td>30 dias para produto não durável e 90 dias para produto durável</td><td>CDC, art. 26</td></tr>
<tr><td>Contratual (de fábrica)</td><td>O fabricante ou a loja, por termo escrito</td><td>O que o termo de garantia disser</td><td>CDC, art. 50</td></tr>
<tr><td>Estendida</td><td>Uma seguradora, mediante pagamento</td><td>O que a apólice ou o bilhete disser, depois do fim das outras duas</td><td>Circular SUSEP 659/2022</td></tr>
</tbody>
</table>
<p>O art. 26 do Código de Defesa do Consumidor fixa o prazo para reclamar de defeito aparente: "trinta dias, tratando-se de fornecimento de serviço e de produtos não duráveis" e "noventa dias, tratando-se de fornecimento de serviço e de produtos duráveis". O art. 50 trata da garantia de fábrica: "A garantia contratual é complementar à legal e será conferida mediante termo escrito." Complementar quer dizer que uma não apaga a outra. Os detalhes dessas duas estão em <a href="/blog/produto-com-defeito-comprado-online">produto com defeito comprado online</a>.</p>
<p>A garantia estendida entra depois. A Circular SUSEP 659/2022 chama de "garantia do fornecedor" a soma da garantia legal com a contratual, e é só quando essa soma termina que a cobertura básica do seguro começa. A data tem de vir em destaque no bilhete ou na apólice (art. 8º, parágrafo único).</p>

<h2>Garantia estendida é seguro?</h2>
<p>Garantia estendida é um seguro, mesmo quando é vendida no caixa da loja. A SUSEP, que fiscaliza o mercado de seguros, a define como um seguro de contratação facultativa, pago por um valor (o prêmio), que estende no tempo a garantia do fornecedor de um bem. A página da SUSEP sobre o tema informa que ele só pode ser contratado por apólice individual ou por bilhete, e que não pode incluir coberturas de outros ramos de seguro.</p>
<p>Isso muda a conversa na prática. Pelo seguro, quem responde pelo conserto depois do prazo de fábrica é uma seguradora, não a loja. Isso não apaga a regra do defeito oculto: pelo art. 26, § 3º, do CDC, o prazo para reclamar de defeito de fabricação que só aparece com o uso começa quando ele fica evidente. O <a href="https://www.stj.jus.br/sites/portalp/Paginas/Comunicacao/Noticias/11042022-Fornecedor-pode-ser-responsabilizado-por-defeito-oculto-apresentado-em-produto-fora-do-prazo-de-garantia.aspx" rel="noopener">STJ já decidiu</a> que isso vale mesmo depois da garantia de fábrica, enquanto durar a vida útil do produto (REsp 1.787.287). E as regras do contrato estão em duas normas públicas, que você pode ler: a <a href="https://www2.susep.gov.br/safe/scripts/bnweb/bnmapi.exe?router=upload%2F25868" rel="noopener">Resolução CNSP nº 436/2022</a>, que define as coberturas, e a <a href="https://www2.susep.gov.br/safe/scripts/bnweb/bnmapi.exe?router=upload%2F25873" rel="noopener">Circular SUSEP nº 659, de 4 de abril de 2022</a>, que trata da venda, da desistência e do pagamento. As duas entraram em vigor em 1º de maio de 2022 e, em 24 de dezembro de 2026, constavam como vigentes no cadastro de normas da SUSEP.</p>

<h2>A loja pode empurrar a garantia estendida junto com o produto?</h2>
<p>A loja não pode condicionar a compra nem o desconto ao seguro. O art. 6º da Circular SUSEP 659/2022 diz: "Fica vedado condicionar a compra do bem à contratação do seguro de garantia estendida, assim como condicionar a concessão de desconto no seu preço à aquisição do seguro." Leia de novo a segunda parte. Não é só o "só vendo com a garantia" que é proibido: o "com a garantia eu faço mais barato" também é.</p>
<p>O mesmo artigo cria três proteções que vale a pena conhecer:</p>
<ul>
<li><strong>Preços separados.</strong> O preço do produto e o preço do seguro têm de ser discriminados na oferta.</li>
<li><strong>A palavra "opcional".</strong> Na apresentação do seguro por representante, devem constar o termo "opcional" e a frase "É proibido condicionar desconto no preço do bem à aquisição do seguro".</li>
<li><strong>Pagamentos separados.</strong> A cobrança do seguro deve ser uma transação distinta da cobrança do produto, com comprovante próprio. Para cobrar tudo junto, a loja precisa de um termo de autorização assinado por você (art. 10).</li>
</ul>
<p>Só vender o produto com o seguro é a conhecida venda casada, que o Código de Defesa do Consumidor proíbe no art. 39, I: "condicionar o fornecimento de produto ou de serviço ao fornecimento de outro produto ou serviço". Se o seguro apareceu na sua nota sem você pedir, o artigo é o mesmo, mas o inciso é outro: o III proíbe fornecer serviço "sem solicitação prévia", e o parágrafo único diz que, nesse caso, não existe obrigação de pagar. Cite também o art. 10 da circular: sem o termo de autorização assinado por você, o seguro não pode ser cobrado junto com o produto.</p>
<p>Um dado nosso, para você comparar oferta com oferta: o preço que o Tem Descontos confere antes de postar é o do produto, na página da loja. Garantia estendida oferecida depois, no carrinho, é item à parte e não faz parte do preço da oferta. Se o total do carrinho ficou maior do que o preço do post, olhe se não há um seguro marcado. Mais sobre conferir o total em <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a>.</p>

<h2>O que a garantia estendida cobre?</h2>
<p>Depende da modalidade, e o nome dela tem de aparecer na apólice, no bilhete e na propaganda. A SUSEP descreve assim:</p>
<table>
<thead><tr><th>Nome no contrato</th><th>O que cobre</th><th>Quando começa</th></tr></thead>
<tbody>
<tr><td>Seguro de Garantia Estendida Original</td><td>As mesmas coberturas e as mesmas exclusões da garantia do fornecedor</td><td>Logo depois do fim da garantia do fornecedor</td></tr>
<tr><td>Seguro de Garantia Estendida Original Ampliada</td><td>As coberturas da garantia do fornecedor e outras, desde que não sejam de outros ramos de seguro</td><td>Logo depois do fim da garantia do fornecedor</td></tr>
<tr><td>Seguro de Garantia Estendida Reduzida</td><td>Pode cobrir menos que a garantia do fornecedor; só para veículos e para bens que têm apenas a garantia legal</td><td>Logo depois do fim da garantia do fornecedor</td></tr>
<tr><td>Complementação de garantia (facultativa)</td><td>O que a garantia do fornecedor não prevê ou exclui, desde que não seja de outro ramo</td><td>Junto com o contrato do seguro</td></tr>
</tbody>
</table>
<p>Quando o defeito aparece, a circular dá à seguradora até 30 dias para resolver (art. 21), por conserto, reposição ou pagamento em dinheiro (art. 20), e põe na conta dela o custo de transporte do produto para reparo (art. 22), seguindo a forma de entrega prevista na garantia do fornecedor. Os 30 dias contam da entrega do produto na assistência ou no ponto de coleta, com os documentos, ou do seu aviso, quando a retirada ou o atendimento é em casa (art. 21, § 1º). Se o conserto não terminar nesse prazo e você desistir dele, a seguradora tem mais 15 dias corridos para repor por um produto idêntico ou, se não houver, devolver o valor da nota ou entregar um similar, à sua escolha (arts. 20 e 21, § 6º). Os documentos que ela pode pedir são limitados: a nota fiscal do produto, o bilhete ou a apólice e um documento seu. No pagamento em dinheiro, ela também pode pedir os documentos de atualização cadastral (art. 21, § 5º). Guarde os três primeiros juntos.</p>

<h2>O que a garantia estendida não cobre?</h2>
<p>Ela não cobre o que a garantia do fornecedor não cobre, a não ser que a apólice diga o contrário por escrito. E existe um teto: a lista de exclusões da apólice pode ser, no máximo, a mesma da garantia do fornecedor, mais os danos que o próprio segurado causar de propósito ou por culpa grave. Só a modalidade Reduzida pode excluir mais (Resolução CNSP 436/2022, art. 9º). Como a garantia de fábrica trata de defeito do produto, a modalidade original deixa de fora queda, contato com líquido, roubo e furto. A SUSEP registra ainda que o mau uso do bem é risco excluído.</p>
<p>Três pontos da circular para ler antes de assinar:</p>
<ul>
<li><strong>Exclusões informadas.</strong> A seguradora ou o representante tem de informar os riscos excluídos na venda (art. 13). Peça a lista por escrito.</li>
<li><strong>Perda da garantia de fábrica.</strong> Se você perder a garantia do fornecedor por violar as regras do fabricante, a seguradora pode se recusar a indenizar, mas tem de comprovar a perda por laudo técnico ou outro meio idôneo e explicar as razões por escrito (art. 15). Leia no termo de garantia do fabricante o que faz perder a cobertura, e guarde esse termo: a própria circular manda a apólice recomendar isso (art. 16).</li>
<li><strong>Sem renovação automática.</strong> A renovação depende da sua concordância expressa (art. 9º).</li>
</ul>
<p>Um limite do que dá para afirmar daqui: cobertura de queda ou de líquido pode existir na modalidade Ampliada ou na complementação de garantia (alguns contratos chamam de "quebra acidental" e "oxidação"), mas não é a regra, e eu não tenho como saber se o seu contrato tem. Vale o que estiver escrito na sua apólice, com franquia ou participação se houver. Na cobertura que repete a garantia do fornecedor, a circular não admite franquia (art. 17).</p>

<h2>Garantia estendida ou seguro do aparelho: o que faz mais sentido?</h2>
<p>Depende do risco que tira o seu sono. Garantia estendida responde a uma pergunta: e se o produto apresentar defeito depois que a garantia de fábrica acabar? Na minha leitura, faz mais sentido em produto que fica parado em casa, como geladeira, máquina de lavar e TV, e quando a garantia do fabricante é curta.</p>
<p>Roubo, furto e, em regra, tela quebrada são outra pergunta, e pedem outro contrato: o seguro do próprio aparelho. É o caso típico do celular, que sai de casa todo dia. Para esse caso, a Virtus Corretora, corretora de seguros que é do mesmo dono deste site, tem um <a href="https://virtuscorretora.com.br/blog/seguro-celular-vs-garantia-estendida" rel="noopener">comparativo entre seguro de celular e garantia estendida</a> com o que cada um cobre em roubo, queda e dano por líquido.</p>
<p>Para decidir, eu faço três perguntas, nesta ordem:</p>
<ol>
<li><strong>Quanto tempo de garantia o fabricante já dá?</strong> A cobertura básica do seguro só começa quando essa garantia termina (art. 8º). Se o fabricante dá dois anos e o seguro é de um, você paga hoje por uma proteção que só vai existir no terceiro ano.</li>
<li><strong>Quanto o seguro custa perto do produto?</strong> Divida o preço do seguro pelo preço do produto: essa fração é, grosso modo, a chance de perder o produto inteiro por defeito, no período coberto, a partir da qual o seguro empata. Se o seguro custa 20% do produto, ele só compensa se você acha que essa chance passa de 1 em 5. Se o conserto típico custa metade do produto, ela precisa passar de 2 em 5.</li>
<li><strong>O que está excluído?</strong> Se o defeito que você teme está na lista de exclusões, o resto da conta não importa.</li>
</ol>

<h2>Como cancelar a garantia estendida?</h2>
<p>Nos primeiros 7 dias, é desistência, sem precisar de motivo. O art. 7º da Circular SUSEP 659/2022 diz que o segurado pode desistir "no prazo de sete dias corridos a contar da assinatura da proposta, no caso de contratação por apólice individual, ou da emissão do bilhete, no caso de contratação por bilhete". Repare de onde conta: da contratação, não da entrega do produto. Se você pagou o seguro junto com o produto, com o termo de autorização, o prazo conta do que acontecer por último, e o pagamento entra nessa lista (art. 11).</p>
<ul>
<li><strong>Por onde pedir:</strong> a seguradora tem de oferecer, no mínimo, telefone gratuito 0800 ou número único nacional e um canal escrito (chat, formulário ou e-mail), sempre com protocolo. A loja também pode receber o pedido, se oferecer essa opção.</li>
<li><strong>Devolução:</strong> em até 15 dias corridos da solicitação, quando o pedido é feito à seguradora, ou na hora, quando é feito ao representante que oferece essa opção. O valor volta na conta que você indicar ou por estorno no cartão.</li>
</ul>
<p>Depois dos 7 dias, a circular fala em rescisão por acordo entre você e a seguradora (art. 18) e fixa quanto volta: o valor integral do prêmio comercial (a SUSEP informa que impostos e encargos podem ser retidos quando o pedido é seu), se a rescisão acontecer antes de a cobertura começar, ou seja, ainda dentro da garantia do fornecedor; e, depois disso, no mínimo a parte proporcional ao tempo de cobertura que ainda faltava. Duas situações fogem do acordo: quem parcelou o seguro junto com o produto tem de receber um meio de cancelar a qualquer tempo (art. 12), e quem perdeu o produto antes de a cobertura começar pode rescindir sozinho, com devolução integral (art. 18, § 2º). Peça por escrito e guarde o protocolo.</p>
<p>Não confunda com os 7 dias do produto: quem comprou online também pode desistir da compra inteira pelo art. 49 do CDC, e esse prazo conta do recebimento. Está tudo em <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento na compra online</a>.</p>

<h2>Resumo para decidir no caixa</h2>
<ul>
<li>É opcional. Recusar não pode custar o desconto do produto.</li>
<li>Não precisa decidir na hora: a norma permite contratar enquanto durar a garantia do fornecedor, e nesse caso a seguradora pode exigir vistoria (Resolução CNSP 436/2022, art. 4º, e Circular SUSEP 659/2022, art. 5º).</li>
<li>Pergunte o prazo da garantia do fabricante antes de olhar o preço do seguro.</li>
<li>Peça o nome da modalidade e a lista de exclusões por escrito.</li>
<li>Roubo e queda não são defeito: para isso, compare um seguro do aparelho.</li>
<li>Defeito de fabricação que só aparece com o uso tem prazo próprio na lei, contado de quando ele fica evidente (CDC, art. 26, § 3º), com ou sem seguro.</li>
<li>Aceitou e se arrependeu? São 7 dias corridos para desistir e até 15 para receber de volta.</li>
</ul>`,
  },
  {
    slug: "whey-e-creatina-como-saber-se-e-original",
    titulo: "Whey e creatina em promoção: como conferir se o suplemento é regular antes de comprar",
    metaTitle: "Whey e creatina: como saber se o suplemento é original",
    metaDescription: "Consulte na Anvisa o número do processo que vem no rótulo: \"Ativo\" é regular. Veja os sinais de whey e creatina falsos e o custo por grama de proteína.",
    resumo: "Como consultar um suplemento na Anvisa, o que conferir no anúncio e no pote, o que fazer se chegou violado e a conta que mostra se a promoção é de verdade.",
    resumoRapido: [
      "Whey e creatina não têm registro: desde 1º de setembro de 2024 a regra para suplemento alimentar é a notificação na Anvisa, que pode ser consultada no portal da agência.",
      "Suplemento que já era vendido antes de setembro de 2024 e foi fabricado até 1º de setembro de 2026 pode estar regular sem aparecer na consulta; produto lançado de 1º de setembro de 2024 em diante tem de estar notificado.",
      "Preço muito abaixo da média e rótulo mal redigido são alertas da Senacon; impressão ruim e selo de segurança de má qualidade foram os sinais de um suplemento que a Anvisa mandou apreender após denúncia de falsificação.",
      "Compare promoções pelo custo por grama de proteína, não pelo preço do pote."
    ],
    dataPublicacao: "2026-11-13",
    dataRevisao: "2026-12-24",
    conferidoEm: "dezembro de 2026",
    tags: ["como saber se whey é original", "suplemento falsificado como identificar", "whey registrado na anvisa", "creatina falsificada", "consultar suplemento na anvisa", "custo por grama de proteína"],
    servico: "como-saber-se-a-promocao-e-verdadeira",
    categoria: "ofertas-e-cupons",
    imagem: "/blog/whey-e-creatina-como-saber-se-e-original.webp",
    faq: [
      { q: "Whey protein precisa de registro na Anvisa?", a: "Não é registro, é notificação. Desde 1º de setembro de 2024, a RDC 843/2024 e a IN 281/2024 da Anvisa exigem que os suplementos alimentares sejam notificados à agência. A consulta dos produtos é feita no portal de consultas da Anvisa." },
      { q: "Como consultar se um suplemento é regular na Anvisa?", a: "Acesse o portal de consultas da Anvisa, na área de alimentos, clique em \"busca avançada\", preencha o número do processo que vem no rótulo e clique em \"consultar\": \"Ativo\" é produto regularizado, \"Inativo\" não é. Se o produto já era vendido antes de setembro de 2024 e o pote foi fabricado até 1º de setembro de 2026, ele pode estar regular sem aparecer ali: nesse caso, pergunte ao fabricante ou à vigilância sanitária da cidade onde ele foi fabricado. Produto lançado de 1º de setembro de 2024 em diante tem de estar notificado." },
      { q: "Como saber se o whey é falsificado?", a: "Compare o pote com o do site do fabricante. Num suplemento em pó que a Anvisa mandou apreender em fevereiro de 2026, após denúncia de falsificação, os sinais eram código de barras fora da área branca, tabela nutricional desalinhada, selo de segurança de alumínio de baixa qualidade e impressão ruim. Preço muito abaixo da média também é alerta." },
      { q: "O suplemento chegou com o lacre violado. O que fazer?", a: "Não consuma, fotografe a embalagem e abra a reclamação pelo canal da plataforma. Pelo art. 26 do Código de Defesa do Consumidor, o prazo para reclamar de defeito aparente em produto não durável é de 30 dias da entrega. Em compra online, você também pode desistir em 7 dias pelo art. 49." },
      { q: "Como comparar o preço de dois potes de whey?", a: "Calcule o custo por grama de proteína: divida o peso do pote pelo tamanho da porção, multiplique pela proteína por porção e divida o preço por esse total. O pote mais barato na etiqueta pode ser o mais caro por grama de proteína." }
    ],
    fontes: [
      { nome: "Anvisa: Suplementos alimentares, perguntas frequentes (página modificada em 12/11/2025)", url: "https://www.gov.br/anvisa/pt-br/assuntos/alimentos/suplementos-alimentares/perguntas-frequentes" },
      { nome: "Anvisa: Regularização de alimentos e embalagens, RDC 843/2024 e IN 281/2024 (página modificada em 04/09/2024)", url: "https://www.gov.br/anvisa/pt-br/setorregulado/regularizacao/alimentos/dispensa-de-registro" },
      { nome: "Anvisa: alerta para prazo de adequação às regras de regularização de alimentos (notícia de 11/08/2026)", url: "https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2026/anvisa-alerta-para-prazo-de-adequacao-as-regras-de-regularizacao-de-alimentos" },
      { nome: "Anvisa: alerta e orienta sobre o prazo de adequação às regras de regularização de alimentos (notícia de 01/09/2026)", url: "https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2026/anvisa-alerta-e-orienta-sobre-o-prazo-de-adequacao-as-regras-de-regularizacao-de-alimentos" },
      { nome: "Anvisa: portal de consultas, alimentos", url: "https://consultas.anvisa.gov.br/#/alimentos/" },
      { nome: "Anvisa: proíbe suplemento alimentar após denúncia de falsificação, RE 661/2026 (notícia de 23/02/2026)", url: "https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2026/anvisa-proibe-suplemento-alimentar-apos-denuncia-de-falsificacao" },
      { nome: "Senacon, Ministério da Justiça: creatina falsificada é alvo de fiscalização em plataformas digitais (notícia de 02/12/2024)", url: "https://www.gov.br/mj/pt-br/assuntos/noticias/creatina-falsificada-e-alvo-de-fiscalizacao-em-plataformas-digitais" },
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, arts. 18, 26 e 49, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
      { nome: "Anvisa: como saber se um suplemento alimentar é autorizado, passo a passo da consulta", url: "https://www.gov.br/anvisa/pt-br/assuntos/alimentos/suplementos-alimentares/como-saber-se-um-suplemento-alimentar-e-autorizado" },
      { nome: "Anvisa: consulte produtos irregulares", url: "https://www.gov.br/anvisa/pt-br/assuntos/alimentos/suplementos-alimentares/consulte-produtos-irregulares" },
      { nome: "Lei 8.234/1991, art. 4º, VII, atividades do nutricionista (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/1989_1994/l8234.htm" }
    ],
    conteudo: `<p>Whey e creatina aparecem em promoção o ano inteiro, e são alvo conhecido de fraude: a Senacon e a Anvisa já agiram contra creatina adulterada e suplemento proteico falsificado vendidos em plataformas de comércio eletrônico. A boa notícia é que dá para conferir bastante coisa antes de pagar, sem laboratório. <strong>Para saber se o suplemento é regular, consulte no portal da Anvisa o número do processo que vem no rótulo, compre de loja oficial da marca ou de vendedor com histórico, confira lote, validade e lacre quando o pote chegar e desconfie de preço muito abaixo da média. Whey e creatina não têm "registro": a regra é a notificação na Anvisa.</strong> Abaixo está cada passo, o que a lei garante se o pote chegar violado e a conta que mostra se a promoção é boa de verdade.</p>

<h2>Whey e creatina precisam de registro na Anvisa?</h2>
<p>Não precisam de registro: a palavra certa é notificação (a exceção histórica são produtos com enzimas ou probióticos, que tinham registro pelas regras de 2018). A Anvisa trata whey, creatina e produtos parecidos como suplemento alimentar, categoria criada em 27 de julho de 2018 pela RDC 243/2018. Suplemento não é medicamento: segundo a agência, é destinado a pessoas saudáveis, para complementar a alimentação, e não serve para tratar, prevenir ou curar doença.</p>
<p>A forma de regularizar mudou, e isso explica muita confusão em anúncio:</p>
<table>
<thead><tr><th>Período</th><th>Regra para suplemento alimentar</th><th>O que você consegue consultar</th></tr></thead>
<tbody>
<tr><td>De 2018 até 31 de agosto de 2024</td><td>Só suplementos com enzimas ou probióticos precisavam de registro; os demais eram dispensados e apenas comunicados à vigilância sanitária local</td><td>A Anvisa informa que não há banco de dados público dos produtos apenas comunicados</td></tr>
<tr><td>A partir de 1º de setembro de 2024</td><td>A RDC 843/2024 e a IN 281/2024 passaram a exigir a notificação de todos os suplementos na Anvisa</td><td>Produtos notificados aparecem no portal de consultas da Anvisa</td></tr>
<tr><td>Até 1º de setembro de 2026</td><td>Prazo final para notificar os suplementos que já estavam no mercado pelas regras antigas</td><td>Produto comunicado à vigilância local até 31 de agosto de 2024 e fabricado até 1º de setembro de 2026 pode ser vendido até o fim da validade, mesmo sem notificação</td></tr>
</tbody>
</table>
<p>Então, quando um anúncio diz "registrado na Anvisa" para um whey comum, ele está, no mínimo, usando a palavra errada. E quando usa o nome da Anvisa como selo de resultado, desconfie: a agência diz que suplemento não pode prometer prevenir, tratar ou curar doença.</p>

<h2>Como consultar o suplemento na Anvisa?</h2>
<p>A consulta é pública e gratuita, no <a href="https://consultas.anvisa.gov.br/#/alimentos/" rel="noopener">portal de consultas da Anvisa, área de alimentos</a>. O caminho que a <a href="https://www.gov.br/anvisa/pt-br/assuntos/alimentos/suplementos-alimentares/como-saber-se-um-suplemento-alimentar-e-autorizado" rel="noopener">própria Anvisa ensina</a> é este:</p>
<ol>
<li>Ache no rótulo a frase "Alimento notificado na Anvisa": o número do processo vem logo depois.</li>
<li>No portal, clique em "busca avançada", preencha o "número do processo" e clique em "consultar".</li>
<li>Leia a situação: "Ativo" quer dizer que o produto está regularizado; "Inativo", que não está.</li>
</ol>
<p>Confira também se o produto e a empresa do resultado são os do rótulo. Se o anúncio não mostra o número, peça ao vendedor uma foto do rótulo. E vale uma segunda busca, na <a href="https://consultas.anvisa.gov.br/#/dossie/" rel="noopener">lista de produtos irregulares da Anvisa</a>: em "tipos de produtos", escolha "alimento", escreva o nome no campo "produto" e clique em "consultar".</p>
<p>Agora a observação honesta, porque ela evita conclusão errada: não aparecer na consulta não prova, sozinho, que o produto é irregular. Em 1º de setembro de 2026 a Anvisa escreveu que "a ausência da notificação não torna o produto automaticamente irregular no mercado": suplementos comunicados à vigilância local até 31 de agosto de 2024 e fabricados até 1º de setembro de 2026 "poderão continuar sendo comercializados até o término de seu prazo de validade". Na prática:</p>
<ul>
<li><strong>Apareceu como "Ativo", com o produto e a empresa do rótulo:</strong> o produto está regularizado. Ainda falta conferir se o pote que vai chegar é o verdadeiro.</li>
<li><strong>Apareceu como "Inativo":</strong> pela Anvisa, o produto não está regularizado. Não compre.</li>
<li><strong>Não apareceu, o produto já existia antes de setembro de 2024 e o pote foi fabricado até 1º de setembro de 2026:</strong> pode estar regular pela regra de transição. Pergunte ao fabricante, pelo canal oficial dele, ou à vigilância sanitária da cidade onde o produto foi fabricado (o endereço do fabricante tem de estar no rótulo, e a Anvisa publica os <a href="https://www.gov.br/anvisa/pt-br/assuntos/snvs/contatos-vigilancias-sanitarias" rel="noopener">contatos das vigilâncias dos estados e das capitais</a>).</li>
<li><strong>Não apareceu e o produto é novo, ou o pote foi fabricado depois:</strong> sinal de alerta. A notificação é obrigatória para manter a regularização, e a autoridade sanitária avalia cada caso.</li>
</ul>
<p>Segundo a Anvisa, o rótulo do alimento notificado traz a declaração "Alimento notificado na Anvisa", com o número do processo. Rótulos impressos antes da notificação podem ser usados por até 180 dias, contados da data da notificação, só para esgotar embalagens. Para quem notificou no último dia do prazo, 1º de setembro de 2026, isso vai até o fim de fevereiro de 2027, então um pote regular ainda pode chegar sem essa frase.</p>

<h2>O que o rótulo de um suplemento é obrigado a mostrar?</h2>
<p>A Anvisa lista o que tem de estar na embalagem. É a sua régua para comparar a foto do anúncio com o pote que chegou:</p>
<ul>
<li>A expressão <strong>SUPLEMENTO ALIMENTAR</strong>, em caixa alta e negrito, seguida da forma do produto (em pó, em cápsulas).</li>
<li>Recomendação de uso, com quantidade e frequência diárias.</li>
<li>Advertências e restrições de uso, quando houver.</li>
<li>Tabela nutricional e lista completa de ingredientes.</li>
<li>Declaração de alergênicos, glúten e lactose.</li>
<li>Prazo de validade, origem e lote, como em todo alimento.</li>
</ul>
<p>O que o rótulo não pode ter: promessa de prevenir, tratar ou curar doença. A Anvisa reserva esse tipo de alegação a medicamento e alerta que promessa milagrosa pode indicar produto enganoso ou com substância não permitida.</p>

<h2>Quais sinais no anúncio indicam suplemento falsificado?</h2>
<p>Preço muito abaixo da média, vendedor sem vínculo com a marca, peso ou quantidade diferentes do anúncio e fotos sem o rótulo traseiro. O primeiro é alerta da Senacon; os outros três são da nossa conferência de oferta, e o caso da Anvisa, logo abaixo, mostra por que vale olhar quem vende. Em dezembro de 2024, a Senacon informou que plataformas de comércio eletrônico foram notificadas a suspender a venda de creatina adulterada e orientou o consumidor a ficar atento a "preços muito abaixo da média" e a "rótulos mal redigidos". Em fevereiro de 2026, a Anvisa mandou apreender um suplemento proteico em pó vendido em plataformas eletrônicas com a marca de um fabricante que disse não reconhecer o produto.</p>
<ul>
<li><strong>Preço muito abaixo da média</strong> das outras lojas para o mesmo pote e o mesmo peso.</li>
<li><strong>Quem vende.</strong> Loja oficial da marca dentro da plataforma, ou vendedor que o fabricante lista no próprio site, reduz muito o risco. Na Shopee, veja <a href="/blog/como-saber-se-loja-da-shopee-e-confiavel">como saber se a loja é confiável</a>.</li>
<li><strong>Peso e quantidade.</strong> Confira se o anúncio e o link falam do mesmo peso (900 g não é 450 g) e da mesma quantidade (kit com 2 não é 1 pote).</li>
<li><strong>Fotos só de catálogo,</strong> sem imagem do rótulo traseiro, da tabela nutricional ou do lote.</li>
</ul>
<p>No pote, quando chegar, os sinais do caso da Anvisa foram: código de barras fora da área branca padrão, tabela nutricional desalinhada, selo de segurança de alumínio de baixa qualidade e impressão ruim em papel opaco. Compare com as fotos do site do fabricante antes de abrir.</p>
<p>Nossa régua, para você usar também: no Tem Descontos, produto da Shopee só sai no grupo com nota 4,5 ou mais e pelo menos 50 vendas, e a oferta é descartada quando o link abre produto ou quantidade diferente do anúncio. É um filtro de loja e de preço. Ele não testa o conteúdo do pote: essa parte da conferência é sua, com o rótulo na mão. Em eletrônico a lógica é a mesma, com outro órgão: <a href="/blog/tv-box-homologado-anatel-como-saber">TV box se confere pelo número de homologação da Anatel</a>.</p>

<h2>Como saber se a promoção é boa? A conta do custo por grama de proteína</h2>
<p>Preço de pote não compara nada, porque os potes têm pesos e concentrações diferentes. Como engenheiro, eu só comparo na mesma unidade. No whey, a unidade é o grama de proteína:</p>
<ol>
<li>Pegue na tabela nutricional o tamanho da porção e a proteína por porção.</li>
<li>Divida o peso líquido do pote pelo tamanho da porção: é o número de porções.</li>
<li>Multiplique as porções pela proteína por porção: é a proteína total do pote.</li>
<li>Divida o preço pela proteína total: é o custo por grama de proteína.</li>
</ol>
<p>Um exemplo com números inventados, só para mostrar a conta (não são produtos nem preços reais):</p>
<table>
<thead><tr><th>Item</th><th>Pote A (exemplo fictício)</th><th>Pote B (exemplo fictício)</th></tr></thead>
<tbody>
<tr><td>Preço (inventado, só para a conta)</td><td>R$ 100</td><td>R$ 120</td></tr>
<tr><td>Peso líquido</td><td>900 g</td><td>900 g</td></tr>
<tr><td>Porção</td><td>30 g</td><td>30 g</td></tr>
<tr><td>Proteína por porção</td><td>15 g</td><td>24 g</td></tr>
<tr><td>Porções no pote</td><td>30</td><td>30</td></tr>
<tr><td>Proteína total</td><td>450 g</td><td>720 g</td></tr>
<tr><td>Custo por grama de proteína</td><td>R$ 0,22</td><td>R$ 0,17</td></tr>
</tbody>
</table>
<p>O pote A é o mais barato na etiqueta e o mais caro no que interessa. Na creatina a lógica é a mesma: multiplique o número de porções pelos gramas de creatina de cada porção e divida o preço por esse total. E, antes de comemorar o desconto, veja se o preço riscado é real em <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a>.</p>
<p>Essa conta compara potes, não decide o que você deve tomar. Se a dúvida ainda é qual tipo de suplemento faz sentido para o seu objetivo, o EvolProt, sistema para nutricionistas e personal trainers que é do mesmo dono deste site, explica <a href="https://evolprot.com/blog/whey-ou-hipercalorico-diferenca-e-quando-usar" rel="noopener">a diferença entre whey e hipercalórico e quando cada um faz sentido</a>. Aqui não indicamos marca nem dose: a prescrição de suplemento está entre as atribuições do nutricionista (Lei 8.234/1991, art. 4º, VII).</p>

<h2>Chegou violado, vencido ou falsificado: o que fazer?</h2>
<p>Não consuma. Fotografe o pote, o lacre, o lote e a validade antes de qualquer outra coisa, e siga por três caminhos, que se somam:</p>
<ul>
<li><strong>Reclame do defeito.</strong> Suplemento é produto não durável: pelo art. 26 do Código de Defesa do Consumidor, o prazo para reclamar de defeito aparente é de "trinta dias", contados da entrega. O art. 18 dá, em regra, até 30 dias para o fornecedor resolver, mas o § 3º permite pedir de imediato a troca, o dinheiro de volta ou o abatimento quando o defeito não tem conserto que preserve o produto, e, na nossa leitura, alimento violado, vencido ou falsificado entra nessa regra. O passo a passo está em <a href="/blog/produto-com-defeito-comprado-online">produto com defeito comprado online</a>.</li>
<li><strong>Ou desista da compra.</strong> Em compra online, o art. 49 do CDC dá 7 dias, contados do recebimento, para desistir sem dar motivo. Veja como pedir em <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento na compra online</a>.</li>
<li><strong>Use a proteção da plataforma.</strong> Abra o pedido pelo canal da loja, por escrito e dentro do prazo dela: explicamos a <a href="/blog/garantia-de-a-a-z-amazon">Garantia de A a Z da Amazon</a> e a <a href="/blog/compra-garantida-mercado-livre">Compra Garantida do Mercado Livre</a>.</li>
</ul>
<p>Suspeita de falsificação também se denuncia: a Anvisa recebe a denúncia pela plataforma Fala.BR, na opção "denúncia" (pode ser anônima, e ajuda mandar <a href="https://www.gov.br/anvisa/pt-br/assuntos/alimentos/suplementos-alimentares" rel="noopener">foto de todos os lados do rótulo</a>), e vale avisar o fabricante pelo canal oficial dele, informando o lote.</p>

<h2>Checklist antes de comprar suplemento em promoção</h2>
<ol>
<li>O vendedor é a loja oficial da marca ou tem histórico (nota e vendas)?</li>
<li>O produto aparece como "Ativo" no portal de consultas da Anvisa, com a mesma empresa do rótulo?</li>
<li>O anúncio mostra o rótulo, com SUPLEMENTO ALIMENTAR, tabela nutricional, lote e validade?</li>
<li>O peso e a quantidade do link são os mesmos do anúncio?</li>
<li>O custo por grama de proteína é melhor que o do pote que você já compra?</li>
<li>O preço está muito abaixo de todas as outras lojas? Se sim, descubra o porquê antes de pagar.</li>
</ol>`,
  },
  {
    slug: "celulares-mais-vendidos-mercado-livre",
    titulo: "Os 5 celulares mais vendidos no Mercado Livre: o que muda entre eles e para quem serve cada um",
    metaTitle: "5 celulares mais vendidos no Mercado Livre, comparados",
    metaDescription: "Galaxy A17 4G lidera o ranking de celulares do Mercado Livre em 30/11/2026. Veja tela, RAM, NFC e anos de atualização dos 5 primeiros, com dado do fabricante.",
    resumo: "O ranking oficial de mais vendidos do Mercado Livre em 30 de novembro de 2026, com a ficha de cada celular conferida na página do fabricante e para quem cada um serve.",
    resumoRapido: [
      "No ranking de mais vendidos do Mercado Livre em 30 de novembro de 2026, a ordem era: Galaxy A17 4G, Galaxy A07, Moto G06, Moto G17 e iPhone 17.",
      "Para a maioria das pessoas, o Galaxy A17 4G é o mais equilibrado dos quatro de entrada: tela Super AMOLED Full HD+, 8 GB de RAM, NFC e 6 atualizações de Android prometidas pela Samsung.",
      "Galaxy A07 e Moto G06 não têm NFC (não pagam por aproximação). Moto G06 e Moto G17 têm 4 GB de RAM física; o \"RAM Boost\" é memória virtual.",
      "O iPhone 17 é o único 5G e o único com IP68 da lista, mas é de outra faixa de preço: compare com aparelhos do mesmo nível."
    ],
    dataPublicacao: "2026-11-30",
    conferidoEm: "novembro de 2026",
    tags: ["celulares mais vendidos", "celular mais vendido mercado livre", "celulares mais vendidos mercado livre", "galaxy a17 ou moto g06", "celular barato com nfc", "melhor celular custo benefício"],
    servico: "como-saber-se-a-promocao-e-verdadeira",
    categoria: "ofertas-e-cupons",
    imagem: "/blog/celulares-mais-vendidos-mercado-livre.webp",
    faq: [
      { q: "Qual o celular mais vendido no Mercado Livre?", a: "Em 30 de novembro de 2026, o primeiro lugar do ranking de mais vendidos da categoria Celulares e Smartphones do Mercado Livre era o Samsung Galaxy A17 4G de 256 GB e 8 GB de RAM. O ranking é atualizado pela loja e muda com o tempo; o link está nas fontes do post." },
      { q: "Quais celulares baratos da lista têm NFC para pagar por aproximação?", a: "Entre os quatro de entrada, o Galaxy A17 e o Moto G17 têm NFC, segundo a Samsung e a Motorola. O Galaxy A07 e o Moto G06 não têm: a Motorola diz na página do G06 que ele não faz pagamento por aproximação, e a tabela de lançamento da Samsung marca o A07 sem NFC." },
      { q: "Galaxy A07 ou Moto G06: qual escolher?", a: "Os dois são 4G, sem NFC e com tela HD+. O A07 tem 8 GB de RAM e 6 atualizações de Android prometidas pela Samsung; o G06 tem tela maior (6,9 polegadas, 120 Hz), bateria de 5.200 mAh e IP64, mas 4 GB de RAM física, carregador de 10 W e nenhum prazo de atualização informado na página da Motorola. Para ficar anos com o aparelho, o A07 leva vantagem." },
      { q: "RAM Boost e RAM Plus contam como memória RAM?", a: "RAM Boost e RAM Plus não contam como memória RAM: a Motorola diz na página do produto que o RAM Boost não corresponde à RAM física e usa parte do armazenamento interno; a Samsung diz no comunicado de lançamento que o RAM Plus é memória virtual criada com parte da memória interna. Para comparar aparelhos, vale a RAM física." },
      { q: "É seguro comprar celular no Mercado Livre?", a: "É, quando a compra é feita e paga dentro do site ou do app: aí vale a Compra Garantida, com prazo para reclamar se o aparelho não chegar ou vier diferente do anúncio. Prefira a loja oficial da marca, confira se o modelo do anúncio é exatamente o que você quer (4G ou 5G, 128 ou 256 GB) e nunca pague o vendedor por fora." }
    ],
    fontes: [
      { nome: "Mercado Livre: mais vendidos em Celulares e Smartphones (ranking consultado em 30/11/2026, 14h30)", url: "https://www.mercadolivre.com.br/mais-vendidos/MLB1055" },
      { nome: "Samsung Newsroom Brasil: comunicado de lançamento do Galaxy A17 e do Galaxy A07 no Brasil, com tabela de especificações (8/9/2025)", url: "https://news.samsung.com/br/feitos-para-durar-samsung-apresenta-galaxy-a17-e-galaxy-a07-no-brasil-com-armazenamento-robusto-recursos-ai-processador-de-alto-desempenho-e-ate-6-anos-de-atualizacoes" },
      { nome: "Samsung Brasil: Galaxy A17 256 GB (SM-A175F), especificações (consultada em 30/11/2026)", url: "https://www.samsung.com/br/smartphones/galaxy-a/galaxy-a17-light-blue-256gb-sm-a175flbhzto/" },
      { nome: "Samsung Brasil: Galaxy A07 256 GB (SM-A075M), especificações (consultada em 30/11/2026)", url: "https://www.samsung.com/br/smartphones/galaxy-a/galaxy-a07-green-256gb-sm-a075mzgizto/" },
      { nome: "Motorola, loja oficial no Brasil: Moto G06 256 GB, ficha técnica (consultada em 30/11/2026)", url: "https://www.motorola.com.br/smartphone-moto-g06-256-gb/p" },
      { nome: "Motorola, loja oficial no Brasil: Moto G17 128 GB, ficha técnica (consultada em 30/11/2026)", url: "https://www.motorola.com.br/smartphone-moto-g17-128-gb/p" },
      { nome: "Apple Brasil: iPhone 17, especificações técnicas (consultada em 30/11/2026)", url: "https://www.apple.com/br/iphone-17/specs/" }
    ],
    produtos: [
      {
        nome: "Samsung Galaxy A17 4G 256 GB / 8 GB",
        loja: "Mercado Livre",
        foto: "/blog/produtos/galaxy-a17.webp",
        link: "https://temdescontos.com.br/xcyea",
        posicao: "1º mais vendido",
        destaques: [
          "Tela Super AMOLED de 6,7\" Full HD+ (1080 x 2340), com 90 Hz",
          "8 GB de RAM, 256 GB e processador MediaTek Helio G99",
          "Câmera principal de 50 MP com estabilização óptica, NFC e proteção IP54",
          "6 atualizações de Android; segurança até 30 de setembro de 2031, segundo a Samsung"
        ],
        paraQuem: "quem quer o aparelho mais completo da faixa de entrada e pretende ficar com ele por anos: tela melhor, pagamento por aproximação e o suporte mais longo da lista entre os Android.",
        atencao: "esta é a versão 4G. O Galaxy A17 5G é outro aparelho, com outro processador (Exynos 1330): confira o nome do anúncio antes de pagar."
      },
      {
        nome: "Samsung Galaxy A07 4G 256 GB / 8 GB",
        loja: "Mercado Livre",
        foto: "/blog/produtos/galaxy-a07.webp",
        link: "https://temdescontos.com.br/xeebi",
        posicao: "2º mais vendido",
        destaques: [
          "Tela de 6,7\" HD+ (720 x 1600, PLS LCD), com 90 Hz",
          "8 GB de RAM, 256 GB e o mesmo Helio G99 do A17 4G",
          "Bateria de 5.000 mAh e proteção IP54",
          "6 atualizações de Android; segurança até 31 de agosto de 2031, segundo a Samsung"
        ],
        paraQuem: "quem quer gastar menos sem abrir mão de memória e de atualização por muitos anos, e não usa o celular para pagar por aproximação.",
        atencao: "não tem NFC e a tela é HD+, menos nítida que a Full HD+ do A17. A câmera frontal é de 8 MP."
      },
      {
        nome: "Motorola Moto G06 256 GB",
        loja: "Mercado Livre",
        foto: "/blog/produtos/moto-g06.webp",
        link: "https://temdescontos.com.br/2ttwn",
        posicao: "3º mais vendido",
        destaques: [
          "A maior tela da lista: 6,9\" HD+ (720 x 1640), com 120 Hz",
          "Bateria de 5.200 mAh e proteção IP64",
          "Alto-falantes estéreo com Dolby Atmos e entrada para fone P2",
          "4 GB de RAM, 256 GB e processador MediaTek Helio G81 Extreme"
        ],
        paraQuem: "quem quer tela grande e bateria para vídeo, WhatsApp e redes sociais, num uso leve.",
        atencao: "4 GB de RAM física (os outros 8 GB de \"RAM Boost\" são memória virtual), sem NFC, carregador de 10 W (a Motorola fala em cerca de 2 horas para a carga completa) e a página não informa por quantos anos ele recebe atualização."
      },
      {
        nome: "Motorola Moto G17 128 GB / 4 GB",
        loja: "Mercado Livre",
        foto: "/blog/produtos/moto-g17.webp",
        link: "https://temdescontos.com.br/sn9qm",
        posicao: "4º mais vendido",
        destaques: [
          "Tela de 6,7\" Full HD+ (1080 x 2400), 60 Hz, até 1050 nits",
          "Câmera de 50 MP (sensor Sony LYTIA 600) com ultra-wide de 5 MP; frontal de 32 MP",
          "5.200 mAh, carregador TurboPower de 20 W na caixa, NFC e IP64"
        ],
        paraQuem: "quem prefere Motorola, quer tela nítida e NFC para pagar por aproximação, e tira muita selfie.",
        atencao: "4 GB de RAM física e 128 GB nesta versão, tela de 60 Hz e a página da Motorola não informa por quantos anos ele recebe atualização."
      },
      {
        nome: "Apple iPhone 17 256 GB",
        loja: "Mercado Livre",
        foto: "/blog/produtos/iphone-17.webp",
        link: "https://temdescontos.com.br/7h88q",
        posicao: "5º mais vendido",
        destaques: [
          "Tela OLED Super Retina XDR de 6,3\" com ProMotion de até 120 Hz",
          "Chip A19; câmeras traseiras de 48 MP (principal e ultra-angular) e frontal de 18 MP",
          "5G, NFC e IP68 (até 6 metros por até 30 minutos)",
          "Até 30 horas de reprodução de vídeo, segundo a Apple"
        ],
        paraQuem: "quem já usa iPhone ou quer o aparelho mais potente da lista e pode pagar bem mais por isso.",
        atencao: "é de outra faixa de preço: compare com os Android topo de linha, não com os outros quatro desta lista. A Apple não informa a capacidade da bateria em mAh nem a RAM na ficha técnica."
      }
    ],
    conteudo: `<p>Toda vez que chega uma data de desconto, a pergunta "qual celular eu compro?" volta. Uma pista honesta é olhar o que as pessoas estão comprando de fato, e o Mercado Livre publica isso: o ranking de mais vendidos de cada categoria. <strong>Em 30 de novembro de 2026, os 5 celulares mais vendidos no Mercado Livre eram, nesta ordem, o Samsung Galaxy A17 4G, o Galaxy A07, o Moto G06, o Moto G17 e o iPhone 17. Para a maioria das pessoas, o Galaxy A17 4G é o mais equilibrado dos quatro de entrada: tela Super AMOLED Full HD+, 8 GB de RAM, NFC e 6 atualizações de Android prometidas pela Samsung.</strong> Mais vendido não quer dizer melhor para você, então abaixo vai a ficha de cada um, conferida na página do fabricante, e para quem cada um serve.</p>
<p>Um aviso de método. A ficha de catálogo dos anúncios do Mercado Livre tem erro: ao montar este post, achamos peso da caixa no lugar do peso do aparelho e câmera frontal com o número trocado. Por isso, todo número de tela, bateria, processador, memória, NFC, resistência e atualização daqui saiu da página oficial da Samsung, da Motorola ou da Apple no Brasil. O que o fabricante não informa, nós também não informamos. E não há preço escrito: preço de celular muda todo dia, e o botão de cada card abre o preço de hoje.</p>

<h2>Quais são os 5 celulares mais vendidos no Mercado Livre?</h2>
<p>Esta é a lista do ranking oficial da categoria Celulares e Smartphones, consultado em 30 de novembro de 2026, às 14h30. O ranking é da loja e muda com as vendas: se você abrir a página em outro dia, a ordem pode ser outra.</p>
<!--produtos-->
<p>Só para contexto, do 6º ao 10º lugar estavam o Moto G37 5G, o Motorola Edge 60 Fusion, o Galaxy S25 FE, o Motorola Edge 70 Fusion e o Galaxy A17 5G. Repare no último: o Galaxy A17 aparece duas vezes no ranking porque a versão 4G e a 5G são aparelhos diferentes, e a Samsung informa processadores diferentes para cada uma (MediaTek Helio G99 na 4G, Exynos 1330 na 5G).</p>

<h2>Comparativo: tela, bateria, memória e atualizações</h2>
<p>A tabela junta os pontos que mais pesam na compra. Os dados são das versões do ranking (256 GB nos dois Samsung, no Moto G06 e no iPhone; 128 GB no Moto G17).</p>
<table>
<thead><tr><th>Modelo</th><th>Tela</th><th>Bateria</th><th>Processador</th><th>RAM física</th><th>Rede</th><th>NFC</th><th>Resistência</th><th>Atualizações</th></tr></thead>
<tbody>
<tr><td>Galaxy A17 4G</td><td>6,7" Super AMOLED Full HD+, 90 Hz</td><td>5.000 mAh</td><td>MediaTek Helio G99</td><td>8 GB</td><td>4G</td><td>Sim</td><td>IP54</td><td>6 versões de Android; segurança até 30/09/2031</td></tr>
<tr><td>Galaxy A07</td><td>6,7" LCD HD+, 90 Hz</td><td>5.000 mAh</td><td>MediaTek Helio G99</td><td>8 GB</td><td>4G</td><td>Não</td><td>IP54</td><td>6 versões de Android; segurança até 31/08/2031</td></tr>
<tr><td>Moto G06</td><td>6,9" HD+, 120 Hz</td><td>5.200 mAh</td><td>MediaTek Helio G81 Extreme</td><td>4 GB</td><td>4G</td><td>Não</td><td>IP64</td><td>Não informado na página</td></tr>
<tr><td>Moto G17</td><td>6,7" Full HD+, 60 Hz</td><td>5.200 mAh</td><td>MediaTek Helio G81 Extreme</td><td>4 GB</td><td>4G</td><td>Sim</td><td>IP64</td><td>Não informado na página</td></tr>
<tr><td>iPhone 17</td><td>6,3" OLED, até 120 Hz</td><td>Não informado em mAh</td><td>Apple A19</td><td>Não informado</td><td>5G</td><td>Sim</td><td>IP68</td><td>Não informado na ficha técnica</td></tr>
</tbody>
</table>
<p>Fontes: comunicado de lançamento e páginas da Samsung Brasil (Galaxy A17 e A07), loja oficial da Motorola no Brasil (Moto G06 e G17) e especificações da Apple Brasil (iPhone 17), todas consultadas em 30 de novembro de 2026. Os links estão no fim do post.</p>
<p>Uma observação honesta sobre a última coluna. A Samsung escreve o prazo: seis atualizações de sistema e seis anos de atualização de segurança, contados do lançamento global, com a data final na própria ficha de cada modelo. Na página do Moto G17, a Motorola diz que ele recebe atualizações regulares de segurança e de software, sem dizer quantas nem até quando; na do Moto G06, não há informação sobre atualizações. Não é o mesmo que dizer que não recebem; é que não dá para comparar um prazo escrito com um prazo que não foi informado.</p>

<h2>Como escolher entre eles?</h2>
<p>Quatro perguntas resolvem quase todos os casos. Responda na ordem.</p>
<h3>1. Você paga com o celular por aproximação?</h3>
<p>Se sim, a escolha fica entre o Galaxy A17, o Moto G17 e o iPhone 17. Pagar encostando o celular na maquininha depende de NFC, e o Galaxy A07 e o Moto G06 não têm. A Motorola escreve isso com todas as letras na página do G06: sem NFC, não é possível usar pagamentos por aproximação.</p>
<h3>2. Quanto de memória RAM de verdade o aparelho tem?</h3>
<p>Desconfie do número grande no título do anúncio. Os dois Motorola da lista têm 4 GB de RAM física; os "mais 8 GB de RAM Boost" são memória virtual. A própria Motorola explica, na página do produto, que o RAM Boost não corresponde à RAM física e que usa parte do armazenamento interno. A Samsung explica o mesmo sobre o RAM Plus no comunicado de lançamento. Na prática, 4 GB servem para WhatsApp, redes sociais e vídeo, mas o aparelho tende a recarregar apps que estavam abertos quando você troca muito de um para outro. Se você usa muitos apps ao mesmo tempo, os 8 GB físicos do A17 e do A07 fazem diferença.</p>
<h3>3. A tela é Full HD+ ou HD+?</h3>
<p>O Galaxy A17 e o Moto G17 têm tela Full HD+ (1080 pixels na largura). O Galaxy A07 e o Moto G06 têm HD+ (720 pixels). Numa tela de 6,7 ou 6,9 polegadas, a HD+ mostra letra e foto menos nítidas, o que se nota mais em quem lê muito no celular. A taxa de atualização é outra coisa: ela diz quão suave fica a rolagem. O Moto G06 tem 120 Hz, mais suave, mas em resolução HD+; o Moto G17 tem 60 Hz, menos suave, mas Full HD+. O A17 junta Full HD+ e 90 Hz.</p>
<h3>4. Por quanto tempo você pretende ficar com o aparelho?</h3>
<p>Se a ideia é usar por quatro, cinco anos, o prazo de atualização de segurança pesa: celular sem atualização fica mais exposto a falhas que já são conhecidas. Entre os Android da lista, só os dois Samsung têm o prazo escrito na ficha (até 2031). Se você troca de celular a cada dois anos, esse ponto pesa menos e entram na conta a bateria e a tela grande do G06.</p>
<p>E o 5G? Entre os cinco, só o iPhone 17 tem. Os quatro de entrada são 4G. Para quem usa o celular para WhatsApp, redes e vídeo, o 4G resolve; se você mora onde o 5G já funciona bem e quer usar, os modelos 5G do ranking estão do 6º lugar para baixo, inclusive o Galaxy A17 5G.</p>
<p>Um atalho, se você quer só uma frase por perfil: quem quer o mais completo sem sair da faixa de entrada, Galaxy A17 4G; quem quer gastar menos e ficar anos com o aparelho, Galaxy A07; quem quer tela gigante e bateria para vídeo, Moto G06; quem quer Motorola com NFC e boa selfie, Moto G17; quem já está no ecossistema da Apple, iPhone 17.</p>

<h2>Como comprar celular no Mercado Livre com segurança?</h2>
<p>O ranking diz o que vende, não quem vende. O mesmo celular aparece em vários anúncios, de vendedores diferentes. Antes de pagar:</p>
<ul>
<li><strong>Confira o modelo exato.</strong> Galaxy A17 4G e A17 5G são aparelhos diferentes; 128 GB com 4 GB de RAM e 256 GB com 8 GB também. O título do anúncio tem de bater com o que você escolheu.</li>
<li><strong>Prefira a loja oficial da marca</strong> ou vendedor com bom histórico de vendas e reputação. Aparelho com nota fiscal e garantia do fabricante no Brasil evita dor de cabeça no conserto.</li>
<li><strong>Pague sempre dentro do Mercado Livre.</strong> É isso que dá direito à Compra Garantida, que tem prazo para reclamar se o aparelho não chegar ou vier diferente do anúncio. O passo a passo está em <a href="/blog/compra-garantida-mercado-livre">Compra Garantida do Mercado Livre</a>. Vendedor que pede Pix por fora, no WhatsApp, tira você dessa proteção.</li>
<li><strong>Compare o preço com o de outros dias.</strong> Celular é um dos produtos em que o desconto anunciado mais engana. Veja como checar em <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a> e como ler o gráfico em <a href="/blog/historico-de-preco-como-consultar">histórico de preço</a>.</li>
</ul>
<p>Se no carrinho aparecer uma garantia estendida ou um seguro junto com o celular, ele é opcional e cobre coisas diferentes (defeito depois da garantia de fábrica, não roubo nem queda). Explicamos a diferença em <a href="/blog/garantia-estendida-vale-a-pena">garantia estendida vale a pena?</a>.</p>
<p>Um dado nosso, para fechar: no grupo do Tem Descontos, o preço de uma oferta é conferido na página da loja antes de ser postado, porque ele muda. Pelo mesmo motivo este post não traz preço: o que fica de pé por meses é a ficha do fabricante, e é ela que separa um celular do outro.</p>`,
  },
  {
    slug: "gta-5-em-cada-console",
    titulo: "GTA 5 em cada console: como roda no PS5, PS4, Xbox Series e Xbox One, e qual escolher",
    metaTitle: "GTA 5 roda em quais consoles? PS5, PS4, Xbox e qual escolher",
    metaDescription: "Nas duas últimas gerações, o GTA 5 roda no PS5, PS4, Xbox Series X, Series S e Xbox One. Veja o que muda em cada um, o upgrade grátis e qual vale mais a pena.",
    resumo: "Como o GTA V roda em cada console, segundo a Rockstar: modos gráficos, o que muda no Xbox Series S, o upgrade grátis do PS4, o GTA Online e os cartões da PlayStation Store e do Xbox.",
    resumoRapido: [
      "No PS5 e no Xbox Series X, o GTA V roda na versão melhorada de 2022, com três modos: Fidelidade (4K nativo com ray tracing, mirando 30 quadros por segundo), Desempenho e Desempenho RT (4K reconstruído, mirando 60), segundo a Rockstar.",
      "No Xbox Series S, a mesma versão roda em 4K reconstruído a 30 ou em 1080p a 60, sem o modo Desempenho RT. E ele não tem leitor de disco: o GTA em disco não roda nele.",
      "PS4 e Xbox One rodam a versão original. Desde 18 de junho de 2026, quem tem qualquer versão de PS4 ou a versão digital de Xbox One leva a versão nova de graça, segundo a Rockstar.",
      "GTA Online pede PS Plus no PlayStation e Game Pass com multijogador no Xbox. O GTA 6 saiu em 19 de novembro de 2026, só para PS5 e Xbox Series X|S."
    ],
    dataPublicacao: "2026-11-30",
    conferidoEm: "novembro de 2026",
    dataRevisao: "2026-12-21",
    tags: ["gta 5 em cada console", "gta 5 ps5 ou ps4", "gta 5 xbox series s", "gta 5 roda no xbox series s", "gta 5 ps4 no ps5", "upgrade gta 5 ps5 grátis", "gta online precisa de ps plus", "cartão psn", "cartão xbox"],
    servico: "como-saber-se-a-promocao-e-verdadeira",
    categoria: "ofertas-e-cupons",
    imagem: "/blog/gta-5-em-cada-console.webp",
    faq: [
      { q: "GTA 5 roda em quais consoles?", a: "Nas duas últimas gerações de console, roda no PS5, no PS4, no Xbox Series X, no Xbox Series S e no Xbox One. No PS5 e nos dois Xbox Series, roda a versão melhorada de 2022, com modos gráficos de até 4K (no Series S, 4K reconstruído); no PS4 e no Xbox One, roda a versão original." },
      { q: "GTA 5 roda no Xbox Series S?", a: "Roda, e na versão melhorada de PS5 e Xbox Series. Segundo a Rockstar, no Series S o modo Fidelidade usa 4K reconstruído mirando 30 quadros por segundo e o modo Desempenho usa 1080p mirando 60; o modo Desempenho RT, com ray tracing a 60, existe só no PS5 e no Series X. Como o Series S não tem leitor de disco, o jogo tem de ser digital." },
      { q: "Dá para jogar GTA 5 do PS4 no PS5?", a: "Dá. O PS5 roda a grande maioria dos jogos de PS4, segundo a Sony, e desde 18 de junho de 2026 a Rockstar libera a versão de PS5 sem custo para quem tem qualquer versão de PS4 do GTA V. Com o jogo em disco, a Sony exige um PS5 com leitor, um disco do mesmo país ou região da sua conta PlayStation e o disco no leitor sempre que for jogar: confira no anúncio se o disco é da edição brasileira. A Edição Digital só roda jogo baixado; a dos modelos do grupo CFI-2000 (slim) aceita a unidade de disco vendida à parte, e a primeira Edição Digital, de 2020, não." },
      { q: "Precisa de PS Plus para jogar GTA Online?", a: "Precisa. A página do GTA V na PlayStation Store diz \"PS Plus necessário para o jogo online\". No Xbox, o multijogador online no console vem nos planos Essential, Premium e Ultimate do Game Pass. A exceção são semanas de jogo grátis que a Rockstar anuncia de vez em quando, como a de julho de 2026." },
      { q: "GTA 5 em disco de Xbox One tem upgrade grátis para o Xbox Series?", a: "Pelo anúncio da Rockstar, não. A oferta de 18 de junho de 2026 vale para qualquer versão de PS4 e para a versão digital de Xbox One. O disco de Xbox One não aparece na oferta da Rockstar. A Microsoft tem um programa que converte disco qualificado em licença digital, mas a Rockstar não diz se isso conta para o upgrade: não confirmamos. Quem pensa em ir para o Series X|S deve comparar com a versão digital." }
    ],
    fontes: [
      { nome: "Rockstar Games Newswire: GTAV e GTA Online chegam em 15 de março para PS5 e Xbox Series X|S, com modos gráficos, DualSense e transferência de progresso (4/3/2022)", url: "https://www.rockstargames.com/newswire/article/172872k8a375k8/gtav-and-gta-online-coming-march-15-for-playstation-5-and-xbox-series" },
      { nome: "Rockstar Games Newswire: The Next Big Score, upgrade grátis de PS4 e Xbox One digital para PS5 e Xbox Series X|S (17/6/2026)", url: "https://www.rockstargames.com/newswire/article/517k8ak75ao327/the-next-big-score" },
      { nome: "Rockstar Games Newswire: The Kortz Center Heist já disponível no GTA Online, com conteúdo só nas versões novas e semana grátis (14/7/2026)", url: "https://www.rockstargames.com/newswire/article/2525o93834o413/the-kortz-center-heist-now-available-in-gta-online" },
      { nome: "Rockstar Games Newswire: Grand Theft Auto VI já disponível para PS5 e Xbox Series X|S (19/11/2026)", url: "https://www.rockstargames.com/newswire/article/39akk424a9oo53/grand-theft-auto-vi-now-available" },
      { nome: "Rockstar Games Newswire: pré-download do GTA VI e Xbox Cloud Gaming no Xbox One (10/11/2026)", url: "https://www.rockstargames.com/newswire/article/89834o94713o21/pre-load-grand-theft-auto-vi-now" },
      { nome: "PlayStation Brasil: Grand Theft Auto VI, perguntas frequentes (não roda no PS4) (consultada em 30/11/2026)", url: "https://www.playstation.com/pt-br/games/grand-theft-auto-vi/" },
      { nome: "PlayStation Store Brasil: Grand Theft Auto V (PS4 e PS5), recursos e requisito de PS Plus para o online (consultada em 30/11/2026)", url: "https://store.playstation.com/pt-br/product/UP1004-PPSA03420_00-GTAVCROSSGENBUND" },
      { nome: "PlayStation Brasil: compatibilidade regressiva, jogos do PS4 no PS5 (consultada em 30/11/2026)", url: "https://www.playstation.com/pt-br/support/games/ps5-backward-compatibility-games/" },
      { nome: "PlayStation Brasil: página do PS5, modelos com disco e Edição Digital (consultada em 30/11/2026)", url: "https://www.playstation.com/pt-br/ps5/" },
      { nome: "PlayStation Brasil: atualizar jogo de PS4 para a versão de PS5, regras para disco (leitor, região da conta e disco no leitor) (consultada em 30/11/2026)", url: "https://www.playstation.com/pt-br/support/games/upgrade-ps4-game-to-ps5-version/" },
      { nome: "PlayStation Brasil: página do PS4 (consultada em 30/11/2026)", url: "https://www.playstation.com/pt-br/ps4/" },
      { nome: "PlayStation Brasil: cartões-presente da PlayStation Store, perguntas frequentes (consultada em 30/11/2026)", url: "https://www.playstation.com/pt-br/playstation-gift-cards/" },
      { nome: "PlayStation Brasil: problemas ao usar códigos de voucher na PlayStation Store, região do voucher (consultada em 30/11/2026)", url: "https://www.playstation.com/pt-br/support/store/ps-store-voucher-code-problems/" },
      { nome: "Xbox Brasil: Xbox Series S, especificações e perguntas frequentes (consultada em 30/11/2026)", url: "https://www.xbox.com/pt-BR/consoles/xbox-series-s" },
      { nome: "Xbox Brasil: Xbox Series X (consultada em 30/11/2026)", url: "https://www.xbox.com/pt-BR/consoles/xbox-series-x" },
      { nome: "Xbox Brasil: página de consoles (consultada em 30/11/2026)", url: "https://www.xbox.com/pt-BR/consoles" },
      { nome: "Suporte do Xbox: licença digital a partir de disco no Xbox (consultada em 30/11/2026)", url: "https://support.xbox.com/pt-BR/help/games-apps/game-setup-and-play/disc-to-digital-licensing-on-xbox" },
      { nome: "Loja do Xbox: Grand Theft Auto V (Xbox One e Xbox Series X|S) (consultada em 30/11/2026)", url: "https://www.xbox.com/pt-BR/games/store/grand-theft-auto-v-xbox-one-e-xbox-series-xs/9p8rqh67ttt1" },
      { nome: "Xbox Brasil: planos do Xbox Game Pass e multijogador online no console (consultada em 30/11/2026)", url: "https://www.xbox.com/pt-BR/xbox-game-pass" },
      { nome: "Microsoft Store Brasil: cartão-presente do Xbox, código digital (consultada em 30/11/2026)", url: "https://www.microsoft.com/pt-br/p/cartao-presente-do-xbox-codigo-digital/cfq7ttc0k63g" },
      { nome: "Mercado Livre: mais vendidos em Consoles (ranking consultado em 30/11/2026, 16h13)", url: "https://www.mercadolivre.com.br/mais-vendidos/MLB11172" }
    ],
    ordemProdutos: "Os produtos estão separados por console, não pela comissão.",
    produtos: [
      {
        grupo: "ps5",
        nome: "Console PS5 Slim com leitor de disco, 1 TB (CFI-2014)",
        loja: "Mercado Livre",
        foto: "/blog/produtos/ps5-slim-disco.webp",
        link: "https://temdescontos.com.br/6avgi",
        posicao: "Console",
        destaques: [
          "Roda a versão melhorada do GTA V nos três modos: Fidelidade, Desempenho e Desempenho RT, segundo a Rockstar",
          "Leitor de disco Blu-ray: roda jogos de PS5 e de PS4 em disco, segundo a Sony",
          "1 TB de armazenamento, o modelo com leitor que a Sony vende hoje",
          "No GTA V, vibração háptica e gatilhos adaptáveis do DualSense e áudio 3D Tempest"
        ],
        paraQuem: "quem quer jogar o GTA V na melhor versão de console, usar jogo em disco e já ter o console do GTA 6.",
        atencao: "a ficha do anúncio diz que é da região Brasil e que vem com o Astro's Playroom; isso varia de vendedor para vendedor: confira no anúncio o modelo (CFI-2014), se é novo e o que vem na caixa."
      },
      {
        grupo: "ps5",
        nome: "GTA V para PS5, mídia física",
        loja: "Mercado Livre",
        foto: "/blog/produtos/gta5-ps5.webp",
        link: "https://temdescontos.com.br/idnnx",
        posicao: "Jogo",
        destaques: [
          "Versão de PS5, com os modos gráficos da Rockstar e carregamento mais rápido",
          "O GTA Online vem junto com o GTA V, segundo a Rockstar",
          "Precisa de PS5 com leitor de disco"
        ],
        paraQuem: "quem tem PS5 com leitor e prefere o disco, que dá para emprestar ou revender.",
        atencao: "a ficha do anúncio indica edição da Argentina, com áudio em inglês e legendas em português: confira idioma e região no anúncio antes de comprar. Jogar online pede PS Plus."
      },
      {
        grupo: "ps4",
        nome: "Console PS4 Slim 1 TB, kit com dois controles e um jogo",
        loja: "Mercado Livre",
        foto: "/blog/produtos/ps4-slim-kit.webp",
        link: "https://temdescontos.com.br/bbjz7",
        posicao: "Console",
        destaques: [
          "Roda a versão original do GTA V; a Rockstar não informa resolução nem quadros por segundo dessa versão",
          "1 TB de armazenamento e leitor de disco; o kit traz dois controles, segundo o anúncio",
          "Se você passar para o PS5 depois, o GTA V de PS4 dá direito à versão de PS5 sem custo, segundo a Rockstar"
        ],
        paraQuem: "quem quer gastar menos para jogar o GTA V, com um controle a mais para revezar ou para outros jogos, e não se importa com a imagem da versão antiga.",
        atencao: "o anúncio lista \"GTA 5 / Red Dead Redemption 2 / FC 25\" como jogo do kit: confira qual dos três vem e, se você quer o GTA, peça a confirmação ao vendedor antes de pagar. É console da geração anterior vendido por terceiros: confira se é novo, usado ou recondicionado, nota fiscal e garantia. E o GTA 6 não sai para ele."
      },
      {
        grupo: "ps4",
        nome: "GTA V para PS4, mídia física",
        loja: "Mercado Livre",
        foto: "/blog/produtos/gta5-ps4.webp",
        link: "https://temdescontos.com.br/ndwhb",
        posicao: "Jogo",
        destaques: [
          "Roda no PS4 e no PS5 com leitor de disco",
          "Dá direito à versão de PS5 sem custo, segundo a Rockstar (desde 18 de junho de 2026); a Sony exige o disco do mesmo país ou região da conta e o disco no leitor sempre que for jogar",
          "Inclui o GTA Online; o progresso pode ser levado para o PS5"
        ],
        paraQuem: "quem tem PS4 hoje e pensa em ir para o PS5 mais tarde.",
        atencao: "para atualizar um jogo de PS4 em disco para a versão de PS5, a Sony exige PS5 com leitor, disco do mesmo país ou região da conta PlayStation e o disco no leitor sempre que for jogar: confira no anúncio se o disco é da edição brasileira. A Edição Digital só roda jogo baixado; a dos modelos do grupo CFI-2000 (slim) aceita a unidade de disco vendida à parte, e a primeira Edição Digital, de 2020, não."
      },
      {
        grupo: "xbox-series",
        nome: "Console Xbox Series S 512 GB, branco",
        loja: "Mercado Livre",
        foto: "/blog/produtos/xbox-series-s-branco.webp",
        link: "https://temdescontos.com.br/3ysiy",
        posicao: "Console",
        destaques: [
          "Roda a versão melhorada do GTA V: 4K reconstruído a 30 quadros ou 1080p a 60, segundo a Rockstar",
          "Feito para jogar em 1440p, com possibilidade de ampliar para 4K, segundo a Microsoft",
          "SSD de 512 GB, que dá para ampliar com o cartão de expansão vendido à parte, segundo a Microsoft"
        ],
        paraQuem: "quem quer o jeito mais em conta de jogar a versão nova do GTA V e compra jogo digital.",
        atencao: "não tem leitor de disco: o GTA V em disco não roda nele, e o jogo tem de ser comprado na loja do Xbox (dá para pagar com o cartão-presente do Xbox). O modo Desempenho RT não existe no Series S. A ficha do anúncio indica região de venda mexicana: confira no anúncio a origem do aparelho, o tipo de tomada e a garantia no Brasil."
      },
      {
        grupo: "xbox-series",
        nome: "GTA V para Xbox Series X|S, mídia física",
        loja: "Mercado Livre",
        foto: "/blog/produtos/gta5-xbox-series.webp",
        link: "https://temdescontos.com.br/7a3aw",
        posicao: "Jogo",
        destaques: [
          "Versão de Xbox Series X|S, com os modos gráficos da Rockstar",
          "Inclui o GTA Online",
          "Roda só no Series X, o modelo com leitor de disco"
        ],
        paraQuem: "quem tem Xbox Series X e prefere o disco.",
        atencao: "o disco não roda no Series S, que não tem leitor. O disco precisa de um Xbox com leitor. A Microsoft dá licença digital a partir de disco qualificado, inserido num Xbox com leitor; não confirmamos se o disco do GTA V se qualifica. Jogar online pede um plano do Game Pass com multijogador (Essential ou acima)."
      },
      {
        grupo: "xbox-one",
        nome: "GTA V Premium Edition para Xbox One, mídia física",
        loja: "Mercado Livre",
        foto: "/blog/produtos/gta5-xbox-one.webp",
        link: "https://temdescontos.com.br/e7r3g",
        posicao: "Jogo",
        destaques: [
          "Versão original de Xbox One; a Rockstar não informa resolução nem quadros por segundo dela",
          "Inclui o GTA Online, que ainda recebeu atualização no Xbox One em 2026",
          "Para quem já tem o console e não vai trocar agora"
        ],
        paraQuem: "quem ainda joga no Xbox One e quer o GTA V em disco.",
        atencao: "a oferta de upgrade grátis da Rockstar vale para a versão digital de Xbox One. O disco de Xbox One não aparece na oferta da Rockstar. A Microsoft tem um programa que converte disco qualificado em licença digital, mas a Rockstar não diz se isso conta para o upgrade: não confirmamos. Se você pensa em ir para o Xbox Series, compare com a versão digital antes."
      },
      {
        grupo: "cartoes",
        nome: "Cartão-presente PlayStation Store Brasil (digital)",
        loja: "Mercado Livre",
        foto: "/blog/produtos/cartao-psn.webp",
        link: "https://temdescontos.com.br/g3uxj",
        posicao: "Cartão",
        destaques: [
          "Vira saldo na conta, para jogos digitais, expansões e assinaturas na PlayStation Store, inclusive o PS Plus, segundo a Sony",
          "No GTA: compra o GTA V digital, os Pacotes de Dinheiro do GTA Online e o PS Plus para jogar online",
          "Código de 12 dígitos, resgatado no console, no app ou no navegador"
        ],
        paraQuem: "quem não quer deixar cartão de crédito salvo na conta ou vai dar o jogo de presente.",
        atencao: "só funciona em conta da mesma região: a Sony diz que o voucher só é resgatado na PlayStation Store da mesma região e que a região da conta não muda. Cartão do Brasil para conta do Brasil. Há valores diferentes: escolha no anúncio."
      },
      {
        grupo: "cartoes",
        nome: "Cartão-presente Xbox Brasil (digital)",
        loja: "Mercado Livre",
        foto: "/blog/produtos/cartao-xbox.webp",
        link: "https://temdescontos.com.br/eyww7",
        posicao: "Cartão",
        destaques: [
          "Vira saldo na conta Microsoft, para jogos, apps e mais na loja do Xbox e na Microsoft Store",
          "No GTA: compra o GTA V digital e os pacotes com dinheiro do GTA Online",
          "Sem tarifa e sem data de validade, segundo a Microsoft"
        ],
        paraQuem: "quem tem Xbox Series S (que só aceita jogo digital) ou quer controlar o gasto com o jogo.",
        atencao: "a Microsoft diz que o valor vale quando resgatado numa conta Microsoft do Brasil e que há restrições de país: cartão do Brasil para conta do Brasil. Os valores variam: escolha no anúncio."
      }
    ],
    conteudo: `<p>Quase toda conversa sobre console novo chega no GTA. E a dúvida muda conforme quem pergunta: quem tem PS4 quer saber se vale trocar, quem vai comprar o primeiro console quer saber se o Xbox Series S "aguenta", e quem já tem o jogo quer saber se paga de novo. <strong>Resposta curta: no PS5 e no Xbox Series X, o GTA V roda na versão melhorada de 2022, em até 4K e com modos que miram 60 quadros por segundo; no Xbox Series S, a mesma versão roda em 1080p para chegar aos 60, e ele não lê disco. PS4 e Xbox One rodam a versão original, e desde junho de 2026 quem tem o jogo no PS4 leva a versão de PS5 sem pagar de novo.</strong> Abaixo, console por console, com o que a Rockstar, a Sony e a Microsoft dizem, e onde comprar.</p>
<p>Um aviso de método. Todo número de resolução e de quadros por segundo daqui saiu do anúncio oficial da Rockstar, e toda regra de console, assinatura e cartão saiu da página da Sony ou da Microsoft no Brasil. O que a fonte não informa, nós também não informamos. Não há preço escrito: preço de console e de jogo muda toda semana, e o botão de cada card abre o preço de hoje.</p>

<h2>Como o GTA 5 roda em cada console?</h2>
<p>A Rockstar lançou o GTA V e o GTA Online para PS5 e Xbox Series X|S em 15 de março de 2022, com três modos gráficos para escolher no menu. O modo Fidelidade prioriza a imagem e mira 30 quadros por segundo. O modo Desempenho prioriza a resposta do controle e mira 60. O modo Desempenho RT junta os dois: imagem reconstruída em 4K, com ray tracing (reflexos e sombras mais realistas), mirando 60.</p>
<table>
<thead><tr><th>Console</th><th>Versão do GTA V</th><th>Modos e imagem, segundo a Rockstar</th><th>Leitor de disco</th><th>GTA Online</th></tr></thead>
<tbody>
<tr><td>PS5</td><td>Melhorada (2022)</td><td>Fidelidade: 4K nativo com ray tracing, 30 qps. Desempenho: 4K reconstruído, 60 qps. Desempenho RT: 4K reconstruído com ray tracing, 60 qps</td><td>Sim, no modelo com disco; a Edição Digital não tem</td><td>Sim, com PS Plus</td></tr>
<tr><td>Xbox Series X</td><td>Melhorada (2022)</td><td>Os mesmos três modos do PS5</td><td>Sim, Blu-ray UHD</td><td>Sim, com Game Pass Essential ou acima</td></tr>
<tr><td>Xbox Series S</td><td>Melhorada (2022)</td><td>Fidelidade: 4K reconstruído, 30 qps. Desempenho: 1080p, 60 qps. Sem Desempenho RT</td><td>Não: só jogo digital</td><td>Sim, com Game Pass Essential ou acima</td></tr>
<tr><td>PS4</td><td>Original</td><td>A Rockstar não informa</td><td>Sim</td><td>Sim, com PS Plus; parte das novidades de 2026 saiu só nas versões novas</td></tr>
<tr><td>Xbox One</td><td>Original</td><td>A Rockstar não informa</td><td>Confira o modelo</td><td>Sim, com Game Pass com multijogador; parte das novidades de 2026 saiu só nas versões novas</td></tr>
</tbody>
</table>
<p>qps = quadros por segundo. "4K reconstruído" é a tradução honesta do que a Rockstar chama de <em>upscaled 4K</em>: o console desenha a imagem numa resolução menor e amplia até 4K. Fontes: anúncio da Rockstar de 4 de março de 2022, páginas do PS5, do Xbox Series S e do Game Pass e a página do GTA V na PlayStation Store, consultadas em 30 de novembro de 2026. Os links estão no fim do post.</p>
<p>Além dos modos, a Rockstar lista o que a versão nova ganhou em todos os três consoles: carregamento mais rápido, mais pedestres e mais variedade no trânsito, mais vegetação, iluminação e reflexos na água melhores, opção de HDR e explosões mais detalhadas. No GTA Online, a Hao's Special Works, com carros e corridas próprios, existe só nas versões de PS5, Xbox Series X|S e PC Enhanced.</p>

<h2>PS5: a versão mais completa no PlayStation</h2>
<p>No PS5 o GTA V tem os três modos da tabela e usa o controle a favor: a Rockstar descreve vibração háptica e resistência nos gatilhos adaptáveis do DualSense para clima, dano, piso ruim e explosões, além do áudio 3D Tempest. É também o console em que o GTA 6 já roda, o que pesa para quem está comprando agora.</p>
<p>Escolha com cuidado entre os modelos de PS5 com leitor e Edição Digital. O modelo com leitor de disco roda jogos de PS5 e de PS4 em disco. A Edição Digital só roda jogo baixado; a dos modelos do grupo CFI-2000 (slim) aceita a unidade de disco vendida à parte, e a primeira Edição Digital, de 2020, não. Para o GTA em disco, que é o link abaixo, o PS5 precisa de leitor.</p>
<!--produtos:ps5-->

<h2>PS4: roda a versão original, e o upgrade agora é grátis</h2>
<p>O PS4 roda o GTA V e o GTA Online na versão original. A Rockstar não divulga resolução nem quadros por segundo dessa versão nas páginas consultadas, então não vamos inventar um número. O que dá para dizer é o que ela não tem: os três modos gráficos, o ray tracing e os recursos do DualSense são da versão de PS5.</p>
<p>A notícia que muda a conta saiu em 17 de junho de 2026. A Rockstar anunciou que, a partir do dia seguinte, quem tem qualquer versão de PS4 do GTA V pode passar para a versão de PS5 sem custo adicional. Ou seja: comprar o GTA de PS4 hoje não é dinheiro perdido se você trocar de console depois. Só repare em um detalhe da Sony: para atualizar um jogo de PS4 em disco para a versão de PS5, o PS5 precisa ter leitor de disco, o disco tem de ser do mesmo país ou região da sua conta PlayStation e precisa estar no leitor sempre que você for jogar. Se for comprar o disco, confira no anúncio se é da edição brasileira.</p>
<p>E o GTA Online no PS4? Até 30 de novembro de 2026 não achamos, no Newswire da Rockstar, anúncio de fim do online no PS4 ou no Xbox One. A atualização do golpe do Kortz Center, de julho de 2026, saiu também para PS4 e Xbox One. Mas a própria Rockstar já deixa parte do conteúdo só nas versões novas: na mesma atualização, o carro de recompensa e os interiores novos do Criador de Missões ficaram só nas versões de PS5, Xbox Series X|S e PC Enhanced.</p>
<!--produtos:ps4-->

<h2>Xbox Series X e Series S: o que muda entre os dois?</h2>
<p>O Series X roda o GTA V igual ao PS5, com os três modos. O Series S roda a mesma versão melhorada, mas com dois limites que a Rockstar escreve: no modo Fidelidade a imagem é 4K reconstruído, não nativo, e no modo Desempenho a resolução cai para 1080p para chegar aos 60 quadros. O modo Desempenho RT não existe no Series S. A Microsoft descreve o Series S como feito para jogar em 1440p, com possibilidade de ampliar para 4K, e o Series X como o modelo de 4K nativo.</p>
<p>A diferença que mais pesa na compra, porém, é o disco. A Microsoft responde sem rodeio na página do Series S: ele "não reproduz discos físicos", e jogos em disco não são compatíveis com as versões de 512 GB ou de 1 TB. Então o GTA V em disco de Xbox Series, no link abaixo, só serve para o Series X. Com Series S, o caminho é a versão digital, que a loja do Xbox vende como "Grand Theft Auto V (Xbox One e Xbox Series X|S)".</p>
<p>Abaixo não há link do console Series X: no ranking de mais vendidos em Consoles do Mercado Livre consultado em 30 de novembro de 2026, às 16h13, ele não estava entre os 20 primeiros, e não conseguimos confirmar um anúncio com estoque. Se você quer jogo em disco no Xbox, é ele que você procura, com "Series X" no título do anúncio.</p>
<!--produtos:xbox-series-->

<h2>Xbox One: ainda roda, mas atenção ao upgrade</h2>
<p>O Xbox One roda a versão original do GTA V e o GTA Online, como o PS4. Não colocamos link de console Xbox One porque a página de consoles do Xbox no Brasil mostra só o Series X e o Series S. O link abaixo é do jogo, para quem já tem o console.</p>
<p>Aqui o upgrade é diferente do PlayStation. O anúncio da Rockstar de junho de 2026 diz que o upgrade sem custo vale para "qualquer versão de PS4" e para "a versão digital de Xbox One". O disco de Xbox One não aparece na oferta da Rockstar. A Microsoft tem um programa que converte disco qualificado em licença digital, mas a Rockstar não diz se isso conta para o upgrade: não confirmamos. Se a ideia é ir para o Series X|S em breve, a versão digital pode sair mais em conta no fim.</p>
<!--produtos:xbox-one-->

<h2>Dá para levar o progresso do PS4 ou do Xbox One para o console novo?</h2>
<p>Dá. Segundo a Rockstar, quem joga no PS4 ou no Xbox One pode transferir o progresso do Modo História e o personagem do GTA Online para o PS5 ou o Xbox Series X|S, uma vez para cada. A transferência do online leva personagens, dinheiro do jogo, progresso, veículos, propriedades, armas e roupas, e exige conta no Rockstar Games Social Club.</p>
<p>Uma observação honesta sobre o dinheiro do jogo: o GTA$ ganho jogando passa para qualquer plataforma, mas o GTA$ comprado com dinheiro de verdade só passa dentro da mesma família (PS4 para PS5, Xbox One para Xbox Series). Quem pensa em trocar de PlayStation para Xbox, ou o contrário, deixa para trás o que comprou.</p>

<h2>Precisa de assinatura para jogar GTA Online?</h2>
<p>Precisa. No PlayStation, a página do GTA V na PlayStation Store diz "PS Plus necessário para o jogo online", com até 30 jogadores por sessão. No Xbox, o multijogador online no console vem nos planos Essential, Premium e Ultimate do Game Pass, segundo a Microsoft. O Modo História não pede assinatura.</p>
<p>A exceção são as semanas grátis. Em julho de 2026, por exemplo, a Rockstar liberou o GTA Online no PS5 e no Xbox Series X|S por uma semana "sem PS Plus nem Game Pass Essential". Isso acontece de vez em quando, com data marcada, e não substitui a assinatura no dia a dia.</p>

<h2>Cartão da PlayStation Store ou do Xbox: para que serve no GTA?</h2>
<p>O cartão-presente vira saldo na sua conta. Com ele você compra na loja do console o GTA V digital (no PlayStation, a edição vendida hoje é "Grand Theft Auto V (PS4 e PS5)"; no Xbox, "Xbox One e Xbox Series X|S"), os pacotes de dinheiro do GTA Online (os Shark Cards, que a loja chama de Pacote de Dinheiro) e, no caso da PlayStation, a assinatura do PS Plus. A Sony avisa que o cartão da PlayStation Store só compra produto digital: não serve para console nem acessório.</p>
<p>O ponto que mais dá problema é a região. A Sony é direta: o voucher só é resgatado na PlayStation Store da mesma região, a região de cada código vem impressa nele, e a região da conta não pode ser trocada depois de criada. A Microsoft, na página do cartão vendido no Brasil, diz que o valor vale quando resgatado numa conta Microsoft do Brasil e que há restrições de país. Na prática: conta do Brasil, cartão do Brasil. Cartão de outro país, mesmo mais barato, pode não entrar.</p>
<!--produtos:cartoes-->

<h2>Qual console vale mais a pena para jogar GTA 5?</h2>
<p>Depende do que você já tem e do que quer jogar depois. Quatro casos cobrem quase todo mundo.</p>
<h3>1. Você já tem PS4 com o GTA V</h3>
<p>Não compre o jogo de novo. Se for trocar de console, vá para o PS5 e use o upgrade sem custo da Rockstar. Se o jogo for em disco, escolha o PS5 com leitor.</p>
<h3>2. Você vai comprar console agora e quer o GTA 6 também</h3>
<p>PS5 ou Xbox Series X. Os dois rodam os três modos do GTA V e já rodam o GTA 6. Entre eles, pese onde estão seus amigos (o dinheiro comprado no GTA Online não muda de família) e se você quer jogo em disco.</p>
<h3>3. Você quer gastar o mínimo e não liga para disco</h3>
<p>O Xbox Series S roda a versão nova e o GTA 6, com a imagem limitada da tabela (1080p no modo de 60 quadros). Só lembre que todo jogo terá de ser digital, então conte com a loja do Xbox e, se quiser, com o cartão-presente.</p>
<h3>4. Você só quer o GTA V e o orçamento é curto</h3>
<p>O PS4 roda, mas pense nos limites: versão antiga, possivelmente aparelho usado, nada de GTA 6 e parte das novidades do GTA Online já saindo só nas versões novas. Se der para juntar um pouco mais, a geração nova é a que recebe o GTA 6 e as novidades do GTA Online.</p>
<p>Um detalhe para quem gosta de disco: a Sony avisa na página do PS5 que, a partir de janeiro de 2028, os jogos novos de PlayStation serão vendidos só em formato digital. Os discos lançados antes disso continuam funcionando no console.</p>

<h2>E o GTA 6?</h2>
<p>Já saiu. A Rockstar anunciou em 19 de novembro de 2026 que o Grand Theft Auto VI está disponível no mundo todo para PlayStation 5 e Xbox Series X|S. Não há versão para PS4 nem para Xbox One; no Xbox One, a Rockstar oferece o jogo só pela nuvem, com o Xbox Cloud Gaming. Quem está escolhendo console hoje e pensa em jogar o GTA 6 precisa de um dos três: PS5, Series X ou Series S. Como o GTA 6 roda em cada um, o tamanho do download e as edições estão em <a href="/blog/gta-6-em-qual-console-jogar">GTA 6: em qual console jogar</a>. Se faltar espaço no PS5, veja <a href="/blog/ssd-para-ps5-qual-comprar">qual SSD serve no console</a>.</p>

<h2>Como comprar console e jogo com segurança?</h2>
<ul>
<li><strong>Confira o modelo exato.</strong> PS5 com disco ou Edição Digital; Series X ou Series S; jogo de PS4, de PS5, de Xbox One ou de Xbox Series. O título do anúncio tem de bater com o seu console.</li>
<li><strong>Leia o que vem no kit.</strong> Controle extra e jogo junto variam por anúncio. Console de geração anterior pode ser usado ou recondicionado: veja condição, nota fiscal e garantia.</li>
<li><strong>Pague sempre dentro do Mercado Livre.</strong> É isso que dá direito à Compra Garantida, com prazo para reclamar se o produto não chegar ou vier diferente do anúncio. O passo a passo está em <a href="/blog/compra-garantida-mercado-livre">Compra Garantida do Mercado Livre</a>. Vendedor que pede Pix por fora tira você dessa proteção.</li>
<li><strong>Compare o preço com o de outros dias.</strong> Console é dos produtos em que o desconto anunciado mais engana. Veja como checar em <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a> e como ler o gráfico em <a href="/blog/historico-de-preco-como-consultar">histórico de preço</a>.</li>
</ul>
<p>Se no carrinho aparecer garantia estendida junto com o console, ela é opcional e cobre outra coisa que a garantia de fábrica. Explicamos em <a href="/blog/garantia-estendida-vale-a-pena">garantia estendida vale a pena?</a>.</p>
<p>Um dado nosso, para fechar: no grupo do Tem Descontos, o preço de uma oferta é conferido na página da loja antes de ser postado, porque ele muda. Pelo mesmo motivo este post não traz preço: o que fica de pé por meses é o que a Rockstar, a Sony e a Microsoft escrevem, e é isso que separa um console do outro no GTA.</p>`,
  },
  {
    slug: "gta-6-em-qual-console-jogar",
    titulo: "GTA 6: em qual console jogar, como roda no PS5, PS5 Pro e Xbox Series, tamanho e edições",
    metaTitle: "GTA 6: em qual console jogar, tamanho e edições",
    metaDescription: "O GTA 6 saiu só para PS5 e Xbox Series X|S e mira 30 quadros por segundo. Veja o PS5 Pro, o Series S, os 212 GB, as edições e se precisa de PS Plus.",
    resumo: "Em quais consoles o GTA VI roda, segundo a Rockstar, a Sony e a Microsoft: o que muda no PS5 Pro e no Series S, o tamanho do download, a edição padrão e a Ultimate, a caixa com código e a assinatura.",
    resumoRapido: [
      "O GTA VI saiu em 19 de novembro de 2026 só para PS5 e Xbox Series X|S. Não roda no PS4; no Xbox One, só pela nuvem (Xbox Cloud Gaming), com as configurações gráficas do Series S, segundo a Rockstar.",
      "A Rockstar diz que o jogo mira 30 quadros por segundo nos dois consoles e não informa resolução. No PS5 Pro ele ganha PSSR (imagem mais nítida) e sombras com ray tracing, que a Rockstar diz serem exclusivas do Pro.",
      "O download pede até 212 GB, segundo a Rockstar. A versão física é uma caixa com código para baixar o jogo, não um disco: roda no PS5 Edição Digital e no Series S.",
      "É um jogo para um jogador, sem GTA Online próprio até agora: jogar no console não pede PS Plus nem Game Pass. PC ainda não foi anunciado."
    ],
    dataPublicacao: "2026-11-30",
    conferidoEm: "novembro de 2026",
    tags: ["gta 6 em qual console", "gta 6 roda no ps4", "gta 6 roda no xbox series s", "gta 6 ps5 pro", "gta 6 tamanho", "gta 6 tem para pc", "gta 6 ultimate edition", "gta 6 precisa de ps plus", "gta 6 mídia física"],
    servico: "como-saber-se-a-promocao-e-verdadeira",
    categoria: "ofertas-e-cupons",
    imagem: "/blog/gta-6-em-qual-console-jogar.webp",
    faq: [
      { q: "GTA 6 roda no PS4?", a: "GTA 6 não roda no PS4. A Sony responde na página do jogo: o GTA VI só pode ser jogado nos consoles PlayStation 5 e não estará disponível para PS4. No Xbox One a situação é diferente: o jogo não é instalado nele, mas dá para jogar pela nuvem, com o Xbox Cloud Gaming, que usa as configurações gráficas do Series S e depende da sua internet, segundo a Rockstar. Para isso é preciso tempo de nuvem comprado, um plano do Game Pass com nuvem ou a nuvem com anúncios, além de comprar o jogo, segundo a Microsoft." },
      { q: "GTA 6 tem para PC?", a: "Até 30 de novembro de 2026, não. A Rockstar lançou o GTA VI só para PlayStation 5 e Xbox Series X|S, e nem o anúncio do lançamento nem o site oficial do jogo falam de versão para PC ou de data. Quando houver anúncio, atualizamos este post." },
      { q: "Precisa de PS Plus para jogar GTA 6 online?", a: "Não há o que jogar online no GTA VI por enquanto: a Rockstar e a Sony descrevem o jogo como uma experiência para um jogador, e a página da PlayStation Store marca \"1 jogador\" e \"Jogo offline habilitado\", sem pedir PS Plus. No Xbox, a loja marca \"Um jogador\". O GTA Online que existe hoje é o do GTA V, e esse pede PS Plus ou Game Pass com multijogador." },
      { q: "GTA 6 roda no Xbox Series S?", a: "Roda. A Rockstar diz que o jogo mira 30 quadros por segundo nos consoles desta geração, sem dar resolução para cada um. O ponto de atenção é o espaço: a loja do Xbox informa cerca de 210 GB para o jogo, e o Series S de entrada tem SSD de 512 GB. E como ele não tem leitor de disco, a versão tem de ser digital ou a caixa com código." },
      { q: "GTA 6 em mídia física roda no PS5 Edição Digital?", a: "Roda, porque não é disco. Segundo a Rockstar, a versão física do GTA VI é uma caixa com um código de download dentro. O código é resgatado na loja e o jogo é baixado, então serve no PS5 sem leitor e no Xbox Series S. Confira só se o código é da mesma região da sua conta: a Sony diz que código de outra região não é aceito." }
    ],
    fontes: [
      { nome: "Rockstar Games Newswire: Grand Theft Auto VI já disponível para PS5 e Xbox Series X|S (19/11/2026)", url: "https://www.rockstargames.com/newswire/article/39akk424a9oo53/grand-theft-auto-vi-now-available" },
      { nome: "Rockstar Games Newswire: pré-download do GTA VI, 30 quadros por segundo, PS5 Pro com PSSR e sombras com ray tracing, DualSense e Xbox Cloud Gaming (10/11/2026)", url: "https://www.rockstargames.com/newswire/article/89834o94713o21/pre-load-grand-theft-auto-vi-now" },
      { nome: "Rockstar Games Newswire: pré-download começa em 10 de novembro, até 212 GB e versão com código na caixa (3/11/2026)", url: "https://www.rockstargames.com/newswire/article/k4ak9okk485712/grand-theft-auto-vi-pre-load-begins-on-november-10" },
      { nome: "Rockstar Games Newswire: pré-venda do GTA VI, jogo para um jogador e versão física com código de download na caixa (24/6/2026)", url: "https://www.rockstargames.com/newswire/article/5171972o3ak5oa/pre-order-grand-theft-auto-vi-on-june-25" },
      { nome: "Rockstar Games: edições do GTA VI, Standard (digital ou código na caixa) e Ultimate (digital) (consultada em 30/11/2026)", url: "https://www.rockstargames.com/VI/editions" },
      { nome: "Rockstar Games: site oficial do GTA VI, plataformas (consultada em 30/11/2026)", url: "https://www.rockstargames.com/VI" },
      { nome: "PlayStation Brasil: Grand Theft Auto VI, recursos do PS5, PS5 Pro Aprimorado, idiomas e perguntas frequentes (consultada em 30/11/2026)", url: "https://www.playstation.com/pt-br/games/grand-theft-auto-vi/" },
      { nome: "PlayStation Store Brasil: Grand Theft Auto VI, Standard Edition (consultada em 30/11/2026)", url: "https://store.playstation.com/pt-br/product/EP1004-PPSA01547_00-GTAVISTANDARD001" },
      { nome: "PlayStation Brasil: página do PS5, modelos com disco (1 TB) e Edição Digital (825 GB) (consultada em 30/11/2026)", url: "https://www.playstation.com/pt-br/ps5/" },
      { nome: "PlayStation Brasil: cartões-presente da PlayStation Store (consultada em 30/11/2026)", url: "https://www.playstation.com/pt-br/playstation-gift-cards/" },
      { nome: "PlayStation Brasil: problemas ao usar códigos de voucher na PlayStation Store, região do voucher (consultada em 30/11/2026)", url: "https://www.playstation.com/pt-br/support/store/ps-store-voucher-code-problems/" },
      { nome: "Xbox Brasil: Grand Theft Auto VI, plataformas e Xbox Cloud Gaming (consultada em 30/11/2026)", url: "https://www.xbox.com/pt-BR/games/grand-theft-auto-vi" },
      { nome: "Loja do Xbox: Grand Theft Auto VI, tamanho aproximado e recursos, inclusive Ray Tracing (consultada em 30/11/2026)", url: "https://www.xbox.com/pt-BR/games/store/grand-theft-auto-vi/9np019g7nzxt" },
      { nome: "Loja do Xbox: Grand Theft Auto VI Ultimate Edition, o que a Melhoria Ultimate Edition traz (consultada em 30/11/2026)", url: "https://www.xbox.com/pt-BR/games/store/grand-theft-auto-vi-ultimate-edition/9pn8dw2wtff8" },
      { nome: "Xbox Brasil: Xbox Series S, especificações e perguntas frequentes (consultada em 30/11/2026)", url: "https://www.xbox.com/pt-BR/consoles/xbox-series-s" },
      { nome: "Suporte do Xbox: como resgatar cartões-presente e códigos (consultada em 30/11/2026)", url: "https://support.xbox.com/pt-BR/help/subscriptions-billing/redeem-codes-gifting/redeem-prepaid-codes" },
      { nome: "Microsoft Store Brasil: cartão-presente do Xbox, código digital (consultada em 30/11/2026)", url: "https://www.microsoft.com/pt-br/p/cartao-presente-do-xbox-codigo-digital/cfq7ttc0k63g" },
      { nome: "PlayStation Store Brasil: Grand Theft Auto V (PS4 e PS5), requisito de PS Plus para o online (consultada em 30/11/2026)", url: "https://store.playstation.com/pt-br/product/UP1004-PPSA03420_00-GTAVCROSSGENBUND" },
      { nome: "Mercado Livre: mais vendidos em Consoles (ranking consultado em 30/11/2026, 16h13)", url: "https://www.mercadolivre.com.br/mais-vendidos/MLB11172" },
      { nome: "Mercado Livre: mais vendidos em Video Games (ranking consultado em 30/11/2026, 16h13)", url: "https://www.mercadolivre.com.br/mais-vendidos/MLB186456" }
    ],
    ordemProdutos: "Os produtos estão separados por console, não pela comissão.",
    produtos: [
      {
        grupo: "ps5",
        nome: "Console PS5 Slim com leitor de disco, 1 TB (CFI-2014)",
        loja: "Mercado Livre",
        foto: "/blog/produtos/ps5-slim-disco.webp",
        link: "https://temdescontos.com.br/4vixw",
        posicao: "Console",
        destaques: [
          "Roda o GTA VI com resposta tátil e gatilhos adaptáveis do DualSense e áudio 3D Tempest, segundo a Sony",
          "Leitor de disco Blu-ray: roda jogos de PS5 e de PS4 em disco, segundo a Sony",
          "1 TB de armazenamento, folga para o GTA VI e outros jogos"
        ],
        paraQuem: "quem vai comprar o primeiro PS5 e também quer jogar em disco, inclusive jogos antigos de PS4.",
        atencao: "para o GTA VI o leitor não faz diferença, porque a versão física é caixa com código. A ficha do anúncio diz que é da região Brasil e que vem com o Astro's Playroom: confira no anúncio o modelo, se é novo e o que vem na caixa."
      },
      {
        grupo: "ps5",
        nome: "Console PS5 Slim Edição Digital, 825 GB (CFI-2114B)",
        loja: "Mercado Livre",
        foto: "/blog/produtos/ps5-slim-digital.webp",
        link: "https://temdescontos.com.br/5v6mq",
        posicao: "Console",
        destaques: [
          "Roda o GTA VI igual ao PS5 com leitor: para o jogo, a diferença é só o leitor",
          "Sem leitor: joga o que é baixado da PlayStation Store, inclusive o GTA VI comprado em caixa com código",
          "Aceita a unidade de disco vendida à parte, por ser do grupo de modelos CFI-2000 (slim), segundo a Sony"
        ],
        paraQuem: "quem compra jogo digital e quer o PS5 para o GTA VI gastando menos que no modelo com leitor.",
        atencao: "são 825 GB, e o GTA VI pede até 212 GB, segundo a Rockstar: com três ou quatro jogos grandes, o espaço acaba. Jogo em disco só com a unidade vendida à parte."
      },
      {
        grupo: "ps5",
        nome: "GTA VI para PS5, versão física (caixa com código)",
        loja: "Mercado Livre",
        foto: "/blog/produtos/gta6-ps5.webp",
        link: "https://temdescontos.com.br/ihsje",
        posicao: "1º mais vendido em Video Games",
        destaques: [
          "Edição padrão do GTA VI; segundo a Rockstar, a versão física traz na caixa um código para baixar o jogo",
          "Serve no PS5 com leitor e no PS5 Edição Digital, porque não é disco",
          "Áudio em inglês e legendas e menus em português do Brasil, segundo a PlayStation Store",
          "Era o 1º mais vendido em Video Games no Mercado Livre em 30 de novembro de 2026, às 16h13"
        ],
        paraQuem: "quem quer dar o jogo de presente em caixa ou prefere pagar pelo Mercado Livre em vez da PlayStation Store.",
        atencao: "a ficha do anúncio indica região LATAM. A Sony diz que código de voucher só é resgatado na PlayStation Store da mesma região da conta, e a região da conta não muda: antes de pagar, pergunte ao vendedor se o código entra em conta do Brasil. O download é de até 212 GB, então conte com internet."
      },
      {
        grupo: "xbox",
        nome: "Console Xbox Series S 512 GB, branco",
        loja: "Mercado Livre",
        foto: "/blog/produtos/xbox-series-s-branco.webp",
        link: "https://temdescontos.com.br/i4t9b",
        posicao: "Console",
        destaques: [
          "Roda o GTA VI, que mira 30 quadros por segundo nos consoles desta geração, segundo a Rockstar",
          "Feito para jogar em 1440p, com possibilidade de ampliar para 4K, segundo a Microsoft",
          "SSD de 512 GB, que dá para ampliar com o cartão de expansão vendido à parte, segundo a Microsoft"
        ],
        paraQuem: "quem quer o jeito mais em conta de jogar o GTA VI no próprio console e compra jogo digital.",
        atencao: "não tem leitor de disco. O GTA VI ocupa cerca de 210 GB, segundo a loja do Xbox: sobra pouco para outros jogos grandes. A ficha do anúncio indica região de venda mexicana: confira no anúncio a origem do aparelho, o tipo de tomada e a garantia no Brasil."
      },
      {
        grupo: "xbox",
        nome: "GTA VI para Xbox Series X|S, código digital (Brasil)",
        loja: "Mercado Livre",
        foto: "/blog/produtos/gta6-xbox.webp",
        link: "https://temdescontos.com.br/9ztgt",
        posicao: "Jogo",
        destaques: [
          "Edição padrão do GTA VI, para Xbox Series X e Series S",
          "Código resgatado em xbox.com/redeem ou no console; códigos do Xbox têm 25 caracteres, segundo a Microsoft",
          "Também vale para jogar pela nuvem no Xbox One, com tempo de nuvem comprado, um plano do Game Pass com nuvem ou a nuvem com anúncios, segundo a Microsoft"
        ],
        paraQuem: "quem tem Xbox Series S ou X e quer comprar o jogo fora da loja do console.",
        atencao: "confira na conta Microsoft certa antes de resgatar: a Microsoft diz que código resgatado não passa para outra conta. O anúncio diz que o código é da região Brasil: use numa conta Microsoft do Brasil."
      },
      {
        grupo: "xbox",
        nome: "GTA VI Ultimate Edition para Xbox Series X|S, código digital (Brasil)",
        loja: "Mercado Livre",
        foto: "/blog/produtos/gta6-xbox-ultimate.webp",
        link: "https://temdescontos.com.br/4cjpt",
        posicao: "Jogo",
        destaques: [
          "Jogo completo mais a Melhoria Ultimate Edition, segundo a loja do Xbox",
          "Itens novos em todos os capítulos: Grotti Cheetah de 1995, revólveres Hawk e Little Morgan, lancha Shitzu Squalo, buggy Vapid Dominator de 1967 com garagem, coleção de carros clássicos e mais",
          "Cinco lugares que só abrem na Ultimate: Rideout Customs, Salão Unissex da Sara, Stock 305, Electric Fang Tattoo e One-Eyed Willie's"
        ],
        paraQuem: "quem vai jogar a história com calma e quer os carros, armas, roupas e lojas extras desde o começo.",
        atencao: "a Ultimate não muda gráfico nem desempenho: são itens e lugares dentro do jogo. Quem comprar a padrão pode levar a Melhoria Ultimate Edition depois, vendida à parte na loja do Xbox. Mesmo cuidado com a conta Microsoft no resgate."
      },
      {
        grupo: "cartoes",
        nome: "Cartão-presente PlayStation Store Brasil (digital)",
        loja: "Mercado Livre",
        foto: "/blog/produtos/cartao-psn.webp",
        link: "https://temdescontos.com.br/ikcuy",
        posicao: "Cartão",
        destaques: [
          "Vira saldo na conta, para jogos, expansões e assinaturas na PlayStation Store, segundo a Sony",
          "No GTA VI: compra a edição padrão ou a Ultimate digital e os itens à parte, como o Pacote Vintage Vice City",
          "Código de 12 caracteres, resgatado no PS5, no app ou no navegador"
        ],
        paraQuem: "quem não quer deixar cartão de crédito salvo na conta ou vai dar o GTA VI digital de presente.",
        atencao: "só funciona em conta da mesma região: a Sony diz que o voucher só é resgatado na PlayStation Store da mesma região e que a região da conta não muda. Cartão do Brasil para conta do Brasil. Há valores diferentes: some o necessário para a edição que você quer."
      },
      {
        grupo: "cartoes",
        nome: "Cartão-presente Xbox Brasil (digital)",
        loja: "Mercado Livre",
        foto: "/blog/produtos/cartao-xbox.webp",
        link: "https://temdescontos.com.br/muem9",
        posicao: "Cartão",
        destaques: [
          "Vira saldo na conta Microsoft, para jogos, apps e mais na loja do Xbox e na Microsoft Store",
          "No GTA VI: compra a edição padrão, a Ultimate ou a Melhoria Ultimate Edition à parte",
          "Sem tarifa e sem data de validade, segundo a Microsoft"
        ],
        paraQuem: "quem tem Xbox Series S ou X e prefere controlar o gasto com o jogo.",
        atencao: "a Microsoft diz que o valor vale quando resgatado numa conta Microsoft do Brasil e que há restrições de país: cartão do Brasil para conta do Brasil. Os valores variam: escolha no anúncio."
      }
    ],
    conteudo: `<p>Desde 19 de novembro a pergunta que mais chega no grupo é a mesma, com variações: "o GTA 6 roda no meu PS4?", "o Series S aguenta?", "vale pegar o PS5 Pro?", "a versão em caixa funciona no PS5 sem leitor?". <strong>Resposta curta: o GTA VI roda só no PS5 e no Xbox Series X|S, mirando 30 quadros por segundo nos dois, segundo a Rockstar; no PS5 Pro ele ganha imagem mais nítida e sombras com ray tracing. Não roda no PS4, e no Xbox One só pela nuvem. O download pede até 212 GB, a versão física é uma caixa com código (por isso serve no PS5 Edição Digital e no Series S) e, no PS5 e no Xbox Series, por ser um jogo para um jogador, não pede PS Plus nem Game Pass.</strong> Abaixo, console por console, com o que a Rockstar, a Sony e a Microsoft dizem, e onde comprar.</p>
<p>Um aviso de método. Toda informação técnica daqui saiu do Newswire da Rockstar, da página do jogo na PlayStation e no Xbox do Brasil ou das lojas oficiais, abertas em 30 de novembro de 2026. A Rockstar não divulgou resolução por console, e por isso este post também não traz: número de vídeo de terceiros não entra aqui. Não há preço escrito: preço de console e de jogo muda toda semana, e o botão de cada card abre o preço de hoje.</p>

<h2>Em quais consoles o GTA 6 roda?</h2>
<p>A Rockstar anunciou em 19 de novembro de 2026 que o Grand Theft Auto VI está disponível no mundo todo para PlayStation 5 e Xbox Series X|S. Nove dias antes do lançamento, ela explicou como o jogo roda: foi feito do zero para esta geração, "mirando 30 quadros por segundo" nas duas plataformas, sem cortar a densidade do mundo de Leonida.</p>
<table>
<thead><tr><th>Console</th><th>Roda o GTA VI?</th><th>Como, segundo a Rockstar e a Sony</th><th>Precisa de leitor de disco?</th></tr></thead>
<tbody>
<tr><td>PS5 (com leitor ou Edição Digital)</td><td>Sim</td><td>Mira 30 qps. Resposta tátil e gatilhos adaptáveis do DualSense, áudio 3D Tempest e carregamento rápido. Resolução não informada</td><td>Não: a versão física é caixa com código</td></tr>
<tr><td>PS5 Pro</td><td>Sim, "PS5 Pro Aprimorado"</td><td>Além do PS5: PSSR (imagem mais nítida) e sombras com ray tracing, no Pro, segundo a Rockstar. Requer tela compatível</td><td>Não</td></tr>
<tr><td>Xbox Series X</td><td>Sim</td><td>Mira 30 qps. Resolução não informada</td><td>Não</td></tr>
<tr><td>Xbox Series S</td><td>Sim</td><td>Mira 30 qps. A Rockstar fala em "configurações gráficas do Series S", sem dar números</td><td>Não tem leitor: digital ou caixa com código</td></tr>
<tr><td>Xbox One</td><td>Só pela nuvem</td><td>Xbox Cloud Gaming, com as configurações gráficas do Series S; a qualidade depende da sua conexão</td><td>Não se aplica</td></tr>
<tr><td>PS4</td><td>Não</td><td>A Sony diz que o jogo não pode ser jogado no PS4</td><td>Não se aplica</td></tr>
<tr><td>PC</td><td>Não anunciado</td><td>Até 30/11/2026, a Rockstar não anunciou versão nem data</td><td>Não se aplica</td></tr>
</tbody>
</table>
<p>qps = quadros por segundo. Fontes: anúncios da Rockstar de 24 de junho, 3, 10 e 19 de novembro de 2026, página do GTA VI na PlayStation Brasil e no Xbox Brasil, consultadas em 30 de novembro de 2026. Os links estão no fim do post.</p>
<p>Se a sua dúvida é o GTA V, que roda também no PS4 e no Xbox One e tem upgrade grátis, o post certo é <a href="/blog/gta-5-em-cada-console">GTA 5 em cada console</a>.</p>

<h2>Como o GTA 6 roda no PS5 e no PS5 Pro?</h2>
<p>No PS5, a Rockstar descreve resposta tátil "totalmente integrada" ao jogo no DualSense, ajustável nas opções de acessibilidade, áudio espacial pensado para o 3D Tempest e carregamento mais rápido. A Sony acrescenta os gatilhos adaptáveis e o alto-falante do controle. O jogo também aceita o Uso remoto, para jogar do PS5 em outro aparelho.</p>
<p>O PS5 Pro tem recursos que o PS5 comum não tem. Segundo a Rockstar, nele o GTA VI usa o PSSR, a super-resolução da Sony, que deixa a imagem mais nítida, e ganha sombras com ray tracing "só disponíveis no PS5 Pro". A Sony também cita o PSSR e as sombras com ray tracing do Pro na página do jogo, sem falar em exclusividade. A Rockstar não fala em mais quadros por segundo no Pro. Não colocamos card do PS5 Pro porque ele não estava entre os 20 primeiros do ranking de mais vendidos em Consoles do Mercado Livre consultado em 30 de novembro de 2026, às 16h13.</p>
<p>Entre os dois PS5 abaixo, a diferença para o GTA VI é nenhuma: o jogo roda igual. O modelo com leitor, de 1 TB, roda jogos de PS5 e de PS4 em disco; a Edição Digital, de 825 GB, só roda o que é baixado, e, por ser do grupo de modelos CFI-2000 (slim), aceita a unidade de disco vendida à parte, segundo a Sony. Como o GTA VI em caixa vem com código, ele serve nos dois.</p>
<!--produtos:ps5-->

<h2>Xbox Series X ou Series S: o GTA 6 roda nos dois?</h2>
<p>Roda, e a Rockstar trata os dois juntos: "mirando 30 quadros por segundo" no Xbox Series X|S. Ela não publicou resolução de nenhum deles. O único sinal de diferença está no anúncio da nuvem, em que a Rockstar diz que o Xbox Cloud Gaming usa as "configurações gráficas do Xbox Series S": ou seja, o Series S tem um ajuste próprio, mas os números não foram divulgados. A Microsoft descreve o Series S como feito para jogar em 1440p, com possibilidade de ampliar para 4K, e o Series X como o modelo de 4K nativo, com leitor de discos Blu-ray UHD.</p>
<p>No Series S, o ponto que mais pesa é o espaço. A loja do Xbox informa cerca de 210 GB para o GTA VI, e o Series S de entrada tem SSD de 512 GB. O jogo cabe, mas sobra pouco para outros jogos grandes. A Microsoft indica um cartão de expansão, vendido à parte; o que o HD externo faz e o que só o cartão resolve está em <a href="/blog/hd-externo-ou-cartao-de-expansao-xbox-series">HD externo ou cartão de expansão no Xbox Series</a>.</p>
<p>Não há link do console Series X abaixo: no ranking de mais vendidos em Consoles do Mercado Livre consultado em 30 de novembro de 2026, às 16h13, ele não estava entre os 20 primeiros. Se você quer o melhor do Xbox ou jogo em disco de outros títulos, é ele que você procura, com "Series X" no título do anúncio.</p>
<p>E quem tem Xbox One? Dá para jogar pela nuvem. A Rockstar confirma o GTA VI no Xbox Cloud Gaming para Xbox One, e para isso é preciso tempo de nuvem comprado, um plano do Game Pass com nuvem ou a nuvem com anúncios, além de comprar o jogo, segundo a Microsoft, com limites de sessão. A própria Rockstar avisa que a velocidade da internet pode afetar o desempenho.</p>
<!--produtos:xbox-->

<h2>Qual é o tamanho do GTA 6?</h2>
<p>A Rockstar avisou, antes do lançamento, que o arquivo do pré-download pediria "até 212 GB, dependendo do aparelho". Na loja do Xbox, o tamanho aproximado informado em 30 de novembro de 2026 é de 209,86 GB. A página da PlayStation Store na web não mostra o tamanho. Antes de comprar, abra espaço: no PS5 Edição Digital, de 825 GB, e no Series S, de 512 GB, o GTA VI ocupa uma parte grande do total. No PS5 dá para aumentar o espaço com um SSD interno, e o que serve está em <a href="/blog/ssd-para-ps5-qual-comprar">SSD para PS5: qual comprar</a>.</p>

<h2>Edição padrão ou Ultimate: o que muda?</h2>
<p>São duas edições. A padrão traz o jogo e é vendida em versão digital ou em caixa com código. A Ultimate é só digital e traz o jogo mais a Melhoria Ultimate Edition, uma coleção de itens que, segundo a loja do Xbox, aparecem em todos os capítulos da história:</p>
<ul>
<li><strong>Veículos:</strong> Grotti Cheetah de 1995, a lancha Shitzu Squalo, o buggy Vapid Dominator de 1967 com garagem em Watson Bay, a moto e o caiaque do esconderijo do Jason, a picape Ganado retrô e uma coleção de carros clássicos para buscar a pedido de um colecionador.</li>
<li><strong>Armas e visual:</strong> os revólveres Hawk e Little Morgan, versões personalizadas das pistolas de Jason e Lucia, roupas, penteados e tatuagens exclusivos e o equipamento Goodtime.</li>
<li><strong>Lugares só da Ultimate:</strong> a oficina Rideout Customs, o Salão Unissex da Sara, a loja Stock 305, o estúdio Electric Fang Tattoo e a oficina One-Eyed Willie's, além de um ataque ao complexo da gangue PTT Youngin$, com itens especiais de recompensa.</li>
</ul>
<p>O que a Ultimate não traz: gráfico melhor, desempenho melhor ou modo online. É conteúdo dentro do jogo. Quem compra a padrão pode passar para a Ultimate depois: a loja do Xbox vende a Melhoria Ultimate Edition à parte; na PlayStation Store, em 30 de novembro de 2026, ela aparecia como indisponível. Quem comprou até 19 de novembro ganhou o Pacote Vintage Vice City; hoje ele é vendido à parte nas duas lojas.</p>

<h2>Existe GTA 6 em disco?</h2>
<p>Não do jeito que muita gente imagina. A Rockstar escreve que a versão física do GTA VI traz um código de download dentro da caixa. Você resgata o código na loja do console e baixa o jogo. Isso tem três consequências práticas:</p>
<ul>
<li><strong>Serve em console sem leitor.</strong> O PS5 Edição Digital e o Xbox Series S rodam a versão em caixa normalmente.</li>
<li><strong>Precisa de internet.</strong> São até 212 GB para baixar, segundo a Rockstar.</li>
<li><strong>A região do código importa.</strong> A Sony diz que código de voucher só é resgatado na PlayStation Store da mesma região, que a região vem impressa no código e que a região da conta não muda. Conta do Brasil pede código do Brasil. No Mercado Livre, pergunte ao vendedor antes de pagar.</li>
</ul>
<p>No PS5, a página do jogo informa áudio em inglês e textos na tela em português do Brasil, entre outros idiomas.</p>

<h2>Tem GTA Online no GTA 6? Precisa de PS Plus ou Game Pass?</h2>
<p>Até agora, não há modo online. A Rockstar anunciou o GTA VI como "uma experiência para um jogador", e a Sony responde o mesmo nas perguntas frequentes da página do jogo. Na PlayStation Store, a ficha marca "1 jogador" e "Jogo offline habilitado", sem a linha de "PS Plus necessário" que aparece no GTA V. Na loja do Xbox, a ficha marca "Um jogador".</p>
<p>Na prática: para jogar o GTA VI no PS5 ou no Xbox Series, você não precisa de PS Plus nem de Game Pass. A exceção é jogar pela nuvem no Xbox One, que pede tempo de nuvem comprado, um plano do Game Pass com nuvem ou a nuvem com anúncios, além de comprar o jogo, segundo a Microsoft. O GTA Online que existe hoje é o do GTA V, e esse continua pedindo assinatura para jogar online. A Rockstar não anunciou, até 30 de novembro de 2026, um GTA Online do VI.</p>

<h2>GTA 6 tem para PC?</h2>
<p>Ainda não. O anúncio de lançamento, o site oficial do jogo e as lojas falam só em PlayStation 5 e Xbox Series X|S, e a Rockstar não anunciou versão para PC nem data até 30 de novembro de 2026. Quem joga só no computador hoje tem duas saídas: esperar um anúncio oficial ou comprar um dos consoles da tabela.</p>

<h2>Cartão da PlayStation Store ou do Xbox: vale para o GTA 6?</h2>
<p>Vale para a versão digital. O cartão-presente vira saldo na conta, e com ele você compra na loja do console a edição padrão, a Ultimate ou os itens vendidos à parte. A Sony descreve o cartão para jogos digitais, expansões e assinaturas, e a Microsoft diz que o cartão vendido no Brasil vale quando resgatado numa conta Microsoft do Brasil.</p>
<p>A regra que mais dá problema é a mesma da caixa com código: região. Cartão do Brasil para conta do Brasil. Cartão de outro país, mesmo mais barato, pode não entrar.</p>
<!--produtos:cartoes-->

<h2>Qual console comprar para jogar GTA 6?</h2>
<p>Depende do que você já tem. Quatro casos cobrem quase todo mundo.</p>
<h3>1. Você já tem PS5 ou Xbox Series</h3>
<p>Não precisa trocar de console. Compre só o jogo e confira o espaço livre antes: até 212 GB.</p>
<h3>2. Você tem PS4 ou Xbox One</h3>
<p>No PS4 não há como jogar. No Xbox One dá pela nuvem, com tempo de nuvem comprado, um plano do Game Pass com nuvem ou a nuvem com anúncios, além de comprar o jogo, segundo a Microsoft, mas a qualidade depende da internet. Para jogar no próprio console, é preciso PS5 ou Xbox Series.</p>
<h3>3. Você quer gastar o mínimo</h3>
<p>O Xbox Series S roda o GTA VI. Conte com dois limites: o SSD de 512 GB, que o jogo ocupa em boa parte, e a imagem ajustada para ele, que a Rockstar não detalhou. Entre os PS5, a Edição Digital roda o GTA VI igual ao modelo com leitor.</p>
<h3>4. Você quer a melhor imagem</h3>
<p>Entre os PlayStation, é o PS5 Pro: segundo a Rockstar, ele tem PSSR e sombras com ray tracing que o PS5 comum não tem. A loja do Xbox lista "Ray Tracing" entre os recursos do jogo no Series X|S, sem detalhar. Fora isso, nem a Rockstar, nem a Sony, nem a Microsoft publicaram diferença de resolução entre os consoles para este jogo.</p>
<p>Um lembrete de família: o GTA VI tem classificação de 18 anos na loja do Xbox no Brasil, por conteúdo sexual, drogas, linguagem imprópria e violência. Se o presente é para um adolescente, vale saber antes.</p>

<h2>Como comprar console e jogo com segurança?</h2>
<ul>
<li><strong>Confira o modelo exato.</strong> PS5 com leitor ou Edição Digital; Series X ou Series S; jogo de PS5 ou de Xbox Series. O título do anúncio tem de bater com o seu console.</li>
<li><strong>Confira a região.</strong> Caixa com código, código digital e cartão-presente têm de ser da mesma região da sua conta. Console importado pode vir com outra tomada e sem garantia no Brasil.</li>
<li><strong>Pague sempre dentro do Mercado Livre.</strong> É isso que dá direito à Compra Garantida, com prazo para reclamar se o produto não chegar ou vier diferente do anúncio. O passo a passo está em <a href="/blog/compra-garantida-mercado-livre">Compra Garantida do Mercado Livre</a>. Vendedor que pede Pix por fora tira você dessa proteção.</li>
<li><strong>Compare o preço com o de outros dias.</strong> Jogo de lançamento e console são dos produtos em que o desconto anunciado mais engana. Veja como checar em <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a> e como ler o gráfico em <a href="/blog/historico-de-preco-como-consultar">histórico de preço</a>.</li>
</ul>
<p>Um dado nosso, para fechar: no grupo do Tem Descontos, o preço de uma oferta é conferido na página da loja antes de ser postado, porque ele muda. Pelo mesmo motivo este post não traz preço: o que fica de pé é o que a Rockstar, a Sony e a Microsoft escrevem, e é isso que separa um console do outro no GTA 6.</p>`,
  },
  {
    slug: "troca-de-presente-de-natal-loja-e-obrigada",
    titulo: "Troca de presente de Natal: a loja é obrigada a trocar?",
    metaTitle: "Troca de presente de Natal: a loja é obrigada a trocar?",
    metaDescription: "Por gosto ou tamanho, a loja só troca se prometeu; com defeito, é obrigada. Comprado online, há 7 dias do recebimento. Veja regras, prazos e o que guardar.",
    resumo: "Presente que não serviu nem sempre tem troca garantida. Veja quando a loja é obrigada, o que muda em compra online, o que vale em liquidação e o que pedir na hora de comprar.",
    resumoRapido: [
      "Por gosto, cor ou tamanho, a loja física não é obrigada a trocar, a não ser que tenha prometido a troca na venda; aí vale a regra que ela anunciou (Procon-SP e Procon Porto Alegre).",
      "Com defeito, a troca não é favor: a loja tem até 30 dias para resolver, e você tem 30 dias (não durável) ou 90 dias (durável) para reclamar (CDC, arts. 18 e 26).",
      "Comprado pela internet: 7 dias corridos a partir do recebimento para desistir, sem motivo (CDC, art. 49); no Mercado Livre, a página oficial fala em até 30 dias para devolver.",
      "Na troca vale o valor pago, mesmo se o produto entrou em liquidação depois, segundo o Procon-SP."
    ],
    dataPublicacao: "2026-12-03",
    conferidoEm: "dezembro de 2026",
    tags: ["troca de presente de natal", "loja é obrigada a trocar presente", "troca por tamanho", "cupom de troca", "trocar presente comprado online", "troca em liquidação"],
    servico: "como-saber-se-a-promocao-e-verdadeira",
    categoria: "seus-direitos",
    imagem: "/blog/troca-de-presente-de-natal-loja-e-obrigada.webp",
    faq: [
      { q: "A loja é obrigada a trocar presente que não serviu?", a: "Não, se o produto não tem defeito e foi comprado na loja física. O Procon-SP orienta que o Código de Defesa do Consumidor não obriga a troca por gosto ou tamanho. A exceção é quando a loja prometeu a troca na hora da venda: aí ela tem de cumprir, nas condições que anunciou." },
      { q: "Posso trocar presente sem nota fiscal?", a: "Depende da regra da loja. Na troca por gosto ou tamanho, a loja pode exigir nota fiscal, cupom de troca e etiqueta, e o Procon-SP orienta manter a etiqueta e guardar o cupom fiscal ou o cupom de troca. Para defeito, a nota é a prova da compra; uma orientação publicada pela Prefeitura de Belo Horizonte lembra que dá para pedir a segunda via, sem custo, em até cinco anos." },
      { q: "O presente foi comprado pela internet. Quanto tempo tenho para devolver?", a: "Pelo art. 49 do CDC, 7 dias corridos contados do recebimento, sem precisar dar motivo, e com devolução do que foi pago, frete incluído. Algumas lojas dão mais: no Mercado Livre, a página oficial fala em até 30 dias depois de receber, com devolução grátis." },
      { q: "O produto entrou em liquidação depois do Natal. A loja pode trocar pelo preço novo?", a: "Na troca não vale o preço novo, vale o que foi pago: o Procon-SP orienta que conta o valor pago pelo produto, mesmo com liquidação ou aumento de preço, e que a loja não pode cobrar diferença quando a troca é pelo mesmo produto em outro tamanho ou cor." },
      { q: "Onde reclamar se a loja não cumprir a troca que prometeu?", a: "Primeiro na própria loja, por escrito, com o print ou o papel da política de troca. Sem acordo, no consumidor.gov.br e no Procon da sua cidade." },
    ],
    fontes: [
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, arts. 18, 26, 30 e 49, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
      { nome: "Agência Brasil: Procon-SP orienta consumidores sobre trocas de presentes de Natal (26/12/2022)", url: "https://agenciabrasil.ebc.com.br/geral/noticia/2022-12/procon-orienta-consumidores-sobre-trocas-de-presentes-de-natal" },
      { nome: "Prefeitura de Porto Alegre, Procon: direitos do consumidor na troca de presentes de Natal (27/12/2025)", url: "https://prefeitura.poa.br/smtc/noticias/confira-os-direitos-do-consumidor-na-troca-de-presentes-de-natal" },
      { nome: "Prefeitura de Belo Horizonte, Procon BH: como fazer o troca-troca dos presentes de Natal (2017)", url: "https://prefeitura.pbh.gov.br/noticias/como-fazer-o-troca-troca-dos-presentes-de-natal" },
      { nome: "Mercado Livre: compre com confiança, devolução grátis (página oficial)", url: "https://www.mercadolivre.com.br/seguranca" },
      { nome: "consumidor.gov.br: como funciona", url: "https://www.consumidor.gov.br/pages/principal/como-funciona" },
    ],
    conteudo: `<p>Todo ano é a mesma cena: o presente chega, a camisa ficou apertada, o fone é igual ao que a pessoa já tinha, e no dia 26 começa a fila da troca. Só que muita gente vai para a loja achando que a troca é direito garantido, e ela nem sempre é. <strong>Se o produto não tem defeito e foi comprado na loja física, a loja não é obrigada a trocar por gosto, cor ou tamanho, a não ser que tenha prometido a troca na venda; com defeito, a loja é obrigada a resolver: tem até 30 dias para consertar e, se não consertar, você escolhe troca, dinheiro de volta ou abatimento; e, se o presente foi comprado pela internet, há 7 dias corridos a partir do recebimento para desistir sem dar motivo.</strong> O jeito de não passar raiva é resolver isso antes, na hora de comprar.</p>

<h2>A loja é obrigada a trocar presente por tamanho ou gosto?</h2>
<p>Não, quando o produto não tem defeito e a compra foi feita na loja física. O Procon-SP, em orientação publicada pela Agência Brasil em dezembro de 2022, explica que o Código de Defesa do Consumidor não obriga a loja ou o fornecedor a fazer uma troca por motivo de gosto ou tamanho. O Procon de Porto Alegre repetiu a mesma regra no fim de 2025.</p>
<p>Por que tanta loja troca, então? Porque quer o cliente de volta. É uma política comercial, e por isso cada loja define o prazo, se exige etiqueta e se aceita sem nota.</p>
<p>A observação honesta: "não é obrigada" não quer dizer "pode fazer o que quiser". Se a loja disse na venda que troca, ela fica presa ao que disse. O art. 30 do CDC diz que a informação ou publicidade "suficientemente precisa" sobre o produto "obriga o fornecedor que a fizer veicular ou dela se utilizar e integra o contrato que vier a ser celebrado". Placa no caixa, etiqueta "troca em 30 dias" e cupom de troca contam.</p>

<h2>E se o presente veio com defeito?</h2>
<p>Aí a conversa muda: a loja tem de resolver, com ou sem política de troca. O art. 18 do CDC diz que os fornecedores "respondem solidariamente pelos vícios de qualidade ou quantidade", e dá a eles até 30 dias para consertar. Se não resolverem nesse prazo, você escolhe entre outro produto igual, o dinheiro de volta atualizado ou abatimento no preço.</p>
<p>O prazo para reclamar está no art. 26: 30 dias para produto não durável e 90 dias para produto durável, contados da entrega. Brinquedo, roupa, celular e eletrodoméstico são duráveis; chocolate e cesta de Natal não são. Se o defeito estava escondido e só apareceu depois, o prazo começa quando ele aparece.</p>
<p>O passo a passo completo, com modelo de pedido e onde reclamar, está em <a href="/blog/produto-com-defeito-comprado-online">produto com defeito comprado online</a>.</p>

<h2>Presente comprado pela internet tem regra diferente?</h2>
<p>Tem, e ela ajuda quem presenteia. Compra online é compra "fora do estabelecimento comercial", e o art. 49 do CDC dá 7 dias para desistir, contados do recebimento, sem precisar explicar o motivo. Você recebe de volta o que pagou, inclusive o frete. Os detalhes, como quem paga a devolução e como pedir em cada loja, estão em <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento</a>.</p>
<p>O ponto que pega no Natal é a data. Os 7 dias são corridos e contam da entrega, não do dia em que o presente é aberto. Se o pacote chegou em 15 de dezembro, o prazo da lei termina em 22 de dezembro, antes da ceia. Duas saídas práticas:</p>
<ul>
<li><strong>Confira o prazo da própria loja.</strong> Algumas dão mais que a lei. No Mercado Livre, a página oficial de segurança diz que dá para devolver até 30 dias depois de receber, de graça, se o tamanho, o modelo ou a cor não servirem, nas condições de cobertura indicadas pelo Mercado Livre.</li>
<li><strong>Combine com quem vai ganhar.</strong> A compra está na sua conta, e é por ela que se pede a devolução. Se a pessoa vai querer trocar, ela precisa te avisar dentro do prazo, e o Procon-SP orienta fazer a desistência por escrito; pelo próprio pedido no site ou app já fica registrado.</li>
</ul>

<h2>O que a loja pode exigir na troca?</h2>
<p>Na troca por gosto ou tamanho, as condições que ela informou: prazo, etiqueta, nota ou cupom de troca, produto sem sinal de uso. O Procon-SP orienta manter a etiqueta e apresentar o cupom fiscal ou o cupom de troca. Numa reportagem da Prefeitura de Belo Horizonte, uma vendedora conta que a loja dela trocava em até 30 dias, com a etiqueta presa.</p>
<p>O que ela não pode é mudar o valor. Segundo o Procon-SP, na troca prevalece o valor pago, mesmo que o produto tenha entrado em liquidação ou subido de preço depois, e, se a troca é pelo mesmo produto em outro tamanho ou cor, a loja não pode cobrar diferença.</p>
<table>
<thead><tr><th>Situação</th><th>A loja é obrigada?</th><th>Prazo</th></tr></thead>
<tbody>
<tr><td>Loja física, sem defeito, por gosto, cor ou tamanho</td><td>Não, a não ser que tenha prometido a troca</td><td>O que a loja informou</td></tr>
<tr><td>Loja física, com promessa de troca (placa, etiqueta, cupom)</td><td>Sim, nas condições anunciadas (CDC, art. 30)</td><td>O que a loja informou</td></tr>
<tr><td>Qualquer loja, com defeito</td><td>Sim: até 30 dias para resolver (CDC, art. 18)</td><td>30 dias (não durável) ou 90 dias (durável) para reclamar (art. 26)</td></tr>
<tr><td>Compra pela internet, sem defeito</td><td>Sim, a desistência com dinheiro de volta (CDC, art. 49)</td><td>7 dias corridos do recebimento, ou mais se a loja der</td></tr>
<tr><td>Troca depois de liquidação</td><td>Vale o valor pago (Procon-SP)</td><td>O da troca</td></tr>
</tbody>
</table>

<h2>O que pedir na hora de comprar o presente?</h2>
<ol>
<li><strong>Pergunte a política de troca antes de pagar</strong> e, se possível, peça por escrito ou tire foto da placa. É ela que vale depois.</li>
<li><strong>Peça o cupom de troca.</strong> Ele vai com o presente sem mostrar o preço, e a pessoa troca sem depender de você.</li>
<li><strong>Guarde a nota fiscal.</strong> Ela é a prova da compra se aparecer defeito. Perdeu? Uma orientação publicada pela Prefeitura de Belo Horizonte lembra que dá para pedir a segunda via, sem custo, em até cinco anos.</li>
<li><strong>Online, anote a data de entrega</strong> e confira na página do pedido até quando a devolução é aceita.</li>
<li><strong>Não corte a etiqueta</strong> da roupa antes de saber se serviu.</li>
</ol>

<h2>E se a loja não cumprir?</h2>
<p>Reclame primeiro na própria loja, por escrito, com a foto da política de troca ou o cupom. Sem acordo, registre no <a href="https://www.consumidor.gov.br/pages/principal/como-funciona" target="_blank" rel="noopener">consumidor.gov.br</a>, onde a empresa tem até 10 dias para responder, ou procure o Procon da sua cidade. Se o problema for um preço anunciado que a loja não quis honrar, o caminho está em <a href="/blog/loja-cancelou-compra-preco-errado">loja cancelou a compra por preço errado</a>.</p>

<h2>Comprando presente pelas ofertas do grupo</h2>
<p>A regra de troca é de cada loja, e nenhuma conferência muda isso. O que dá para fazer é diminuir a chance de cair no caso mais chato, o do defeito com vendedor que some. No grupo do Tem Descontos, produto da Shopee só é postado com nota 4,5 ou mais e pelo menos 50 vendas, e, na Shopee, produto de R$ 1.000 para cima só sai de Loja Oficial ou de Vendedor Indicado. O preço também é conferido na página da loja antes do post; mesmo assim, compare com outros dias, como mostramos em <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a>.</p>
<p>E se for comprar nas datas do fim do ano, o <a href="/blog/calendario-de-promocoes-datas-de-desconto">calendário de promoções</a> mostra o 12.12 e as liquidações de janeiro, que é quando muita troca acaba virando compra nova.</p>

<h2>Resumo para não esquecer</h2>
<ul>
<li>Sem defeito, na loja física: troca só se a loja prometeu, e nas condições dela.</li>
<li>Com defeito: a loja tem de resolver em até 30 dias; se não resolver, você escolhe troca, dinheiro de volta ou abatimento (CDC, arts. 18 e 26).</li>
<li>Online: 7 dias corridos do recebimento para desistir (art. 49); veja se a loja dá mais.</li>
<li>Liquidação depois não reduz o valor do seu presente na troca.</li>
<li>Peça cupom de troca, guarde a nota e não corte a etiqueta.</li>
</ul>`,
  },
{
    slug: "estorno-de-compra-prazo-para-o-dinheiro-voltar",
    titulo: "Estorno de compra: qual o prazo para o dinheiro voltar?",
    metaTitle: "Estorno de compra: qual o prazo para o dinheiro voltar?",
    metaDescription: "No arrependimento, a lei manda devolver de imediato. No cartão, o crédito pode levar até 2 faturas; no Pix, a loja devolve. Veja cada caso e onde reclamar.",
    resumo: "Cancelou, devolveu ou a loja desistiu da venda? Veja o que a lei diz sobre o prazo do estorno, quanto demora em cada forma de pagamento e o que fazer quando o dinheiro não volta.",
    resumoRapido: [
      "A lei não fixa um número de dias: no arrependimento, o CDC manda devolver o valor de imediato, com correção (art. 49); no defeito não resolvido em 30 dias, também, se você escolher o dinheiro de volta (art. 18).",
      "No cartão de crédito, no arrependimento a loja tem de avisar a administradora na hora; o crédito pode aparecer em até 2 faturas, segundo a Shopee e o Mercado Pago, por causa da data de fechamento.",
      "No Pix não há estorno automático: quem devolve é a loja ou a plataforma. No boleto, o dinheiro volta por depósito ou transferência.",
      "Passou do prazo que a loja informou? Reclame por escrito na loja e, sem resposta, no consumidor.gov.br (até 10 dias para a empresa responder) ou no Procon."
    ],
    dataPublicacao: "2026-12-07",
    conferidoEm: "dezembro de 2026",
    tags: ["prazo para estorno de compra", "quanto tempo a loja tem para estornar", "prazo para devolução do dinheiro", "reembolso compra online prazo", "estorno no cartão de crédito", "estorno não caiu"],
    servico: "grupo-de-ofertas-no-whatsapp-e-seguro",
    categoria: "seus-direitos",
    imagem: "/blog/estorno-de-compra-prazo-para-o-dinheiro-voltar.webp",
    faq: [
      { q: "Quanto tempo a loja tem para estornar uma compra?", a: "O Código de Defesa do Consumidor não dá um número de dias: no arrependimento (art. 49), o valor tem de ser devolvido de imediato, com correção, e no defeito não resolvido em 30 dias (art. 18) também, se você escolher o dinheiro de volta. O que demora é o caminho do dinheiro: no cartão de crédito, a Shopee e o Mercado Pago informam que o crédito pode levar até 2 faturas." },
      { q: "O estorno no cartão de crédito cai na fatura ou na conta?", a: "Na fatura. Pelo Decreto 7.962/2013, no arrependimento a loja avisa a administradora do cartão para que a compra não seja lançada ou, se já foi, para que o valor seja estornado. Por isso o crédito aparece como um valor a seu favor na fatura, e pode cair na seguinte se a atual já fechou." },
      { q: "Paguei com Pix. Como o dinheiro volta?", a: "Por um Pix de volta feito pela loja ou pela plataforma. O Mercado Pago explica que pagamento por Pix não tem estorno automático: o vendedor precisa devolver o valor. Se ele não devolver, a reclamação é contra a loja, como em qualquer outro meio de pagamento." },
      { q: "A loja pode ficar com o dinheiro e me dar um vale-compra?", a: "No arrependimento, não pode impor: a Senacon orienta que a loja não pode obrigar o consumidor a aceitar o reembolso em créditos ou vale-compra. Se você preferir o vale, a escolha é sua." },
      { q: "O estorno não caiu. Onde reclamar?", a: "Primeiro na loja, por escrito, com o protocolo do cancelamento. Sem solução, no consumidor.gov.br, onde a empresa cadastrada tem até 10 dias para responder, ou no Procon da sua cidade. No cartão, também vale falar com o banco que emitiu o cartão e perguntar como contestar a compra." },
    ],
    fontes: [
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, arts. 18, 35, 42 e 49, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
      { nome: "Decreto 7.962/2013, comércio eletrônico, art. 5º (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm" },
      { nome: "Shopee: reembolso Shopee, prazos por forma de pagamento (blog oficial, 28/05/2026)", url: "https://shopee.com.br/blog/reembolso-shopee/" },
      { nome: "Mercado Pago: estorno de pagamento, prazos e como solicitar em compras online (blog oficial, 21/07/2026)", url: "https://www.mercadopago.com.br/blog/estorno-pagamento-prazos-como-solicitar" },
      { nome: "Senacon: cartilha Black Friday, boas compras exigem atenção (edição 2025)", url: "https://www.gov.br/mj/pt-br/assuntos/arquivos-imprensa/senacon/cartilha-black-friday-senacon-2025" },
      { nome: "consumidor.gov.br: como funciona", url: "https://www.consumidor.gov.br/pages/principal/como-funciona" },
    ],
    conteudo: `<p>Cancelar a compra é a parte fácil: dois toques no app e pronto. A ansiedade começa depois, quando a fatura fecha e o valor continua lá, ou quando o Pix saiu na hora mas não volta nunca. A pergunta que mais aparece é "quantos dias a loja tem?", e a resposta surpreende. <strong>A lei não dá um número de dias: no arrependimento, o Código de Defesa do Consumidor manda devolver o dinheiro de imediato, com correção, e no defeito não resolvido em 30 dias, se você escolher o dinheiro de volta, a devolução também é imediata. O que leva tempo é o caminho até você: no cartão de crédito, o crédito pode aparecer em até 2 faturas, segundo a Shopee e o Mercado Pago; no Pix e no boleto, depende de a loja fazer a devolução.</strong> Abaixo, cada caso, quanto costuma demorar e o que fazer quando passa do ponto.</p>

<h2>O que a lei diz sobre o prazo do estorno?</h2>
<p>Ela fala em "imediato", e não em dias. Leia o parágrafo único do art. 49 do CDC, que vale para quem desiste de compra feita pela internet: os valores pagos "a qualquer título, durante o prazo de reflexão, serão devolvidos, de imediato, monetariamente atualizados". "A qualquer título" inclui o frete que você pagou.</p>
<p>O Decreto 7.962/2013, que regulamenta o comércio eletrônico, diz como isso chega ao cartão. O art. 5º, § 3º, manda que o arrependimento seja "comunicado imediatamente pelo fornecedor à instituição financeira ou à administradora do cartão de crédito ou similar", para que a compra não seja lançada na fatura ou, se já foi, para que o valor seja estornado. E o § 4º obriga a loja a enviar "confirmação imediata do recebimento da manifestação de arrependimento".</p>
<p>A observação honesta: você vai achar na internet "a loja tem 30 dias para devolver". Esse número não está no CDC como prazo de reembolso. Os 30 dias do art. 18 são o prazo que a loja tem para <em>consertar</em> um produto com defeito; só se ela não resolver nesse tempo é que você pode pedir o dinheiro de volta, e aí a devolução também é "imediata".</p>

<h2>Cada situação, uma regra</h2>
<p>O direito ao dinheiro de volta depende do motivo do cancelamento. Esta tabela junta os casos mais comuns de compra online:</p>
<table>
<thead><tr><th>Situação</th><th>O que a lei garante</th><th>Onde está</th></tr></thead>
<tbody>
<tr><td>Desistiu da compra online em até 7 dias do recebimento</td><td>Devolução de tudo o que pagou, de imediato e corrigido</td><td>CDC, art. 49; Decreto 7.962/2013, art. 5º</td></tr>
<tr><td>Produto com defeito que a loja não resolveu em 30 dias</td><td>Você escolhe: troca, abatimento ou "restituição imediata da quantia paga, monetariamente atualizada"</td><td>CDC, art. 18, § 1º</td></tr>
<tr><td>A loja não cumpriu a oferta (cancelou a venda, não entregou o anunciado)</td><td>Você pode exigir o cumprimento, aceitar outro produto ou desfazer a compra com a "restituição de quantia eventualmente antecipada, monetariamente atualizada"</td><td>CDC, art. 35</td></tr>
<tr><td>Cobrança indevida que você pagou</td><td>Devolução em dobro do que pagou a mais, com correção e juros, "salvo hipótese de engano justificável"</td><td>CDC, art. 42, parágrafo único</td></tr>
</tbody>
</table>
<p>Cada caso tem um post próprio com o passo a passo: <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento</a> (os 7 dias e quem paga o frete de volta), <a href="/blog/produto-com-defeito-comprado-online">produto com defeito</a>, <a href="/blog/loja-cancelou-compra-preco-errado">loja que cancelou a compra</a> e <a href="/blog/compra-online-nao-chegou-o-que-fazer">compra que não chegou</a>. Este aqui cuida só da última etapa: o dinheiro voltar.</p>

<h2>Quanto demora em cada forma de pagamento?</h2>
<p>Aqui entra a prática das lojas e dos meios de pagamento, que não é lei e pode mudar. O que as próprias empresas informam nas páginas oficiais:</p>
<table>
<thead><tr><th>Forma de pagamento</th><th>Como o dinheiro volta</th><th>Prazo informado</th></tr></thead>
<tbody>
<tr><td>Cartão de crédito</td><td>Crédito na fatura</td><td>Até 2 faturas, conforme a data de fechamento (Shopee e Mercado Pago)</td></tr>
<tr><td>Cartão de débito</td><td>Volta para a conta</td><td>Até 5 dias úteis, segundo o Mercado Pago</td></tr>
<tr><td>Pix</td><td>Um Pix de volta, feito pela loja ou pela plataforma</td><td>Não há estorno automático: depende de a loja devolver (Mercado Pago)</td></tr>
<tr><td>Boleto</td><td>Depósito ou transferência para a sua conta</td><td>Na Shopee, até 5 dias úteis depois de preencher o formulário enviado por e-mail</td></tr>
</tbody>
</table>
<p>Por que o cartão de crédito demora mais? Porque a fatura tem data para fechar. Se a loja processou o estorno depois do fechamento, o crédito só aparece na fatura seguinte. Se você já pagou a fatura com a compra, o valor costuma entrar como crédito a seu favor na próxima fatura; se preferir o dinheiro na conta, pergunte ao banco.</p>
<p>No Pix o caminho é o inverso: o dinheiro saiu na hora, mas não volta sozinho. O Mercado Pago explica que o vendedor "precisa devolver o valor manualmente". Golpe e Pix para site falso são outro assunto, com outro mecanismo do Banco Central, explicado em <a href="/blog/pix-ou-cartao-compra-online">Pix ou cartão na compra online</a>.</p>

<h2>Como acompanhar e o que guardar</h2>
<ol>
<li><strong>Guarde o protocolo ou o print do cancelamento</strong>, com data e hora. Pelo Decreto 7.962/2013, a loja tem de confirmar na hora que recebeu o pedido de arrependimento.</li>
<li><strong>Anote o prazo que a loja informou</strong> na tela do pedido. É ele que você vai cobrar.</li>
<li><strong>No cartão, procure um crédito com o nome da loja</strong> na fatura atual e na seguinte. No app do banco, às vezes o estorno aparece antes de a fatura fechar.</li>
<li><strong>Compra parcelada:</strong> como as parcelas aparecem e somem muda de banco para banco. Se ficar confuso, peça ao banco o extrato da compra.</li>
<li><strong>Não aceite vale-compra no lugar do dinheiro</strong> se não quiser: no arrependimento, a Senacon orienta que a loja não pode impor reembolso em crédito.</li>
</ol>

<h2>Passou do prazo e o dinheiro não voltou: o que fazer?</h2>
<p>Siga a ordem, sempre por escrito:</p>
<ol>
<li><strong>Na loja</strong>, pelo mesmo pedido, com o protocolo do cancelamento e o artigo da lei do seu caso (49 no arrependimento, 18 no defeito, 35 na oferta não cumprida).</li>
<li><strong>No banco do cartão</strong>, se a loja confirmou o cancelamento e o crédito não apareceu: pergunte como contestar a compra. O procedimento e o prazo de resposta variam de banco para banco.</li>
<li><strong>No <a href="https://www.consumidor.gov.br/pages/principal/como-funciona" target="_blank" rel="noopener">consumidor.gov.br</a></strong>, se a empresa estiver cadastrada: ela tem até 10 dias para responder, e você tem até 20 dias para dizer se o problema foi resolvido.</li>
<li><strong>No Procon da sua cidade</strong>, com todos os prints. O caminho completo, do consumidor.gov.br ao Juizado, está em <a href="/blog/como-reclamar-de-compra-online">como reclamar de compra online</a>.</li>
</ol>
<p>Se a compra foi no Mercado Livre ou na Amazon, a própria plataforma tem um programa que devolve o dinheiro quando o vendedor não resolve: veja a <a href="/blog/compra-garantida-mercado-livre">Compra Garantida</a> e a <a href="/blog/garantia-de-a-a-z-amazon">Garantia de A a Z</a>.</p>

<h2>Como diminuir a chance de precisar de estorno</h2>
<p>O estorno mais fácil é o que não precisa acontecer. Nas ofertas do grupo do Tem Descontos, o preço é conferido na página da loja antes do post, e produto da Shopee só sai com nota 4,5 ou mais e pelo menos 50 vendas; de R$ 1.000 para cima, só de Loja Oficial ou de Vendedor Indicado. Isso não elimina problema, mas tira do caminho boa parte do vendedor que some depois da venda. Antes de pagar em qualquer loja, vale o checklist de <a href="/guias/grupo-de-ofertas-no-whatsapp-e-seguro">segurança em grupo de ofertas</a>.</p>

<h2>Resumo para não esquecer</h2>
<ul>
<li>Arrependimento: devolução de imediato, com correção (CDC, art. 49). Defeito não resolvido em 30 dias: se você escolher o dinheiro, também de imediato (art. 18).</li>
<li>Cartão de crédito: no arrependimento, a loja avisa a administradora na hora; o crédito pode levar até 2 faturas.</li>
<li>Pix e boleto: o dinheiro só volta se a loja fizer a devolução.</li>
<li>Guarde o protocolo, cobre por escrito e, sem solução, consumidor.gov.br ou Procon.</li>
</ul>`,
  },
  {
    slug: "lista-de-material-escolar-o-que-a-escola-nao-pode-pedir",
    titulo: "Lista de material escolar: o que a escola não pode pedir",
    metaTitle: "Lista de material escolar: o que a escola não pode pedir",
    metaDescription: "Papel higiênico, produto de limpeza, marca e loja obrigatória: veja o que a lei e o Procon-SP proíbem na lista de material escolar e como comprar online.",
    resumo: "A lista de material chegou com item estranho? Veja o que a lei proíbe a escola de pedir, o que ela pode exigir, quais itens precisam do selo do Inmetro e como comprar online sem pagar mais.",
    resumoRapido: [
      "A escola não pode exigir material de uso coletivo (papel higiênico, copos descartáveis, produtos de limpeza, material de escritório) nem cobrar a mais por ele: a cláusula é nula (Lei 9.870/1999, art. 1º, § 7º).",
      "Também não pode determinar a loja ou o site da compra nem especificar marca. A exceção, segundo o Procon-SP, são as apostilas do sistema de ensino da escola.",
      "Lápis, borracha, cola, tesoura, lancheira e outros artigos escolares só podem ser vendidos com o selo do Inmetro, inclusive na internet.",
      "Na compra online, some o frete ao preço, confira o prazo de entrega antes do início das aulas e lembre dos 7 dias para desistir."
    ],
    dataPublicacao: "2026-12-10",
    conferidoEm: "dezembro de 2026",
    tags: ["lista de material escolar", "o que a escola não pode pedir", "material escolar de uso coletivo", "escola pode exigir marca", "selo do inmetro material escolar", "comprar material escolar online"],
    servico: "como-saber-se-a-promocao-e-verdadeira",
    categoria: "seus-direitos",
    imagem: "/blog/lista-de-material-escolar-o-que-a-escola-nao-pode-pedir.webp",
    faq: [
      { q: "A escola pode pedir papel higiênico na lista de material?", a: "A escola não pode pedir papel higiênico. Ele, copos descartáveis, produtos de limpeza e material de escritório são exemplos de artigos de uso coletivo que o Procon-SP diz que a escola não pode exigir. Pela Lei 9.870/1999 (art. 1º, § 7º), a cláusula que obriga a família a fornecer ou pagar a mais por material de uso coletivo é nula, e esse custo tem de entrar no cálculo da anuidade." },
      { q: "A escola pode exigir marca de caderno, lápis ou canetinha?", a: "A escola não pode exigir marca: o Procon-SP orienta que ela não pode especificar marcas nem determinar a loja ou o site da compra. A exceção citada pelo órgão são as apostilas específicas do sistema de ensino adotado pela instituição." },
      { q: "Sou obrigado a comprar o material na papelaria indicada pela escola?", a: "Você não é obrigado a comprar na papelaria indicada: a escola não pode determinar a loja ou o site onde o material será comprado, segundo o Procon-SP. Para livros, o Procon Paulistano diz que a lista deve trazer título, autor, editora e edição, para você pesquisar, e que exigir a compra em uma única livraria é abusivo." },
      { q: "A escola pode cobrar taxa de material de uso coletivo?", a: "A escola não pode cobrar taxa de material de uso coletivo: a lei declara nula a cláusula que obrigue a família a um pagamento adicional por material de uso coletivo dos estudantes ou da instituição. O Procon-SP acrescenta que a escola também não pode cobrar taxas para suprir despesas como água, luz e telefone." },
      { q: "Quais materiais escolares precisam ter o selo do Inmetro?", a: "Segundo a lista divulgada pelo Inmetro em janeiro de 2026: apontador, borracha, canetas, cola, compasso, corretor, estojo, esquadro, giz de cera, lápis de cor, lápis preto, lapiseira, marcador de texto, massa de modelar, lancheira, pasta com aba elástica, régua, tesoura de ponta redonda, transferidor e tintas, entre outros. O selo vem no produto ou na embalagem." },
    ],
    fontes: [
      { nome: "Lei 9.870/1999, anuidades escolares, art. 1º, § 7º, e art. 2º (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l9870.htm" },
      { nome: "Lei 12.886/2013, que incluiu o § 7º sobre material de uso coletivo (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/lei/l12886.htm" },
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, arts. 26, 39 e 49, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
      { nome: "Procon-SP: folheto Material Escolar (fevereiro de 2026)", url: "https://www.procon.sp.gov.br/wp-content/uploads/2026/07/MaterialEscolar-fev2026-corrigido-072026site.pdf" },
      { nome: "Procon Paulistano (Prefeitura de São Paulo): Cartilha de Volta às Aulas (janeiro de 2026)", url: "https://prefeitura.sp.gov.br/documents/d/procon/cartilha-volta-as-aulas_20260120_180339_0000" },
      { nome: "Inmetro: orientação de volta às aulas e lista dos artigos escolares regulamentados (07/01/2026)", url: "https://www.gov.br/inmetro/pt-br/centrais-de-conteudo/noticias/2026/volta-as-aulas-inmetro-orienta-pais-sobre-seguranca-na-compra-de-materiais-escolares" },
    ],
    conteudo: `<p>A lista de material chega junto com a rematrícula, e quase sempre tem alguma coisa nela que faz a gente parar: papel higiênico, copo descartável, a marca exata da canetinha, o nome da papelaria "parceira". Antes de pôr tudo no carrinho, vale saber onde termina o que é do seu filho e começa o que é conta da escola. <strong>A escola não pode exigir material de uso coletivo, como papel higiênico, copos descartáveis, produtos de limpeza e material de escritório, nem cobrar a mais por ele: a Lei 9.870/1999 diz que essa cláusula é nula. Segundo o Procon-SP, ela também não pode determinar a loja ou o site da compra nem especificar marca, com exceção das apostilas do sistema de ensino.</strong> Abaixo, o que a lei diz, o que pode e o que não pode, e como comprar o restante pela internet sem pagar mais do que precisa.</p>

<h2>O que a lei diz sobre a lista de material escolar?</h2>
<p>A regra está na lei das anuidades escolares, a Lei 9.870/1999, que trata do contrato entre a família e a escola particular, da pré-escola ao ensino superior. Em 2013, a Lei 12.886 acrescentou a ela o § 7º do art. 1º:</p>
<p>"Será nula cláusula contratual que obrigue o contratante ao pagamento adicional ou ao fornecimento de qualquer material escolar de uso coletivo dos estudantes ou da instituição, necessário à prestação dos serviços educacionais contratados, devendo os custos correspondentes ser sempre considerados nos cálculos do valor das anuidades ou das semestralidades escolares."</p>
<p>Leia de novo duas partes. "Nula" quer dizer que a cláusula não vale mesmo que você tenha assinado o contrato. E "pagamento adicional ou ao fornecimento" fecha as duas portas: a escola não pode pedir o item na lista nem trocar o pedido por uma cobrança à parte. O custo desse material já tem de estar dentro da mensalidade.</p>
<p>A observação honesta: a lei fala em "uso coletivo", mas não traz uma lista de itens. Quem dá os exemplos são os órgãos de defesa do consumidor, e é com eles que a tabela abaixo foi montada.</p>

<h2>O que a escola pode e o que não pode pedir?</h2>
<table>
<thead><tr><th>O que aparece na lista</th><th>Pode?</th><th>Quem diz</th></tr></thead>
<tbody>
<tr><td>Papel higiênico, copos descartáveis, produtos de limpeza, material de escritório</td><td>Não. São artigos de uso coletivo, "não relacionados às atividades escolares"</td><td>Procon-SP (folheto de fevereiro de 2026)</td></tr>
<tr><td>Cobrança à parte por material de uso coletivo</td><td>Não. A cláusula é nula</td><td>Lei 9.870/1999, art. 1º, § 7º</td></tr>
<tr><td>Taxa para despesas como água, luz e telefone</td><td>Não</td><td>Procon-SP</td></tr>
<tr><td>Marca específica de caderno, lápis, tinta</td><td>Não</td><td>Procon-SP e Procon Paulistano</td></tr>
<tr><td>Loja ou site onde o material deve ser comprado</td><td>Não</td><td>Procon-SP</td></tr>
<tr><td>Apostilas específicas do sistema de ensino da escola</td><td>Pode: é a exceção à regra de marca e loja</td><td>Procon-SP</td></tr>
<tr><td>Livros</td><td>Pode, com título, autor, editora e edição para você pesquisar. Exigir a compra em uma única livraria é abusivo</td><td>Procon Paulistano (cartilha de janeiro de 2026)</td></tr>
<tr><td>Material de uso do aluno nas atividades (caderno, lápis, cola, tinta)</td><td>Pode. A lista deve ter "apenas os materiais indispensáveis para as atividades pedagógicas"</td><td>Procon Paulistano</td></tr>
</tbody>
</table>
<p>Um caso que confunde é o do papel. O Procon-SP sugere pedir à escola informações sobre eventuais sobras de materiais que ficam lá, e cita sulfite, papel crepom e cartolina. Na nossa leitura, isso mostra que nem todo item pedido em quantidade é proibido: o que conta é se o material vai para a atividade do aluno. Na dúvida, pergunte à escola em que atividade o seu filho vai usar aquilo.</p>
<p>Sobre uniforme, o Procon-SP orienta conferir no contrato se o uso é obrigatório e informa que a escola só pode determinar a compra nela mesma ou em lojas predeterminadas se tiver marca comprovadamente registrada.</p>

<h2>Obrigar a comprar na papelaria da escola é venda casada?</h2>
<p>O Código de Defesa do Consumidor proíbe, no art. 39, inciso I, "condicionar o fornecimento de produto ou de serviço ao fornecimento de outro produto ou serviço". É o que se chama de venda casada. Na nossa leitura, é onde se encaixa a escola que só aceita o material comprado no balcão dela ou na loja indicada. A cartilha do Procon Paulistano usa a mesma ideia na parte de pagamento: "Não aceite o condicionamento da venda de um produto ou serviço ao fornecimento de outro produto ou serviço".</p>
<p>Indicar uma papelaria como sugestão é diferente de obrigar. A sugestão pode até ajudar, desde que você continue livre para comprar onde achar melhor.</p>

<h2>Como comprar o material pela internet sem pagar mais?</h2>
<p>Tirado o que não é da sua conta, sobra a lista de verdade. As dicas abaixo são dos folhetos do Procon-SP e do Procon Paulistano:</p>
<ol>
<li><strong>Comece pelo que já tem em casa.</strong> Reaproveite material do ano anterior e divida entre os filhos o que der.</li>
<li><strong>Pesquise em vários sites e some o frete.</strong> O Procon-SP avisa que muitas vezes "o produto parece mais barato, mas o frete encarece a compra". As regras de cada loja estão no post sobre <a href="/blog/frete-gratis-amazon-mercado-livre-shopee">frete grátis na Amazon, no Mercado Livre e na Shopee</a>.</li>
<li><strong>Confira o prazo de entrega</strong> para o material chegar antes do início das aulas.</li>
<li><strong>Fuja do personagem.</strong> Item de marca famosa ou com personagem licenciado é mais caro, dizem os dois Procons.</li>
<li><strong>Se o orçamento apertar, divida a compra</strong> por bimestre ou trimestre, como sugere o Procon Paulistano. Outra saída do Procon-SP é juntar um grupo de pais e comprar no atacado.</li>
<li><strong>Não pague por Pix ou depósito em nome de pessoa física</strong> em loja que você não conhece. Antes, veja <a href="/blog/como-saber-se-um-site-e-confiavel">como saber se um site é confiável</a>.</li>
</ol>
<p>Janeiro também é mês de liquidação (e <a href="/blog/liquidacao-de-janeiro-produto-em-promocao-tem-garantia">produto em liquidação tem garantia</a>), e desconto anunciado nem sempre é desconto de verdade: o guia <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a> mostra como conferir o preço riscado. Nas ofertas do grupo do Tem Descontos, o preço é conferido na página da loja antes do post, e produto da Shopee só sai de loja com nota 4,5 ou mais e pelo menos 50 vendas.</p>

<h2>Quais materiais precisam do selo do Inmetro?</h2>
<p>O Procon-SP explica que alguns artigos escolares "só podem ser comercializados com o selo do Inmetro", que indica que o produto passou por testes de substâncias tóxicas, de segurança mecânica (pontas e bordas cortantes) e de inflamabilidade. A lista divulgada pelo Inmetro em 7 de janeiro de 2026 é esta:</p>
<ul>
<li>Apontador, borracha e ponteira de borracha</li>
<li>Caneta esferográfica, roller e gel, caneta hidrográfica e marcador de texto</li>
<li>Lápis preto, lápis de cor, lapiseira e giz de cera</li>
<li>Cola líquida ou sólida, corretor e massa plástica (a massinha de modelar)</li>
<li>Tinta guache, nanquim, plástica, aquarela e de pintura a dedo</li>
<li>Régua, esquadro, transferidor, compasso, curva francesa e normógrafo</li>
<li>Tesoura de ponta redonda</li>
<li>Estojo, pasta com aba elástica e merendeira ou lancheira</li>
</ul>
<p>O selo vem no próprio item ou na embalagem; no produto vendido a granel, na embalagem expositora. Vale para o importado também, que, segundo o Procon-SP, precisa ter as informações em português. Na internet, o Inmetro informa que monitora as principais plataformas, notifica quando acha irregularidade e, sem solução, o anúncio sai do ar; mas quem confere a foto e a descrição antes de comprar é você. Livro não entra nessa lista.</p>

<h2>Comprou e deu problema: quais são os prazos?</h2>
<p>Os mesmos de qualquer compra. Pela internet, você tem 7 dias a partir do recebimento para desistir, com o dinheiro de volta: é o <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento</a>. Se o produto veio com problema, o prazo para reclamar é de 30 dias para os não duráveis e de 90 dias para os duráveis, como lembra o folheto do Procon-SP; o passo a passo está em <a href="/blog/produto-com-defeito-comprado-online">produto com defeito comprado online</a>. Guarde a nota fiscal: o Inmetro e o Procon recomendam pedir sempre.</p>

<h2>A lista veio com item proibido: o que fazer?</h2>
<ol>
<li><strong>Pergunte à escola, por escrito,</strong> para que atividade o item será usado. Muitas vezes a resposta já resolve.</li>
<li><strong>Cite a regra:</strong> Lei 9.870/1999, art. 1º, § 7º, para material de uso coletivo ou cobrança à parte; orientação do Procon para marca e loja.</li>
<li><strong>Sem acordo, procure o Procon</strong> da sua cidade com a lista e o contrato em mãos. Em São Paulo, o Procon-SP atende pelo site e pelo telefone 151 na capital.</li>
</ol>
<p>A mesma lei ajuda em outro ponto da rematrícula: pelo art. 2º, a escola tem de divulgar o texto da proposta de contrato e o valor da anuidade pelo menos 45 dias antes da data final de matrícula. Dá tempo de ler antes de assinar.</p>

<h2>Resumo para não esquecer</h2>
<ul>
<li>Material de uso coletivo e cobrança à parte por ele: a cláusula é nula (Lei 9.870/1999, art. 1º, § 7º).</li>
<li>Marca e loja obrigatórias: a escola não pode exigir, segundo o Procon-SP. Exceção: apostilas do sistema de ensino.</li>
<li>Lápis, cola, tinta, tesoura, lancheira e outros: só com selo do Inmetro.</li>
<li>Na internet: preço mais frete, prazo de entrega, 7 dias para desistir e nota fiscal guardada.</li>
</ul>`,
  },
  {
    slug: "liquidacao-de-janeiro-produto-em-promocao-tem-garantia",
    titulo: "Liquidação de janeiro: produto em promoção tem garantia?",
    metaTitle: "Liquidação de janeiro: produto em promoção tem garantia?",
    metaDescription: "Produto em liquidação tem a mesma garantia legal: 90 dias para duráveis e 30 para não duráveis. Veja o que muda em peça de mostruário, troca e preço.",
    resumo: "Placa de \"não trocamos peças em promoção\", produto de mostruário, preço da etiqueta diferente do caixa: veja o que a lei e o Procon-SP dizem antes de comprar na liquidação de janeiro.",
    resumoRapido: [
      "Produto em liquidação tem a mesma garantia legal de qualquer outro: 90 dias para reclamar de defeito em produto durável e 30 dias em não durável (CDC, arts. 24 e 26).",
      "A placa \"não trocamos peças em promoção\" só vale para troca por gosto, cor ou tamanho, que a loja não é obrigada a fazer. Para defeito, não vale.",
      "Peça de mostruário ou com pequeno defeito: segundo o Procon-SP, o defeito tem de ser informado antes e constar na nota fiscal. Só o defeito anotado fica sem garantia.",
      "Etiqueta com um preço e caixa com outro, na mesma loja: você paga o menor (Lei 10.962/2004, art. 5º)."
    ],
    dataPublicacao: "2026-12-14",
    conferidoEm: "dezembro de 2026",
    tags: ["liquidação de janeiro", "produto em promoção tem garantia", "produto de mostruário tem garantia", "não trocamos peças em promoção", "preço da etiqueta diferente do caixa", "queima de estoque", "saldão de janeiro", "ponta de estoque"],
    servico: "como-saber-se-a-promocao-e-verdadeira",
    categoria: "seus-direitos",
    imagem: "/blog/liquidacao-de-janeiro-produto-em-promocao-tem-garantia.webp",
    faq: [
      { q: "Produto em promoção tem garantia?", a: "Tem. O art. 24 do CDC diz que a garantia legal \"independe de termo expresso, vedada a exoneração contratual do fornecedor\". O prazo para reclamar de defeito é de 90 dias para produto durável e de 30 dias para não durável (art. 26), com ou sem desconto." },
      { q: "A loja pode se recusar a trocar peça comprada em liquidação?", a: "Depende do motivo. Se a peça está perfeita e você só não gostou da cor, do tamanho ou do modelo, a loja não é obrigada a trocar, segundo o Procon-SP, a não ser que tenha prometido a troca. Se a peça tem defeito, a loja tem até 30 dias para resolver (CDC, art. 18, § 1º), em promoção ou não." },
      { q: "Produto de mostruário tem garantia?", a: "Tem, menos para o defeito que foi informado antes da compra. O Procon-SP orienta que os defeitos de uma peça de mostruário devem ser claramente informados e constar detalhadamente na nota fiscal. Para esses não cabe garantia; para qualquer outro que aparecer, vale o prazo da garantia legal." },
      { q: "O preço da etiqueta é diferente do preço no caixa. Qual vale?", a: "O menor. A Lei 10.962/2004, no art. 5º, diz que, havendo divergência de preços para o mesmo produto entre os sistemas de informação de preços do estabelecimento, \"o consumidor pagará o menor dentre eles\"." },
      { q: "Comprei pela internet na liquidação. Posso devolver?", a: "Pode. Os 7 dias do direito de arrependimento (CDC, art. 49) valem para toda compra feita fora da loja física, com ou sem desconto, e contam do recebimento do produto." },
    ],
    fontes: [
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, arts. 18, 24, 26, 30, 31, 49 e 51, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
      { nome: "Lei 10.962/2004, oferta e afixação de preços, arts. 2º e 5º (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l10.962.htm" },
      { nome: "Decreto 5.903/2006, informação de preços, arts. 3º, 9º e 10 (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2006/decreto/d5903.htm" },
      { nome: "Procon-SP: Perguntas Frequentes, pergunta 22, peças de mostruário (consultada em 14/12/2026)", url: "https://www.procon.sp.gov.br/perguntas-frequentes/" },
      { nome: "Agência SP (Governo de São Paulo): Procon-SP orienta consumidores sobre cuidados nas liquidações de inverno (15/08/2026)", url: "https://www.agenciasp.sp.gov.br/procon-orienta-consumidores-sobre-inverno/" },
      { nome: "Procon-SP: condições para a troca de presentes e itens em promoção (26/12/2024)", url: "https://www.procon.sp.gov.br/procon-sp-esclarece-sobre-condicoes-para-a-trocas-de-presentes-e-alerta-para-os-prazos/" },
    ],
    conteudo: `<p>Janeiro é o mês da placa de "queima de estoque", e junto dela costuma vir outra, menor, perto do caixa: "não trocamos peças em promoção". Muita gente lê a segunda placa e conclui que produto barato vem sem direito nenhum. Não é assim. <strong>Produto comprado em liquidação tem a mesma garantia legal de qualquer outro: 90 dias para reclamar de defeito em produto durável e 30 dias em não durável. A loja pode se recusar a trocar por gosto, cor ou tamanho, mas não pode se livrar do defeito, a não ser daquele que ela informou antes da venda e anotou na nota fiscal, como orienta o Procon-SP.</strong> Abaixo, o que a lei diz em cada situação que aparece numa liquidação, na loja física e na internet.</p>

<h2>Produto em liquidação tem garantia?</h2>
<p>Tem, e não depende de a loja querer. O Código de Defesa do Consumidor (Lei 8.078/1990) trata disso no art. 24:</p>
<p>"A garantia legal de adequação do produto ou serviço independe de termo expresso, vedada a exoneração contratual do fornecedor."</p>
<p>Leia de novo o fim da frase. "Vedada a exoneração contratual" quer dizer que a loja não pode se livrar da garantia por contrato, cartaz ou carimbo na nota. O art. 51, inciso I, reforça: são nulas as cláusulas que "impossibilitem, exonerem ou atenuem a responsabilidade do fornecedor por vícios de qualquer natureza dos produtos e serviços". A lei não abre exceção para preço baixo.</p>
<p>O prazo para reclamar está no art. 26: 30 dias para produtos não duráveis e 90 dias para produtos duráveis, contados da entrega; se o defeito é oculto, o prazo começa quando ele aparece. O Procon-SP diz o mesmo com outras palavras: "Na compra de itens em promoção, o consumidor também tem seus direitos garantidos." Como reclamar e o que pedir está no post sobre <a href="/blog/produto-com-defeito-comprado-online">produto com defeito comprado online</a>.</p>

<h2>A loja pode pôr a placa "não trocamos peças em promoção"?</h2>
<p>Pode, mas a placa vale para um tipo de troca só. Existem duas situações bem diferentes, e a confusão entre elas é o que mais dá briga em janeiro.</p>
<table>
<thead><tr><th>Situação</th><th>A loja é obrigada?</th><th>De onde vem a regra</th></tr></thead>
<tbody>
<tr><td>Peça perfeita, mas você não gostou da cor, do tamanho ou do modelo (loja física)</td><td>Não. Só se ela prometeu a troca</td><td>Procon-SP: o CDC "não obriga o fornecedor a trocar produtos em perfeito estado"</td></tr>
<tr><td>A loja prometeu troca (etiqueta, nota fiscal, cartaz)</td><td>Sim, nas condições que anunciou</td><td>CDC, art. 30: a informação "obriga o fornecedor"</td></tr>
<tr><td>Peça com defeito que não foi avisado</td><td>Sim. Tem até 30 dias para resolver; depois disso você escolhe entre produto novo, dinheiro de volta ou abatimento</td><td>CDC, art. 18, § 1º</td></tr>
<tr><td>Defeito informado antes da compra e anotado na nota fiscal</td><td>Não, para esse defeito. Para outros que aparecerem, sim</td><td>Procon-SP, Perguntas Frequentes</td></tr>
<tr><td>Compra pela internet, com ou sem defeito</td><td>Sim: você pode desistir em 7 dias depois de receber</td><td>CDC, art. 49</td></tr>
</tbody>
</table>
<p>Ou seja: a placa é uma política de troca por gosto, e essa a loja define como quiser. O que ela não alcança é o defeito. Por isso o Procon-SP recomenda perguntar a regra antes de pagar e pedir que a condição de troca fique por escrito, "como na etiqueta, nota fiscal ou outro documento da compra". Os detalhes da troca por gosto, inclusive o valor que vale quando o preço muda depois, estão em <a href="/blog/troca-de-presente-de-natal-loja-e-obrigada">troca de presente: a loja é obrigada a trocar?</a></p>

<h2>Produto de mostruário ou com pequeno defeito tem garantia?</h2>
<p>É aqui que a liquidação tem uma regra própria. Segundo a orientação do Procon-SP divulgada pela Agência SP em agosto de 2026, nas liquidações "é comum que alguns produtos sejam comercializados com pequenos defeitos", e o texto dá os exemplos: roupas manchadas ou descosturadas, móveis arranhados, eletrônicos com pequenos amassados. A loja pode vender assim. O que ela não pode é esconder.</p>
<p>Nas Perguntas Frequentes do Procon-SP, a resposta sobre peças de mostruário diz que os defeitos "devem ser claramente informados ao consumidor, que poderá comprar ou não o produto", e que, se você decidir comprar, eles "deverão constar detalhadamente na nota fiscal". A consequência vem em duas frases:</p>
<ul>
<li>para os defeitos informados previamente, "não caberá a garantia legal ou garantia contratual";</li>
<li>se o produto apresentar um defeito que não estava relacionado na nota fiscal, você "poderá exigir o reparo no prazo de garantia legal ou garantia contratual, se houver".</li>
</ul>
<p>Na prática: a geladeira de mostruário com a porta riscada, com o risco descrito na nota, não dá direito a reclamar do risco. Se o motor parar no segundo mês, a garantia vale normalmente, porque esse defeito ninguém avisou.</p>
<p>A observação honesta: o CDC não tem um artigo sobre mostruário nem sobre liquidação. Essa regra é a orientação do Procon-SP, construída em cima do dever de informar do art. 31, que exige "informações corretas, claras, precisas, ostensivas" sobre o produto. E na nossa leitura ela vale igual na internet: anúncio de produto de vitrine, reembalado ou "com pequenas avarias" tem de dizer qual é a avaria, e, na compra online, os 7 dias para desistir continuam valendo.</p>

<h2>O preço da etiqueta é diferente do caixa: qual vale?</h2>
<p>Em liquidação, a etiqueta é remarcada às pressas e o sistema do caixa nem sempre acompanha. A Lei 10.962/2004, que trata da afixação de preços, resolve no art. 5º:</p>
<p>"No caso de divergência de preços para o mesmo produto entre os sistemas de informação de preços utilizados pelo estabelecimento, o consumidor pagará o menor dentre eles."</p>
<p>Etiqueta, gôndola, leitor de código de barras e caixa são sistemas de informação de preços da mesma loja. Se dois deles mostram valores diferentes para o mesmo produto, vale o menor. O Decreto 5.903/2006, que regulamenta essa lei, lista como infração "atribuir preços distintos para o mesmo item" e também "informar preços apenas em parcelas, obrigando o consumidor ao cálculo do total" (art. 9º). O preço tem de aparecer com o total à vista (art. 3º).</p>
<p>Na internet a regra é parecida: a mesma lei manda a loja virtual divulgar o preço à vista de forma ostensiva, junto à imagem do produto, e o decreto diz que os arts. 2º, 3º e 9º valem para o comércio eletrônico. Quando o problema é o site anunciar um preço e depois cancelar o pedido, o assunto é outro, e está em <a href="/blog/loja-cancelou-compra-preco-errado">loja cancelou a compra por preço errado</a>.</p>
<p>Para provar, o Procon-SP recomenda guardar o material de divulgação da promoção. Na prática, isso é o folheto, o anúncio, a foto da etiqueta ou o print da tela: se a loja se recusar a praticar o preço ou a condição divulgada, é com isso que você reclama.</p>

<h2>Antes de comprar: o desconto é de verdade?</h2>
<p>Uma das principais recomendações do Procon-SP para liquidação é pesquisar antes: comparar o que está anunciado em folhetos, sites e redes sociais, o que também ajuda a separar o que você precisa do que é compra por impulso. Preço riscado alto não prova desconto; o que prova é o preço que o produto tinha nas semanas anteriores.</p>
<p>Nas ofertas que saem no grupo do Tem Descontos, o preço é conferido na página da loja antes de a oferta ser postada, e o preço riscado só aparece quando o desconto fica em até 70%; acima disso, ele sai do post. As outras conferências estão no guia <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a>, e o jeito de ver o preço antigo de um produto está em <a href="/blog/historico-de-preco-como-consultar">histórico de preço: como consultar</a>.</p>

<h2>O que conferir antes de comprar em liquidação?</h2>
<p>A lista abaixo parte das orientações do Procon-SP para liquidações:</p>
<ol>
<li><strong>Pesquise o preço antes</strong> e guarde o anúncio ou a foto da etiqueta.</li>
<li><strong>Examine o produto com calma.</strong> Em roupa, olhe costura e manchas; em móvel e eletrônico, riscos e amassados.</li>
<li><strong>Achou defeito e quer levar assim mesmo?</strong> Peça que ele seja descrito de forma detalhada na nota fiscal, no recibo ou no pedido. Isso protege você: fica claro qual defeito você aceitou e, por exclusão, que os outros não estavam lá.</li>
<li><strong>Pergunte a regra de troca</strong> por gosto ou tamanho e peça por escrito, na etiqueta ou na nota.</li>
<li><strong>Veja a forma de pagamento.</strong> À vista, vale negociar desconto; no cartão, confira as condições e o preço informado.</li>
<li><strong>Exija a nota fiscal e guarde.</strong> É ela que prova a compra se você precisar reclamar.</li>
</ol>
<p>Na compra pela internet, some o frete ao preço e lembre que o <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento</a> de 7 dias vale também para produto em promoção.</p>

<h2>Quando são as liquidações de janeiro?</h2>
<p>Não existe data única: cada loja define quando começa e quando termina a sua, e nenhuma é obrigada a fazer. Costuma ser assim: o comércio liquida depois do Natal o que sobrou das vendas de fim de ano. As datas de desconto que têm dia marcado, das datas duplas à Black Friday, estão no <a href="/blog/calendario-de-promocoes-datas-de-desconto">calendário de promoções</a>.</p>

<h2>Resumo para não esquecer</h2>
<ul>
<li>Liquidação não tira a garantia legal: 90 dias para produto durável, 30 para não durável (CDC, arts. 24 e 26).</li>
<li>"Não trocamos peças em promoção" vale para troca por gosto. Para defeito, não vale.</li>
<li>Mostruário e peça com pequeno defeito: o defeito tem de estar na nota fiscal. Só ele fica sem garantia (Procon-SP).</li>
<li>Dois preços na mesma loja para o mesmo produto: vale o menor (Lei 10.962/2004, art. 5º).</li>
<li>Pela internet: 7 dias para desistir, com ou sem desconto.</li>
</ul>`,
  },
  {
    slug: "meli-mais-vale-a-pena",
    titulo: "Meli+ vale a pena? Planos, preços e os limites que estão nos termos",
    metaTitle: "Meli+ vale a pena? Planos, preços e limites do frete",
    metaDescription: "O Meli+ custa a partir de R$ 12,90 por mês. Veja o que cada plano inclui, os limites do frete grátis e do cashback nos termos e a conta para decidir.",
    resumo: "Frete grátis rápido, cashback, streaming: o que a assinatura do Mercado Livre entrega em cada plano, os limites que só aparecem nos termos e a conta para saber se compensa para você.",
    resumoRapido: [
      "Em 17 de dezembro de 2026, a página oficial mostrava três planos: Essencial por R$ 12,90 por mês, Total a partir de R$ 27,90 (com Disney+) e Mega a partir de R$ 74,90 (com quatro streamings).",
      "O frete grátis do Meli+ vale para produtos selecionados a partir de R$ 19, nos envios rápidos, e cobre até R$ 15 do custo de envio. Não vale para Supermercado nem para Compras Internacionais.",
      "O cashback de até 3% exige o cartão de crédito Mercado Pago, é pago em Meli Dólar e tem teto de R$ 5 por compra e R$ 15 por mês no Mercado Livre.",
      "Dá para cancelar a qualquer momento, sem custo, mas os termos dizem que não há reembolso proporcional do ciclo já pago."
    ],
    dataPublicacao: "2026-12-17",
    conferidoEm: "dezembro de 2026",
    tags: ["meli+ vale a pena", "meli+", "o que é meli+", "planos meli+", "quanto custa o meli+", "meli+ frete grátis", "cancelar meli+", "cashback meli+"],
    servico: "como-saber-se-a-promocao-e-verdadeira",
    categoria: "ofertas-e-cupons",
    imagem: "/blog/meli-mais-vale-a-pena.webp",
    faq: [
      { q: "Quanto custa o Meli+?", a: "Em 17 de dezembro de 2026, a página de planos do Mercado Livre mostrava o Essencial por R$ 12,90 por mês, o Total a partir de R$ 27,90 por mês e o Mega a partir de R$ 74,90 por mês. A cobrança é mensal, com renovação automática, e os termos permitem mudar o preço com aviso de 10 dias corridos. Confira o valor do dia na página oficial." },
      { q: "O Meli+ dá frete grátis em tudo?", a: "O Meli+ não dá frete grátis em tudo: pelos termos, o frete grátis vale para milhares de produtos a partir de R$ 19 nos envios rápidos (Full e cross docking) e não se aplica à categoria Supermercado nem a Compras Internacionais. Quando o custo do envio passa de R$ 15, você paga a diferença. A página do programa diz que o benefício vale para produtos selecionados com a etiqueta Meli+." },
      { q: "O cashback do Meli+ cai em reais?", a: "O cashback do Meli+ não cai em reais: ele é creditado em Meli Dólar, na seção de criptomoedas do aplicativo do Mercado Pago, e depende de pagar com o cartão de crédito Mercado Pago. Nas compras dentro do Mercado Livre, o teto é de R$ 5 por compra e R$ 15 por mês." },
      { q: "Como cancelar o Meli+? Tem reembolso?", a: "Os termos dizem que você pode cancelar a qualquer momento, sem custo, e continua com acesso até o fim do período já pago. Também dizem que não há reembolso nem pagamento proporcional depois que o ciclo de cobrança começou. A gestão fica na área de assinaturas da sua conta no Mercado Livre." },
      { q: "Já pago Disney+ ou Netflix. Vou pagar duas vezes se assinar o Meli+?", a: "Depende de como você contratou. Segundo a página do Meli+, se o streaming foi contratado direto, a cobrança anterior é pausada automaticamente (no Disney+, só quando o seu plano atual é igual ou menor ao do Meli+). Se foi contratado por outro fornecedor, é você quem precisa rever a assinatura antiga para não pagar em dobro." },
    ],
    fontes: [
      { nome: "Mercado Livre: planos do Meli+ (consultada em 17/12/2026)", url: "https://www.mercadolivre.com.br/assinaturas/melimais/planos" },
      { nome: "Mercado Livre: página do Meli+ e perguntas frequentes (consultada em 17/12/2026)", url: "https://www.mercadolivre.com.br/assinaturas/melimais" },
      { nome: "Mercado Livre, central de ajuda: Termos e condições da Contratação de Assinaturas (última alteração em 30/10/2026)", url: "https://www.mercadolivre.com.br/ajuda/Terminos-y-condiciones-de-Meli-mas_30487" },
      { nome: "Mercado Livre, central de ajuda: cancelei minha assinatura mas quero ativá-la novamente", url: "https://www.mercadolivre.com.br/ajuda/18160" },
      { nome: "Mercado Livre, Central de Vendedores: frete grátis a partir de R$ 19", url: "https://vendedores.mercadolivre.com.br/nota/frete-gratis-a-partir-de-r-19-o-que-muda-pro-vendedor" },
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, art. 49, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
    ],
    conteudo: `<p>Assinatura barata é o gasto mais fácil de esquecer: entra no cartão todo mês e ninguém confere se ainda compensa. Antes de recomendar ou criticar o Meli+, vale fazer com ele o que se faz com qualquer oferta: ler os termos inteiros e fazer a conta. É o que este post traz. <strong>O Meli+ Essencial custava R$ 12,90 por mês na página oficial em 17 de dezembro de 2026, e compensa para quem compra com frequência no Mercado Livre produtos em que pagaria o envio rápido: como a assinatura cobre até R$ 15 do frete por envio, um único frete de R$ 12,90 ou mais que você deixa de pagar no mês já cobre a mensalidade. Para quem compra pouco, ou já vê frete grátis no carrinho sem assinar, a conta não fecha só pelo frete.</strong> O resto deste post mostra o que cada plano inclui e os limites que não aparecem na propaganda.</p>

<h2>O que é o Meli+ e quanto custa cada plano?</h2>
<p>Segundo os termos do Mercado Livre, o Meli+ "é um programa de assinatura que oferece benefícios extras e exclusivos por meio de pagamento mensal com renovação automática". São três planos. Os valores abaixo são os da página de planos em 17 de dezembro de 2026:</p>
<table>
<thead><tr><th>Plano</th><th>Valor por mês</th><th>O que inclui</th></tr></thead>
<tbody>
<tr><td>Essencial</td><td>R$ 12,90</td><td>Frete grátis rápido a partir de R$ 19, cashback de até 3% com o cartão de crédito Mercado Pago, descontos exclusivos, rendimento de 120% do CDI nos Cofrinhos e 1 e-book por mês</td></tr>
<tr><td>Total</td><td>A partir de R$ 27,90</td><td>Tudo do Essencial, mais Disney+ Padrão com anúncios e 1 audiobook por mês</td></tr>
<tr><td>Mega</td><td>A partir de R$ 74,90</td><td>Tudo do Essencial, mais um pacote com Disney+, Netflix, HBO Max e Apple TV, e 1 e-book e 1 audiobook por mês</td></tr>
</tbody>
</table>
<p>No Total e no Mega o valor aparece como "a partir de" porque muda com a versão do streaming: com ou sem anúncios, ou um pacote personalizado. No pacote personalizado do Mega, os termos dizem que o preço final "será exibido na tela antes da confirmação do pagamento". A assinatura é só para maiores de 18 anos.</p>
<p>No Essencial, a conta do ano é simples: 12 vezes R$ 12,90 dão R$ 154,80. É com esse número que os benefícios abaixo precisam competir.</p>

<h2>O frete grátis do Meli+ vale para qualquer produto?</h2>
<p>Não, e esse é o ponto que mais muda a conta. Os termos descrevem o benefício assim:</p>
<p>"O Assinante do MELI+ poderá ter o benefício do frete grátis em milhares produtos a partir de R$19 (dezenove reais) na modalidade de envios 'full' e 'cross docking' (envios rápidos)."</p>
<p>Repare em três limites que estão no mesmo trecho e nas notas da página do programa:</p>
<ul>
<li><strong>Produtos selecionados.</strong> A página diz que "o frete grátis é válido para produtos selecionados com a etiqueta Meli+". Sem a etiqueta no anúncio, a assinatura não muda o frete.</li>
<li><strong>Categorias fora.</strong> O benefício não se aplica a produtos da categoria Supermercado nem a Compras Internacionais.</li>
<li><strong>Teto de R$ 15.</strong> Quando o custo do envio passa de R$ 15, você paga a diferença. Nas perguntas frequentes, o Mercado Livre explica que, em algumas áreas, conforme a distância da entrega e o tipo de produto, o assinante pode ter até R$ 15 de desconto no envio rápido em vez de frete grátis.</li>
</ul>
<p>A observação honesta: o Mercado Livre já oferece frete grátis a partir de R$ 19 para quem não assina, em parte dos anúncios (a regra está no post sobre <a href="/blog/frete-gratis-amazon-mercado-livre-shopee">frete grátis na Amazon, no Mercado Livre e na Shopee</a>). O que a assinatura promete é "mais frete grátis rápido". Quanto isso vale para você depende do seu CEP e do que você compra, e as páginas oficiais não dão um número que sirva para todo mundo. O teste que funciona é olhar o seu próprio carrinho, como explico mais abaixo.</p>

<h2>Como funciona o cashback do Meli+?</h2>
<p>A propaganda fala em "até 3% de cashback". Os termos mostram o caminho inteiro, com quatro condições:</p>
<ol>
<li><strong>Só com o cartão de crédito Mercado Pago.</strong> Pagando com outro cartão, Pix ou boleto, não há cashback.</li>
<li><strong>3% só na parcela padrão.</strong> Desde 21 de agosto de 2026, o cashback é de até 3% quando você fica no parcelamento que o checkout mostra como padrão, e cai para 0,5% se escolher parcelas extras. Em anúncio com parcelas sem juros, os termos só preveem cashback para quem paga em 1 parcela.</li>
<li><strong>Teto baixo.</strong> O máximo é de R$ 5 por compra e R$ 15 por mês nas compras dentro do Mercado Livre. Fora dele, com o mesmo cartão, o cashback é de até 0,5%, com limite de R$ 100 por mês.</li>
<li><strong>Não cai em reais.</strong> O valor é convertido em Meli Dólar, uma criptomoeda, e fica na seção de criptomoedas do aplicativo do Mercado Pago. Para receber, é preciso aceitar os termos do Meli Dólar e da Ripio, a parceira de cripto do programa. Compras de itens usados não geram cashback.</li>
</ol>
<p>Fazendo a conta do teto: R$ 5 é 3% de R$ 166,67. Compra maior que isso não rende mais cashback. Para chegar aos R$ 15 do mês, você precisaria de três compras de pelo menos R$ 166,67 cada, todas no cartão de crédito Mercado Pago e na parcela padrão. Quem tem esse perfil recebe de volta um valor acima da mensalidade do Essencial, só que em Meli Dólar. Quem não usa esse cartão deve tirar o cashback da conta. O que é cashback e quando ele compensa mais que um cupom está em <a href="/blog/cashback-como-funciona">cashback: como funciona</a>.</p>

<h2>Quais são os outros benefícios e os limites de cada um?</h2>
<table>
<thead><tr><th>Benefício</th><th>O que o programa promete</th><th>O limite que está nos termos</th></tr></thead>
<tbody>
<tr><td>Rendimento</td><td>120% do CDI nos Cofrinhos</td><td>Até R$ 10 mil nos Cofrinhos e 105% do CDI sobre até R$ 20 mil de saldo em conta; acima disso, 100% do CDI. Só para pessoa física. Os termos dizem que o rendimento "não configura investimento, direito adquirido ou promessa de manutenção futura"</td></tr>
<tr><td>Devoluções agilizadas</td><td>Ilimitadas em moda e 30 por ano nas demais categorias</td><td>Produto novo, enviado pelo Mercado Envios, com a etiqueta "Devolução grátis" ou "Devolução agilizada" no anúncio e de vendedor com mais de 10 vendas, fora das categorias excluídas. Gerado o código, são 5 dias para levar o produto aos Correios. Não vale para devolução aberta por reclamação ao vendedor</td></tr>
<tr><td>Descontos e cupons</td><td>Descontos exclusivos em milhares de produtos</td><td>As condições aparecem em cada produto, antes de concluir a compra. Os termos não informam percentual</td></tr>
<tr><td>Streaming (Total e Mega)</td><td>Disney+ no Total; quatro plataformas no Mega</td><td>É preciso ativar cada plataforma com o mesmo e-mail da conta do Mercado Livre. O preço do plano é o mesmo, ative você os serviços ou não</td></tr>
<tr><td>Livros</td><td>E-book ou audiobook todo mês</td><td>Pela plataforma Skeelo, com os termos de uso dela. O que já foi liberado continua na sua biblioteca depois do cancelamento</td></tr>
</tbody>
</table>
<p>Uma leitura nossa sobre as devoluções: esse benefício é uma facilidade a mais do programa. Ele não substitui o seu direito de desistir da compra em 7 dias, que vale para qualquer pessoa, assinante ou não, e está explicado em <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento na compra online</a>.</p>

<h2>Como saber se o Meli+ compensa para você?</h2>
<p>A conta depende do seu histórico, e dá para fazer em cinco minutos antes de assinar:</p>
<ol>
<li><strong>Abra as suas compras dos últimos três meses</strong> no Mercado Livre e some o que você pagou de frete em produtos de R$ 19 ou mais. Divida por três. Se a média mensal fica abaixo de R$ 12,90, o frete sozinho não paga o Essencial.</li>
<li><strong>Olhe o carrinho de hoje.</strong> Nos produtos que você pretende comprar, veja se o anúncio já mostra frete grátis sem a assinatura e se tem a etiqueta Meli+. O que já é grátis não entra na conta.</li>
<li><strong>Some o cashback só se você usa o cartão de crédito Mercado Pago</strong>, lembrando do teto de R$ 15 por mês e de que ele vem em Meli Dólar.</li>
<li><strong>No Total e no Mega, compare com o que você já paga de streaming.</strong> Se você já assina o Disney+ e ia continuar assinando, a comparação certa é o preço do plano contra o Essencial mais a sua assinatura atual. A página do Disney+ mostra o valor do dia; não repetimos aqui porque muda.</li>
</ol>
<p>Dois perfis ajudam a visualizar. Quem compra toda semana itens baratos com envio rápido (ração, produto de limpeza, acessório de celular) tende a recuperar a mensalidade no frete. Quem faz uma compra grande a cada dois ou três meses provavelmente já tem frete grátis nela, com ou sem assinatura, e paga a mensalidade nos meses em que não compra nada. Se a maior parte das suas compras é em outra loja, a conta muda: veja <a href="/blog/amazon-prime-vale-a-pena">Amazon Prime vale a pena?</a> e <a href="/blog/shopeevip-vale-a-pena">ShopeeVIP vale a pena?</a></p>
<p>Nas ofertas do Mercado Livre que saem no grupo do Tem Descontos, o preço é o da página da loja, conferido antes de a oferta ser postada, e a chamada só fala de frete quando a informação vem da própria loja. Como o frete do Meli+ depende de assinatura, do CEP e do produto, o valor final para você é sempre o do carrinho. As outras conferências estão no guia <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a>. E um aviso de transparência: somos afiliados do Mercado Livre nas ofertas de produto, mas este post não tem link de afiliado para a assinatura.</p>

<h2>Como é a cobrança e o que acontece com teste grátis?</h2>
<p>Três pontos dos termos merecem atenção antes de clicar em "assinar":</p>
<ul>
<li><strong>Renovação automática.</strong> As assinaturas "são mensais e renovadas automaticamente, a cada 30 dias", até você cancelar.</li>
<li><strong>Cobrança em outro meio de pagamento.</strong> Se o pagamento falhar no meio principal, você autoriza a cobrança no meio alternativo, em qualquer outro meio vinculado ao Mercado Pago ou no saldo da sua conta Mercado Pago. Quem assina pagando com Pix tem outro meio de pagamento atribuído automaticamente para as mensalidades seguintes.</li>
<li><strong>Período grátis ou com desconto.</strong> O Mercado Livre pode oferecer campanhas por tempo determinado. Para ativar, é preciso cadastrar um meio de pagamento, "que será usado para pagamento da mensalidade pelo preço regular vigente após o encerramento" da campanha. Se você só quer testar, anote a data em que a campanha termina.</li>
</ul>
<p>Os termos também dizem que o Mercado Livre pode alterar preços e benefícios, publicando as novas condições com 10 dias corridos de antecedência. Por isso este post traz a data da consulta em cada valor.</p>

<h2>Como cancelar o Meli+ e o que acontece depois?</h2>
<p>O cancelamento é livre. Os termos dizem que a pessoa "pode cancelar as Assinaturas a qualquer momento, sem custo", e a central de ajuda completa: "Ao cancelar uma assinatura, você continua tendo acesso até o período já pago." A gestão fica na área de assinaturas da sua conta, que os termos chamam de Administrador de Assinaturas. Não descrevemos tela por tela porque a página de ajuda que consultamos não traz o passo a passo e o caminho muda com o aplicativo.</p>
<p>O que você não recebe, pelos termos, é dinheiro de volta pelo mês em andamento: "não haverá nenhum reembolso ou pagamento proporcional às Assinaturas canceladas após o início de qualquer ciclo de faturamento".</p>
<p>Aqui cabe uma observação. O Código de Defesa do Consumidor (Lei 8.078/1990), no art. 49, diz:</p>
<p>"O consumidor pode desistir do contrato, no prazo de 7 dias a contar de sua assinatura ou do ato de recebimento do produto ou serviço, sempre que a contratação de fornecimento de produtos e serviços ocorrer fora do estabelecimento comercial, especialmente por telefone ou a domicílio."</p>
<p>O artigo fala em produtos e serviços. Na nossa leitura, isso inclui uma assinatura contratada pela internet: quem assinou e se arrependeu nos primeiros 7 dias pode pedir o cancelamento com a devolução do que pagou, citando o artigo e o seu parágrafo único, que manda devolver os valores pagos durante o prazo de reflexão. Os termos do Meli+ que lemos não tratam desse prazo, então, se o pedido for recusado, o caminho é o atendimento do Mercado Livre e, sem solução, o Procon ou o consumidor.gov.br.</p>
<p>Quem cancela o Mega deve conferir também os streamings: os termos avisam que, depois do cancelamento, o provedor "poderá reativar a assinatura individual" que estava pausada, e essa cobrança volta a ser tratada direto com ele.</p>

<h2>Resumo para decidir</h2>
<ul>
<li>Essencial a R$ 12,90 por mês em 17 de dezembro de 2026: R$ 154,80 por ano.</li>
<li>Frete grátis só em produtos com a etiqueta Meli+, a partir de R$ 19, com teto de R$ 15 por envio; fora Supermercado e Compras Internacionais.</li>
<li>Cashback de até 3% só com o cartão de crédito Mercado Pago, em Meli Dólar, com teto de R$ 5 por compra e R$ 15 por mês.</li>
<li>Faça a conta com as suas compras dos últimos três meses antes de assinar.</li>
<li>Cancelamento a qualquer momento, sem reembolso proporcional; anote a data se entrar por campanha grátis.</li>
</ul>`,
  },
  {
    slug: "como-reclamar-de-compra-online",
    titulo: "Como reclamar de compra online: loja, consumidor.gov.br, Procon e Juizado",
    metaTitle: "Como reclamar de compra online: consumidor.gov.br e Procon",
    metaDescription: "A loja online tem até 5 dias para responder e, no consumidor.gov.br, a empresa tem até 10. Veja a ordem certa: loja, consumidor.gov.br, Procon e Juizado.",
    resumo: "A loja não resolveu? Veja a ordem que funciona para reclamar de uma compra online, o prazo de resposta em cada canal e quando dá para ir ao Juizado sem advogado.",
    resumoRapido: [
      "Comece pela loja, por escrito: o Decreto 7.962/2013 dá até 5 dias para ela responder à sua reclamação.",
      "No consumidor.gov.br, serviço público e gratuito, a empresa cadastrada tem até 10 dias para responder e você tem até 20 dias para avaliar.",
      "O Procon é do seu estado ou da sua cidade; no Procon-SP, a reclamação a distância é registrada em até 15 dias do recebimento.",
      "No Juizado Especial Cível não há custas em primeiro grau e, em causa de até 20 salários mínimos, o advogado não é obrigatório (Lei 9.099/1995)."
    ],
    dataPublicacao: "2026-12-21",
    conferidoEm: "dezembro de 2026",
    tags: ["como reclamar de compra online", "consumidor.gov.br como funciona", "onde reclamar de loja online", "reclamar no procon compra online", "juizado especial sem advogado", "prazo de resposta consumidor.gov.br"],
    servico: "grupo-de-ofertas-no-whatsapp-e-seguro",
    categoria: "seus-direitos",
    imagem: "/blog/como-reclamar-de-compra-online.webp",
    faq: [
      { q: "Onde reclamar de uma compra online que a loja não resolveu?", a: "Depois da loja, o caminho seguinte é o consumidor.gov.br, se a empresa estiver cadastrada: ela tem até 10 dias para responder. Sem solução, ou se a empresa não participa, procure o Procon do seu estado ou da sua cidade e, por último, o Juizado Especial Cível." },
      { q: "Quanto tempo a loja online tem para responder a uma reclamação?", a: "Até 5 dias. O Decreto 7.962/2013, que regulamenta o comércio eletrônico, manda a loja manter atendimento em meio eletrônico e encaminhar a resposta ao consumidor em até cinco dias (art. 4º, parágrafo único)." },
      { q: "O consumidor.gov.br é pago? Dá para reclamar de qualquer empresa?", a: "É um serviço público e gratuito, mas só recebe reclamação contra empresa cadastrada, porque a adesão é voluntária. Para registrar, é preciso ter conta gov.br de nível prata ou ouro." },
      { q: "Qual a diferença entre o consumidor.gov.br e o Procon?", a: "No consumidor.gov.br você fala direto com a empresa, pela internet, sem o poder público intermediar o seu caso. O Procon é o órgão de defesa do consumidor do estado ou do município. O consumidor.gov.br não substitui o Procon, segundo o próprio site." },
      { q: "Preciso de advogado para entrar no Juizado Especial Cível?", a: "Em causa de até 20 salários mínimos, não: a Lei 9.099/1995 (art. 9º) diz que as partes comparecem pessoalmente e podem, se quiserem, ser assistidas por advogado. Acima disso, até o teto de 40 salários mínimos, o advogado é obrigatório, e também para recorrer da sentença." },
    ],
    fontes: [
      { nome: "Decreto 7.962/2013, comércio eletrônico, art. 4º (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm" },
      { nome: "consumidor.gov.br: Conheça o Consumidor.gov.br, perguntas 1 a 15 (consulta em 21/12/2026)", url: "https://www.consumidor.gov.br/pages/conteudo/publico/1" },
      { nome: "consumidor.gov.br: Empresas Participantes (consulta em 21/12/2026)", url: "https://www.consumidor.gov.br/pages/principal/empresas-participantes" },
      { nome: "Decreto 8.573/2015, dispõe sobre o Consumidor.gov.br (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/decreto/d8573.htm" },
      { nome: "Procon-SP: Espaço Consumidor, canais de atendimento (consulta em 21/12/2026)", url: "https://www.procon.sp.gov.br/espaco-consumidor/" },
      { nome: "Lei 9.099/1995, Juizados Especiais Cíveis, arts. 3º, 9º, 14, 41, 51 e 54 (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l9099.htm" },
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, arts. 18, 26, 35, 49 e 101, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
    ],
    conteudo: `<p>Vários textos deste blog terminam do mesmo jeito: "sem solução, reclame no consumidor.gov.br ou no Procon". E fica a pergunta: tá, mas como? Custa alguma coisa? Precisa de advogado? Qual dos dois vem primeiro? <strong>A ordem que funciona é esta: primeiro a loja, por escrito, que tem até 5 dias para responder pelo decreto do comércio eletrônico; depois o consumidor.gov.br, onde a empresa cadastrada tem até 10 dias; depois o Procon do seu estado ou da sua cidade; e, por último, o Juizado Especial Cível, que não cobra custas em primeiro grau e dispensa advogado em causa de até 20 salários mínimos.</strong> Abaixo, o que cada canal faz, o prazo de cada um e o que levar para não ter de começar de novo.</p>

<h2>Qual é a ordem certa para reclamar de uma compra online?</h2>
<p>Do canal mais simples para o mais formal. Cada degrau deixa uma prova que serve no seguinte:</p>
<table>
<thead><tr><th>Degrau</th><th>Quem responde</th><th>Prazo</th><th>O detalhe que pouca gente sabe</th></tr></thead>
<tbody>
<tr><td>1. Loja (chat, e-mail ou a página do pedido)</td><td>A própria loja</td><td>Até 5 dias para responder (Decreto 7.962/2013, art. 4º)</td><td>Ela também tem de confirmar na hora que recebeu a sua reclamação, pelo mesmo meio que você usou</td></tr>
<tr><td>2. consumidor.gov.br</td><td>A empresa, se estiver cadastrada</td><td>Até 10 dias para a empresa; depois, até 20 dias para você avaliar</td><td>É serviço público e gratuito, feito todo pela internet</td></tr>
<tr><td>3. Procon</td><td>O órgão do seu estado ou da sua cidade</td><td>Varia. No Procon-SP, a reclamação a distância é registrada em até 15 dias do recebimento</td><td>Em geral, cada Procon atende quem mora na área dele</td></tr>
<tr><td>4. Juizado Especial Cível</td><td>Conciliador e juiz</td><td>Varia de juizado para juizado</td><td>Sem custas em primeiro grau; até 20 salários mínimos, sem advogado obrigatório</td></tr>
</tbody>
</table>
<p>Usar um canal não fecha os outros. O próprio consumidor.gov.br avisa que o serviço "não substitui" os órgãos de defesa do consumidor e que, sem acordo ali, você pode procurar Procon, Defensoria Pública ou Juizado.</p>

<h2>Por que começar pela loja, e por escrito?</h2>
<p>Porque a loja online é obrigada a ter atendimento e a responder. O Decreto 7.962/2013 manda o fornecedor "manter serviço adequado e eficaz de atendimento em meio eletrônico, que possibilite ao consumidor a resolução de demandas referentes a informação, dúvida, reclamação, suspensão ou cancelamento do contrato". E o parágrafo único do mesmo art. 4º dá o prazo: a resposta "será encaminhada em até cinco dias ao consumidor".</p>
<p>O "por escrito" tem um motivo que está no Código de Defesa do Consumidor. Quem recebe produto com defeito tem 30 dias (produto não durável) ou 90 dias (durável) para reclamar, e o art. 26, § 2º, diz que esse prazo fica parado com "a reclamação comprovadamente formulada pelo consumidor perante o fornecedor de produtos e serviços até a resposta negativa correspondente, que deve ser transmitida de forma inequívoca". Leia de novo a palavra "comprovadamente": ligação sem protocolo não prova nada. Chat, e-mail e a mensagem dentro do pedido provam.</p>
<p>Em marketplace, reclame dentro do pedido, pelo caminho da própria plataforma, antes de qualquer outro canal: é isso que abre a <a href="/blog/compra-garantida-mercado-livre">Compra Garantida do Mercado Livre</a> e a <a href="/blog/garantia-de-a-a-z-amazon">Garantia de A a Z da Amazon</a>.</p>

<h2>Como funciona o consumidor.gov.br?</h2>
<p>É um site do governo federal, regulado pelo Decreto 8.573/2015, em que você fala direto com a empresa. O passo a passo, segundo a página oficial:</p>
<ol>
<li><strong>Veja se a empresa está cadastrada.</strong> A adesão das empresas é voluntária; sem cadastro, não dá para reclamar dela ali.</li>
<li><strong>Entre com a sua conta gov.br.</strong> O site pede conta de nível prata ou ouro para registrar e acompanhar a reclamação.</li>
<li><strong>Registre o relato e o que você quer.</strong> A empresa tem até 10 dias para analisar e responder, e pode pedir informação complementar nesse período.</li>
<li><strong>Avalie a resposta.</strong> Você tem até 20 dias para dizer se a reclamação foi Resolvida ou Não Resolvida e dar uma nota de 1 a 5. Depois disso ela é finalizada e não dá mais para mexer.</li>
</ol>
<p>Consultamos a <a href="https://www.consumidor.gov.br/pages/principal/empresas-participantes" target="_blank" rel="noopener">lista de empresas participantes</a> em 21 de dezembro de 2026: Amazon.com.br, Mercado Livre, Shopee Brasil e Magazine Luiza (loja online) estavam cadastradas. A lista muda, então confira antes de escrever.</p>
<p>Duas observações honestas. A primeira: o site não obriga a empresa a resolver. Nas palavras da própria página, "de forma individual, não está prevista nenhuma medida ou sanção direta à empresa que não resolver a reclamação do consumidor". O que pesa é a vitrine: os índices de solução e as notas de cada empresa ficam públicos. A segunda: o texto do seu relato, a resposta da empresa e o seu comentário final também ficam públicos. Os seus dados pessoais e os anexos, não. Por isso, não escreva CPF, endereço ou telefone no corpo do relato.</p>

<h2>Quando procurar o Procon?</h2>
<p>Quando a empresa não está no consumidor.gov.br, quando ela respondeu e não resolveu, ou quando você prefere ser atendido por um órgão público. O ponto que confunde é que não existe um Procon único: ele é estadual ou municipal, e em geral cada um atende a sua área. O <a href="https://www.procon.sp.gov.br/espaco-consumidor/" target="_blank" rel="noopener">Procon-SP</a>, por exemplo, informa que atende os consumidores que moram no estado de São Paulo e que quem mora em outro estado "deverá recorrer ao órgão de defesa do consumidor do seu Estado".</p>
<p>Também em São Paulo, o canal eletrônico recebe reclamação 24 horas por dia, nos 7 dias da semana, e a página informa que as reclamações são registradas em até 15 dias, contados do recebimento; a mesma página avisa que, para o registro da reclamação, a documentação do problema precisa estar impressa. No seu estado, o canal, os documentos pedidos e o prazo variam: procure o site do Procon estadual ou da prefeitura. Leve o que a loja respondeu e, se usou, o número da reclamação no consumidor.gov.br.</p>

<h2>Juizado Especial Cível: custa? Precisa de advogado?</h2>
<p>É o que muita gente chama de "pequenas causas", regulado pela Lei 9.099/1995. Ele julga causas de até 40 salários mínimos (art. 3º). Sobre o advogado, o art. 9º diz: "Nas causas de valor até vinte salários mínimos, as partes comparecerão pessoalmente, podendo ser assistidas por advogado; nas de valor superior, a assistência é obrigatória." Sobre o custo, o art. 54: "O acesso ao Juizado Especial independerá, em primeiro grau de jurisdição, do pagamento de custas, taxas ou despesas."</p>
<p>O pedido é simples. Pelo art. 14, ele pode ser escrito ou oral, feito na Secretaria do Juizado, com o nome e o endereço das partes, os fatos de forma resumida e o que você pede, com o valor. E você não precisa viajar até a cidade da loja: o art. 101 do CDC diz que a ação contra o fornecedor "pode ser proposta no domicílio do autor". O jeito de dar entrada, no balcão ou pela internet, muda de tribunal para tribunal; veja no site do Tribunal de Justiça do seu estado.</p>
<p>As observações honestas aqui são quatro:</p>
<ul>
<li><strong>Recorrer não é de graça nem sem advogado.</strong> Para recorrer da sentença, o advogado é obrigatório (art. 41, § 2º), e o recurso paga as despesas do processo, inclusive as dispensadas no começo, salvo para quem tem assistência judiciária gratuita (art. 54, parágrafo único).</li>
<li><strong>Faltou à audiência, perdeu a viagem.</strong> Se o autor não comparece a qualquer audiência, o processo é extinto (art. 51, I).</li>
<li><strong>A empresa costuma ir com advogado.</strong> Nesse caso, o art. 9º, § 1º, prevê que você pode pedir a assistência judiciária do próprio Juizado, onde a lei local tiver criado esse serviço.</li>
<li><strong>Acima do teto, o resto fica para trás.</strong> Escolher o Juizado significa abrir mão do que passar de 40 salários mínimos, a não ser que haja acordo (art. 3º, § 3º).</li>
</ul>

<h2>O que juntar antes de reclamar?</h2>
<p>O mesmo pacote serve nos quatro degraus. Monte uma vez só:</p>
<ol>
<li>Número do pedido e comprovante de pagamento.</li>
<li>Print do anúncio, com preço, prazo de entrega e data.</li>
<li>A conversa com a loja, com data e protocolo.</li>
<li>Foto ou vídeo do produto e da embalagem, se o problema for defeito ou item errado.</li>
<li>Uma frase dizendo exatamente o que você quer: o dinheiro de volta, a troca ou a entrega.</li>
</ol>
<p>Essa última frase fica mais forte com o artigo certo do CDC. Cada problema tem um post próprio aqui, com o passo a passo:</p>
<table>
<thead><tr><th>O que aconteceu</th><th>Artigo do CDC</th><th>Onde está o passo a passo</th></tr></thead>
<tbody>
<tr><td>Desisti da compra em até 7 dias do recebimento</td><td>Art. 49</td><td><a href="/blog/direito-de-arrependimento-compra-online">Direito de arrependimento</a></td></tr>
<tr><td>O produto veio com defeito</td><td>Arts. 18 e 26</td><td><a href="/blog/produto-com-defeito-comprado-online">Produto com defeito comprado online</a></td></tr>
<tr><td>O pedido não chegou</td><td>Art. 35</td><td><a href="/blog/compra-online-nao-chegou-o-que-fazer">Compra online não chegou</a></td></tr>
<tr><td>A loja cancelou a venda ou não cumpriu o preço</td><td>Art. 35</td><td><a href="/blog/loja-cancelou-compra-preco-errado">Loja cancelou a compra</a></td></tr>
<tr><td>Cancelei e o dinheiro não voltou</td><td>Arts. 18, 35 e 49</td><td><a href="/blog/estorno-de-compra-prazo-para-o-dinheiro-voltar">Prazo do estorno</a></td></tr>
</tbody>
</table>

<h2>E quando a oferta veio do grupo do Tem Descontos?</h2>
<p>A compra acontece na loja, com as proteções dela, então a reclamação é contra a loja, pelos mesmos quatro degraus. O que fazemos é diminuir a chance de você precisar deles: o link das nossas ofertas vai sempre para a loja oficial (Amazon, Mercado Livre, Shopee ou Magalu), nunca para site intermediário; o preço é conferido na página da loja antes do envio; e produto da Shopee só sai com nota 4,5 ou mais e pelo menos 50 vendas. As quatro lojas estavam na lista do consumidor.gov.br na consulta de 21 de dezembro de 2026.</p>
<p>Um aviso que vale para qualquer grupo: nós não pedimos dado pessoal, Pix ou código no privado. Se alguém pedir em nosso nome, é golpe, e o que fazer está no guia <a href="/guias/grupo-de-ofertas-no-whatsapp-e-seguro">grupo de ofertas no WhatsApp é seguro?</a>.</p>

<h2>Resumo para não esquecer</h2>
<ul>
<li>Loja primeiro, por escrito: até 5 dias para responder (Decreto 7.962/2013).</li>
<li>consumidor.gov.br: gratuito, só para empresa cadastrada, até 10 dias para a resposta.</li>
<li>Procon: o do seu estado ou da sua cidade; prazo e canal variam.</li>
<li>Juizado Especial Cível: sem custas em primeiro grau, sem advogado obrigatório até 20 salários mínimos, no foro do seu domicílio.</li>
<li>Guarde pedido, prints e protocolos desde o primeiro dia.</li>
</ul>`,
  },
  {
    slug: "ssd-para-ps5-qual-comprar",
    titulo: "SSD para PS5: qual serve, se precisa de dissipador e que capacidade comprar",
    metaTitle: "SSD para PS5: qual serve e se precisa de dissipador",
    metaDescription: "O PS5 aceita SSD M.2 NVMe PCIe 4.0 de 250 GB a 8 TB, sempre com dissipador. Veja as medidas da Sony, os modelos que servem e os populares que não servem.",
    resumo: "O que a Sony exige de um SSD para o PS5, quais dos mais vendidos do Mercado Livre atendem, como resolver o dissipador e quais SSDs populares não servem no console.",
    resumoRapido: [
      "Serve no PS5 o SSD M.2 NVMe PCIe 4.0 x4 (chave M), de 250 GB a 8 TB, segundo a Sony. A leitura recomendada é de 5.500 MB/s ou mais.",
      "Dissipador é obrigatório: a Sony manda não usar SSD M.2 sem ele. Pode vir colado no SSD ou ser comprado à parte, com o conjunto em até 25 mm de largura e 11,25 mm de espessura.",
      "SSD SATA não serve, nem no formato M.2. É o caso do Kingston A400, que aparece três vezes entre os 20 mais vendidos de HDs e SSDs do Mercado Livre.",
      "Dos SSDs mais vendidos que conferimos na ficha do fabricante, atendem à tabela da Sony o Kingston NV3 de 1, 2 e 4 TB e o Samsung 990 PRO de 1 TB, todos com dissipador à parte. O NV3 usa HMB, recurso que o PS5 não suporta, e pode ficar mais lento que o anunciado; o 990 PRO tem memória própria."
    ],
    dataPublicacao: "2026-12-23",
    conferidoEm: "dezembro de 2026",
    tags: ["ssd para ps5", "qual ssd serve no ps5", "ssd compatível com ps5", "ssd para ps5 precisa de dissipador", "ps5 aceita qualquer ssd m.2", "ps5 slim aceita ssd", "tamanho máximo de ssd no ps5"],
    servico: "como-saber-se-a-promocao-e-verdadeira",
    categoria: "ofertas-e-cupons",
    imagem: "/blog/ssd-para-ps5-qual-comprar.webp",
    faq: [
      { q: "PS5 aceita qualquer SSD M.2?", a: "O PS5 não aceita qualquer SSD M.2: a Sony pede SSD M.2 NVMe com interface PCIe Gen4 x4 e chave M, de 250 GB a 8 TB, nos tamanhos 2230, 2242, 2260, 2280 ou 22110, com dissipador. SSD M.2 do tipo SATA não é compatível. E a própria Sony avisa que não garante o funcionamento de todo modelo que atende à lista." },
      { q: "SSD para PS5 precisa de dissipador?", a: "Precisa. A Sony escreve para não usar um SSD M.2 sem um mecanismo de dissipação de calor. Ele pode vir integrado ao SSD ou ser comprado separado. Com o dissipador montado, o conjunto pode ter até 25 mm de largura e 11,25 mm de espessura, sendo até 8 mm acima da placa e até 2,45 mm abaixo." },
      { q: "PS5 Slim aceita SSD?", a: "Aceita. A página da Sony traz o passo a passo de instalação para o grupo de modelos CFI-2000, que é o PS5 slim, e também para o CFI-1000. O mesmo passo a passo do slim vale para o grupo CFI-7000, que a Sony chama de Pro. O PS5 Edição Digital também aceita. A tabela de requisitos do SSD é a mesma para todos." },
      { q: "Qual o tamanho máximo de SSD no PS5?", a: "Em capacidade, 8 TB; o mínimo é 250 GB, segundo a Sony. Em medida, o SSD pode ter até 110 mm de comprimento (formato 22110). O 2280, formato dos modelos deste post, tem 80 mm e cabe." },
      { q: "O Kingston NV3 serve no PS5?", a: "Pela ficha da Kingston, o NV3 de 1, 2 ou 4 TB atende ao que a Sony pede: M.2 2280, NVMe PCIe 4.0 x4 e leitura de até 6.000 MB/s. Falta o dissipador, que é comprado à parte. O de 500 GB lê até 5.000 MB/s, abaixo dos 5.500 recomendados. A Kingston não cita o PS5 na ficha. O ponto fraco: ele não tem memória DRAM e usa HMB, recurso que o PS5 não suporta, e por isso pode ficar mais lento que o anunciado, segundo o aviso da Sony." }
    ],
    fontes: [
      { nome: "PlayStation Brasil: como adicionar um SSD M.2 a um console PS5, requisitos, instalação e perguntas frequentes (consultada em 23/12/2026)", url: "https://www.playstation.com/pt-br/support/hardware/ps5-install-m2-ssd/" },
      { nome: "PlayStation Brasil: página do PS5, modelos com disco (1 TB) e Edição Digital (825 GB), grupo CFI-2000 slim (consultada em 23/12/2026)", url: "https://www.playstation.com/pt-br/ps5/" },
      { nome: "PlayStation Brasil: página do PS5 Pro, 2 TB de armazenamento (consultada em 23/12/2026)", url: "https://www.playstation.com/pt-br/ps5/ps5-pro/" },
      { nome: "Kingston: ficha técnica do SSD NV3 (PDF, consultada em 23/12/2026)", url: "https://www.kingston.com/datasheets/SNV3S_br.pdf" },
      { nome: "Canaltech: review do SSD Kingston NV3, modelo sem DRAM que usa HMB (consultada em 23/12/2026)", url: "https://canaltech.com.br/hardware/review-ssd-kingston-nv3/" },
      { nome: "Samsung: ficha técnica do SSD 990 PRO (PDF em inglês, consultada em 23/12/2026)", url: "https://download.semiconductor.samsung.com/resources/data-sheet/samsung_nvme_ssd_990_pro_datasheet_rev.2.0.pdf" },
      { nome: "Samsung: ficha técnica do SSD 990 PRO com dissipador (PDF em inglês, consultada em 23/12/2026)", url: "https://download.semiconductor.samsung.com/resources/data-sheet/samsung_nvme_ssd_990_pro_with_heatsink_datasheet_rev.3.0.pdf" },
      { nome: "Jonsbo: dissipador M.2-3, medidas e SSD compatível (em inglês, consultada em 23/12/2026)", url: "https://www.jonsbo.com/en/products/M.23Gray.html" },
      { nome: "Kingston: ficha técnica do SSD A400, SATA (PDF, consultada em 23/12/2026)", url: "https://www.kingston.com/datasheets/SA400_br.pdf" },
      { nome: "Western Digital: ficha do SSD WD Green SN350, PCIe Gen3 (PDF em inglês, consultada em 23/12/2026)", url: "https://documents.sandisk.com/content/dam/asset-library/en_us/assets/public/western-digital/product/internal-drives/wd-green-ssd/product-brief-wd-green-sn350-nvme-ssd.pdf" },
      { nome: "Rockstar Games Newswire: GTA VI pede até 212 GB no pré-download (3/11/2026)", url: "https://www.rockstargames.com/newswire/article/k4ak9okk485712/grand-theft-auto-vi-pre-load-begins-on-november-10" },
      { nome: "Mercado Livre: mais vendidos em HDs e SSDs (ranking consultado em 23/12/2026, 11h24; a lista só da marca Kingston, lida às 11h26, é o mesmo ranking com o filtro de marca)", url: "https://www.mercadolivre.com.br/mais-vendidos/MLB1672" },
      { nome: "Mercado Livre: mais vendidos em HDs e SSDs de Componentes para PC (ranking consultado em 23/12/2026, 11h25)", url: "https://www.mercadolivre.com.br/mais-vendidos/MLB430802" },
      { nome: "Mercado Livre: mais vendidos em Dissipadores (ranking consultado em 23/12/2026, 11h28)", url: "https://www.mercadolivre.com.br/mais-vendidos/MLB270348" }
    ],
    ordemProdutos: "Os produtos estão separados em SSD e dissipador, não pela comissão.",
    produtos: [
      {
        grupo: "ssd",
        nome: "SSD Kingston NV3 1 TB (SNV3S/1000G)",
        loja: "Mercado Livre",
        foto: "/blog/produtos/ssd-kingston-nv3-1tb.webp",
        link: "https://temdescontos.com.br/3vwn9",
        posicao: "1º em HDs e SSDs",
        destaques: [
          "M.2 2280, NVMe PCIe 4.0 x4: a interface que a Sony pede",
          "Leitura de até 6.000 MB/s e gravação de até 4.000 MB/s, segundo a Kingston",
          "22 x 80 x 2,3 mm, com componentes de um lado só",
          "Garantia limitada de 5 anos na ficha atual da Kingston, com limite de 320 TB gravados"
        ],
        paraQuem: "quem tem o PS5 cheio e quer espaço para mais alguns jogos grandes sem passar de 1 TB.",
        atencao: "vem sem dissipador, e a Sony exige um. Não tem memória DRAM e usa HMB, recurso que o PS5 não suporta: a Sony avisa que SSD assim pode ficar mais lento que o esperado. A ficha da Kingston não cita o PS5. A embalagem da foto traz selo de 3 anos de garantia e a ficha atual fala em 5: pergunte ao vendedor qual vale."
      },
      {
        grupo: "ssd",
        nome: "SSD Kingston NV3 2 TB (SNV3S/2000G)",
        loja: "Mercado Livre",
        foto: "/blog/produtos/ssd-kingston-nv3-2tb.webp",
        link: "https://temdescontos.com.br/h72m4",
        posicao: "10º entre os Kingston",
        destaques: [
          "Mesmo formato do de 1 TB: M.2 2280, NVMe PCIe 4.0 x4",
          "Leitura de até 6.000 MB/s e gravação de até 5.000 MB/s, segundo a Kingston",
          "Garantia limitada de 5 anos na ficha atual da Kingston, com limite de 640 TB gravados"
        ],
        paraQuem: "quem mantém vários jogos grandes instalados e não quer ficar apagando e baixando de novo.",
        atencao: "também vem sem dissipador e usa HMB, que o PS5 não suporta: pode ficar mais lento que o anunciado. No anúncio, confira se a opção marcada é a de 2 TB antes de pagar. A ficha atual fala em 5 anos de garantia, mas o NV3 já foi vendido com 3: pergunte ao vendedor qual vale."
      },
      {
        grupo: "ssd",
        nome: "SSD Kingston NV3 4 TB (SNV3S/4000G)",
        loja: "Mercado Livre",
        foto: "/blog/produtos/ssd-kingston-nv3-4tb.webp",
        link: "https://temdescontos.com.br/32s6d",
        posicao: "20º entre os Kingston",
        destaques: [
          "Metade do limite de 8 TB que a Sony aceita",
          "Leitura de até 6.000 MB/s e gravação de até 5.000 MB/s, segundo a Kingston",
          "Garantia limitada de 5 anos na ficha atual da Kingston, com limite de 1.280 TB gravados"
        ],
        paraQuem: "quem divide o console com a família ou tem biblioteca digital grande.",
        atencao: "é capacidade demais para quem joga dois ou três títulos por vez. Também precisa de dissipador à parte e usa HMB, que o PS5 não suporta. A ficha atual fala em 5 anos de garantia, mas o NV3 já foi vendido com 3: pergunte ao vendedor qual vale."
      },
      {
        grupo: "ssd",
        nome: "SSD Samsung 990 PRO 1 TB (MZ-V9P1T0B/AM)",
        loja: "Mercado Livre",
        foto: "/blog/produtos/ssd-samsung-990-pro-1tb.webp",
        link: "https://temdescontos.com.br/ganwf",
        posicao: "9º em SSDs para PC",
        destaques: [
          "A ficha da Samsung cita o PlayStation 5 entre os usos do produto",
          "Leitura de até 7.450 MB/s e gravação de até 6.900 MB/s, segundo a Samsung",
          "Memória DRAM própria de 1 GB, segundo a Samsung",
          "Garantia de 5 anos ou 600 TB gravados"
        ],
        paraQuem: "quem quer um SSD com o PS5 escrito na ficha do fabricante, memória própria e folga na velocidade recomendada.",
        atencao: "este código (MZ-V9P1T0B) é o da versão sem dissipador. A Samsung vende outra, com dissipador de fábrica, de código MZ-V9P1T0CW ou GW: compare o código do anúncio."
      },
      {
        grupo: "dissipador",
        nome: "Dissipador Jonsbo M.2-3 para SSD M.2 2280",
        loja: "Mercado Livre",
        foto: "/blog/produtos/dissipador-jonsbo-m2-3.webp",
        link: "https://temdescontos.com.br/nnvfk",
        posicao: "2º em Dissipadores",
        destaques: [
          "Feito para SSD M.2 2280, o formato dos quatro modelos acima",
          "73 x 24,4 x 9,6 mm, segundo a Jonsbo: cabe na largura e na espessura total que a Sony aceita; falta confirmar a divisão acima e abaixo da placa",
          "Base e tampa: o SSD fica no meio, com almofada térmica"
        ],
        paraQuem: "quem comprou SSD 2280 sem dissipador e topa montar a peça em casa.",
        atencao: "a Jonsbo não cita o PS5 e não informa quanto da peça fica acima e abaixo da placa (a Sony limita a 8 mm e 2,45 mm). A largura também passa perto do limite. Confirme com o vendedor que serve no PS5 antes de pagar. Vêm duas almofadas térmicas: a branca, de 1 mm, é a indicada para SSD de um lado só, como o NV3, segundo o manual da Jonsbo. Para não ter essa dúvida, prefira um SSD com dissipador de fábrica que cite o PS5."
      }
    ],
    conteudo: `<p>A busca por "SSD" no Mercado Livre mostra SSD de notebook, HD de câmera de segurança e disco externo na mesma lista. Encher o carrinho pelo mais vendido, sem ler a ficha, é o jeito mais fácil de comprar um que nem encaixa no console. <strong>No PS5 serve SSD M.2 NVMe PCIe 4.0 x4, de 250 GB a 8 TB, e sempre com dissipador: sem ele, a Sony manda não usar.</strong> Abaixo estão as medidas oficiais, os modelos do ranking que atendem e os populares que ficam de fora.</p>
<p>Como engenheiro, prefiro começar pela conta e pela ficha. Os requisitos são os da página de suporte da PlayStation, e os números de cada SSD são os do fabricante, não os do anúncio. Os produtos saíram do ranking oficial de mais vendidos do Mercado Livre em 23/12/2026. Não testamos nenhum deles em um PS5: o que fizemos foi comparar ficha com requisito. E não há preço escrito aqui, porque ele muda; o botão de cada produto abre o preço de hoje.</p>

<h2>Qual SSD serve no PS5?</h2>
<p>A Sony publica uma lista curta. O SSD tem de cumprir todas as linhas, não só a do formato:</p>
<table>
<thead><tr><th>Requisito</th><th>O que a Sony pede</th><th>Como aparece no anúncio</th></tr></thead>
<tbody>
<tr><td>Interface</td><td>PCIe Gen4 x4, M.2 NVMe, chave M</td><td>"NVMe PCIe 4.0" ou "Gen 4"</td></tr>
<tr><td>Capacidade</td><td>De 250 GB a 8 TB</td><td>500 GB, 1 TB, 2 TB, 4 TB</td></tr>
<tr><td>Formato</td><td>2230, 2242, 2260, 2280 ou 22110</td><td>"M.2 2280" (22 mm por 80 mm)</td></tr>
<tr><td>Velocidade de leitura</td><td>5.500 MB/s ou mais (recomendado)</td><td>"Leitura até 6.000 MB/s"</td></tr>
<tr><td>Largura com dissipador</td><td>Até 25 mm</td><td>Procure na ficha do fabricante</td></tr>
<tr><td>Espessura com dissipador</td><td>Até 11,25 mm: até 8 mm acima da placa e até 2,45 mm abaixo</td><td>Procure na ficha do fabricante</td></tr>
</tbody>
</table>
<p>Fonte: PlayStation Brasil, página "Como adicionar um SSD M.2 a um console PS5", consultada em 23 de dezembro de 2026.</p>
<p>Repare na palavra "recomendado" na linha da velocidade. Os outros itens são requisito; os 5.500 MB/s são recomendação. E a Sony faz duas ressalvas honestas: não garante que todo SSD que atende à lista funcione, e diz que nem todo jogo roda com o mesmo desempenho do SSD interno, mesmo acima dessa velocidade. Se um jogo der problema, a orientação dela é mover o jogo para o armazenamento do console.</p>

<h2>SSD para PS5 precisa de dissipador?</h2>
<p>Precisa. O texto da Sony não deixa margem: "Não use um SSD M.2 sem um mecanismo de dissipação de calor". Há dois caminhos:</p>
<ul>
<li><strong>SSD com dissipador de fábrica.</strong> É o mais simples: você confere uma medida só, a do conjunto. A Samsung, por exemplo, tem o 990 PRO com dissipador, de 80,15 x 25 x 8,88 mm, e cita o PS5 na ficha. Nesse tipo, não coloque outro dissipador por cima: a Sony recomenda não somar.</li>
<li><strong>SSD sem dissipador, com a peça comprada à parte.</strong> A Sony aceita dissipador de um lado ou dos dois lados e diz que o de um lado é mais fácil de encaixar. Aqui a medida que vale é a do SSD já montado.</li>
</ul>
<p>Nos rankings que lemos, nenhum SSD que atende à tabela da Sony vem com dissipador de fábrica. Os poucos anunciados com dissipador são PCIe Gen3 ou da mesma linha de um modelo Gen3, pelo que os anúncios informam, e Gen3 não serve (alguns itens da lista vêm sem ficha e não deu para identificar). Por isso, todos os SSDs abaixo precisam da peça separada. Se você preferir o modelo pronto, procure "com dissipador" ou "heatsink" no título e confira o código no site do fabricante.</p>
<p>Um sinal na hora da montagem: se a tampa do compartimento não fechar direito, é provável que o dissipador passe do tamanho permitido, segundo a Sony. Não force.</p>

<h2>Quais dos mais vendidos servem no PS5?</h2>
<p>Quatro SSDs do ranking atendem à tabela da Sony na conferência com a ficha do fabricante, três deles com uma ressalva sobre a memória, explicada logo abaixo. São poucos, e preferimos dizer isso a completar a lista com modelo que não confirmamos.</p>
<table>
<thead><tr><th>SSD</th><th>Leitura até</th><th>Gravação até</th><th>Memória DRAM própria?</th><th>Fabricante cita o PS5?</th></tr></thead>
<tbody>
<tr><td>Kingston NV3 1 TB</td><td>6.000 MB/s</td><td>4.000 MB/s</td><td>Não (usa HMB)</td><td>Não</td></tr>
<tr><td>Kingston NV3 2 TB</td><td>6.000 MB/s</td><td>5.000 MB/s</td><td>Não (usa HMB)</td><td>Não</td></tr>
<tr><td>Kingston NV3 4 TB</td><td>6.000 MB/s</td><td>5.000 MB/s</td><td>Não (usa HMB)</td><td>Não</td></tr>
<tr><td>Samsung 990 PRO 1 TB</td><td>7.450 MB/s</td><td>6.900 MB/s</td><td>Sim, 1 GB</td><td>Sim</td></tr>
</tbody>
</table>
<p>Fontes: fichas técnicas da Kingston e da Samsung. A ficha da Kingston não trata da memória do NV3: a falta de DRAM e o uso de HMB estão no teste do Canaltech. As velocidades são as máximas de fábrica, não medidas no console. Os quatro são do formato 2280 e medem 22 x 80 x 2,3 mm sem dissipador.</p>
<p>Sobre as posições: o NV3 de 1 TB é o 1º da lista geral de HDs e SSDs. O 990 PRO é o 9º da lista de HDs e SSDs para PC. Os NV3 de 2 TB e de 4 TB aparecem na lista filtrada só com produtos Kingston, em 10º e 20º, e não estão entre os 20 primeiros da lista geral.</p>
<p>A ressalva da memória: alguns SSDs não têm memória DRAM própria e usam parte da memória do aparelho como apoio, recurso chamado HMB. A Sony responde na página dela que o PS5 não suporta HMB e que esses SSDs "podem apresentar um desempenho mais lento do que o esperado". O 990 PRO tem DRAM própria, segundo a Samsung. O NV3 não tem: é um modelo sem DRAM, que usa HMB, como mostra o teste do Canaltech. Ele atende à tabela da Sony, só que é justamente o tipo de SSD desse aviso: no PS5, pode render menos que os 6.000 MB/s da embalagem. Quem quer fugir dessa dúvida tem o 990 PRO.</p>
<!--produtos:ssd-->

<h2>Qual dissipador comprar para o SSD do PS5?</h2>
<p>Se o SSD vier sem dissipador, a regra é medir o conjunto montado: até 25 mm de largura e 11,25 mm de espessura. O modelo abaixo é o 2º do ranking de Dissipadores e o único da lista cujas medidas conseguimos confirmar no site do fabricante. Ele cabe na largura e na espessura total, mas leia o "Atenção": falta uma informação que só o vendedor ou a Jonsbo podem dar.</p>
<!--produtos:dissipador-->
<p>Na dúvida sobre o tamanho, a recomendação da própria Sony é procurar outro produto ou perguntar ao fornecedor ou fabricante. É uma pergunta de uma linha: "com SSD 2280 montado, quantos milímetros ficam acima e abaixo da placa?".</p>
<p>Na montagem, não arranque a etiqueta do SSD para encostar o dissipador: na do NV3 está escrito, em inglês, que a garantia perde a validade se ela for removida.</p>

<h2>Quais SSDs populares não servem no PS5?</h2>
<p>Estes estão entre os 20 mais vendidos de HDs e SSDs e não servem para ampliar o espaço interno do PS5:</p>
<table>
<thead><tr><th>Produto</th><th>Posição</th><th>Por que não</th></tr></thead>
<tbody>
<tr><td>Kingston A400</td><td>11º, 14º e 15º</td><td>É SATA de 2,5 polegadas (100 x 69,9 x 7 mm) e lê até 500 MB/s. Não encaixa no compartimento M.2</td></tr>
<tr><td>WD Green SN350 500 GB</td><td>17º</td><td>É M.2 NVMe e engana pelo formato, mas a interface é PCIe Gen3. A Sony pede Gen4</td></tr>
<tr><td>HD e SSD externos USB</td><td>Várias</td><td>Não entram no compartimento. Guardam jogo de PS5, mas é preciso copiar de volta para jogar, segundo a Sony</td></tr>
</tbody>
</table>
<p>Um caso de limite na mesma lista é o Kingston NV3 de 500 GB, em 6º: ele é Gen4 e atende aos requisitos, mas lê até 5.000 MB/s, abaixo dos 5.500 recomendados pela Sony. Não é proibido; nós preferimos o de 1 TB. A lista também tem um SSD M.2 (o 16º, um Samsung de 512 GB em formato 2242) que não conseguimos conferir no fabricante: para ele vale a mesma tabela da Sony, linha por linha.</p>
<p>A regra que resolve quase tudo: se o anúncio diz "SATA", não é para o PS5. Isso vale até para o SSD no formato M.2, que a Sony cita pelo nome como incompatível.</p>

<h2>Como escolher a capacidade do SSD?</h2>
<p>Pense em quantos jogos grandes você quer manter instalados ao mesmo tempo. O GTA VI serve de régua: a Rockstar informou até 212 GB. Quatro jogos desse tamanho somam 848 GB.</p>
<ul>
<li><strong>250 GB ou 500 GB:</strong> são aceitos, mas um único jogo de 212 GB toma quase todo o de 250 GB, e o de 500 GB leva dois.</li>
<li><strong>1 TB:</strong> cabem quatro jogos do porte do GTA VI. Nos modelos à venda hoje, o PS5 com leitor vem com 1 TB e a Edição Digital com 825 GB (o primeiro PS5, de antes do slim, vem com menos de 1 TB). Um SSD de 1 TB, então, mais ou menos dobra o espaço.</li>
<li><strong>2 TB:</strong> faz sentido para quem compra digital e alterna entre muitos jogos.</li>
<li><strong>4 TB ou mais:</strong> só com biblioteca grande ou várias pessoas no mesmo console. O limite é 8 TB.</li>
</ul>
<p>As contas usam a capacidade da embalagem; o espaço livre na tela é um pouco menor. O PS5 Pro já sai de fábrica com 2 TB, segundo a Sony. Quanto cada console guarda e o tamanho do jogo estão em <a href="/blog/gta-6-em-qual-console-jogar">GTA 6: em qual console jogar</a>. Se você ainda está no GTA V, veja <a href="/blog/gta-5-em-cada-console">GTA 5 em cada console</a>.</p>

<h2>PS5 Slim, Edição Digital e PS5 Pro aceitam SSD?</h2>
<p>Aceitam. A Sony usa uma tabela só de requisitos e cita também o PS5 Edição Digital. O que muda é a abertura do console: há um passo a passo para o grupo de modelos CFI-1000 e outro para os grupos CFI-2000 e CFI-7000. O CFI-2000 é o slim, segundo a página do PS5, e o vídeo de instalação que a Sony publica na mesma página de suporte chama o CFI-7000 de Pro. O código fica no próprio aparelho.</p>
<p>Antes de abrir, três avisos que estão na página oficial:</p>
<ul>
<li><strong>Atualize o software do console</strong> antes de instalar o SSD.</li>
<li><strong>O SSD será formatado</strong> no primeiro uso, e tudo o que estiver nele é apagado.</li>
<li><strong>Não ligue o PS5 sem a tampa.</strong> A ferramenta é uma chave Phillips nº 1.</li>
</ul>
<p>E a garantia? A Sony diz que, em geral, ela não é afetada quando o SSD atende às especificações e a instalação segue as instruções. Dano causado por instalação errada não é coberto.</p>

<h2>Como comprar o SSD com segurança?</h2>
<ul>
<li><strong>Compare o código, não só o nome.</strong> NV3 de 1 TB é SNV3S/1000G; 990 PRO sem dissipador é MZ-V9P1T0B. O código do anúncio tem de bater com o da ficha.</li>
<li><strong>Olhe a opção marcada.</strong> O mesmo anúncio pode juntar várias capacidades.</li>
<li><strong>Pergunte antes sobre o PS5.</strong> Principalmente sobre a medida do dissipador, que quase nunca está no título.</li>
<li><strong>Pague dentro do Mercado Livre.</strong> É o que dá direito à <a href="/blog/compra-garantida-mercado-livre">Compra Garantida do Mercado Livre</a>, com prazo para reclamar.</li>
<li><strong>Desconfie do desconto grande demais.</strong> Veja como checar em <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a>.</li>
</ul>
<p>Resumindo a compra: SSD M.2 2280, NVMe PCIe 4.0, 5.500 MB/s ou mais, de preferência com memória DRAM própria, 1 TB para a maioria, e um dissipador que caiba. Se faltar qualquer um desses itens na ficha, pergunte antes de pagar.</p>`,
  },
  {
    slug: "hd-externo-ou-cartao-de-expansao-xbox-series",
    titulo: "HD externo ou cartão de expansão no Xbox Series S e X: qual comprar",
    metaTitle: "HD externo no Xbox Series S roda jogo? O que comprar",
    metaDescription: "HD externo no Xbox Series S e X roda jogo de Xbox One e só guarda os de nova geração. Veja quando o cartão de expansão vale a pena e que tamanho escolher.",
    resumo: "O que o HD externo faz e o que não faz no Xbox Series S e no Series X, quando só o cartão de expansão resolve e como escolher o tamanho sem pagar à toa.",
    resumoRapido: [
      "Jogo otimizado para Xbox Series X|S só roda no SSD interno ou no cartão de expansão. No HD ou SSD externo USB ele fica guardado, segundo o suporte do Xbox.",
      "Jogo de Xbox One, Xbox 360 e Xbox original roda direto do HD externo. Para quem joga mais esses, o HD basta.",
      "O HD externo precisa ter 128 GB ou mais e ligar por USB 3.0 ou 3.1, e a formatação apaga o que houver nele. Três dos mais vendidos do Mercado Livre passam nessa regra: Seagate Expansion de 500 GB, Expansion de 1 TB e Portable de 2 TB.",
      "O cartão de expansão existe em 512 GB, 1 TB e 2 TB, segundo o suporte do Xbox; a Seagate também lista um de 4 TB. O mesmo cartão serve no Series S e no Series X, e não serve no Xbox One nem no PC."
    ],
    dataPublicacao: "2026-12-24",
    conferidoEm: "dezembro de 2026",
    tags: ["cartão de expansão xbox series s", "hd externo xbox series s", "hd externo xbox series x", "ssd para xbox series s", "xbox series s 512 gb é suficiente", "como aumentar a memória do xbox series s", "cartão de expansão xbox vale a pena"],
    servico: "como-saber-se-a-promocao-e-verdadeira",
    categoria: "ofertas-e-cupons",
    imagem: "/blog/hd-externo-ou-cartao-de-expansao-xbox-series.webp",
    faq: [
      { q: "HD externo funciona no Xbox Series S?", a: "Funciona, com um limite: ele roda jogos de Xbox One, Xbox 360 e Xbox original, mas só guarda os jogos otimizados para Series X|S. Para jogar um desses, é preciso mover o jogo para o SSD interno ou para o cartão de expansão. O HD deve ter 128 GB ou mais e ligação USB 3.0 ou 3.1." },
      { q: "SSD externo USB roda jogo de Xbox Series X|S?", a: "O SSD externo USB não roda jogo otimizado para Series X|S. Na tabela publicada pelo Xbox, HD e SSD USB aparecem na mesma coluna: guardam qualquer jogo, mas não rodam os otimizados. Pagar mais por um SSD USB não muda essa regra." },
      { q: "O cartão de expansão do Series X serve no Series S?", a: "O mesmo cartão serve nos dois consoles: o Xbox informa que o Series X e o Series S têm a mesma porta e que ele funciona em ambos. O cartão não funciona no Xbox One nem em computador com Windows, segundo o suporte." },
      { q: "Preciso formatar o HD externo para usar no Xbox?", a: "Precisa, e a formatação apaga tudo o que estiver nele. O console pede isso na primeira vez que você conecta a unidade. Copie antes as fotos e os arquivos que quiser guardar, ou use um HD só para o Xbox." },
      { q: "Se eu apagar o jogo do console, perco o progresso?", a: "O progresso fica salvo na nuvem quando o console está conectado à rede do Xbox, e a licença do jogo continua na conta. O suporte do Xbox avisa que jogar offline pode deixar os dados fora de sincronia, então conecte o console antes de apagar." }
    ],
    fontes: [
      { nome: "Suporte do Xbox: gerenciar o armazenamento no console, requisitos do HD externo e limites (consultada em 24/12/2026)", url: "https://support.xbox.com/pt-BR/help/hardware-network/storage/manage-storage" },
      { nome: "Suporte do Xbox: usar a Placa de Expansão de Armazenamento, configuração e perguntas (consultada em 24/12/2026)", url: "https://support.xbox.com/pt-BR/help/hardware-network/storage/use-storage-expansion-card-xbox-series-x-s" },
      { nome: "Xbox Wire: opções de armazenamento do Series X e do Series S, com a tabela do que roda em cada um, em inglês (2020)", url: "https://news.xbox.com/en-us/2020/09/24/xbox-series-x-and-xbox-series-s-custom-storage-solution-primer/" },
      { nome: "Xbox Brasil: Xbox Series S, modelos de 512 GB e 1 TB (consultada em 24/12/2026)", url: "https://www.xbox.com/pt-BR/consoles/xbox-series-s" },
      { nome: "Xbox Brasil: Xbox Series X, especificações e perguntas frequentes (consultada em 24/12/2026)", url: "https://www.xbox.com/pt-BR/consoles/xbox-series-x" },
      { nome: "Microsoft: especificações do Series X e do Series S para desenvolvedores, portas USB, em inglês (consultada em 24/12/2026)", url: "https://docs.xbox.com/home/setup-install/devkits/console-comparison" },
      { nome: "Loja do Xbox: Grand Theft Auto VI, marca Otimizado para Xbox Series X|S (consultada em 24/12/2026)", url: "https://www.xbox.com/pt-BR/games/store/grand-theft-auto-vi/9NL3WWNZLZZN" },
      { nome: "Seagate: cartão de expansão para Xbox Series X|S, capacidades e garantia, em inglês (consultada em 24/12/2026)", url: "https://www.seagate.com/products/gaming-drives/xbox-gaming/storage-expansion-for-xbox-series-x/" },
      { nome: "Seagate: guia de instalação do cartão de expansão, em inglês (consultada em 24/12/2026)", url: "https://www.seagate.com/manuals/xbox-expansion/installation/" },
      { nome: "Seagate: usar HD externo USB no Xbox Series X ou S, exigências e o que fazer se não for reconhecido, em inglês (consultada em 24/12/2026)", url: "https://www.seagate.com/support/kb/using-an-external-usb-drive-with-an-xbox-series-x-or-s/" },
      { nome: "Seagate: suporte da linha Expansion Portable, com os códigos STEA500400, STEA1000400 e STKM1000400, em inglês (consultada em 24/12/2026)", url: "https://www.seagate.com/support/external-hard-drives/portable-hard-drives/expansion-portable/" },
      { nome: "Seagate: ficha técnica da linha Expansion, conexão, medidas, cabo e garantia (PDF em inglês, consultada em 24/12/2026)", url: "https://www.seagate.com/content/dam/seagate/migrated-assets/www-content/datasheets/pdfs/expansion-portable-DS1842-7-1911-WW-en_US.pdf" },
      { nome: "Seagate: ficha técnica do Expansion de código STKM1000400, de 1 TB (PDF em inglês, consultada em 24/12/2026)", url: "https://www.seagate.com/content/dam/seagate/migrated-assets/www-content/datasheets/pdfs/expansion-portable-DS2060-1-2102-WW-en_US.pdf" },
      { nome: "Seagate: por que o HD mostra menos espaço do que o escrito na caixa, com a tabela por capacidade, em inglês (consultada em 24/12/2026)", url: "https://www.seagate.com/support/kb/why-does-my-hard-drive-report-less-capacity-than-indicated-on-the-drives-label-172191en/" },
      { nome: "Seagate: ficha técnica do Portable Drive, código STGX2000400 de 2 TB (PDF em inglês, consultada em 24/12/2026)", url: "https://www.seagate.com/content/dam/seagate/en/content-fragments/products/datasheets/portable-drive-esk-2-5/portable-drive-2-5-DS1985-4-2508US-en_US.pdf" },
      { nome: "Mercado Livre: mais vendidos em HDs e SSDs (ranking consultado em 24/12/2026, 14h21)", url: "https://www.mercadolivre.com.br/mais-vendidos/MLB1672" },
      { nome: "Sandisk: armazenamento para Xbox, cartão Optimus GX C50 (consultada em 24/12/2026)", url: "https://www.sandisk.com/pt-br/solutions/gaming/xbox-gaming-console-storage" },
      { nome: "Rockstar Games Newswire: GTA VI pede até 212 GB no pré-download (3/11/2026)", url: "https://www.rockstargames.com/newswire/article/k4ak9okk485712/grand-theft-auto-vi-pre-load-begins-on-november-10" }
    ],
    ordemProdutos: "Os HDs estão em ordem de tamanho, não pela comissão.",
    produtos: [
      {
        nome: "HD externo Seagate Expansion 500 GB (STEA500400)",
        loja: "Mercado Livre",
        foto: "/blog/produtos/hd-seagate-expansion-500gb.webp",
        link: "https://temdescontos.com.br/qc7rf",
        posicao: "8º em HDs e SSDs",
        destaques: [
          "USB 3.0 e 500 GB: passa na regra do Xbox para guardar jogo e rodar os de Xbox One",
          "A energia vem do cabo USB, sem fonte na tomada, segundo a Seagate",
          "117 x 80 x 14,8 mm, com cabo de cerca de 45 cm",
          "Garantia limitada de 1 ano, segundo a Seagate"
        ],
        paraQuem: "quem quer tirar alguns jogos de Xbox One do console, ou guardar um ou dois jogos grandes sem baixar tudo de novo.",
        atencao: "enche rápido: dois jogos do porte do GTA VI, de até 212 GB cada, já somam 424 GB. Compare o preço por GB com o do modelo de 1 TB e confira no anúncio se ele é novo e quem dá a garantia."
      },
      {
        nome: "HD externo Seagate Expansion 1 TB",
        loja: "Mercado Livre",
        foto: "/blog/produtos/hd-seagate-expansion-1tb.webp",
        link: "https://temdescontos.com.br/jt4g7",
        posicao: "14º em HDs e SSDs",
        destaques: [
          "USB 3.0 e 1 TB: quase o dobro dos 512 GB do Series S",
          "A energia vem do cabo USB, sem fonte na tomada, segundo a Seagate",
          "Garantia limitada de 1 ano nas Américas, segundo a ficha da linha"
        ],
        paraQuem: "quem tem o Series S de 512 GB e quer deixar os jogos de Xbox One no HD e o SSD livre para os novos.",
        atencao: "a ficha do anúncio não traz o código do modelo. A Seagate tem mais de um Expansion de 1 TB, como o STEA1000400 e o STKM1000400, os dois com USB 3.0. Pergunte o código ao vendedor antes de pagar."
      },
      {
        nome: "HD externo Seagate Portable 2 TB (STGX2000400)",
        loja: "Mercado Livre",
        foto: "/blog/produtos/hd-seagate-portable-2tb.webp",
        link: "https://temdescontos.com.br/c6zip",
        posicao: "11º em HDs e SSDs",
        destaques: [
          "USB 3.0 e 2 TB: o maior dos três",
          "A energia vem do cabo USB, sem fonte na tomada, segundo a Seagate",
          "117 x 80 x 14,8 mm, com cabo de cerca de 45 cm",
          "Garantia limitada de 1 ano nas Américas, segundo a ficha"
        ],
        paraQuem: "quem tem uma biblioteca grande de Xbox One e Xbox 360 e cansou de escolher o que apagar.",
        atencao: "o título do anúncio diz Expansion, mas o código da ficha, STGX2000400, é o da linha Portable no site da Seagate. Confira o código e a opção de 2 TB antes de pagar."
      }
    ],
    conteudo: `<p>O console avisa que não há espaço, você procura "HD externo para Xbox" e aparece um monte de opção barata. Do lado, um cartãozinho que custa bem mais e promete a mesma coisa: espaço. Os dois não fazem a mesma coisa. <strong>No Xbox Series S e no Series X, o HD externo roda jogos de Xbox One, Xbox 360 e Xbox original, mas os jogos feitos para Series X|S ele só guarda: para jogar, é preciso mover o jogo para o SSD do console ou ter o cartão de expansão. Compre o HD se você joga mais títulos antigos ou só quer evitar baixar tudo de novo; compre o cartão se quer mais jogos novos prontos para abrir.</strong> Abaixo está o que cada um faz, com a regra do próprio Xbox, e como escolher o tamanho.</p>

<h2>HD externo roda jogo no Xbox Series S e X?</h2>
<p>Roda os jogos das gerações anteriores. Os otimizados para Series X|S, não. O suporte do Xbox escreve assim:</p>
<p>"[...] para reproduzir títulos Otimizados para XBOX Series X|S, os jogos devem ser instalados no SSD interno do console (o local de instalação padrão) ou na Placa de Expansão de Armazenamento do XBOX Series X|S (vendida separadamente)."</p>
<p>Dos jogos de Xbox 360 e do Xbox original, rodam os que estão na lista de compatíveis. "Placa de expansão" e "cartão de expansão" são a mesma peça: o site do Xbox usa os dois nomes. O quadro abaixo junta a tabela que o Xbox publicou no lançamento dos consoles com o que o suporte diz hoje:</p>
<table>
<thead><tr><th>O que você quer fazer</th><th>HD ou SSD externo USB</th><th>Cartão de expansão</th></tr></thead>
<tbody>
<tr><td>Guardar qualquer jogo de Xbox</td><td>Sim</td><td>Sim</td></tr>
<tr><td>Jogar títulos de Xbox One, Xbox 360 e Xbox original</td><td>Sim</td><td>Sim, com carregamento mais rápido</td></tr>
<tr><td>Jogar títulos otimizados para Series X|S</td><td>Não roda, só guarda</td><td>Sim</td></tr>
<tr><td>Ter o mesmo desempenho do SSD interno</td><td>Não tem</td><td>Sim</td></tr>
</tbody>
</table>
<p>Repare que HD e SSD externos estão na mesma coluna. Um SSD USB é mais rápido que um HD comum, mas para a regra do Xbox os dois são "externo USB". Trocar o HD por um SSD USB não libera os jogos novos.</p>
<p>O motivo é a velocidade. O Xbox informa que o SSD do console entrega 2,4 GB por segundo, mais de 40 vezes o que o Xbox One alcançava, e que os jogos da geração são feitos contando com isso. O cartão foi desenhado para repetir esse número.</p>

<h2>Como saber se o jogo é otimizado para Series X|S?</h2>
<p>Pela página do jogo na loja do Xbox: quando é o caso, ela mostra "Otimizado para XBOX Series X|S". O GTA VI, por exemplo, traz essa marca. Nesse caso, conte com o espaço do SSD interno ou do cartão.</p>
<p>Faça esse teste antes de comprar qualquer coisa. Liste os cinco jogos que você mais abre e veja a marca de cada um:</p>
<ul>
<li><strong>A maioria tem a marca:</strong> o HD externo vai servir de depósito, não de lugar para jogar.</li>
<li><strong>A maioria não tem:</strong> passe esses para o HD externo e deixe o SSD do console para os novos. Pode ser tudo de que você precisa.</li>
</ul>

<h2>O Xbox Series S de 512 GB é suficiente?</h2>
<p>É suficiente para quem joga um ou dois títulos grandes por vez; aperta para quem alterna entre vários. A página do Xbox no Brasil mostra o Series S em duas versões, de 512 GB e de 1 TB, e informa que o Series X sai com SSD de 1 TB ou de 2 TB.</p>
<p>O número da caixa não é o espaço livre. O suporte explica que parte é "reservada para jogos salvos, software de console e outras funções do sistema" e que, por isso, mesmo sem nenhum jogo você não vê o total livre. A página não diz quanto é essa parte. Para saber no seu, abra Perfil e sistema, Configurações, Sistema, Dispositivos de armazenamento: a tela mostra o usado e o livre de cada unidade.</p>
<p>Para ter uma régua, pegue o GTA VI. A Rockstar informou até 212 GB para baixar o jogo. Só ele já ocupa cerca de 41% de um SSD de 512 GB, e dois jogos desse porte somariam 424 GB antes de descontar o espaço do sistema. Jogo desse tamanho é exceção, mas mostra por que o modelo de 512 GB enche rápido. O que muda entre os consoles está em <a href="/blog/gta-6-em-qual-console-jogar">GTA 6: em qual console jogar</a>.</p>
<p>Se você ainda não comprou o console, faça essa conta antes: some o preço do Series S de 512 GB com o de um cartão e compare com o do Series S de 1 TB, se ele estiver à venda. Pode sair mais barato já levar o maior.</p>

<h2>O que o HD externo precisa ter para funcionar?</h2>
<p>Duas coisas, segundo o suporte do Xbox: 128 GB ou mais e conexão USB 3.0 ou 3.1. Abaixo disso, o console trata a unidade como armazenamento de mídia, para foto, música e vídeo, e não instala jogo nela.</p>
<p>Outros pontos da mesma página que pouca gente lê antes de comprar:</p>
<ul>
<li><strong>Formatar apaga tudo.</strong> Na primeira conexão o Xbox pede para formatar, e isso elimina o que estiver no HD. Copie as suas fotos antes.</li>
<li><strong>Até 3 unidades USB de uma vez.</strong> O Series S e o Series X têm três portas USB.</li>
<li><strong>Mais de 16 TB é dividido.</strong> O console separa a unidade em partes de até 16 TB. Para um HD de uso comum, isso não faz diferença.</li>
<li><strong>Uma escolha na configuração.</strong> Se você disser que vai usar a unidade em vários consoles, os jogos dela param de atualizar sozinhos. Para uso em casa, escolha o console principal. Dá para mudar depois.</li>
</ul>
<p>HD que já era usado no Xbox One também serve: o Xbox diz que basta tirar de um console e ligar no outro, e os jogos aparecem.</p>

<h2>Quando o HD externo vale a pena para quem joga títulos novos?</h2>
<p>Quando a sua internet é lenta ou tem limite de dados. Guardar um jogo novo no HD evita baixar tudo outra vez: na hora de jogar, você move de volta para o SSD. O próprio suporte cita esse uso para quem tem plano de internet limitado.</p>
<p>O caminho no console é este:</p>
<ol>
<li>Aperte o botão Xbox e abra Meus jogos e aplicativos, Ver todos, Jogos.</li>
<li>Realce o jogo, aperte o botão Menu e escolha Gerenciar jogo e complementos.</li>
<li>Selecione o jogo e escolha Mover ou copiar.</li>
<li>Marque os itens, escolha a unidade de destino e confirme em Mover selecionados.</li>
</ol>
<p>Conte com alguma espera, porque são arquivos grandes. Quem troca de jogo uma vez por mês nem sente. Quem quer pular de um jogo novo para outro na mesma noite vai se cansar, e é aí que o cartão começa a fazer sentido.</p>

<h2>Qual HD externo comprar para o Xbox Series S e X?</h2>
<p>Para o Series S de 512 GB, começaríamos pelo Seagate Expansion de 1 TB. O de 500 GB atende quem quer guardar poucos jogos, e o Portable de 2 TB, quem tem biblioteca grande. Nos três, jogo de Xbox One, Xbox 360 e Xbox original roda direto do HD; jogo otimizado para Series X|S só fica guardado.</p>
<p>Partimos da lista oficial de mais vendidos do Mercado Livre em HDs e SSDs, lida em 24 de dezembro de 2026, às 14h21. Três HDs externos dela passam nas duas exigências do Xbox quando a gente confere na ficha do fabricante, todos com USB 3.0. No de 1 TB, conferimos dois modelos da Seagate, porque o anúncio não diz o código:</p>
<table>
<thead><tr><th>HD externo</th><th>Posição na lista</th><th>Jogos de 212 GB que ele guarda</th></tr></thead>
<tbody>
<tr><td>Seagate Expansion 500 GB</td><td>8º</td><td>2 (424 GB)</td></tr>
<tr><td>Seagate Expansion 1 TB</td><td>14º</td><td>4 (848 GB)</td></tr>
<tr><td>Seagate Portable 2 TB</td><td>11º</td><td>8 (1.696 GB)</td></tr>
</tbody>
</table>
<p>A última coluna usa o tamanho do GTA VI como régua. No de 2 TB a conta seca daria 9, mas conte com 8: a caixa e o sistema medem de jeitos diferentes, e um HD de 2 TB aparece com 1,81 TB no Windows, segundo a Seagate. Guardar, aqui, é guardar mesmo: jogo otimizado precisa voltar para o SSD ou para o cartão na hora de jogar.</p>
<p>Não testamos os três no console: comparamos a ficha com a regra. A Seagate repete a mesma exigência no site dela, 128 GB ou mais e USB 3.0 ou mais novo, para usar HD externo no Series X e no Series S. As fichas falam em garantia limitada de 1 ano nas Américas, sem citar o Brasil: confira no anúncio quem dá a garantia aqui. Ficaram de fora dois HDs da mesma lista, de 500 GB e de 1 TB da Exbom, porque não achamos a ficha do fabricante. O SSD externo mais bem colocado, um SanDisk de 1 TB em 6º lugar, também não entrou: para jogo otimizado, ele tem o mesmo limite do HD.</p>
<!--produtos-->
<p>O HD chegou e o Xbox não reconheceu? A Seagate orienta desconectar e conectar de novo com o console ligado. Se não resolver, desconecte, reinicie o Xbox e conecte outra vez; depois tente outra porta e ligue direto no console, sem adaptador USB com várias portas no meio.</p>

<h2>Quando o cartão de expansão vale a pena?</h2>
<p>Quando falta espaço para jogos novos e você não quer ficar movendo arquivo. Ele entra na porta própria, na parte de trás do console, e o suporte do Xbox diz que tem "desempenho idêntico ao SSD interno". Os jogos rodam direto dele.</p>
<p>As capacidades que encontramos nas páginas oficiais em 24 de dezembro de 2026:</p>
<table>
<thead><tr><th>Onde consultamos</th><th>Capacidades citadas</th><th>Observação</th></tr></thead>
<tbody>
<tr><td>Suporte do Xbox</td><td>512 GB, 1 TB e 2 TB</td><td>Serve no Series S e no Series X. Não funciona no Xbox One nem no Windows</td></tr>
<tr><td>Seagate</td><td>1 TB, 2 TB e 4 TB</td><td>A marca informa garantia limitada de três anos, na página em inglês. No Brasil, confira a garantia no anúncio</td></tr>
<tr><td>Sandisk (Optimus GX C50)</td><td>De 512 GB a 2 TB</td><td>Informa ser licenciado oficialmente pelo Xbox</td></tr>
</tbody>
</table>
<p>Nem toda capacidade aparece à venda no Brasil o tempo todo. E "SSD NVMe" no título não basta: a porta do Xbox pede o cartão feito para ela, diferente do PlayStation, que aceita SSD comum dentro de certas medidas. Se o seu console é o da Sony, a regra é outra e está em <a href="/blog/ssd-para-ps5-qual-comprar">SSD para PS5: qual comprar</a>.</p>
<p>Um detalhe do guia de instalação da Seagate evita susto: depois de encaixar o cartão, os jogos não passam a ser instalados nele sozinhos. Para mudar isso, abra Dispositivos de armazenamento e use a opção Alterar locais de instalação. E faça a primeira atualização do console antes de conectar o cartão, como o suporte recomenda.</p>

<h2>Que tamanho de cartão ou de HD escolher?</h2>
<p>Escolha pela quantidade de jogos que você quer ter prontos ao mesmo tempo, não pela biblioteca inteira. O que está guardado na nuvem ou no HD não precisa caber no cartão.</p>
<ul>
<li><strong>Cartão de 512 GB:</strong> para quem tem o Series S de 512 GB e só precisa de folga para mais um ou dois jogos grandes. Compare o preço por GB com o de 1 TB antes de fechar.</li>
<li><strong>Cartão de 1 TB:</strong> triplica o espaço bruto do Series S de 512 GB e dobra o do Series X de 1 TB. Quatro jogos do porte do GTA VI somam 848 GB.</li>
<li><strong>Cartão de 2 TB ou mais:</strong> para casa com mais de um jogador e muitos jogos novos instalados.</li>
<li><strong>HD externo:</strong> aqui o tamanho pesa menos no bolso. Vale olhar o preço por TB, já que ele vai guardar muita coisa.</li>
</ul>
<p>A conta do preço por GB é simples: divida o preço pela capacidade. Um cartão de R$ 900 com 1.000 GB sai a R$ 0,90 por GB; um de R$ 600 com 500 GB sai a R$ 1,20. Os valores são só exemplo da conta, não preço de loja. Como engenheiro, é a primeira divisão que eu faço, porque o menor preço da tela nem sempre é o mais barato.</p>

<h2>Antes de gastar: dá para liberar espaço de graça?</h2>
<p>Dá, e vale tentar primeiro. O suporte do Xbox mostra três caminhos:</p>
<ul>
<li><strong>Tela Liberar espaço.</strong> Em Meus jogos e aplicativos, Gerenciar, o console sugere o que remover, como complemento de jogo que não está instalado ou título que saiu do Game Pass.</li>
<li><strong>Remover o que você não abre.</strong> Desinstalar não tira a licença: o jogo continua na sua conta e pode ser baixado de novo.</li>
<li><strong>Tirar partes do jogo.</strong> Em Gerenciar jogo e complementos, dá para desmarcar complementos que você não usa.</li>
</ul>
<p>O progresso fica salvo na nuvem quando o console está conectado. Entre na rede do Xbox antes de apagar, para garantir que o último jogo salvo subiu.</p>

<h2>Como comprar sem errar?</h2>
<ol>
<li><strong>Leia a compatibilidade no anúncio.</strong> O cartão precisa dizer "Xbox Series X|S". Se disser só "SSD NVMe M.2", é outra peça.</li>
<li><strong>No HD, procure "USB 3.0" ou mais novo.</strong> E 128 GB no mínimo.</li>
<li><strong>Confira a opção marcada.</strong> O mesmo anúncio pode juntar várias capacidades, e o preço que aparece na busca costuma ser o da menor.</li>
<li><strong>Olhe quem vende.</strong> Nas ofertas da Shopee que vão para o nosso grupo, o produto precisa ter nota 4,5 ou mais e pelo menos 50 vendas, e de R$ 1.000 para cima só entra loja oficial ou indicada. Dá para usar a mesma régua por conta própria: veja <a href="/blog/como-saber-se-loja-da-shopee-e-confiavel">como saber se a loja da Shopee é confiável</a>.</li>
<li><strong>Desconfie do desconto enorme.</strong> Compare com o preço das últimas semanas. O passo a passo está em <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a>.</li>
</ol>
<p>Comprou pela internet e não era o que esperava? Vale o prazo de 7 dias para desistir, contado do recebimento, explicado em <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento</a>.</p>

<h2>Resumo para decidir</h2>
<ul>
<li>Joga mais títulos de Xbox One para trás: HD externo USB 3.0, de 128 GB para cima.</li>
<li>Joga os novos, um ou dois por vez: libere espaço e use um HD para guardar o resto.</li>
<li>Quer vários jogos novos prontos: cartão de expansão, comparando o preço por GB.</li>
<li>SSD externo USB não muda a regra: também só guarda os jogos otimizados.</li>
<li>Ainda vai comprar o console: compare o Series S de 1 TB com o de 512 GB mais o cartão.</li>
</ul>`,
  },
  {
    slug: "amazon-prime-vale-a-pena",
    titulo: "Amazon Prime vale a pena? A conta do frete, os planos e as regras de cancelamento",
    metaTitle: "Amazon Prime vale a pena? Frete, planos e cancelamento",
    metaDescription: "O Amazon Prime compensa para quem faz pedidos pequenos com frequência ou usa o Prime Video. Veja o que tem frete grátis, a conta do anual e o reembolso.",
    resumo: "O que o Prime entrega de frete no Brasil, o que fica de fora, quando o plano anual ganha do mensal e o que os termos dizem sobre teste grátis, cancelamento e reembolso.",
    resumoRapido: [
      "O Prime tira o valor mínimo do frete grátis, mas só nos produtos com o selo Prime. O que é vendido e enviado pelo próprio vendedor fica de fora.",
      "Quem já fecha pedidos acima do valor mínimo da Amazon tem frete grátis sem assinar: aí o Prime vale pela rapidez e pelo Prime Video.",
      "Em 28 de dezembro de 2026, o plano anual custava o mesmo que 8,4 mensalidades. Para quem vai ficar menos de 9 meses, o mensal sai mais barato.",
      "O teste grátis de 30 dias vira assinatura paga sozinho, e o reembolso fora do prazo inicial só sai se nenhum benefício tiver sido usado."
    ],
    dataPublicacao: "2026-12-28",
    conferidoEm: "dezembro de 2026",
    tags: ["amazon prime vale a pena", "o que é amazon prime", "amazon prime frete grátis", "amazon prime mensal ou anual", "cancelar amazon prime", "teste grátis amazon prime", "amazon prime compras"],
    servico: "cupom-da-amazon-como-usar",
    categoria: "ofertas-e-cupons",
    imagem: "/blog/amazon-prime-vale-a-pena.webp",
    faq: [
      { q: "O Amazon Prime dá frete grátis em tudo?", a: "O Amazon Prime não dá frete grátis em tudo: vale para os produtos com o selo Prime, que são enviados pela Amazon. Produto vendido e enviado por vendedor parceiro e entrega agendada ficam de fora. Se só parte do carrinho for elegível, você paga o frete do restante." },
      { q: "É melhor assinar o Amazon Prime mensal ou anual?", a: "O anual ganha para quem vai ficar pelo menos 9 meses: em 28 de dezembro de 2026 ele custava o equivalente a 8,4 mensalidades. O mensal é melhor para quem quer testar, assinar só em época de compras ou poder pausar, porque o plano anual não pode ser pausado." },
      { q: "Posso cancelar o Amazon Prime e receber o dinheiro de volta?", a: "O cancelamento é livre a qualquer momento. Pelos termos, a taxa volta inteira em até 7 dias úteis da assinatura, com possível desconto do que você usou. Depois disso, só se você não tiver feito compra elegível nem usado benefício desde a última cobrança." },
      { q: "O Prime Video do Amazon Prime tem anúncios?", a: "O Prime Video incluído no Prime tem anúncios limitados em filmes e séries. A opção sem anúncios é uma assinatura mensal à parte, e mesmo com ela a TV ao vivo e os eventos esportivos continuam com publicidade." },
      { q: "Quem já assinou o Prime pode fazer o teste grátis de novo?", a: "Pelos termos, o mês grátis é para novos assinantes ou para quem não usou nenhuma promoção do Prime nos últimos 12 meses, uma oferta por cliente e conta. A oferta aparece, ou não, quando você entra na página do Prime com a sua conta." },
    ],
    fontes: [
      { nome: "Amazon: página do Amazon Prime (consultada em 28/12/2026)", url: "https://www.amazon.com.br/prime" },
      { nome: "Amazon, central de ajuda: o que é o Amazon Prime", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=G6LDPN7YJHYKH2J6" },
      { nome: "Amazon, central de ajuda: benefícios de entrega do Amazon Prime", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=GRPQFCNVUDYCBG24" },
      { nome: "Amazon: página de benefícios e entrega no mesmo dia (consultada em 28/12/2026)", url: "https://www.amazon.com.br/b?ie=UTF8&node=19427888011" },
      { nome: "Amazon: regras do frete grátis no primeiro pedido (consultada em 28/12/2026)", url: "https://www.amazon.com.br/fretegratis" },
      { nome: "Amazon, central de ajuda: taxa de assinatura Amazon Prime (consultada em 28/12/2026)", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=G34EUPKVMYFW8N2U" },
      { nome: "Amazon, central de ajuda: termos e condições do Amazon Prime", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=G2B9L3YR7LR8J4XP" },
      { nome: "Amazon, central de ajuda: alterar ou cancelar sua assinatura", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=GTJQ7QZY7QL2HK4Y" },
      { nome: "Amazon, central de ajuda: pausar sua assinatura", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=GEG9TDENGGVMB453" },
      { nome: "Amazon, central de ajuda: teste gratuito do Amazon Prime", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=G6RZ3AA6NQMCKYEM" },
      { nome: "Amazon, central de ajuda: plano Amazon Prime Compras", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=TCbZ3gKsASNXZSr4Ol" },
      { nome: "Amazon, central de ajuda: pedido com frete grátis da Amazon", url: "https://www.amazon.com.br/gp/help/customer/display.html?nodeId=GZXW7X6AKTHNUP6H" },
      { nome: "Prime Video, ajuda: o que é a opção sem anúncios", url: "https://www.primevideo.com/-/pt/help?nodeId=TR7P4YDu3J97ETYJ7S" },
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, art. 49, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
    ],
    conteudo: `<p>O botão de assinar o Prime costuma aparecer na pior hora para decidir: no fechamento do pedido, com o frete na tela e a promessa de que ele some. Como engenheiro, eu prefiro fazer essa conta com calma, com as regras abertas ao lado. Foi o que fiz para este post. <strong>O Amazon Prime vale a pena para quem faz vários pedidos pequenos por mês de produtos com o selo Prime, para quem precisa da entrega rápida e para quem já pagaria pelo Prime Video. Para quem compra pouco, ou junta tudo em pedidos que já têm frete grátis sem assinatura, o frete sozinho não paga a mensalidade.</strong> Abaixo estão o que o Prime cobre, o que fica de fora e a conta para fazer com os seus pedidos.</p>

<h2>O que vem no Amazon Prime?</h2>
<p>A central de ajuda da Amazon define o Prime como "um serviço de assinatura mensal ou anual com vários benefícios". Na página do programa, em 28 de dezembro de 2026, eles se dividiam assim:</p>
<table>
<thead><tr><th>Benefício</th><th>O que inclui</th><th>O limite</th></tr></thead>
<tbody>
<tr><td>Entrega</td><td>Frete grátis sem valor mínimo de compra</td><td>Só em produtos com o selo Prime, e a rapidez depende do CEP</td></tr>
<tr><td>Ofertas</td><td>Ofertas exclusivas e eventos para assinantes</td><td>Ser exclusiva não garante que seja o menor preço do mercado</td></tr>
<tr><td>Prime Video</td><td>Filmes, séries e esportes ao vivo</td><td>Tem anúncios limitados; tirar os anúncios é uma assinatura à parte</td></tr>
<tr><td>Música e leitura</td><td>Amazon Music Prime e Prime Reading</td><td>O catálogo de leitura é rotativo: o título de hoje pode sair</td></tr>
<tr><td>Jogos</td><td>Jogos para resgatar e uma assinatura de canal da Twitch por mês</td><td>É preciso resgatar</td></tr>
</tbody>
</table>
<p>O valor da assinatura não está aqui de propósito: por regra nossa, o site não publica preço da Amazon, porque ele muda e o que vale é o da página oficial. O número do dia, mensal e anual, está na <a href="https://www.amazon.com.br/prime" rel="noopener">página do Prime</a>. A conta deste post funciona com qualquer valor.</p>

<h2>O frete grátis do Prime vale para qualquer produto?</h2>
<p>O frete grátis do Prime vale só para produto elegível, e é aqui que muita gente se engana. A regra da central de ajuda é esta: "Os produtos elegíveis para o frete grátis do Amazon Prime têm o selo 'Amazon Prime' ou estão marcados como 'frete grátis do Amazon Prime'". O que decide é quem envia:</p>
<ul>
<li><strong>Vendido e enviado pela Amazon:</strong> pode ter o selo.</li>
<li><strong>Vendido por parceiro e enviado pela Amazon:</strong> também pode.</li>
<li><strong>Vendido e enviado pelo vendedor:</strong> a ajuda lista como inelegível. O frete é o que o vendedor cobrar, com ou sem Prime.</li>
<li><strong>Entrega agendada:</strong> também fica de fora.</li>
</ul>
<p>E se o carrinho misturar os dois tipos? Os termos respondem: "Se somente alguns itens do pedido forem elegíveis para o Prime, você pagará os valores de envio aplicáveis dos itens não elegíveis."</p>

<h3>Em quanto tempo chega?</h3>
<p>A ajuda separa a entrega grátis em três tipos: prioritária (1 dia útil, em mais de 100 cidades), expressa (a partir de 2 dias úteis, para quase todos os endereços do país) e padrão (prazo variável, para todos os endereços). Produto grande, item em pré-venda e material com regra especial de transporte vão pela entrega padrão. Fim de semana e feriado não contam no prazo.</p>
<p>Uma observação honesta sobre a entrega no mesmo dia: as páginas da Amazon não dizem a mesma coisa. A central de ajuda do Prime fala em "20% de desconto" em CEPs elegíveis; a do plano Prime Compras fala em entrega gratuita; e a página de benefícios fala em entrega grátis no mesmo dia, em pedidos feitos até o horário limite, em sete capitais (São Paulo, Rio de Janeiro, Belo Horizonte, Brasília, Recife, Fortaleza e Porto Alegre). Se esse é o seu motivo para assinar, coloque um produto no carrinho e veja o que aparece para o seu CEP antes de decidir.</p>

<h2>Sem Prime já tem frete grátis na Amazon?</h2>
<p>Em muitos pedidos, sim, e isso muda a conta. A Amazon oferece frete grátis para qualquer cliente em pedidos "a partir de um determinado valor com produtos elegíveis enviados pela Amazon". Quem nunca comprou lá pode ter ainda o primeiro pedido com frete grátis, sem valor mínimo. Atenção à ordem: pelas regras dessa promoção, quem já fez uma compra na Amazon, "incluindo o Amazon Prime", não tem mais direito a ela. As duas regras, com os limites de cada uma, estão no post sobre <a href="/blog/frete-gratis-amazon-mercado-livre-shopee">frete grátis na Amazon, no Mercado Livre e na Shopee</a>.</p>
<p>Então o que o Prime acrescenta no frete é mais estreito do que parece:</p>
<ul>
<li>o pedido pequeno, abaixo do valor mínimo, deixa de pagar entrega;</li>
<li>o pedido que já teria frete grátis pode chegar antes, porque a própria ajuda avisa que, na opção grátis comum, "o envio pode demorar mais".</li>
</ul>
<p>Se você sempre junta as compras e espera alguns dias sem problema, esses dois ganhos valem pouco. Se você compra um item por vez, valem bastante.</p>

<h2>Como saber se o Amazon Prime compensa para você?</h2>
<p>Dá para responder em cinco minutos, com o seu histórico e a página do Prime abertos:</p>
<ol>
<li><strong>Abra "Seus pedidos" e olhe os últimos três meses.</strong> Some só o frete que você pagou em produtos enviados pela Amazon. Frete de vendedor parceiro que envia por conta própria não entra: o Prime não mexe nele.</li>
<li><strong>Divida por três</strong> para achar a média do mês.</li>
<li><strong>Compare com a mensalidade do dia.</strong> Média maior que a mensalidade: o frete sozinho paga o Prime. Média menor: falta alguma coisa para fechar a conta.</li>
<li><strong>Some o que você usaria mesmo do resto.</strong> Se já paga por um streaming e trocaria pelo Prime Video, conte esse valor. Se só "talvez assista", conte zero.</li>
</ol>
<p>Outro jeito de ver o mesmo número: divida a mensalidade pelo frete que você costuma pagar num pedido pequeno. O resultado é quantos pedidos desses você precisa fazer por mês para empatar. Se deu 2 e você faz 1 a cada dois meses, a resposta está dada.</p>
<p>Um cuidado com a conta ao contrário: assinar e passar a comprar mais "porque o frete é grátis" não é economia. Gastar mais só para aproveitar a assinatura faz ela sair mais cara do que parece.</p>

<h2>Amazon Prime mensal ou anual: qual compensa?</h2>
<p>O anual compensa a partir do nono mês. A Amazon diz que "com o plano anual, você economiza até 30%" e que dá para parcelar em até 12 vezes sem juros no cartão de crédito. Fizemos a divisão com os valores da central de ajuda em 28 de dezembro de 2026: o ano inteiro custava o mesmo que 8,4 mensalidades. É com esse número que cada linha da tabela se compara:</p>
<table>
<thead><tr><th>Se você ficar</th><th>No mensal, você paga</th><th>Mais barato</th></tr></thead>
<tbody>
<tr><td>3 meses</td><td>3 mensalidades</td><td>Mensal</td></tr>
<tr><td>6 meses</td><td>6 mensalidades</td><td>Mensal</td></tr>
<tr><td>8 meses</td><td>8 mensalidades</td><td>Mensal, por pouco</td></tr>
<tr><td>9 meses</td><td>9 mensalidades</td><td>Anual</td></tr>
<tr><td>12 meses</td><td>12 mensalidades</td><td>Anual</td></tr>
</tbody>
</table>
<p>A tabela vale enquanto a proporção entre os dois preços for essa. Para refazer, divida o valor anual pelo mensal.</p>
<p>Há uma diferença que não aparece no preço: o plano mensal pode ser pausado por um mês, com retomada automática, e o anual não pode. A pausa também não vale durante o teste grátis, em oferta com desconto ou em assinatura feita por outra empresa. Quem compra muito em novembro e dezembro e quase nada no resto do ano tende a se dar melhor no mensal, ligado só na época de uso. O <a href="/blog/calendario-de-promocoes-datas-de-desconto">calendário de promoções</a> ajuda a escolher os meses.</p>

<h3>E o plano Prime Compras?</h3>
<p>O Amazon Prime Compras tem os benefícios de entrega e de ofertas, sem Prime Video, música, leitura e jogos. Só que ele não sai mais barato: a central de ajuda informa a mesma taxa do Prime mensal e nenhuma opção anual. A mesma página de taxas diz que quem está nele pode ativar os benefícios de entretenimento sem custo adicional. Ou seja, não há economia em escolher o plano menor.</p>

<h2>Como funciona o teste grátis de 30 dias?</h2>
<p>O teste dá acesso ao programa por 30 dias e, no fim, vira assinatura paga automaticamente. Pelos termos, ele é para novos assinantes ou para quem não aproveitou nenhuma promoção do Prime nos últimos 12 meses. Para entrar, a conta precisa de um cartão de crédito ou débito válido, ou de uma autorização de Pix Automático. Pontos Livelo e vale-presente não são aceitos.</p>
<p>Duas dicas para usar bem:</p>
<ol>
<li><strong>Comece o teste no mês em que você vai comprar</strong>, e não num mês parado. É o único jeito de medir o ganho com o seu CEP e os seus produtos.</li>
<li><strong>Anote a data do fim.</strong> Os termos permitem optar, a qualquer momento do teste, por não continuar na assinatura paga. Quem não faz nada é cobrado.</li>
</ol>
<p>Se aparecer um valor na fatura durante o teste, a ajuda explica que pode ser só uma autorização do cartão, removida depois conforme as regras do emissor.</p>

<h2>Como cancelar o Amazon Prime e quando há reembolso?</h2>
<p>Você cancela sozinho, a qualquer momento. O caminho oficial é abrir a página "Assinatura do Amazon Prime" na sua conta e escolher "Atualizar, cancelar e muito mais". Quem assinou pelo aplicativo do Prime Video no celular cancela pelo Google ou pela Apple, e quem assinou por outra empresa cancela com ela. Se você assina outros canais dentro do Prime Video, confira cada um: a ajuda avisa que assinaturas como a do Paramount+ continuam ativas depois do fim do Prime.</p>
<p>O reembolso depende de quando você pede e do que usou:</p>
<table>
<thead><tr><th>Quando cancela</th><th>O que os termos preveem</th></tr></thead>
<tbody>
<tr><td>Até 7 dias úteis da assinatura, ou da virada do teste para a paga</td><td>Taxa devolvida inteira, mas a Amazon pode descontar o valor dos benefícios usados nesses dias</td></tr>
<tr><td>Depois disso, sem ter usado nada</td><td>Taxa devolvida inteira, se não houve compra elegível nem uso de benefício desde a última cobrança</td></tr>
<tr><td>Depois disso, tendo usado</td><td>Os termos não preveem devolução</td></tr>
</tbody>
</table>
<p>Esse é o risco real do plano anual: quem paga o ano, usa por três meses e desiste não recebe os outros nove de volta, pelos termos.</p>
<p>A lei tem uma regra própria para os primeiros dias. O art. 49 do Código de Defesa do Consumidor (Lei 8.078/1990) diz que "o consumidor pode desistir do contrato, no prazo de 7 dias a contar de sua assinatura ou do ato de recebimento do produto ou serviço", quando a contratação é feita fora do estabelecimento comercial, e o parágrafo único manda devolver "os valores eventualmente pagos, a qualquer título, durante o prazo de reflexão". O artigo fala em produto e em serviço, e na nossa leitura alcança a assinatura feita pela internet. Ele não menciona desconto por uso. Como esse prazo funciona em detalhe está em <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento na compra online</a>.</p>

<h2>Amazon Prime ou Meli+: qual escolher?</h2>
<p>A escolha segue a loja em que você já compra, porque o frete de um não serve na outra. Olhe os pedidos do último semestre: se a maioria é da Amazon e com o selo Prime, a conta a fazer é a deste post. Se é do Mercado Livre, as regras são outras, com teto por envio e etiqueta própria, e estão em <a href="/blog/meli-mais-vale-a-pena">Meli+ vale a pena?</a> Assinar os dois só se paga quando cada um passa na conta sozinho.</p>
<p>Se o que pesa é o streaming, compare o catálogo que você realmente vai assistir, não o tamanho da lista. E lembre que o Prime Video do plano vem com anúncios.</p>

<h2>O Prime muda o preço das ofertas do grupo?</h2>
<p>Em algumas, sim. Há oferta da Amazon com preço só para assinante. Quando identificamos na oferta que o preço ou o frete é só para assinante Prime, a mensagem do Tem Descontos leva o aviso. Pode escapar algum, então confira na página do produto. O link vai direto para a Amazon, e o valor final, com o seu CEP e a sua conta, é sempre o da última tela.</p>
<p>Também vale somar o que não depende de assinatura: há cupom para marcar na própria página do produto, como mostra o guia <a href="/guias/cupom-da-amazon-como-usar">cupom da Amazon: como usar</a>. E a proteção na compra de vendedor parceiro, a <a href="/blog/garantia-de-a-a-z-amazon">Garantia de A a Z</a>, não é um benefício do Prime. Por transparência: somos afiliados da Amazon nas ofertas de produto, e os links deste post para a página do Prime não são de afiliado.</p>

<h2>Resumo para decidir</h2>
<ul>
<li><strong>Tende a compensar:</strong> pedidos pequenos e frequentes de produtos com o selo Prime, pressa na entrega, ou uso certo do Prime Video.</li>
<li><strong>Tende a não compensar:</strong> poucas compras por ano, carrinho que já passa do mínimo do frete grátis, ou compras de vendedores que enviam por conta própria.</li>
<li><strong>Na dúvida:</strong> teste de 30 dias num mês de compras, com a data do fim anotada; depois o mensal; o anual só quando você souber que fica 9 meses ou mais.</li>
</ul>`,
  },
  {
    slug: "shopeevip-vale-a-pena",
    titulo: "ShopeeVIP vale a pena? Preço, frete grátis e o que muda no VIP+ com YouTube Premium",
    metaTitle: "ShopeeVIP vale a pena? Preço, frete grátis e VIP+",
    metaDescription: "O ShopeeVIP custa R$ 9,90 por mês e compensa para quem paga mais do que isso de frete na Shopee. Veja os limites, a conta e quando o VIP+ de R$ 19,90 vale.",
    resumo: "O que o ShopeeVIP de R$ 9,90 e o VIP+ de R$ 19,90 entregam, o que muda em relação ao cupom de frete que todo mundo já tem e a conta para decidir com o seu histórico de pedidos.",
    resumoRapido: [
      "O ShopeeVIP custa R$ 9,90 por mês e dá cupons de frete grátis sem limite de quantidade em pedidos acima de R$ 10, com até R$ 20 de desconto no frete de cada um.",
      "Quem não assina também recebe cupom de frete, até 10 por semana, com o gasto mínimo que a Shopee definir. O ganho da assinatura está nos pedidos que não alcançam esse mínimo.",
      "O VIP+ custa R$ 19,90 e soma o YouTube Premium. Só faz sentido para quem já paga, ou pagaria, pelo YouTube sem anúncios.",
      "A assinatura renova sozinha todo mês. O cancelamento é no aplicativo, e os benefícios seguem até o fim do ciclo já pago."
    ],
    dataPublicacao: "2026-12-31",
    conferidoEm: "dezembro de 2026",
    tags: ["shopeevip vale a pena", "shopee vip", "o que é shopeevip", "quanto custa o shopeevip", "shopeevip frete grátis", "shopeevip+ youtube premium", "cancelar shopeevip"],
    servico: "como-saber-se-a-promocao-e-verdadeira",
    categoria: "ofertas-e-cupons",
    imagem: "/blog/shopeevip-vale-a-pena.webp",
    faq: [
      { q: "Quanto custa o ShopeeVIP?", a: "O ShopeeVIP custa R$ 9,90 por mês e o ShopeeVIP+ custa R$ 19,90, segundo as páginas da Shopee consultadas em 31 de dezembro de 2026. O blog da loja avisa que o valor pode variar conforme a campanha, então vale o que aparece no aplicativo na hora de assinar." },
      { q: "O ShopeeVIP dá frete grátis em tudo?", a: "O ShopeeVIP não zera o frete de tudo: o benefício vale para pedidos acima de R$ 10 e desconta até R$ 20 do frete. Se a entrega custar R$ 28, você paga R$ 8. A Shopee também pede para conferir as condições de elegibilidade no aplicativo." },
      { q: "Como cancelar o ShopeeVIP?", a: "No aplicativo da Shopee, toque em Eu, abra o banner ShopeeVIP, vá até o final da página e toque em Cancelar assinatura. Os benefícios continuam até o fim do ciclo que já foi pago." },
      { q: "Já tenho YouTube Premium. Posso assinar o VIP+?", a: "Pode, mas a Shopee orienta a cancelar primeiro o plano atual do YouTube e depois ativar o que vem no VIP+. Quem divide um plano família deve esperar: a página da Shopee não informa se o acesso é individual ou familiar." },
      { q: "Posso dividir o ShopeeVIP com outra pessoa?", a: "A assinatura não pode ser dividida: a central de ajuda diz que ela é pessoal e intransferível e só funciona na conta que assinou. Se duas pessoas da casa compram, junte os pedidos na conta assinante." },
    ],
    fontes: [
      { nome: "Shopee, central de ajuda: ShopeeVIP, como assinar, usar benefícios e cancelar (consultada em 31/12/2026)", url: "https://help.shopee.com.br/portal/4/article/223874" },
      { nome: "Blog da Shopee: ShopeeVIP, benefícios, preço e como assinar (14/12/2026)", url: "https://shopee.com.br/blog/shopeevip/" },
      { nome: "Shopee, central de ajuda: como funciona o frete grátis (consultada em 31/12/2026)", url: "https://help.shopee.com.br/portal/4/article/76220" },
      { nome: "Shopee, central de ajuda: termos do Programa de Indicação ShopeeVIP", url: "https://help.shopee.com.br/portal/4/article/224607" },
      { nome: "Mercado & Consumo: Shopee lança programa de assinatura no Brasil (29/04/2026)", url: "https://mercadoeconsumo.com.br/29/04/2026/ecommerce/shopee-lanca-programa-de-assinatura-no-brasil-com-mensalidade-de-r-990/" },
      { nome: "Tecnoblog: Shopee e YouTube se unem em novo plano (16/12/2026)", url: "https://tecnoblog.net/noticias/shopee-e-youtube-se-unem-em-novo-plano-de-assinatura-do-e-commerce/" },
      { nome: "Mobile Time: ShopeeVIP+ com YouTube Premium (15/12/2026)", url: "https://www.mobiletime.com.br/noticias/15/12/2026/shopee-youtube-premium/" },
      { nome: "Tecnoblog: preços do YouTube Premium no Brasil depois do reajuste de 2025", url: "https://tecnoblog.net/noticias/youtube-premium-fica-ate-28-mais-caro-no-brasil/" },
      { nome: "Código de Defesa do Consumidor, Lei 8.078/1990, art. 49, texto compilado (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm" },
    ],
    conteudo: `<p>Mensalidade de R$ 9,90 é daquelas que a gente assina sem pensar, porque parece troco. O problema é que troco todo mês vira R$ 118,80 no fim do ano. Então fiz com o ShopeeVIP o que faço com qualquer assinatura: abri as páginas da Shopee, separei o que é regra do que é propaganda e montei a conta. <strong>O ShopeeVIP vale a pena para quem paga mais de R$ 9,90 de frete por mês na Shopee em pedidos acima de R$ 10, contando no máximo R$ 20 por entrega. Abaixo disso, a mensalidade só se paga se o cupom de R$ 10 for usado numa compra que você faria de qualquer jeito.</strong> O VIP+, de R$ 19,90, é outra decisão: ele depende do YouTube, não da Shopee.</p>

<h2>O que é o ShopeeVIP e quanto custa?</h2>
<p>O ShopeeVIP é a assinatura mensal da Shopee, lançada no Brasil em abril de 2026. Desde 15 de dezembro de 2026 há dois planos. Estes são os valores e benefícios que a loja publicava em 31 de dezembro de 2026:</p>
<table>
<thead><tr><th>Benefício</th><th>ShopeeVIP (R$ 9,90 por mês)</th><th>ShopeeVIP+ (R$ 19,90 por mês)</th></tr></thead>
<tbody>
<tr><td>Frete</td><td>Cupons sem limite de quantidade, em pedidos acima de R$ 10, com até R$ 20 de desconto no frete</td><td>Igual</td></tr>
<tr><td>Cupom do mês</td><td>1 cupom de até R$ 10, em compra acima de R$ 40</td><td>Igual</td></tr>
<tr><td>Cupons extras</td><td>Em datas duplas e campanhas selecionadas</td><td>Igual</td></tr>
<tr><td>Parceiros</td><td>3 meses de ChatGPT Go, 18 mensalidades da ConectCar e 35% de desconto em assistência pet e em seguro de vida</td><td>Igual</td></tr>
<tr><td>YouTube Premium</td><td>Não tem</td><td>Tem, com o YouTube Music Premium</td></tr>
</tbody>
</table>
<p>A central de ajuda cita ainda o atendimento prioritário para assinantes. No ano, o plano simples soma R$ 118,80 e o VIP+, R$ 238,80. O blog da Shopee avisa que o valor "aparece diretamente no aplicativo" na contratação e pode variar conforme a campanha. Se a sua tela mostrar outro número, vale o da tela.</p>
<p>Um conselho sobre a linha dos parceiros: conte zero para o que você não usaria. Dezoito mensalidades de tag de pedágio são ótimas para quem pega estrada e não valem nada para quem não tem carro. Cada parceiro tem regras próprias, então leia o que acontece quando o período grátis acaba.</p>

<h2>O frete grátis do ShopeeVIP é ilimitado mesmo?</h2>
<p>O número de cupons é ilimitado; o desconto em cada um, não. A central de ajuda descreve assim: "cupons de frete grátis ilimitados para compras acima de R$10 para fretes de até R$20". São duas travas:</p>
<ul>
<li><strong>Pedido acima de R$ 10.</strong> Aquele acessório de R$ 7 continua pagando entrega, a não ser que você some outro item. Na regra geral do frete grátis da Shopee, o mínimo é contado por vendedor. Por isso, some itens da mesma loja.</li>
<li><strong>Até R$ 20 de desconto no frete.</strong> Entrega de R$ 28 sai por R$ 8. Quem mora longe dos vendedores ou compra coisa grande sente esse teto.</li>
</ul>
<p>O blog da loja ainda pede para conferir "as condições de elegibilidade no app". Traduzindo: antes de assinar, simule no carrinho um produto que você compra sempre e veja o valor do frete para o seu CEP.</p>

<h2>Quem não assina já tem frete grátis na Shopee?</h2>
<p>Quem não assina também recebe cupom de frete, e é aqui que a conta costuma errar. Muita gente compara o ShopeeVIP com pagar frete cheio sempre, só que a comparação certa é com o cupom comum:</p>
<table>
<thead><tr><th>Regra</th><th>Cupom comum</th><th>ShopeeVIP</th></tr></thead>
<tbody>
<tr><td>Pedido mínimo</td><td>O que aparece no cupom do dia, contado por vendedor</td><td>Acima de R$ 10</td></tr>
<tr><td>Quantidade</td><td>Até 10 por semana, cada um para até 3 pacotes do pedido</td><td>Sem limite</td></tr>
<tr><td>Desconto no frete</td><td>Até R$ 20</td><td>Até R$ 20</td></tr>
<tr><td>Onde usar</td><td>Só no aplicativo; pode não valer para todos os vendedores</td><td>Condições no aplicativo</td></tr>
</tbody>
</table>
<p>Repare que o teto de R$ 20 é o mesmo. Dez cupons por semana também sobram para quase todo mundo. Então o que a assinatura compra, de verdade, é um pedido mínimo fixo e baixo. Quanto maior for o mínimo do cupom comum no dia, maior a vantagem do VIP. Se os seus pedidos já passam do mínimo do cupom comum e a loja aceita o cupom, o VIP não muda o frete deles. As regras completas do cupom comum estão em <a href="/blog/frete-gratis-amazon-mercado-livre-shopee">frete grátis na Amazon, no Mercado Livre e na Shopee</a>.</p>

<h2>Como saber se o ShopeeVIP compensa para você?</h2>
<p>Dá para responder com o histórico de compras do aplicativo, em poucos minutos:</p>
<ol>
<li><strong>Abra os pedidos dos últimos três meses</strong> e anote o frete que você pagou em cada um que passou de R$ 10.</li>
<li><strong>Limite cada frete a R$ 20.</strong> Se pagou R$ 26 numa entrega, conte R$ 20, porque a diferença continuaria sua.</li>
<li><strong>Some e divida por três.</strong> Essa é a economia média por mês que a assinatura poderia ter dado.</li>
<li><strong>Compare com R$ 9,90.</strong> Deu mais? O frete sozinho paga o plano. Deu menos? Siga para o cupom.</li>
</ol>
<p>Alguns exemplos, com valores hipotéticos de frete, só para mostrar como a conta se comporta:</p>
<table>
<thead><tr><th>Seu mês na Shopee</th><th>Frete que o VIP tiraria</th><th>Saldo depois dos R$ 9,90</th></tr></thead>
<tbody>
<tr><td>4 pedidos pequenos, frete de R$ 8 em cada</td><td>R$ 32,00</td><td>Sobram R$ 22,10</td></tr>
<tr><td>2 pedidos pequenos, frete de R$ 6 em cada</td><td>R$ 12,00</td><td>Sobram R$ 2,10</td></tr>
<tr><td>1 pedido, frete de R$ 7</td><td>R$ 7,00</td><td>Faltam R$ 2,90</td></tr>
<tr><td>1 pedido que já usou o cupom comum</td><td>R$ 0,00</td><td>Faltam R$ 9,90</td></tr>
</tbody>
</table>

<h3>O cupom de R$ 10 já paga a mensalidade?</h3>
<p>No papel, sim: um cupom de R$ 10 contra uma mensalidade de R$ 9,90 deixa 10 centavos de sobra. Na prática, há três condições. A compra precisa passar de R$ 40. O blog da Shopee fala em cupom "de até R$ 10" e manda conferir as categorias em que ele vale. E ele não acumula: o que não foi usado num ciclo não soma com o do seguinte.</p>
<p>O teste honesto é perguntar se você faria aquela compra de R$ 40 sem o cupom. Se faria, ele é economia. Se a compra só apareceu para "não perder o cupom", você gastou R$ 30 para economizar R$ 10. Se ele não entrar no carrinho, as causas mais comuns estão em <a href="/blog/cupom-shopee-e-mercado-livre-como-usar">cupom da Shopee: como usar e por que não funciona</a>.</p>

<h2>ShopeeVIP+ com YouTube Premium: quando compensa?</h2>
<p>O VIP+ compensa para quem já paga o YouTube Premium individual ou decidiu pagar. Pela tabela do último reajuste que encontramos, noticiado pelo Tecnoblog em 2025, o Premium individual custava R$ 26,90 por mês. Contra esse valor, o VIP+ inteiro sai R$ 7,00 mais barato, mesmo que você nunca use um cupom de frete. Confirme o preço do dia na página do YouTube antes de trocar, porque não conseguimos abrir a tabela oficial nesta consulta.</p>
<p>Para quem não liga para anúncio no YouTube, são R$ 10 a mais por mês, R$ 120 no ano, por algo que não faria falta. Fique no plano simples.</p>
<p>Antes de mudar, quatro regras da página da Shopee merecem atenção:</p>
<ul>
<li><strong>A mudança cobra o valor cheio.</strong> Quem está no VIP e sobe para o VIP+ paga os R$ 19,90 inteiros, e um novo ciclo começa naquele dia. Uma parte da imprensa falou em "pagar a diferença", mas a página da loja diz "cobrança integral". Os cupons antigos valem até o fim do ciclo original, e os novos entram na hora. Mesmo assim, trocar perto da renovação desperdiça menos.</li>
<li><strong>Não há volta direta.</strong> Para descer do VIP+ para o VIP é preciso cancelar, esperar o ciclo acabar e assinar de novo.</li>
<li><strong>Quem já tem o Premium cancela antes.</strong> A orientação é encerrar o plano atual do YouTube e ativar o da Shopee com uma conta Google elegível.</li>
<li><strong>O acesso acaba junto.</strong> O YouTube Premium dura enquanto o VIP+ estiver ativo.</li>
</ul>
<p>Há um ponto em aberto. Procuramos nas páginas da Shopee se o YouTube do VIP+ serve para a família inteira ou só para uma conta, e elas não informam. Quem hoje paga o plano família deve perguntar isso no atendimento da loja e guardar a resposta por escrito antes de trocar.</p>

<h3>Cuidado com a mensagem de ativação</h3>
<p>Segundo a Shopee, o link de ativação chega pelo aplicativo, por e-mail ou por WhatsApp. No Android, dá para ativar dentro do próprio aplicativo; no iPhone, as instruções chegam por e-mail, segundo o Mobile Time. Mensagem desse tipo é fácil de imitar. Confirme antes, no aplicativo, que a assinatura está ativa, e nunca informe a senha da conta Google a quem prometer "liberar" o Premium. Os sinais de link falso estão no guia <a href="/guias/grupo-de-ofertas-no-whatsapp-e-seguro">grupo de ofertas no WhatsApp é seguro?</a></p>

<h2>Como assinar e como cancelar o ShopeeVIP?</h2>
<p>Os dois caminhos começam no mesmo lugar do aplicativo. É preciso ter um número de celular cadastrado na conta.</p>
<ol>
<li>Toque em <strong>Eu</strong>.</li>
<li>Abra o banner <strong>ShopeeVIP</strong>. No topo aparecem a situação da assinatura e a data de expiração.</li>
<li>Para assinar, escolha o plano e siga as instruções de pagamento. Para sair, vá até o final da página e toque em <strong>Cancelar assinatura</strong>.</li>
</ol>
<p>A renovação é automática. O blog da Shopee cita pagamento "por cartão ou ShopeePay" num trecho e só cartão de crédito em outro, então confira as opções na sua tela. Depois de cancelar, os benefícios continuam até o fim do ciclo já pago. Vale tirar um print da confirmação.</p>

<h3>E se eu ganhei um mês grátis?</h3>
<p>O mês grátis também vira cobrança se você não cancelar. O programa de indicação que a Shopee publicou para o período de 24 de agosto a 31 de dezembro de 2026 dava 1 mês a quem entrava por convite e avisava que, no fim do teste, a assinatura "será renovada automaticamente pelo valor da assinatura vigente". A regra serve de alerta para qualquer campanha parecida: no dia em que ativar, anote a data de expiração que aparece no topo da página.</p>

<h3>Dá para receber o dinheiro de volta?</h3>
<p>A central de ajuda e o blog da Shopee não falam em reembolso do mês em andamento; dizem só que os benefícios seguem até o fim do ciclo. Para os primeiros dias, existe a lei. O art. 49 do Código de Defesa do Consumidor (Lei 8.078/1990) diz que "o consumidor pode desistir do contrato, no prazo de 7 dias a contar de sua assinatura ou do ato de recebimento do produto ou serviço", quando a contratação é feita fora do estabelecimento comercial. O artigo fala em produto e em serviço, e na nossa leitura alcança a assinatura feita pelo aplicativo. Como ele funciona em detalhe está em <a href="/blog/direito-de-arrependimento-compra-online">direito de arrependimento na compra online</a>.</p>

<h2>ShopeeVIP, Meli+ ou Amazon Prime: qual escolher?</h2>
<p>Escolha pela loja em que você já compra, porque o frete de uma assinatura não serve na outra. O que muda entre elas é o tipo de limite:</p>
<table>
<thead><tr><th>Assinatura</th><th>Onde o frete vale</th><th>Limite principal</th></tr></thead>
<tbody>
<tr><td>ShopeeVIP</td><td>Pedidos acima de R$ 10</td><td>Até R$ 20 de desconto por frete</td></tr>
<tr><td>Meli+</td><td>Produtos a partir de R$ 19 com a etiqueta Meli+</td><td>Até R$ 15 por envio</td></tr>
<tr><td>Amazon Prime</td><td>Produtos com o selo Prime, sem valor mínimo</td><td>O que o vendedor envia por conta própria fica de fora</td></tr>
</tbody>
</table>
<p>As contas das outras duas estão em <a href="/blog/meli-mais-vale-a-pena">Meli+ vale a pena?</a> e <a href="/blog/amazon-prime-vale-a-pena">Amazon Prime vale a pena?</a> Ter mais de uma só se justifica quando cada uma passa na conta sozinha.</p>

<h2>Assinar o ShopeeVIP deixa a compra mais segura?</h2>
<p>A assinatura mexe no frete, nos cupons e na fila do atendimento, e nada na lista de benefícios fala da qualidade do vendedor. Quem escolhe a loja continua sendo você. No Tem Descontos, quando a Shopee informa os dados do produto, a nossa seleção descarta o que tem nota abaixo de 4,5 ou menos de 50 vendas e, de R$ 1.000 para cima, o que não é de loja oficial ou indicada. Você pode usar a mesma régua no aplicativo, e ela está explicada em <a href="/blog/como-saber-se-loja-da-shopee-e-confiavel">como saber se a loja da Shopee é confiável</a>.</p>
<p>Também não deixe o frete grátis esconder o preço. Um produto R$ 12 mais caro com frete zerado perde para outro com frete de R$ 8. Compare o total da última tela, como no guia <a href="/guias/como-saber-se-a-promocao-e-verdadeira">como saber se a promoção é verdadeira</a>. Por transparência: somos afiliados da Shopee nas ofertas de produto, e este post não tem link de afiliado para a assinatura.</p>

<h2>Resumo para decidir</h2>
<ul>
<li><strong>Assine o VIP</strong> se a média de frete dos últimos três meses, em pedidos acima de R$ 10, passa de R$ 9,90 por mês.</li>
<li><strong>Pense no VIP+</strong> se você já paga o YouTube Premium individual ou ia assinar.</li>
<li><strong>Fique sem</strong> se compra pouco, ou se o cupom de frete comum já resolve os seus pedidos.</li>
<li><strong>Na dúvida</strong>, assine num mês de compras, anote a data de renovação e refaça a conta antes dela.</li>
</ul>`,
  },
];

export function post(slug: string): Post | undefined {
  return POSTS.find((p) => p.slug === slug);
}

/** posts mais recentes primeiro */
export const POSTS_ORDENADOS = [...POSTS].sort((a, b) => b.dataPublicacao.localeCompare(a.dataPublicacao));

export function dataPorExtenso(iso: string): string {
  return new Date(`${iso}T12:00:00-03:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
}

/** tempo de leitura medido no texto, 200 palavras por minuto */
export function tempoLeitura(p: Post): number {
  const palavras = p.conteudo.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(palavras / 200));
}
