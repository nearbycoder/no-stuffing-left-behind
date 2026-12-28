// Every named upgrade has to do something. Two copies of the same night are
// played with the same strokes, one with the upgrade and one without, until
// something a player would see comes out different.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Sim } from '../docs/play/js/sim.js'
import { patches, motifs, tempers, abi, consts as C } from '../docs/play/js/bindings.js'
const wasm = readFileSync(new URL('../docs/play/game.wasm', import.meta.url)),
  row = Object.fromEntries(abi.Keep.map(r => [r[0], r])),
  id = Object.fromEntries(patches.map(p => [p.key, p.id])),
  NONE = 999
const A = await Sim.open(wasm),
  B = await Sim.open(wasm)
const poke = (s, f, i, v) => {
  const r = row[f],
    at = s.at + r[3] + i
  if (r[1] === 'f64') s.f[at] = v
  else {
    s.u[at * 2] = v
    s.u[at * 2 + 1] = 0
  }
}
const TEAMS = [
    [0, 1, 2, 3, 5, 6, 7, 8],
    [4, 9, 10, 11, 12, 13, 14, 0],
    [15, 0, 1, 6, 3, 12, 5, 9],
  ],
  NIGHTS = [20, 26, 23, 11, 16, 29]
function lay(s, seed, night, team, off = []) {
  s.fresh(seed)
  for (const [f, v] of [
    ['best', 29],
    ['reach', 29],
    ['fluff', 1000],
    ['earned_all', 1e9],
    ['buttons', 50],
    ['floss', 500],
    ['floss_all', 500],
    ['washes', 2],
  ])
    poke(s, f, 0, v)
  for (let i = 0; i < 16; i++) {
    poke(s, 'owned', i, 1)
    poke(s, 'joined', i, 1)
    poke(s, 'served', i, 12)
    poke(s, 'slot', i, NONE)
    poke(s, 'scars_all', i, 9)
  }
  team.forEach((t, n) => poke(s, 'slot', t, [7, 1, 6, 4, 8, 3, 5, 0][n]))
  for (const p of patches)
    if (p.id < 50 && !off.includes(p.id) && !(s.stat(21, p.id) < p.id && !off.includes(s.stat(21, p.id))))
      poke(s, 'patch', p.id, s.stat(14, p.id) > 1 ? 11 : 1)
}
/** Strokes any player might make: mends, shapes, tripwires, moths, taps, the quilt. */
function play(s, T, see) {
  let n = 0,
    seen = []
  for (let t = 0; t < T; t += 0.5) {
    s.step(30)
    if (s.w.phase === 1 || s.w.phase === 0) {
      const L = [...Array(16).keys()].filter(i => s.toys[i].on && s.toys[i].state !== 5)
      n++
      const pick = q => L[(n * 3 + q * 2) % L.length],
        ring = [...new Set([0, 1, 2, 3].map(pick))]
      if (s.w.big) {
        s.act('BEGIN', C.N_BIG)
        s.act('PULL')
      } else if (n % 24 === 23) s.act('QUILT')
      else if (n % 9 === 4) {
        s.act('BEGIN', 33)
        s.act('NODE', 36)
        s.act('PULL')
      } else if (n % 5 === 3) {
        s.act('BEGIN', pick(1))
        s.act('PULL')
      } else {
        const ripe = L.find(i => s.stat(17, i) > 0),
          R = ripe !== undefined ? [ripe, ...ring.filter(x => x !== ripe)] : ring
        s.act('BEGIN', R[0])
        for (const i of R.slice(1, 2 + (n % 3))) s.act('NODE', i)
        if (n % 7 === 6) s.act('NODE', R[1])
        if (n % 4 === 1) {
          const f = s.foes.findIndex(f => f.on && f.state !== 6 && f.kind < 16)
          if (f >= 0) s.act('NODE', C.N_FOE + f)
        }
        if (n % 3 === 0) s.act('NODE', R[0])
        s.act('PULL')
      }
    }
    seen.push(see(s))
  }
  return seen
}
const see = s => [
  ['stuffing', s.k.fluff],
  ['buttons', s.k.buttons],
  ['thread left', s.w.spool],
  ['army', s.toys.reduce((a, t) => a + (t.on ? t.hp + t.over : 0), 0)],
  ['places', s.toys.reduce((a, t) => a + t.x * 3 + t.y, 0)],
  ['moths', s.foes.reduce((a, f) => a + (f.on ? f.hp + f.x : 0), 0)],
  ['links', s.threads.reduce((a, t) => a + (t.on ? t.strength + t.life : 0), 0)],
  ['mice', s.mice.reduce((a, m) => a + m.x + m.y, 0)],
  ['fort', s.w.fort],
]
function differ(setup, change, T = 70) {
  for (const night of NIGHTS)
    for (const [q, team] of TEAMS.entries()) {
      for (const s of [A, B]) setup(s, 77 + q, night, team)
      if (change(B, team) === false) continue
      for (const s of [A, B]) assert.ok(s.act('NIGHT', night), 'night')
      const a = play(A, T, see),
        b = play(B, T, see)
      for (let i = 0; i < a.length; i++) {
        const d = a[i].find(([, v], j) => Math.abs(v - b[i][j][1]) > 1e-6 * (1 + Math.abs(v)))
        if (d) return { what: d[0], after: (i + 1) / 2, night: night + 1 }
      }
    }
  return null
}
const proof = {}
test('with nothing changed, both copies play out the same', () => {
  assert.equal(
    differ(lay, () => {}),
    null,
  )
})
test('all 102 patches change something', () => {
  const dead = []
  for (const p of patches) {
    const needs = []
    for (let n = A.stat(12, p.id); n < 102; n = A.stat(12, n)) needs.push(n)
    const mate = A.stat(21, p.id),
      pat = p.id >= 50 && p.id < 90 ? Math.floor((p.id - 50) / 10) + 1 : 0,
      above = patches
        .filter(q => {
          for (let n = q.id; n < 102; n = A.stat(12, n)) if (n === p.id) return true
          return false
        })
        .map(q => q.id)
    const setup = (s, ...a) => {
      lay(s, ...a, p.id < 50 ? [...above, ...(mate < 102 ? [mate] : [])] : [])
      for (const n of needs)
        if (n >= 50 || !s.k.patch(n)) {
          const m = s.stat(21, n)
          if (m < 102) poke(s, 'patch', m, 0)
          poke(s, 'patch', n, 1)
        }
      if (pat) {
        poke(s, 'pattern', 0, pat)
        if (p.key !== 'P_SPARE') a[2].forEach((t, i) => poke(s, 'graft', t, a[2][(i + 3) % 8]))
      }
    }
    const got = differ(setup, s => poke(s, 'patch', p.id, s.k.patch(p.id) + 1))
    if (got) proof[p.key] = got
    else dead.push(p.key)
  }
  // These work between nights, so a night can't show them.
  const between = {
    SHIFT: s => {
      const a = s.away(7200)
      poke(s, 'patch', id.SHIFT, 0)
      return a > s.away(7200) * 1.5
    },
    H_HANDS: s => {
      poke(s, 'patch', id.H_HANDS, 1)
      s.act('WASH')
      s.act('HANG', 5)
      return s.has(id.SHARP) && s.has(id.DOUBLE)
    },
    H_TWO: s => {
      poke(s, 'pattern', 0, 1)
      poke(s, 'patch', 50, 1)
      poke(s, 'fluff', 0, 1e8)
      const no = s.refusal(60)
      poke(s, 'patch', id.H_TWO, 1)
      return no === 2 && s.refusal(60) === 0
    },
    H_SCISS: s => {
      const back = h => {
        lay(s, 1, 20, TEAMS[0])
        poke(s, 'patch', id.H_SCISS, h)
        poke(s, 'fluff', 0, 1e8)
        s.act('BUY', 50)
        const f = s.k.fluff
        s.act('UNPICK')
        return s.k.fluff - f
      }
      return back(1) > back(0)
    },
    H_TREE: s => {
      const a = s.stat(0, 11)
      lay(s, 1, 20, TEAMS[0], [id.ROOM4, id.ROOM3])
      const b = s.stat(0, 11)
      poke(s, 'patch', id.H_TREE, 1)
      return s.stat(0, 11) === b + 1 && a >= b
    },
    P_SPARE: s => {
      poke(s, 'pattern', 0, 4)
      for (let n = id.P_SPARE; n < 102; n = s.stat(12, n)) poke(s, 'patch', n, n === id.P_SPARE ? 0 : 1)
      s.act('GRAFT', 0, 1, 0)
      const no = s.act('GRAFT', 0, 2, 1)
      poke(s, 'patch', id.P_SPARE, 1)
      return !no && s.act('GRAFT', 0, 2, 1)
    },
  }
  for (const r of [1, 2, 3, 4])
    between['ROOM' + r] = s => {
      poke(s, 'patch', id['ROOM' + r], 0)
      const a = s.stat(0, 11)
      poke(s, 'patch', id['ROOM' + r], 1)
      return s.stat(0, 11) === a + 1
    }
  const still = dead.filter(k => {
    if (!between[k]) return true
    lay(A, 1, 20, TEAMS[0])
    const ok = between[k](A)
    if (ok) proof[k] = { what: 'between nights' }
    return !ok
  })
  assert.deepEqual(still, [])
})
test('all 32 temperaments change something', () => {
  const dead = []
  for (let i = 0; i < 16; i++)
    for (const side of [1, 2]) {
      const got = differ(lay, (s, team) => {
        if (!team.includes(i)) return false
        poke(s, 'temper_owned', i, 1)
        poke(s, 'temper', i, side)
      })
      const key = tempers[i][side - 1].name
      if (got) proof[key] = got
      else dead.push(key)
    }
  assert.deepEqual(dead, [])
})
test('all 12 kinds of embroidery change something', () => {
  const dead = []
  for (const m of motifs) {
    const got = differ(lay, (s, team) => {
      for (const t of team.slice(0, 4)) {
        poke(s, 'emb', t * 5, m.id + 1)
        poke(s, 'emb_night', t * 5, 3)
      }
    })
    if (got) proof[m.name] = got
    else dead.push(m.name)
  }
  assert.deepEqual(dead, [])
})
test('the numbers on the patches are the numbers in the rules', () => {
  const ratio = (key, stat, want, off = []) => {
    lay(A, 1, 20, TEAMS[0], [id[key], ...off])
    poke(A, 'patch', id[key], 0)
    const a = A.stat(0, stat)
    poke(A, 'patch', id[key], 1)
    const r = A.stat(0, stat) / a
    assert.ok(Math.abs(r - want) < 0.002, `${key} says ${want}, does ${r}`)
  }
  ratio('SHARP', 0, 1.22)
  ratio('SPOOL', 1, 1.4)
  ratio('WAX', 3, 1.25)
  ratio('COLLECT', 10, 1.5)
  ratio('H_CEDAR', 10, 1.5)
  ratio('H_THREAD', 1, 1.35)
  ratio('SHIFT', 14, 2)
  ratio('QUICK', 2, 1.5)
  ratio('TIMELY', 12, 1.5)
})
test('and the list is written down', () => {
  const n = Object.keys(proof).length
  console.log(`${n} of ${patches.length + 32 + motifs.length} named upgrades shown to change a night (or what happens between nights)`)
  assert.equal(n, patches.length + 32 + motifs.length)
})
