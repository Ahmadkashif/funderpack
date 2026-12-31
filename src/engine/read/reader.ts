import fs from 'node:fs'
import path from 'node:path'
import type * as Ort from 'onnxruntime-node'
import sharp from 'sharp'
import { Alphabet, type Reading } from './ctc.ts'

// PP-OCRv5 English line reader (Apache 2.0). It runs on this server. Pictures are never sent anywhere.
const H = 48
let loaded: Promise<{ ort: typeof Ort; session: Ort.InferenceSession; alphabet: Alphabet }> | null = null

export function modelDir() {
  return process.env.FUNDERPACK_MODELS ?? path.join(process.cwd(), 'models')
}

/** The library can send usage data to Microsoft. This turns that off, and it must happen before the library loads. */
async function library(): Promise<typeof Ort> {
  process.env.ORT_DISABLE_TELEMETRY = '1'
  return import('onnxruntime-node')
}

export function loadReader() {
  loaded ??= (async () => {
    const dir = modelDir()
    const chars = JSON.parse(fs.readFileSync(path.join(dir, 'reader-letters.json'), 'utf8')) as string[]
    const ort = await library()
    const session = await ort.InferenceSession.create(path.join(dir, 'reader.onnx'), { intraOpNumThreads: 2, interOpNumThreads: 1, logSeverityLevel: 3 })
    return { ort, session, alphabet: new Alphabet(chars) }
  })()
  loaded.catch(() => { loaded = null })
  return loaded
}

/** Read one line of writing. The picture should hold one line and little else. */
export async function readLine(image: Buffer): Promise<Reading & { alphabet: Alphabet }> {
  const { ort, session, alphabet } = await loadReader()
  const meta = await sharp(image).metadata()
  const w = Math.max(32, Math.min(1600, Math.round((H * meta.width!) / meta.height!)))
  const data = await sharp(image).resize(w, H, { fit: 'fill' }).flatten({ background: '#fff' }).toColourspace('srgb').removeAlpha().raw().toBuffer()
  const W = Math.max(w, 320), x = new Float32Array(3 * H * W)
  for (let c = 0; c < 3; c++) for (let y = 0; y < H; y++) for (let k = 0; k < w; k++) x[c * H * W + y * W + k] = data[(y * w + k) * 3 + 2 - c]! / 127.5 - 1
  const out = (await session.run({ [session.inputNames[0]!]: new ort.Tensor('float32', x, [1, 3, H, W]) }))[session.outputNames[0]!]!
  return { probs: out.data as Float32Array, steps: out.dims[1]!, classes: out.dims[2]!, alphabet }
}
