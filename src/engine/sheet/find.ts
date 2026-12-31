// Finds the ruled table on a photo of a sign-in sheet, flattens it and gives back its rows and columns.
import sharp from 'sharp'

export type Point = { x: number; y: number }
export type Gray = { data: Uint8Array; width: number; height: number }
/** Corners in order: top left, top right, bottom right, bottom left. */
export type Corners = [Point, Point, Point, Point]
export type Grid = { flat: Gray; corners: Corners; rows: number[]; cols: number[] }

export async function openPhoto(file: Buffer, longSide = 2400): Promise<Gray> {
  // rotate() turns the picture the way the phone was held.
  const { data, info } = await sharp(file, { limitInputPixels: 60_000_000 }).rotate().resize(longSide, longSide, { fit: 'inside', withoutEnlargement: true }).flatten({ background: '#fff' }).grayscale().raw().toBuffer({ resolveWithObject: true })
  return { data: new Uint8Array(data), width: info.width, height: info.height }
}

/** 1 where a pixel is clearly darker than its surroundings, so shadows do not matter. */
export function ink(g: Gray, reach = Math.round(g.width / 60), darker = 0.88): Uint8Array {
  const { width: w, height: h, data } = g, sum = new Float64Array((w + 1) * (h + 1)), out = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += data[y * w + x]!; sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1]! + row } }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.max(0, x - reach), x1 = Math.min(w, x + reach + 1), y0 = Math.max(0, y - reach), y1 = Math.min(h, y + reach + 1)
    const mean = (sum[y1 * (w + 1) + x1]! - sum[y0 * (w + 1) + x1]! - sum[y1 * (w + 1) + x0]! + sum[y0 * (w + 1) + x0]!) / ((x1 - x0) * (y1 - y0))
    if (data[y * w + x]! < mean * darker) out[y * w + x] = 1
  }
  return out
}

/** Keeps ink that has brighter paper on both sides. The edge of the paper on a dark desk has it on one side only. */
function thin(bin: Uint8Array, g: Gray, across: boolean): Uint8Array {
  const { width: w, height: h, data } = g, out = new Uint8Array(bin.length), far = [5, 9, 14, 20].map(k => Math.max(3, Math.round((k * Math.max(w, h)) / 2400)))
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x
    if (!bin[i]) continue
    let a = 0, b = 0
    for (const k of far) if (across) { a = Math.max(a, y >= k ? data[i - k * w]! : 0); b = Math.max(b, y + k < h ? data[i + k * w]! : 0) } else { a = Math.max(a, x >= k ? data[i - k]! : 0); b = Math.max(b, x + k < w ? data[i + k]! : 0) }
    if (data[i]! < Math.min(a, b) * 0.92) out[i] = 1
  }
  return out
}

/** Keep only long thin strokes in one direction. A line may drift a pixel at a time, as it does on a tilted photo. */
function strokes(bin: Uint8Array, w: number, h: number, across: boolean, min: number): Uint8Array {
  const out = new Uint8Array(w * h), A = across ? w : h, B = across ? h : w
  const at = (a: number, b: number) => (across ? b * w + a : a * w + b)
  const run = new Int32Array(A * B), back = new Int32Array(A * B)
  const walk = (into: Int32Array, from: number, step: number) => {
    for (let a = from; a >= 0 && a < A; a += step) for (let b = 0; b < B; b++) {
      if (!bin[at(a, b)]) continue
      const p = a - step
      let best = 0
      if (p >= 0 && p < A) for (let d = -1; d <= 1; d++) if (b + d >= 0 && b + d < B) best = Math.max(best, into[p * B + b + d]!)
      into[a * B + b] = best + 1
    }
  }
  walk(run, 0, 1); walk(back, A - 1, -1)
  for (let a = 0; a < A; a++) for (let b = 0; b < B; b++) if (run[a * B + b]! + back[a * B + b]! - 1 >= min) out[at(a, b)] = 1
  return out
}

/** The biggest connected set of ruled lines. */
function biggest(mask: Uint8Array, w: number, h: number): Point[] | null {
  const seen = new Uint8Array(w * h), stack: number[] = []
  let best: number[] = [], bestArea = 0
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i] || seen[i]) continue
    const got: number[] = []; let x0 = w, x1 = 0, y0 = h, y1 = 0
    stack.push(i); seen[i] = 1
    while (stack.length) {
      const p = stack.pop()!, x = p % w, y = (p / w) | 0
      got.push(p); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const q = ny * w + nx; if (mask[q] && !seen[q]) { seen[q] = 1; stack.push(q) } }
    }
    const area = (x1 - x0) * (y1 - y0)
    if (area > bestArea) { bestArea = area; best = got }
  }
  return bestArea > w * h * 0.08 ? best.map(p => ({ x: p % w, y: (p / w) | 0 })) : null
}

export function findCorners(g: Gray): Corners | null {
  const bin = ink(g), { width: w, height: h } = g
  const across = strokes(thin(bin, g, true), w, h, true, Math.round(w / 9)), down = strokes(thin(bin, g, false), w, h, false, Math.round(h / 14))
  for (let i = 0; i < across.length; i++) across[i] = across[i]! | down[i]!
  const pts = biggest(across, w, h)
  if (!pts) return null
  const most = (f: (p: Point) => number) => pts.reduce((a, b) => (f(b) > f(a) ? b : a))
  return [most(p => -p.x - p.y), most(p => p.x - p.y), most(p => p.x + p.y), most(p => p.y - p.x)]
}

/** The 3x3 map that takes the corners of a w by h box to the four points. */
function mapFrom(c: Corners, w: number, h: number): number[] {
  const src = [[0, 0], [w, 0], [w, h], [0, h]] as const, m: number[][] = []
  src.forEach(([x, y], i) => { const p = c[i]!; m.push([x, y, 1, 0, 0, 0, -p.x * x, -p.x * y, p.x], [0, 0, 0, x, y, 1, -p.y * x, -p.y * y, p.y]) })
  for (let i = 0; i < 8; i++) {
    let k = i; for (let j = i; j < 8; j++) if (Math.abs(m[j]![i]!) > Math.abs(m[k]![i]!)) k = j
    ;[m[i], m[k]] = [m[k]!, m[i]!]
    const d = m[i]![i]!; if (Math.abs(d) < 1e-12) throw new Error('The four corners must form a box.')
    for (let j = 0; j < 9; j++) m[i]![j]! /= d
    for (let r = 0; r < 8; r++) if (r !== i) { const f = m[r]![i]!; for (let j = 0; j < 9; j++) m[r]![j]! -= f * m[i]![j]! }
  }
  return [...m.map(r => r[8]!), 1]
}

export function flatten(g: Gray, c: Corners, pad = 6): Gray {
  const d = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
  const w = Math.round(Math.max(d(c[0], c[1]), d(c[3], c[2]))), h = Math.round(Math.max(d(c[0], c[3]), d(c[1], c[2])))
  if (w < 60 || h < 60 || w * h > 40_000_000) throw new Error('The four corners must form a box.')
  const m = mapFrom(c, w, h), W = w + pad * 2, H = h + pad * 2, out = new Uint8Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x - pad, v = y - pad, k = m[6]! * u + m[7]! * v + 1, sx = (m[0]! * u + m[1]! * v + m[2]!) / k, sy = (m[3]! * u + m[4]! * v + m[5]!) / k
    const x0 = Math.floor(sx), y0 = Math.floor(sy)
    if (x0 < 0 || y0 < 0 || x0 >= g.width - 1 || y0 >= g.height - 1) { out[y * W + x] = 255; continue }
    const fx = sx - x0, fy = sy - y0, i = y0 * g.width + x0
    out[y * W + x] = (g.data[i]! * (1 - fx) + g.data[i + 1]! * fx) * (1 - fy) + (g.data[i + g.width]! * (1 - fx) + g.data[i + g.width + 1]! * fx) * fy
  }
  return { data: out, width: W, height: H }
}

/** Evens out shadows, so paper is the same white everywhere. */
function even(g: Gray): Gray {
  const { width: w, height: h, data } = g, S = 40, W = Math.ceil(w / S), H = Math.ceil(h / S), paper = new Float64Array(W * H), out = new Uint8Array(w * h)
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const v: number[] = []
    for (let y = r * S; y < Math.min(h, r * S + S); y += 2) for (let x = c * S; x < Math.min(w, c * S + S); x += 2) v.push(data[y * w + x]!)
    paper[r * W + c] = Math.max(20, v.sort((a, b) => a - b)[Math.floor(v.length * 0.8)]!)
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = Math.min(W - 1, Math.max(0, x / S - 0.5)), v = Math.min(H - 1, Math.max(0, y / S - 0.5)), c = Math.floor(u), r = Math.floor(v), c1 = Math.min(W - 1, c + 1), r1 = Math.min(H - 1, r + 1), fx = u - c, fy = v - r
    const p = (paper[r * W + c]! * (1 - fx) + paper[r * W + c1]! * fx) * (1 - fy) + (paper[r1 * W + c]! * (1 - fx) + paper[r1 * W + c1]! * fx) * fy
    out[y * w + x] = Math.min(255, (data[y * w + x]! / p) * 240)
  }
  return { data: out, width: w, height: h }
}

/** Places where a line runs along most of the table. */
function lines(mask: Uint8Array, w: number, h: number, across: boolean, share: number, gap: number): number[] {
  const n = across ? h : w, len = across ? w : h, score = new Float64Array(n)
  // A slightly bent line touches neighbouring rows, so look at a band of 7 pixels at a time.
  for (let b = 0; b < n; b++) { let hit = 0; for (let a = 0; a < len; a++) for (let d = -3; d <= 3; d++) { const q = b + d; if (q >= 0 && q < n && mask[across ? q * w + a : a * w + q]) { hit++; break } } score[b] = hit / len }
  const out: number[] = []
  for (let b = 0; b < n; b++) {
    if (score[b]! < share) continue
    let e = b; while (e + 1 < n && score[e + 1]! >= share) e++
    let top = 0; for (let k = b; k <= e; k++) top = Math.max(top, score[k]!)
    let s = 0, c = 0; for (let k = b; k <= e; k++) if (score[k]! >= top - 0.02) { s += k; c++ }
    const mid = Math.round(s / c)
    if (out.length && mid - out[out.length - 1]! < gap) out[out.length - 1] = Math.round((out[out.length - 1]! + mid) / 2); else out.push(mid)
    b = e
  }
  return out
}

export function findGrid(g: Gray, given?: Corners): Grid | null {
  const corners = given ?? findCorners(g)
  if (!corners) return null
  const flat = even(flatten(g, corners)), { width: w, height: h } = flat, bin = ink(flat, Math.round(w / 60), 0.9)
  const rows = lines(strokes(bin, w, h, true, Math.round(w / 12)), w, h, true, 0.55, 14)
  const cols = lines(strokes(bin, w, h, false, Math.round(h / 16)), w, h, false, 0.55, 18)
  // The outer edges are the table's own corners, even where the pen or a finger hid the line.
  const edges = (v: number[], end: number) => { if (!v.length || v[0]! > 24) v.unshift(6); if (end - v[v.length - 1]! > 24) v.push(end - 6); return v }
  return { flat, corners, rows: edges(rows, h), cols: edges(cols, w) }
}

export function cut(g: Gray, x0: number, y0: number, x1: number, y1: number): Gray {
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(g.width, x1); y1 = Math.min(g.height, y1)
  const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0), out = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) out.set(g.data.subarray((y0 + y) * g.width + x0, (y0 + y) * g.width + x0 + w), y * w)
  return { data: out, width: w, height: h }
}

/** Share of the cell covered in ink, away from its edges. Used to see empty rows and ticks. */
export function inked(cell: Gray): number {
  const m = Math.round(cell.height * 0.14), c = cut(cell, m, m, cell.width - m, cell.height - m), b = ink(c, Math.max(8, Math.round(c.height / 2)), 0.8)
  let n = 0; for (const v of b) n += v
  return n / b.length
}

export const toPng = (g: Gray): Promise<Buffer> => sharp(Buffer.from(g.data), { raw: { width: g.width, height: g.height, channels: 1 } }).png().toBuffer()
