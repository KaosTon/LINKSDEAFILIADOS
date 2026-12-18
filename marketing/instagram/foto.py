# Foto avulsa pela máquina de GPU do Wellington (porteiro), para fundos do Instagram, carrosséis, anúncios e afins.
#
#   python3 marketing/instagram/foto.py <saida.webp|.jpg|.png> <largura> <altura> "cena em inglês" [--flux] [--espera 15]
#
# Exemplos de tamanho: capa de carrossel 1080x1350 (peça 1088x1360, o script corta), fundo de post 1600x948.
# Pede ao porteiro (infra/cloudflare/gpu-porteiro.md), espera a imagem e grava no tamanho pedido, com corte central.
# A AWS às vezes fica 10 a 25 minutos sem vaga: se estourar a espera, o script diz o id e basta rodar de novo com
# --id <id> para buscar a mesma imagem depois (ela fica guardada 14 dias).
# Regras: prompt em inglês, foto realista, nunca pedir texto na imagem, sem logo e sem marca; olhar antes de usar.
# Na sessão do Claude Code o proxy põe a chave (network secret); fora dela, PORTEIRO_CHAVE. Precisa de Pillow.
import io, json, os, sys, time, urllib.request, urllib.error

PORTEIRO = os.environ.get("PORTEIRO_URL", "https://gpu-porteiro.tons217.workers.dev")
CHAVE = os.environ.get("PORTEIRO_CHAVE", "proxy")
SEM = " Absolutely no text, no readable letters or numbers, no logos, no brand names, no watermarks. Physically coherent scene."

def chamar(caminho, corpo=None, bruto=False):
    req = urllib.request.Request(PORTEIRO + caminho, method="POST" if corpo is not None else "GET",
                                 data=json.dumps(corpo).encode() if corpo is not None else None,
                                 headers={"Authorization": "Bearer " + CHAVE, "Content-Type": "application/json", "User-Agent": "foto/1"})
    try:
        with urllib.request.urlopen(req, timeout=90) as r:
            d = r.read()
            return d if bruto else json.loads(d)
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise

if __name__ == "__main__":
    a = sys.argv[1:]
    flux = "--flux" in a
    espera = float(a[a.index("--espera") + 1]) if "--espera" in a else 15
    ident = a[a.index("--id") + 1] if "--id" in a else None
    pos = [x for i, x in enumerate(a) if not x.startswith("--") and (i == 0 or a[i - 1] not in ("--espera", "--id"))]
    if len(pos) < 3 or (not ident and len(pos) < 4):
        sys.exit('uso: foto.py <saida> <largura> <altura> "cena em inglês" [--flux] [--espera min] [--id id]')
    saida, L, A = pos[0], int(pos[1]), int(pos[2])
    if not ident:
        k = min(2048 / L, 2048 / A, max(1.0, 1344 / max(L, A)))          # gera perto de 1344 no lado maior
        gl, ga = max(256, round(L * k / 16) * 16), max(256, round(A * k / 16) * 16)
        ident = chamar("/pedir", {"prompt": (pos[3].strip() + SEM)[:2000], "largura": gl, "altura": ga,
                                  "modelo": "flux" if flux else "qwen", "rotulo": "foto:" + os.path.basename(saida)})["id"]
        print("pedido", ident)
    fim = time.time() + espera * 60
    while True:
        st = chamar("/item/" + ident)
        if st is None:
            sys.exit("o porteiro não conhece esse id")
        if st["estado"] == "concluido":
            break
        if st["estado"] == "erro":
            sys.exit("a máquina devolveu erro: " + str(st.get("erro")))
        if time.time() > fim:
            sys.exit(f"ainda não saiu (estado {st['estado']}). Depois: foto.py {saida} {L} {A} --id {ident}")
        time.sleep(20)
    from PIL import Image
    im = Image.open(io.BytesIO(chamar("/imagem/" + ident, bruto=True))).convert("RGB")
    k = max(L / im.width, A / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (im.width - L) // 2, (im.height - A) // 2
    im.crop((x, y, x + L, y + A)).save(saida, quality=86)
    print("foto", saida, "(olhe antes de usar)")
