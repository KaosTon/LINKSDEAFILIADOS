# gpu-porteiro: a porta da máquina de GPU para a nuvem (17 e 18/12/2026)

Worker da Cloudflare (`gpu-porteiro`, em `gpu-porteiro.tons217.workers.dev`) que deixa as sessões do Claude na
nuvem e as automações gerarem imagem na máquina de GPU do Wellington (AWS, `us-east-1`), sem Gemini e sem o PC
dele ligado. A máquina continua sem porta aberta: um túnel de saída (cloudflared, túnel `gpu-l40s`) leva só a API
de imagem até a Cloudflare, e uma regra de firewall da zona só deixa o Worker chamar esse endereço.

## Para quem pede imagem

Cabeçalho `Authorization: Bearer <chave>` (network secret do ambiente das sessões; o proxy põe sozinho).

- `POST /pedir` `{prompt, largura, altura, modelo: "qwen"|"flux", rotulo}` devolve `{id}` na hora.
- `GET /item/{id}` devolve `{estado: pendente|enviando|gerando|concluido|erro, atrasado, erro, ...}`.
- `GET /imagem/{id}` devolve o PNG (guardado 14 dias).
- `GET /fila` mostra a máquina e os itens das últimas 24 h. `GET /saude` diz se a máquina está no ar. O campo `maquina`
  do `/fila` é a última vez que o relógio falou com a máquina (só muda quando há pedido): para o estado de agora, use
  `/maquina`.
- `GET /maquina` (22/12/2026) é o jeito de conferir se ela está desligada: devolve o `estado` da máquina na AWS
  (`stopped`, `pending`, `running`, `stopping`), `ligada_desde` (a última vez que foi ligada), `pode_desligar` (ensaio
  com `DryRun`: `pode` ou `sem_permissao`, e nesse caso `usuario_aws` com o nome do usuário IAM), `manter_ate` e `vigia`
  (a memória da trava). Com a máquina ligada, traz também `fila_da_maquina` (a resposta crua do `/saude` dela) e
  `leitura` (como a trava entendeu: `livre`, `ocupada`, `desconhecida` ou `sem_resposta`).
- `POST /manter?min=N` (até 240; padrão 120) segura a trava de desligamento. Aceita a chave da máquina no cabeçalho
  `X-Chave` (a mesma da API dela) ou a chave do cliente. `min=0` solta. Desde 23/12/2026 quase não é preciso: sessão do
  PC e manutenção já deixam o `livre` da máquina em `false`, e o chat da máquina não mexe com chave, então não chama.
- `POST /teste-aviso` manda um aviso de teste para o celular e devolve o que o ntfy respondeu.

Os scripts prontos: `site/scripts/capas-fila.py` (blog do Tem Descontos) e `scripts/capa.py` (repositório
ianovidades). Prompt em inglês, sem pedir texto na imagem, e olhar toda imagem antes de publicar.

**Quem coleta a capa que não saiu na hora** (23/12/2026): a própria rodada que pediu, que continua por até 60
minutos depois de publicar com a capa provisória (`--coletar --esperar 9`, repetido), e toda rodada seguinte, no
começo. Não existe coletor avulso funcionando. Uma rotina agendada só para coletar precisa de duas coisas ao mesmo
tempo: rodar no ambiente **Default** (é o que tem a chave do porteiro) e ter os repositórios anexados à rotina pelo
Wellington, na página da rotina (rotina criada pelo chat nasce sem repositório, e o `add_repo` não funciona em
rodada sem ninguém olhando). O coletor de 2 em 2 horas criado em 18/12 rodava no ambiente "Tem Descontos", que não
alcança o porteiro: lia a fila, mas nunca conseguiria buscar uma foto. Ele e o substituto estão desligados. Só
religar um coletor depois de ver, numa rodada de verdade, ele ler a fila e falar com o porteiro.

## Como funciona por dentro

- O pedido vira linha na tabela `itens` do D1 `gpu-fila`. Um Cron Trigger roda a cada minuto.
- Máquina parada e há pedido: `StartInstances`. `InsufficientInstanceCapacity` (AWS sem vaga, comum, dura de 10 a
  25 minutos) não é erro: tenta de novo no minuto seguinte, sem limite.
- Máquina no ar: reserva o item (pendente para enviando, de forma atômica, para nunca mandar duas vezes), chama
  `POST /gerar` com `desligar_apos_min: 5`, guarda o id da máquina e acompanha `/status`. Pronto: baixa o PNG para
  o KV `gpu-fila-resultados`. `/status` 404 (máquina reiniciou): o item volta para pendente.
- Item com mais de 6 horas: aviso no ntfy do Wellington, e continua tentando.
- A máquina se desliga sozinha, pelo temporizador de ociosidade dela, 5 minutos depois que a fila esvazia. Com a fila
  do porteiro vazia, de 10 em 10 minutos ele olha a máquina na AWS (`DescribeInstances`); função `vigiarOciosa`,
  memória no KV (chaves `ociosa` e `manter_ate`, escritas só quando mudam).
- **Aviso de 3 horas:** ligada há 3 horas sem pedido do porteiro, aviso no ntfy do Wellington ("Máquina de GPU ligada
  sem pedido"), repetido a cada 6 horas, nunca das 23h às 7h. Vale para qualquer sessão, inclusive a de outro chat.
- **Trava de desligamento (aprovada pelo Wellington em 22/12/2026, depois de explicados a permissão e o risco):** só
  vale quando o porteiro usou a máquina desde que ela foi ligada (item do D1 mexido depois do `launchTime` da AWS; se
  alguém religar a máquina, a trava sai sozinha). A cada checagem (de 10 em 10 minutos), pergunta à máquina se ela
  está livre (`/saude`).
  - **O que vale como livre (23/12/2026, regra pedida pelo chat da máquina):** a resposta
    `{"ok":true,"na_fila":0,"gerando":0,"livre":true}`, com os quatro campos assim. `na_fila` e `gerando` só enxergam
    o que entra pelo `POST /gerar`; o campo `livre` é o que cobre o resto: a máquina só manda `true` com fila vazia,
    nada gerando, placa parada, sem sessão do PC (ComfyUI direto, Estúdio IA, modelo de conversa), sem manutenção e sem
    uso nos últimos 3 minutos, e manda `false` quando não sabe. Ela atualiza o campo a cada 2 minutos.
  - **Livre** em checagens seguidas por 30 minutos depois do último pedido do porteiro (na prática, de 30 a 40
    minutos): `StopInstances` e aviso "Desliguei a máquina de GPU".
  - **Ocupada** (`livre` `false`, fila com item ou algo gerando): não desliga, não avisa, e a contagem zera. Se ficar
    assim por horas, vale o aviso de 3 horas.
  - **Sem resposta, sem o campo `livre`, campo de outro tipo ou resposta diferente:** NÃO desliga e avisa uma vez
    ("ligada e não sei se está em uso").
  - **A AWS recusa o desligamento:** não desligou. A própria máquina se protege contra desligamento enquanto a placa ou
    a fila estão ocupadas, e o `livre` pode estar até 2 minutos atrasado; também pode ser falta de permissão ou erro
    passageiro. A contagem dos 30 minutos recomeça dali. Uma recusa sozinha não vira aviso; a segunda seguida (meia
    hora depois, com a máquina dizendo `livre` o tempo todo) vira "Não consegui desligar", uma vez, com o motivo. Ele
    continua tentando de meia em meia hora.
  - `POST /manter` segura a trava.
  **Limites conhecidos:** a trava acredita no que a máquina diz (se o `livre` vier `true` errado, quem segura é a
  proteção dela na AWS); entre uma checagem e outra passam 10 minutos, então um uso curto que acabou há mais de 3
  minutos não zera a contagem; e numa sessão em que o porteiro não pediu nada a trava não age (só o aviso de 3 horas).
- **Permissão na AWS:** o usuário IAM do porteiro precisa de `ec2:StopInstances` nessa instância, além de
  `StartInstances` e `DescribeInstances`. Liberada pelo chat da máquina em 23/12/2026 (conferido às 10h17 pelo ensaio
  do `/maquina`: `pode_desligar: pode`). Até 22/12 não tinha, e a trava só avisava.
- **Avisos no celular:** o ntfy recusa parte dos pedidos que saem da Cloudflare (HTTP 429, limite diário por IP, que é
  dividido com outros clientes) e às vezes nem responde. Por isso o aviso do vigia espera no máximo 8 segundos e só é
  marcado como dado quando o ntfy aceita; recusado, sai na checagem seguinte (10 minutos depois). O aviso de capa
  atrasada (6 horas) ainda usa o envio antigo, que não confere a resposta.

## Incidente de 18 a 22/12/2026: máquina ligada 91 horas

Em 18/12 às 13h33, a instalação do "desligamento rápido pedido pela nuvem" na máquina gravou um ajuste no temporizador
de ociosidade (`/etc/systemd/system/ia-ocioso.timer.d/rapido.conf`) com a linha `OnUnitActiveSec=` vazia, que apaga
também o `OnBootSec`. No boot seguinte (17h19, ligado por este Worker para um pedido de imagem das 16h49, uso normal)
a checagem de ociosidade nunca rodou, e a máquina ficou ligada até 22/12, 12h18 (cerca de 91 horas para uns 60 minutos
de trabalho). Corrigido na máquina em 22/12 com `OnBootSec=5min` no mesmo arquivo: quem reescrever esse arquivo
precisa manter essa linha. Sinal que passou despercebido: depois de 18/12, os pedidos diários ficavam prontos em 1 a 2
minutos, sem o tempo de ligar. O aviso de 3 horas e a trava de desligamento (acima) nasceram disso. No horário do
incidente, a trava teria desligado a máquina 35 minutos depois da primeira foto e de novo depois do lote da noite
(caso B do teste).

## Segredos (todos como Secret no Worker; nunca em arquivo, commit ou chat)

`CHAVE_CLIENTE` (quem pede), `CHAVE_MAQUINA` (cabeçalho `X-Chave` da API da máquina), `CHAVE_TUNEL` (cabeçalho que
a regra de firewall exige), `AWS_ACCESS_KEY_ID` e `AWS_SECRET_ACCESS_KEY` (usuário IAM que liga e consulta essa
máquina; para a trava, também desliga), `NTFY_TOPICO`. O endereço do túnel fica na variável `ORIGEM` do Worker e não deve ser escrito em lugar
nenhum.

**Para trocar só o código, usar `PUT /accounts/{id}/workers/scripts/gpu-porteiro/content`** (metadata só com
`main_module: "worker.js"`): ele não mexe em variáveis, segredos, KV, D1 nem no relógio (feito assim em 22/12, conferido
depois em `/settings` e `/schedules`). Publicação completa pela API: mandar `keep_bindings: ["secret_text"]` e conferir
a lista de segredos depois (em 17/12 uma publicação apagou variáveis que tinham sido salvas sem marcar "Segredo").

## Código e teste (22 e 23/12/2026)

`infra/cloudflare/gpu-porteiro/worker.mjs` é a cópia do que está no ar (versão 17, de 23/12; na Cloudflare o módulo se
chama `worker.js`). `infra/cloudflare/gpu-porteiro/teste.mjs` roda esse arquivo de verdade com AWS, máquina, ntfy, KV
e D1 simulados e relógio falso: o dia normal, o incidente de 18/12, outro chat usando a máquina, manutenção, máquina
muda, formatos do `/saude`, sessão do PC por fora da fila (K), a AWS recusando o desligamento (L), ntfy recusando e as
rotas. Com o código antigo como segundo argumento, mostra também o que ele faria nos casos K e L. Como mudar o
porteiro sem susto:

1. Baixar o código que está no ar (módulos da versão ativa, ver abaixo) e conferir que é igual ao `worker.mjs`.
2. Mudar o `worker.mjs`, rodar o teste (o modo de usar está no começo dele) e acrescentar o caso novo.
3. Publicar pelo `/content` exatamente o arquivo testado e conferir pelo sha256 que a versão ativa é igual a ele. Um
   jeito que não depende de copiar o arquivo inteiro (usado em 23/12): na mesma chamada da API, baixar o módulo que
   está no ar, conferir o sha256 dele, aplicar as trocas de linha, conferir que o sha256 do resultado é o do arquivo
   testado e só então enviar. Se algum sha não bater, não envia nada.
4. Conferir `/settings` (11 ligações), `/schedules` (relógio de 1 minuto), `GET /maquina` e as execuções do relógio
   (GraphQL da Cloudflare, `workersInvocationsScheduled` com `scriptName: "gpu-porteiro"`: uma por minuto, `success`).
   De dentro de uma sessão do Claude não dá para testar a rota sem chave: o proxy põe a chave em todo pedido.

A versão ativa sai em `GET .../gpu-porteiro/deployments`; os módulos dela, em
`GET /accounts/{id}/workers/workers/gpu-porteiro/versions/{versão}?include=modules`.

**Para voltar a uma versão anterior** (feito em 22/12): `POST .../gpu-porteiro/deployments` com a versão a 100% e, em
seguida, reenviar o mesmo código pelo `/content`. Motivo: `content/v2` devolve a última versão ENVIADA, não a que está
no ar, e a próxima edição partiria do código errado. Conferir pelo `etag` do código (`resources.script.etag`) que a
versão nova é igual à antiga.

Histórico da trava em 22/12: às 19h19 uma primeira versão foi publicada sem o OK do Wellington, ficou 5 minutos no ar
sem permissão para agir e foi retirada (versões 12 e 13). Com o OK dele, a versão testada entrou às 20h33 (versão 14);
as versões 15 e 16 só mexeram no aviso de teste e no tempo máximo de espera do ntfy.

Em 23/12 o chat da máquina liberou a permissão de desligar e pediu o ajuste antes de a trava valer: só desligar com
`livre` `true` por 30 minutos seguidos (campo ausente, `false` ou resposta diferente não desliga), e tratar a recusa
da AWS como "não desligou". Entrou às 10h40 (versão 17), depois de 90 casos do teste passarem. Entre 10h08 (ainda
sem permissão) e 10h40 a versão 16 ficou no ar com a regra antiga, parte desse tempo já com a permissão; não houve
pedido do porteiro nesse intervalo e a trava não agiu.
