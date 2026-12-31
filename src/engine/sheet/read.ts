// Reads a photographed sign-in sheet row by row. It suggests who signed. A person decides the doubtful ones.
import { type Folded as FoldedType, Folded, bestText, fold } from '../read/ctc.ts'
import { readLine } from '../read/reader.ts'
import { type Corners, type Gray, type Grid, cut, findGrid, inked, toPng } from './find.ts'

export type Role = 'name' | 'first' | 'last' | 'signature' | 'phone' | 'zip' | 'birth' | 'time' | 'number' | 'other'
export type OnFile = { id: string; names: string[] }
export type Guess = { id: string; name: string; score: number }
export type Row = { row: number; box: [number, number, number, number]; picture: Buffer; text: string; sure: number; guesses: Guess[]; /** Safe to take without asking. */ accepted: string | null }
export type SheetReading = { grid: Grid; roles: Role[]; header: number; rows: Row[] }

const HEAD: [Role, string[]][] = [
  ['first', ['first name', 'first', 'nombre']], ['last', ['last name', 'last', 'surname', 'family name', 'apellido']],
  ['name', ['name', 'full name', 'print name', 'printed name', 'participant', 'participant name', 'name (print)', 'client name', 'student', 'student name', 'nombre y apellido']],
  ['signature', ['signature', 'sign', 'sign here', 'initials', 'firma']], ['phone', ['phone', 'phone number', 'telephone', 'cell', 'telefono']],
  ['zip', ['zip', 'zip code', 'zipcode']], ['birth', ['date of birth', 'dob', 'birth date', 'birthday', 'birth year']], ['time', ['time', 'time in', 'time out', 'in', 'out', 'hora']], ['number', ['no.', 'no', '#', 'number']],
]
export function distance(a: string, b: string): number {
  let p = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j]! + 1, q[j - 1]! + 1, p[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q }
  return p[b.length]!
}
export function roleOf(text: string): Role {
  const t = fold(text).replace(/[^a-z#. ()]/g, '').trim()
  let best: Role = 'other', off = 0.26
  if (t) for (const [role, words] of HEAD) for (const w of words) { const d = distance(t, w) / Math.max(w.length, t.length); if (d < off) { off = d; best = role } }
  return best
}

/** Cut the writing out of a cell: inside the ruled lines, then close around the ink. */
export function writing(flat: Gray, x0: number, y0: number, x1: number, y1: number): Gray {
  const c = cut(flat, x0 + 5, y0 + 4, x1 - 4, y1 - 3), dark = Math.max(40, mean(c) * 0.72)
  let l = c.width, r = 0, t = c.height, b = 0
  const { width: w, height: h, data } = c, seen = new Uint8Array(w * h)
  for (let i = 0; i < data.length; i++) {
    if (seen[i] || data[i]! >= dark) continue
    const got = [i]; seen[i] = 1; let x0 = w, x1 = 0, y0 = h, y1 = 0
    for (let k = 0; k < got.length; k++) {
      const p = got[k]!, x = p % w, y = (p / w) | 0
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy, q = ny * w + nx; if (nx >= 0 && ny >= 0 && nx < w && ny < h && !seen[q] && data[q]! < dark) { seen[q] = 1; got.push(q) } }
    }
    // Specks, and what is left of the ruled lines along the edge of the cell.
    const flatBit = (y0 < 3 || y1 > h - 4) && y1 - y0 < 9 && x1 - x0 > 2 * (y1 - y0), sideBit = (x0 < 3 || x1 > w - 4) && x1 - x0 < 9 && y1 - y0 > 2 * (x1 - x0)
    if (got.length < 5 || flatBit || sideBit) { for (const p of got) data[p] = 240; continue }
    l = Math.min(l, x0); r = Math.max(r, x1); t = Math.min(t, y0); b = Math.max(b, y1)
  }
  if (r - l < 6 || b - t < 6) return c
  return cut(c, l - 6, t - 4, r + 7, b + 5)
}
const mean = (g: Gray) => { let s = 0; for (const v of g.data) s += v; return s / g.data.length }

/** Limits chosen on the design set. See README. */
export const SURE = { score: -0.6, lead: 0.3 }

export function rank(f: FoldedType, people: OnFile[]): Guess[] {
  return people.map(p => {
    let score = -Infinity, name = p.names[0] ?? ''
    for (const n of p.names) {
      const words = n.trim().split(/\s+/), ways = words.length > 1 ? [n, `${words[words.length - 1]} ${words.slice(0, -1).join(' ')}`] : [n]
      for (const w of ways) { const s = f.score(w); if (s > score) { score = s; name = n } }
    }
    return { id: p.id, name, score }
  }).sort((a, b) => b.score - a.score)
}

export async function readSheet(photo: Gray, people: OnFile[], opt: { corners?: Corners; roles?: Role[]; header?: number } = {}): Promise<SheetReading | null> {
  const grid = findGrid(photo, opt.corners)
  if (!grid || grid.rows.length < 2 || grid.cols.length < 2) return null
  const { flat, rows, cols } = grid
  let roles = opt.roles, header = opt.header ?? -1
  if (!roles) {
    // The heading is usually the first row, but some sheets have a title row inside the table.
    for (let r = 0; r < Math.min(3, rows.length - 1) && !roles; r++) {
      const got: Role[] = []
      for (let c = 0; c + 1 < cols.length; c++) {
        const cell = cut(flat, cols[c]!, rows[r]!, cols[c + 1]!, rows[r + 1]!)
        if (inked(cell) < 0.004) { got.push('other'); continue }
        const read = await readLine(await toPng(writing(flat, cols[c]!, rows[r]!, cols[c + 1]!, rows[r + 1]!)))
        got.push(roleOf(bestText(read, read.alphabet).text))
      }
      if (got.some(x => x === 'name' || x === 'first' || x === 'last')) { roles = got; header = r }
    }
  }
  // Nobody knows which column holds the names, so ask rather than read the wrong one.
  if (!roles) return { grid, roles: cols.slice(1).map(() => 'other' as const), header: -1, rows: [] }
  const at = (role: Role) => roles.indexOf(role), one = at('name'), first = at('first'), last = at('last')
  const from = one >= 0 ? one : first >= 0 && last >= 0 ? Math.min(first, last) : Math.max(first, last)
  const to = one >= 0 ? one : Math.max(first, last)
  if (from < 0) return { grid, roles, header, rows: [] }
  const out: Row[] = []
  for (let r = header + 1; r + 1 < rows.length; r++) {
    const y0 = rows[r]!, y1 = rows[r + 1]!, parts = to - from > 1 ? [from, to] : Array.from({ length: to - from + 1 }, (_, i) => from + i)
    if (y1 - y0 < 14 || parts.every(c => inked(cut(flat, cols[c]!, y0, cols[c + 1]!, y1)) < 0.006)) continue
    const reads = []
    for (const c of parts) reads.push(await readLine(await toPng(writing(flat, cols[c]!, y0, cols[c + 1]!, y1))))
    const texts = reads.map(x => bestText(x, x.alphabet)), swapped = parts.length === 2 && last < first
    const box: Row['box'] = [cols[from]!, y0, cols[to + 1]!, y1]
    let guesses: Guess[]
    if (reads.length === 1) guesses = rank(new Folded(reads[0]!, reads[0]!.alphabet), people)
    else {
      const f = reads.map(x => new Folded(x, x.alphabet))
      guesses = people.map(p => {
        let score = -Infinity, name = p.names[0] ?? ''
        for (const n of p.names) { const w = n.trim().split(/\s+/), a = w[0]!, b = w.slice(1).join(' ') || a, [x, y] = swapped ? [b, a] : [a, b]; const s = (f[0]!.score(x) * x.length + f[1]!.score(y) * y.length) / (x.length + y.length); if (s > score) { score = s; name = n } }
        return { id: p.id, name, score }
      }).sort((a, b) => b.score - a.score)
    }
    guesses = guesses.slice(0, 5).filter(g => g.score > -4)
    const [a, b] = guesses, safe = a && a.score > SURE.score && (!b || a.score - b.score > SURE.lead)
    out.push({ row: r, box, picture: await toPng(cut(flat, box[0], y0 - 4, box[2], y1 + 4)), text: (swapped ? [...texts].reverse() : texts).map(t => t.text).join(' ').trim(), sure: Math.min(...texts.map(t => t.sure)), guesses, accepted: safe ? a.id : null })
  }
  // One person cannot be on two rows of one sheet without somebody looking.
  for (const x of out) if (x.accepted && out.some(y => y !== x && y.accepted === x.accepted)) { const id = x.accepted; for (const y of out) if (y.accepted === id) y.accepted = null }
  return { grid, roles, header, rows: out }
}
