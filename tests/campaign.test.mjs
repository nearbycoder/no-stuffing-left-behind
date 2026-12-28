// Whole campaigns, played by simulated players against the shipped module.
// Prints the numbers in TESTING.md and fails if a build stops being one.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const bots = fileURLToPath(new URL('./bots.mjs', import.meta.url)),
  styles = ['lifeline', 'overstuffed', 'tripwire', 'patchwork', 'middling', 'clumsy', 'card'],
  seeds = [11, 23]
// The middling player gets more seeds, because how often they lose is a small number.
const jobs = [...seeds.flatMap(s => styles.map(n => [n, s])), ...[5, 6, 7, 8].map(s => ['middling', s])],
  out = []
const work = async () => {
  for (let j; (j = jobs.shift());)
    out.push(
      JSON.parse(
        await new Promise((ok, no) =>
          execFile(process.execPath, [bots, '--json', ...j.map(String)], { maxBuffer: 1e7 }, (e, t) => (e ? no(e) : ok(t))),
        ),
      ),
    )
}
await Promise.all([1, 2, 3, 4].map(work))
const of = n => out.filter(r => r.style === n),
  builds = styles.slice(0, 4)
const share = (a, b) => {
  const A = new Set(a),
    B = new Set(b),
    both = [...A].filter(x => B.has(x)).length
  return both / (A.size + B.size - both)
}

test('every player reaches the ending', () => {
  for (const r of out) {
    console.log(
      `${r.style.padEnd(12)} seed ${r.seed}: ${r.minutes.toFixed(0)} min, first wash ${r.wash.toFixed(0)} min, lost ${r.losses} of ${r.nights} nights, ${r.washes} washes`,
    )
    assert.equal(r.ended, 1, r.style)
  }
})
test('the campaign is neither short nor endless', () => {
  for (const r of out) {
    assert(r.minutes > 80 && r.minutes < 300, `${r.style} ${r.minutes}`)
    assert(r.wash > 7 && r.wash < 25, `first wash ${r.wash}`)
  }
})
test('the advice on the page is good advice', () => {
  for (const r of of('card'))
    assert(r.minutes < 170 && r.losses < r.nights * 0.3, `${r.minutes.toFixed(0)} min, lost ${r.losses} of ${r.nights}`)
})
test('no wave ever stalls', () => {
  const m = Math.max(...out.map(r => r.slowest))
  console.log(`slowest wave: ${m} s`)
  assert(m < 420, `${m}`)
})
test('finished builds are different builds', () => {
  let worst = 0,
    sum = 0,
    n = 0
  const teams = []
  for (const seed of seeds)
    for (let a = 0; a < 4; a++)
      for (let b = a + 1; b < 4; b++) {
        const [A, B] = [builds[a], builds[b]].map(s => out.find(r => r.style === s && r.seed === seed).build),
          v = share(A.patches, B.patches),
          t = share(A.team, B.team)
        worst = Math.max(worst, v)
        sum += v
        n++
        teams.push(t)
        assert(A.patches.filter(x => !B.patches.includes(x)).length >= 12, 'each has at least a dozen patches the other lacks')
      }
  console.log(
    `patches shared between two finished builds: ${((sum / n) * 100).toFixed(0)}% on average, ${(worst * 100).toFixed(0)}% at most; toys in line ${((teams.reduce((a, b) => a + b) / n) * 100).toFixed(0)}%`,
  )
  assert(worst < 0.62 && sum / n < 0.55)
})
test('a middling player takes two to three hours, and loses some nights, not most', () => {
  const r = of('middling'),
    l = r.reduce((a, x) => a + x.losses, 0) / r.reduce((a, x) => a + x.nights, 0),
    m = r.reduce((a, x) => a + x.minutes, 0) / r.length
  console.log(`middling player finishes in ${m.toFixed(0)} min on average and loses ${(l * 100).toFixed(0)}% of nights`)
  assert(l > 0.05 && l < 0.35)
  assert(m >= 120 && m < 180)
})
test('something new keeps turning up', () => {
  // Shapes, wires, patches, quilting, sewing foes, guards, the lawn, patterns, the four bosses,
  // Wash Day and what turns up in the tub, and the two kinds of strange wave.
  for (const r of of('middling')) {
    const at = [
      0,
      ...[2, 4, 5, 8, 11, 12, 13, 15, 17, 18, 20, 23, 24, 26, 28, 30].map(n => r.reached[n]),
      r.wash,
      r.pattern,
      ...r.finds,
      r.minutes,
    ].sort((a, b) => a - b)
    let gap = 0,
      from = 0
    at.forEach((t, i) => {
      if (i && t - at[i - 1] > gap) {
        gap = t - at[i - 1]
        from = at[i - 1]
      }
    })
    console.log(`longest gap between new rules, seed ${r.seed}: ${gap.toFixed(0)} min, from minute ${from.toFixed(0)}`)
    assert(gap <= 20, `gap ${gap}`)
  }
})
writeFileSync(
  new URL('../docs/campaign.json', import.meta.url),
  JSON.stringify(
    out.map(({ build, reached, finds, ...r }) => ({
      ...r,
      minutes: +r.minutes.toFixed(1),
      wash: +r.wash.toFixed(1),
      pattern: +r.pattern.toFixed(1),
    })),
    null,
    1,
  ) + '\n',
)
