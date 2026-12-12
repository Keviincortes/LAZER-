import fs from "node:fs";
import path from "node:path";

const OUT = path.join(process.cwd(), "public", "fonts");
fs.mkdirSync(OUT, { recursive: true });

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

const families = [
  { name: "Sora", css: "https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&display=swap", slug: "sora" },
  { name: "Manrope", css: "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap", slug: "manrope" },
];

const faces = [];

for (const family of families) {
  const cssRes = await fetch(family.css, { headers: { "User-Agent": UA } });
  const css = await cssRes.text();
  const blocks = css.split("@font-face").slice(1);
  for (const block of blocks) {
    const weight = /font-weight:\s*([0-9]+)/.exec(block)?.[1] ?? "400";
    const unicode = /unicode-range:\s*([^;]+);/.exec(block)?.[1];
    const subset = /\/\*\s*([a-z-]+)\s*\*\//.exec(block)?.[1] ?? "latin";
    if (!["latin", "latin-ext"].includes(subset)) continue;
    const url = /url\((https:[^)]+)\)/.exec(block)?.[1];
    if (!url) continue;
    const file = `${family.slug}-${weight}-${subset}.woff2`;
    const target = path.join(OUT, file);
    if (!fs.existsSync(target)) {
      const bin = await fetch(url).then((r) => r.arrayBuffer());
      fs.writeFileSync(target, Buffer.from(bin));
    }
    faces.push({ family: family.name, weight, file, unicode });
  }
}

const cssOut = faces
  .map(
    (f) => `@font-face {
  font-family: "${f.family}";
  font-style: normal;
  font-weight: ${f.weight};
  font-display: swap;
  src: url("/fonts/${f.file}") format("woff2");
  unicode-range: ${f.unicode};
}`
  )
  .join("\n");

fs.writeFileSync(path.join(process.cwd(), "src", "app", "fonts.css"), cssOut);
console.log(`fonts: ${faces.length} archivos`);
