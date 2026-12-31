import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { expect, it, vi } from 'vitest'

const seen = vi.hoisted(() => ({ atLoad: [] as (string | undefined)[] }))
vi.mock('onnxruntime-node', () => {
  seen.atLoad.push(process.env.ORT_DISABLE_TELEMETRY)
  return { InferenceSession: { create: async () => ({}) } }
})

it('switches usage data off before the reading library loads', async () => {
  delete process.env.ORT_DISABLE_TELEMETRY
  const { loadReader } = await import('../../src/engine/read/reader.ts')
  await loadReader()
  expect(seen.atLoad).toEqual(['1'])
})

it('loads the library in one place only', () => {
  const uses = ['src', 'scripts'].flatMap(d => readdirSync(d, { recursive: true, encoding: 'utf8' }).map(f => path.join(d, f)))
    .filter(f => /\.tsx?$/.test(f) && /^import (?!type)[^\n]*onnxruntime|import\('onnxruntime|require\(['"]onnxruntime/m.test(readFileSync(f, 'utf8')))
  expect(uses).toEqual([path.join('src', 'engine', 'read', 'reader.ts')])
})
