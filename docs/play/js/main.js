// Boot, clock, saves, and the wiring between the Blood world and the page.
import { Sim } from './sim.js'
import { Renderer } from './render.js'
import { Stage } from './stage.js'
import { UI, fmt } from './ui.js'
import { Input } from './input.js'
import { Audio } from './audio.js'
import { beats, barks, TOYS, ending, pairs, cast } from './script.js'
import { posts, consts as E, patches } from './bindings.js'
const KEY = 'no-stuffing-left-behind',
  $ = s => document.querySelector(s)
const store = {
  get(k) {
    try {
      return localStorage.getItem(k)
    } catch {
      return null
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v)
      return true
    } catch {
      return false
    }
  },
  del(k) {
    try {
      localStorage.removeItem(k)
    } catch {}
  },
}
const b64 = b => {
  let s = ''
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192))
  return btoa(s)
}
const un64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0))
const sum = b => {
  let h = 2166136261
  for (const v of b) h = Math.imul(h ^ v, 16777619)
  return (h >>> 0).toString(36)
}
/** Runs of zero bytes are most of a save, so squeeze them out. */
const pack = b => {
  const o = []
  for (let i = 0; i < b.length;) {
    if (b[i]) {
      o.push(b[i++])
      continue
    }
    let n = 0
    while (i < b.length && !b[i] && n < 255) {
      n++
      i++
    }
    o.push(0, n)
  }
  return new Uint8Array(o)
}
const unpack = (b, size) => {
  const o = []
  for (let i = 0; i < b.length && o.length <= size; i++) {
    if (b[i]) o.push(b[i])
    else for (let n = b[++i] || 0; n--;) o.push(0)
  }
  return new Uint8Array(o)
}

class Game {
  constructor() {
    this.view = $('#view')
    this.posts = posts
    this.state = 'cover'
    this.paused = false
    this.acc = 0
    this.freeze = 0
    this.speed = 1
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    this.settings = {
      music: 0.7,
      effects: 0.8,
      voices: 0.9,
      mute: false,
      quality: 'auto',
      caption: 1,
      motion: calm,
      flash: calm,
      shake: calm,
      quiet: false,
    }
    try {
      Object.assign(this.settings, JSON.parse(store.get(KEY + ':settings') || '{}'))
    } catch {}
  }
  async boot() {
    const note = $('#cover-note'),
      go = $('#start')
    try {
      this.audio = new Audio(this.settings)
      this.audio.onmute = on => {
        this.ui.mute(on)
        this.apply()
      }
      const phone = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700
      this.autoTier = phone ? 'medium' : 'high'
      const q = new URLSearchParams(location.search).get('quality')
      if (q) this.settings.quality = q
      const r = new Renderer(this.view, this.settings.quality === 'auto' ? this.autoTier : this.settings.quality)
      const [sim] = await Promise.all([
        Sim.open(fetch(new URL('../game.wasm', import.meta.url))),
        r.loadModels(new URL('../assets/plush.bin.gz', import.meta.url)),
        r.loadModels(new URL('../assets/attic.bin.gz', import.meta.url)),
      ])
      this.sim = sim
      this.stage = new Stage(r, sim)
      this.ui = new UI(this)
      this.input = new Input(this)
      this.restore()
      this.ui.mute(this.settings.mute)
      this.apply()
      this.portraits()
      this.view.addEventListener('webglcontextlost', e => {
        e.preventDefault()
        this.lost = true
        this.save()
        this.ui.toast('<h2>The lamp went out</h2><p>The picture was lost. Your save is safe.</p>', 'Light it again', () =>
          location.reload(),
        )
      })
      for (let i = 0; i < 40; i++) {
        sim.step(this.sim.k.clock > 0 ? 0 : 1)
      }
      for (const _ of sim.news());
      this.stage.frame(1 / 60, 1 / 60)
      go.disabled = false
      go.textContent = sim.k.clock > 5 ? 'Back to the attic' : 'Pick up the needle'
      go.focus({ preventScroll: true })
      note.textContent = sim.k.clock > 5 ? `Night ${Math.min(30, sim.k.night + 1)}` : ''
      go.onclick = () => this.begin()
      this.t0 = performance.now()
      requestAnimationFrame(t => this.loop(t))
      window.game = this
      document.documentElement.dataset.ready = 1
    } catch (e) {
      console.error(e)
      go.textContent = "The attic won't open"
      note.textContent = String(e.message || e).slice(0, 160) + '. A recent browser with WebGL2 is needed.'
    }
  }
  begin() {
    if (this.state !== 'cover') return
    this.state = 'play'
    $('#cover').classList.add('gone')
    setTimeout(() => $('#cover').remove(), 700)
    $('#hud').hidden = false
    this.audio.start()
    this.view.focus({ preventScroll: true })
    if (this.away > 0) {
      const a = this.away
      this.away = 0
      this.paused = true
      this.ui.toast(
        `<h2>While you were out</h2><p>The army kept watch for ${this.span}, and swept up <b>${fmt(a)}</b> stuffing.</p>`,
        'Good work',
        () => {
          this.paused = this.ui.isOpen
          this.view.focus({ preventScroll: true })
        },
      )
    }
    if (this.sim.w.phase === 4) this.ui.open('wash')
    if (this.sim.w.phase === 6 || (this.sim.k.ended && !store.get(KEY + ':seen'))) this.ending()
    if (!this.sim.k.strokes) {
      this.ghost = true
      const m = this.input
      setTimeout(() => {
        if (!this.sim.k.strokes) this.ui.hint('Drag from Reggie to Corduroy, then let go.')
      }, 700)
    }
  }
  apply() {
    const s = this.settings
    store.set(KEY + ':settings', JSON.stringify(s))
    this.audio.apply()
    this.ui?.mute(s.mute)
    const st = this.stage
    if (st) {
      Object.assign(st.reduced, { motion: s.motion, flash: s.flash, shake: s.shake || s.motion })
      const want = s.quality === 'auto' ? this.autoTier : s.quality
      if (st.r.tier !== want) st.r.setTier(want)
      st.quality = { low: 0.5, medium: 0.8, high: 1 }[want]
    }
    document.documentElement.style.setProperty('--cap', s.caption || 1)
    $('#game').classList.toggle('still', s.motion)
  }
  // ---- saves
  save() {
    if (!this.sim || this.noSave) return
    const b = this.sim.saveBytes()
    const old = store.get(KEY)
    const v = JSON.stringify({ v: 1, at: Date.now(), keep: b64(pack(b)), sum: sum(b) })
    if (old && Date.now() - (this.backed || 0) > 120000) {
      this.backed = Date.now()
      store.set(KEY + ':before', old)
    }
    store.set(KEY, v)
  }
  read(text) {
    try {
      const j = JSON.parse(text),
        b = unpack(un64(j.keep), 1e5)
      if (sum(b) !== j.sum) return null
      return { b, at: +j.at || Date.now() }
    } catch {
      return null
    }
  }
  restore() {
    this.sim.fresh((Date.now() % 90000) + 1)
    let from = null
    for (const k of [KEY, KEY + ':before']) {
      const t = store.get(k)
      if (!t) continue
      const r = this.read(t)
      if (r && this.sim.load(r.b)) {
        from = r
        break
      }
    }
    if (!from) {
      if (store.get(KEY)) {
        store.set(KEY + ':broken', store.get(KEY))
        this.sim.fresh((Date.now() % 90000) + 1)
      }
      return
    }
    const s = Math.max(0, (Date.now() - from.at) / 1000)
    if (s > 90) {
      const got = this.sim.away(s)
      if (got >= 1) {
        this.away = got
        const h = s / 3600
        this.span = h >= 48 ? Math.floor(h / 24) + ' days' : h >= 1.5 ? Math.round(h) + ' hours' : Math.round(s / 60) + ' minutes'
      }
    }
  }
  exportText() {
    const b = this.sim.saveBytes()
    return `STUFFING1.${b64(pack(b))}.${sum(b)}`
  }
  importText(t) {
    const m = /^\s*STUFFING1\.([A-Za-z0-9+/=]+)\.([a-z0-9]+)\s*$/.exec(t)
    if (!m) return "That isn't a save from this game."
    let b
    try {
      b = unpack(un64(m[1]), 1e5)
    } catch {
      return 'That save is damaged.'
    }
    if (sum(b) !== m[2]) return 'That save is damaged.'
    if (!this.sim.load(b)) return "That save doesn't add up, so it wasn't loaded."
    this.ui.quiet()
    this.stage.rigs.clear()
    this.save()
    this.portraits()
    return true
  }
  wipe() {
    this.sim.fresh((Date.now() % 90000) + 1)
    for (const k of ['', ':before', ':broken', ':seen']) store.del(KEY + k)
    this.ui.quiet()
    this.stage.rigs.clear()
    this.portraits()
    this.ghost = true
    this.save()
  }
  // ---- portraits, drawn once by the same renderer
  portraits() {
    const r = this.stage.r
    r.fixed = [176, 176]
    const keep = r.view,
      q = r.dyn
    r.dyn = 1
    for (const k of [...TOYS.map((_, i) => 't' + i), 'thimble', 'f20']) this.shoot(k)
    r.fixed = null
    r.view = keep
    r.dyn = q
    r.resize(true)
  }
  portrait(i) {
    const r = this.stage.r
    r.fixed = [176, 176]
    const keep = r.view
    this.shoot('t' + i)
    r.fixed = null
    r.view = keep
    r.resize(true)
  }
  shoot(k) {
    this.stage.portraitShot(k)
    const c = (this.canvas2 ||= Object.assign(document.createElement('canvas'), { width: 176, height: 176 }))
    c.getContext('2d').drawImage(this.view, 0, 0, 176, 176)
    this.ui.portraits[k] = c.toDataURL('image/webp', 0.86)
  }
  // ---- play
  pull() {
    const t = this.sim.threads[9]
    if (t.on !== 1) return
    const n = t.n
    this.sim.act('PULL')
    this.heard()
  }
  quilt() {
    if (this.sim.act('QUILT')) this.audio.sfx('quilt')
  }
  bought(id) {
    this.audio.sfx('buy')
    this.save()
  }
  wash() {
    if (!this.sim.act('WASH')) {
      this.audio.sfx('no')
      return
    }
    this.audio.sfx('wash')
    this.ui.from = undefined
    this.ui.tab = 'wash'
    this.ui.draw()
    this.save()
    this.heard()
  }
  hung() {
    this.save()
    this.stage.rigs.clear()
  }
  heard() {
    const { sim, stage, audio, ui } = this,
      w = sim.w,
      pan = x => (x - 10) / 12
    for (const e of sim.news()) {
      const { kind, x, y, a, b } = e
      stage.event(kind, x, y, a, b)
      switch (kind) {
        case E.EV_NODE:
          audio.sfx('node', { n: a, pan: pan(x) })
          break
        case E.EV_PULL:
          if (b === 0 && a > 0) {
            this.banter()
            audio.sfx('pull', { n: a, pan: pan(x) })
            this.ghost = false
            ui.hint(null)
            this.freeze = 0.035
          }
          break
        case E.EV_MEND:
          if (b < 16) {
            audio.sfx('mend', { pan: pan(x) })
            if (a >= 1) this.popAt(x, y, '+' + fmt(a))
          }
          break
        case E.EV_HIT:
          audio.sfx('hit', { pan: pan(x) })
          break
        case E.EV_HURT:
          audio.sfx('hurt', { pan: pan(x), gain: Math.min(1, 0.4 + a / 60) })
          break
        case E.EV_KILL:
          audio.sfx('kill', { pan: pan(x) })
          if (b >= 16) {
            audio.sfx('burst')
            this.freeze = 0.12
          }
          break
        case E.EV_FLOP:
          audio.sfx('flop', { pan: pan(x) })
          this.freeze = 0.06
          break
        case E.EV_REVIVE:
          audio.sfx('squeak', { pan: pan(x) })
          break
        case E.EV_SNAP:
          audio.sfx('snap', { pan: pan(x) })
          if (Math.random() < 0.3) ui.bark('thimble', 3, barks.thimble[3])
          break
        case E.EV_SHAPE:
          audio.sfx('shape', { n: b, pan: pan(x) })
          this.popAt(x, y, ['', 'Line!', 'Tent!', 'Spin!', 'Bow!', 'Star!', 'Nobody left out!', 'Tied itself back!'][b] || '', 'big')
          if (b > 1 && b < 6 && Math.random() < 0.3) ui.bark('thimble', 4, barks.thimble[4])
          break
        case E.EV_TIMELY:
          if (a === 0) {
            audio.sfx('timely', { pan: pan(x) })
            this.popAt(x, y, 'In time!', 'big')
            this.freeze = 0.11
            ui.bark('thimble', 2, barks.thimble[2])
          }
          break
        case E.EV_BURST:
          audio.sfx('burst', { pan: pan(x) })
          break
        case E.EV_STOMP:
          audio.sfx('thump', { pan: pan(x), gain: b >= 100 ? 1 : 0.6 })
          break
        case E.EV_WARN:
          audio.sfx('warn', { pan: pan(x) })
          break
        case E.EV_BUTTON:
          audio.sfx(b === 1 ? 'button' : 'coin')
          break
        case E.EV_JOIN:
          audio.sfx('join')
          this.portraitLater = b
          ui.toastLine(`${TOYS[b]} joins the army`)
          break
        case E.EV_SPLASH:
          audio.sfx('splash', { pan: pan(x) })
          break
        case E.EV_GUST:
          audio.sfx(a > 0 ? 'gust' : 'vacuum')
          break
        case E.EV_BLOCK:
          if (b === 1) audio.sfx('no')
          else if (b === 0) audio.sfx('block', { pan: pan(x) })
          else if (b === 5) {
            this.popAt(x, y, 'Not today!', 'big')
            audio.sfx('squeak', { pan: pan(x) })
            audio.sfx('block', { pan: pan(x) })
          } else if (b === 4) {
            this.popAt(w.tx, w.ty, a > 1 && w.stage === 3 ? `${a} toys left out` : 'Start from a friend', 'bad')
            audio.sfx('no')
          }
          break
        case E.EV_TREADLE:
          audio.sfx('treadle')
          break
        case E.EV_TEAR:
          audio.sfx('tear', { pan: pan(x) })
          break
        case E.EV_SWALLOW:
          audio.sfx('gust')
          audio.sfx('flop')
          break
        case E.EV_SEWN:
          audio.sfx('pull', { n: 3 })
          break
        case E.EV_GIVE:
          audio.sfx('node', { n: 4 + (b % 5) })
          break
        case E.EV_WIN:
          audio.sfx('win')
          this.save()
          break
        case E.EV_LOSE:
          audio.sfx('lose')
          ui.lost(a)
          break
        case E.EV_WAVE:
          if (b === 0) ui.log = null
          break
        case E.EV_BOSS:
          audio.sfx(b === 19 && a === 0 ? 'vacuum' : 'boss')
          break
        case E.EV_FORT:
          audio.sfx('thump')
          break
        case E.EV_QUILT:
          if (a > 0) audio.sfx('quilt')
          break
        case E.EV_SCAR:
          if (b < 16) ui.bark(TOYS[b], 1, barks[TOYS[b]][1])
          break
        case E.EV_BARK:
          {
            const who = TOYS[b]
            if (who) ui.bark(who, a, barks[who][a])
          }
          break
        case E.EV_BEAT:
          this.told(b)
          break
      }
    }
  }
  /** Two toys who have something to say to each other, the first time they share a thread. */
  banter() {
    const { sim, ui } = this
    if (ui.cur || ui.queue.length || sim.k.mode === 1) return
    const on = []
    for (let q = 0; q < 9; q++) {
      const t = sim.threads[q]
      if (t.on === 2 && t.owner === 0) on.push(Array.from({ length: t.n }, (_, j) => t.node(j)))
    }
    this.met ??= new Set(JSON.parse(store.get(KEY + ':met') || '[]'))
    for (let n = 0; n < pairs.length; n++) {
      if (this.met.has(n)) continue
      const [p, q] = pairs[n].map(l => TOYS.indexOf(l[0]))
      if (on.some(l => l.includes(p) && l.includes(q)) && Math.random() < 0.35) {
        this.met.add(n)
        store.set(KEY + ':met', JSON.stringify([...this.met]))
        pairs[n].forEach(([w, t], i) => ui.say(w, t, { voice: `pair-${n}-${i}` }))
        return
      }
    }
  }
  told(id) {
    const L = beats[id]
    if (L) L.forEach(([who, text], i) => this.ui.say(who, text, { voice: `beat-${id}-${i}` }))
    if ((id > 49 && id < 57) || (id < 30 && [2, 4, 8, 12, 13, 15, 18, 20, 24, 26, 28].includes(id)))
      setTimeout(() => this.ui.learn(id), 900)
  }
  popAt(x, y, text, cls) {
    if (!text) return
    const p = this.stage.r.project(x, 2.4, y)
    this.ui.pop(p[0] * this.view.clientWidth, p[1] * this.view.clientHeight, text, cls)
  }
  mood() {
    const { sim } = this,
      w = sim.w,
      k = sim.k
    if (this.state === 'ending') return 'ending'
    if (w.phase === 4) return 'wash'
    if (k.mode === 1) return w.stage < 1 ? 'general' : w.stage < 4 ? 'mending' : 'mending'
    const b = w.boss < 48 && sim.foes[w.boss].on === 1
    if (b) return 'boss'
    return ['dusk', 'rain', 'wind', 'machine', 'deep'][Math.min(4, (k.night / 6) | 0)]
  }
  loop(now) {
    requestAnimationFrame(t => this.loop(t))
    if (this.lost) return
    let dt = Math.min(0.1, Math.max(0, (now - this.t0) / 1000))
    this.t0 = now
    if (document.hidden) return
    this.input.poll(dt)
    const { sim, stage, ui } = this
    let sdt = dt
    if (this.state === 'play' && !this.paused) {
      if (this.freeze > 0) {
        this.freeze -= dt
        sdt = dt * 0.05
      } else {
        this.acc = Math.min(this.acc + dt * this.speed, 0.12)
        let n = 0
        while (this.acc >= 1 / 60 && n < 6) {
          sim.step(1)
          this.acc -= 1 / 60
          n++
        }
        this.heard()
      }
    } else if (this.state === 'play') sdt = 0
    if (this.state === 'play') {
      ui.tick(dt)
      if (sim.w.phase === 5 && !ui.isOpen) ui.offer()
      if (sim.w.phase === 6 && this.state === 'play') this.ending()
    }
    this.saveT = (this.saveT || 0) + dt
    if (this.saveT > 10 && this.state === 'play') {
      this.saveT = 0
      this.save()
      this.audio.score(this.mood())
    }
    if ((this.moodT = (this.moodT || 0) + dt) > 1) {
      this.moodT = 0
      this.audio.score(this.mood())
    }
    if (this.portraitLater !== undefined) {
      this.portrait(this.portraitLater)
      this.portraitLater = undefined
    }
    stage.wires = sim.stat(18, E.LEARN_WIRE) > 0 && sim.k.mode !== 1
    stage.ghost = this.ghost && this.state === 'play'
    const slow = sim.w.slow
    if (this.state === 'ending') this.endTick(dt)
    stage.frame(dt, sdt * (sim.w.phase === 4 ? 1 : slow), {
      dim: this.paused && sim.w.phase !== 4,
      wash: sim.w.phase === 4,
      cover: this.state === 'cover',
      film: this.film,
      scene: this.state === 'ending' ? this.scene : null,
      ...(this.camera || {}),
    })
    this.adapt(dt)
  }
  /** Drop to a lighter picture if frames are slow for a few seconds. */
  adapt(dt) {
    if (this.settings.quality !== 'auto' || this.state === 'cover') return
    this.ft = (this.ft ?? 1 / 60) * 0.97 + dt * 0.03
    this.ftn = (this.ftn || 0) + dt
    if (this.ftn < 4) return
    const r = this.stage.r
    if (this.ft > 1 / 42) {
      this.ftn = 0
      if ((r.dyn || 1) > 0.72) {
        r.dyn = (r.dyn || 1) * 0.85
      } else if (r.tier !== 'low') {
        r.dyn = 1
        this.autoTier = r.tier === 'high' ? 'medium' : 'low'
        this.apply()
      }
      this.ft = 1 / 60
    }
  }
  // ---- the morning after
  ending() {
    if (this.state === 'ending') return
    const { ui, sim } = this
    ui.quiet()
    $('#panel').hidden = true
    ui.isOpen = false
    this.paused = false
    $('#game').classList.remove('menu')
    $('#hud').hidden = true
    this.save()
    this.input.cancel()
    this.state = 'ending'
    this.audio.score('ending')
    // The toy that has been mended most.
    let pick = 0,
      top = -1
    const k = sim.k
    for (let i = 0; i < 16; i++)
      if (k.owned(i)) {
        let e = 0
        for (let j = 0; j < 5; j++) if (k.emb(i * 5 + j)) e++
        const v = e * 60 + k.scars_all(i) * 6 + k.mends(i) + (i === 0 ? 1 : 0)
        if (v > top) {
          top = v
          pick = i
        }
      }
    this.scene = { shot: 0, t: 0, first: true, pick }
    this.endAt = -1
    this.endWait = 2.4
    this.endFrom = performance.now()
    const f = (this.fade ||= Object.assign(document.createElement('div'), { id: 'fade' })),
      t = (this.endSay ||= Object.assign(document.createElement('div'), { id: 'endsay' })),
      b = (this.skip ||= Object.assign(document.createElement('button'), { id: 'skip', className: 'btn quiet', textContent: 'Skip' }))
    t.setAttribute('aria-live', 'polite')
    t.textContent = ''
    $('#game').append(f, t, b)
    f.style.transition = 'none'
    f.style.opacity = 1
    requestAnimationFrame(() => {
      f.style.transition = ''
      f.style.opacity = 0
    })
    b.textContent = 'Skip'
    b.onclick = () => (this.endAt < ending.length ? this.credits() : this.home())
    b.focus({ preventScroll: true })
    ui.hold = b.parentNode && { querySelectorAll: () => [b] }
  }
  /** Skip to the credits, or home from them. A key still held from the last stitch doesn't count. */
  onward() {
    if (performance.now() - this.endFrom < 1500) return
    this.endFrom = performance.now()
    this.skip.click()
  }
  endTick(dt) {
    const S = this.scene
    S.t += dt
    if (S.t > 0.1) S.first = false
    this.endWait -= dt
    if (this.endWait > 0 || this.endAt >= ending.length) return
    const n = ++this.endAt
    if (n >= ending.length) {
      this.credits()
      return
    }
    const [who, text] = ending[n],
      go = () => {
        const d = this.audio.voice('end-' + n, false, who, text) || 0,
          c = cast[who]
        this.audio.duck(true)
        this.endSay.style.opacity = 0
        setTimeout(() => {
          this.endSay.innerHTML = (c.name ? `<b style="color:${c.colour}">${c.name}</b>` : '') + text.replace(/&/g, '&amp;')
          this.endSay.style.opacity = 1
        }, 260)
        this.endWait = Math.max(d + 1.5, 2.2 + text.length * 0.062)
      }
    const shot = n < 3 ? 0 : n === 3 ? 1 : n < 7 ? 2 : 3
    if (shot !== S.shot) {
      this.fade.style.opacity = shot === 2 ? 0 : 1
      this.endWait = 9
      this.endSay.style.opacity = 0
      setTimeout(
        () => {
          if (this.state !== 'ending' || this.scene !== S) return
          S.shot = shot
          S.t = 0
          this.fade.style.opacity = 0
          go()
        },
        shot === 2 ? 250 : 1100,
      )
    } else go()
  }
  credits() {
    this.endAt = 99
    this.audio.duck(false)
    this.endSay.style.opacity = 0
    this.fade.style.opacity = 1
    const S = this.scene
    setTimeout(() => {
      if (this.scene !== S) return
      S.shot = 4
      S.t = 0
      this.fade.style.opacity = 0
      const c = (this.roll = document.createElement('div'))
      c.className = 'credits'
      const k = this.sim.k,
        h = Math.floor(k.clock / 3600),
        m = Math.floor(k.clock / 60) % 60
      c.innerHTML = `<div><h2>No Stuffing Left Behind</h2><p>They did the fighting. You did the sewing.</p><h2>${Math.round(k.strokes).toLocaleString('en')}</h2><p>threads pulled tight, over ${h ? h + (h > 1 ? ' hours' : ' hour') + ' and ' : ''}${m} minutes</p><h2>The army</h2>${TOYS.map((id, i) => (k.owned(i) ? `<p>${cast[id].name}, mended ${Math.round(k.mends(i))} times</p>` : '')).join('')}<h2>With</h2><p>Thimble, who never put the needle down</p><h2>Made by</h2><p>nearbycoder, with Claude</p><p>Rules written in Blood</p><h2>Pictures, sound and voices</h2><p>Models, light and cloth made in code</p><p>Music, sound effects and voices generated with OpenAI Sound</p><p>The voices of the General, Gerald and Flutterby generated with ElevenLabs</p><p>Concept art generated with OpenAI ImageGen</p><p>Lettering: Averia Serif Libre by Dan Sayers</p><h2>For anyone who was ever left in a box</h2><p>You were very easy to find.</p></div>`
      $('#game').append(c)
      this.skip.textContent = 'Back to the attic'
      c.firstChild.addEventListener('animationend', () => this.home())
    }, 1000)
  }
  home() {
    if (this.state !== 'ending') return
    store.set(KEY + ':seen', '1')
    this.fade.style.opacity = 1
    const S = this.scene
    this.scene = { ...S }
    setTimeout(() => {
      this.roll?.remove()
      this.endSay.remove()
      this.skip.remove()
      this.ui.hold = null
      this.state = 'play'
      $('#hud').hidden = false
      this.fade.style.opacity = 0
      if (this.sim.w.phase === 6) this.sim.act('NIGHT', 29)
      this.stage.rigs.clear()
      this.portraits()
      this.audio.score(this.mood())
      this.save()
      this.view.focus({ preventScroll: true })
      this.ui.say('thimble', "Well. That's everyone.")
      this.ui.open('nights')
    }, 1000)
  }
}
const game = new Game()
game.boot()
addEventListener('visibilitychange', () => {
  if (document.hidden && game.state !== 'cover') game.save()
})
addEventListener('pagehide', () => {
  if (game.state !== 'cover') game.save()
})
