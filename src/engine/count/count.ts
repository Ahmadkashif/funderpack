// Every number a report shows is made here, together with the records behind it.

export type Field = 'race' | 'hispanic' | 'income' | 'age' | 'sex' | 'zip' | 'household' | 'female_head' | 'disability' | 'veteran' | `custom:${string}`
export type Person = {
  id: string; code: string
  birth?: string | null; zip?: string | null
  /** Answers by field name, for example { race: 'white', hispanic: 'yes' }. */
  answers: Record<string, string | undefined>
}
export type Session = { id: string; programId: string; date: string; title?: string | null; hours?: number | null; /** People counted by hand when nobody signed in. */ headcount?: number | null }
export type Visit = { id: string; sessionId: string; personId: string }
export type Outcome = { id: string; programId: string; name: string; kind: 'yes' | 'change' }
export type OutcomeResult = { id: string; outcomeId: string; personId: string; date: string; reached: boolean }
export type Records = { people: Person[]; sessions: Session[]; visits: Visit[]; outcomes: Outcome[]; results: OutcomeResult[] }

export type Period = { from: string; to: string }
export type Measure =
  | { kind: 'people' | 'new_people' | 'visits' | 'sessions' | 'hours' | 'headcount'; field?: Field; value?: string }
  | { kind: 'outcome' | 'outcome_checked'; outcomeId: string; field?: Field; value?: string }

export type Counted = {
  value: number
  people: string[]; visits: string[]; sessions: string[]; results: string[]
  /** What a careful reader should know before sending the number. */
  notes: string[]
}

/** Which programs, which dates, and when the program year starts, as "MM-DD". */
export type Scope = Period & { programIds: string[]; yearStart: string }

export function yearStartFor(date: string, monthDay: string): string {
  const y = Number(date.slice(0, 4))
  return date.slice(5) >= monthDay ? `${y}-${monthDay}` : `${y - 1}-${monthDay}`
}

export function ageOn(birth: string, date: string): number | null {
  const y = Number(birth.slice(0, 4))
  if (!y) return null
  const age = Number(date.slice(0, 4)) - y
  return birth.length > 4 && date.slice(5) < birth.slice(5) ? age - 1 : age
}
export const AGE_BANDS: { value: string; label: string; min: number; max: number }[] = [
  { value: '0-4', label: 'Under 5', min: 0, max: 4 }, { value: '5-12', label: '5 to 12', min: 5, max: 12 }, { value: '13-17', label: '13 to 17', min: 13, max: 17 },
  { value: '18-24', label: '18 to 24', min: 18, max: 24 }, { value: '25-44', label: '25 to 44', min: 25, max: 44 }, { value: '45-61', label: '45 to 61', min: 45, max: 61 }, { value: '62+', label: '62 and over', min: 62, max: 200 },
]

/** A person's answer to one field on a date. Undefined means nobody has recorded it. */
export function answer(p: Person, field: Field, on: string): string | undefined {
  if (field === 'age') {
    const a = p.birth ? ageOn(p.birth, on) : null
    return a === null ? undefined : AGE_BANDS.find(b => a >= b.min && a <= b.max)?.value
  }
  if (field === 'zip') return p.zip?.slice(0, 5) || undefined
  return p.answers[field] || undefined
}

export class Counter {
  readonly r: Records
  readonly s: Scope
  private person: Map<string, Person>
  private inPeriod: Session[]
  private visits: Visit[]
  /** Everyone who came in the period, with their visits. */
  private came = new Map<string, Visit[]>()
  private before = new Set<string>()
  constructor(r: Records, s: Scope) {
    this.r = r
    this.s = s
    this.person = new Map(r.people.map(p => [p.id, p]))
    const here = r.sessions.filter(x => s.programIds.includes(x.programId))
    this.inPeriod = here.filter(x => x.date >= s.from && x.date <= s.to)
    const now = new Set(this.inPeriod.map(x => x.id))
    const start = yearStartFor(s.from, s.yearStart)
    const earlier = new Set(here.filter(x => x.date >= start && x.date < s.from).map(x => x.id))
    const once = new Set<string>()
    this.visits = r.visits.filter(v => {
      if (earlier.has(v.sessionId)) this.before.add(v.personId)
      if (!now.has(v.sessionId) || !this.person.has(v.personId)) return false
      const k = `${v.sessionId}|${v.personId}` // signing twice on one day is one visit
      return once.has(k) ? false : (once.add(k), true)
    })
    for (const v of this.visits) this.came.set(v.personId, [...(this.came.get(v.personId) ?? []), v])
  }

  private fits(id: string, m: { field?: Field; value?: string }): boolean {
    if (!m.field) return true
    const a = answer(this.person.get(id)!, m.field, this.s.to)
    return m.value === undefined ? a !== undefined : m.value === 'missing' ? a === undefined : a === m.value
  }

  count(m: Measure): Counted {
    const none: Counted = { value: 0, people: [], visits: [], sessions: [], results: [], notes: [] }
    if (m.kind === 'sessions' || m.kind === 'hours' || m.kind === 'headcount') {
      if (m.kind === 'sessions') return { ...none, value: this.inPeriod.length, sessions: this.inPeriod.map(x => x.id) }
      const key = m.kind === 'hours' ? 'hours' : 'headcount'
      const have = this.inPeriod.filter(x => x[key] != null), lack = this.inPeriod.length - have.length
      const notes = m.kind === 'hours' && lack ? [`${lack} ${lack === 1 ? 'session has' : 'sessions have'} no length recorded.`] : m.kind === 'headcount' && have.length ? ['People counted by hand may have come more than once.'] : []
      return { ...none, value: Math.round(have.reduce((n, x) => n + Number(x[key]), 0) * 100) / 100, sessions: have.map(x => x.id), notes }
    }
    if (m.kind === 'outcome' || m.kind === 'outcome_checked') {
      const last = new Map<string, OutcomeResult>()
      for (const x of this.r.results) if (x.outcomeId === m.outcomeId && x.date >= this.s.from && x.date <= this.s.to && this.person.has(x.personId)) {
        const old = last.get(x.personId)
        // Somebody who reached the goal and was checked again later still reached it.
        if (!old || (x.reached && !old.reached) || (x.reached === old.reached && x.date > old.date)) last.set(x.personId, x)
      }
      const rows = [...last.values()].filter(x => (m.kind === 'outcome_checked' || x.reached) && this.fits(x.personId, m))
      return { ...none, value: rows.length, people: rows.map(x => x.personId), results: rows.map(x => x.id) }
    }
    const ids = [...this.came.keys()].filter(id => this.fits(id, m) && (m.kind !== 'new_people' || !this.before.has(id)))
    const visits = ids.flatMap(id => this.came.get(id)!)
    const sessions = [...new Set(visits.map(v => v.sessionId))]
    return { ...none, value: m.kind === 'visits' ? visits.length : ids.length, people: ids, visits: visits.map(v => v.id), sessions, notes: [] }
  }

  /** The people of a measure split by one field. The parts always add up to the total. */
  split(m: { kind: 'people' | 'new_people' | 'visits' }, field: Field, values: string[]): { total: Counted; parts: { value: string; count: Counted }[]; other: Counted; missing: Counted } {
    const total = this.count(m), parts = values.map(value => ({ value, count: this.count({ ...m, field, value }) })), missing = this.count({ ...m, field, value: 'missing' })
    const known = new Set([...parts.flatMap(p => p.count.people), ...missing.people])
    const rest = total.people.filter(id => !known.has(id)), vis = rest.flatMap(id => this.came.get(id)!)
    const other: Counted = { value: m.kind === 'visits' ? vis.length : rest.length, people: rest, visits: vis.map(v => v.id), sessions: [...new Set(vis.map(v => v.sessionId))], results: [], notes: [] }
    return { total, parts, other, missing }
  }
}

/**
 * Hide small groups so that nobody can be picked out. If only one group would be hidden,
 * the next smallest is hidden too, or a reader could work it out from the total.
 */
export function hideSmall(values: number[], under = 5): (number | null)[] {
  const hide = new Set(values.map((v, i) => (v > 0 && v < under ? i : -1)).filter(i => i >= 0))
  if (hide.size === 1) {
    const next = values.map((v, i) => [v, i] as const).filter(([v, i]) => v > 0 && !hide.has(i)).sort((a, b) => a[0] - b[0])[0]
    if (next) hide.add(next[1])
  }
  return values.map((v, i) => (hide.has(i) ? null : v))
}
