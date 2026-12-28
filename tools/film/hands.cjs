// The hands-on part of the trailer: the whole page, HUD and all, played with a real mouse. The clock is stepped so every frame is even.
const { open } = require('./page.cjs')
const fs = require('fs')
;(async () => {
  const fps = 30,
    LEN = +process.argv[2] || 9.2,
    save = process.argv[3] || 'lifeline6',
    only = (process.argv[4] || '').split(',').filter(Boolean).map(Number)
  const g = await open({ w: 1280, h: 720, dpr: 1.5 }),
    p = g.page
  await p.goto(g.url + 'play/?quality=high')
  await p.waitForSelector('html[data-ready]', { timeout: 60000 })
  await p.evaluate(
    b => {
      game.sim.load(Uint8Array.from(atob(b), c => c.charCodeAt(0)))
      game.ui.quiet()
    },
    fs.readFileSync(`saves/${save}.bin`).toString('base64'),
  )
  await p.click('#start')
  await p.waitForTimeout(1500)
  // play on until there is fluff for something
  console.log(
    await p.evaluate(() => {
      const s = game.sim
      const can = () => {
        for (let i = 0; i < 50; i++) if (s.stat(15, i) && game.ui.cellState(i).r === 0 && !game.ui.cellState(i).own) return i
        return -1
      }
      let n = 0
      while (n < 60 * 240) {
        s.step(1)
        for (const _ of s.news());
        n++
        const w = s.w
        if (n % 50 === 0 && w.spool > 30 && s.threads[9].on !== 1) {
          const L = [...Array(16).keys()].filter(i => s.toys[i].on === 1 && s.k.owned(i) && s.toys[i].state !== 5)
          L.sort((a, b) => s.toys[a].hp / s.toys[a].max - s.toys[b].hp / s.toys[b].max)
          s.act('BEGIN', L[0])
          s.act('NODE', L[1])
          s.act('PULL')
        }
        if (
          can() >= 0 &&
          w.phase === 1 &&
          w.spool > 18 &&
          n > 600 &&
          [...Array(48).keys()].filter(i => s.foes[i].on && s.foes[i].x < 14).length >= 4 &&
          [...Array(16).keys()].every(i => !(s.toys[i].on === 1 && s.k.owned(i)) || s.toys[i].state !== 2) &&
          [...Array(16).keys()].filter(i => s.toys[i].on === 1 && s.k.owned(i) && s.toys[i].hp < s.toys[i].max * 0.6).length >= 2
        )
          break
      }
      return [n / 60, can(), s.w.phase, s.w.wave, s.k.fluff]
    }),
  )
  await p.waitForTimeout(600)
  const dir = '../../.work/film/hands'
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(dir, { recursive: true })
  await p.evaluate(() => {
    const c = document.createElement('div')
    c.id = 'hand'
    c.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;pointer-events:none;width:44px;height:44px;margin:-3px 0 0 -4px'
    c.innerHTML =
      '<svg viewBox="0 0 44 44" width="44" height="44"><circle id="ring" cx="5" cy="4" r="3" fill="none" stroke="#fff" stroke-width="2.5" opacity="0"/><path d="M4 3v27l7-6 5 11 6-3-5-10h9z" fill="#fff" stroke="#20130d" stroke-width="2.6" stroke-linejoin="round"/></svg>'
    document.body.append(c)
    const log = (window.log = [])
    window.T = 0
    game.audio.sfx = (n, o = {}) => log.push([+T.toFixed(3), n, o])
    game.ui.bark = game.ui.say = () => {}
  })
  await p.clock.install()
  await p.clock.pauseAt(Date.now() + 2000)
  await p.clock.runFor(100)
  const step = async () => {
    await p.clock.runFor(1000 / fps)
    await p.evaluate(ms => {
      for (const a of document.getAnimations()) {
        if (!a.held) {
          a.held = 1
          a.pause()
          a.t = 0
        }
        a.t += ms
        const e = a.effect.getComputedTiming().endTime
        if (a.t >= e) a.finish()
        else a.currentTime = a.t
      }
    }, 1000 / fps)
  }
  let x = 300,
    y = 560,
    down = 0
  const put = async () => {
    await p.mouse.move(x, y)
    await p.evaluate(
      ([x, y, d]) => {
        const h = document.querySelector('#hand')
        h.style.transform = `translate(${x}px,${y}px) scale(${d ? 0.9 : 1})`
        const r = h.querySelector('#ring')
        r.setAttribute('opacity', d ? 0.0 : 0)
      },
      [x, y, down],
    )
  }
  const toy = i =>
    p.evaluate(i => {
      const t = game.sim.toys[i],
        q = game.stage.r.project(t.x, 0.95, t.y)
      return [q[0] * innerWidth, q[1] * innerHeight]
    }, i)
  const mid = s =>
    p.evaluate(s => {
      const r = document.querySelector(s).getBoundingClientRect()
      return [r.x + r.width * 0.55, r.y + r.height * 0.6]
    }, s)
  const ease = t => t * t * (3 - 2 * t)
  let n = 0
  const frame = async () => {
    await put()
    await step()
    const t = n / fps
    await p.evaluate(t => (window.T = t), t)
    if (!only.length || only.some(o => Math.round(o * fps) === n))
      await p.screenshot({ path: `${dir}/${String(n).padStart(4, '0')}.jpg`, quality: 95, type: 'jpeg' })
    n++
  }
  const go = async (to, sec) => {
      const a = [x, y],
        N = Math.round(sec * fps)
      for (let i = 1; i <= N; i++) {
        const b = await to(),
          k = ease(i / N)
        x = a[0] + (b[0] - a[0]) * k
        y = a[1] + (b[1] - a[1]) * k
        await frame()
      }
    },
    wait = async s => {
      for (let i = 0; i < Math.round(s * fps); i++) await frame()
    }
  const team = await p.evaluate(() =>
    [...Array(16).keys()]
      .filter(i => game.sim.toys[i].on === 1 && game.sim.k.owned(i) && game.sim.toys[i].state !== 5)
      .sort((a, b) => game.sim.toys[a].x - game.sim.toys[b].x),
  )
  console.log('team', team)
  const L = team.slice(0, 4)
  await go(() => toy(L[0]), 0.6)
  await p.mouse.down()
  down = 1
  await wait(0.1)
  for (const i of L.slice(1)) await go(() => toy(i), 0.55)
  await wait(0.1)
  await p.mouse.up()
  down = 0
  await wait(1.0)
  const buy = await p.evaluate(() => {
    const s = game.sim,
      o = []
    for (let i = 0; i < 50; i++) if (s.stat(15, i) && game.ui.cellState(i).r === 0 && !game.ui.cellState(i).own) o.push(i)
    return o
  })
  console.log('can buy', buy)
  const click = async () => {
    await p.mouse.down()
    down = 1
    await wait(0.1)
    await p.mouse.up()
    down = 0
  }
  await go(() => mid('#b-work'), 0.75)
  await click()
  await wait(0.35)
  const c = `.cell[data-i="${process.argv[5] || buy[1] || buy[0]}"]`
  await go(() => mid(c), 0.6)
  await click()
  await wait(0.75)
  await go(() => mid('.detail .btn'), 0.55)
  await wait(0.1)
  await click()
  while (n < Math.round(LEN * fps)) await frame()
  fs.writeFileSync(dir + '/events.json', JSON.stringify(await p.evaluate(() => window.log)))
  console.log(n / fps, 's', fs.readdirSync(dir).length - 1, 'frames', g.errs.slice(0, 3))
  await g.close()
})()
