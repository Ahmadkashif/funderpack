import { describe, expect, it } from 'vitest'
import { alike, oneSlip, parseName, tidy } from '../../src/engine/people/names'
import { Register, compareBirth } from '../../src/engine/people/match'

describe('names', () => {
  it('reads names the way people write them', () => {
    expect(parseName('LOPEZ, Maria G.')).toEqual({ first: 'maria', rest: ['g'], last: 'lopez' })
    expect(parseName('Bob  Smith jr')).toEqual({ first: 'bob', rest: [], last: 'smith' })
    expect(parseName('José-Luis Peña')).toEqual({ first: 'jose', rest: ['luis'], last: 'pena' })
    expect(parseName('Ana de la Cruz').last).toBe('delacruz')
    expect(parseName('  ')).toEqual({ first: '', rest: [], last: '' })
  })
  it('tidies capitals but keeps what was written', () => {
    expect(tidy('GARCIA, ANA')).toBe('Ana Garcia')
    expect(tidy('Ana McKay')).toBe('Ana McKay')
  })
  it('spots one slip of the pen', () => {
    expect(oneSlip('jasmyn', 'jasnyn')).toBe(true)
    expect(oneSlip('maria', 'maira')).toBe(true)
    expect(oneSlip('ana', 'eva')).toBe(false)
    expect(alike('lopez', 'lopez')).toBe(1)
  })
})

describe('same person or not', () => {
  const r = () => new Register([
    { id: '1', name: 'Maria G. Lopez', birth: '1950-03-04' }, { id: '2', name: 'Robert Smith' },
    { id: '3', name: 'Ana Ruiz Vega' }, { id: '4', name: 'Thuy Nguyen', birth: '1980-01-02' }])
  it('joins the same name written another way', () => {
    expect(r().find({ name: 'SMITH, ROBERT' })[0]).toMatchObject({ id: '2', verdict: 'same' })
  })
  it('asks about nicknames and dropped family names', () => {
    expect(r().find({ name: 'Bob Smith' })[0]).toMatchObject({ id: '2', verdict: 'ask' })
    expect(r().find({ name: 'Ana Ruiz' })[0]).toMatchObject({ id: '3', verdict: 'ask' })
  })
  it('never joins two people with different birth dates by itself', () => {
    expect(r().find({ name: 'Thuy Nguyen', birth: '2004-07-19' }).every(m => m.verdict !== 'same')).toBe(true)
  })
  it('asks when middle initials disagree', () => {
    expect(r().find({ name: 'Maria T Lopez' }).every(m => m.verdict !== 'same')).toBe(true)
  })
  it('asks when two people fit equally well', () => {
    const two = new Register([{ id: 'a', name: 'John Diaz' }, { id: 'b', name: 'John Diaz' }])
    expect(two.find({ name: 'John Diaz' })[0]!.verdict).toBe('ask')
  })
  it('respects a person who said "these are different people"', () => {
    const two = new Register([{ id: 'a', name: 'John Diaz' }, { id: 'b', name: 'Jon Diaz' }], [['b', 'a']])
    expect(two.doubles()).toEqual([])
  })
  it('compares birth dates', () => {
    expect(compareBirth('1950-03-04', '1950-04-03')).toBe('slip')
    expect(compareBirth('1950-03-04', '1950')).toBe('year')
    expect(compareBirth('1950', null)).toBe('unknown')
  })
})
