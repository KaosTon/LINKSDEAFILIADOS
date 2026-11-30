// Capa de post de lista com produtos reais (30/11/2026): as fotos dos proprios produtos do post
// (public/blog/produtos/*.webp, as do anuncio), lado a lado num fundo claro de estudio, com sombra no chao.
// Os outros posts usam foto realista gerada (scripts/capas-gemini.py).
//
//   node scripts/capas-produtos.mjs <slug>            (usa os produtos do dicionario abaixo, na ordem)
//
// Regras: sem texto e sem logo desenhado por nos (o que aparece e a foto do produto como a loja mostra).
import sharp from "sharp";

const CAPAS = {
  "celulares-mais-vendidos-mercado-livre": ["galaxy-a17", "galaxy-a07", "moto-g06", "moto-g17", "iphone-17"],
};

async function capa(slug) {
  const fotos = CAPAS[slug];
  if (!fotos) throw new Error(`Sem produtos para ${slug}: acrescente em CAPAS.`);
  const W = 1200, H = 675, n = fotos.length;
  const tam = n >= 5 ? 470 : 520;
  const fundo = Buffer.from(`<svg width="${W}" height="${H}"><defs><radialGradient id="g" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e6ebf2"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><ellipse cx="${W / 2}" cy="${H * 0.9}" rx="${W * 0.44}" ry="26" fill="#032451" opacity="0.10"/></svg>`);
  const passo = (W + 40 - tam) / Math.max(1, n - 1);
  const comp = [];
  for (let i = 0; i < n; i++) {
    const meio = Math.abs(i - (n - 1) / 2);
    const t = Math.round(tam * (1.12 - meio * 0.08));
    const { data, info } = await sharp(`public/blog/produtos/${fotos[i]}.webp`).resize(t, t).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    // fundo branco da foto da loja vira transparente, para a sombra e o fundo de estudio aparecerem
    for (let k = 0; k < data.length; k += 4) if (data[k] > 242 && data[k + 1] > 242 && data[k + 2] > 242) data[k + 3] = 0;
    comp.push({ input: await sharp(data, { raw: info }).png().toBuffer(), left: Math.round(-20 + i * passo + (tam - t) / 2), top: Math.round(H * 0.93 - t), z: -meio });
  }
  comp.sort((a, b) => a.z - b.z);
  await sharp(fundo).composite(comp.map((c) => ({ input: c.input, left: c.left, top: c.top }))).webp({ quality: 86 }).toFile(`public/blog/${slug}.webp`);
  console.log("capa", slug);
}

for (const slug of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CAPAS)) await capa(slug);
