// Scores a known name directly against the reader's letter probabilities.
// Reading a scrawl to text first and comparing the text afterwards throws away the reader's second choices.
// Here "Rosa Lima" can win even when the reader's first choice was "Rofa Lina".

export type Reading = { probs: Float32Array; steps: number; classes: number }

export class Alphabet {
  readonly index = new Map<string, number>()
  readonly folded = new Map<string, number[]>()
  readonly chars: string[]
  constructor(chars: string[]) {
    this.chars = chars
    chars.forEach((c, i) => {
      if (i === 0 || c === '') return
      if (!this.index.has(c)) this.index.set(c, i)
      const f = fold(c)
      if (f.length === 1) this.folded.set(f, [...(this.folded.get(f) ?? []), i])
    })
  }
}

export const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** The reader's own best guess, with how sure it is of each letter (0 to 1). */
export function bestText(r: Reading, a: Alphabet): { text: string; sure: number } {
  let text = '', last = 0, sum = 0, n = 0
  for (let t = 0; t < r.steps; t++) {
    let b = 0, bv = -1
    for (let c = 0; c < r.classes; c++) { const v = r.probs[t * r.classes + c]!; if (v > bv) { bv = v; b = c } }
    if (b && b !== last) { text += a.chars[b] ?? ''; sum += bv; n++ }
    last = b
  }
  return { text: text.replace(/\s+/g, ' ').trim(), sure: n ? sum / n : 0 }
}

/** Letter tables folded to lower case without accents, smoothed so one bad step cannot rule a name out. */
export class Folded {
  readonly letters: string[]
  readonly at = new Map<string, number>()
  readonly table: Float64Array
  readonly best: number
  readonly r: Reading
  constructor(r: Reading, a: Alphabet, smooth = 0.03) {
    this.r = r
    this.letters = ['', ...a.folded.keys()]
    this.letters.forEach((l, i) => this.at.set(l, i))
    const w = this.letters.length
    this.table = new Float64Array(r.steps * w)
    let best = 0
    for (let t = 0; t < r.steps; t++) {
      const row = t * r.classes
      let top = 0
      for (let l = 0; l < w; l++) {
        let p = 0
        if (l === 0) p = r.probs[row]!
        else for (const i of a.folded.get(this.letters[l]!)!) p += r.probs[row + i]!
        const v = p * (1 - smooth) + smooth / w
        this.table[t * w + l] = Math.log(v)
        if (v > top) top = v
      }
      best += Math.log(top)
    }
    this.best = best
  }

  /** Log chance of the text given the picture, minus the best possible path, per letter. 0 is perfect. */
  score(text: string): number {
    const ids: number[] = []
    for (const c of fold(text)) { const i = this.at.get(c); if (i !== undefined) ids.push(i) }
    if (!ids.length) return -Infinity
    const w = this.letters.length, S = ids.length * 2 + 1, T = this.r.steps, space = this.at.get(' ')
    let cur = new Float64Array(S).fill(-Infinity), next = new Float64Array(S)
    cur[0] = this.table[0]!
    cur[1] = this.table[ids[0]!]!
    for (let t = 1; t < T; t++) {
      const row = t * w
      for (let s = 0; s < S; s++) {
        const letter = s % 2 ? ids[(s - 1) / 2]! : 0
        let v = cur[s]!
        if (s > 0) v = add(v, cur[s - 1]!)
        if (s % 2 && s > 2 && ids[(s - 3) / 2] !== letter) v = add(v, cur[s - 2]!)
        // People often leave no gap between names, so a space may be skipped.
        if (s % 2 && s > 4 && ids[(s - 3) / 2] === space) v = add(v, add(cur[s - 3]!, cur[s - 4]!) + SKIP_SPACE)
        next[s] = v + this.table[row + letter]!
      }
      ;[cur, next] = [next, cur]
    }
    return (add(cur[S - 1]!, cur[S - 2]!) - this.best) / ids.length
  }
}

const SKIP_SPACE = Math.log(0.3)
function add(a: number, b: number): number {
  if (a === -Infinity) return b
  if (b === -Infinity) return a
  const m = a > b ? a : b
  return m + Math.log1p(Math.exp(-Math.abs(a - b)))
}
