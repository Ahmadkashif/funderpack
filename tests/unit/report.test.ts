import { describe, expect, it } from 'vitest'
import type { Records } from '../../src/engine/count/count'
import { LAYOUTS, makeReport, moved, namesIn } from '../../src/engine/report/report'
import { csv } from "../../src/engine/files/write.ts"
import { parts } from "../../src/engine/files/table.ts"
import { HIDDEN } from "../../src/engine/report/report.ts"

const people = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}`, code: `P-${i}`, birth: '1950', zip: '69901', answers: { race: i < 9 ? 'white' : 'asian', hispanic: i % 2 ? 'yes' : 'no', income: i < 11 ? 'low' : undefined, female_head: 'yes' } }))
const r: Records = { people, sessions: [{ id: 's', programId: 'a', date: '2026-10-05', hours: 1 }], visits: people.map(p => ({ id: `v${p.id}`, sessionId: 's', personId: p.id })), outcomes: [], results: [] }
const scope = { from: '2026-10-01', to: '2026-12-31', programIds: ['a'], yearStart: '07-01' }
const city = LAYOUTS.find(l => l.id === 'city')!

describe('reports', () => {
  it('has grid and split parts that add up to the total', () => {
    for (const layout of LAYOUTS) for (const b of makeReport(layout, r, scope).blocks) {
      const total = b.cells.find(c => c.key === 'total')
      if (total) expect(b.cells.filter(c => c !== total).reduce((n, c) => n + c.counted.value, 0)).toBe(total.counted.value)
    }
  })
  it('names the people who lack an answer', () => {
    expect(makeReport(city, r, scope).checks).toEqual([expect.objectContaining({ field: 'income', people: ['p11'], text: '1 person has no answer for household income level.' })])
  })
  it('hides small groups', () => {
    const grid = makeReport(city, r, scope, { hideUnder: 5 }).blocks.find(b => b.id === 'race')!
    for (const c of grid.cells) if (c.counted.value > 0 && c.counted.value < 5) expect(c.shown).toBe('not shown')
    // The reader is told why, and only where something is hidden.
    const file = (under: number) => csv({ funder: 'F', organization: 'O', title: 'T', period: 'P', foot: '', parts: parts(makeReport(city, r, scope, { hideUnder: under })) })
    expect(file(5)).toContain(HIDDEN)
    expect(file(0)).not.toContain('Not shown')
  })
  it('lists what moved after a report was sent', () => {
    const sent = makeReport(city, r, scope), now = makeReport(city, { ...r, people: people.slice(1) }, scope)
    expect(moved(sent, now).find(m => m.label.startsWith('New people served'))).toMatchObject({ was: 12, is: 11, gone: ['p0'] })
    expect(moved(sent, sent)).toEqual([])
  })
  it('finds names in staff words', () => {
    expect(namesIn('We were glad to see MARÍA Lopez again.', ['Maria Lopez', 'Ann Lee'])).toEqual(['Maria Lopez'])
    expect(namesIn('Joanne Leeds came.', ['Anne Lee'])).toEqual([])
  })
})
