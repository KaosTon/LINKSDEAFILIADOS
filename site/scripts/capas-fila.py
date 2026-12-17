# Fila de capas do blog para a máquina de GPU (17/12/2026, decisão do Wellington: sem Gemini).
#
#   python3 scripts/capas-fila.py slug [slug ...]
#
# Põe em capas-fila.json o pedido de capa de cada slug, com a cena de CENAS e o ESTILO de scripts/capas-gemini.py
# (lidos sem importar o arquivo, então não precisa de Pillow nem de chave). A rodada na nuvem publica o post com a
# capa tipográfica (scripts/capas-blog.py) e deixa o pedido aqui; quem tem acesso à máquina (sessão do Claude no PC,
# skill maquina-gpu-imagem) gera 3 variações em 1664x928, escolhe olhando (sem texto, sem logo, sem defeito),
# converte para WebP 1200x675 em public/blog/<slug>.webp, tira o item da fila e publica.
import ast, json, os, sys, datetime

aqui = os.path.dirname(os.path.abspath(__file__))
FILA = os.path.join(aqui, "..", "capas-fila.json")

def ler(nome):
    arv = ast.parse(open(os.path.join(aqui, "capas-gemini.py"), encoding="utf-8").read())
    for no in arv.body:
        if isinstance(no, ast.Assign) and getattr(no.targets[0], "id", "") == nome:
            return ast.literal_eval(no.value)
    raise SystemExit(f"não achei {nome} em capas-gemini.py")

if __name__ == "__main__":
    slugs = sys.argv[1:]
    if not slugs:
        sys.exit("uso: python3 scripts/capas-fila.py slug [slug ...]")
    cenas, estilo = ler("CENAS"), ler("ESTILO")
    fila = json.load(open(FILA, encoding="utf-8")) if os.path.exists(FILA) else []
    for s in slugs:
        if s not in cenas:
            sys.exit(f"sem cena em CENAS (capas-gemini.py): {s}")
        fila = [x for x in fila if x["slug"] != s]
        fila.append({"slug": s, "arquivo": f"site/public/blog/{s}.webp", "largura": 1200, "altura": 675,
                     "cena": f"{cenas[s]} {estilo}", "pedidoEm": datetime.date.today().isoformat()})
        print("na fila de capas:", s)
    json.dump(fila, open(FILA, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    open(FILA, "a").write("\n")
