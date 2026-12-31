// Whole made-up photos in, rows and people out. node scripts/measure/sheets.ts dev|test how-many [folder for pictures]
import fs from 'node:fs'
import { fold } from '../../src/engine/read/ctc.ts'
import { openPhoto } from '../../src/engine/sheet/find.ts'
import { distance, readSheet } from '../../src/engine/sheet/read.ts'
import { makeSheet, random } from './make-sheet.ts'
const [set = 'dev', count = '10', dir] = process.argv.slice(2), base = set === 'test' ? 9000 : 100
const words = JSON.parse(fs.readFileSync(`research/words_${set}/index.json`, 'utf8')) as { id: number; text: string }[]
const t = { sheets: 0, found: 0, heading: 0, rowsRight: 0, signed: 0, seen: 0, extra: 0, top: 0, top5: 0, plain: 0, auto: 0, autoRight: 0, absent: 0, absentAuto: 0, ms: 0 }
for (let s = 0; s < +count; s++) {
  const made = await makeSheet(set, words, base + s), rnd = random(base * 7 + s)
  if (dir) fs.writeFileSync(`${dir}/${set}-${s}.jpg`, made.photo)
  // 150 people on file. One signer in ten is new and not on the list.
  const away = new Set(made.names.filter(() => rnd() < 0.1).map(fold)), list = new Map<string, { id: string; names: string[] }>()
  for (const n of made.names) if (!away.has(fold(n))) list.set(fold(n), { id: fold(n), names: [n] })
  while (list.size < 150) { const w = words[Math.floor(rnd() * words.length)]!.text; if (!away.has(fold(w))) list.set(fold(w), { id: fold(w), names: [w] }) }
  const people = [...list.values()], start = Date.now(), got = await readSheet(await openPhoto(made.photo), people)
  t.ms += Date.now() - start; t.sheets++; t.signed += made.names.length
  if (!got) { console.log(s, 'no table found'); continue }
  const off = Math.max(...got.grid.corners.map((c, i) => Math.hypot(c.x - made.corners[i]!.x * 2400 / 2800, c.y - made.corners[i]!.y * 2400 / 2800)))
  if (off < 25) t.found++
  if (got.header >= 0) t.heading++
  if (got.rows.length === made.names.length) t.rowsRight++; else console.log(s, 'rows', got.rows.length, 'of', made.names.length, 'corner off', off.toFixed(0), 'lines', got.grid.rows.length, got.grid.cols.length, got.roles.join())
  t.extra += got.rows.filter(r => r.row > made.names.length).length
  made.names.forEach((n, i) => {
    const row = got.rows.find(r => r.row === i + 1), g = fold(n); if (!row) return
    t.seen++
    if (away.has(g)) { t.absent++; if (row.accepted) t.absentAuto++; return }
    if (row.guesses[0]?.id === g) t.top++
    if (row.guesses.some(x => x.id === g)) t.top5++
    if (people.map(p => [distance(fold(row.text), p.id) / Math.max(p.id.length, row.text.length), p.id] as const).sort((a, b) => a[0] - b[0])[0]![1] === g) t.plain++
    if (row.accepted) { t.auto++; if (row.accepted === g) t.autoRight++ }
  })
}
const on = t.seen - t.absent, p = (a: number, b: number) => `${a} of ${b} (${(100 * a / Math.max(1, b)).toFixed(1)}%)`
console.log(`${set}: ${t.sheets} sheets, ${(t.ms / t.sheets / 1000).toFixed(1)} s each
table corners found: ${p(t.found, t.sheets)} | heading found: ${p(t.heading, t.sheets)} | every row found and no extra: ${p(t.rowsRight, t.sheets)}
signed rows found: ${p(t.seen, t.signed)} | extra rows: ${t.extra}
right person first: ${p(t.top, on)} | in first five: ${p(t.top5, on)} | closest to the plain text: ${p(t.plain, on)}
taken without asking: ${p(t.auto, on)}, of them right: ${p(t.autoRight, t.auto)}
new people wrongly taken for somebody on file: ${p(t.absentAuto, t.absent)}`)
