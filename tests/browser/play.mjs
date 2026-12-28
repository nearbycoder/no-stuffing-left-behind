// Plays the real page through one kind of input, from the first screen to the
// credits. Only mouse, touch, key and pad events touch the game; the clock runs
// fast between strokes so a campaign takes minutes.
//   PLAYWRIGHT=/path/with/node_modules node tests/browser/play.mjs mouse|touch|keys|pad [browser] [minutes] [save file]
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { readFile, writeFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import path from 'node:path'
const need = createRequire(path.resolve(process.env.PLAYWRIGHT || '.', 'x.js')),
  pw = need('playwright')
const [how = 'mouse', browser = 'chromium', limit = '40', saveFile] = process.argv.slice(2),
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
  '.webp': 'image/webp',
}
const srv = createServer(async (q, r) => {
  try {
    let p = path.join(root, decodeURIComponent(q.url.split('?')[0]))
    if (p.endsWith('/')) p += 'index.html'
    const d = await readFile(p)
    r.writeHead(200, { 'content-type': mime[path.extname(p)] || 'application/octet-stream' })
    r.end(d)
  } catch {
    r.writeHead(404)
    r.end()
  }
})
await new Promise(k => srv.listen(0, '127.0.0.1', k))
const touch = how === 'touch',
  b = await pw[browser].launch(
    browser === 'chromium'
      ? { args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }
      : process.env.BROWSER_PATH
        ? { executablePath: process.env.BROWSER_PATH }
        : {},
  )
const ctx = await b.newContext({
    viewport: touch ? { width: 390, height: 844 } : { width: 960, height: 540 },
    hasTouch: touch,
    isMobile: touch && browser === 'chromium',
  }),
  page = await ctx.newPage(),
  errors = []
page.on('pageerror', e => errors.push(e.message))
page.on('console', m => {
  if (m.type() === 'error') errors.push(m.text())
})
if (how === 'pad')
  await page.addInitScript(() => {
    const P = (window.__pad = {
      id: 'Test pad',
      index: 0,
      connected: true,
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    })
    navigator.getGamepads = () => [P.connected ? P : null, null, null, null]
  })
const sleep = t => page.waitForTimeout(t),
  frame = (n = 1) =>
    page.evaluate(
      n =>
        new Promise(k => {
          const f = () => (n-- > 0 ? requestAnimationFrame(f) : k())
          f()
        }),
      n,
    )
const cdp = touch && browser === 'chromium' ? await ctx.newCDPSession(page) : null
const did = { strokes: 0, hops: 0, missed: 0, bought: 0, menus: 0, lostFocus: 0, washes: 0, losses: 0 }
const dirKey = { '-1,0': 'ArrowLeft', '1,0': 'ArrowRight', '0,-1': 'ArrowUp', '0,1': 'ArrowDown' }
const pad = {
  async push(i) {
    await page.evaluate(i => {
      __pad.buttons[i].pressed = true
    }, i)
    await frame(2)
  },
  async lift(i) {
    await page.evaluate(i => {
      __pad.buttons[i].pressed = false
    }, i)
    await frame(2)
  },
  async tap(i) {
    await this.push(i)
    await this.lift(i)
  },
  async tilt(x, y) {
    await page.evaluate(
      ([x, y]) => {
        __pad.axes[0] = x
        __pad.axes[1] = y
      },
      [x, y],
    )
    await frame(2)
    await page.evaluate(() => {
      __pad.axes[0] = __pad.axes[1] = 0
    })
    await frame(2)
  },
}
const arrow = (x, y) => (how === 'pad' ? pad.tilt(x, y) : page.keyboard.press(dirKey[[x, y]]))
const key = (k, btn) => (how === 'pad' ? pad.tap(btn) : page.keyboard.press(k))
const tap = async sel => (how === 'touch' ? page.tap(sel, { timeout: 4000 }) : page.click(sel, { timeout: 4000 }))
/** Reach a control the way this player would, and press it. */
async function press(sel) {
  did.menus++
  if (how === 'mouse' || touch)
    return tap(sel).then(
      () => true,
      e => {
        errors.push('press ' + sel + ': ' + e.message.split('\n')[0])
        return false
      },
    )
  for (let n = 0; n < 60; n++) {
    const d = await page.evaluate(
      ([sel, n]) => {
        const t = document.querySelector(sel),
          a = document.activeElement
        if (!t) return null
        if (t === a) return [0, 0]
        const q = t.getBoundingClientRect(),
          r = a.getBoundingClientRect(),
          x = q.left + q.width / 2 - r.left - r.width / 2,
          y = q.top + q.height / 2 - r.top - r.height / 2
        const h = [Math.sign(x) || 1, 0],
          v = [0, Math.sign(y) || 1]
        const over = Math.abs(x) < 14,
          line = Math.abs(y) < 14
        let p =
          t.closest('.foot') && !t.closest('.foot').contains(a)
            ? v
            : over || a.type === 'range' || a.matches('select')
              ? v
              : line
                ? h
                : Math.abs(y) > Math.abs(x)
                  ? v
                  : h
        if ((!t.closest('.foot') && window.__was === a && !(over || line)) || (n % 7 === 6 && a.type !== 'range')) p = p === v ? h : v
        window.__was = a
        return p
      },
      [sel, n],
    )
    if (!d) break
    if (!d[0] && !d[1]) {
      if (how === 'pad') await pad.tap(0)
      else await page.keyboard.press('Enter')
      return true
    }
    await arrow(...d)
  }
  did.lostFocus++
  errors.push('could not reach ' + sel)
  return false
}
const open = async tab => {
  const isOpen = () => page.evaluate(() => game.ui.isOpen)
  if (!(await isOpen())) {
    if (how === 'mouse' || touch) await tap('#b-work')
    else await key('KeyE', 8)
  }
  for (let n = 0; n < 12 && !(await isOpen()); n++) await sleep(50)
  if (!(await isOpen())) {
    const w = await page.evaluate(() => ({ state: game.state, phase: game.sim.w.phase, stage: game.sim.w.stage, hold: !!game.ui.hold }))
    console.log('workbox did not open', JSON.stringify(w))
    did.shut = (did.shut || 0) + 1
    return false
  }
  if (tab !== 'quilt') {
    if (how === 'mouse' || touch) await tap(`[data-tab=${tab}]`)
    else for (let n = 0; n < 6 && (await page.evaluate(() => game.ui.tab)) !== tab; n++) await key('BracketRight', 5)
  }
  await sleep(40)
  return true
}
const close = async () => {
  if (!(await page.evaluate(() => game.ui.isOpen))) return
  if (how === 'mouse' || touch) await tap('[data-close]')
  else await key('Escape', 1)
  await sleep(40)
}
const where = n =>
  page.evaluate(n => {
    const s = game.sim,
      w = s.w,
      r = game.stage.r,
      W = innerWidth,
      H = innerHeight
    let x,
      y,
      h = 1
    if (n < 16) {
      x = s.toys[n].x
      y = s.toys[n].y
      h = s.toys[n].state === 2 ? 0.3 : 0.95
    } else if (n === 200) {
      x = w.big_x
      y = w.big_y
      h = 2
    } else if (n >= 128) {
      x = w.seam_x(n - 128)
      y = w.seam_y(n - 128)
      h = 1.05
    } else if (n >= 64) {
      x = s.foes[n - 64].x
      y = s.foes[n - 64].y
      h = 0.5
    } else [x, y] = game.posts[n - 32]
    const p = r.project(x, h, y)
    return { px: p[0] * W, py: p[1] * H, x, y, cur: w.cursor, on: s.threads[9].on, port: game.stage.portrait() }
  }, n)
/** Move the keyboard or pad cursor to a node. */
async function hop(to) {
  let last = -1,
    turn = 0
  for (let n = 0; n < 12; n++) {
    const g = await page.evaluate(to => {
      const s = game.sim,
        w = s.w,
        at = n =>
          n < 16
            ? [s.toys[n].x, s.toys[n].y]
            : n >= 128
              ? [w.seam_x(n - 128), w.seam_y(n - 128)]
              : n < 64
                ? game.posts[n - 32]
                : [w.big_x, w.big_y]
      const t = s.threads[9]
      let on = false
      if (t.on) for (let j = 0; j < t.n; j++) if (t.node(j) === to) on = true
      const c = w.cursor
      if (c === to || on) return null
      const a = c < 200 ? at(c) || [10, 5] : [w.big_x, w.big_y],
        b = at(to)
      let d = [b[0] - a[0], b[1] - a[1]]
      if (game.stage.portrait()) d = [-d[1], d[0]]
      return { c, d }
    }, to)
    if (!g) return true
    let [x, y] = g.d
    let p = Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y) || 1]
    if (g.c === last) turn++
    else turn = 0
    if (turn % 2) p = p[0] ? [0, Math.sign(y) || 1] : [Math.sign(x) || 1, 0]
    if (turn > 3) break
    last = g.c
    await arrow(...p)
    did.hops++
  }
  did.missed++
  return false
}
async function draw(nodes) {
  did.strokes++
  if (how === 'keys' || how === 'pad') {
    await hop(nodes[0])
    how === 'pad' ? await pad.push(0) : await page.keyboard.down('Space')
    for (const n of nodes.slice(1)) await hop(n)
    how === 'pad' ? await pad.lift(0) : await page.keyboard.up('Space')
    return
  }
  let i = 0,
    q = null
  for (const n of nodes) {
    const p = await where(n),
      k = 4
    if (how === 'mouse') {
      if (!i) {
        await page.mouse.move(p.px, p.py)
        await page.mouse.down()
      } else await page.mouse.move(p.px, p.py, { steps: k })
    } else if (cdp) {
      const P = (x, y) => [{ x, y, id: 1 }]
      if (!i) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: P(p.px, p.py) })
      else
        for (let j = 1; j <= k; j++)
          await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchMove',
            touchPoints: P(q.px + ((p.px - q.px) * j) / k, q.py + ((p.py - q.py) * j) / k),
          })
    }
    i++
    q = p
  }
  if (how === 'mouse') await page.mouse.up()
  else await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}
await page.goto(`http://127.0.0.1:${srv.address().port}/play/?quality=low`)
await page.waitForSelector('html[data-ready]', { timeout: 60000 })
if (saveFile)
  await page.evaluate(b => {
    game.sim.load(Uint8Array.from(atob(b), c => c.charCodeAt(0)))
    game.ui.quiet()
  }, readFileSync(saveFile).toString('base64'))
if (how === 'pad') await pad.tap(0)
else if (how === 'keys') await page.keyboard.press('Enter')
else await tap('#start')
await page.evaluate(
  fast => {
    game.settings.mute = true
    game.apply()
    window.__fast = fast
    setInterval(() => {
      const w = game.sim.w
      if (game.state === 'play' && !game.paused && w.phase < 4 && game.sim.threads[9].on !== 1 && w.stage === 0) {
        game.sim.step(__fast)
        game.heard()
      }
      if (game.ui.queue.length > 3) game.ui.queue.length = 1
    }, 16)
    // A pad is polled once a frame, so each hop takes a few. A slower clock keeps that player at a human pace.
  },
  how === 'pad' ? 5 : 12,
)
const look = () =>
  page.evaluate(() => {
    const g = game,
      s = g.sim,
      w = s.w,
      k = s.k,
      team = []
    for (let i = 0; i < 16; i++) {
      const t = s.toys[i]
      if (t.on === 1 && t.state !== 5)
        team.push({
          i,
          x: t.x,
          y: t.y,
          need: t.state === 2 ? -1 : t.hp / t.max - t.tears * 0.05,
          own: !!k.owned(i),
          ripe: s.stat(17, i) > 0,
        })
    }
    const best = g.ui.best(),
      shelf = [...Array(16).keys()].filter(i => k.owned(i) && k.slot(i) > 8)
    return {
      state: g.state,
      phase: w.phase,
      stage: w.stage,
      night: k.night,
      best: k.best,
      mode: k.mode,
      spool: w.spool,
      max: w.spool_max,
      big: w.big,
      ql: w.quilt >= 100,
      team,
      given: w.given,
      seams: [0, 1, 2, 3, 4].map(i => !!w.seam_done(i)),
      buy: best >= 0 && s.refusal(best) === 0 && k.fluff >= s.price(best),
      shelf,
      places: s.stat(8),
      room: s.stat(0, 11),
      pattern: k.pattern,
      pat: s.refusal(60),
      cross: k.cross,
      assist: k.assist,
      wash: s.stat(5),
      floss: s.stat(4),
      flossAll: k.floss_all,
      clock: k.clock,
      open: g.ui.isOpen,
      end: g.endAt,
      hold: !!g.ui.hold,
      lost: k.lost_run,
      ended: k.ended,
    }
  })
const t0 = Date.now(),
  marks = []
let top = -1,
  lastShop = 0,
  washed = 0,
  lostSeen = 0,
  done = null,
  n = 0
while (Date.now() - t0 < +limit * 60000) {
  const s = await look()
  n++
  if (process.env.SHOT && Date.now() - (globalThis.shotAt || 0) > 15000) {
    globalThis.shotAt = Date.now()
    await page.screenshot({ path: process.env.SHOT })
    console.log(JSON.stringify({ ...s, team: s.team.length }), JSON.stringify(did))
  }
  if (s.best > top) {
    top = s.best
    marks.push([top + 1, +(s.clock / 60).toFixed(1), Math.round((Date.now() - t0) / 1000)])
    if (process.env.LOUD) console.log(how, 'night', top + 1, 'at', (s.clock / 60).toFixed(1), 'min', JSON.stringify(did))
  }
  if (s.state === 'ending') {
    if (s.end >= 99) {
      await sleep(1800)
      done = await page.evaluate(() => (document.querySelector('.credits') ? 'credits' : null))
      if (how === 'mouse' || touch) await tap('#skip')
      else await key('Enter', 0)
      let home = false
      for (let q = 0; q < 24 && !home; q++) {
        await sleep(250)
        home = await page.evaluate(() => game.state === 'play' && game.sim.k.ended === 1)
      }
      if (done && home) done = 'credits, and home again'
      break
    }
    await sleep(1000)
    continue
  }
  if (s.lost !== lostSeen) {
    did.losses += Math.max(0, s.lost - lostSeen)
    lostSeen = s.lost
  }
  if (s.phase === 4) {
    did.washes++
    // Keep an heirloom or two, then spend what's left on embroidery.
    for (const sel of ['[data-keep]', '[data-e]'])
      for (let q = 0; q < 8; q++) {
        const key = sel.slice(6, -1),
          v = await page.evaluate(([sel, key]) => document.querySelector(sel + ':not([disabled])')?.dataset[key], [sel, key])
        if (v === undefined || !(await press(`[data-${key}="${v}"]`))) break
        if (key === 'keep') did.kept = (did.kept || 0) + 1
      }
    if (!(await press('[data-go]'))) await page.evaluate(() => game.ui.draw())
    await sleep(100)
    continue
  }
  if (s.phase === 6 || s.phase === 5) {
    await sleep(200)
    continue
  }
  if (s.stage > 0) {
    const L = s.team.filter(t => t.own)
    if (s.stage === 1) {
      const t = L.find(t => !((s.given >>> t.i) & 1))
      if (t) await draw([t.i])
      await sleep(120)
      continue
    }
    if (s.stage === 2) {
      const j = [0, 1, 2, 3].find(j => !s.seams[j])
      if (j !== undefined) {
        const p = await where(128 + j),
          near = [...L].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))
        await draw([near[1].i, near[0].i, 128 + j])
      }
      await sleep(500)
      continue
    }
    if (s.stage === 3) {
      const c = L.reduce((a, t) => [a[0] + t.x / L.length, a[1] + t.y / L.length], [0, 0])
      const P = await where(132),
        left = [...L]
      let at = left.sort((a, b) => Math.hypot(b.x - P.x, b.y - P.y) - Math.hypot(a.x - P.x, a.y - P.y)).shift()
      const line = [at.i]
      while (left.length) {
        left.sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))
        at = left.shift()
        line.push(at.i)
      }
      await draw([...line, 132])
      await sleep(900)
      continue
    }
    await sleep(300)
    continue
  }
  if (n - lastShop > 5) {
    lastShop = n
    for (let q = 0; q < 5 && (await look()).buy; q++) {
      if (how === 'mouse' || touch) await press('#b-next')
      else await key('KeyB', 3)
      did.bought++
    }
    if (s.shelf.length && s.places < s.room && s.mode === 0) {
      if (!(await open('line'))) continue
      if (await press(`[data-m="${s.shelf[0]}"]`)) await press('[data-join]')
      await close()
    }
    if (!s.pattern && s.best >= 6 && (await page.evaluate(() => game.sim.refusal(60) === 0))) {
      if (!(await open('quilt'))) continue
      if (await press('[data-i="60"]')) {
        if (how === 'mouse' || touch) await press('.detail .btn')
        else if (await page.evaluate(() => !game.sim.k.pattern)) await (how === 'pad' ? pad.tap(0) : page.keyboard.press('Enter'))
      }
      await close()
    }
    if (s.cross >= 3 && s.assist < 2) {
      if (!(await open('settings'))) continue
      if (how === 'mouse' || touch) await page.selectOption('[data-s=assist]', String(s.assist + 1))
      else {
        for (let q = 0; q < 40 && (await page.evaluate(() => document.activeElement?.dataset?.s !== 'assist')); q++) await arrow(0, 1)
        await arrow(1, 0)
      }
      did.gentler = await page.evaluate(() => game.sim.k.assist)
      await close()
    }
    if (s.wash && s.mode === 0 && s.clock - washed > 700 && (s.floss >= 5 + s.flossAll * 0.5 || (s.cross >= 4 && s.floss >= 4 && (did.kept || 0) < 12))) {
      washed = s.clock
      if (!(await open('wash'))) continue
      if (!(await press('[data-wash]'))) await close()
      await sleep(200)
      continue
    }
  }
  if (s.phase !== 1) {
    await sleep(60)
    continue
  }
  if (s.big) {
    if (s.spool > 6) await draw([200])
    await sleep(200)
    continue
  }
  if (s.ql) {
    if (how === 'mouse' || touch) await press('#b-quilt')
    else await key('KeyQ', 2)
    await sleep(150)
    continue
  }
  const by = [...s.team].sort((a, b) => a.need - b.need),
    ripe = by.find(t => t.ripe)
  if (!by.length || (by[0].need > 0.85 && s.spool < s.max * 0.8)) {
    await sleep(70)
    continue
  }
  const L = (ripe && n % 3 === 0 ? [ripe, ...by.filter(t => t !== ripe)] : by).slice(0, s.spool > 14 ? 3 : 2)
  if (s.spool < 4) {
    await sleep(90)
    continue
  }
  await draw(L.map(t => t.i))
  await sleep(70)
}
const fin = await look()
const out = {
  how,
  browser,
  from: saveFile ? path.basename(saveFile) : 'a new game',
  reached: done || `night ${fin.best + 1}`,
  played: +(fin.clock / 60).toFixed(1),
  took: Math.round((Date.now() - t0) / 1000),
  ...did,
  errors: [...new Set(errors)].slice(0, 8),
  marks,
}
console.log(JSON.stringify(out))
if (process.env.OUT) await writeFile(process.env.OUT, JSON.stringify(out, null, 1))
await b.close()
srv.close()
