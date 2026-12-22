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
- `GET /maquina` (22/12/2026) devolve `{estado}` da máquina na AWS (`stopped`, `pending`, `running`, `stopping`), pela
  `DescribeInstances`, sem falar com a máquina: é o jeito de conferir se ela está desligada.

Os scripts prontos: `site/scripts/capas-fila.py` (blog do Tem Descontos) e `scripts/capa.py` (repositório
ianovidades). Prompt em inglês, sem pedir texto na imagem, e olhar toda imagem antes de publicar.

## Como funciona por dentro

- O pedido vira linha na tabela `itens` do D1 `gpu-fila`. Um Cron Trigger roda a cada minuto.
- Máquina parada e há pedido: `StartInstances`. `InsufficientInstanceCapacity` (AWS sem vaga, comum, dura de 10 a
  25 minutos) não é erro: tenta de novo no minuto seguinte, sem limite.
- Máquina no ar: reserva o item (pendente para enviando, de forma atômica, para nunca mandar duas vezes), chama
  `POST /gerar` com `desligar_apos_min: 5`, guarda o id da máquina e acompanha `/status`. Pronto: baixa o PNG para
  o KV `gpu-fila-resultados`. `/status` 404 (máquina reiniciou): o item volta para pendente.
- Item com mais de 6 horas: aviso no ntfy do Wellington, e continua tentando.
- **O Worker nunca desliga a máquina**, e não tem permissão para isso na AWS (o usuário IAM dele só liga e consulta).
  Ela se desliga sozinha, pelo temporizador de ociosidade dela, 5 minutos depois que a fila esvazia. Dar ao Worker o
  poder de desligar é decisão do Wellington: em 22/12/2026 uma trava assim (parar a máquina ociosa com `StopInstances`)
  foi publicada sem o OK dele, ficou 5 minutos no ar sem permissão para agir e foi retirada. Para adotar um dia: OK
  dele, permissão `ec2:StopInstances` na instância e combinar antes com o chat que cuida da máquina (trabalho feito
  por fora da fila não aparece no `/saude`).
- Fila vazia: o Worker não fala com a máquina (não atrapalha o desligamento dela). De 10 em 10 minutos, só pergunta à
  AWS (`DescribeInstances`) se ela está ligada. Ligada há 3 horas sem pedido do porteiro: aviso no ntfy do Wellington
  ("Máquina de GPU ligada sem pedido"), repetido a cada 6 horas enquanto continuar ligada, nunca das 23h às 7h.
  Memória no KV, chave `ociosa` (escreve só quando muda). Função `vigiarOciosa` (22/12/2026).

## Incidente de 18 a 22/12/2026: máquina ligada 91 horas

Em 18/12 às 13h33, a instalação do "desligamento rápido pedido pela nuvem" na máquina gravou um ajuste no temporizador
de ociosidade (`/etc/systemd/system/ia-ocioso.timer.d/rapido.conf`) com a linha `OnUnitActiveSec=` vazia, que apaga
também o `OnBootSec`. No boot seguinte (17h19, ligado por este Worker para um pedido de imagem das 16h49, uso normal)
a checagem de ociosidade nunca rodou, e a máquina ficou ligada até 22/12, 12h18 (cerca de 91 horas para uns 60 minutos
de trabalho). Corrigido na máquina em 22/12 com `OnBootSec=5min` no mesmo arquivo: quem reescrever esse arquivo
precisa manter essa linha. Sinal que passou despercebido: depois de 18/12, os pedidos diários ficavam prontos em 1 a 2
minutos, sem o tempo de ligar. O aviso de máquina ligada sem pedido (acima) nasceu disso.

## Segredos (todos como Secret no Worker; nunca em arquivo, commit ou chat)

`CHAVE_CLIENTE` (quem pede), `CHAVE_MAQUINA` (cabeçalho `X-Chave` da API da máquina), `CHAVE_TUNEL` (cabeçalho que
a regra de firewall exige), `AWS_ACCESS_KEY_ID` e `AWS_SECRET_ACCESS_KEY` (usuário IAM que só liga e consulta essa
máquina), `NTFY_TOPICO`. O endereço do túnel fica na variável `ORIGEM` do Worker e não deve ser escrito em lugar
nenhum.

**Para trocar só o código, usar `PUT /accounts/{id}/workers/scripts/gpu-porteiro/content`** (metadata só com
`main_module: "worker.js"`): ele não mexe em variáveis, segredos, KV, D1 nem no relógio (feito assim em 22/12, conferido
depois em `/settings` e `/schedules`). Publicação completa pela API: mandar `keep_bindings: ["secret_text"]` e conferir
a lista de segredos depois (em 17/12 uma publicação apagou variáveis que tinham sido salvas sem marcar "Segredo"). O
código vigente fica na própria Cloudflare (`GET /accounts/{id}/workers/scripts/gpu-porteiro/content/v2`).

**Para voltar a uma versão anterior** (feito em 22/12): `POST .../gpu-porteiro/deployments` com a versão a 100% e, em
seguida, reenviar o mesmo código pelo `/content`. Motivo: `content/v2` devolve a última versão ENVIADA, não a que está
no ar, e a próxima edição partiria do código errado. Os módulos de uma versão saem em
`GET /accounts/{id}/workers/workers/gpu-porteiro/versions/{versão}?include=modules`; conferir pelo `etag` do código
(`resources.script.etag`) que a versão nova é igual à antiga.
