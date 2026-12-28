// A save goes out and comes back the same, and a broken one never gets in.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Sim } from '../docs/play/js/sim.js'
import { abi, size } from '../docs/play/js/bindings.js'
import { Bot, wasm } from './bots.mjs'
const played = async (style, min) => {
  const s = await Sim.open(wasm)
  s.fresh(31)
  new Bot(s, style, 31).run(min)
  return s
}
test('a save comes back byte for byte, early, middle and late', async () => {
  for (const min of [1, 25, 70]) {
    const s = await played('middling', min),
      b = s.saveBytes(),
      t = await Sim.open(wasm)
    t.fresh(9)
    assert.ok(t.load(b), `at ${min} minutes`)
    assert.deepEqual(t.keepBytes(), b)
    t.step(600)
    assert.ok(t.k.clock > s.k.clock)
  }
})
test('a save made during a draft is the campaign, not the draft', async () => {
  const s = await played('middling', 60),
    fluff = s.k.earned_all
  assert.ok(s.act('DRAFT', 5))
  s.step(300)
  const t = await Sim.open(wasm)
  t.fresh(1)
  assert.ok(t.load(s.saveBytes()))
  assert.equal(t.k.earned_all, fluff)
  assert.equal(t.k.mode, 0)
})
test('the wrong length, an empty save and an old one are refused, and nothing changes', async () => {
  const s = await played('middling', 5),
    b = s.keepBytes(),
    before = s.k.fluff
  for (const bad of [
    new Uint8Array(0),
    b.slice(0, -8),
    new Uint8Array(b.length + 8),
    new Uint8Array(b.length),
    new Uint8Array(b.length).fill(255),
    (() => {
      const q = b.slice()
      q[0] = 2
      return q
    })(),
  ])
    assert.equal(s.load(bad), false)
  assert.equal(s.k.fluff, before)
})
test('six thousand damaged saves: each is refused or still playable', async () => {
  const good = (await played('patchwork', 60)).keepBytes(),
    t = await Sim.open(wasm)
  let r = 12345,
    let_in = 0
  const rnd = n => (r = (r * 48271) % 2147483647) % n
  for (let n = 0; n < 6000; n++) {
    const b = good.slice()
    for (let q = 0; q <= rnd(3); q++) b[rnd(b.length)] = rnd(4) ? rnd(256) : [0, 255, 127, 128][rnd(4)]
    if (!t.load(b)) continue
    let_in++
    t.step(20)
    assert.ok(Number.isFinite(t.k.fluff) && t.k.fluff >= 0)
    if (n % 40 === 0) {
      t.step(900)
      assert.ok(t.toys.every(q => Number.isFinite(q.hp) && Number.isFinite(q.x)))
    }
  }
  assert.ok(let_in > 50 && let_in < 6000)
})
test('every number in a save is known to the page', () => {
  const n = abi.Keep.reduce((a, r) => a + r[2], 0)
  assert.equal(n, size.Keep)
})
