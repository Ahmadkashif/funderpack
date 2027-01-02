// Draws public/sample-sheet.jpg: a made-up sign-in sheet in letters that look like handwriting.
// node scripts/make-sample-sheet.ts <folder with woff2 files of open handwriting fonts>
import fs from "node:fs";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import sharp from "sharp";
import { random, snap } from "./measure/make-sheet.ts";

const fonts = fs.readdirSync(process.argv[2]!).filter((f) => f.endsWith(".woff2")).sort().map((f) => fontkit.create(fs.readFileSync(path.join(process.argv[2]!, f)))), rnd = random(7);
const names = ["Rosa Delgado", "Mei Tran", "Pat Nolan", "Walter Simms", "Gloria Mendez", "Denise Okafor", "Lou Barrera", "June Whitaker", "Edna Pruitt", "Harold Wexby"];
const W = 1700, H = 2200, x0 = 90, x1 = W - 90, mid = 1130, y0 = 330, y1 = H - 130, n = 14, rh = (y1 - y0) / (n + 1);
const write = (text: string, i: number, x: number, y: number, size: number) => {
  const f = fonts[i % fonts.length]!, s = size / f.unitsPerEm, run = f.layout(text), tilt = (rnd() - 0.5) * 2.4; let at = 0, out = "";
  run.glyphs.forEach((g, k) => { out += `<path transform="translate(${at} ${(rnd() - 0.5) * 4}) scale(${s * (0.96 + rnd() * 0.08)} ${-s * (0.96 + rnd() * 0.08)}) rotate(${(rnd() - 0.5) * 4})" d="${g.path.toSVG()}"/>`; at += run.positions[k]!.xAdvance * s; });
  return `<g transform="translate(${x} ${y}) rotate(${tilt})" fill="${["#1d2a6b", "#20222b", "#1c3f94"][i % 3]}">${out}</g>`;
};
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#fdfdfb"/><g font-family="Liberation Sans, DejaVu Sans" fill="#222"><text x="90" y="150" font-size="56" font-weight="bold">Tuesday lunch sign-in</text><text x="90" y="240" font-size="34">Made-up sample. These people do not exist.</text><text x="110" y="${y0 + rh * 0.65}" font-size="34" font-weight="bold">Print name</text><text x="${mid + 20}" y="${y0 + rh * 0.65}" font-size="34" font-weight="bold">Time in</text></g><g stroke="#333" stroke-width="3">`;
for (let r = 0; r <= n + 1; r++) svg += `<path d="M${x0} ${y0 + r * rh}H${x1}"/>`;
for (const x of [x0, mid, x1]) svg += `<path d="M${x} ${y0}V${y1}"/>`;
svg += "</g>";
names.forEach((t, i) => { const y = y0 + (i + 1.68) * rh; svg += write(t, i, 125 + rnd() * 30, y, 78) + write(`11:${String(i * 3 + 10)}`, i + 1, mid + 50, y, 66); });
const page = await sharp(Buffer.from(`${svg}</svg>`)).flatten({ background: "#fff" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
await sharp((await snap(page, rnd, W, H)).photo).resize(1500).jpeg({ quality: 72 }).toFile("public/sample-sheet.jpg");
