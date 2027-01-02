// Turns a report layout into numbers, checks and plain sentences. No names ever enter this file's output.
import { AGE_BANDS, type Counted, Counter, type Field, type Measure, type Records, type Scope, hideSmall } from '../count/count.ts'
import { INCOMES, RACES } from './cdbg.ts'

export type Block =
  | { id: string; type: 'number'; label: string; measure: Measure }
  | { id: string; type: 'split'; label: string; of: 'people' | 'new_people' | 'visits'; field: Field; options?: Option[] }
  | { id: string; type: 'grid'; label: string; of: 'people' | 'new_people' } // race by Hispanic or Latino
  | { id: string; type: 'words'; label: string; hint?: string }
export type Option = { value: string; label: string }
export type Layout = { id: string; name: string; about: string; blocks: Block[] }

export type Cell = { key: string; label: string; shown: string; counted: Counted }
export type Made = { id: string; type: Block['type']; label: string; cells: Cell[]; text?: string }
export type Check = { level: 'fix' | 'look'; text: string; people?: string[]; field?: Field }
export type Report = { scope: Scope; blocks: Made[]; checks: Check[] }

const YES_NO: Option[] = [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]
export const FIELD_NAMES: Record<string, string> = { race: 'race', hispanic: 'Hispanic or Latino', income: 'household income level', age: 'age', sex: 'sex', zip: 'ZIP code', household: 'household size', female_head: 'female head of household', disability: 'disability', veteran: 'veteran' }
export function optionsFor(field: Field, r: Records): Option[] {
  if (field === 'race') return [...RACES]
  if (field === 'income') return [...INCOMES]
  if (field === 'age') return AGE_BANDS
  if (field === 'hispanic' || field === 'female_head' || field === 'disability' || field === 'veteran') return YES_NO
  const seen = new Set(r.people.map(p => (field === 'zip' ? p.zip?.slice(0, 5) : p.answers[field])).filter((x): x is string => !!x))
  return [...seen].sort().map(value => ({ value, label: value }))
}

export const LAYOUTS: Layout[] = [
  { id: 'city', name: 'City CDBG quarterly', about: 'New people served in the period, by race, ethnicity and income.', blocks: [
    { id: 'new', type: 'number', label: 'New people served in this period', measure: { kind: 'new_people' } },
    { id: 'race', type: 'grid', label: 'New people by race and ethnicity', of: 'new_people' },
    { id: 'income', type: 'split', label: 'New people by household income', of: 'new_people', field: 'income' },
    { id: 'head', type: 'number', label: 'New people in a household headed by a woman', measure: { kind: 'new_people', field: 'female_head', value: 'yes' } },
    { id: 'did', type: 'words', label: 'What the program did in this period' }] },
  { id: 'foundation', name: 'Foundation report', about: 'Reach, results and the story behind them.', blocks: [
    { id: 'people', type: 'number', label: 'People served', measure: { kind: 'people' } },
    { id: 'visits', type: 'number', label: 'Visits', measure: { kind: 'visits' } },
    { id: 'sessions', type: 'number', label: 'Sessions held', measure: { kind: 'sessions' } },
    { id: 'age', type: 'split', label: 'People by age', of: 'people', field: 'age' },
    { id: 'story', type: 'words', label: 'What changed for people', hint: 'Leave names out. "One parent told us" is enough.' },
    { id: 'learned', type: 'words', label: 'What we learned' }] },
  { id: 'page', name: 'One page summary', about: 'The main numbers for a board or a small funder.', blocks: [
    { id: 'people', type: 'number', label: 'People served', measure: { kind: 'people' } },
    { id: 'visits', type: 'number', label: 'Visits', measure: { kind: 'visits' } },
    { id: 'zip', type: 'split', label: 'People by ZIP code', of: 'people', field: 'zip' },
    { id: 'words', type: 'words', label: 'In our words' }] },
  { id: 'blank', name: 'Our funder\'s own form', about: 'Copy each question from the form and say what answers it.', blocks: [] },
]

const plural = (n: number, one: string, many: string) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`

export function makeReport(layout: Pick<Layout, 'blocks'>, r: Records, scope: Scope, opt: { hideUnder?: number; words?: Record<string, string> } = {}): Report {
  const c = new Counter(r, scope), checks: Check[] = [], asked = new Set<string>()
  const cell = (key: string, label: string, counted: Counted): Cell => ({ key, label, shown: counted.value.toLocaleString('en-US'), counted })
  const conceal = (cells: Cell[]) => {
    if (!opt.hideUnder) return cells
    const h = hideSmall(cells.map(x => x.counted.value), opt.hideUnder)
    return cells.map((x, i) => (h[i] === null ? { ...x, shown: 'not shown' } : x))
  }
  const lacking = (field: Field, missing: Counted) => {
    if (!missing.people.length || asked.has(field)) return
    asked.add(field)
    checks.push({ level: 'fix', text: `${plural(missing.people.length, 'person has', 'people have')} no answer for ${FIELD_NAMES[field] ?? field.replace('custom:', '')}.`, people: missing.people, field })
  }
  const blocks = layout.blocks.map((b): Made => {
    if (b.type === 'words') return { id: b.id, type: b.type, label: b.label, cells: [], text: opt.words?.[b.id] ?? '' }
    if (b.type === 'number') {
      const n = c.count(b.measure)
      for (const text of n.notes) checks.push({ level: 'look', text })
      if (b.measure.field && b.measure.kind !== 'outcome' && b.measure.kind !== 'outcome_checked') lacking(b.measure.field, c.count({ ...b.measure, value: 'missing' }))
      return { id: b.id, type: b.type, label: b.label, cells: [!b.measure.field ? cell('value', b.label, n) : conceal([cell('value', b.label, n)])[0]!] }
    }
    if (b.type === 'split') {
      const options = b.options ?? optionsFor(b.field, r), s = c.split({ kind: b.of }, b.field, options.map(o => o.value))
      lacking(b.field, s.missing)
      const cells = s.parts.map((p, i) => cell(p.value, options[i]!.label, p.count))
      if (s.other.value) cells.push(cell('other', 'Other', s.other))
      if (s.missing.value) cells.push(cell('missing', 'Not recorded', s.missing))
      return { id: b.id, type: b.type, label: b.label, cells: [...conceal(cells), cell('total', 'Total', s.total)] }
    }
    const s = c.split({ kind: b.of }, 'race', RACES.map(x => x.value)), hispanic = new Set(c.count({ kind: b.of, field: 'hispanic', value: 'yes' }).people)
    lacking('race', s.missing)
    lacking('hispanic', c.count({ kind: b.of, field: 'hispanic', value: 'missing' }))
    const rows = [...s.parts.map((p, i) => ({ value: p.value, label: RACES[i]!.label as string, n: p.count })), { value: 'other', label: 'Other', n: s.other }, { value: 'missing', label: 'Not recorded', n: s.missing }]
      .filter(x => x.n.value || (x.value !== 'other' && x.value !== 'missing'))
    const only = (n: Counted, keep: (id: string) => boolean): Counted => { const people = n.people.filter(keep); return { ...n, value: people.length, people, visits: [], sessions: [] } }
    // Each row is split in two, so both halves are hidden together with the rows.
    const cells = conceal(rows.flatMap(x => [cell(`${x.value}:hispanic`, `${x.label}, Hispanic or Latino`, only(x.n, id => hispanic.has(id))), cell(`${x.value}:not`, `${x.label}, not Hispanic or Latino`, only(x.n, id => !hispanic.has(id)))]))
    return { id: b.id, type: b.type, label: b.label, cells: [...cells, cell('total', 'Total', s.total)] }
  })
  if (!c.count({ kind: 'sessions' }).value) checks.unshift({ level: 'fix', text: 'There are no sessions in these dates for the programs you chose.' })
  return { scope, blocks, checks }
}

/** Said under a table with hidden groups. The second one is hidden on purpose, and looks like a mistake without a word about it. */
export const HIDDEN = 'Not shown: a small group, and at least one more, so that nobody can work it out from the total.'
export const hides = (b: Made) => b.cells.length > 1 && b.cells.some(c => c.shown === 'not shown')

/** The second column also holds people whose ethnicity nobody wrote down, and says so. */
export const notHispanic = (r: Report) => (r.checks.some(c => c.field === 'hispanic') ? 'Not Hispanic or Latino, or not recorded' : 'Not Hispanic or Latino')

/** Numbers that moved since a report was sent. */
export function moved(sent: Report, now: Report): { block: string; label: string; was: number; is: number; added: string[]; gone: string[] }[] {
  const out: ReturnType<typeof moved> = []
  for (const b of sent.blocks) for (const x of b.cells) {
    const y = now.blocks.find(n => n.id === b.id)?.cells.find(n => n.key === x.key)
    const is = y?.counted.value ?? 0
    if (is !== x.counted.value) out.push({ block: b.label, label: x.label, was: x.counted.value, is, added: (y?.counted.people ?? []).filter(p => !x.counted.people.includes(p)), gone: x.counted.people.filter(p => !(y?.counted.people ?? []).includes(p)) })
  }
  return out
}

/** Finds participants' names in words that staff wrote. Gives the words found, so they can be marked. */
export function namesIn(text: string, names: string[]): string[] {
  const strip = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const hay = ` ${strip(text).replace(/[^\p{L}]+/gu, ' ')} `
  return [...new Set(names.filter(n => { const w = strip(n).replace(/[^\p{L}]+/gu, ' ').trim(); return w.includes(' ') && hay.includes(` ${w} `) }))]
}
