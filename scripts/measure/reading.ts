// How often is the right name picked from a list, given a photo of real handwriting?
// node scripts/measure/reading.ts dev|test
import fs from 'node:fs'
import { Folded, bestText, fold } from '../../src/engine/read/ctc.ts'
import { readLine } from '../../src/engine/read/reader.ts'
const set = process.argv[2]!, smooths = (process.argv[3] ?? '0.03').split(',').map(Number)
const idx = JSON.parse(fs.readFileSync(`research/words_${set}/index.json`, 'utf8')) as { id: number; text: string }[]
let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647
const ed = (a: string, b: string) => { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j]! + 1, q[j - 1]! + 1, p[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q } return p[b.length]! }
const all = [...new Set(idx.map(x => fold(x.text)))]
const N = +(process.argv[4] ?? 600), step = Math.max(1, Math.floor(idx.length / N)), rows = idx.filter((_, i) => i % step === 0).slice(0, N)
const res: Record<string, number> = {}; const hit = (k: string, v: boolean) => { res[k] = (res[k] ?? 0) + (v ? 1 : 0) }
const inS: number[] = [], outS: number[] = []; const marg: { ok: boolean; m: number; s: number; list: boolean }[] = []
for (const r of rows) {
  const read = await readLine(fs.readFileSync(`research/words_${set}/${r.id}.png`)), t = bestText(read, read.alphabet).text, g = fold(r.text)
  hit('text exactly right', fold(t) === g)
  for (const size of [50, 200]) {
    const others = new Set<string>(); for (const k of [0, 1]) for (let i = 0; i < 5; i++) { const w = g.split(' '), o = all[Math.floor(rnd() * all.length)]!.split(' '); w[k] = o[k]!; if (w.join(' ') !== g) others.add(w.join(' ')) } // up to 10 people who share one of the two names
    while (others.size < size - 1) { const o = all[Math.floor(rnd() * all.length)]!; if (o !== g) others.add(o) }
    const list = [g, ...others]
    const near = list.map(n => [ed(fold(t), n) / Math.max(n.length, t.length), n] as const).sort((a, b) => a[0] - b[0])
    hit(`list of ${size}: closest text`, near[0]![1] === g && near[0]![0] < near[1]![0])
    for (const sm of smooths) {
      const f = new Folded(read, read.alphabet, sm), sc = list.map(n => [f.score(n), n] as const).sort((a, b) => b[0] - a[0])
      hit(`list of ${size}: letter chances ${sm}`, sc[0]![1] === g)
      if (size === 200 && sm === smooths[0]) {
        marg.push({ ok: sc[0]![1] === g, m: sc[0]![0] - sc[1]![0], s: sc[0]![0], list: true })
        const no = sc.filter(x => x[1] !== g); marg.push({ ok: false, m: no[0]![0] - no[1]![0], s: no[0]![0], list: false })
      }
    }
  }
}
console.log(set, rows.length, 'pictures'); for (const [k, v] of Object.entries(res)) console.log((100 * v / rows.length).toFixed(1) + '%', k)
for (const s of [-0.6, -0.9, -1.2, -1.5]) for (const m of [0.15, 0.3, 0.5]) { const on = marg.filter(x => x.list && x.s > s && x.m > m), off = marg.filter(x => !x.list && x.s > s && x.m > m); console.log('auto if score>', s, 'lead>', m, ': accepted', (100 * on.length / rows.length).toFixed(1) + '%', 'right', (100 * on.filter(x => x.ok).length / on.length).toFixed(1) + '%', '| name not on list, wrongly accepted', (100 * off.length / rows.length).toFixed(1) + '%') }
