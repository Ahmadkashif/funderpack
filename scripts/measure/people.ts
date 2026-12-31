// How close is the count of different people when names are misspelt?
// Made-up people with typing errors from the public FEBRL set. node scripts/measure/people.ts design|final [show]
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { type Facts, type Known, Register } from '../../src/engine/people/match.ts'
import { alike, plain } from '../../src/engine/people/names.ts'
const rows = ['dataset4a', 'dataset4b'].flatMap(f => fs.readFileSync(`research/febrl/${f}.csv`, 'utf8').trim().split('\n').slice(1)).map(l => l.split(',').map(x => x.trim()))
  .map(c => ({ id: c[0]!, who: c[0]!.split('-')[1]!, name: `${c[1]} ${c[2]}`.trim(), zip: '0' + c[7]!, birth: /^\d{8}$/.test(c[9]!) ? `${c[9]!.slice(0, 4)}-${c[9]!.slice(4, 6)}-${c[9]!.slice(6)}` : null }))
const h = (s: string) => parseInt(createHash('sha256').update('p' + s).digest('hex').slice(0, 8), 16)
const side = process.argv[2] === 'final' ? 1 : 0
const modes: Record<string, (r: typeof rows[0]) => Facts> = { 'name only': (r: typeof rows[0]) => ({ name: r.name }), 'name and ZIP': (r: typeof rows[0]) => ({ name: r.name, zip: r.zip }), 'name and birth year': (r: typeof rows[0]) => ({ name: r.name, birth: r.birth?.slice(0, 4) }), 'name and birth date': (r: typeof rows[0]) => ({ name: r.name, birth: r.birth }) }
for (const [mode, take] of Object.entries(modes)) {
  let real = 0, simple = 0, near = 0, nearWrong = 0, auto = 0, asked = 0, final = 0, wrong = 0, wrongPairs = 0, n = 0; const ex: string[] = []
  for (let g = 0; g < 4; g++) {
    // One charity: about 250 people, each written down twice.
    const mine = rows.filter(r => h(r.who) % 2 === side && Math.floor(h(r.who) / 2) % 10 === g).sort((a, b) => h(a.id) - h(b.id))
    n += mine.length; real += new Set(mine.map(r => r.who)).size; simple += new Set(mine.map(r => plain(r.name))).size
    { const seen: { p: string; who: string }[] = []; for (const r of mine) { const p = plain(r.name), s = seen.find(s => alike(s.p, p) >= 0.92); if (!s) seen.push({ p, who: r.who }); else if (s.who !== r.who) nearWrong++ } near += seen.length }
    for (const ask of [false, true]) {
      const reg = new Register([]), owner = new Map<string, string>()
      const known: Known[] = []
      for (const r of mine) {
        const x = take(r); let to: string | null = null
        const found = r.name ? reg.find(x) : []
        if (found[0]?.verdict === 'same') { to = found[0].id; if (owner.get(to) !== r.who) { if (ask) { wrong++; ex.push(`WRONG ${r.name} ${x.birth ?? ''} = ${known.find(k => k.id === to)!.name} ${known.find(k => k.id === to)!.birth ?? ''} ${found[0].score.toFixed(1)}`) } } }
        else if (ask && found.length) { asked++; to = found.slice(0, 3).find(f => owner.get(f.id) === r.who)?.id ?? null }
        if (to) { const k = known.find(k => k.id === to)!; if (!k.aliases!.includes(r.name)) k.aliases!.push(r.name); k.birth ??= x.birth; reg.update(k) }
        else { const k: Known = { id: r.id, ...x, aliases: [] }; known.push(k); reg.add(k); owner.set(r.id, r.who); if (ask && [...owner.values()].filter(w => w === r.who).length > 1) ex.push(`MISSED ${r.name} ${x.birth ?? ''} ~ ${known.filter(k => owner.get(k.id) === r.who).map(k => k.name + ' ' + (k.birth ?? '')).join(' / ')}`) }
      }
      if (ask) final += known.length; else auto += known.length
    }
  }
  const p = (v: number) => `${v} (${v >= real ? '+' : ''}${(100 * (v - real) / real).toFixed(1)}%)`
  console.log(`${mode}: ${n} entries, really ${real} people | same spelling counted once: ${p(simple)} | 92% alike counted once: ${p(near)}, ${nearWrong} wrongly joined | ours, no questions answered: ${p(auto)} | after ${asked} questions: ${p(final)} | wrongly joined entries ${wrong}`)
  if (process.argv[3]) console.log(ex.filter((_, i) => i % Math.ceil(ex.length / 14) === 0).join('\n'))
}
