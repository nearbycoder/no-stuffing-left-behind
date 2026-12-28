// Four ways to hold a needle: finger, mouse, keyboard, gamepad.
import { kinds, consts } from './bindings.js'
const NONE = 999
export class Input {
  constructor(game) {
    this.g = game
    this.down = false
    this.id = null
    this.keys = new Set()
    this.pad = null
    this.held = false
    this.mode = 'pointer'
    this.stick = 0
    this.latch = false
    this.pressed = 0
    const v = game.view
    v.addEventListener('pointerdown', e => {
      if (e.button > 0 && e.pointerType === 'mouse') {
        this.cancel()
        return
      }
      if (this.id !== null) return
      this.id = e.pointerId
      v.setPointerCapture?.(e.pointerId)
      this.set('pointer', e.pointerType)
      this.down = true
      this.at(e, 0)
      e.preventDefault()
    })
    v.addEventListener('pointermove', e => {
      this.touch = e.pointerType !== 'mouse'
      if (this.id !== null && e.pointerId !== this.id) return
      if (this.mode !== 'pointer' && Math.abs(e.movementX) + Math.abs(e.movementY) < 3) return
      this.set('pointer', e.pointerType)
      const L = e.getCoalescedEvents?.() || []
      for (const q of L.length ? L : [e]) this.at(q, 1)
    })
    const up = e => {
      if (e.pointerId !== this.id) return
      this.id = null
      if (!this.down) return
      this.down = false
      this.g.pull()
    }
    v.addEventListener('pointerup', up)
    v.addEventListener('pointercancel', e => {
      if (e.pointerId === this.id) {
        this.id = null
        this.down = false
        this.cancel()
      }
    })
    v.addEventListener('contextmenu', e => e.preventDefault())
    this.taps()
    addEventListener('keydown', e => this.key(e, true))
    addEventListener('keyup', e => this.key(e, false))
    addEventListener('blur', () => {
      this.keys.clear()
      if (this.held) {
        this.held = false
        this.cancel()
      }
    })
    addEventListener('gamepadconnected', e => {
      this.pad = e.gamepad.index
      this.g.ui.toastLine('Gamepad connected')
    })
    addEventListener('gamepaddisconnected', e => {
      if (e.gamepad.index !== this.pad) return
      this.pad = null
      if (this.mode === 'pad') {
        this.cancel()
        this.g.ui.open('settings', "Gamepad disconnected. Everything has stopped until you're ready.")
      }
    })
  }
  set(m, kind) {
    if (this.mode !== m) {
      this.mode = m
      this.g.stage.keys = m !== 'pointer'
    }
    this.touch = kind === 'touch' || kind === 'pen' ? true : kind ? false : this.touch
  }
  cancel() {
    this.down = false
    this.latch = false
    this.held = false
    this.g.sim.act('DROP')
  }
  /** The toy (or post, or seam) under a screen point: judged on the screen, not the floor. */
  under(px, py, slack) {
    const { sim, stage } = this.g,
      r = stage.r,
      W = this.g.view.clientWidth,
      H = this.g.view.clientHeight
    let best = null,
      low = 1e9
    const drawing = sim.threads[9].on === 1,
      w = sim.w,
      T = sim.threads[9],
      held = new Set()
    if (drawing) for (let i = 0; i < T.n; i++) held.add(T.node(i))
    // In a crowd, a toy already on the thread mustn't hide the one behind it
    // (unless it is the first, to close a loop), and a wing waits for two friends.
    let friends = 0
    for (const n of held) if (n < 16) friends++
    const later = node =>
      held.has(node) ? (T.n > 2 && node === T.node(0) ? 0 : 1) : node >= 128 && node < 133 && friends < 2 ? 0.5 : 0
    const test = (node, x, y, h, size) => {
      const a = r.project(x, h * 0.25, y),
        b = r.project(x, h, y),
        q = r.project(x + size, h * 0.5, y),
        rad = Math.max(20, Math.abs(q[0] - (a[0] + b[0]) / 2) * W) + slack
      const ax = a[0] * W,
        ay = a[1] * H,
        bx = b[0] * W,
        by = b[1] * H,
        dx = bx - ax,
        dy = by - ay,
        t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))),
        d = Math.hypot(px - ax - dx * t, py - ay - dy * t)
      const score = d / rad + later(node)
      if (d < rad && score < low) {
        low = score
        best = { node, x, y }
      }
    }
    if (w.big === 1) test(consts.N_BIG, w.big_x, w.big_y, 4, 1.6)
    for (let i = 0; i < 16; i++) {
      const t = sim.toys[i]
      if (t.on === 1 && t.state !== 5) test(i, t.x, t.y, t.state === 2 ? 0.6 : 1.9, kinds[i].r * 1.1)
    }
    if (sim.stat(18, consts.LEARN_WIRE) && w.stage < 2) this.g.posts.forEach(([x, y], i) => test(32 + i, x, y, 1.3, 0.5))
    if (w.stage >= 2 && drawing)
      for (let i = 0; i < 5; i++)
        if (!w.seam_done(i) && (i < 4 || w.stage === 3)) {
          const x = w.seam_x(i),
            z = w.seam_y(i)
          test(128 + i, x, z, 2.1, 0.85)
        }
    if (drawing && sim.stat(18, consts.LEARN_FOE) && w.stage < 2)
      for (let i = 0; i < 48; i++) {
        const f = sim.foes[i]
        if (f.on === 1 && f.kind < 16 && f.state !== 6) test(64 + i, f.x, f.y, 0.9 + f.z, f.r)
      }
    return best
  }
  at(e, stage) {
    const g = this.g,
      b = g.view.getBoundingClientRect(),
      px = e.clientX - b.left,
      py = e.clientY - b.top
    this.px = px
    this.py = py
    const p = g.stage.r.pick(px / b.width, py / b.height, 0.8),
      slack = e.pointerType === 'touch' ? 16 : 4,
      hit = this.under(px, py, slack)
    g.stage.hover = hit ? hit.node : NONE
    g.stage.pointer = [px, py]
    g.stage.free = p
    if (!this.down || g.paused) return
    const sim = g.sim,
      drawing = sim.threads[9].on === 1,
      x = hit ? hit.x : p[0],
      y = hit ? hit.y : p[1]
    if (stage === 0 || !drawing) {
      if (hit) sim.point(x, y, 0.2, 0)
      this.last = null
    } else {
      // A fast flick mustn't jump over anybody.
      const L = this.last
      if (L && !hit) {
        const n = Math.min(6, (Math.hypot(px - L[0], py - L[1]) / 26) | 0)
        for (let i = 1; i < n; i++) {
          const h = this.under(L[0] + ((px - L[0]) * i) / n, L[1] + ((py - L[1]) * i) / n, slack * 0.5)
          if (h) sim.point(h.x, h.y, 0.05, 1)
        }
      }
      sim.point(x, y, hit ? 0.1 : 0, 1)
    }
    this.last = [px, py]
  }
  /** Some browsers swallow the click of a tap made straight after a stroke, so a lifted finger presses the button if no click follows. */
  taps() {
    let tap = null,
      seen = 0,
      made = null
    addEventListener(
      'pointerdown',
      e => {
        made = null
        const b = e.pointerType === 'touch' && e.target.closest?.('button')
        tap = b ? { b, x: e.clientX, y: e.clientY } : null
      },
      true,
    )
    addEventListener(
      'pointercancel',
      () => {
        tap = null
      },
      true,
    )
    addEventListener(
      'click',
      e => {
        if (e.isTrusted) {
          seen = performance.now()
          if (made && seen - made.at < 500 && made.b === e.target.closest?.('button')) {
            e.stopPropagation()
            e.preventDefault()
            made = null
          }
        }
      },
      true,
    )
    addEventListener(
      'pointerup',
      e => {
        const t = tap,
          up = performance.now()
        tap = null
        if (!t || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 18) return
        setTimeout(() => {
          if (seen < up && t.b.isConnected && !t.b.disabled) {
            made = { b: t.b, at: performance.now() }
            t.b.click()
          }
        }, 70)
      },
      true,
    )
  }
  key(e, on) {
    const g = this.g,
      k = e.code,
      map = {
        ArrowLeft: [-1, 0],
        KeyA: [-1, 0],
        ArrowRight: [1, 0],
        KeyD: [1, 0],
        ArrowUp: [0, -1],
        KeyW: [0, -1],
        ArrowDown: [0, 1],
        KeyS: [0, 1],
      }
    // Up and down leave a slider or a list; left and right change it.
    const t = e.target,
      slide =
        (/^(Arrow|Bracket)/.test(k) && t.matches?.('input[type=range],input[type=checkbox],select')) ||
        (/^Arrow/.test(k) && t.matches?.('textarea') && !t.value)
    if (t.matches?.('input,select,textarea') && k !== 'Escape' && !slide) return
    if (!on) {
      this.keys.delete(k)
      if (k === 'Space' && this.held) this.release()
      // Some browsers click a focused button when Space comes up.
      if (k === 'Space' && g.state === 'ending') e.preventDefault()
      return
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (g.state === 'cover') return
    if (g.state === 'ending') {
      if (k === 'KeyM') g.audio.toggle()
      else if ((k === 'Enter' || k === 'Space' || k === 'Escape') && !e.repeat) g.onward()
      else return
      e.preventDefault()
      return
    }
    if (k === 'KeyM') {
      g.audio.toggle()
      return
    }
    if (g.ui.isOpen) {
      if (map[k] && k.startsWith('Arrow')) {
        g.ui.move(...map[k])
        e.preventDefault()
      } else if (k === 'Escape' || k === 'KeyE') {
        g.ui.close()
        e.preventDefault()
      } else if (k === 'BracketLeft' || k === 'BracketRight') g.ui.shift(k === 'BracketLeft' ? -1 : 1)
      return
    }
    if (map[k]) {
      this.set('keys')
      this.g.ui.device('keys')
      if (!e.repeat || performance.now() - (this.rep || 0) > 170) {
        this.rep = performance.now()
        this.hop(...map[k])
      }
      e.preventDefault()
    } else if (k === 'Space' || k === 'Enter') {
      if (e.target !== g.view && e.target.closest?.('button')) return
      e.preventDefault()
      if (e.repeat) return
      this.set('keys')
      if (this.latch) {
        this.latch = false
        g.pull()
      } else if (k === 'Space') this.press()
    } else if (k === 'Escape' || k === 'KeyP') {
      if (g.sim.threads[9].on === 1 && k === 'Escape') this.cancel()
      else g.ui.open('settings')
    } else if (k === 'KeyE') g.ui.open('quilt')
    else if (k === 'KeyB') g.ui.buyNext()
    else if (k === 'KeyQ') g.quilt()
    else if (k === 'KeyL') g.ui.open('line')
  }
  /** Screen directions become floor directions; tall screens look down the attic. */
  hop(dx, dy) {
    const g = this.g
    if (g.paused) return
    const p = g.stage.portrait()
    const n = p ? g.sim.hop(dy, -dx) : g.sim.hop(dx, dy)
    g.stage.hover = n
    g.audio.sfx('tick')
  }
  press() {
    this.held = true
    this.pressed = performance.now()
    const g = this.g
    g.sim.act('BEGIN', 1000)
    this.hops = g.sim.threads[9].n
  }
  release() {
    this.held = false
    const g = this.g,
      t = g.sim.threads[9]
    if (t.on !== 1) return
    if (performance.now() - this.pressed < 240 && t.n <= this.hops) {
      this.latch = true
      return
    }
    g.pull()
  }
  poll(dt) {
    if (this.mode !== 'pointer') {
      const s = this.g.sim
      this.g.stage.hover = s.w.cursor
    }
    const pads = navigator.getGamepads?.() || []
    let p = this.pad !== null ? pads[this.pad] : null
    if (!p) {
      p = [...pads].find(q => q && q.connected)
      if (p) this.pad = p.index
    }
    if (!p) return
    const was = this.was || [],
      now = p.buttons.map(b => b.pressed),
      hit = i => now[i] && !was[i],
      g = this.g
    let x = p.axes[0] || 0,
      y = p.axes[1] || 0
    if (now[14]) x = -1
    if (now[15]) x = 1
    if (now[12]) y = -1
    if (now[13]) y = 1
    const m = Math.hypot(x, y)
    this.stick -= dt
    const go = m > 0.55 && (this.stick <= 0 || !this.tilt)
    if (go) this.stick = this.tilt ? 0.16 : 0.32
    this.tilt = m > 0.55
    if (go || now.some((b, i) => b && !was[i])) {
      this.set('pad')
      g.ui.device('pad')
    }
    if (g.state === 'cover') {
      if (hit(0) || hit(9)) document.getElementById('start').click()
    } else if (g.state === 'ending') {
      if (hit(0) || hit(1) || hit(9)) g.onward()
    } else if (g.ui.isOpen) {
      if (go) Math.abs(x) > Math.abs(y) ? g.ui.move(Math.sign(x), 0) : g.ui.move(0, Math.sign(y))
      if (hit(0)) document.activeElement?.click?.()
      if (hit(1) || hit(9)) g.ui.close()
      if (hit(4)) g.ui.shift(-1)
      if (hit(5)) g.ui.shift(1)
      const r = p.axes[3] || 0
      if (Math.abs(r) > 0.3) g.ui.scroll(r * dt * 900)
    } else {
      if (go) this.hop(x, y)
      if (hit(0)) {
        if (this.latch) {
          this.latch = false
          g.pull()
        } else this.press()
      }
      if (was[0] && !now[0] && this.held) this.release()
      if (hit(1)) this.cancel()
      if (hit(2)) g.quilt()
      if (hit(3)) g.ui.buyNext()
      if (hit(9)) g.ui.open('settings')
      if (hit(8) || hit(5)) g.ui.open('quilt')
    }
    this.was = now
  }
}
