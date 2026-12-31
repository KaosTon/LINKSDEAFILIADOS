# DESDE 17/12/2026 ESTE ARQUIVO NÃO GERA MAIS IMAGEM NAS RODADAS (decisão do Wellington: sem Gemini). Ele continua
# sendo a fonte de CENAS e ESTILO, lidos por scripts/capas-fila.py, que pede a foto à máquina de GPU pelo porteiro.
# Cena nova de post novo entra em CENAS aqui, como antes.
#
# Capas do blog geradas pelo Gemini (1200x675, public/blog/{slug}.webp). Padrão da Virtus (QUALIDADE.md §2).
#
#   GEMINI_API_KEY=... python3 scripts/capas-gemini.py slug [slug ...] [--saida pasta]
#
# Sem --saida grava direto em public/blog/. Com --saida grava lá, para olhar antes de trocar a capa
# (a regra é mostrar a imagem antes do commit). Precisa de Pillow. Em sessão com o segredo de rede
# configurado, o proxy coloca a chave e qualquer valor em GEMINI_API_KEY serve.
# Sem chave no ambiente, a capa tipográfica de scripts/capas-blog.py segura.
#
# Regras da imagem: foto realista, sem texto, sem logo e sem marca de loja. Uma cena por post, casada com o tema.
import base64, io, json, os, sys, urllib.request
from PIL import Image

MODELO = os.environ.get("GEMINI_MODELO_IMAGEM", "gemini-3.1-flash-image")
# Estilo (30/11/2026, pedido do Wellington: "imagens reais das coisas"): FOTO realista de revista, cena do dia a dia
# numa casa brasileira, luz natural. Pode ter gente (rosto, sorriso, criança, pet) quando ajuda a cena. Sem texto
# e sem logo: o Google pede isso para mostrar a capa grande, e o titulo ja aparece ao lado da imagem.
# Post de lista com produtos reais NAO usa este script: a capa e montada com as fotos dos produtos
# (scripts/capas-produtos.mjs).
ESTILO = ("Realistic editorial lifestyle photograph, shot on a full-frame camera with a 35mm lens, natural light, shallow depth of field, "
          "real Brazilian everyday setting, true-to-life colors with warm tones, sharp focus on the main subject, natural candid expressions. "
          "Absolutely no text, no readable letters or numbers, no logos, no brand names, no watermarks, no store uniforms. Wide 16:9.")

# slug: cena
CENAS = {
    "black-friday-2026-quando-e": "A smiling young Brazilian woman sitting on a living room sofa with a laptop on her lap and a credit card in her hand, a handwritten shopping list on a notebook beside her, warm evening lamp light.",
    "calendario-de-promocoes-datas-de-desconto": "A person's hand circling a day with a red marker on a paper wall calendar hanging in a bright Brazilian kitchen, a cup of coffee on the counter in the foreground.",
    "cashback-como-funciona": "A smiling man in his thirties sitting at a small cafe table looking at his smartphone, an open wallet and a few coins on the table beside a cup of coffee.",
    "como-saber-se-loja-da-shopee-e-confiavel": "A young woman sitting cross-legged on her bed scrolling a shopping app on her smartphone with a focused, careful expression, a small delivered parcel next to her.",
    "como-saber-se-um-site-e-confiavel": "A man at a home office desk leaning toward a laptop with a careful, suspicious look, one hand on his chin, the screen glowing with a plain bright web page.",
    "compra-garantida-mercado-livre": "A person's hands opening a cardboard delivery box on a small wooden table near the front door, a smartphone in one hand with a plain bright screen, plants in the background.",
    "compra-online-nao-chegou-o-que-fazer": "A worried woman standing at the open door of her apartment looking at her smartphone, the hallway outside empty with no package.",
    "cupom-shopee-e-mercado-livre-como-usar": "A smiling young man at a kitchen table typing on his smartphone while holding a small paper ticket in the other hand, a laptop open beside him.",
    "cyber-monday-2026-quando-e": "A man at night on the sofa shopping on a laptop, his face lit by the screen, a couple of paper shopping bags on the floor beside him, cozy dim living room.",
    "direito-de-arrependimento-compra-online": "A woman taping a cardboard box closed on a living room table to send it back, a pair of sneakers still visible inside, a roll of packing tape in her hand.",
    "esquenta-black-friday-comprar-antes-ou-esperar": "A couple sitting on a sofa comparing what they see on two smartphones, thoughtful and slightly amused, a laptop open on the coffee table.",
    "frete-gratis-amazon-mercado-livre-shopee": "A delivery person in plain clothes handing a cardboard parcel to a smiling woman at the gate of a Brazilian house on a sunny day.",
    "garantia-de-a-a-z-amazon": "A man sitting at a table holding a dented, damaged cardboard box, looking at his laptop with a calm determined face, ready to ask for a refund.",
    "garantia-estendida-vale-a-pena": "A new flat-screen TV just taken out of its cardboard box in a living room, a person's hands holding the paper warranty booklet and the purchase receipt in front of it.",
    "historico-de-preco-como-consultar": "A woman at a desk looking at a laptop showing a simple line chart, writing notes with a pen in a paper notebook, morning light from the window.",
    "link-de-afiliado-o-preco-muda": "A smiling young man showing something on his smartphone to a friend sitting next to him on a sofa, both looking at the phone screen and laughing.",
    "loja-cancelou-compra-preco-errado": "A frustrated man sitting at a kitchen table looking at his smartphone with a sigh, one hand on his forehead, a laptop open beside him.",
    "pix-ou-cartao-compra-online": "A person's hands at a desk holding a smartphone with a plain QR code on the screen in one hand and a plain credit card without numbers in the other, a laptop in the background.",
    "produto-com-defeito-comprado-online": "A man at a kitchen counter holding the plug of a new blender that will not turn on, puzzled look, the open cardboard box and manual beside it.",
    "taxa-de-importacao-compra-internacional": "A woman at her front door holding an international parcel covered in shipping stickers and customs labels with no readable text, looking at the label with curiosity.",
    "tv-box-homologado-anatel-como-saber": "A small black TV streaming box on a wooden TV rack under a TV, a person's hand holding the box upside down to look at the label sticker underneath.",
    "gta-5-em-cada-console": "Two young Brazilian friends on a living room sofa at night wearing plain solid-color t-shirts without any print, playing a video game with plain black game controllers, laughing, the TV in front of them showing a sunny open-world city with palm trees and a sports car driving on a coastal highway, game console on the TV rack.",
    "gta-6-em-qual-console-jogar": "A group of three young Brazilian friends wearing plain solid-color t-shirts without any print, sitting on a living room sofa at night, excited and celebrating while one holds a plain black game controller, the big TV in front of them showing a vibrant neon-lit tropical city at sunset with palm trees, a beach and a sports car, the room lit by the colorful glow of the screen.",
    "troca-de-presente-de-natal-loja-e-obrigada": "In a bright Brazilian living room the morning after Christmas, a smiling young woman holds up a plain unbranded knitted sweater against her body to check the size, an opened gift box with tissue paper and a small paper tag on the coffee table, a small decorated Christmas tree with warm lights in the soft-focus background, natural daylight.",
    "estorno-de-compra-prazo-para-o-dinheiro-voltar": "At a wooden kitchen table in a bright Brazilian apartment, a relaxed woman in her thirties looks at her smartphone with a calm, relieved half smile, the phone screen turned away from the camera and not visible, a plain unbranded credit card and an opened brown cardboard shipping box with the item repacked beside her, a cup of coffee, soft morning daylight from the window.",
    "lista-de-material-escolar-o-que-a-escola-nao-pode-pedir": "At a wooden dining table in a bright Brazilian apartment, a smiling mother and her eight year old daughter sort new plain unbranded school supplies together: colored pencils, blank notebooks with plain solid color covers, a glue stick, round tip scissors, an eraser and a plain fabric pencil case, a plain solid color backpack on a chair beside them, the mother holding a pen over a paper sheet lying flat that is out of focus, soft morning daylight from the window.",
    "liquidacao-de-janeiro-produto-em-promocao-tem-garantia": "Inside a bright Brazilian clothing store during a clearance sale, a smiling woman in her thirties holds up a plain unbranded denim jacket from a rack and carefully inspects the seam of the sleeve with her fingers, racks of plain solid color clothes with small blank red paper tags hanging from them in the soft-focus background, a plain paper shopping bag on her arm, natural daylight from the shop window.",
    "meli-mais-vale-a-pena": "A smiling Brazilian man in his thirties sitting on the front step of a simple house with three plain unbranded cardboard delivery boxes of different sizes stacked beside him, holding a smartphone in one hand and a small pocket calculator in the other, doing the math with a thoughtful amused look, potted plants by the door, soft morning daylight.",
    "como-reclamar-de-compra-online": "At a wooden desk in a bright Brazilian home office corner, a calm focused woman in her forties types on a plain unbranded laptop whose screen is turned away from the camera and not visible, an opened brown cardboard shipping box with a plain white kettle inside beside her, a few printed sheets of paper turned face down and a smartphone lying face down on the desk, a potted plant, soft afternoon daylight from the window.",
    "whey-e-creatina-como-saber-se-e-original": "On a kitchen counter, a person's hands turning a plain unlabeled protein powder tub to read the back, a measuring scoop with white powder and a smartphone lying beside it.",
    "hd-externo-ou-cartao-de-expansao-xbox-series": "A smiling Brazilian teenager kneeling beside a wooden TV stand in a lived-in Brazilian living room, plugging a tiny plain unbranded black memory module into the back of a small plain white game console box with no logo, a simple portable external hard drive with a short cable resting on the wood next to it, no game controller visible, soft afternoon window light.",
    "amazon-prime-vale-a-pena": "A relaxed Brazilian couple in their thirties on a sofa in a lived-in Brazilian living room in the early evening, the woman opening a small plain unbranded brown cardboard box on her lap, the man beside her writing in a small notebook with a pen, a wooden coffee table with a bowl of popcorn and a plain remote control, a warm floor lamp and houseplants behind them, no television screen visible.",
    "shopeevip-vale-a-pena": "A cheerful Brazilian woman in her late twenties sitting cross-legged on a colorful rug in a small bright Brazilian apartment, opening one of four small plain unbranded padded mailing bags spread around her, a simple ceramic mug and a pair of plain socks already unpacked beside her, a smartphone lying face down on the rug, a green plant and a window with soft morning daylight behind her.",
}


def gerar(slug):
    corpo = {"contents": [{"parts": [{"text": f"{CENAS[slug]} {ESTILO}"}]}],
             "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": "16:9"}}}
    req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{MODELO}:generateContent",
                                 data=json.dumps(corpo).encode(), method="POST",
                                 headers={"Content-Type": "application/json", "x-goog-api-key": os.environ.get("GEMINI_API_KEY", "")})
    with urllib.request.urlopen(req, timeout=180) as r:
        d = json.load(r)
    for p in d["candidates"][0]["content"]["parts"]:
        if "inlineData" in p:
            return Image.open(io.BytesIO(base64.b64decode(p["inlineData"]["data"]))).convert("RGB")
    raise RuntimeError(f"{slug}: a resposta veio sem imagem")


def enquadrar(im, l=1200, a=675):
    r = max(l / im.width, a / im.height)
    im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    x, y = (im.width - l) // 2, (im.height - a) // 2
    return im.crop((x, y, x + l, y + a))


if __name__ == "__main__":
    args = sys.argv[1:]
    saida = "public/blog"
    if "--saida" in args:
        i = args.index("--saida"); saida = args[i + 1]; del args[i:i + 2]
    if not os.environ.get("GEMINI_API_KEY"):
        sys.exit("Falta GEMINI_API_KEY no ambiente.")
    for slug in args or list(CENAS):
        if slug not in CENAS:
            sys.exit(f"Sem cena para {slug}: acrescente em CENAS.")
        enquadrar(gerar(slug)).save(os.path.join(saida, f"{slug}.webp"), quality=84)
        print("capa", slug)
