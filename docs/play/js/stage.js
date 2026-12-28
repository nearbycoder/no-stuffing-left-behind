// Turns the Blood world into something to look at: actors, thread, stuffing,
// warnings, weather, camera. It reads the world and never changes it.
import { Bag } from './render.js'
import { Rig, poseToy, poseFoe, poseMouse, poseBig } from './actors.js'
import { mix, clamp, ease, hex, norm } from './gl.js'
import { kinds, posts, consts } from './bindings.js'
const { sin, cos, PI, abs, hypot, max, min, random, atan2, floor, sqrt, exp } = Math
const NONE = 999,
  ROPE = 72
const rnd = (a = 1, b = 0) => b + random() * (a - b)
export const THREAD = [
  [1.0, 0.055, 0.035],
  [1.0, 0.42, 0.26],
  [1.0, 0.62, 0.16],
  [1.0, 0.1, 0.2],
]
const CLOTH = [
  '#a9713a',
  '#c9a16d',
  '#6c8a34',
  '#a83232',
  '#5b3a6e',
  '#6b4a35',
  '#8f8b88',
  '#e9e0cc',
  '#2f3f66',
  '#2f8f8f',
  '#c8622e',
  '#d9b355',
  '#5f8a3f',
  '#d9d2c4',
  '#a33a2e',
  '#c77aa4',
]
const cloth24 = CLOTH.map(h => (parseInt(h.slice(5, 7), 16) << 16) | (parseInt(h.slice(3, 5), 16) << 8) | parseInt(h.slice(1, 3), 16))
const COTTON = [0.92, 0.86, 0.76],
  DUSTC = [0.42, 0.38, 0.36],
  DAMPC = [0.2, 0.3, 0.4]
const still = new Float32Array(180)
still[0] = still[5] = still[10] = 1
const placed = (x, y, z, ry = 0, s = 1) => {
  const b = new Float32Array(180)
  b[0] = cos(ry) * s
  b[2] = sin(ry) * s
  b[5] = s
  b[8] = -sin(ry) * s
  b[10] = cos(ry) * s
  b[3] = x
  b[7] = y
  b[11] = z
  return b
}

// Chapters: evening, rain, wind, the machine, the long night, the last night, morning.
export const LIGHT = {
  dusk: {
    sunC: [1.55, 0.93, 0.5],
    rimC: [0.3, 0.44, 0.8],
    ambW: [0.17, 0.098, 0.085],
    ambC: [0.055, 0.07, 0.125],
    fog: [0.03, 0.037, 0.064],
    sky0: [0.12, 0.1, 0.24],
    sky1: [1.35, 0.45, 0.2],
    moon: 0,
    dust: 1,
    lampC: [3.6, 1.75, 0.6],
    grade: [1, 1, 1],
  },
  rain: {
    sunC: [1.12, 0.92, 0.74],
    rimC: [0.34, 0.56, 0.82],
    ambW: [0.14, 0.108, 0.1],
    ambC: [0.05, 0.088, 0.125],
    fog: [0.032, 0.052, 0.068],
    sky0: [0.05, 0.07, 0.11],
    sky1: [0.14, 0.19, 0.25],
    moon: 0,
    dust: 0.55,
    lampC: [4.2, 2.0, 0.7],
    grade: [0.95, 1.0, 1.05],
  },
  wind: {
    sunC: [1.02, 0.86, 0.82],
    rimC: [0.42, 0.58, 1.0],
    ambW: [0.13, 0.1, 0.12],
    ambC: [0.05, 0.075, 0.16],
    fog: [0.03, 0.042, 0.085],
    sky0: [0.02, 0.03, 0.09],
    sky1: [0.1, 0.14, 0.32],
    moon: 1,
    dust: 0.7,
    lampC: [4.4, 2.1, 0.7],
    grade: [0.97, 0.99, 1.06],
  },
  machine: {
    sunC: [1.35, 0.82, 0.54],
    rimC: [0.95, 0.42, 0.28],
    ambW: [0.15, 0.085, 0.085],
    ambC: [0.085, 0.05, 0.075],
    fog: [0.062, 0.034, 0.04],
    sky0: [0.02, 0.02, 0.05],
    sky1: [0.1, 0.07, 0.13],
    moon: 0.7,
    dust: 1.4,
    lampC: [4.2, 1.9, 0.6],
    grade: [1.03, 0.98, 0.97],
  },
  deep: {
    sunC: [1.02, 0.72, 0.55],
    rimC: [0.4, 0.5, 1.05],
    ambW: [0.125, 0.08, 0.095],
    ambC: [0.042, 0.052, 0.13],
    fog: [0.026, 0.03, 0.07],
    sky0: [0.012, 0.016, 0.05],
    sky1: [0.05, 0.07, 0.18],
    moon: 1,
    dust: 0.8,
    lampC: [4.8, 2.3, 0.8],
    grade: [0.98, 0.98, 1.05],
  },
  last: {
    sunC: [0.8, 0.6, 0.55],
    rimC: [0.5, 0.62, 1.15],
    ambW: [0.11, 0.075, 0.09],
    ambC: [0.045, 0.058, 0.135],
    fog: [0.032, 0.038, 0.08],
    sky0: [0.012, 0.016, 0.05],
    sky1: [0.06, 0.07, 0.17],
    moon: 0.6,
    dust: 0.7,
    lampC: [5.2, 2.5, 0.85],
    grade: [0.97, 0.98, 1.06],
  },
  lawn: {
    sunC: [0.62, 0.8, 1.22],
    rimC: [0.62, 0.8, 1.35],
    ambW: [0.105, 0.115, 0.15],
    ambC: [0.06, 0.085, 0.15],
    fog: [0.03, 0.045, 0.08],
    sky0: [0.02, 0.03, 0.075],
    sky1: [0.075, 0.105, 0.2],
    moon: 1,
    dust: 0.35,
    lampC: [5.6, 2.7, 0.9],
    grade: [0.97, 1.0, 1.06],
  },
  dawn: {
    sunC: [2.0, 1.42, 0.95],
    rimC: [0.7, 0.55, 0.5],
    ambW: [0.26, 0.19, 0.16],
    ambC: [0.17, 0.15, 0.19],
    fog: [0.085, 0.062, 0.055],
    sky0: [0.42, 0.52, 0.78],
    sky1: [2.1, 1.25, 0.65],
    moon: 0,
    dust: 1.7,
    lampC: [1.6, 0.8, 0.3],
    grade: [1.03, 1.0, 0.97],
  },
}
const CH = ['dusk', 'rain', 'wind', 'machine', 'deep']

export class Stage {
  constructor(renderer, sim) {
    this.r = renderer
    this.sim = sim
    this.t = 0
    this.s = {
      items: [],
      ropes: new Bag(65536),
      halo: new Bag(65536),
      sprites: new Bag(32768),
      marks: new Bag(),
      fills: new Bag(),
      blobs: new Bag(),
    }
    this.rigs = new Map()
    this.puffs = []
    this.parts = []
    this.waves = []
    this.shake = 0
    this.kick = [0, 0]
    this.pools = {}
    this.foeAlive = []
    this.toyFx = Array.from({ length: 16 }, () => ({ glow: 0, mend: 0, cheer: 0, hurt: 0, gone: 0, pop: 0 }))
    this.coverK = 1
    this.reduced = { motion: false, flash: false, shake: false }
    this.quality = 1
    this.cam = { x: 9.6, z: 5.4, zoom: 1, sx: 0, sy: 0 }
    this.focus = null
    this.pointer = null
    this.hover = NONE
    this.keys = false
    this.look = structuredClone(LIGHT.dusk)
    this.boxAt = 0
    this.show = {}
    this.set = ['fort', 'bunting', 'clutter', 'beams', 'blanket'].map(m => ({
      m,
      bones: still,
      shells: m === 'blanket' || m === 'fort' ? 0.55 : 0.01,
      shadow: m !== 'blanket' && m !== 'bunting',
    }))
    this.set[0].shells = 0.5
    this.set[1].shells = 0.4
    this.set[2].shells = 0
    this.set[3].shells = 0
    this.posts = posts.map(([x, y], i) => ({
      m: 'post' + i,
      bones: placed(x, 0, y, [0.5, 0, 0, 0.3, 0, 0.2][i], [0.78, 0.92, 1, 0.9, 0.9, 0.8][i]),
      shells: 0.4,
    }))
    const quiet = m => ({ m, bones: still, shells: 0.01 })
    this.garden = [this.set[0], this.set[1], this.set[4], ...['yard', 'hedge', 'grass'].map(quiet)]
    this.garden[5].shadow = false
    this.beds = posts.map(([x, y], i) => ({ m: 'yard' + i, bones: placed(x, 0, y, [0, 0.4, 0.3, 2.7, 0, 0][i], 1), shells: 0.01 }))
    this.box = { m: 'box', bones: placed(1.1, 0, 7.9, 2.7, 1), shells: 0 }
  }
  rig(key, model) {
    let r = this.rigs.get(key)
    if (!r || r.m !== this.r.models[model]) {
      if (!this.r.models[model]) return null
      r = new Rig(this.r.models[model])
      r.item = {
        m: model,
        bones: r.g,
        dec: new Float32Array(48),
        decN: new Float32Array(48),
        decs: 0,
        tint: new Float32Array(4),
        rim: new Float32Array(4),
        lag: new Float32Array(3),
      }
      this.rigs.set(key, r)
    }
    return r
  }
  portrait() {
    return this.aspect < 0.92
  }

  /** One toy, sitting for its picture. */
  portraitShot(key) {
    const rig = this.rig('pic-' + key, key),
      s = this.s,
      m = rig.m,
      isToy = key[0] === 't' && key !== 'thimble',
      i = isToy ? +key.slice(1) : 0
    for (const k in s) s[k].clear ? s[k].clear() : (s[k].length = 0)
    const o = {
      x: 9,
      y: 5,
      z: 0,
      speed: 0,
      vx: 0,
      vy: 0,
      face: 1.0,
      act: 0,
      state: 0,
      hp: 1,
      over: 0,
      stun: 0,
      flash: 0,
      hits: 0,
      look: null,
      work: 0,
      kind: 20,
      t: 0,
      wind: 1,
      seed: 0.2,
      down: 0,
      tired: 0,
    }
    for (let n = 0; n < 24; n++)
      key === 'thimble'
        ? poseMouse(rig, o, 1.2 + n / 60, 1 / 60, PI / 2, 1)
        : key === 'f20'
          ? poseFoe(rig, o, 1.2 + n / 60, 1 / 60, PI / 2, 0.5)
          : poseToy(rig, i, { ...o }, 1.2 + n / 60, 1 / 60, PI / 2)
    if (isToy) {
      const K = this.sim.k,
        d = []
      for (let j = 0; j < 5; j++) {
        const e = K.emb(i * 5 + j)
        if (e) d.push([4 + j, 9 + e, 1])
      }
      this.decals(rig, d)
      rig.item.rim[3] = 0
      rig.item.tint[3] = 0
      rig.item.dark = 0
      rig.item.wet = 0
      rig.item.puff = 0
      rig.item.fur = 1
    }
    s.items.push(rig.item)
    this.blob(9, 5, 1.4, 1.2, [0, 0, 0], 0.8)
    const hb = m.id.head ?? m.id.body,
      at = m.bones[hb].at,
      k = key === 'thimble' ? 1 : key === 'f20' ? 0.5 : 1.36,
      top = m.hi[1] * k,
      hd = rig.at(hb, [at[0] + (isToy ? 0.12 : 0.05), at[1] + (m.hi[1] - at[1]) * 0.32, 0]),
      size = max(1.25, min(2.7, (top - at[1] * k) * 1.35 + 0.75))
    const D = size / 0.33
    this.r.view = {
      eye: [hd[0] + D * 0.62, hd[1] + D * 0.22, hd[2] + D * 0.76],
      at: [hd[0], hd[1] - size * 0.08, hd[2]],
      fov: 0.36,
      up: [0, 1, 0],
    }
    const L = this.r.light,
      keep = { ...L }
    Object.assign(L, {
      sunC: [3.4, 2.5, 1.8],
      rimC: [0.9, 1.0, 1.5],
      ambW: [0.5, 0.38, 0.34],
      ambC: [0.36, 0.32, 0.4],
      fog: [0, 0, 0],
      dust: 0,
      exposure: 1.15,
      vig: 1.2,
    })
    const b = this.r.blur
    this.r.blur = 0
    this.r.draw(s, 1)
    this.r.blur = b
    Object.assign(L, keep)
  }
  // ---- effects -------------------------------------------------------------
  puff(x, y, z, n = 6, v = 2.2, col = COTTON, size = 0.16) {
    const k = Math.round(n * this.quality * (this.reduced.motion ? 0.5 : 1))
    for (let i = 0; i < k; i++) {
      if (this.puffs.length > 90) this.puffs.shift()
      const a = rnd(2 * PI),
        s = rnd(v, v * 0.25)
      this.puffs.push({
        x,
        y,
        z,
        vx: cos(a) * s,
        vz: sin(a) * s,
        vy: rnd(v * 1.5, v * 0.5),
        s: size * rnd(1.35, 0.6),
        a: 0,
        life: rnd(1.6, 0.8),
        rx: rnd(6),
        ry: rnd(6),
        w: rnd(4, -4),
        col,
      })
    }
  }
  spark(x, y, z, n, o = {}) {
    const k = Math.ceil(n * this.quality)
    for (let i = 0; i < k; i++) {
      if (this.parts.length > 420) this.parts.shift()
      const a = rnd(2 * PI),
        s = rnd(o.v ?? 3, (o.v ?? 3) * 0.2)
      this.parts.push({
        x: x + rnd(0.1, -0.1),
        y,
        z: z + rnd(0.1, -0.1),
        vx: cos(a) * s,
        vz: sin(a) * s,
        vy: rnd(o.up ?? 3, 0),
        g: o.g ?? 6,
        s: (o.s ?? 0.09) * rnd(1.3, 0.6),
        k: o.k ?? 0,
        c: o.c || [1, 0.5, 0.2],
        life: (o.life ?? 0.7) * rnd(1.2, 0.6),
        a: 0,
        r: rnd(6),
        w: rnd(6, -6),
        d: o.d ?? 1.5,
        grow: o.grow || 0,
      })
    }
  }
  wave(x, z, r, c, life = 0.5) {
    this.waves.push({ x, z, r, c, a: 0, life })
  }
  jolt(n, x = 0) {
    if (this.reduced.shake) return
    this.shake = min(1, this.shake + n)
  }
  light(x, y, z, c, p) {
    if (this.reduced.flash) p *= 0.35
    this.r.flash = [x, y, z, p]
    this.r.flashC = c
  }

  event(kind, x, y, a, b, w) {
    const E = consts,
      toy = i => this.rigs.get('t' + i),
      fx = this.toyFx[b]
    switch (kind) {
      case E.EV_PULL:
        if (b === 0) {
          const m = this.rigs.get('thimble')?.s
          if (m) m.pull = 1
          this.light(x, 1.4, y, [1, 0.22, 0.1], min(5, 1 + a * 0.8))
          this.jolt(0.05 + a * 0.02)
        }
        break
      case E.EV_MEND:
        if (b < 16 && fx) {
          fx.mend = 1
          const s = toy(b)?.s
          if (s) s.sv += 2.4 + min(3, a * 0.03)
          this.spark(x, 1, y, 5 + min(8, a / 12), { c: [1, 0.55, 0.22], v: 1.6, up: 3.4, s: 0.1, k: 1 })
          this.gather(x, y, min(9, 2 + a / 14))
        }
        break
      case E.EV_HURT:
        if (fx) {
          fx.hurt = 1
          const s = toy(b)?.s
          if (s) s.sv -= 2.6
          this.puff(x, 0.9, y, min(5, 1 + a / 14), 1.7, COTTON, 0.11)
          this.jolt(min(0.12, a / 260))
        }
        break
      case E.EV_HIT:
        this.spark(x, 0.8, y, 2, { c: [1, 0.85, 0.6], v: 1.8, up: 1.4, s: 0.07, k: 1, life: 0.3 })
        {
          const s = this.rigs.get('f' + b)?.s
          if (s) s.sv -= 1.6
        }
        break
      case E.EV_KILL:
        {
          const c = b === 4 || b === 5 || b === 17 ? DAMPC : b === 0 || b === 7 ? [0.6, 0.55, 0.48] : DUSTC
          this.spark(x, 0.7 + a * 0.5, y, 9, { k: 3, c, v: 2.2, up: 2, g: -0.4, s: 0.3, life: 0.9, d: 3, grow: 0.5 })
          this.puff(x, 0.6 + a * 0.5, y, b === 4 || b === 5 ? 0 : 4, 2.2, c, 0.13)
          this.wave(x, y, 1.1, [0.6, 0.55, 0.5], 0.35)
          if (b >= 16) {
            this.jolt(0.7)
            this.puff(x, 1.5, y, 26, 4.5, c, 0.3)
          }
        }
        break
      case E.EV_FLOP:
        this.puff(x, 0.8, y, 16, 3.2, COTTON, 0.2)
        this.jolt(0.28)
        this.wave(x, y, 1.5, [0.9, 0.8, 0.7], 0.5)
        break
      case E.EV_REVIVE:
        this.spark(x, 0.6, y, 16, { c: [1, 0.5, 0.25], k: 1, v: 2.5, up: 5, s: 0.13 })
        this.wave(x, y, 1.9, [1, 0.35, 0.2], 0.6)
        if (fx) {
          fx.cheer = 1
          const s = toy(b)?.s
          if (s) s.sv += 6
        }
        this.light(x, 1.5, y, [1, 0.5, 0.25], 3.5)
        break
      case E.EV_SNAP:
        this.spark(x, 0.9, y, 14, { c: [1, 0.16, 0.1], k: 9, v: 3.6, up: 3.4, s: 0.1, life: 0.9 })
        this.jolt(0.16)
        break
      case E.EV_SHAPE:
        this.shape(b, x, y, a)
        break
      case E.EV_TIMELY:
        if (a === 0) {
          this.spark(x, 1.1, y, 26, { c: [1, 0.85, 0.45], k: 1, v: 4.5, up: 4, s: 0.16 })
          this.wave(x, y, 2.6, [1, 0.8, 0.4], 0.55)
          this.light(x, 1.6, y, [1, 0.75, 0.35], 7)
          this.jolt(0.14)
          this.timely = 1
        }
        break
      case E.EV_BURST:
        this.wave(x, y, a, [1, 0.7, 0.4], 0.5)
        this.puff(x, 0.8, y, 12, 3.6, COTTON, 0.2)
        this.spark(x, 0.8, y, 12, { c: [1, 0.7, 0.35], v: a * 1.6, up: 2.4, k: 1 })
        this.light(x, 1.4, y, [1, 0.6, 0.3], 4)
        this.jolt(0.12)
        break
      case E.EV_TRIP:
        this.spark(x, 0.4, y, 6, { c: [1, 0.3, 0.2], k: 5, v: 1.8, up: 2.2, s: 0.1 })
        {
          const s = this.rigs.get('f' + b)?.s
          if (s) s.sv -= 3
        }
        break
      case E.EV_ZAP:
        this.spark(x, 0.7, y, 6, { c: [1, 0.35, 0.2], k: 1, v: 2.4, up: 2.2, s: 0.12, life: 0.4 })
        break
      case E.EV_STOMP:
        {
          const e = b >= 100,
            wide = max(0.8, a)
          this.wave(x, y, wide * 1.15, e ? [1, 0.3, 0.2] : [1, 0.85, 0.6], 0.45)
          this.spark(x, 0.15, y, 12, { k: 3, c: DUSTC, v: wide * 2.2, up: 1.2, g: 0, s: 0.34, life: 0.8, d: 4, grow: 0.5 })
          this.jolt(e ? min(0.5, 0.16 + a * 0.08) : 0.14)
          if (b < 16) {
            const s = toy(b)?.s
            if (s) s.sv -= 4
          }
        }
        break
      case E.EV_BLOCK:
        if (b === 0) {
          this.spark(x, 1, y, 8, { c: [1, 0.85, 0.5], k: 1, v: 2.6, up: 2 })
        }
        break
      case E.EV_DODGE:
        this.spark(x, 0.3, y, 4, { k: 3, c: DUSTC, v: 1.6, up: 0.7, g: 0, s: 0.22, d: 4 })
        break
      case E.EV_SPLASH:
        this.spark(x, 0.3, y, 8, { k: 7, c: [0.35, 0.55, 0.7], v: 1.8, up: 2.8, s: 0.1 })
        this.wave(x, y, a || 0.8, [0.35, 0.55, 0.7], 0.4)
        break
      case E.EV_SPAWN:
        this.spark(x - 0.6, 0.6, y, 4, { k: 3, c: [0.2, 0.2, 0.26], v: 1, up: 0.8, g: 0, s: 0.5, life: 1.1, d: 2, grow: 0.4 })
        break
      case E.EV_SEWN:
        if (a >= 2) {
          this.spark(x, 1.4, y, 34, { c: [1, 0.6, 0.3], k: 1, v: 4, up: 5, s: 0.15, life: 1.2 })
          this.light(x, 2, y, [1, 0.55, 0.3], 6)
          this.wave(x, y, 2.4, [1, 0.5, 0.3], 0.8)
          this.spark(x, 1.2, y, 5, { k: 6, c: [1, 0.3, 0.3], v: 0.8, up: 2.6, g: -0.5, s: 0.16, life: 1.4 })
        } else this.spark(x, 0.7, y, 7, { c: [1, 0.2, 0.12], k: 5, v: 1.6, up: 2.4, s: 0.1 })
        break
      case E.EV_BUTTON:
        if (b === 1 || a > 0) this.coins(x, y, b, a)
        break
      case E.EV_JOIN:
        this.spark(x, 0.8, y, 30, { c: [1, 0.75, 0.35], k: 1, v: 3, up: 5.5, s: 0.14, life: 1.2 })
        if (fx) fx.cheer = 1.6
        this.light(x, 1.6, y, [1, 0.6, 0.3], 5)
        break
      case E.EV_QUILT:
        this.spark(x, 1.4, y, 40, { c: [1, 0.35, 0.2], k: 5, v: 5, up: 5, s: 0.14, life: 1.1 })
        this.puff(x, 1.2, y, 20, 4.4, COTTON, 0.24)
        this.jolt(0.5)
        this.light(x, 2.4, y, [1, 0.5, 0.25], 8)
        this.wave(x, y, 4, [1, 0.4, 0.25], 0.8)
        break
      case E.EV_GIVE:
        this.spark(x, 1.1, y, 18, { c: [1, 0.4, 0.3], k: 9, v: 1.2, up: 4, g: 1, s: 0.1, life: 1.5 })
        this.light(x, 1.4, y, [1, 0.45, 0.25], 3)
        break
      case E.EV_FORT:
        this.jolt(0.2)
        this.puff(1.8, 0.8, y, 5, 2, COTTON, 0.2)
        this.fortHit = 1
        break
      case E.EV_GUST:
        if (a > 0) this.jolt(0.12)
        break
      case E.EV_SWALLOW:
        this.puff(x, 0.8, y, 10, 3)
        this.jolt(0.3)
        break
      case E.EV_WIN:
        for (const f of this.toyFx) f.cheer = 2.4
        break
      case E.EV_BOSS:
        this.jolt(0.3)
        break
      case E.EV_BUY:
        if (b >= 300) {
          const i = b % 100
          this.spark(x, 1, y, 16, { c: [1, 0.7, 0.3], k: 5, v: 2, up: 3.4, s: 0.12 })
          if (this.toyFx[i]) this.toyFx[i].cheer = 0.8
        }
        break
    }
  }
  /** Stuffing flies back in. */
  gather(x, y, n) {
    if (this.reduced.motion) return
    for (let i = 0; i < n * this.quality; i++) {
      const a = rnd(2 * PI),
        d = rnd(1.8, 0.9)
      this.parts.push({
        x: x + cos(a) * d,
        y: rnd(0.9, 0.1),
        z: y + sin(a) * d,
        hx: x,
        hy: 0.9,
        hz: y,
        s: rnd(0.13, 0.07),
        k: 2,
        c: COTTON,
        life: 0.42,
        a: 0,
        r: rnd(6),
        w: 3,
        home: 1,
      })
    }
  }
  coins(x, y, b, a) {
    const p = this.fluffTo || [0.5, 0]
    for (let i = 0; i < (b === 1 ? max(1, min(4, a)) : 1); i++)
      this.parts.push({
        x: x + rnd(0.3, -0.3),
        y: 0.5,
        z: y + rnd(0.3, -0.3),
        vx: rnd(1, -1),
        vz: rnd(1, -1),
        vy: rnd(3.4, 2),
        g: 7,
        s: b === 1 ? 0.16 : rnd(0.15, 0.1),
        k: b === 1 ? 8 : 2,
        c: b === 1 ? [1, 0.72, 0.25] : COTTON,
        life: 1.0,
        a: 0,
        r: 0,
        w: 2,
        d: 1,
        fly: 1,
      })
  }
  shape(b, x, y, a) {
    const c = [
      [1, 0.5, 0.2],
      [1, 0.55, 0.25],
      [0.6, 0.8, 1],
      [1, 0.4, 0.35],
      [1, 0.7, 0.3],
      [1, 0.9, 0.5],
      [1, 0.75, 0.5],
      [1, 0.4, 0.35],
    ][b] || [1, 0.6, 0.3]
    if (b === 2) {
      this.wave(x, y, 3, c, 0.7)
    } else if (b >= 4) {
      this.wave(x, y, 4.2, c, 0.7)
      this.spark(x, 1, y, 36, { c, k: 1, v: 6, up: 4, s: 0.17, life: 0.9 })
      this.jolt(0.3)
      this.light(x, 1.8, y, c, 8)
    } else {
      this.wave(x, y, 2.4, c, 0.6)
      this.spark(x, 0.7, y, 14, { c, k: 1, v: 3.4, up: 3, s: 0.12 })
    }
  }

  // ---- lists ---------------------------------------------------------------
  sprite(x, y, z, s, c, a, k, seed = 0, rot = 0, tall = 1) {
    this.s.sprites.push(x, y, z, s, c[0], c[1], c[2], a, k, seed, rot, tall)
  }
  mark(x, z, r, c, a, k, p = 0, n = 0, h = 0.025) {
    this.s.marks.push(x, h, z, r, c[0], c[1], c[2], a, k, p, n, 0)
  }
  blob(x, z, rx, rz, c, occ) {
    this.s.blobs.push(x, z, rx, rz, c[0], c[1], c[2], occ)
  }
  ribbon(P, n, width, c, glow, halo, fade = 1) {
    // P: flat xyz list. Two triangles per step, turned to face the camera.
    const e = this.r.view.eye,
      put = (bag, w, C, A) => {
        let u = 0,
          lx,
          ly,
          lz,
          rx,
          ry,
          rz
        for (let i = 0; i < n; i++) {
          const o = i * 3,
            p = max(0, i - 1) * 3,
            q = min(n - 1, i + 1) * 3,
            x = P[o],
            y = P[o + 1],
            z = P[o + 2]
          let tx = P[q] - P[p],
            ty = P[q + 1] - P[p + 1],
            tz = P[q + 2] - P[p + 2]
          const vx = e[0] - x,
            vy = e[1] - y,
            vz = e[2] - z
          let sx = ty * vz - tz * vy,
            sy = tz * vx - tx * vz,
            sz = tx * vy - ty * vx
          const l = w / (hypot(sx, sy, sz) || 1)
          sx *= l
          sy *= l
          sz *= l
          const ax = x + sx,
            ay = y + sy,
            az = z + sz,
            bx = x - sx,
            by = y - sy,
            bz = z - sz
          if (i) {
            const u0 = u
            u += hypot(x - P[p], y - P[p + 1], z - P[p + 2])
            for (const [X, Y, Z, U, V] of [
              [lx, ly, lz, u0, 1],
              [rx, ry, rz, u0, -1],
              [ax, ay, az, u, 1],
              [ax, ay, az, u, 1],
              [rx, ry, rz, u0, -1],
              [bx, by, bz, u, -1],
            ])
              bag.push(X, Y, Z, U, 0, 0, 0, V, C[0], C[1], C[2], A)
          }
          lx = ax
          ly = ay
          lz = az
          rx = bx
          ry = by
          rz = bz
        }
      }
    put(this.s.ropes, width, c, glow)
    if (halo > 0) put(this.s.halo, width * 5.5, c, halo * fade)
  }
  decals(rig, list) {
    const it = rig.item,
      sp = rig.m.spots
    let k = 0
    for (const [s, ty, am] of list) {
      const q = sp[s % sp.length]
      if (!q || k >= 12) continue
      it.dec.set(q.p, k * 4)
      it.dec[k * 4 + 3] = ty
      it.decN.set(q.n, k * 4)
      it.decN[k * 4 + 3] = am
      k++
    }
    it.decs = k
  }

  // ---- other places: the washing line, the box, the shelf --------------------
  /** A toy outside the battle, with its embroidery and old darns showing. */
  display(i, o, dt, key = 'show', neat = false) {
    const rig = this.rig(key + i, 't' + i)
    if (!rig) return null
    const K = this.sim.k,
      camA = o.cam ?? PI / 2
    poseToy(
      rig,
      i,
      {
        x: 0,
        y: 0,
        z: 0,
        speed: 0,
        vx: 0,
        vy: 0,
        face: 1.35,
        act: 0,
        state: 0,
        hp: 1,
        over: 0,
        stun: 0,
        flash: 0,
        hits: 0,
        look: null,
        cheer: 0,
        ...o,
      },
      this.t,
      dt,
      camA,
    )
    const d = []
    for (let j = 0; j < 5; j++) {
      const m = K.emb(i * 5 + j)
      if (m) d.push([4 + j, 9 + m, 1])
    }
    if (!neat) {
      const n = min(4, K.scars_all(i))
      for (let j = 0; j < n; j++) d.push([j, 2 + ((j * 5 + i) % 6) / 13, 1])
    }
    this.decals(rig, d)
    const it = rig.item
    it.rim[3] = 0
    it.tint[3] = 0
    it.dark = 0
    it.wet = o.wet || 0
    it.puff = 0
    it.fur = 1
    it.lag[0] = it.lag[2] = 0
    this.s.items.push(it)
    return rig
  }
  washFrame(dt) {
    const { sim, s, r } = this,
      K = sim.k,
      t = this.t,
      own = []
    for (let i = 0; i < 16; i++) if (K.owned(i)) own.push(i)
    this.mood(dt, sim.w, K, { light: 'dawn' })
    s.items.push(this.set[0], this.set[1], this.set[2], this.set[3], this.set[4])
    const gap = 2.15,
      at = max(0, own.indexOf(this.washPick ?? 0)),
      X0 = 12,
      tall = this.portrait()
    this.washX = mix(this.washX ?? at, at, min(1, dt * 5))
    this.washT = (this.washT || 0) + dt
    const Y = 3.55,
      Z = 6,
      line = []
    for (let q = -12; q <= 24; q++) {
      const x = X0 + q * 0.9 - (this.washX % 1) * 0
      const u = (x - X0) / 11
      line.push(x, Y + u * u * 0.9 + sin(t * 1.1 + x) * 0.02, Z)
    }
    this.ribbon(new Float32Array(line), line.length / 3, 0.035, [0.75, 0.62, 0.42], 0.15, 0)
    own.forEach((i, n) => {
      const x = X0 + (n - this.washX) * gap
      if (abs(x - X0) > 10) return
      const m = r.models['t' + i],
        hi = m.hi[1] * 1.36,
        sel = i === this.washPick,
        sway = this.reduced.motion ? 0 : sin(t * 1.35 + n * 0.8) * 0.07 + sin(t * 2.3 + n) * 0.02,
        u = (x - X0) / 11,
        top = Y + u * u * 0.9
      const wet = clamp(1 - this.washT / 14) * 0.7,
        rig = this.display(
          i,
          { x: x + sway * 0.8, y: Z + 0.05, z: top - hi + 0.18, face: PI / 2 - 0.12 + sway, hang: 1, wet },
          dt,
          'wash',
          true,
        )
      if (!rig) return
      const it = rig.item
      it.rim[0] = 1
      it.rim[1] = 0.6
      it.rim[2] = 0.3
      it.rim[3] = sel ? 0.28 : 0
      for (const e of [-0.24, 0.24])
        this.ribbon(
          new Float32Array([x + e, top + 0.13, Z + 0.05, x + e * 0.98, top - 0.16, Z + 0.1]),
          2,
          0.05,
          [0.62, 0.42, 0.22],
          0.12,
          0,
        )
      if (random() < dt * 1.6 * wet)
        this.parts.push({
          x: x + rnd(0.4, -0.4),
          y: top - hi + 0.3,
          z: Z + 0.1,
          vx: 0,
          vz: 0,
          vy: 0,
          g: 7,
          s: 0.05,
          k: 7,
          c: [0.5, 0.7, 0.85],
          life: 1.2,
          a: 0,
          r: 0,
          w: 0,
          d: 0,
          tall: 1.6,
          drop: 1,
        })
      this.blob(x, Z, 1.2, 0.9, [0, 0, 0], 0.35)
    })
    if (random() < dt * 5 * this.quality && !this.reduced.motion)
      this.parts.push({
        x: X0 + rnd(7, -7),
        y: rnd(2.4, 0.2),
        z: Z + rnd(1.5, -1.5),
        vx: rnd(0.3, -0.3),
        vz: 0,
        vy: rnd(0.6, 0.2),
        g: -0.12,
        s: rnd(0.17, 0.06),
        k: 4,
        c: [0.8, 0.9, 1],
        life: 3.4,
        a: 0,
        r: 0,
        w: 0,
        d: 0.2,
      })
    {
      const rig = this.rig('thimble', 'thimble')
      if (rig) {
        poseMouse(rig, { x: X0 - 1.5, y: Z + 1.5, speed: 0, face: 1.1, work: 0.5, cheer: 0 }, t, dt, PI / 2, 1.3)
        s.items.push(rig.item)
        this.blob(X0 - 1.5, Z + 1.5, 0.8, 0.7, [0, 0, 0], 0.7)
      }
    }
    this.weather(dt, { gust: 0, gust_warn: 0, suck: 0 }, t)
    this.particles(dt, dt)
    this.r.flash[3] *= exp(-dt * 6)
    r.view = tall
      ? { eye: [X0, 3.2, Z + 17], at: [X0, 2.0, Z], fov: 0.5, up: [0, 1, 0], shift: [0, -0.47] }
      : { eye: [X0 + 0.6, 3.2, Z + 10.5], at: [X0, 2.0, Z], fov: 0.5, up: [0, 1, 0], shift: [0.42, 0] }
    this.aspect = r.canvas.clientWidth / max(1, r.canvas.clientHeight)
    if (this.jumped) {
    }
    r.draw(s, t)
  }
  /** The morning after. shot 0 the attic, 1 the box closed, 2 the lid lifts, 3 the one she picks, 4 the shelf. */
  endFrame(dt, e) {
    const { sim, s, r } = this,
      K = sim.k,
      t = this.t,
      own = []
    for (let i = 0; i < 16; i++) if (K.owned(i)) own.push(i)
    const tall = this.portrait(),
      T = e.t,
      calm = this.reduced.motion ? 0 : 1
    this.aspect = r.canvas.clientWidth / max(1, r.canvas.clientHeight)
    this.mood(dt, sim.w, K, { light: 'dawn' })
    if (e.first) {
      this.first = 0
      this.mood(1, sim.w, K, { light: 'dawn' })
    }
    this.r.flash[3] = 0
    const best = e.pick ?? 0
    if (e.shot === 0) {
      s.items.push(...this.set)
      const C = [9.4, 5.6]
      own.forEach((i, n) => {
        const ring = n % 2,
          a = (n / own.length) * PI * 1.25 - PI * 0.12,
          d = i === 15 ? 0 : 1.7 + ring * 1.25,
          x = C[0] + cos(a) * d * 1.25,
          y = C[1] + sin(a) * d * 0.8 - 1
        this.display(i, { x, y, face: PI / 2 + (x - C[0]) * 0.06, look: T > 3 ? -2.6 : null, hp: 0.72, cheer: 0 }, dt, 'end')
        this.blob(x, y, 1.1, 0.95, [0, 0, 0], 0.85)
      })
      this.little(C[0] - 2.4, C[1] + 1.8, 1.0, dt)
      const k = ease(clamp(T / 11)) * calm
      r.view = {
        eye: [C[0] + mix(2.6, -0.4, k), mix(4.6, 5.6, k) * (tall ? 1.3 : 1), C[1] + mix(12.4, 15.5, k) * (tall ? 1.55 : 1)],
        at: [C[0], 1.2, C[1] - 0.8],
        fov: 0.46,
        up: [0, 1, 0],
      }
    } else if (e.shot <= 2) {
      const S = 3.5,
        C = [9.6, 5.5],
        sway = e.shot === 1 ? calm : 0,
        b = placed(C[0] + sin(t * 1.7) * 0.12 * sway, abs(sin(t * 3.4)) * 0.06 * sway, C[1], 0, S)
      s.items.push({ m: 'box', bones: b, shells: 0 })
      own.forEach((i, n) => {
        const row = n % 3,
          col = floor(n / 3),
          x = C[0] - 2.35 + col * 0.94 + (row === 1 ? 0.3 : 0),
          y = C[1] - 1.9 + row * 1.5
        this.display(
          i,
          {
            x,
            y,
            z: 0.9 + (2 - row) * 0.55 + abs(sin(t * 3.4 + n)) * 0.04 * sway,
            face: PI / 2 + (C[0] - x) * 0.1,
            hp: 1,
            cheer: e.shot === 2 && T > 5 && T < 7 ? 0 : 0,
            link: e.shot === 2,
          },
          dt,
          'end',
        )
      })
      const k = e.shot === 2 ? ease(clamp(T / 7)) : 0,
        h = mix(15.5, 13.2, k) * (tall ? 1.4 : 1)
      r.view = {
        eye: [C[0] + sin(t * 0.5) * 0.1 * calm, h, C[1] + mix(6, 6.6, k) * (tall ? 1.3 : 1)],
        at: [C[0], 1.7, C[1] - 0.35],
        fov: 0.5,
        up: [0, 1, 0],
      }
      const L = r.light
      if (e.shot === 1) {
        L.exposure = mix(L.exposure, 0.2, 1)
      } else L.exposure = mix(0.2, 1.12, ease(clamp(T / 1.6)))
    } else if (e.shot === 3) {
      s.items.push(...this.set)
      const C = [9.6, 5.5],
        m = r.models['t' + best],
        hi = m.hi[1] * 1.36
      this.display(
        best,
        { x: C[0], y: C[1], z: 1.1 + sin(t * 1.1) * 0.05 * calm, face: PI / 2 + 0.28 * sin(t * 0.45) * calm, hp: 1, held: 1 },
        dt,
        'end',
      )
      const y = 1.1 + hi * 0.52,
        D = (hi * 2.5 + 1.2) * (tall ? 1.5 : 1),
        k = ease(clamp(T / 10))
      r.view = {
        eye: [C[0] + mix(-1.2, 0.8, k) * calm, y + 0.5, C[1] + mix(D * 1.12, D, k)],
        at: [C[0], y - 0.15, C[1]],
        fov: 0.46,
        up: [0, 1, 0],
      }
      r.light.exposure = 1.12
    } else {
      s.items.push(...this.set)
      const C = [9.6, 5.5],
        per = tall ? 4 : 6
      own.forEach((i, n) => {
        const row = floor(n / per),
          x = C[0] + ((n % per) - (per - 1) / 2) * 1.85,
          y = C[1] + 0.8 - row * 1.55
        this.display(
          i,
          { x, y, z: row * 1.25 * (tall ? 0.9 : 1), face: PI / 2 + (C[0] - x) * 0.04, cheer: (t * 0.13 + n * 0.37) % 1 < 0.09 ? 0.7 : 0 },
          dt,
          'end',
        )
        this.blob(x, y, 1, 0.9, [0, 0, 0], 0.7)
      })
      this.little(C[0] - (tall ? 3.2 : 1.2), C[1] + 2.6, 1.2, dt, 0.5 + 0.5 * sin(t))
      r.view = {
        eye: [C[0] + sin(t * 0.16) * 0.8 * calm, tall ? 6 : 4.6, C[1] + (tall ? 27 : 17.5)],
        at: [C[0], tall ? 2.6 : 2.2, C[1]],
        fov: 0.46,
        up: [0, 1, 0],
      }
    }
    this.weather(dt, { gust: 0, gust_warn: 0, suck: 0 }, t)
    this.particles(dt, dt)
    r.draw(s, t)
  }
  little(x, y, face, dt, cheer = 0) {
    const rig = this.rig('thimble', 'thimble')
    if (!rig) return
    poseMouse(rig, { x, y, speed: 0, face, work: 0, cheer }, this.t, dt, PI / 2, 1.3)
    this.s.items.push(rig.item)
    this.blob(x, y, 0.8, 0.7, [0, 0, 0], 0.7)
  }

  // ---- one frame -----------------------------------------------------------
  frame(dt, wdt, opts = {}) {
    const { sim, s, r } = this,
      w = sim.w,
      K = sim.k
    this.t += dt
    const time = this.t,
      camA = this.portrait() ? 0 : PI / 2
    for (const k in s) s[k].clear ? s[k].clear() : (s[k].length = 0)
    if (opts.scene) {
      r.lawn = false
      return this.endFrame(dt, opts.scene)
    }
    if (opts.wash) {
      r.lawn = false
      return this.washFrame(dt)
    }
    this.washX = undefined
    this.washT = 0
    this.mood(dt, w, K, opts)
    const lost = K.mode === 3 && K.dream === 0 ? 1 : 0
    if (lost) {
      const L = r.light
      for (const n of ['sunC', 'rimC', 'ambW', 'ambC', 'lampC']) L[n] = L[n].map(v => v * (n === 'lampC' ? 0.03 : 0.3))
      L.dust *= 0.3
    }
    this.dark = lost
    // The lamp goes out for one wave; threads and the fort keep their glow.
    this.out1 = mix(this.out1 || 0, w.twist === 1 && w.phase === 1 ? 1 : 0, min(1, dt * 1.6))
    if (this.out1 > 0.01) {
      const L = r.light,
        q = this.out1
      for (const n of ['sunC', 'rimC', 'ambW', 'ambC', 'lampC'])
        L[n] = L[n].map(v => v * mix(1, n === 'lampC' ? 0.12 : n === 'sunC' ? 0.22 : 0.5, q))
    }
    // One night happens out of doors.
    const out = (this.out = (K.mode === 0 || K.mode === 2) && K.night === consts.LAWN && !opts.cover)
    if ((out || K.night >= 26) && !this.lawnOn) {
      this.lawnOn = 1
      r.loadModels(new URL('../assets/lawn.bin.gz', import.meta.url)).catch(() => {
        this.lawnOn = 0
      })
    }
    r.lawn = out
    s.items.push(...(out ? this.garden : this.set))
    if (!opts.noPosts) s.items.push(...(out ? this.beds : this.posts))
    if (out)
      for (const [x, y, k] of [
        [2, -2.4, 1],
        [10.4, -2.4, 0.7],
      ])
        this.blob(x, y + 1.2, 2.6, 2.4, [0.55 * k, 0.28 * k, 0.09 * k], 0)
    // Tripwire knots glow when they can be used.
    const drawn = sim.threads[9],
      drawing = drawn.on === 1
    // --- toys
    const upright = this.aspect < 0.92 && !opts.view,
      grow = upright ? mix(1.2, 1, ease(this.coverK || 0)) : 1.06,
      fill = upright ? 0.34 : 0.2
    const coverTall = this.aspect < 0.92 ? ease(this.coverK || 0) : 0,
      midX = (sim.toys[0].x + sim.toys[1].x) / 2
    const linkOf = i => sim.toys[i].link
    for (let i = 0; i < 16; i++) {
      const t = sim.toys[i],
        fx = this.toyFx[i]
      for (const k of ['glow', 'mend', 'hurt', 'pop']) fx[k] = max(0, fx[k] - dt * 2.4)
      fx.cheer = max(0, fx.cheer - dt * 0.8)
      const tx = coverTall > 0 && i < 2 ? mix(t.x, midX + (i === 0) * 1.6 - 0.95, coverTall) : t.x
      if (t.on !== 1 || t.state === 5) continue
      const rig = this.rig('t' + i, 't' + i)
      if (!rig) continue
      const f = t.target < 48 ? sim.foes[t.target] : null,
        hp = clamp(t.hp / max(1, t.max)),
        hidden = w.lost_toy === i && w.phase < 2
      const look = f && f.on ? atan2(f.y - t.y, f.x - t.x) : drawing ? atan2(w.draw_y - t.y, w.draw_x - t.x) : null
      const st = poseToy(
        rig,
        i,
        {
          big: grow,
          x: tx,
          y: t.y,
          z: t.z,
          speed: t.speed,
          face: t.face,
          vx: t.vx,
          vy: t.vy,
          act: t.act,
          state: t.state,
          hp: hidden ? 0.2 : hp,
          over: t.max > 0 ? clamp(t.over / t.max, 0, 1.6) : 0,
          stun: t.stun,
          flash: this.reduced.flash ? t.flash * 0.4 : t.flash,
          link: t.link > 0,
          hits: t.hits,
          look,
          cheer: min(1, fx.cheer) * (this.reduced.motion ? 0.4 : 1),
        },
        time,
        wdt,
        camA,
      )
      const it = rig.item,
        d = []
      const emb = [],
        tears = min(4, t.tears),
        seams = min(6, t.seams)
      for (let j = 0; j < 5; j++) {
        const m = K.emb(i * 5 + j)
        if (m) emb.push([4 + j, 9 + m, 1])
      }
      for (let j = 0; j < tears; j++) d.push([(seams + j) % 4, 1 + ((i * 3 + j) % 7) / 7.01, 0.75 + 0.35 * clamp(1 - hp)])
      for (let j = 0; j < min(seams, 4 - tears + 2); j++) {
        const at = seams - 1 - j
        if (j < 4 - tears) d.push([((at % 4) + 4) % 4, 2 + ((at * 5 + i) % 6) / 13, 1])
      }
      d.push(...emb)
      for (const [g, at] of [
        [K.graft(i), 9],
        [K.graft2(i), 10],
      ])
        if (g < 16) d.push([at, 40 + (g === 11 || g === 6 ? 1 : 0) + 0.04, cloth24[g]])
      this.decals(rig, d)
      it.wet = clamp(t.wet / 3) * 0.8
      it.puff = clamp(t.over / max(1, t.max)) * 0.05
      it.fur = 1 + it.puff * 4
      const low = hp < 0.35 && t.state !== 2,
        urgent = low ? 0.5 + 0.5 * sin(time * 7) : 0
      const hov = this.hover === i ? 1 : 0,
        link = t.link > 0 ? 0.1 : 0,
        ink = drawing && this.onThread(drawn, i) ? 0.24 + 0.06 * sin(time * 8) : 0
      const g = max(fx.mend * 0.7, ink, hov * 0.3, link, low ? 0.06 + urgent * 0.14 : 0)
      it.rim[0] = 1
      it.rim[1] = mix(0.22, 0.6, fx.mend) + hov * 0.3
      it.rim[2] = 0.08 + hov * 0.15
      it.rim[3] = g
      it.tint[0] = 1
      it.tint[1] = 0.62
      it.tint[2] = 0.42
      it.tint[3] = this.reduced.flash ? 0 : clamp((fx.hurt - 0.7) * 1.1) * 0.16
      it.fill = fill
      it.dark = hidden ? 0.35 : 0
      it.lag[0] = -t.vx * 0.12
      it.lag[2] = -t.vy * 0.12
      it.fade = 1
      s.items.push(it)
      const R = kinds[i].r
      this.blob(tx + 0.1, t.y + 0.04, R * 1.7, R * 1.45, [0, 0, 0], 0.85 / (1 + t.z))
      if (hidden) {
        this.mark(tx, t.y, R + 0.7 + 0.1 * sin(time * 3), [1, 0.7, 0.35], 0.55, 4)
        this.sprite(t.x, 2.2 + sin(time * 2.4) * 0.12, t.y, 0.22, [1, 0.75, 0.4], 0.9, 1)
      } else if (!opts.noRings) {
        const c = t.state === 2 ? [0.75, 0.1, 0.08] : hp > 0.6 ? [0.8, 0.66, 0.42] : hp > 0.35 ? [1.0, 0.48, 0.12] : [1.0, 0.13, 0.07]
        this.mark(tx, t.y, R + 0.34, c, t.state === 2 ? 0.75 : 0.9, 0, t.state === 2 ? 0 : hp, 14)
        if (t.over > 1) this.mark(tx, t.y, R + 0.52, [1, 0.72, 0.25], 0.8, 0, clamp(t.over / t.max), 14, 0.027)
        if (t.shield > 0) {
          this.mark(tx, t.y, R + 0.6, [0.45, 0.72, 1], 0.8, 4)
        }
        if (hov || (low && !drawing))
          this.mark(tx, t.y, R + 0.55 + 0.1 * sin(time * 6), [1, 0.25, 0.15], hov ? 0.9 : 0.35 + 0.4 * urgent, 4, 0, 0, 0.03)
      }
      // Cotton shows where a tear is.
      const px = rig.m.spots
      for (let j = 0; j < tears && !hidden; j++) {
        const q = px[(seams + j) % 4]
        if (!q) continue
        const p = rig.at(q.b, [q.p[0] + q.n[0] * 0.05, q.p[1] + q.n[1] * 0.05, q.p[2] + q.n[2] * 0.05])
        this.cotton(p[0], p[1], p[2], 0.5 + 0.2 * (1 - hp) + fx.hurt * 0.2, i * 7 + j)
        if (random() < wdt * 0.25 * (1.4 - hp))
          this.puffs.push({
            x: p[0],
            y: p[1],
            z: p[2],
            vx: rnd(0.6, -0.6),
            vz: rnd(0.6, -0.1),
            vy: rnd(1.4, 0.5),
            s: rnd(0.09, 0.05),
            a: 0,
            life: 1.3,
            rx: rnd(6),
            ry: rnd(6),
            w: rnd(3, -3),
            col: COTTON,
          })
      }
      if (t.state === 2) {
        this.cotton(t.x + 0.5, 0.12, t.y + 0.35, 0.95, i)
        this.cotton(t.x - 0.45, 0.1, t.y + 0.5, 0.7, i + 3)
        if (sin(time * 2 + i) > 0) this.sprite(t.x, 1.5 + ((time * 0.3 + i) % 0.4), t.y, 0.13, [0.9, 0.85, 0.75], 0.5, 5)
      }
      if (t.stun > 0)
        for (let q = 0; q < 3; q++)
          this.sprite(t.x + cos(time * 5 + q * 2.1) * 0.5, 2.1, t.y + sin(time * 5 + q * 2.1) * 0.35, 0.1, [1, 0.85, 0.4], 1, 8)
      if (t.guard > 0) this.sprite(t.x, 1.1, t.y, 1.15, [1, 0.75, 0.4], 0.1 + 0.05 * sin(time * 9), 4)
    }
    // --- the other side
    let sees = 0
    const up = []
    for (let i = 0; i < 16; i++) {
      const t = sim.toys[i]
      if (t.on === 1 && t.state !== 5) up.push(t.x, t.y)
    }
    for (let i = 0; i < 48; i++) {
      const f = sim.foes[i]
      if (f.on !== 1) {
        this.foeAlive[i] = 0
        continue
      }
      const key = 'f' + i,
        rig = this.rig(key, 'f' + f.kind)
      if (!rig) continue
      if (!this.foeAlive[i]) {
        rig.s = null
        this.foeAlive[i] = 1
      }
      sees++
      const boss = f.kind >= 16,
        tired = f.kind === 20 ? (w.stage >= 3 ? 1 : w.stage === 2 ? 0.35 : 0) : 0
      this.tired = mix(this.tired || 0, tired, dt * 0.8)
      const o = {
        kind: f.kind,
        x: f.x,
        y: f.y,
        z: f.z,
        vx: f.vx,
        vy: f.vy,
        face: f.face,
        state: f.state,
        t: f.t,
        wind: f.wind,
        seed: f.seed,
        down: f.down,
        flash: this.reduced.flash ? f.flash * 0.4 : f.flash,
        phase: f.phase,
        tired: this.tired,
      }
      const S =
        (boss ? 1.12 : f.kind === 0 ? 1.5 - clamp((K.night - 12) / 16) * 0.28 : 1.3) *
        (f.kind === 0 && f.phase === 7 ? 2.5 : 1) *
        (1 + (grow - 1) * 0.7)
      rig.item.fill = fill * 0.55
      poseFoe(rig, o, time, wdt, camA, S)
      const it = rig.item,
        d = []
      if (f.state === 6 || f.sew > 0) {
        const n = f.state === 6 ? 4 : Math.ceil(f.sew * 3)
        for (let j = 0; j < n; j++) d.push([j, 2 + j * 0.09, 1])
      }
      if (f.kind === 20)
        for (let j = 0; j < 5; j++)
          if (w.seam_done(j)) d.push([j, 2 + j * 0.09, 1.3], [j + 5, 2.2, 1.2])
          else d.push([j, 1 + j * 0.13, 1.3])
      this.decals(rig, d)
      it.rim[0] = f.link ? 1 : f.burn > 0 ? 1 : 0.5
      it.rim[1] = f.link ? 0.1 : f.burn > 0 ? 0.4 : 0.55
      it.rim[2] = f.link ? 0.06 : f.burn > 0 ? 0.1 : 0.9
      it.rim[3] = f.link
        ? 0.55
        : f.burn > 0
          ? 0.5
          : f.slow > 0
            ? 0.4
            : f.state === 1
              ? 0.25
              : f.state === 6
                ? 0.3
                : boss
                  ? 0.12
                  : f.kind === 8
                    ? 0.04
                    : 0.3
      if (f.state === 1) {
        it.rim[0] = 1
        it.rim[1] = 0.35
        it.rim[2] = 0.2
      }
      it.tint[0] = 1
      it.tint[1] = 0.9
      it.tint[2] = 0.8
      it.tint[3] = this.reduced.flash ? 0 : clamp(f.flash * 2) * 0.45
      it.dark = f.state === 6 ? 0 : clamp((f.x - 18.2) / 3.5) * 0.55
      it.wet = f.kind === 20 && w.stage < 3 ? 0.25 : 0
      it.lag[0] = -f.vx * 0.15
      it.lag[2] = -f.vy * 0.15
      it.shells = boss ? 1 : 0.7
      // Whatever is sitting on a toy goes thin while you're choosing whom to sew.
      let close = 9
      for (let q = 0; q < up.length; q += 2) close = min(close, hypot(up[q] - f.x, up[q + 1] - f.y))
      it.fade = mix(it.fade ?? 1, boss || f.state === 6 || close > 2.1 + f.r ? 1 : drawing || this.near ? 0.38 : 0.8, min(1, dt * 9))
      s.items.push(it)
      this.blob(f.x, f.y, f.r * 2, f.r * 1.7, [0, 0, 0], 0.75 / (1 + f.z * 0.8))
      // Two sparks of eyes, so nothing creeps up unseen.
      if (!boss && f.state !== 6 && (f.kind === 0 || f.kind === 7 || f.kind === 8)) {
        const c = cos(f.face),
          n = sin(f.face),
          q = 0.3 * S,
          y = f.z + 0.28 * S
        for (const e of [-0.11, 0.11]) this.sprite(f.x + c * q - n * e * S, y, f.y + n * q + c * e * S, 0.085 * S, [1, 0.78, 0.4], 0.85, 0)
      }
      if (f.hp < f.max * 0.995 && f.state !== 6 && !boss)
        this.mark(f.x, f.y, f.r + 0.28, [0.62, 0.66, 0.9], 0.75, 0, clamp(f.hp / f.max), 10)
      if (f.state === 1 && f.tr > 0) {
        const p = clamp(1 - f.t / max(0.05, f.wind))
        this.mark(f.tx, f.ty, f.tr, [1, 0.22, 0.1], 0.95, 1, p)
        if (p > 0.62) this.mark(f.tx, f.ty, f.tr * (1.35 - (p - 0.62) * 0.9), [1, 0.85, 0.45], 0.9, 4, 0, 0, 0.03)
      }
      if (f.root > 0) this.mark(f.x, f.y, f.r + 0.2, [1, 0.3, 0.2], 0.8, 6)
      if (f.kind === 19 && f.on) {
        this.sprite(f.x - 0.75, 1.15, f.y, 1.4, [1, 0.75, 0.4], 0.16, 0)
      }
    }
    // --- the lost box and small folk
    {
      const read = K.ended || (K.mode < 2 && K.night >= 26) || K.mode === 1
      this.boxTurn = mix(this.boxTurn ?? (read ? 1 : 0), read ? 1 : 0, min(1, dt))
      this.box.hide = this.out
      this.box.bones = opts.box || placed(mix(1.1, 4.3, this.boxTurn), 0, mix(7.9, 8.9, this.boxTurn), mix(2.7, 0.22, this.boxTurn), 1)
    }
    s.items.push(this.box)
    this.blob(this.box.bones[3], this.box.bones[11], 1.7, 1.5, [0, 0, 0], 0.8)
    {
      const rig = this.rig('thimble', 'thimble')
      if (rig && !opts.noThimble) {
        const ck = ease(this.coverK || 0),
          T0 = sim.toys[0],
          T1 = sim.toys[1]
        let gx = w.tx,
          gy = w.ty
        // Stand beside whoever is being sewn, not on top of them, and to the open side of the picture.
        const near = upright ? 1.5 : 1.35
        for (let i = 0; i < 16; i++) {
          const t = sim.toys[i]
          if (t.on !== 1) continue
          const dx = gx - t.x,
            dy = gy - t.y,
            d = hypot(dx, dy)
          if (d > near) continue
          if (upright) gy += (dy >= 0 || t.y < 2.2 ? 1 : -1) * (near - d)
          else {
            gy += (near - d) * 0.75
            gx += (dx >= 0 ? 1 : -1) * (near - d) * 0.6
          }
        }
        // On a tall screen she waits at the edge of the rug, clear of the back row.
        if (upright && !drawing && w.twork <= 0) {
          gx = 4.4
          gy = 0.35
        }
        const st = (this.stand ||= { x: gx, y: gy }),
          e = min(1, dt * 11)
        st.x = mix(st.x, gx, e)
        st.y = mix(st.y, gy, e)
        const busy = drawing || w.twork > 0 ? 0.62 : 0.3,
          turnTo = atan2(sin(camA - w.tface), cos(camA - w.tface)),
          face = w.tface + turnTo * busy
        poseMouse(
          rig,
          {
            x: mix(st.x, (T0.x + T1.x) / 2 + 0.1, ck),
            y: mix(st.y, max(T0.y, T1.y) + 0.9, ck),
            speed: w.tspeed,
            face: mix(face, 1.3, ck),
            work: w.twork,
            wind: w.gust,
            cheer: opts.cheer || 0,
          },
          time,
          dt,
          camA,
          mix(upright ? 1.95 : 1.8, 1.3, ck),
        )
        const it = rig.item
        it.rim[0] = 1
        it.rim[1] = 0.55
        it.rim[2] = 0.3
        it.rim[3] = 0.05
        it.fill = fill * mix(0.55, 1.2, ck)
        it.dark = (1 - ck) * (drawing ? 0.26 : 0.1)
        s.items.push(it)
        this.blob(mix(st.x, (T0.x + T1.x) / 2, ck), mix(st.y, T0.y, ck), 0.9, 0.8, [0, 0, 0], 0.75)
      }
    }
    for (let i = 0; i < 3; i++) {
      const m = sim.mice[i]
      if (m.on !== 1) continue
      const rig = this.rig('m' + i, 'thimble')
      if (!rig) continue
      poseMouse(rig, { x: m.x, y: m.y, speed: m.speed, face: m.face, work: m.work, seed: i * 2.7 + 1 }, time, wdt, camA, 0.78)
      rig.item.tint.set(
        [
          [0.5, 0.42, 0.36],
          [0.75, 0.55, 0.4],
          [0.35, 0.37, 0.45],
        ][i],
      )
      rig.item.tint[3] = 0.35
      s.items.push(rig.item)
      this.blob(m.x, m.y, 0.5, 0.45, [0, 0, 0], 0.7)
    }
    for (let i = 0; i < 4; i++) {
      const m = sim.scraps[i]
      if (m.on !== 1) continue
      const rig = this.rig('sc' + i, 't13')
      if (!rig) continue
      poseToy(
        rig,
        13,
        {
          x: m.x,
          y: m.y,
          z: 0,
          speed: m.speed,
          face: m.face,
          vx: 0,
          vy: 0,
          act: (time * 1.3 + i * 0.3) % 1,
          state: 1,
          hp: 0.8,
          over: 0,
          stun: 0,
          flash: 0,
          hits: 0,
        },
        time,
        wdt,
        camA,
      )
      for (let q = 0; q < rig.n * 12; q++) if (q % 4 !== 3) rig.g[q] *= 1
      s.items.push(rig.item)
      this.blob(m.x, m.y, 0.5, 0.45, [0, 0, 0], 0.7)
    }
    if (w.big === 1) {
      const rig = this.rig('softy', 'softy')
      if (rig) {
        poseBig(
          rig,
          { x: w.big_x, y: w.big_y, speed: hypot(w.big_vx, w.big_vy), face: w.big_face, act: w.big_act, scale: 1.12 },
          time,
          wdt,
          camA,
        )
        rig.item.tint[3] = 2
        rig.item.rim.set([1, 0.3, 0.15, 0.18 + w.big_flash])
        s.items.push(rig.item)
        this.blob(w.big_x, w.big_y, 2.4, 2, [0, 0, 0], 0.9)
        this.mark(w.big_x, w.big_y, 1.75, [1, 0.7, 0.35], 0.9, 0, clamp(w.big_hp / max(1, w.big_max)), 24)
      }
    }
    // --- thread
    const near = this.portrait() ? [0.8, 0] : [0.12, 0.8]
    for (let q = 0; q < 10; q++) this.thread(q, sim.threads[q], near, time)
    // --- things in the air
    for (let i = 0; i < 64; i++) {
      const h = sim.shots[i]
      if (h.on === 0) continue
      this.shot(h, time)
    }
    this.furniture(drawing, w, K, time)
    if (this.ghost && !drawing) {
      const a = sim.toys[0],
        b = sim.toys[1]
      if (a.on && b.on) {
        const n = 13,
          u = (time * 0.55) % 1.25
        for (let i = 1; i < n; i++) {
          const q = i / n
          this.sprite(mix(a.x, b.x, q), 0.55, mix(a.y, b.y, q) + 0.5, 0.09, [1, 0.35, 0.22], q < u ? 0.95 : 0.3, 5, 0, 0.4)
        }
        const e = min(1, u),
          x = mix(a.x, b.x, e),
          z = mix(a.y, b.y, e) + 0.5
        this.sprite(x, 0.6, z, 0.55, [1, 0.4, 0.2], 0.7, 0)
        this.sprite(x, 0.6, z, 0.34, [1, 0.85, 0.6], 1, 1)
      }
    }
    this.weather(dt, w, time)
    this.particles(dt, wdt)
    if (this.pointer && drawing) {
      this.blob(w.draw_x, w.draw_y, 1.1, 1.1, [1.1, 0.12, 0.06], 0)
      this.sprite(w.draw_x, 0.95, w.draw_y, 0.42, [1, 0.35, 0.2], 0.8, 0)
      this.sprite(w.draw_x, 0.95, w.draw_y, 0.3, [1, 0.8, 0.6], 1, 1, 0, time * 2)
    }
    if (this.timely) {
      this.timely = max(0, this.timely - dt * 1.7)
    }
    if (this.fortHit) this.fortHit = max(0, this.fortHit - dt * 2)
    this.r.flash[3] *= exp(-dt * 6)
    this.camera(dt, w, opts)
    r.draw(s, time)
  }
  onThread(t, i) {
    for (let j = 0; j < t.n; j++) if (t.node(j) === i) return true
    return false
  }
  cotton(x, y, z, k, seed) {
    const b = new Float32Array(180),
      a = seed * 1.7,
      c = cos(a) * k,
      q = sin(a) * k
    b[0] = c
    b[2] = q
    b[5] = k
    b[8] = -q
    b[10] = c
    b[3] = x
    b[7] = y
    b[11] = z
    this.s.items.push({ m: 'puff', bones: b, shells: 0.5, fur: 0.6, shadow: false })
  }
  thread(q, t, near, time) {
    if (t.on === 0 || t.points < 2) return
    const { rope, f } = this.sim,
      F = this.sim.f,
      base = q * ROPE,
      n = t.points,
      P = (this.P ||= new Float32Array(240 * 3)),
      c = THREAD[t.owner] || THREAD[0],
      draw = t.on === 1
    const strain = clamp(t.strain / max(0.01, t.strength)),
      age = t.on === 2 ? clamp(t.life / 1.5) : 1
    const segs = (n - 1) / 5
    let k = 0
    const lift = j => {
      const s = j / 5,
        a = Math.round(s),
        d = abs(j - a * 5)
      if (a === segs && draw && !t.closed) return 0
      const nd = t.node(a % max(1, t.n))
      const R = nd < 16 ? kinds[nd].r * 0.95 : nd >= 64 && nd < 112 ? 0.35 : 0.25
      return R * [1, 0.62, 0.28, 0.05][d]
    }
    // Smooth through the simulated points.
    const X = i => {
      i = clamp(i, 0, n - 1)
      const l = lift(i)
      return [F[rope.x + base + i] + near[0] * l, F[rope.z + base + i] + l * 0.12, F[rope.y + base + i] + near[1] * l]
    }
    const sub = 3
    let a = X(-1),
      b = X(0),
      d = X(1)
    for (let i = 0; i < n - 1; i++) {
      const e = X(i + 2)
      for (let v = 0; v < sub; v++) {
        const u = v / sub,
          u2 = u * u,
          u3 = u2 * u
        for (let m = 0; m < 3; m++)
          P[k * 3 + m] =
            0.5 * (2 * b[m] + (d[m] - a[m]) * u + (2 * a[m] - 5 * b[m] + 4 * d[m] - e[m]) * u2 + (3 * b[m] - a[m] - 3 * d[m] + e[m]) * u3)
        k++
      }
      a = b
      b = d
      d = e
    }
    P.set(b, k * 3)
    k++
    const vib = strain > 0.7 && !this.reduced.motion ? (strain - 0.7) * 0.12 : 0
    if (vib) for (let i = 0; i < k; i++) P[i * 3 + 1] += sin(i * 1.3 + time * 60) * vib
    const pulse = 0.5 + 0.5 * sin(time * 3 + q),
      hot = strain * strain,
      col = [c[0], mix(c[1], 0.55, hot * 0.6), mix(c[2], 0.3, hot * 0.5)]
    const w = draw ? 0.062 : t.owner === 0 ? 0.056 : t.owner === 3 ? 0.05 : 0.04,
      glow = (draw ? 1.5 : 0.95 + t.pluck * 0.9 + hot * 0.5 * pulse) * age,
      halo = (draw ? 0.75 : 0.34 + t.pluck * 0.5 + hot * 0.3 * pulse) * age
    this.ribbon(P, k, w, col, glow, halo)
    const L = (draw ? 1.05 : 0.55 + t.pluck * 0.8) * age
    for (let i = 0; i < k; i += 4)
      this.blob(P[i * 3], P[i * 3 + 2], 0.85, 0.75, [col[0] * L * 0.42, col[1] * L * 0.42, col[2] * L * 0.42], 0)
    for (let j = 0; j < t.n; j++) {
      const p = X(j * 5)
      this.sprite(p[0], p[1], p[2], t.owner === 0 ? 0.15 : 0.11, [col[0] * 1.5, col[1] + 0.12, col[2] + 0.1], 1, 5, 0, 0.3 + j)
      if (draw) this.sprite(p[0], p[1], p[2], 0.3, [1, 0.3, 0.15], 0.5, 0)
    }
    // Shapes: what the thread encloses.
    const shp = draw ? this.sim.w.draw_shape : t.shape
    if ((shp >= 2 && t.closed) || (draw && shp >= 2)) {
      const cs = [
          [1, 0.55, 0.25],
          [1, 0.55, 0.25],
          [0.45, 0.72, 1],
          [1, 0.45, 0.3],
          [1, 0.7, 0.3],
          [1, 0.88, 0.45],
        ][shp],
        al = draw ? 0.5 : 0.28 * age
      let cx = 0,
        cy = 0
      const pts = []
      for (let j = 0; j < t.n; j++) {
        const p = X(j * 5)
        pts.push(p)
        cx += p[0] / t.n
        cy += p[2] / t.n
      }
      for (let j = 0; j < pts.length; j++) {
        const a = pts[j],
          b = pts[(j + 1) % pts.length]
        for (const p of [
          [cx, cy],
          [a[0], a[2]],
          [b[0], b[2]],
        ])
          this.s.fills.push(p[0], 0.03, p[1], ...cs, al)
      }
    }
  }
  shot(h, time) {
    const u = clamp(h.t / max(0.01, h.span)),
      x = h.x,
      z = h.y,
      y = h.z,
      k = h.on
    if (k === 1 || k === 7) {
      this.cotton(x, y, z, 0.55, floor(time * 8))
      this.sprite(x, y, z, 0.1, COTTON, 0.3, 2)
    } else if (k === 2) this.sprite(x, y, z, 0.17, [0.95, 0.45, 0.2], 1, 8, 0, time * 12)
    else if (k === 3) {
      this.sprite(x, y, z, 0.19, [0.75, 0.92, 1], 1, 8, 0, time * 8)
      this.sprite(x, y, z, 0.35, [0.4, 0.7, 1], 0.35, 0)
    } else if (k === 4) {
      this.sprite(x, y, z, 0.2, [0.3, 0.45, 0.58], 1, 7)
      this.blob(x, z, 0.5, 0.4, [0, 0, 0], 0.4)
    } else if (k === 5) this.sprite(x, y, z, 0.24, [0.85, 0.87, 0.95], 1, 9, 0, atan2(h.ty - h.sy, h.tx - h.sx) * -1)
    else if (k === 6) {
      this.cotton(x, y, z, 1.25, floor(time * 6))
      this.sprite(x, y + 0.25, z, 0.2, [1, 0.6, 0.2], 0.9, 1, 0, time * 5)
    } else if (k === 8) this.sprite(x, y, z, 0.4, [1, 0.45, 0.12], 0.9, 1, 0, time * 9)
    else {
      this.cotton(x, y, z, 0.6, floor(time * 7))
      this.sprite(x, y, z, 0.35, [1, 0.55, 0.25], 0.5, 0)
    }
    this.blob(x, z, 0.3, 0.26, [0, 0, 0], 0.3)
  }
  furniture(drawing, w, K, time) {
    if (this.wires)
      for (const [x, y] of posts) {
        this.mark(x, y, 0.75, [1, 0.5, 0.3], drawing ? 0.85 : 0.32, 6)
        if (drawing) this.sprite(x, 0.8, y, 0.22, [1, 0.4, 0.25], 0.7 + 0.3 * sin(time * 6), 1)
      }
    if (w.stage >= 2 && w.stage < 4)
      for (let i = 0; i < 5; i++)
        if (!w.seam_done(i) && (i < 4 || w.stage === 3)) {
          const x = w.seam_x(i),
            z = w.seam_y(i),
            y = i === 4 ? 1.5 : 1.9,
            p = 0.5 + 0.5 * sin(time * 5 + i)
          this.sprite(x + 0.25, y, z + 0.3, 0.62 + p * 0.12, [1, 0.3, 0.18], 0.9, 4)
          this.sprite(x + 0.25, y, z + 0.3, 0.25, [1, 0.55, 0.3], 0.9, 5, 0, 0.2)
        }
  }
  weather(dt, w, time) {
    const q = this.quality
    if (this.reduced.motion && !w.gust) {
    }
    if (this.look.rainy > 0.02)
      for (let i = 0; i < (this.out ? 9 : 3) * q; i++)
        if (random() < this.look.rainy) {
          const x = rnd(20, 5),
            z = rnd(11.5, -1)
          this.parts.push({
            x,
            y: 7,
            z,
            vx: 0,
            vz: 0,
            vy: -9,
            g: 6,
            s: 0.06,
            k: 7,
            c: [0.45, 0.6, 0.75],
            life: 0.62,
            a: 0,
            r: 0,
            w: 0,
            d: 0,
            tall: 2.6,
            drop: 1,
          })
        }
    if (w.gust > 0.01)
      for (let i = 0; i < 4 * q; i++)
        this.parts.push({
          x: rnd(22, 12),
          y: rnd(2.6, 0.2),
          z: rnd(11, 0),
          vx: -rnd(15, 9),
          vz: rnd(0.6, -0.6),
          vy: 0,
          g: 0,
          s: rnd(0.5, 0.25),
          k: random() < 0.2 ? 2 : 3,
          c: [0.5, 0.58, 0.68],
          life: 1.1,
          a: 0,
          r: 0,
          w: 1,
          d: 0,
          tall: 0.35,
        })
    if (w.gust_warn > 0) this.sprite(18.6, 1.6, 5.5, 1.6, [0.6, 0.75, 1], 0.3 + 0.3 * sin(time * 10), 4)
    if (w.suck > 0.01)
      for (let i = 0; i < 3 * q; i++) {
        const b = this.sim.foes.find(f => f.on === 1 && f.kind === 19)
        if (b) {
          const a = rnd(PI * 1.5, PI * 0.5),
            d = rnd(7, 3)
          this.parts.push({
            x: b.x + cos(a) * d,
            y: rnd(1.4, 0.1),
            z: b.y + sin(a) * d,
            hx: b.x - 1,
            hy: 0.3,
            hz: b.y,
            s: rnd(0.12, 0.05),
            k: 2,
            c: DUSTC,
            life: 0.8,
            a: 0,
            r: 0,
            w: 4,
            home: 1,
          })
        }
      }
    // Motes in the lamplight.
    const n = this.reduced.motion ? 12 : 46 * q
    for (let i = 0; i < n; i++) {
      const a = i * 12.9898,
        x = ((i * 7.13 + time * 0.12 * (1 + (i % 3))) % 22) - 1,
        y = 0.6 + ((i * 3.77 + sin(time * 0.3 + a) * 0.5) % 4.6),
        z = ((i * 5.31 + time * 0.07) % 12) - 0.5
      const l = exp(-hypot(x - 3, y - 2, z - 5.5) * 0.16)
      this.sprite(x, y, z, 0.022 + 0.02 * (i % 3), [1, 0.72, 0.42], (0.25 + 0.35 * sin(time * 0.9 + a)) * (0.25 + l * 1.7), 0)
    }
  }
  particles(dt, wdt) {
    const P = this.parts,
      S = this.s
    let k = 0
    for (const p of P) {
      p.a += dt
      if (p.a >= p.life) continue
      P[k++] = p
      const u = p.a / p.life
      if (p.home) {
        const e = u * u
        this.sprite(
          mix(p.x, p.hx, e),
          mix(p.y, p.hy, e) + sin(u * PI) * 0.5,
          mix(p.z, p.hz, e),
          p.s * (1 - u * 0.4),
          p.c,
          min(1, u * 4),
          p.k,
          p.r,
          p.r + u * p.w,
        )
        continue
      }
      const dr = exp(-p.d * dt)
      p.vx *= dr
      p.vz *= dr
      p.vy -= p.g * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      if (p.drop && p.y < 0.05) {
        p.a = p.life
        if (random() < 0.5) this.waves.push({ x: p.x, z: p.z, r: 0.22, c: [0.4, 0.55, 0.7], a: 0, life: 0.3, dim: 1 })
        continue
      }
      if (p.fly) {
        const e = ease(clamp((u - 0.35) / 0.65))
        if (e > 0) {
          const f = this.flyTo || [9.6, 6, 1]
          this.sprite(mix(p.x, f[0], e), mix(p.y, f[1], e), mix(p.z, f[2], e), p.s * (1 - e * 0.4), p.c, 1 - e * 0.5, p.k, p.r, p.a * 4)
          continue
        }
      }
      if (p.y < 0.06 && p.g > 0) {
        p.y = 0.06
        p.vy *= -0.4
      }
      this.sprite(p.x, p.y, p.z, p.s * (1 + p.grow * u * 2), p.c, (1 - u) * (p.k === 3 ? 0.75 : 1), p.k, p.r, p.r + p.a * p.w, p.tall || 1)
    }
    P.length = k
    k = 0
    for (const p of this.puffs) {
      p.a += dt
      if (p.a >= p.life) continue
      this.puffs[k++] = p
      p.vy -= 5.2 * dt
      const dr = exp(-1.1 * dt)
      p.vx *= dr
      p.vz *= dr
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      if (p.y < p.s * 0.5) {
        p.y = p.s * 0.5
        p.vy *= -0.35
        p.vx *= 0.8
        p.vz *= 0.8
      }
      const q = min(1, (p.life - p.a) * 4) * p.s * 3.4
      const a = p.rx + p.a * p.w,
        b = new Float32Array(180),
        c = cos(a) * q,
        d = sin(a) * q
      b[0] = c
      b[1] = -d
      b[4] = d
      b[5] = c
      b[10] = q
      b[3] = p.x
      b[7] = p.y
      b[11] = p.z
      S.items.push({
        m: 'puff',
        bones: b,
        shells: 0.4,
        fur: 0.5,
        shadow: false,
        tint: p.col === COTTON ? null : (p.tn ||= new Float32Array([...p.col, 0.8])),
      })
    }
    this.puffs.length = k
    k = 0
    for (const p of this.waves) {
      p.a += dt
      if (p.a >= p.life) continue
      this.waves[k++] = p
      const u = p.a / p.life
      this.mark(p.x, p.z, p.r, p.c, p.dim ? 0.4 : 1, 2, 1 - (1 - u) * (1 - u), 0, 0.035)
    }
    this.waves.length = k
  }
  mood(dt, w, K, o) {
    const night = K.night,
      key = o.light || (w.phase === 6 || w.stage === 4 ? 'dawn' : K.mode === 1 ? 'last' : this.out ? 'lawn' : CH[min(4, floor(night / 6))]),
      G = LIGHT[key],
      L = this.r.light,
      k = min(1, dt * (this.first ? 0.9 : 60))
    this.first = 1
    for (const n of ['sunC', 'rimC', 'ambW', 'ambC', 'fog', 'sky0', 'sky1', 'lampC', 'grade'])
      for (let i = 0; i < 3; i++) this.look[n][i] = mix(this.look[n][i], G[n][i], k)
    for (const n of ['moon', 'dust']) this.look[n] = mix(this.look[n], G[n], k)
    this.look.rainy = mix(
      this.look.rainy || 0,
      key === 'rain' || key === 'lawn' || (key === 'last' && w.stage < 3) ? (w.rain > 0 ? 1 : 0.35) : 0,
      min(1, dt),
    )
    const fl = this.reduced.flash ? 1 : 0.94 + 0.06 * sin(this.t * 11) * sin(this.t * 7.3) - (w.gust > 0 ? 0.2 * abs(sin(this.t * 17)) : 0)
    for (const n of ['sunC', 'rimC', 'ambW', 'ambC', 'fog', 'sky0', 'sky1', 'grade']) L[n] = this.look[n]
    L.lampC = this.look.lampC.map(v => v * fl)
    L.moon = this.look.moon
    L.dust = this.look.dust
    L.rain = this.look.rainy
    L.grey = mix(L.grey, w.phase === 3 ? 0.6 : 0, min(1, dt * 2))
    L.exposure = mix(L.exposure, o.cover ? 1.5 : o.dim ? 0.55 : 1, min(1, dt * 4))
  }
  camera(dt, w, o) {
    const r = this.r,
      asp = (this.aspect = (r.fixed ? r.fixed[0] / r.fixed[1] : r.canvas.clientWidth / max(1, r.canvas.clientHeight)) || 1.6),
      c = this.cam
    this.shake = max(0, this.shake - dt * 1.9)
    const sh = this.reduced.motion ? 0 : this.shake * this.shake,
      sx = (sin(this.t * 47) + sin(this.t * 31)) * 0.16 * sh,
      sy = (sin(this.t * 53) + cos(this.t * 37)) * 0.16 * sh
    const breathe = this.reduced.motion ? 0 : sin(this.t * 0.22) * 0.12
    if (o.view) {
      r.view = { ...o.view, eye: [o.view.eye[0] + sx + breathe, o.view.eye[1] + sy, o.view.eye[2]] }
      return
    }
    this.coverK = o.cover ? 1 : max(0, (this.coverK || 0) - dt * (this.reduced.motion ? 9 : 0.85))
    const F = this.focus || { x: 0, z: 0, zoom: 1 }
    c.zoom = mix(c.zoom, F.zoom, min(1, dt * 2.4))
    c.sx = mix(c.sx, F.x, min(1, dt * 2.4))
    c.sy = mix(c.sy, F.z, min(1, dt * 2.4))
    if (asp < 0.92) {
      // Tall screens look down the attic: the fort at the top, trouble from below.
      const fov = 0.6,
        need = 11.6 / 2 / (Math.tan(fov / 2) * asp),
        dist = max(24, need * 1.06) / c.zoom,
        at = [mix(9.2, c.sx, 1 - 1 / c.zoom), 0.4, mix(5.5, c.sy, 1 - 1 / c.zoom)],
        p = 0.9
      r.view = {
        eye: [at[0] + cos(p) * dist + sx, at[1] + sin(p) * dist, at[2] + sy + breathe],
        at: [at[0] + sx * 0.5, at[1], at[2] + sy * 0.5],
        fov,
        up: [0, 1, 0],
        shift: [0, o.shiftV ?? -0.04],
      }
    } else {
      const fov = 0.46,
        half = 10.3,
        need = half / (Math.tan(fov / 2) * asp),
        tallNeed = (8.0 / Math.tan(fov / 2)) * 0.62,
        dist = max(need * 0.98, tallNeed) / c.zoom,
        at = [mix(9.6, c.sx, 1 - 1 / c.zoom), 0.5, mix(5.15, c.sy, 1 - 1 / c.zoom)],
        p = 0.8
      r.view = {
        eye: [at[0] + breathe + sx, at[1] + sin(p) * dist + sy, at[2] + cos(p) * dist],
        at: [at[0] + sx * 0.5, at[1] + sy * 0.5, at[2]],
        fov,
        up: [0, 1, 0],
        shift: [o.shiftH ?? 0, o.shiftV ?? 0],
      }
    }
    // The first screen looks the toys in the eye, then lifts back to the table.
    if (this.coverK > 0) {
      const k = ease(this.coverK),
        T = this.sim.toys,
        side = asp > 1.6 && innerHeight < 480 ? 1.9 : 0,
        a = T[0],
        b = T[1].on ? T[1] : T[0],
        tall = asp < 0.92,
        C = [(a.x + b.x) / 2, (a.y + b.y) / 2],
        v = r.view,
        D = tall ? 16.2 : 9.6,
        c0 = {
          eye: [C[0] - side - (tall ? 0.6 : 1.4) + breathe * 2, tall ? 2.6 : 2.1, C[1] + D],
          at: [C[0] - side - (tall ? 0.15 : 0.2), tall ? 1.7 : 1.95, C[1]],
          fov: 0.5,
        }
      for (const n of ['eye', 'at']) v[n] = v[n].map((q, i) => mix(q, c0[n][i], k))
      v.fov = mix(v.fov, c0.fov, k)
      r.blur = mix((this.blur0 ??= r.blur), 0, k)
    } else if (this.blur0 !== undefined) r.blur = this.blur0
  }
}
