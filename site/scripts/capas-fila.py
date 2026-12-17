# Capas do blog pela máquina de GPU do Wellington, pedidas ao porteiro (17/12/2026: sem Gemini).
#
#   python3 scripts/capas-fila.py slug [slug ...]     pede a capa de cada slug e espera até ESPERA_MIN minutos
#   python3 scripts/capas-fila.py --coletar           busca as capas pedidas antes que já ficaram prontas
#
# A cena e o estilo vêm de CENAS e ESTILO em scripts/capas-gemini.py (lidos sem importar o arquivo). O porteiro
# (Worker da Cloudflare) guarda o pedido numa fila, liga a máquina quando a AWS tem vaga, gera e guarda a imagem
# por 14 dias. A AWS às vezes fica 10 a 25 minutos sem vaga: se a capa não sair dentro da espera, o post sai com
# a capa tipográfica (scripts/capas-blog.py), o pedido fica em capas-fila.json e a próxima rodada coleta.
#
# Na sessão do Claude Code o proxy põe a chave do porteiro (network secret do ambiente); fora dela, PORTEIRO_CHAVE.
# Precisa de Pillow. Regras da imagem: foto realista, sem texto, sem logo, sem marca de loja; olhar antes do commit.
import ast, io, json, os, sys, time, datetime, urllib.request, urllib.error

aqui = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.normpath(os.path.join(aqui, ".."))
FILA = os.path.join(SITE, "capas-fila.json")
PORTEIRO = os.environ.get("PORTEIRO_URL", "https://gpu-porteiro.tons217.workers.dev")
CHAVE = os.environ.get("PORTEIRO_CHAVE", "proxy")
ESPERA_MIN = float(os.environ.get("CAPA_ESPERA_MIN", "12"))

def ler(nome):
    arv = ast.parse(open(os.path.join(aqui, "capas-gemini.py"), encoding="utf-8").read())
    for no in arv.body:
        if isinstance(no, ast.Assign) and getattr(no.targets[0], "id", "") == nome:
            return ast.literal_eval(no.value)
    raise SystemExit(f"não achei {nome} em capas-gemini.py")

def chamar(caminho, corpo=None, bruto=False):
    req = urllib.request.Request(PORTEIRO + caminho, method="POST" if corpo is not None else "GET",
                                 data=json.dumps(corpo).encode() if corpo is not None else None,
                                 headers={"Authorization": "Bearer " + CHAVE, "Content-Type": "application/json", "User-Agent": "capas/1"})
    try:
        with urllib.request.urlopen(req, timeout=90) as r:
            d = r.read()
            return d if bruto else json.loads(d)
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise

def ler_fila():
    return json.load(open(FILA, encoding="utf-8")) if os.path.exists(FILA) else []

def gravar_fila(f):
    json.dump(f, open(FILA, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    open(FILA, "a").write("\n")

def pedir(item):
    r = chamar("/pedir", {"prompt": item["cena"][:2000], "largura": 1664, "altura": 928, "modelo": "qwen", "rotulo": "temdescontos:" + item["slug"]})
    item["porteiro"] = r["id"]

def instalar(item, png):
    from PIL import Image
    im = Image.open(io.BytesIO(png)).convert("RGB")
    l, a = item.get("largura", 1200), item.get("altura", 675)
    k = max(l / im.width, a / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (im.width - l) // 2, (im.height - a) // 2
    im.crop((x, y, x + l, y + a)).save(os.path.join(SITE, "public", "blog", item["slug"] + ".webp"), quality=84)

def tentar(item):
    if not item.get("porteiro"):
        pedir(item)
        return False
    st = chamar("/item/" + item["porteiro"])
    if st is None or st.get("estado") == "erro":
        pedir(item)
        return False
    if st.get("estado") != "concluido":
        return False
    png = chamar("/imagem/" + item["porteiro"], bruto=True)
    if not png:
        pedir(item)
        return False
    instalar(item, png)
    return True

def coletar(espera_min=0, so=None):
    fim = time.time() + espera_min * 60
    while True:
        fila, feitas = ler_fila(), []
        for item in fila:
            if so and item["slug"] not in so:
                continue
            try:
                if tentar(item):
                    feitas.append(item["slug"])
                    print("capa pronta: public/blog/" + item["slug"] + ".webp")
            except Exception as e:
                print("porteiro não respondeu para", item["slug"], "-", str(e)[:120])
        gravar_fila([x for x in fila if x["slug"] not in feitas])
        falta = [x["slug"] for x in ler_fila() if not so or x["slug"] in so]
        if not falta or time.time() >= fim:
            return falta
        time.sleep(30)

if __name__ == "__main__":
    args = sys.argv[1:]
    if args == ["--coletar"]:
        falta = coletar()
        print("ainda na fila:", ", ".join(falta) if falta else "nada")
        sys.exit(0)
    if not args:
        sys.exit("uso: python3 scripts/capas-fila.py slug [slug ...]   |   python3 scripts/capas-fila.py --coletar")
    cenas, estilo = ler("CENAS"), ler("ESTILO")
    fila = ler_fila()
    for s in args:
        if s not in cenas:
            sys.exit(f"sem cena em CENAS (capas-gemini.py): {s}")
        fila = [x for x in fila if x["slug"] != s]
        fila.append({"slug": s, "arquivo": f"site/public/blog/{s}.webp", "largura": 1200, "altura": 675,
                     "cena": f"{cenas[s]} {estilo}", "pedidoEm": datetime.date.today().isoformat()})
    gravar_fila(fila)
    falta = coletar(ESPERA_MIN, so=set(args))
    if falta:
        print("ainda não saiu (máquina ligando ou AWS sem vaga):", ", ".join(falta),
              "- publique com a capa tipográfica; o pedido ficou em capas-fila.json e a próxima rodada coleta com --coletar.")
    else:
        print("capas prontas (olhe as imagens antes do commit)")
