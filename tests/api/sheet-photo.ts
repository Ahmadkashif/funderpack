import sharp from "sharp";
/** A small made-up sign-in sheet with printed names, seen straight on. */
export async function sheetPhoto(names: string[]): Promise<Uint8Array<ArrayBuffer>> {
  const W = 1200, rh = 80, top = 160, H = top + rh * (names.length + 3) + 60, xs = [60, 760, 1140], n = names.length + 2;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#fff"/><g stroke="#222" stroke-width="3">`;
  for (let r = 0; r <= n; r++) s += `<path d="M60 ${top + r * rh}H1140"/>`;
  for (const x of xs) s += `<path d="M${x} ${top}V${top + n * rh}"/>`;
  s += `</g><g font-family="Liberation Sans, DejaVu Sans" font-size="40" fill="#111"><text x="80" y="${top + 54}">Name</text><text x="780" y="${top + 54}">Time in</text>`;
  names.forEach((t, i) => { s += `<text x="84" y="${top + (i + 1) * rh + 54}">${t}</text>`; });
  return new Uint8Array(await sharp(Buffer.from(`${s}</g></svg>`)).jpeg({ quality: 90 }).toBuffer());
}
