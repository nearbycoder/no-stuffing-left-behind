// node tools/models/build.mjs [plush|attic|lawn]: meshes models into docs/play/assets/*.bin
import { writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { toys } from './toys.mjs'
import { foes } from './foes.mjs'
import { set, blanket } from './set.mjs'
import { lawn, grass } from './lawn.mjs'
import { build } from './kit.mjs'
const which = process.argv[2] || 'plush'
const list =
  which === 'lawn'
    ? [...lawn, ['grass', null]]
    : which === 'attic'
      ? [...set, ['blanket', null]]
      : [
          ...toys.map((m, i) => [i < 16 ? 't' + i : 'thimble', m]),
          ...foes.map((m, i) => m && [i === 21 ? 'softy' : i === 22 ? 'puff' : 'f' + i, m]).filter(Boolean),
        ]
if (!isMainThread) {
  for (const i of workerData) {
    const [key, m] = list[i]
    const r = m ? build(m) : key === 'grass' ? grass() : blanket()
    parentPort.postMessage({ i, key, r })
  }
} else {
  const N = 8,
    jobs = [...Array(N)].map(() => [])
  list.map((_, i) => i).forEach((i, n) => jobs[n % N].push(i))
  const out = []
  await Promise.all(
    jobs.map(
      j =>
        new Promise((ok, no) => {
          const w = new Worker(new URL(import.meta.url), { workerData: j, argv: [which] })
          w.on('message', m => {
            m.r.verts = Buffer.from(m.r.verts)
            m.r.index = Buffer.from(m.r.index)
            out[m.i] = m
          })
          w.on('error', no)
          w.on('exit', ok)
        }),
    ),
  )
  const head = [],
    blobs = []
  let at = 0
  for (const { key, r } of out) {
    const pad = b => {
      const p = (4 - (b.length % 4)) % 4
      return p ? Buffer.concat([b, Buffer.alloc(p)]) : b
    }
    const v = pad(r.verts),
      x = pad(r.index)
    head.push({
      key,
      name: r.name,
      bones: r.bones,
      count: r.count,
      fuzzy: r.fuzzy,
      total: r.total,
      scale: r.scale,
      lo: r.lo,
      hi: r.hi,
      spots: which === 'plush' ? r.spots : undefined,
      v: at,
      i: at + v.length,
    })
    blobs.push(v, x)
    at += v.length + x.length
    console.log(
      key.padEnd(8),
      r.name.padEnd(12),
      String(r.count).padStart(6),
      'verts',
      String((r.total / 3) | 0).padStart(6),
      'tris',
      r.bones.length,
      'bones',
    )
  }
  let json = Buffer.from(JSON.stringify(head))
  json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)])
  const h = Buffer.alloc(8)
  h.write('PLSH')
  h.writeUInt32LE(json.length, 4)
  const all = gzipSync(Buffer.concat([h, json, ...blobs]), { level: 9 })
  writeFileSync('docs/play/assets/' + which + '.bin.gz', all)
  console.log('total', ((at + json.length) / 1e6).toFixed(2), 'packed', (all.length / 1e6).toFixed(2), 'MB')
}
