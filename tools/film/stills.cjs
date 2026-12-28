// The pictures on the front page: real screens from saves the simulated players reached.
const { open } = require('./page.cjs')
const fs = require('fs'),
  { execFileSync: x } = require('child_process')
const O = '../../docs/media/shots/'
fs.mkdirSync(O, { recursive: true })
fs.mkdirSync('../../.work/stills', { recursive: true })
const J = [
  ['01-first-thread', 'new', 'd', 'first'],
  ['02-shapes', 'tripwire9', 'd', 'tent'],
  ['03-wash-day', 'lifeline22', 'd', 'wash'],
  ['04-many-threads', 'lifeline22', 'd', 'links'],
  ['05-workbox', 'lifeline22', 'd', 'quilt'],
  ['06-the-lawn', 'lifeline28', 'd', 'links'],
  ['07-phone', 'lifeline13', 'p', 'links'],
  ['08-phone-quilt', 'overstuffed19', 'p', 'quilt'],
  ['09-phone-lawn', 'lifeline28', 'p', 'links'],
].filter(j => !process.argv[2] || j[0].includes(process.argv[2]))
const run = async ([n, sv, v, what]) => {
  const g = await open(v === 'd' ? { w: 1600, h: 900 } : { w: 390, h: 844, dpr: 2, touch: true }),
    p = g.page
  await p.goto(g.url + 'play/?quality=high')
  await p.waitForSelector('html[data-ready]', { timeout: 60000 })
  await p.evaluate(
    async b => {
      const { abi } = await import(new URL('js/bindings.js', location.href).href)
      window.abi = abi
      window.poke = (o, K, f, v, i = 0) => {
        const s = game.sim,
          r = abi[K].find(x => x[0] === f)
        r[1] === 'f64' ? (s.f[o.at + r[3] + i] = v) : (s.u[(o.at + r[3] + i) * 2] = v)
      }
      if (b) {
        game.sim.load(Uint8Array.from(atob(b), c => c.charCodeAt(0)))
        game.ui.quiet()
      }
    },
    sv === 'new' ? null : fs.readFileSync(`saves/${sv}.bin`).toString('base64'),
  )
  await p.click('#start')
  await p.waitForTimeout(what === 'first' ? 1500 : 4200)
  const pt = async i =>
    p.evaluate(i => {
      const t = game.sim.toys[i],
        q = game.stage.r.project(t.x, 0.95, t.y)
      return [q[0] * innerWidth, q[1] * innerHeight]
    }, i)
  if (what === 'first') {
    const a = await pt(0),
      b = await pt(1)
    await p.mouse.move(...a)
    await p.mouse.down()
    await p.mouse.move(...b, { steps: 16 })
    await p.waitForTimeout(450)
  }
  if (what === 'tent') {
    const T = await p.evaluate(() => [...Array(16).keys()].filter(i => game.sim.toys[i].on === 1 && game.sim.k.owned(i)).slice(0, 3))
    for (let r = 0; r < 2; r++) {
      await p.evaluate(T => {
        const s = game.sim
        s.act('BEGIN', T[0])
        s.act('NODE', T[1])
        s.act('NODE', T[2])
        s.act('NODE', T[0])
        s.act('PULL')
      }, T)
      await p.waitForTimeout(r ? 500 : 900)
    }
  }
  if (what === 'links') {
    await p.evaluate(() => {
      const s = game.sim
      window.si = setInterval(() => {
        const w = s.w
        if (w.phase !== 1 || s.threads[9].on === 1 || w.spool < 8) return
        const L = [...Array(16).keys()].filter(i => s.toys[i].on === 1 && s.k.owned(i) && s.toys[i].state !== 5)
        window.nn = (window.nn || 0) + 1
        const cx = L.reduce((a, i) => a + s.toys[i].x, 0) / L.length,
          cy = L.reduce((a, i) => a + s.toys[i].y, 0) / L.length
        L.sort((a, b) => Math.atan2(s.toys[a].y - cy, s.toys[a].x - cx) - Math.atan2(s.toys[b].y - cy, s.toys[b].x - cx))
        const A = nn % 2 ? L.slice(0, 4) : L.slice(-4)
        s.act('BEGIN', A[0])
        for (const i of A.slice(1)) s.act('NODE', i)
        if (nn % 2) s.act('NODE', A[0])
        s.act('PULL')
      }, 900)
    })
    await p.waitForTimeout(v === 'p' ? 6200 : 7200)
  }
  if (what === 'quilt') {
    await p.click('#b-work')
    await p.waitForTimeout(500)
    const i = await p.evaluate(() => [...document.querySelectorAll('.pair .cell.own')].map(e => +e.dataset.i)[3])
    if (i !== undefined) await p.click(`.cell[data-i="${await p.evaluate(i => game.sim.stat(21, i), i)}"]`)
    await p.waitForTimeout(300)
  }
  if (what === 'wash') {
    await p.evaluate(() => {
      const s = game.sim,
        k = s.k
      poke(k, 'Keep', 'reach', 22)
      poke(k, 'Keep', 'floss', 90)
      poke(k, 'Keep', 'floss_all', 90)
      for (let i = 0; i < 16; i++) poke(k, 'Keep', 'scars_all', 9, i)
      game.wash()
      for (let r = 0; r < 3; r++)
        for (let i = 0; i < 16; i++) for (let m = 0; m < 12; m++) if (s.act('EMBROIDER', i, (m * 5 + i + r) % 12)) break
      poke(k, 'Keep', 'floss', 14)
      game.stage.rigs.clear()
      game.portraits()
      game.ui.open('wash')
      for (let i = 0; i < 16; i++) {
        game.ui.toy = i
        game.ui.draw()
        if (document.querySelectorAll('[data-e]:not([disabled])').length > 3) break
      }
    })
    await p.waitForTimeout(2500)
  }
  await p.screenshot({ path: `../../.work/stills/${n}.png` })
  x('ffmpeg', ['-y', '-v', 'error', '-i', `../../.work/stills/${n}.png`, '-q:v', '3', O + n + '.jpg'])
  x('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-i',
    `../../.work/stills/${n}.png`,
    '-vf',
    `scale=${v === 'd' ? 1200 : 780}:-1`,
    '-quality',
    '84',
    O + n + '.webp',
  ])
  console.log(n, g.errs.slice(0, 2))
  await g.close()
}
let i = 0
Promise.all(
  [0, 1, 2].map(async () => {
    while (i < J.length) await run(J[i++])
  }),
)
