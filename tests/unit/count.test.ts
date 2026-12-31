import { describe, expect, it } from 'vitest'
import { Counter, type Records, ageOn, hideSmall, yearStartFor } from '../../src/engine/count/count'

const r: Records = {
  people: [
    { id: 'p1', code: 'P-1', birth: '1950-06-15', zip: '06040', answers: { race: 'white' } },
    { id: 'p2', code: 'P-2', birth: '2015', answers: { race: 'black' } },
    { id: 'p3', code: 'P-3', answers: {} },
  ],
  sessions: [
    { id: 's0', programId: 'a', date: '2026-07-10', hours: 2 }, { id: 's1', programId: 'a', date: '2026-10-02', hours: 1.5 },
    { id: 's2', programId: 'a', date: '2026-11-02' }, { id: 's3', programId: 'b', date: '2026-10-05', hours: 9 }, { id: 'old', programId: 'a', date: '2026-06-30' },
  ],
  visits: [
    { id: 'v0', sessionId: 's0', personId: 'p1' }, { id: 'v1', sessionId: 's1', personId: 'p1' }, { id: 'v1b', sessionId: 's1', personId: 'p1' },
    { id: 'v2', sessionId: 's2', personId: 'p1' }, { id: 'v3', sessionId: 's2', personId: 'p2' }, { id: 'v4', sessionId: 's3', personId: 'p3' }, { id: 'v5', sessionId: 'old', personId: 'p2' },
  ],
  outcomes: [{ id: 'o', programId: 'a', name: 'Reads at grade level', kind: 'yes' }],
  results: [{ id: 'r1', outcomeId: 'o', personId: 'p2', date: '2026-10-10', reached: true }, { id: 'r2', outcomeId: 'o', personId: 'p2', date: '2026-12-10', reached: false }, { id: 'r3', outcomeId: 'o', personId: 'p1', date: '2026-10-10', reached: false }],
}
const c = (programIds = ['a']) => new Counter(r, { from: '2026-10-01', to: '2026-12-31', programIds, yearStart: '07-01' })

describe('counting', () => {
  it('counts each person once and keeps the records behind the number', () => {
    const n = c().count({ kind: 'people' })
    expect(n.value).toBe(2)
    expect(n.people.sort()).toEqual(['p1', 'p2'])
    expect(n.visits.sort()).toEqual(['v1', 'v2', 'v3'])
  })
  it('counts two signatures at one session as one visit', () => expect(c().count({ kind: 'visits' }).value).toBe(3))
  it('counts somebody as new only in their first quarter of the program year', () => expect(c().count({ kind: 'new_people' }).people).toEqual(['p2']))
  it('counts a person once across two programs', () => expect(c(['a', 'b']).count({ kind: 'people' }).value).toBe(3))
  it('says when hours are missing', () => {
    const h = c().count({ kind: 'hours' })
    expect(h.value).toBe(1.5)
    expect(h.notes[0]).toMatch(/1 session has no length/)
  })
  it('splits so that the parts add up to the total', () => {
    const s = c(['a', 'b']).split({ kind: 'people' }, 'race', ['white'])
    expect(s.parts[0]!.count.value + s.other.value + s.missing.value).toBe(s.total.value)
    expect(s.missing.people).toEqual(['p3'])
  })
  it('keeps an outcome that was reached once', () => {
    expect(c().count({ kind: 'outcome', outcomeId: 'o' }).results).toEqual(['r1'])
    expect(c().count({ kind: 'outcome_checked', outcomeId: 'o' }).value).toBe(2)
  })
  it('knows program years and ages', () => {
    expect(yearStartFor('2026-03-01', '07-01')).toBe('2025-07-01')
    expect(ageOn('1950-06-15', '2026-06-14')).toBe(75)
  })
  it('hides small groups and one more, so nobody can work it out', () => {
    expect(hideSmall([20, 3, 9, 0])).toEqual([20, null, null, 0])
    expect(hideSmall([20, 9])).toEqual([20, 9])
  })
})
