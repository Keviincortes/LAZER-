import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

fs.mkdirSync("src/app", { recursive: true });

const src = "public/brand/logo-source.png";
const trimmed = await sharp(src).trim({ threshold: 1 }).png().toBuffer();
const tm = await sharp(trimmed).metadata();
console.log("trimmed", tm.width, tm.height);
fs.writeFileSync("public/brand/logo.png", trimmed);

const bgSvg = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#1b1b1b"/><stop offset="0.55" stop-color="#101010"/><stop offset="1" stop-color="#2a1405"/>
    </linearGradient>
    <radialGradient id="r" cx="0.78" cy="0.16" r="0.72">
      <stop offset="0" stop-color="#FF7518" stop-opacity="0.55"/><stop offset="1" stop-color="#FF7518" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${Math.round(size * 0.22)}" fill="url(#g)"/>
  <rect width="${size}" height="${size}" rx="${Math.round(size * 0.22)}" fill="url(#r)"/>
</svg>`;

async function makeIcon(size, logoWidth, target) {
  const bg = await sharp(Buffer.from(bgSvg(size))).png().toBuffer();
  const logo = await sharp(trimmed).resize({ width: logoWidth, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  await sharp(bg).composite([{ input: logo, gravity: "center" }]).png().toFile(target);
}

await makeIcon(512, 420, "src/app/icon.png");
await makeIcon(180, 148, "src/app/apple-icon.png");
await makeIcon(32, 26, "public/brand/favicon-32.png");

const logoSvgBuf = await sharp(trimmed).resize({ width: 820, height: 330, fit: "contain" }).png().toBuffer();
const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0b0b0b"/><stop offset="0.6" stop-color="#141414"/><stop offset="1" stop-color="#1f1206"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.82" cy="0.18" r="0.55">
      <stop offset="0" stop-color="#FF7518" stop-opacity="0.45"/><stop offset="1" stop-color="#FF7518" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="0.12" cy="0.9" r="0.5">
      <stop offset="0" stop-color="#FFC629" stop-opacity="0.22"/><stop offset="1" stop-color="#FFC629" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <rect width="1200" height="630" fill="url(#glow2)"/>
  <circle cx="1080" cy="110" r="230" fill="none" stroke="#FF7518" stroke-opacity="0.18" stroke-width="2"/>
</svg>`;
await sharp(Buffer.from(ogSvg))
  .composite([{ input: logoSvgBuf, gravity: "center" }])
  .png()
  .toFile("public/brand/og-lazer.png");

console.log("assets ok", fs.existsSync(path.join("src/app", "icon.png")));
