// Everything around the battles, in a real browser: saving, exporting, loading,
// damaged saves, time away, the ending, what comes after it, accessibility
// (axe), what gets downloaded, and that nothing is sent anywhere.
//   PLAYWRIGHT=/path/with/node_modules node tests/browser/page.mjs [chromium|firefox|webkit] [part]
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { Bot, wasm } from '../bots.mjs'
import { Sim } from '../../docs/play/js/sim.js'
const need = createRequire(path.resolve(process.env.PLAYWRIGHT || '.', 'x.js')),
  pw = need('playwright'),
  axe = readFileSync(need.resolve('axe-core/axe.min.js'), 'utf8')
const [browser = 'chromium', only = ''] = process.argv.slice(2),
  root = path.resolve(import.meta.dirname, '../../docs')
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
  '.css': 'text/css',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.vtt': 'text/vtt',
}
let sent = 0
const srv = createServer(async (q, r) => {
  try {
    let p = path.join(root, decodeURIComponent(q.url.split('?')[0]))
    if (p.endsWith('/')) p += 'index.html'
    const d = await readFile(p)
    sent += d.length
    r.writeHead(200, { 'content-type': mime[path.extname(p)] || 'application/octet-stream' })
    r.end(d)
  } catch {
    r.writeHead(404)
    r.end()
  }
})
await new Promise(k => srv.listen(0, '127.0.0.1', k))
const base = `http://127.0.0.1:${srv.address().port}/`
const b = await pw[browser].launch(
  browser === 'chromium'
    ? { args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }
    : process.env.BROWSER_PATH
      ? { executablePath: process.env.BROWSER_PATH }
      : {},
)
let bad = 0
const test = async (name, f, opts = {}) => {
  if (only && !name.includes(only)) return
  if (name.startsWith('touch:') && browser !== 'chromium') return console.log('skip', name, '(only Chromium lets a test move a finger)')
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, ...opts }),
    page = await ctx.newPage(),
    errs = [],
    away = []
  page.setDefaultTimeout(20000)
  page.on('pageerror', e => errs.push(e.message))
  page.on('console', m => {
    // Firefox reports whatever was still loading when a test reloads the page.
    if (m.type() === 'error' && !m.text().includes('Navigated away from page')) errs.push(m.text())
  })
  page.on('request', q => {
    // The front page, and only the front page, has the anonymous counter.
    if (page.url() === base && q.url().startsWith('https://app.bloodhog.com/')) return
    if (!q.url().startsWith(base) && !/^(data|blob):/.test(q.url())) away.push(q.url())
  })
  page.on('response', r => {
    if (r.status() > 399) errs.push(r.status() + ' ' + r.url())
  })
  try {
    await f(page, ctx)
    assert.deepEqual(errs, [])
    assert.deepEqual(away, [], 'nothing leaves the page')
    console.log('ok  ', name)
  } catch (e) {
    bad++
    console.log('FAIL', name, '\n    ', String(e.message).split('\n').slice(0, 14).join('\n     '), errs.slice(0, 3))
  }
  await ctx.close()
}
const play = async (p, how = 'low') => {
    await p.goto(base + 'play/?quality=' + how)
    await p.waitForSelector('html[data-ready]', { timeout: 60000 })
    // Playwright's WebKit draws without a graphics card, so it gets a small picture to draw.
    if (browser === 'webkit') await p.evaluate(() => (game.stage.r.dyn = 0.2))
  },
  start = async p => {
    await p.click('#start')
    await p.waitForTimeout(300)
  }
const S = p =>
  p.evaluate(() => {
    const k = game.sim.k
    return {
      fluff: Math.floor(k.fluff),
      best: k.best,
      night: k.night,
      strokes: k.strokes,
      state: game.state,
      ended: k.ended,
      mode: k.mode,
      phase: game.sim.w.phase,
    }
  })
const keep = async (best, end) => {
  const s = await Sim.open(wasm)
  s.fresh(11)
  const bot = new Bot(s, 'overstuffed', 11)
  let out
  bot.run(420, () => {
    if (out) return
    if (end ? s.w.phase === 6 : s.k.best >= best && s.w.phase === 0) {
      out = Buffer.from(s.keepBytes()).toString('base64')
    }
  })
  return out
}
const load = (p, b64) =>
  p.evaluate(t => {
    const ok = game.sim.load(Uint8Array.from(atob(t), c => c.charCodeAt(0)))
    game.ui.quiet()
    game.stage.rigs.clear()
    game.save()
    return ok
  }, b64)
const mid = await keep(20)
const check = async (p, where, sel = []) => {
  await p.evaluate(axe + ';0')
  const v = await p.evaluate(
    async sel =>
      (await axe.run(document, { resultTypes: ['violations'], exclude: sel })).violations.map(
        v =>
          v.id +
          ' x' +
          v.nodes.length +
          ': ' +
          v.nodes
            .slice(0, 2)
            .map(n => n.target + ' ' + (n.any[0]?.message || ''))
            .join(' / ')
            .slice(0, 260),
      ),
    sel,
  )
  if (gather) gather.push(...v.map(x => where + ' ' + x))
  else assert.deepEqual(v, [], where)
}
let gather = null

await test('first load is small, and one click starts play', async p => {
  sent = 0
  await play(p, browser === 'webkit' ? 'low' : 'medium')
  const size = sent
  await start(p)
  assert((await S(p)).state === 'play')
  console.log(`     ${(size / 1e6).toFixed(1)} MB before the first click`)
  assert(size < 20e6)
  await p.waitForFunction(() => game.sim.w.phase === 1)
  const at = n =>
    p.evaluate(n => {
      const t = game.sim.toys[n],
        q = game.stage.r.project(t.x, 0.9, t.y)
      return [q[0] * innerWidth, q[1] * innerHeight]
    }, n)
  const a = await at(0),
    c = await at(1)
  await p.mouse.move(...a)
  await p.mouse.down()
  await p.mouse.move(...c, { steps: 8 })
  await p.mouse.up()
  assert((await S(p)).strokes >= 1, 'the first thread pulls tight')
})
await test('save: reload keeps everything', async p => {
  await play(p)
  await start(p)
  assert(await load(p, mid))
  const was = await S(p)
  await p.evaluate(() => game.save())
  await play(p)
  const now = await S(p)
  assert.equal(now.best, was.best)
  assert(now.fluff >= was.fluff)
  await p.waitForFunction(() => /Back to the attic/.test(document.querySelector('#start').textContent))
})
await test('save: copy out, start over, load back in', async p => {
  await play(p)
  await start(p)
  await load(p, mid)
  await p.evaluate(() => game.ui.open('settings'))
  await p.click('[data-ex]')
  const text = await p.inputValue('#sv'),
    was = await S(p)
  assert(text.startsWith('STUFFING1.'))
  await p.click('[data-wipe]')
  assert.equal((await S(p)).best, was.best, 'asks first')
  await p.click('[data-wipe]')
  assert.equal((await S(p)).best, 0)
  await p.evaluate(() => game.ui.open('settings'))
  for (const t of ['hello', text.slice(0, -9), text.replace(/.{6}\./, 'AAAAAA.'), 'STUFFING1.AAAA.0', '']) {
    await p.fill('#sv', t)
    await p.click('[data-im]')
    assert.equal((await S(p)).best, 0, 'refused: ' + t.slice(0, 20))
  }
  await p.fill('#sv', '  ' + text + '\n')
  await p.click('[data-im]')
  const now = await S(p)
  assert.equal(now.best, was.best)
  assert.equal(now.fluff, was.fluff)
})
await test('save: a damaged save falls back to the one before', async p => {
  await play(p)
  await start(p)
  await load(p, mid)
  const key = await p.evaluate(() => {
    game.save()
    const k = Object.keys(localStorage).find(k => JSON.parse(localStorage[k] || '0')?.keep && !/:/.test(k))
    localStorage[k + ':before'] = localStorage[k]
    game.noSave = true
    localStorage[k] = localStorage[k].slice(0, 200)
    return k
  })
  await play(p)
  assert.equal((await S(p)).best, 20)
  await p.evaluate(k => {
    game.noSave = true
    localStorage[k] = '{"v":1'
    localStorage[k + ':before'] = 'null'
  }, key)
  await play(p)
  assert.equal((await S(p)).best, 0)
  assert.equal(await p.evaluate(k => localStorage[k + ':broken'], key), '{"v":1', 'the broken one is kept')
})
await test('save: works with storage switched off', async p => {
  await p.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked')
      },
    }),
  )
  await play(p)
  await start(p)
  assert.equal((await S(p)).state, 'play')
})
await test('time away is paid once, and capped', async p => {
  await play(p)
  await start(p)
  await load(p, mid)
  const got = async h => {
    await p.evaluate(h => {
      game.save()
      game.noSave = true
      for (const k in localStorage)
        if (!/:/.test(k))
          try {
            const j = JSON.parse(localStorage[k])
            if (j.keep) {
              window.__k = k
              j.at = Date.now() - h * 3600e3
              localStorage[k] = JSON.stringify(j)
            }
          } catch {}
    }, h)
    const was = (await S(p)).fluff
    await play(p)
    await start(p)
    const t = await p.textContent('.toast')
    assert(/While you were out/.test(t))
    const now = (await S(p)).fluff
    await p.click('.toast button')
    return now - was
  }
  const three = await got(3),
    twelve = await got(12),
    week = await got(168)
  assert(three > 0 && twelve > three && Math.abs(week - twelve) <= twelve * 0.01, `${three} ${twelve} ${week}`)
  console.log(`     3 h ${three}, 12 h ${twelve}, a week ${week}`)
})
await test('ending: scene, credits, home, then nightmares and the draft', async p => {
  const end = await keep(0, true)
  await play(p)
  await p.evaluate(() => {
    game.settings.mute = true
  })
  await load(p, end)
  await start(p)
  await p.waitForFunction(() => game.state === 'ending')
  await p.waitForFunction(() => document.querySelector('#endsay')?.textContent.length > 5, null, { timeout: 20000 })
  await p.click('#skip')
  await p.waitForSelector('.credits')
  assert(/Claude/.test(await p.textContent('.credits')))
  await p.waitForTimeout(1300)
  await p.click('#skip')
  await p.waitForFunction(() => game.state === 'play')
  assert.equal((await S(p)).ended, 1)
  await p.waitForFunction(() => game.ui.tab === 'nights' && game.ui.isOpen)
  const n = await p.locator('[data-d]').count()
  assert(n >= 8, 'nightmares listed: ' + n)
  await p.locator('[data-d]:not([disabled])').first().click()
  assert.equal((await S(p)).mode, 3)
  await p.waitForTimeout(1500)
  await p.evaluate(() => game.ui.open('nights'))
  await p.click('[data-leave]')
  assert.equal((await S(p)).mode, 2)
  await p.evaluate(() => game.ui.open('nights'))
  await p.click('[data-draft]')
  await p.waitForFunction(() => game.sim.k.mode === 4 || game.sim.w.phase === 5)
  const o = p.locator('[data-o]').first()
  if (await o.count()) await o.click()
  await p.waitForTimeout(1500)
  await p.evaluate(() => game.ui.open('nights'))
  await p.click('[data-draft]')
  const s = await S(p)
  assert.equal(s.mode, 2)
  assert.equal(s.best, 30, 'the draft gives the attic back')
  await p.evaluate(() => game.ui.open('settings'))
  assert.equal(await p.locator('#panel a[href="https://buymeacoffee.com/nearbycoder"]').count(), 1)
})
for (const how of ['keys', 'pad'])
  await test('ending: skipped and left with ' + how, async p => {
    const end = await keep(0, true)
    if (how === 'pad')
      await p.addInitScript(() => {
        const P = (window.__pad = {
          id: 'Test pad',
          index: 0,
          connected: true,
          mapping: 'standard',
          axes: [0, 0, 0, 0],
          buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
        })
        navigator.getGamepads = () => [P, null, null, null]
      })
    const go = async () => {
      if (how === 'keys') return p.keyboard.press('Enter')
      for (const on of [true, false]) {
        await p.evaluate(on => (__pad.buttons[0].pressed = on), on)
        // A pad is read once a frame, so give it frames, not milliseconds.
        await p.evaluate(async () => {
          for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
        })
      }
    }
    await play(p)
    await load(p, end)
    await start(p)
    await p.waitForFunction(() => game.state === 'ending')
    await go()
    await p.waitForTimeout(1700)
    assert.equal(await p.locator('.credits').count(), 0, 'a key held from the last stitch skips nothing')
    await go()
    await p.waitForSelector('.credits')
    await p.waitForTimeout(700)
    await go()
    await p.waitForFunction(() => game.state === 'play' && !document.querySelector('.credits'))
  })
await test(
  'touch: every toy can be picked in the busiest wave of the Lawn',
  async (p, ctx) => {
    const lawn = await (async () => {
      const s = await Sim.open(wasm)
      s.fresh(11)
      const bot = new Bot(s, 'lifeline', 11)
      let out
      bot.run(420, () => {
        if (!out && s.k.night === 28 && s.w.phase === 0) out = Buffer.from(s.keepBytes()).toString('base64')
        if (out) bot.time = 1e9
      })
      return out
    })()
    await play(p)
    await start(p)
    await load(p, lawn)
    const cdp = await ctx.newCDPSession(p)
    // Let the night run untouched until the floor is at its fullest, then hold it there.
    const peak = await p.evaluate(() => {
      const s = game.sim
      const count = () => s.foes.filter(f => f.on === 1).length
      let most = 0,
        at = 0,
        t = 0
      const from = s.saveBytes()
      for (; t < 9000 && s.w.phase < 2; t += 10) {
        s.step(10)
        if (count() > most && s.w.phase === 1) {
          most = count()
          at = t + 10
        }
      }
      s.load(from)
      s.step(at)
      game.sim.step = () => {}
      game.ui.quiet()
      return [most, count()]
    })
    await p.waitForTimeout(500)
    const team = await p.evaluate(() => [...Array(16).keys()].filter(i => game.sim.toys[i].on === 1 && game.sim.toys[i].state !== 5)),
      missed = []
    for (const i of team) {
      const [x, y] = await p.evaluate(i => {
        const t = game.sim.toys[i],
          q = game.stage.r.project(t.x, t.state === 2 ? 0.3 : 0.95, t.y)
        return [q[0] * innerWidth, q[1] * innerHeight]
      }, i)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
      await p.waitForTimeout(60)
      const got = await p.evaluate(() => {
        const t = game.sim.threads[9]
        return t.on === 1 ? t.node(0) : -1
      })
      if (got !== i) missed.push(`${i} gave ${got} at ${Math.round(x)},${Math.round(y)}`)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
      await p.waitForTimeout(40)
    }
    console.log(`     ${peak[1]} pests on the floor, ${team.length} toys, ${team.length - missed.length} picked`)
    assert(peak[1] >= 15)
    assert.deepEqual(missed, [])
  },
  { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: browser === 'chromium' },
)
await test(
  'touch: the last wings can be sewn with everybody crowded round them',
  async (p, ctx) => {
    const last = await (async () => {
      const s = await Sim.open(wasm)
      s.fresh(11)
      const bot = new Bot(s, 'lifeline', 11)
      let out
      bot.run(420, () => {
        if (!out && s.k.mode === 1 && s.w.phase === 0) out = Buffer.from(s.keepBytes()).toString('base64')
        if (out) bot.time = 1e9
      })
      return out
    })()
    await play(p)
    await start(p)
    await load(p, last)
    const cdp = await ctx.newCDPSession(p)
    // Skip to the part where he has to be sewn, and hold everyone still.
    await p.evaluate(async () => {
      const { abi } = await import(new URL('js/bindings.js', location.href).href)
      const s = game.sim
      window.poke = (o, kind, field, v, i = 0) => {
        const f = abi[kind].find(x => x[0] === field)
        if (f[1] === 'f64') s.f[o.at + f[3] + i] = v
        else s.u[(o.at + f[3] + i) * 2] = v
      }
      for (let i = 0; i < 3000 && !s.foes.some(f => f.on === 1 && f.kind === 20); i++) s.step(6)
      poke(s.w, 'World', 'stage', 2)
      s.step(300)
      s.foes.forEach(f => f.kind !== 20 && poke(f, 'Foe', 'on', 0))
      s.step = () => {}
      game.ui.quiet()
    })
    // The picture draws back when he lands; let it finish.
    await p.waitForTimeout(1500)
    const missed = []
    for (let k = 0; k < 40; k++) {
      const line = await p.evaluate(k => {
        const s = game.sim,
          w = s.w,
          G = s.foes.find(f => f.on === 1 && f.kind === 20),
          dice = (a, b) => Math.abs(Math.sin((k + 1) * (a + 3) * 78.233 + b * 12.9898) * 43758.5453) % 1,
          team = [...Array(16).keys()].filter(i => s.toys[i].on === 1)
        for (let i = 0; i < 4; i++) poke(w, 'World', 'seam_done', 0, i)
        for (const i of team) {
          poke(s.toys[i], 'Toy', 'state', 0)
          poke(s.toys[i], 'Toy', 'x', G.x - 3.4 + dice(i, 1) * 3.2)
          poke(s.toys[i], 'Toy', 'y', 2.6 + dice(i, 2) * 5.6)
        }
        const x = w.seam_x(k % 4),
          y = w.seam_y(k % 4),
          far = i => Math.hypot(s.toys[i].x - x, s.toys[i].y - y)
        team.sort((a, b) => far(a) - far(b))
        const at = (x, h, y) => {
          const q = game.stage.r.project(x, h, y)
          return { x: q[0] * innerWidth, y: q[1] * innerHeight }
        }
        return [...[team[1], team[0]].map(i => at(s.toys[i].x, 0.95, s.toys[i].y)), at(x, 1.05, y)]
      }, k)
      let was = line[0]
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...was, id: 1 }] })
      for (const to of line.slice(1)) {
        for (let i = 1; i <= 4; i++)
          await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchMove',
            touchPoints: [{ x: was.x + ((to.x - was.x) * i) / 4, y: was.y + ((to.y - was.y) * i) / 4, id: 1 }],
          })
        was = to
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await p.waitForTimeout(30)
      if (!(await p.evaluate(() => [0, 1, 2, 3].some(i => game.sim.w.seam_done(i))))) missed.push(k)
    }
    console.log(`     ${40 - missed.length} of 40 strokes closed a wing`)
    assert.deepEqual(missed, [])
  },
  { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: browser === 'chromium' },
)
await test('pad: unplugging it pauses', async p => {
  await p.addInitScript(() => {
    const P = (window.__pad = {
      id: 'p',
      index: 0,
      connected: true,
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    })
    navigator.getGamepads = () => [P.connected ? P : null]
  })
  await play(p)
  await p.evaluate(() => {
    __pad.buttons[0].pressed = true
  })
  await p.waitForFunction(() => game.state === 'play')
  await p.evaluate(() => {
    __pad.buttons[0].pressed = false
    __pad.axes[0] = 1
  })
  await p.waitForTimeout(200)
  await p.evaluate(() => {
    __pad.axes[0] = 0
    __pad.connected = false
    const e = new Event('gamepaddisconnected')
    e.gamepad = __pad
    dispatchEvent(e)
  })
  await p.waitForTimeout(200)
  assert(await p.evaluate(() => game.paused || game.ui.isOpen))
})
for (const [size, o] of [
  ['desktop', {}],
  ['phone', { viewport: { width: 390, height: 844 } }],
])
  await test(
    'axe: the game, ' + size,
    async p => {
      gather = []
      await play(p)
      await check(p, 'cover')
      await start(p)
      await load(p, mid)
      await p.waitForTimeout(900)
      await check(p, 'battle')
      for (const t of ['quilt', 'line', 'wash', 'nights', 'settings']) {
        await p.evaluate(t => game.ui.open(t), t)
        await p.waitForTimeout(250)
        await check(p, t)
      }
      await p.evaluate(() => game.ui.open('wash'))
      await p.click('[data-wash]')
      await p.waitForTimeout(1500)
      await check(p, 'washing line')
      const all = gather
      gather = null
      assert.deepEqual(all, [])
      const small = await p.evaluate(() => {
        const out = []
        for (const t of ['quilt', 'line', 'wash', 'settings']) {
          game.ui.open(t)
          for (const e of document.querySelectorAll('#panel *')) {
            if (
              e.offsetParent &&
              [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) &&
              parseFloat(getComputedStyle(e).fontSize) < 12
            )
              out.push(t + ' text ' + e.className + ' ' + getComputedStyle(e).fontSize)
            if (e.matches('button,select') && e.offsetParent) {
              const r = e.getBoundingClientRect()
              if (r.width < 43.5 || r.height < 43.5)
                out.push(
                  t + ' target ' + (e.className || e.outerHTML.slice(0, 60)) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height),
                )
            }
          }
        }
        return [...new Set(out)]
      })
      assert.deepEqual(small, [])
    },
    o,
  )
await test(
  'reduced motion: on from the first visit, with nothing swinging about',
  async p => {
    await play(p)
    await start(p)
    await load(p, mid)
    await p.waitForTimeout(900)
    const r = await p.evaluate(async () => {
      const eye = () => [...game.stage.r.view.eye],
        a = eye()
      for (let i = 0; i < 40; i++) await new Promise(requestAnimationFrame)
      const long = document
        .getAnimations()
        .filter(
          x =>
            x.effect.getComputedTiming().iterations === Infinity && x.playState === 'running' && x.effect.getComputedTiming().duration > 50,
        )
      return {
        still: document.querySelector('#game').classList.contains('still'),
        motion: game.stage.reduced.motion,
        moved: Math.hypot(...eye().map((v, i) => v - a[i])),
        long: long.length,
      }
    })
    assert.equal(r.still, true)
    assert.equal(r.motion, true)
    assert(r.moved < 0.02, `the camera moved ${r.moved}`)
    assert.equal(r.long, 0)
  },
  { reducedMotion: 'reduce' },
)
await test('keys: arrows reach every control on every tab', async p => {
  await play(p)
  await start(p)
  await load(p, mid)
  await p.keyboard.press('KeyE')
  const out = []
  for (const tab of ['quilt', 'line', 'wash', 'nights', 'settings']) {
    for (let n = 0; n < 8 && (await p.evaluate(() => game.ui.tab)) !== tab; n++) await p.keyboard.press('BracketRight')
    const here = () => p.evaluate(() => [...document.querySelectorAll('#panel *')].indexOf(document.activeElement))
    const seen = new Set([await here()]),
      next = [...seen]
    while (next.length) {
      const from = next.shift()
      for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) {
        // Left and right change a slider or a list, so they don't leave it.
        const stays = await p.evaluate(i => {
          const e = document.querySelectorAll('#panel *')[i]
          e?.focus()
          return e?.matches('select,input[type=range]')
        }, from)
        if (stays && /Left|Right/.test(key)) continue
        await p.keyboard.press(key)
        const at = await here()
        if (at >= 0 && !seen.has(at)) {
          seen.add(at)
          next.push(at)
        }
      }
    }
    out.push(
      ...(await p.evaluate(
        ([seen, tab]) =>
          [...document.querySelectorAll('#panel *')]
            .filter((e, i) => e.matches('button:not([disabled]),input,select,a,textarea') && e.offsetParent && !seen.includes(i))
            .map(e => tab + ': ' + (e.ariaLabel || e.textContent.trim() || e.outerHTML).slice(0, 40)),
        [[...seen], tab],
      )),
    )
  }
  assert.deepEqual(out, [])
})
await test('small screens: every tab can be closed, and nothing hangs over the edge', async p => {
  await play(p)
  await start(p)
  await load(p, mid)
  const out = []
  for (const [width, height] of [
    [844, 390],
    [667, 375],
    [390, 844],
    [360, 640],
    [320, 568],
  ]) {
    await p.setViewportSize({ width, height })
    for (const t of ['quilt', 'line', 'wash', 'nights', 'settings']) {
      await p.evaluate(t => game.ui.open(t), t)
      await p.waitForTimeout(120)
      out.push(
        ...(await p.evaluate(
          where =>
            [...document.querySelectorAll('#panel .tab, #panel .round, #panel .coin, #panel .btn, #panel select')]
              .filter(e => {
                const r = e.getBoundingClientRect()
                return (
                  (r.width && (r.left < -1 || r.right > innerWidth + 1)) ||
                  (e.matches('.round') && !(r.width && r.top >= 0 && r.bottom <= innerHeight))
                )
              })
              .map(e => where + ' ' + (e.textContent || e.className).trim().slice(0, 30)),
          `${width}x${height} ${t}`,
        )),
      )
    }
  }
  assert.deepEqual(out, [])
})
for (const [size, o] of [
  ['desktop', {}],
  ['phone', { viewport: { width: 390, height: 844 } }],
])
  await test(
    'axe: the front page, ' + size,
    async p => {
      // Playwright's WebKit can hang on any video at all when its media plugins are missing, so there the trailer isn't loaded.
      if (browser === 'webkit')
        await p.route(base, async r => {
          const page = await r.fetch()
          await r.fulfill({ response: page, body: (await page.text()).replace(/<source[^>]*>/g, '') })
        })
      await p.goto(base)
      await p.waitForTimeout(1200)
      await check(p, 'front page')
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll')
    },
    o,
  )
await b.close()
srv.close()
console.log(bad ? bad + ' failed' : 'all passed', 'in', browser)
process.exit(bad ? 1 : 0)
