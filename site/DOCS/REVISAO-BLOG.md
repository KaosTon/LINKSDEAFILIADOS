# Revisão dos 10 primeiros posts (18/10/2026)

Os posts estão no ar só com `noindex` e mostram "revisão pendente". Para tirar isso, o Wellington lê
cada post e confere os pontos abaixo; depois preenchemos `revisadoEm` em `src/data/blog.ts`.

**Por que esta lista existe:** na sessão em que os posts foram escritos, a rede bloqueou a abertura
direta dos sites oficiais (Planalto, gov.br, Banco Central, Receita, Procon, Amazon, Mercado Livre,
Shopee, CONAR). Cada lei e regra foi conferida pelo trecho que a busca mostra da própria página
oficial, mas nenhuma página foi lida inteira. O detalhe de cada fonte (URL e frase) está em
`DOCS/fontes-blog/notas-a.md` a `notas-d.md`. O que não deu para confirmar ficou fora do texto ou
escrito como "varia".

## O que conferir antes de aprovar (abrir a fonte e ler)

### Mais importante (muda rápido ou é número que o leitor usa)
1. **Taxa de importação** (`taxa-de-importacao-compra-internacional`): a regra de 2026 citada
   (imposto de 0% até US$ 50 no Remessa Conforme desde 12/05/2026, 60% com desconto de US$ 30 de
   US$ 50,01 a US$ 3.000, MP 1.357/2026). Abrir a página "Novas Regras" da Receita Federal. A
   exposição de motivos da MP fala em desconto de US$ 20 e a tabela da Receita em US$ 30: confirmar.
2. **Pix ou cartão** (`pix-ou-cartao-compra-online`): prazos do MED (pedido até 80 dias, 7 dias de
   análise, MED 2.0 obrigatório desde 02/02/2026). Abrir a página do MED no bcb.gov.br.
3. **Link de afiliado** (`link-de-afiliado-o-preco-muda`): a nova edição do Guia do CONAR para
   influenciadores (2026). A data de vigência foi tirada do texto por não estar confirmada.

### Leis (conferir no texto compilado do Planalto)
4. CDC art. 49 (arrependimento), art. 18 e §§ (vício, 30 dias), art. 26 (30 e 90 dias),
   art. 50 (garantia contratual), Decreto 7.962/2013 art. 5º, Lei 13.455/2017.

### Regras das lojas (conferir na central de ajuda de cada uma)
5. Tabela de devolução por loja no post de arrependimento (Amazon, Mercado Livre, Shopee, Magalu).
6. Compra Garantida do Mercado Livre: 28 dias para produto que não chegou e 30 dias para produto novo.
7. Garantia de A a Z da Amazon: quando cobre e como pedir (sem prazos de devolução no texto).
8. Shopee: Garantia Shopee (o texto diz que o prazo exato aparece no pedido), Lojas Oficiais e
   Vendedor Indicado, e o limite de 1 cupom de vendedor + 1 de frete + 1 de desconto por compra.
9. O texto usa "Shopee Mall" como nome usado entre afiliados; no Brasil a Shopee fala em
   "Lojas Oficiais". Se preferir, troco tudo para "Loja Oficial".

### Seu nome e sua história
10. A bio do autor (página Sobre e fim de cada post) e as frases em primeira pessoa: "como
    engenheiro, eu desconfio de número sem conta" (Black Friday e Shopee) e o parágrafo "por que
    eu criei o Tem Descontos" (link de afiliado). Trocar o que não soar como você.

## Revisão feita em 19/10/2026 (a pedido do Wellington: "Pode revisar você mesmo. Igual virtus faz")

O agente refez a checagem de cada afirmação dos 10 posts com buscas independentes, uma frente por
lote, aceitando só trecho de domínio oficial (Planalto, gov.br, bcb.gov.br, Receita, Procon, central
de ajuda da loja) ou duas fontes independentes que concordam. A rede desta sessão ainda bloqueia a
abertura direta desses sites (DNS), então a régua foi o trecho oficial indexado. Resultado: todos
os 10 com `revisadoEm: "outubro de 2026"` e `dataRevisao: "2026-10-19"`, depois destas correções:

- **Taxa de importação:** incluída a Lei 15.502/2026 (conversão da MP em 10/09/2026, autoriza a
  Fazenda a baixar a faixa de 60% para até 30%, ainda sem ato). US$ 30 confirmado como desconto
  atual (US$ 20 era a regra de 2024). Tirada a frase "o cupom reduz a base do imposto": a própria
  Shopee se contradiz.
- **Pix ou cartão:** fatos confirmados (80 dias, 7 dias, MED 2.0 em 02/02/2026 pelo Voto BCB 49/2026,
  IN BCB 766). Só ajuste de concordância.
- **Arrependimento:** Shopee conta 7 dias a partir do recebimento; tirada a frase solta "vale contra
  loja que vende para o Brasil"; "antes de postar" virou "antes de enviar o produto".
- **Defeito:** os 30 dias do art. 18 § 1º contam da reclamação ou da entrega na assistência (a lei não
  fixa o início; Procon-SP).
- **Shopee confiável / Cupom:** "Shopee Mall" saiu de todo o blog (no Brasil é "Loja Oficial"); a meta
  do Vendedor Indicado ficou "a central de ajuda não informa"; exceção do cupom de frete nas
  categorias restritas; suporte é o da plataforma, não o chat da loja.
- **Compra Garantida / A a Z / Link de afiliado:** devolução coberta pela A a Z é quando o vendedor
  não responde em 2 dias úteis; afiliado não vê "dados pessoais" (vê o item comprado); regra da
  Amazon sobre preços completada; "sempre que a loja permite" na conferência de preço.

**Risco de negócio achado na revisão (não é texto):** a página oficial "O que fazer e não fazer no
Programa de Associados" da Amazon (amazon.com.br/b?node=104008255011) traz restrições a link em app
de mensagem privado, a preço e porcentagem de desconto nas comunicações e a sites só de ofertas.
**Resolvido em 19/10/2026:** o Wellington falou direto com a Amazon e está liberado postar Amazon
no grupo como hoje. Não levantar de novo.

## Lote 2: posts 11 a 16 (10/11/2026)

Pedido do Wellington: "pode fazer todos mas com padrão de qualidade revisado e confirmado". Seguiu o
mesmo rito do lote 1 (19/10/2026): pesquisa por frente, texto escrito só com o que tinha fonte, e
depois uma revisão independente (dois revisores que não participaram da escrita) refazendo a
checagem de cada número, data, citação e URL. A rede ainda bloqueia a abertura direta dos sites
oficiais, então a régua foi o trecho oficial indexado ou duas fontes independentes que concordam.
Fontes e frases em `DOCS/fontes-blog/notas-e.md`.

Resultado da revisão: nenhum erro de fato nos posts de histórico de preço, esquenta, Cyber Monday e
cashback; dois erros corrigidos (exceção de Móveis no frete do Magalu; nome da campanha
"A Maior Liquida do Ano" da Shopee). Ajustes de precisão aplicados:

- **Histórico de preço:** Buscapé passou a "de 40 dias a 1 ano, conforme a página"; os 76,47% do
  Procon-SP são dos que costumam comprar na Black Friday; a recomendação dos 60 dias foi enviada a
  empresas com mais reclamações; a frase da cartilha da Senacon virou paráfrase (sem aspas).
- **Esquenta:** datas da Amazon atribuídas ao InvestNews; parcelamento do Mercado Livre com a
  condição (cartão Mercado Pago, produtos selecionados).
- **Cyber Monday:** link da CNBC trocado pelo que a busca indexa.
- **Frete grátis:** Amazon "para quem já é cliente"; Meli+ sem valor de teto (as páginas divergem
  entre R$ 20 e R$ 15); ShopeeVIP "por mês"; fonte da queda de R$ 79 para R$ 19 (06/06/2025).
- **Cashback:** tirado o "2 a 15 dias" do Méliuz (as páginas divergem entre 10 e 15); frase do
  Méliuz virou paráfrase; Inter com a condição do pagamento (cartão Inter, Pix ou débito).
- **Calendário:** tirados o "9.9 foi a maior" e o faturamento do 11.11 de 2025 (fontes divergem);
  ficou a projeção da Confi para 2026.

Os 6 entraram com `revisadoEm: "novembro de 2026"`. Se preferir ler antes de indexar, é só apagar
essa linha do post em `src/data/blog.ts` (volta a "revisão pendente" e noindex).

### O que vale o Wellington bater o olho (muda rápido)
1. **Frete grátis:** os mínimos (Amazon R$ 19, Mercado Livre R$ 19, Magalu R$ 99) e o ShopeeVIP.
   Abrir a ajuda de cada loja.
2. **Esquenta:** as datas das campanhas de 2026 na tabela (vieram da imprensa, não da loja).
3. **Cashback:** mínimo de resgate de R$ 20 no Méliuz e na Cuponomia; prazos do Inter.
4. **Frases em primeira pessoa:** "como engenheiro, eu só acredito no desconto depois dessa conta"
   (histórico), "eu comparo o total e o prazo" (frete), "eu coloco um desconto na conta do
   cashback" (cashback), "eu gosto do calendário" (calendário). Trocar o que não soar como você.
5. **Cashback, seção "O Tem Descontos dá cashback?":** diz que, se a pessoa ativar cashback antes
   de comprar, a comissão vai para o programa de cashback e "sem problema". Confirmar se é esse o tom.

## Lote 3: posts 17 a 19 (11/11/2026)

Mesmo rito do lote 2: pesquisa por frente, texto só com o que tinha fonte e revisão independente
(revisor que não participou da escrita). Fontes em `DOCS/fontes-blog/notas-f.md`. A revisão não achou
erro de número, data, artigo de lei ou decisão. Ajustes aplicados:

- **Preço errado:** tirada uma vírgula da citação do art. 30 (a versão da Câmara e a do STJ não têm);
  "cancelar pedido já pago" virou "cancelar indevidamente"; "a loja tem de cumprir" e "vale o menor"
  viraram "em regra"; a decisão do STJ sobre erro grosseiro ficou como "pode afastar".
- **Compra que não chegou:** "o reembolso é certo" virou "é direito previsto em lei"; o critério do
  dano moral ficou como ofensa que vá além do aborrecimento; fonte da Senacon trocada pela nota de 2025.
- **Site confiável:** a frase "se falhar em uma delas, não compre" ficou restrita a endereço, CNPJ e
  lista do Procon (as outras checagens não reprovam sozinhas).

Os 3 entraram com `revisadoEm: "novembro de 2026"`.

### O que vale o Wellington bater o olho
1. **Prazos das lojas no post da compra que não chegou** (Amazon: 1 dia útil, 30 e 90 dias; Magalu:
   7 dias corridos; Mercado Livre: 28 dias). O revisor não conseguiu confirmar os da Amazon e do Magalu
   em página oficial aberta; vieram de trecho de busca. Abrir a ajuda de cada loja.
2. **Lista do Procon-SP:** em 2026 uma portaria ampliou a lista para perfis de rede social e pode ter
   mudado o nome. O post usa "Evite esses sites".
3. **Opinião na sua voz:** a seção "Vale a pena correr atrás de erro de preço?" responde "não", em
   primeira pessoa. Confirmar se é a sua posição.

## Lote 4: posts 20 a 22, pontes entre os sites (13/11/2026)

Três posts que se sustentam sozinhos e têm UM link no meio do texto para outro site do Wellington, com
a relação de dono dita na frase. Entraram SEM `revisadoEm` (ficam com `noindex` e fora do sitemap).
Nesta sessão as páginas oficiais abriram: cada número, prazo e artigo foi lido na fonte em 13/11/2026
(Planalto texto compilado, Anatel, SUSEP, Anvisa, Senacon, AGU). Sem revisor independente na escrita; a revisão independente veio depois, no mesmo dia, e os ajustes dela
estão aplicados (consulta pelo painel, regra de transição da Anvisa com as duas condições, defeito oculto do
art. 26, § 3º, conta da garantia estendida). Os links de entrada em posts já revisados foram desfeitos: a
entrada dos 3 posts é pelos guias (campo `servico`) e por links entre eles.

### Travas para marcar `revisadoEm` (não marcar antes)
- **TV box:** abrir o painel no navegador antes de marcar `revisadoEm`
  (`informacoes.anatel.gov.br/paineis/certificacao-de-produtos/consulta-de-produtos`). Em 13/11/2026 o painel
  estava em manutenção e o link antigo do SCH cai em tela de login. Conferir o campo "Nº Homologação", a busca
  por solicitante e fabricante, e se existe o filtro por tipo "Smart TV Box" (o post não afirma o filtro).
- **TV box:** conferir que `iptvdacasa.com.br/blog/qual-aparelho-comprar-para-iptv/` está no ar com o post
  (em 13/11/2026 o endereço respondia com a página inicial do IPTV da Casa).
- **Garantia estendida:** só marcar `revisadoEm` depois que o post da Virtus
  `seguro-celular-vs-garantia-estendida` estiver corrigido (em 13/11/2026 ele dizia que garantia estendida não
  é seguro, o contrário deste post e da SUSEP).

### O que conferir antes de aprovar
1. **Garantia estendida** (`garantia-estendida-vale-a-pena`): a Circular SUSEP 659/2022 foi lida inteira
   no PDF oficial (arts. 6º a 22) e a página da SUSEP (modificada em 20/12/2024) repete as regras. NÃO
   CONFIRMEI no cadastro de normas da SUSEP se houve alteração depois; a busca não achou revogação. A
   Resolução CNSP 436/2022 ficou FORA do texto: não abri o texto oficial dela.
2. **TV box** (`tv-box-homologado-anatel-como-saber`): o texto da Resolução Anatel 780/2025 não abriu
   (site de legislação da Anatel em manutenção). O post só diz o que a notícia da Anatel de 01/08/2025 e
   a da AGU de 08/05/2026 dizem, sem citar número de resolução nem artigo. A frase "aparelho que depende
   de endereço bloqueado pode deixar de funcionar" está marcada no texto como leitura nossa, não da Anatel.
3. **Whey e creatina** (`whey-e-creatina-como-saber-se-e-original`): o portal de consultas da Anvisa não
   abre sem navegador; os campos de busca não foram conferidos na tela. Abrir
   `consultas.anvisa.gov.br/#/alimentos/` e ver se a busca por nome do produto e por empresa existe.
   A tabela do custo por grama usa números inventados (está dito no texto): confirmar se pode ficar.
4. **Frases dos links de ponte:** conferir se a descrição de cada site está como você quer (IPTV da Casa:
   "ele é só um player, não vende nem fornece listas nem canais", com link para o guia de qual aparelho comprar; Virtus: "corretora de seguros que é do mesmo
   dono deste site"; EvolProt: "sistema para nutricionistas e personal trainers que é do mesmo dono").
5. **Opinião na sua voz:** as três perguntas para decidir a garantia estendida e a frase "eu não vou
   cravar aqui que todo aparelho de uma marca é regular".

### Revisão independente de 24/12/2026: os três liberados
Ficaram 40 dias com `noindex` à espera desta conferência. Um revisor que não escreveu os textos abriu as fontes, e a
sessão conferiu de novo cada correção na página oficial antes de aplicar. Entraram com `conferidoEm: "dezembro de 2026"`
(nunca `revisadoEm`: o Wellington ainda não leu).
- **Travas da lista acima, resolvidas:** o painel da Anatel abriu e o passo a passo foi refeito nele, em computador e em
  celular; os posts do IPTV da Casa e do EvolProt estão no ar; o post da Virtus já diz que garantia estendida é seguro.
- **TV box, o que estava errado:** o filtro se chama "Número de Homologação" e só acha com os 12 dígitos **sem hífen e com
  o zero da frente** (com hífen o painel responde que não existe); faltava mandar olhar o "Status do Requerimento", porque
  há aparelho de marca conhecida com homologação suspensa; a regra dos marketplaces já vale desde 04/12/2025 (Resolução
  780/2025). A frase entre aspas de maio de 2026 virou paráfrase: a página da Anatel pede CAPTCHA e não deu para conferir.
- **Whey e creatina, o que estava errado:** a consulta se faz pelo número do processo do rótulo, e a resposta é "Ativo" ou
  "Inativo"; quem responde pelo produto só comunicado é a vigilância da cidade do **fabricante**, não a de quem compra; a
  denúncia é pelo Fala.BR. A tela do portal da Anvisa barra acesso automático: o post só usa os passos que a própria
  Anvisa publica.
- **Garantia estendida:** título e FAQ corrigidos, e entraram a Resolução CNSP 436/2022 e o julgado do STJ, os dois lidos
  no texto oficial.
- **Para o Wellington bater o olho quando puder** (itens 4 e 5 acima): as frases que falam dos outros sites dele e as
  opiniões em primeira pessoa.
