// Makes made-up photos of sign-in sheets from public samples of real handwriting (GNHK, CC BY 4.0).
import fs from 'node:fs'
import sharp, { type OverlayOptions } from 'sharp'
import type { Point } from '../../src/engine/sheet/find.ts'
export type Made = { photo: Buffer; names: string[]; corners: Point[] }
export const random = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
export async function makeSheet(set: string, words: { id: number; text: string }[], seed: number): Promise<Made> {
  const rnd = random(seed), W = 1700, H = 2200, n = 14 + Math.floor(rnd() * 9), x0 = 90, x1 = W - 90, y0 = 330, y1 = H - 130, rh = (y1 - y0) / (n + 1)
  const cols = rnd() < 0.5 ? [['Name', 0.48], ['Time in', 0.17], ['Signature', 0.35]] as const : [['No.', 0.07], ['Print name', 0.45], ['ZIP code', 0.16], ['Signature', 0.32]] as const
  const xs = [x0]; for (const [, w] of cols) xs.push(xs[xs.length - 1]! + w * (x1 - x0)); const nameCol = cols.findIndex(c => c[0].toLowerCase().includes('name'))
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#fdfdfb"/><g font-family="Liberation Sans, DejaVu Sans" fill="#222"><text x="90" y="150" font-size="56" font-weight="bold">Community Program Sign-In</text><text x="90" y="240" font-size="34">Date: ____________    Staff: ____________</text>`
  for (let r = 0; r <= n + 1; r++) svg += `<path d="M${x0} ${y0 + r * rh}H${x1}" stroke="#333" stroke-width="3"/>`
  for (const x of xs) svg += `<path d="M${x} ${y0}V${y1}" stroke="#333" stroke-width="3"/>`
  cols.forEach((c, i) => { svg += `<text x="${xs[i]! + 14}" y="${y0 + rh * 0.65}" font-size="34" font-weight="bold">${c[0]}</text>` })
  if (cols[0][0] === 'No.') for (let r = 1; r <= n; r++) svg += `<text x="${x0 + 14}" y="${y0 + (r + 0.65) * rh}" font-size="32">${r}</text>`
  svg += '</g></svg>'
  const over: OverlayOptions[] = [], names: string[] = [], filled = Math.max(5, Math.floor(n * (0.6 + rnd() * 0.4)))
  for (let r = 1; r <= filled; r++) {
    const pick = words[Math.floor(rnd() * words.length)]!, other = words[Math.floor(rnd() * words.length)]!
    names.push(pick.text)
    for (const [w, col] of [[pick, nameCol], [other, cols.length - 1]] as const) {
      const cw = xs[col + 1]! - xs[col]! - 30, ch = rh * (0.72 + rnd() * 0.2)
      const { data, info } = await sharp(fs.readFileSync(`research/words_${set}/${w.id}.png`)).grayscale().normalise().linear(1.25, 8).resize(Math.round(cw * (0.75 + rnd() * 0.25)), Math.round(ch), { fit: 'inside' }).png().toBuffer({ resolveWithObject: true })
      over.push({ input: data, left: Math.round(xs[col]! + 12 + rnd() * 10), top: Math.round(y0 + r * rh + (rh - info.height) * (0.35 + rnd() * 0.4)), blend: 'multiply' })
    }
  }
  const page = await sharp(Buffer.from(svg)).composite(over).flatten({ background: '#fff' }).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true })
  const { photo, put } = await snap(page, rnd, W, H)
  return { photo, names, corners: [put(x0, y0), put(x1, y0), put(x1, y1), put(x0, y1)] }
}
/** Holds the phone at an angle, over a desk, in uneven light. */
export async function snap(page: { data: Buffer; info: { channels: number } }, rnd: () => number, W: number, H: number) {
  const PW = 2100, PH = 2800, j = () => (rnd() - 0.5) * 220, c: Point[] = [{ x: 190 + j(), y: 230 + j() }, { x: PW - 190 + j(), y: 230 + j() }, { x: PW - 190 + j(), y: PH - 230 + j() }, { x: 190 + j(), y: PH - 230 + j() }]
  const m = solve(c, W, H), inv = invert(m), out = Buffer.alloc(PW * PH * 3), px = page.data, ch = page.info.channels
  const lx = rnd(), ly = rnd(), dim = 0.35 + rnd() * 0.25, bend = (rnd() - 0.5) * 14, desk = 70 + rnd() * 90
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const k = inv[6]! * x + inv[7]! * y + inv[8]!, u = (inv[0]! * x + inv[1]! * y + inv[2]!) / k, v0 = (inv[3]! * x + inv[4]! * y + inv[5]!) / k, v = v0 + bend * Math.sin((Math.PI * u) / W)
    const light = 1 - dim * Math.hypot(x / PW - lx, y / PH - ly), i = (y * PW + x) * 3, noise = (rnd() + rnd() - 1) * 14
    const inside = u >= 0 && v >= 0 && u < W - 1 && v < H - 1, a = Math.floor(u), b = Math.floor(v), fx = u - a, fy = v - b
    for (let q = 0; q < 3; q++) { let val = desk - q * 12; if (inside) { const at = (dx: number, dy: number) => px[((b + dy) * W + a + dx) * ch + q]!; val = (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy } out[i + q] = Math.max(0, Math.min(255, val * light * [1, 0.97, 0.9][q]! + noise)) }
  }
  const photo = await sharp(out, { raw: { width: PW, height: PH, channels: 3 } }).blur(0.5 + rnd() * 0.8).jpeg({ quality: 78 }).toBuffer()
  const put = (x: number, y: number) => { const k = m[6]! * x + m[7]! * y + 1; return { x: (m[0]! * x + m[1]! * y + m[2]!) / k, y: (m[3]! * x + m[4]! * y + m[5]!) / k } }
  return { photo, put }
}
function solve(c: Point[], w: number, h: number): number[] {
  const m: number[][] = []; [[0, 0], [w, 0], [w, h], [0, h]].forEach(([x, y], i) => { const p = c[i]!; m.push([x!, y!, 1, 0, 0, 0, -p.x * x!, -p.x * y!, p.x], [0, 0, 0, x!, y!, 1, -p.y * x!, -p.y * y!, p.y]) })
  for (let i = 0; i < 8; i++) { let k = i; for (let j = i; j < 8; j++) if (Math.abs(m[j]![i]!) > Math.abs(m[k]![i]!)) k = j; [m[i], m[k]] = [m[k]!, m[i]!]; const d = m[i]![i]!; for (let j = 0; j < 9; j++) m[i]![j]! /= d; for (let r = 0; r < 8; r++) if (r !== i) { const f = m[r]![i]!; for (let j = 0; j < 9; j++) m[r]![j]! -= f * m[i]![j]! } }
  return [...m.map(r => r[8]!), 1]
}
function invert(m: number[]): number[] { const [a, b, c, d, e, f, g, h, i] = m as [number, number, number, number, number, number, number, number, number]; return [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d] }
