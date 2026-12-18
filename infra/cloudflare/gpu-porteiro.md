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
- O Worker nunca desliga a máquina. Ela desliga sozinha depois que a fila esvazia.

## Segredos (todos como Secret no Worker; nunca em arquivo, commit ou chat)

`CHAVE_CLIENTE` (quem pede), `CHAVE_MAQUINA` (cabeçalho `X-Chave` da API da máquina), `CHAVE_TUNEL` (cabeçalho que
a regra de firewall exige), `AWS_ACCESS_KEY_ID` e `AWS_SECRET_ACCESS_KEY` (usuário IAM que só liga e consulta essa
máquina), `NTFY_TOPICO`. O endereço do túnel fica na variável `ORIGEM` do Worker e não deve ser escrito em lugar
nenhum.

**Ao republicar o código pela API, mandar `keep_bindings: ["secret_text"]` e conferir a lista de segredos depois**
(em 17/12 uma publicação apagou variáveis que tinham sido salvas sem marcar "Segredo"). O código vigente fica na
própria Cloudflare (`GET /accounts/{id}/workers/scripts/gpu-porteiro`).
