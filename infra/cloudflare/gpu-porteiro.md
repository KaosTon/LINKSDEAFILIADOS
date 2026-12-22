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
- `GET /fila` mostra a máquina e os itens das últimas 24 h. `GET /saude` diz se a máquina está no ar.
- `GET /maquina` (22/12/2026) devolve `{estado, pode_desligar, manter_ate}`: o estado da máquina na AWS (`stopped`,
  `pending`, `running`, `stopping`) pela `DescribeInstances`, sem falar com a máquina; `pode_desligar` testa a
  permissão de desligar com `DryRun` (`pode` ou `sem_permissao`).
- `POST /manter?min=N` (até 240) segura o desligamento automático durante uma manutenção. Aceita a chave da máquina
  (cabeçalho `X-Chave`, a mesma da API dela) ou a do cliente. `min=0` solta.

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
- A máquina se desliga sozinha 5 minutos depois que a fila esvazia (temporizador `ia-ocioso` dela). **O porteiro é a
  segunda trava (22/12/2026):** com a fila dele vazia, de 10 em 10 minutos pergunta à AWS (`DescribeInstances`) se a
  máquina está ligada. Ligada há 30 minutos sem pedido do porteiro: pergunta à máquina se a fila dela também está
  vazia (`/saude`, campos `na_fila` e `gerando`) e, se estiver, desliga (`StopInstances`) e avisa no ntfy. Ligada sem
  responder há 60 minutos: desliga também. Ocupada com trabalho de outro chat: não desliga. Segurada por `/manter`:
  espera. Sem permissão de desligar na AWS: avisa no ntfy que não conseguiu. Em qualquer caso, 3 horas ligada sem
  pedido do porteiro gera o aviso "Máquina de GPU ligada sem pedido" (a cada 6 horas, nunca das 23h às 7h). Memória no
  KV, chaves `ociosa` e `manter_ate`. Funções `vigiarOciosa` e `parar`. Testado com o horário do incidente: teria
  desligado às 19h50 de 18/12, 30 minutos depois do último pedido.
- **Permissão:** o usuário IAM do porteiro precisa de `ec2:StopInstances` na instância, além de `StartInstances` e
  `DescribeInstances`. Em 22/12, 19h19, ainda não tinha (`GET /maquina` mostra `pode_desligar`).

## Incidente de 18 a 22/12/2026: máquina ligada 91 horas

Em 18/12 às 13h33, a instalação do "desligamento rápido pedido pela nuvem" na máquina gravou um ajuste no temporizador
de ociosidade (`/etc/systemd/system/ia-ocioso.timer.d/rapido.conf`, instalado para o pedido de desligamento rápido do porteiro,
o `desligar_apos_min`) com a linha `OnUnitActiveSec=` vazia, que apaga
também o `OnBootSec`. No boot seguinte (17h19, ligado por este Worker para um pedido de imagem das 16h49, uso normal)
a checagem de ociosidade nunca rodou, e a máquina ficou ligada até 22/12, 12h18 (cerca de 91 horas para uns 60 minutos
de trabalho). Corrigido na máquina em 22/12 com `OnBootSec=5min` no mesmo arquivo: quem reescrever esse arquivo
precisa manter essa linha. Sinal que passou despercebido: depois de 18/12, os pedidos diários ficavam prontos em 1 a 2
minutos, sem o tempo de ligar. A segunda trava do porteiro (acima) nasceu disso: o desligamento não depende mais só da
máquina.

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
