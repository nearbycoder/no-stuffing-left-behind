// Simulated players. They only use commands the page can send, at human speed.
import { readFileSync } from 'node:fs'
import { Sim } from '../docs/play/js/sim.js'
import { patches, consts as C, tempers } from '../docs/play/js/bindings.js'

export const wasm = readFileSync(new URL('../docs/play/game.wasm', import.meta.url))
const id = Object.fromEntries(patches.map(p => [p.key, p.id]))
const P = { life: 1, over: 2, wire: 3, patch: 4 }

export const players = {
  lifeline: {
    pattern: 1,
    second: 4,
    rest: 1.2,
    size: 6,
    ripe: 0.45,
    shapes: 0.3,
    prefer: ['WAX', 'SPOOL', 'SHARP'],
    forks: ['CHAINS', 'QUICK', 'SALTS', 'LEAD', 'KNOT', 'TENT', 'NINE', 'HOOP', 'MICELINK', 'PEDAL', 'DARN', 'BUNTING', 'BUDDY', 'GRIT'],
    team: [0, 5, 7, 10, 15, 1, 3, 2, 6],
    keep: ['H_HANDS', 'H_THREAD', 'H_TREE', 'H_TWO', 'H_EVE', 'H_CEDAR'],
    motifs: [9, 7, 1, 4, 5],
  },
  overstuffed: {
    pattern: 2,
    second: 1,
    rest: 1.1,
    size: 3,
    ripe: 0.45,
    shapes: 0.2,
    prefer: ['SHARP', 'FIRM', 'COLLECT'],
    forks: ['BACKST', 'PAWS', 'TUCK', 'LEAD', 'FRENCH', 'TENT', 'NINE', 'WHEEL', 'FETCH', 'PEDAL', 'KETTLE', 'LANTERN', 'BUDDY', 'COTTON'],
    team: [6, 3, 0, 12, 2, 7, 11, 1, 9],
    keep: ['H_CEDAR', 'H_THIMBLE', 'H_TREE', 'H_EVE', 'H_TWO', 'H_NAMES'],
    motifs: [11, 1, 6, 8, 2],
  },
  tripwire: {
    pattern: 3,
    second: 2,
    rest: 1.2,
    size: 3,
    ripe: 0.3,
    shapes: 0.7,
    wires: true,
    prefer: ['CLAWS', 'WAX', 'BOOTS'],
    forks: [
      'CHAINS',
      'QUICK',
      'SALTS',
      'THROUGH',
      'FRENCH',
      'DRAW',
      'GOLDEYE',
      'HOOP',
      'FETCH',
      'CARD',
      'DARN',
      'LANTERN',
      'SOCKS',
      'COTTON',
    ],
    team: [1, 8, 11, 14, 0, 9, 3, 2, 12],
    keep: ['H_THREAD', 'H_CEDAR', 'H_TREE', 'H_GOLD', 'H_TWO', 'H_MUSCLE'],
    motifs: [8, 5, 0, 3, 10],
  },
  patchwork: {
    pattern: 4,
    second: 3,
    rest: 1.3,
    size: 4,
    ripe: 0.45,
    shapes: 0.4,
    prefer: ['MOUSE1', 'MOUSE2', 'CLAWS'],
    forks: ['BACKST', 'PAWS', 'TUCK', 'LEAD', 'KNOT', 'DRAW', 'GOLDEYE', 'WHEEL', 'MICELINK', 'CARD', 'KETTLE', 'BUNTING', 'SOCKS', 'GRIT'],
    team: [13, 4, 2, 5, 9, 0, 10, 14, 8],
    keep: ['H_BUTTONS', 'H_CEDAR', 'H_TREE', 'H_NAMES', 'H_TWO', 'H_HANDS'],
    motifs: [3, 8, 9, 2, 6],
  },
  // Pays attention most of the time, in no hurry.
  middling: {
    pattern: 2,
    second: 1,
    rest: 2.4,
    size: 3,
    ripe: 0.2,
    shapes: 0.2,
    prefer: ['ROOM1'],
    team: [0, 1, 2, 3, 5, 6, 7, 8, 9],
    keep: ['H_HANDS', 'H_CEDAR', 'H_TREE', 'H_EVE'],
  },
  // Buys whatever the card on the workbox says, and nothing else.
  card: { pattern: 2, second: 1, rest: 2.6, size: 3, ripe: 0.2, shapes: 0, prefer: [], card: true },
  // Slow, distracted, never times anything, buys whatever is cheapest.
  clumsy: { pattern: 1, second: 2, rest: 3.4, size: 2, ripe: 0, shapes: 0, prefer: [], clumsy: true },
}

export class Bot {
  constructor(sim, style, seed = 7) {
    this.s = sim
    this.o = players[style]
    this.style = style
    this.wait = 0
    this.r = seed
    this.log = []
    this.time = 0
    this.bought = 0
    this.menu = 0
    this.lost = 0
    this.washAt = 0
    this.stuck = 0
    this.losses = 0
    this.nights = 0
  }
  rnd() {
    this.r = (this.r * 48271) % 2147483647
    return this.r / 2147483647
  }
  /** One tenth of a second of play. */
  tick() {
    const { s } = this,
      w = s.w,
      k = s.k
    const ph = w.phase
    s.step(6)
    this.time += 0.1
    if (w.phase !== ph) {
      if (w.phase === 3) {
        this.losses++
        const n = k.night + 1
        ;(this.where ||= {})[n] = (this.where[n] || 0) + 1
        this.how = this.how || [0, 0]
        this.how[w.fort <= 0 ? 0 : 1]++
      }
      if (w.phase === 2 || w.phase === 3) this.nights++
    }
    if (w.phase === 4) return this.washing()
    if (w.phase === 6) return
    if (w.phase === 5) {
      s.act('TAKE', (this.rnd() * 3) | 0) || s.act('TAKE', 0) || s.act('TAKE', 1) || s.act('TAKE', 2)
      return
    }
    this.menu -= 0.1
    if (this.menu <= 0) {
      this.menu = this.o.clumsy ? 6 : 2
      this.shop()
    }
    this.wait -= 0.1 / Math.max(0.4, 1)
    if (this.wait > 0 || w.phase !== 1) return
    if (w.stage > 0) return this.last()
    this.sew()
  }
  sew() {
    const { s, o } = this,
      w = s.w
    if (w.big) {
      if (w.spool > 6) {
        s.act('BEGIN', C.N_BIG)
        s.act('PULL')
      }
      this.wait = 1
      return
    }
    if (w.quilt >= 100) {
      s.act('QUILT')
      this.wait = 0.5
      return
    }
    const team = s.toys.map((t, i) => ({ t, i })).filter(({ t, i }) => t.on && t.state !== 5)
    const lost = team.find(({ i, t }) => !s.k.owned(i))
    const up = team.filter(({ t }) => t.state !== 2)
    if (!up.length) return
    const need = ({ t }) => (t.state === 2 ? -1 : t.hp / t.max - t.tears * 0.05)
    const byNeed = [...team].sort((a, b) => need(a) - need(b))
    const ripe = up.find(({ i }) => s.stat(17, i) > 0)
    let line
    if (ripe && this.rnd() < o.ripe)
      line = [
        ripe.i,
        ...byNeed
          .map(x => x.i)
          .filter(i => i !== ripe.i)
          .slice(0, 1),
      ]
    else if (need(byNeed[0]) < 0.8 || lost || w.spool > w.spool_max * 0.8) {
      if (o.wires && s.stat(18, C.LEARN_WIRE) && this.rnd() < 0.25 && s.threads.slice(5, 9).filter(t => t.on).length < 2) {
        const pair = this.rnd() < 0.5 ? [33, 36] : [32, 35]
        if (s.act('BEGIN', pair[0])) {
          s.act('NODE', pair[1])
          s.act('PULL')
          this.wait = o.rest
          return
        }
      }
      line = byNeed.slice(0, o.size).map(x => x.i)
      if (lost && !line.includes(lost.i)) line[line.length - 1] = lost.i
      // Lead with someone standing and useful, then go round in order of angle.
      const cx = line.reduce((a, i) => a + s.toys[i].x, 0) / line.length,
        cy = line.reduce((a, i) => a + s.toys[i].y, 0) / line.length
      line.sort((a, b) => Math.atan2(s.toys[a].y - cy, s.toys[a].x - cx) - Math.atan2(s.toys[b].y - cy, s.toys[b].x - cx))
    } else return
    if (!line?.length || !s.act('BEGIN', line[0])) {
      this.wait = 0.3
      return
    }
    // Drawing takes time too.
    s.step((8 * line.length) | 0)
    this.time += 0.13 * line.length
    for (const i of line.slice(1)) s.act('NODE', i)
    if (line.length > 2 && this.rnd() < o.shapes) s.act('NODE', line[0])
    if (this.style === 'patchwork' || s.stat(18, C.LEARN_FOE)) {
      const f = s.foes.findIndex(f => f.on && f.state !== 6 && f.kind < 16 && f.x < 15)
      if (f >= 0 && this.rnd() < 0.5) s.act('NODE', C.N_FOE + f)
    }
    s.act('PULL')
    this.wait = o.rest * (0.7 + 0.6 * this.rnd())
  }
  last() {
    const { s } = this,
      w = s.w
    const team = s.toys.map((t, i) => i).filter(i => s.toys[i].on && s.k.owned(i))
    if (w.stage === 1) {
      const i = team.find(i => !((w.given >>> i) & 1))
      if (i !== undefined) s.act('BEGIN', i)
      this.wait = 0.8
      return
    }
    if (w.stage === 2) {
      const j = [0, 1, 2, 3].find(j => !w.seam_done(j))
      if (j === undefined) return
      s.act('BEGIN', team[0])
      s.act('NODE', C.N_SEAM + j)
      s.act('NODE', team[1] ?? team[0])
      s.act('PULL')
      this.wait = 2
      return
    }
    if (w.stage === 3) {
      s.act('BEGIN', team[0])
      for (const i of team.slice(1)) s.act('NODE', i)
      s.act('NODE', C.N_SEAM + 4)
      s.act('PULL')
      this.wait = 2
    }
  }
  shop() {
    const { s, o } = this,
      k = s.k
    if (o.card) {
      if (!k.pattern && s.refusal(50 + 10 * (o.pattern - 1)) === 0) s.act('BUY', 50 + 10 * (o.pattern - 1))
      for (let n = 0; n < 6; n++) {
        const next = s.stat(22)
        if (next > 101 || !s.act('BUY', next)) break
        this.bought++
      }
    }
    for (let n = 0; n < 6 && !o.card; n++) {
      const open = patches
        .map(p => p.id)
        .filter(
          i =>
            s.refusal(i) === 0 &&
            (i < 50 ||
              i >= 90 ||
              Math.floor((i - 50) / 10) + 1 === o.pattern ||
              (s.has(id.H_TWO) && k.pattern === o.pattern && Math.floor((i - 50) / 10) + 1 === o.second)) &&
            i < 90 &&
            !(o.forks && s.stat(21, i) < 999 && !o.forks.includes(patches[i].key)),
        )
      if (!open.length) break
      const worth = i => {
        const p = patches[i]
        let v = s.price(i)
        if (o.prefer.includes(p.key)) v *= 0.6
        if (p.key.startsWith('ROOM')) v *= 0.3
        if (i >= 50) v *= 0.5
        if (p.key === 'FIRM' || p.key === 'CLAWS') v *= 0.8
        return v
      }
      // Save up for something within reach rather than frittering.
      const best = o.clumsy ? open[(this.rnd() * open.length) | 0] : open.sort((a, b) => worth(a) - worth(b))[0]
      if (!s.act('BUY', best)) break
      this.bought++
    }
    for (let i = 0; i < 16; i++)
      if (k.owned(i) && k.slot(i) < 9 && !k.temper(i) && k.buttons >= 3) {
        s.act('TEMPER', i, 1 + ((i + o.pattern) % 2))
        break
      }
    if (s.stat(18, C.LEARN_PATCH) && k.buttons >= s.stat(7) && (o.pattern === 4 || k.buttons > 8)) {
      const team = [...Array(16).keys()].filter(i => k.owned(i) && k.slot(i) < 9)
      const to = team.find(i => k.graft(i) === 999)
      if (to !== undefined) {
        const from = [...Array(16).keys()].find(i => k.owned(i) && i !== to && (i * 7 + to) % 3 === 0)
        if (from !== undefined) s.act('GRAFT', to, from, 0)
      }
      if (s.has(id.P_SPARE)) {
        const t2 = team.find(i => k.graft2(i) === 999)
        if (t2 !== undefined)
          for (let j = 0; j < 16; j++) if (k.owned(j) && j !== t2 && j !== k.graft(t2) && s.act('GRAFT', t2, j, 1)) break
      }
    }
    if (o.team && s.w.phase !== 1) {
      const want = o.team.filter(i => k.owned(i)).slice(0, s.stat(0, 11)),
        now = [...Array(16).keys()].filter(i => k.owned(i) && k.slot(i) < 9)
      const out = now.find(i => !want.includes(i)),
        inn = want.find(i => !now.includes(i))
      if (out !== undefined && inn !== undefined) s.act('STATION', inn, k.slot(out))
    }
    // Fill the line.
    const most = s.stat(0, 11)
    if (s.stat(8) < most)
      for (let i = 15; i >= 0; i--)
        if (k.owned(i) && k.slot(i) > 8) {
          for (const sl of [7, 1, 4, 6, 8, 3, 5, 0, 2])
            if (![...Array(16).keys()].some(o => k.slot(o) === sl)) {
              if (s.act('STATION', i, sl)) break
            }
          break
        }
    if (o.clumsy && k.cross >= 5 && k.assist < 2) {
      s.act('ASSIST', k.assist + 1)
      this.note('gentler')
    }
    // Wash when stuck, or when it's clearly worth it.
    if (s.stat(5) && k.mode === 0) {
      const gain = s.stat(4),
        stuck = k.lost_run - this.lost
      if (this.time - this.washAt > 720 && ((stuck >= (o.clumsy ? 7 : 4) && gain >= 4) || gain >= 5 + k.floss_all * 0.5)) {
        this.washAt = this.time
        this.note('wash +' + gain)
        s.act('WASH')
      }
    }
  }
  washing() {
    const { s } = this,
      k = s.k
    this.time += 25 // reading and choosing
    if (this.o.card) while (s.stat(23) < 102 && s.act('BUY', s.stat(23)));
    const want = this.o.keep || ['H_HANDS']
    for (const key of want) if (s.refusal(id[key]) === 0 && this.rnd() < 0.85) s.act('BUY', id[key])
    for (let round = 0; round < 5; round++)
      for (let i = 0; i < 16; i++) {
        const m = [...(this.o.motifs || []), 8, 1, 3, 11, 9, 7, 6, 0, 2, 4, 5, 10].find(m => s.stat(6, i, m) > 0)
        if (m !== undefined) s.act('EMBROIDER', i, m)
      }
    s.act('HANG', Math.max(0, k.best - (this.o.clumsy ? 4 : 3)))
    this.lost = 0
  }
  /** What this player ended up with, for comparing builds. */
  build() {
    const k = this.s.k
    return {
      patches: patches.filter(p => k.patch(p.id)).map(p => p.key),
      team: [...Array(16).keys()].filter(i => k.owned(i) && k.slot(i) < 9),
      tempers: [...Array(16).keys()].map(i => k.temper(i)),
    }
  }
  note(t) {
    this.log.push(`${(this.time / 60).toFixed(1)}m n${this.s.k.night + 1} ${t}`)
  }
  /** Play until the ending or the limit (minutes). */
  run(limit = 420, watch) {
    const { s } = this
    let best = -1,
      lost = 0
    while (this.time < limit * 60 && !s.k.ended) {
      this.tick()
      if (s.k.best > best) {
        best = s.k.best
        this.note(
          `reach ${best + 1} team ${s.stat(8)} fluff ${s.k.fluff.toFixed(0)} lost ${this.losses} F${s.k.patch(id.FIRM)} C${s.k.patch(id.CLAWS)} S${s.k.patch(id.SHARP)} W${s.k.patch(id.WAX)} earned ${s.k.earned_all.toFixed(0)}`,
        )
      }
      watch?.(this)
    }
    return this
  }
}
/** One whole campaign, as numbers. */
export async function campaign(style, seed, limit = 420) {
  const s = await Sim.open(wasm)
  s.fresh(seed)
  const reached = {},
    b = new Bot(s, style, seed)
  let best = -1,
    wash = 0,
    pattern = 0
  const finds = {}
  let slowest = 0
  b.run(limit, () => {
    const k = s.k
    if (k.best > best) {
      best = k.best
      reached[best] = b.time / 60
    }
    if (k.washes && !wash) wash = b.time / 60
    if (k.pattern && !pattern) pattern = b.time / 60
    if (s.w.phase === 1) slowest = Math.max(slowest, s.w.wave_t)
    for (let q = 50; q < 57; q++) if (!finds[q] && s.told(q)) finds[q] = b.time / 60
  })
  return {
    style,
    seed,
    ended: s.k.ended,
    minutes: b.time / 60,
    nights: b.nights,
    losses: b.losses,
    washes: s.k.washes,
    strokes: s.k.strokes,
    wash,
    pattern,
    reached,
    finds: Object.values(finds),
    slowest: Math.round(slowest),
    build: b.build(),
  }
}
if (process.argv[2] === '--json') console.log(JSON.stringify(await campaign(process.argv[3], +process.argv[4])))
else if (import.meta.url === 'file://' + process.argv[1]) {
  const names = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : Object.keys(players)
  for (const n of names) {
    const s = await Sim.open(wasm)
    s.fresh(+process.argv[3] || 4242)
    const t = performance.now()
    const b = new Bot(s, n).run(+process.argv[4] || 420)
    console.log(
      `== ${n}: ended ${s.k.ended} at ${(b.time / 60).toFixed(1)} min, best ${s.k.best}, washes ${s.k.washes}, floss ${s.k.floss_all}, strokes ${s.k.strokes}, timely ${s.k.timely}, snaps ${s.k.snaps}, lost ${b.losses} of ${b.nights} nights, fort/flops ${b.how || 0}, where ${JSON.stringify(b.where || {}).replace(/"/g, '')} (${((performance.now() - t) / 1000).toFixed(1)}s)`,
    )
    if (process.argv[5]) console.log(b.log.join('\n'))
  }
}
