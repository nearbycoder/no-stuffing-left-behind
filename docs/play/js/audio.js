// Sound. Plucks are made here from a simulated string, so each thread can be
// tuned to how many toys are on it; everything else is a recording.
const base = new URL('../audio/', import.meta.url)
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]
export class Audio {
  constructor(settings) {
    this.s = settings
    this.buf = new Map()
    this.ctx = null
    this.bank = {}
    this.last = {}
    this.voiceDur = {}
    this.now = null
    this.want = null
    this.duckOn = false
  }
  async start() {
    if (this.ctx) {
      this.ctx.resume?.()
      return
    }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    try {
      const c = (this.ctx = new AC({ latencyHint: 'interactive' }))
      this.out = c.createDynamicsCompressor()
      this.out.threshold.value = -14
      this.out.ratio.value = 4
      this.out.attack.value = 0.004
      this.out.release.value = 0.18
      this.master = c.createGain()
      this.out.connect(this.master)
      this.master.connect(c.destination)
      for (const n of ['music', 'effects', 'voices']) {
        this[n] = c.createGain()
        this[n].connect(this.out)
      }
      this.duckG = c.createGain()
      this.duckG.connect(this.music)
      this.room = c.createConvolver()
      this.room.buffer = this.hall(1.3, 2.6)
      const w = c.createGain()
      w.gain.value = 0.32
      this.room.connect(w)
      w.connect(this.effects)
      this.send = c.createGain()
      this.send.connect(this.effects)
      this.send.connect(this.room)
      this.apply()
      this.strings = [196, 262].map(f => this.string(f))
      document.addEventListener('visibilitychange', () => {
        document.hidden ? c.suspend() : c.resume()
      })
    } catch {
      this.ctx = null
      return
    }
    fetch(new URL('audio.json', base))
      .then(r => (r.ok ? r.json() : null))
      .then(j => {
        if (!j) return
        this.map = j
        for (const [k, v] of Object.entries(j.sfx))
          for (let i = 0; i < v.n; i++) this.load(`sfx/${k}-${i}.mp3`).then(b => b && ((this.bank[k] ||= [])[i] = b))
        this.score(this.want || 'dusk')
      })
      .catch(() => {})
  }
  load(f) {
    if (!this.buf.has(f))
      this.buf.set(
        f,
        fetch(new URL(f, base))
          .then(r => {
            if (!r.ok) throw 0
            return r.arrayBuffer()
          })
          .then(b => this.ctx.decodeAudioData(b))
          .catch(() => null),
      )
    return this.buf.get(f)
  }
  hall(t, d) {
    const c = this.ctx,
      n = (c.sampleRate * t) | 0,
      b = c.createBuffer(2, n, c.sampleRate)
    for (let k = 0; k < 2; k++) {
      const a = b.getChannelData(k)
      let lp = 0
      for (let i = 0; i < n; i++) {
        const u = i / n
        lp += (Math.random() * 2 - 1 - lp) * (0.6 - u * 0.45)
        a[i] = lp * (1 - u) ** d * 0.8
      }
    }
    return b
  }
  /** One plucked string (Karplus and Strong's recipe). */
  string(f) {
    const c = this.ctx,
      n = (c.sampleRate * 1.6) | 0,
      b = c.createBuffer(1, n, c.sampleRate),
      a = b.getChannelData(0),
      p = Math.round(c.sampleRate / f),
      r = new Float32Array(p)
    let q = 0
    for (let i = 0; i < p; i++) {
      q += (Math.random() * 2 - 1 - q) * 0.5
      r[i] = q
    }
    let i0 = 0,
      pr = 0
    for (let i = 0; i < n; i++) {
      const v = r[i0]
      const y = (v * 0.52 + pr * 0.48) * 0.9965
      pr = v
      r[i0] = y
      i0 = (i0 + 1) % p
      a[i] = v * Math.min(1, i / 30)
    }
    b.f = c.sampleRate / p
    return b
  }
  apply() {
    const s = this.s
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.master.gain.setTargetAtTime(s.mute ? 0 : 1, t, 0.03)
    this.music.gain.setTargetAtTime(s.music ** 1.5 * 0.62, t, 0.05)
    this.effects.gain.setTargetAtTime(s.effects ** 1.5 * 0.95, t, 0.05)
    this.voices.gain.setTargetAtTime(s.voices ** 1.5 * 1.15, t, 0.05)
  }
  toggle() {
    this.s.mute = !this.s.mute
    this.apply()
    this.onmute?.(this.s.mute)
  }
  play(b, { gain = 1, rate = 1, pan = 0, dry = false, at = 0, to } = {}) {
    const c = this.ctx,
      s = c.createBufferSource(),
      g = c.createGain()
    s.buffer = b
    s.playbackRate.value = rate
    g.gain.value = gain
    s.connect(g)
    let e = g
    if (pan && c.createStereoPanner) {
      const p = c.createStereoPanner()
      p.pan.value = Math.max(-0.8, Math.min(0.8, pan))
      g.connect(p)
      e = p
    }
    e.connect(to || (dry ? this.effects : this.send))
    s.start(c.currentTime + at)
    return s
  }
  pluck(n, gain = 0.5, pan = 0, at = 0) {
    if (!this.ctx || !this.strings) return
    const s = this.strings[n > 4 ? 1 : 0]
    this.play(s, { gain, pan, at, rate: (220 * 2 ** (SCALE[Math.max(0, Math.min(10, n))] / 12)) / s.f })
  }
  tone(f0, f1, t, { gain = 0.2, type = 'sine', at = 0, pan = 0 } = {}) {
    const c = this.ctx,
      o = c.createOscillator(),
      g = c.createGain(),
      T = c.currentTime + at
    o.type = type
    o.frequency.setValueAtTime(f0, T)
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), T + t)
    g.gain.setValueAtTime(0, T)
    g.gain.linearRampToValueAtTime(gain, T + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0008, T + t)
    o.connect(g)
    g.connect(this.send)
    o.start(T)
    o.stop(T + t + 0.02)
  }
  hush(t, f0, f1, gain = 0.3, at = 0) {
    const c = this.ctx,
      n = (c.sampleRate * t) | 0
    if (!this.noise) {
      const b = (this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate)),
        a = b.getChannelData(0)
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
    }
    const s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain(),
      T = c.currentTime + at
    s.buffer = this.noise
    s.loop = true
    f.type = 'bandpass'
    f.Q.value = 1.1
    f.frequency.setValueAtTime(f0, T)
    f.frequency.exponentialRampToValueAtTime(f1, T + t)
    g.gain.setValueAtTime(0, T)
    g.gain.linearRampToValueAtTime(gain, T + t * 0.2)
    g.gain.exponentialRampToValueAtTime(0.001, T + t)
    s.connect(f)
    f.connect(g)
    g.connect(this.send)
    s.start(T, Math.random() * 0.5)
    s.stop(T + t + 0.02)
  }
  /** name, and options: n (how many), pan (-1 to 1), gain. */
  sfx(name, o = {}) {
    const c = this.ctx
    if (!c || this.s.mute || c.state !== 'running') return
    const t = c.currentTime,
      gap = { hit: 0.05, hurt: 0.09, coin: 0.05, tick: 0.03, tear: 0.25, treadle: 1, vacuum: 6, thump: 0.06, kill: 0.05 }[name] ?? 0.02
    if (t - (this.last[name] || 0) < gap) return
    this.last[name] = t
    const p = o.pan || 0,
      g = o.gain ?? 1,
      R = Math.random()
    const S = (k, gain = 1, rate = 1, at = 0) => {
      const b = this.bank[k]?.filter(Boolean)
      if (!b?.length) return false
      let i = (Math.random() * b.length) | 0
      if (b.length > 1 && i === this.last['#' + k]) i = (i + 1) % b.length
      this.last['#' + k] = i
      this.play(b[i], { gain: gain * g, rate: rate * (0.95 + R * 0.1), pan: p, at })
      return true
    }
    switch (name) {
      case 'node':
        this.pluck((o.n || 1) - 1, 0.36 * g, p)
        S('stitch', 0.5)
        break
      case 'pull':
        S('zip', 0.7, 1 + Math.min(0.4, (o.n || 1) * 0.05)) || this.hush(0.22, 900, 4200, 0.22)
        for (let i = 0; i < Math.min(6, (o.n || 1) + 1); i++) this.pluck(Math.min(10, (o.n || 1) - 1 + i * 2), 0.34, p, 0.1 + i * 0.045)
        break
      case 'timely':
        S('chime', 0.8)
        this.pluck(5, 0.6, p)
        this.pluck(7, 0.5, p, 0.06)
        this.pluck(9, 0.5, p, 0.12)
        this.pluck(10, 0.6, p, 0.2)
        break
      case 'mend':
        this.pluck(5 + ((R * 3) | 0), 0.22, p)
        S('fluff', 0.4)
        break
      case 'snap':
        S('snap', 0.9) || (this.tone(900, 90, 0.16, { gain: 0.3, type: 'triangle' }), this.hush(0.1, 3000, 800, 0.3))
        break
      case 'hit':
        S('hit', 0.34, 1)
        break
      case 'hurt':
        S('soft', 0.5)
        break
      case 'thump':
        S('thump', 0.75) || this.tone(110, 40, 0.3, { gain: 0.5 })
        break
      case 'flop':
        S('flop', 0.9) || this.tone(180, 50, 0.5, { gain: 0.4 })
        break
      case 'kill':
        S('poof', 0.42)
        break
      case 'coin':
        S('button', 0.3, 1.1)
        break
      case 'button':
        S('button', 0.8)
        break
      case 'buy':
        S('stitch', 0.7)
        S('button', 0.7, 1, 0.08)
        this.pluck(4, 0.4, 0, 0.05)
        this.pluck(7, 0.4, 0, 0.13)
        break
      case 'patch':
      case 'embroider':
        S('stitch', 0.8)
        S('stitch', 0.7, 1.1, 0.12)
        this.pluck(5, 0.4, 0, 0.2)
        this.pluck(8, 0.4, 0, 0.3)
        break
      case 'ready':
        this.pluck(7, 0.22)
        this.pluck(9, 0.22, 0, 0.08)
        break
      case 'learn':
        ;[4, 5, 7, 9].forEach((n, i) => this.pluck(n, 0.4, 0, i * 0.1))
        break
      case 'join':
        ;[0, 2, 4, 5, 7, 9].forEach((n, i) => this.pluck(n, 0.45, 0, i * 0.09))
        S('squeak', 0.5)
        break
      case 'shape':
        S('zip', 0.6, 0.8)
        ;[0, 4, 7].forEach((n, i) => this.pluck(n + (o.n > 3 ? 2 : 0), 0.5, p, i * 0.04))
        break
      case 'tear':
        S('rip', 0.5)
        break
      case 'treadle':
        S('purr', 0.55)
        this.pluck(2, 0.25, p, 0.1)
        this.pluck(4, 0.25, p, 0.2)
        break
      case 'vacuum':
        S('vacuum', 0.8)
        break
      case 'burst':
        S('thump', 0.8, 0.8)
        S('poof', 0.7)
        break
      case 'warn':
        S('creak', 0.5)
        break
      case 'boss':
        S('growl', 0.9)
        break
      case 'win':
        ;[4, 5, 7, 9, 10].forEach((n, i) => this.pluck(n, 0.5, 0, i * 0.12))
        break
      case 'lose':
        ;[7, 5, 4, 2, 0].forEach((n, i) => this.pluck(n, 0.45, 0, i * 0.2))
        break
      case 'tick':
        this.tone(1500, 1100, 0.035, { gain: 0.05, type: 'triangle' })
        break
      case 'no':
        this.tone(190, 150, 0.12, { gain: 0.12, type: 'triangle' })
        break
      case 'dry':
        this.tone(300, 170, 0.16, { gain: 0.12, type: 'triangle' })
        break
      case 'open':
        S('cloth', 0.5)
        break
      case 'close':
        S('cloth', 0.4, 1.2)
        break
      case 'splash':
        S('splash', 0.5)
        break
      case 'gust':
        S('wind', 0.7)
        break
      case 'squeak':
        S('squeak', 0.35, 1.1)
        break
      case 'block':
        S('button', 0.8, 0.8)
        this.pluck(3, 0.4, p)
        break
      case 'quilt':
        S('zip', 1, 0.7)
        ;[0, 2, 4, 5, 7, 9, 10].forEach((n, i) => this.pluck(n, 0.5, 0, i * 0.07))
        S('thump', 0.9, 0.7, 0.55)
        break
      case 'wash':
        S('splash', 0.9)
        S('splash', 0.7, 0.8, 0.3)
        break
    }
  }
  voice(key, bark, who, text, read) {
    if (!key) return 0
    const d = this.map?.voice?.[key]
    if (!d) return this.murmur(who, text, read)
    if (!this.ctx || this.s.mute || this.s.voices <= 0 || this.ctx.state !== 'running') return d
    try {
      this.talk?.stop()
    } catch {}
    this.talk = null
    const id = (this.vid = (this.vid || 0) + 1)
    this.load(`voice/${key}.mp3`).then(b => {
      if (b && id === this.vid) this.talk = this.play(b, { to: this.voices, gain: bark ? 0.8 : 1 })
    })
    return d
  }
  /** Lines without a recording are played, one note a syllable, across the time the caption takes to read.
   *  Corduroy is a tight rubber band. Nell is a big slow horn. */
  murmur(who, text, read = 2) {
    if (!text || !this.ctx || !this.strings || this.s.mute || this.s.voices <= 0 || this.ctx.state !== 'running') return 0
    const horn = who === 'nell',
      words = text.split(' '),
      up = text.trim().endsWith('?')
    let at = horn ? 2 : 3,
      k = 0
    words.forEach((w, i) => {
      const syl = Math.min(3, (w.match(/[aeiouy]+/gi) || [1]).length),
        T = (i / words.length) * read,
        step = Math.min(0.17, read / words.length / syl)
      for (let q = 0; q < (horn ? 1 : syl); q++, k++) {
        at = Math.max(0, Math.min(6, at + [-1, 1, -1, 2, 0, 1, -2][(k * 5 + text.length) % 7]))
        if (i === words.length - 1) at = up ? 6 : 0
        const f = (horn ? 65.4 : 293.7) * 2 ** (SCALE[at] / 12)
        horn ? this.horn(f, Math.max(0.24, (read / words.length) * 0.95), T) : this.band(f, T + q * step)
      }
    })
    return read
  }
  /** A brass bell heard through felt. */
  horn(f, t, at) {
    const c = this.ctx,
      T = c.currentTime + 0.03 + at,
      g = c.createGain(),
      lp = c.createBiquadFilter()
    lp.type = 'lowpass'
    lp.Q.value = 1.2
    lp.frequency.setValueAtTime(f * 1.5, T)
    lp.frequency.linearRampToValueAtTime(f * 5.5, T + 0.09)
    lp.frequency.exponentialRampToValueAtTime(f * 2, T + t)
    g.gain.setValueAtTime(0, T)
    g.gain.linearRampToValueAtTime(0.34, T + 0.06)
    g.gain.setValueAtTime(0.3, T + t * 0.6)
    g.gain.exponentialRampToValueAtTime(0.001, T + t + 0.08)
    for (const [m, v] of [
      [1, 1],
      [1.004, 0.7],
      [2, 0.22],
    ]) {
      const o = c.createOscillator(),
        q = c.createGain()
      o.type = m === 2 ? 'triangle' : 'sawtooth'
      o.frequency.setValueAtTime(f * m * 0.97, T)
      o.frequency.linearRampToValueAtTime(f * m, T + 0.07)
      q.gain.value = v * 0.5
      o.connect(q)
      q.connect(lp)
      o.start(T)
      o.stop(T + t + 0.1)
    }
    lp.connect(g)
    g.connect(this.voices)
  }
  /** A rubber band on a cotton reel. */
  band(f, at) {
    const c = this.ctx,
      T = c.currentTime + 0.03 + at,
      g = c.createGain(),
      o = c.createOscillator(),
      b = c.createBiquadFilter()
    o.type = 'square'
    o.frequency.setValueAtTime(f * 1.12, T)
    o.frequency.exponentialRampToValueAtTime(f, T + 0.05)
    b.type = 'bandpass'
    b.frequency.value = f * 2.4
    b.Q.value = 1.6
    g.gain.setValueAtTime(0, T)
    g.gain.linearRampToValueAtTime(0.34, T + 0.004)
    g.gain.exponentialRampToValueAtTime(0.001, T + 0.2)
    o.connect(b)
    b.connect(g)
    g.connect(this.voices)
    o.start(T)
    o.stop(T + 0.22)
  }
  duck(on) {
    if (!this.ctx || on === this.duckOn) return
    this.duckOn = on
    this.duckG.gain.setTargetAtTime(on ? 0.5 : 1, this.ctx.currentTime, on ? 0.12 : 0.5)
  }
  /** Cross-fade to another piece. */
  score(name) {
    this.want = name
    if (!this.ctx || !this.map?.music?.[name] || this.now?.name === name) return
    const old = this.now,
      c = this.ctx,
      cur = (this.now = { name })
    this.load(`music/${name}.mp3`).then(b => {
      if (!b || this.now !== cur) return
      const t = c.currentTime
      if (old?.g) {
        old.g.gain.cancelScheduledValues(t)
        old.g.gain.setTargetAtTime(0, t, 0.9)
        setTimeout(() => {
          try {
            old.src.stop()
          } catch {}
          if (this.now?.name !== old.name) this.buf.delete(`music/${old.name}.mp3`)
        }, 5000)
      }
      const g = (cur.g = c.createGain()),
        s = (cur.src = c.createBufferSource()),
        m = this.map.music[name]
      s.buffer = b
      if (m.loop) {
        s.loop = true
        s.loopStart = m.loop[0]
        s.loopEnd = Math.min(b.duration, m.loop[1])
      }
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(m.gain ?? 1, t + 1.6)
      s.connect(g)
      g.connect(this.duckG)
      s.start()
    })
  }
}
