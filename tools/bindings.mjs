// Reads the C-ordered records and doc comments in sim/*.blood and writes the
// page's view of them, after checking the compiled module agrees on layout.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const files = Object.fromEntries(
  readdirSync('sim')
    .filter(n => n.endsWith('.blood'))
    .map(n => [n, readFileSync('sim/' + n, 'utf8')]),
)
const all = Object.values(files).join('\n')
const size = { u64: 1, f64: 1 },
  abi = {}
for (const [, name, body] of files['world.blood'].matchAll(/@repr\(C\).*?\npub struct (\w+) \{([^]*?)\n\}/g)) {
  const rows = []
  let at = 0
  for (const raw of body.split('\n')) {
    const line = raw.split('//')[0].trim()
    if (!line) continue
    const m = line.match(/^(\w+): \[?(\w+)(?:; (\d+)\])? = /)
    assert(m && size[m[2]], 'Unreadable field: ' + line)
    rows.push([m[1], m[2], Number(m[3] || 1), at])
    at += size[m[2]] * Number(m[3] || 1)
  }
  abi[name] = rows
  size[name] = at
}
const mod = await WebAssembly.compile(readFileSync(process.argv[2]))
assert.deepEqual(WebAssembly.Module.imports(mod), [], 'the game must be freestanding')
const { exports: wasm } = await WebAssembly.instantiate(mod)
wasm.__wasm_call_ctors?.()
assert.equal(wasm.game_size(), size.World * 8, 'World layout')
assert.equal(wasm.game_keep_size(), size.Keep * 8, 'Keep layout')

const consts = Object.fromEntries([...all.matchAll(/^pub const (\w+): (?:u64|f64) = (-?[\d.]+)$/gm)].map(([, k, v]) => [k, Number(v)]))
const patches = [...files['patches.blood'].matchAll(/^\/\/\/ (.+?) \| (.+)\npub const (\w+): u64 = (\d+)$/gm)].map(
  ([, name, text, key, id], n) => {
    assert.equal(n, Number(id))
    return { id: n, key, name, text }
  },
)
const groups = [...files['patches.blood'].matchAll(/^\/\/ Group (\w[\w ]*) \| (\d+) \| (\d+)$/gm)].map(([, name, from, n]) => ({
  name,
  from: +from,
  n: +n,
}))
const motifs = [...files['toys.blood'].matchAll(/^\/\/\/ (.+?) \| (.+?) \| (.+)\npub const M_(\w+): u64 = (\d+)$/gm)].map(
  ([, name, text, from, key, id]) => ({ id: +id, key, name, text, from }),
)
const tempers = [...files['toys.blood'].matchAll(/^\/\/ Temper (\d+) \| (.+?) \| (.+?) \| (.+?) \| (.+)$/gm)].map(
  ([, i, an, at, bn, bt]) => [
    { name: an, text: at },
    { name: bn, text: bt },
  ],
)
assert.equal(patches.length, 102)
assert.equal(motifs.length, 12)
assert.equal(tempers.length, 16)
const names = [...patches, ...motifs, ...tempers.flat()].map(p => p.name)
assert.equal(new Set(names).size, names.length, 'every upgrade needs its own name')
const list = k =>
  all
    .match(new RegExp('pub const ' + k + ': \\[f64; \\d+\\] = \\[([^\\]]+)\\]'))[1]
    .split(',')
    .map(Number)
const kinds = [...files['toys.blood'].match(/pub const KINDS[^]*?\n\]/)[0].matchAll(/Kind \{ (.+?) \}/g)].map(m =>
  Object.fromEntries(
    m[1]
      .split(', ')
      .map(p => p.split(': '))
      .map(([k, v]) => [k, +v]),
  ),
)
const out = { abi, size, consts, patches, groups, motifs, tempers, kinds, posts: list('POST_X').map((x, i) => [x, list('POST_Y')[i]]) }
writeFileSync(
  'docs/play/js/bindings.js',
  '// Generated from sim/*.blood by tools/bindings.mjs. Do not edit.\n' +
    Object.entries(out)
      .map(([k, v]) => `export const ${k} = ${JSON.stringify(v)}\n`)
      .join(''),
)
writeFileSync(
  'docs/upgrades.json',
  JSON.stringify(
    {
      title: 'No Stuffing Left Behind',
      count: names.length,
      upgrades: [
        ...patches.map(p => ({
          id: p.key.toLowerCase(),
          group: groups.find(g => p.id >= g.from && p.id < g.from + g.n).name,
          name: p.name,
          text: p.text,
        })),
        ...tempers.flat().map(p => ({ id: p.name.toLowerCase().replace(/\W+/g, '-'), group: 'Temperaments', name: p.name, text: p.text })),
        ...motifs.map(p => ({ id: p.key.toLowerCase(), group: 'Embroidery', name: p.name, text: p.text })),
      ],
    },
    null,
    1,
  ) + '\n',
)
console.log(`layout ok: ${size.World * 8} bytes, ${names.length} named upgrades, no imports`)
