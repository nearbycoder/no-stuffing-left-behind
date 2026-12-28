// A thin, read-only view of the Blood world plus its commands. All rules live
// in game.wasm; nothing here decides anything.
import { abi, size, consts } from './bindings.js'

const small = { Toy: 1, Foe: 1, Thread: 1, Shot: 1, Mouse: 1, Note: 1 }

function viewClass(name) {
  const C = class {
    constructor(sim, at) {
      this.s = sim
      this.at = at
    }
  }
  for (const [field, type, count, off] of abi[name]) {
    if (small[type] || type === 'Keep') continue
    if (count > 1) {
      Object.defineProperty(C.prototype, field, {
        get() {
          const key = '_' + field
          if (this[key]) return this[key]
          const s = this.s,
            base = this.at + off
          return (this[key] = type === 'f64' ? i => s.f[base + i] : i => s.u[(base + i) * 2])
        },
      })
    } else if (type === 'f64')
      Object.defineProperty(C.prototype, field, {
        get() {
          return this.s.f[this.at + off]
        },
      })
    // Every whole number in the world fits in its low 32 bits, except bit sets.
    else
      Object.defineProperty(C.prototype, field, {
        get() {
          return this.s.u[(this.at + off) * 2]
        },
      })
  }
  return C
}
const classes = Object.fromEntries(Object.keys(abi).map(n => [n, viewClass(n)]))

export class Sim {
  static async open(source) {
    const mod =
      source instanceof Promise || source instanceof Response
        ? (
            await WebAssembly.instantiateStreaming(source, {}).catch(async () =>
              WebAssembly.instantiate(await (await fetch(new URL('../game.wasm', import.meta.url))).arrayBuffer(), {}),
            )
          ).instance
        : (await WebAssembly.instantiate(source, {})).instance
    return new Sim(mod.exports)
  }
  constructor(x) {
    this.x = x
    x.__wasm_call_ctors?.()
    this.p = x.blood_alloc(size.World * 8, 16) >>> 0
    this.spare = x.blood_alloc(size.Keep * 8, 16) >>> 0
    if (!this.p || !this.spare) throw Error('Not enough memory for the attic')
    this.refresh()
    this.f.fill(0, this.at, this.at + size.World)
    const root = this.at
    this.w = new classes.World(this, root)
    const make = (field, type) => {
      const [, , count, off] = abi.World.find(r => r[0] === field)
      return Array.from({ length: count }, (_, i) => new classes[type](this, root + off + i * size[type]))
    }
    this.k = new classes.Keep(this, root)
    this.toys = make('toys', 'Toy')
    this.foes = make('foes', 'Foe')
    this.threads = make('threads', 'Thread')
    this.shots = make('shots', 'Shot')
    this.mice = make('mice', 'Mouse')
    this.scraps = make('scraps', 'Mouse')
    this.notes = make('notes', 'Note')
    const o = n => root + abi.World.find(r => r[0] === n)[3]
    this.rope = { x: o('px'), y: o('py'), z: o('pz') }
    this.seen = 0
  }
  refresh() {
    if (this.f?.buffer === this.x.memory.buffer) return
    this.f = new Float64Array(this.x.memory.buffer)
    this.u = new Uint32Array(this.x.memory.buffer)
    this.at = this.p / 8
  }
  fresh(seed) {
    this.x.game_new(this.p, seed >>> 0)
    this.refresh()
    this.seen = 0
  }
  step(n = 1) {
    this.x.game_step(this.p, n)
    this.refresh()
  }
  act(name, a = 0, b = 0, c = 0) {
    const r = this.x.game_action(this.p, consts['ACT_' + name], a, b, c)
    this.refresh()
    return r === 1
  }
  point(x, y, slack, stage) {
    return this.x.game_point(this.p, x, y, slack, stage)
  }
  hop(x, y) {
    return this.x.game_hop(this.p, x, y)
  }
  price(id) {
    return this.x.game_price(this.p, id)
  }
  refusal(id) {
    return this.x.game_refusal(this.p, id)
  }
  quote(id, after) {
    return this.x.game_quote(this.p, id, after ? 1 : 0)
  }
  stat(which, a = 0, b = 0) {
    return this.x.game_stat(this.p, which, a, b)
  }
  away(seconds) {
    return this.x.game_away(this.p, seconds)
  }
  has(id) {
    return this.k.patch(id) > 0
  }
  told(id) {
    const row = abi.Keep.find(r => r[0] === (id < 64 ? 'beats' : 'beats2'))
    const i = id % 64
    return (this.u[(this.at + row[3]) * 2 + (i >> 5)] >>> (i & 31)) & 1
  }
  /** New notes since the last call, oldest first. */
  *news() {
    const serial = this.w.serial
    if (serial < this.seen) this.seen = 0
    for (let n = Math.max(this.seen, serial - 128); n < serial; n++) yield this.notes[n % 128]
    this.seen = serial
  }
  keepBytes() {
    return new Uint8Array(this.x.memory.buffer, this.p, size.Keep * 8).slice()
  }
  /** The campaign's own record, even while a draft is being played. */
  saveBytes() {
    if (!this.w.drafting) return this.keepBytes()
    const off = abi.World.find(r => r[0] === 'aside')[3] * 8
    return new Uint8Array(this.x.memory.buffer, this.p + off, size.Keep * 8).slice()
  }
  load(bytes) {
    if (bytes.length !== size.Keep * 8) return false
    new Uint8Array(this.x.memory.buffer, this.spare, bytes.length).set(bytes)
    const before = this.w.serial,
      ok = this.x.game_load(this.p, this.spare) === 1
    this.refresh()
    if (ok) this.seen = this.w.serial >= before ? before : 0
    return ok
  }
}
