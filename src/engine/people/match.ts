// Decides whether two records are the same person. It never merges a doubtful pair: it asks.
import { type FirstLike, type LastLike, type NameParts, alike, compareFirst, compareLast, parseName, plain, sound } from './names.ts'

export type Facts = { name: string; birth?: string | null; zip?: string | null; phone?: string | null }
export type Known = Facts & { id: string; aliases?: string[] }
export type Verdict = 'same' | 'ask' | 'different'
export type Match = { id: string; verdict: Verdict; score: number; why: string[]; exact: boolean }

/** How common each name is in this charity's own list. Two "Rosario Quispe" mean more than two "Maria Garcia". */
export class Commonness {
  private first = new Map<string, number>()
  private last = new Map<string, number>()
  private n = 0
  add(p: NameParts) {
    this.n++
    this.first.set(p.first, (this.first.get(p.first) ?? 0) + 1)
    this.last.set(p.last, (this.last.get(p.last) ?? 0) + 1)
  }
  /** Chance that a random other person has this name. The added counts keep small lists cautious. */
  rate(part: 'first' | 'last', value: string): number {
    const seen = (part === 'first' ? this.first : this.last).get(value) ?? 0
    return Math.min(0.2, (Math.max(0, seen - 1) + 0.7) / (this.n + 120))
  }
}

const FIRST: Record<FirstLike, number> = { same: 0, nickname: -1.2, close: -2.2, sounds: -2.8, initial: -3.6, middle: -2.5, missing: -5, different: -9 }
const LAST: Record<LastLike, number> = { same: 0, part: -1.4, close: -2.2, sounds: -2.8, initial: -4.5, missing: -5.2, different: -9 }
const SAY_FIRST: Partial<Record<FirstLike, string>> = { nickname: 'short form of the same first name', close: 'first names one or two letters apart', sounds: 'first names sound alike', initial: 'only a first initial', middle: 'one uses a middle name', different: 'different first names' }
const SAY_LAST: Partial<Record<LastLike, string>> = { part: 'one leaves out a family name', close: 'last names one or two letters apart', sounds: 'last names sound alike', initial: 'only a last initial', missing: 'no last name', different: 'different last names' }

const digits = (s?: string | null) => (s ?? '').replace(/\D/g, '')
/** 'YYYY-MM-DD' or 'YYYY'. */
export function compareBirth(a?: string | null, b?: string | null): 'same' | 'year' | 'slip' | 'different' | 'unknown' {
  if (!a || !b) return 'unknown'
  if (a === b) return a.length > 4 ? 'same' : 'year'
  if (a.length === 4 || b.length === 4) return a.slice(0, 4) === b.slice(0, 4) ? 'year' : 'different'
  const [y1, m1, d1] = a.split('-') as [string, string, string], [y2, m2, d2] = b.split('-') as [string, string, string]
  if (y1 === y2 && m1 === d2 && d1 === m2) return 'slip'
  const off = [...digits(a)].filter((c, i) => c !== digits(b)[i]).length
  return off === 1 || (off === 2 && [...digits(a)].sort().join() === [...digits(b)].sort().join()) ? 'slip' : 'different'
}

export function compare(a: Facts, b: Facts, common: Commonness, pa = parseName(a.name), pb = parseName(b.name)): Omit<Match, 'id'> {
  const why: string[] = []
  let f = compareFirst(pa, pb), l = compareLast(pa, pb)
  // "Garcia Maria" on one sheet and "Maria Garcia" on the next, or only one name written down.
  if (f === 'different' && pa.last && pb.last) {
    const t: NameParts = { first: pb.last, rest: [], last: pb.first }
    const f2 = compareFirst(pa, t), l2 = compareLast(pa, t)
    if (FIRST[f2] > -5 && LAST[l2] > -4 && (FIRST[f2] + LAST[l2] > -4.5)) { f = f2; l = l2; why.push('first and last name swapped') }
  }
  let only = 0
  if (!pa.last !== !pb.last) {
    const one = pa.last ? pb : pa, two = pa.last ? pa : pb
    if (f === 'different' || f === 'missing') {
      const k = compareLast({ first: '', rest: [], last: one.first }, two)
      if (k === 'same' || k === 'close' || k === 'sounds') { only = -Math.log(common.rate('last', two.last)) + LAST[k]; f = 'missing'; why.push('only a last name was written') }
    }
  }
  const sayFirst = SAY_FIRST[f], sayLast = SAY_LAST[l]
  if (sayFirst) why.push(sayFirst)
  if (sayLast) why.push(sayLast)
  if (f === 'same' && l === 'same') why.push('same name')
  const rare = (part: 'first' | 'last', v: string, like: string) => (like === 'different' || like === 'missing' ? 0 : like === 'initial' ? 1.5 : -Math.log(common.rate(part, v)))
  let score = rare('first', pa.first, f) + FIRST[f] + rare('last', pa.last, l) + LAST[l]
  if (only) score = only - 1
  // Middle initials that disagree: Maria G Lopez and Maria T Lopez.
  const ma = pa.rest[0]?.[0], mb = pb.rest[0]?.[0]
  let clash = false
  if (l !== 'part' && f !== 'middle' && ma && mb && ma !== mb) { score -= 3.5; clash = true; why.push('different middle initials') }
  const birth = compareBirth(a.birth, b.birth)
  if (birth === 'same') { score += 7; why.push('same birth date') }
  if (birth === 'year') { score += 3.2; why.push('same birth year') }
  if (birth === 'slip') { score += 3.5; why.push('birth dates one slip apart') }
  if (birth === 'different') { score -= 8; clash = true; why.push('different birth dates') }
  const pha = digits(a.phone).slice(-4), phb = digits(b.phone).slice(-4)
  if (pha.length === 4 && phb.length === 4) {
    if (pha === phb) { score += 5; why.push('same phone ending') } else { score -= 0.8; why.push('different phones') }
  }
  const za = digits(a.zip).slice(0, 5), zb = digits(b.zip).slice(0, 5)
  if (za.length === 5 && zb.length === 5) {
    if (za === zb) { score += 1.2; why.push('same ZIP') } else { score -= 1.2; why.push('different ZIPs') }
  }
  const namesFit = f !== 'different' && f !== 'missing' && l !== 'different' && l !== 'missing' && l !== 'initial'
  const exact = f === 'same' && l === 'same'
  const strong = birth === 'same' || pha.length === 4 && pha === phb
  let verdict: Verdict = 'different'
  if (score >= (exact ? 6 : 9) && namesFit && !clash && (exact || strong || (f !== 'initial' && score >= 10.5 && birth === 'year'))) verdict = 'same'
  else if (score >= 4.5 && birth !== 'different' && f !== 'different' && l !== 'different') verdict = 'ask'
  else if (score >= 2.5 && (birth === 'year' || birth === 'same') && f !== 'different' && l !== 'different') verdict = 'ask'
  else if (exact && birth === 'different') verdict = 'ask' // parent and child, or a birth date copied wrongly
  else if (only && score >= 2.5 && birth !== 'different') verdict = 'ask'
  else if (birth === 'same' && (f !== 'different' || l !== 'different') && f !== 'missing') { verdict = 'ask'; if (l === 'same') why.push('could be twins') } // or a new married name
  return { verdict, score, why, exact }
}

/** People already on file, ready for quick look-ups. */
export class Register {
  readonly common = new Commonness()
  private rows: { k: Known; parts: { name: string; p: NameParts }[] }[] = []
  private apart = new Set<string>()
  constructor(people: Known[], notSame: [string, string][] = []) {
    for (const k of people) this.add(k)
    for (const [a, b] of notSame) this.apart.add(pair(a, b))
  }
  add(k: Known) {
    this.common.add(parseName(k.name))
    this.rows.push({ k, parts: [k.name, ...(k.aliases ?? [])].map(name => ({ name, p: parseName(name) })) })
  }
  /** Call after a person's facts or spellings changed. */
  update(k: Known) {
    const row = this.rows.find(r => r.k.id === k.id)
    if (row) { row.k = k; row.parts = [k.name, ...(k.aliases ?? [])].map(name => ({ name, p: parseName(name) })) }
  }
  keepApart(a: string, b: string) { this.apart.add(pair(a, b)) }

  find(x: Facts, selfId?: string): Match[] {
    const px = parseName(x.name), out: Match[] = []
    if (!px.first) return out
    for (const { k, parts } of this.rows) {
      if (k.id === selfId || (selfId && this.apart.has(pair(selfId, k.id)))) continue
      let best: Match | null = null
      for (const { name, p } of parts) {
        if (!maybe(px, p, x, k)) continue
        const m = compare(x, { ...k, name }, this.common, px, p)
        if (!best || m.score > best.score) best = { id: k.id, ...m }
      }
      if (best && best.verdict !== 'different') out.push(best)
    }
    out.sort((a, b) => b.score - a.score)
    // Two people on file fit about equally well, so a person has to choose.
    if (out[0]?.verdict === 'same' && out[1] && out[0].score - out[1].score < 2.5 && !(out[0].exact && !out[1].exact)) out[0] = { ...out[0], verdict: 'ask', why: [...out[0].why, 'more than one person fits'] }
    return out
  }

  /** Pairs on file that may be the same person counted twice. */
  doubles(): { a: string; b: string; score: number; why: string[]; verdict: Verdict }[] {
    const out: { a: string; b: string; score: number; why: string[]; verdict: Verdict }[] = []
    for (let i = 0; i < this.rows.length; i++) for (let j = i + 1; j < this.rows.length; j++) {
      const A = this.rows[i]!, B = this.rows[j]!
      if (this.apart.has(pair(A.k.id, B.k.id))) continue
      let best: Omit<Match, 'id'> | null = null
      for (const x of A.parts) for (const y of B.parts) if (maybe(x.p, y.p, A.k, B.k)) {
        const m = compare({ ...A.k, name: x.name }, { ...B.k, name: y.name }, this.common, x.p, y.p)
        if (!best || m.score > best.score) best = m
      }
      if (best && best.verdict !== 'different') out.push({ a: A.k.id, b: B.k.id, score: best.score, why: best.why, verdict: best.verdict })
    }
    return out.sort((a, b) => b.score - a.score)
  }
}
const pair = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)
/** A cheap test that skips pairs with nothing in common. */
function maybe(a: NameParts, b: NameParts, x: Facts, y: Facts): boolean {
  if (x.birth && x.birth.length > 4 && x.birth === y.birth) return true
  if (!a.last || !b.last) return a.first[0] === b.first[0]
  if (a.last[0] === b.last[0] || a.first[0] === b.first[0] || a.first[0] === b.last[0]) return true
  return sound(a.last) === sound(b.last) || a.rest.includes(b.last) || b.rest.includes(a.last) || alike(a.last, b.last) > 0.9
}
export { plain }
