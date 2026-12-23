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

// Produto deitado (SSD, dissipador) some no layout em pe: aqui cada foto vai na posicao e na largura dadas, com
// sombra propria. So o branco ligado a borda da foto vira transparente: etiqueta branca no meio do produto fica.
const CAPAS_POSICAO = {
  "ssd-para-ps5-qual-comprar": [
    { foto: "ssd-kingston-nv3-2tb", largura: 560, x: 70, y: 150 },
    { foto: "ssd-samsung-990-pro-1tb", largura: 560, x: 70, y: 372 },
    { foto: "dissipador-jonsbo-m2-3", largura: 450, x: 690, y: 178 },
  ],
};

async function recortar(arquivo, largura) {
  const semBorda = await sharp(arquivo).trim({ threshold: 12 }).toBuffer();
  const { data, info } = await sharp(semBorda).resize({ width: largura }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height;
  const claro = (i) => data[i * 4] > 236 && data[i * 4 + 1] > 236 && data[i * 4 + 2] > 236;
  const visto = new Uint8Array(w * h), fila = [];
  const entra = (i) => { if (!visto[i] && claro(i)) { visto[i] = 1; fila.push(i); } };
  for (let x = 0; x < w; x++) { entra(x); entra((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { entra(y * w); entra(y * w + w - 1); }
  while (fila.length) {
    const i = fila.pop(), x = i % w, y = (i - x) / w;
    data[i * 4 + 3] = 0;
    if (x > 0) entra(i - 1);
    if (x < w - 1) entra(i + 1);
    if (y > 0) entra(i - w);
    if (y < h - 1) entra(i + w);
  }
  return { data, w, h };
}

async function capaPosicao(slug) {
  const fundo = Buffer.from(`<svg width="1200" height="675"><defs><radialGradient id="g" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e6ebf2"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
  const sombras = [], produtos = [], M = 40;
  for (const { foto, largura, x, y } of CAPAS_POSICAO[slug]) {
    const { data, w, h } = await recortar(`public/blog/produtos/${foto}.webp`, largura);
    const alfa = Buffer.alloc(w * h);
    for (let i = 0; i < w * h; i++) alfa[i] = data[i * 4 + 3];
    const borrada = await sharp(alfa, { raw: { width: w, height: h, channels: 1 } })
      .extend({ top: M, bottom: M, left: M, right: M, background: "#000000" }).blur(13).toColourspace("b-w").raw().toBuffer({ resolveWithObject: true });
    const W2 = borrada.info.width, H2 = borrada.info.height, c = borrada.info.channels;
    const s = Buffer.alloc(W2 * H2 * 4);
    for (let i = 0; i < W2 * H2; i++) { s[i * 4] = 3; s[i * 4 + 1] = 36; s[i * 4 + 2] = 81; s[i * 4 + 3] = Math.round(borrada.data[i * c] * 0.3); }
    sombras.push({ input: await sharp(s, { raw: { width: W2, height: H2, channels: 4 } }).png().toBuffer(), left: x - M + 4, top: y - M + 16 });
    produtos.push({ input: await sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer(), left: x, top: y });
  }
  await sharp(fundo).composite([...sombras, ...produtos]).webp({ quality: 88 }).toFile(`public/blog/${slug}.webp`);
  console.log("capa", slug);
}

async function capa(slug) {
  if (CAPAS_POSICAO[slug]) return capaPosicao(slug);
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

for (const slug of process.argv.slice(2).length ? process.argv.slice(2) : [...Object.keys(CAPAS), ...Object.keys(CAPAS_POSICAO)]) await capa(slug);
