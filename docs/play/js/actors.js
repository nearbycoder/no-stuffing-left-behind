// Puppetry. The Blood world says where everyone is and what they are doing;
// this decides how a stuffed thing would look doing it.
import { clamp, mix, ease } from './gl.js'
const { sin, cos, PI, abs, hypot, atan2, max, min, exp } = Math
const wrapA = a => {
  while (a > PI) a -= 2 * PI
  while (a < -PI) a += 2 * PI
  return a
}
const pulse = (t, a, b) => (t <= a || t >= b ? 0 : sin(((t - a) / (b - a)) * PI))

/** Bones as three rows each, ready for the shader. */
export class Rig {
  constructor(model) {
    this.m = model
    const n = (this.n = model.bones.length)
    this.g = new Float32Array(45 * 4)
    this.r = Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, sx: 1, sy: 1, sz: 1 }))
    this.b = Object.fromEntries(model.bones.map((b, i) => [b.name, this.r[i]]))
    this.sp = {}
  }
  rest() {
    for (const r of this.r) {
      r.x = r.y = r.z = r.tx = r.ty = r.tz = 0
      r.sx = r.sy = r.sz = 1
    }
  }
  /** World placement: position, yaw, pitch (z), roll (x), scale. */
  solve(px, py, pz, yaw, pitch, roll, sx, sy, sz) {
    const g = this.g,
      root = rows(yaw, pitch, roll, sx, sy, sz)
    root[3] = px
    root[7] = py
    root[11] = pz
    for (let i = 0; i < this.n; i++) {
      const b = this.m.bones[i],
        r = this.r[i],
        P = b.parent < 0 ? root : g.subarray(b.parent * 12, b.parent * 12 + 12),
        [ax, ay, az] = b.at
      const L = rows(r.y, r.z, r.x, r.sx, r.sy, r.sz)
      const tx = ax + r.tx - (L[0] * ax + L[1] * ay + L[2] * az),
        ty = ay + r.ty - (L[4] * ax + L[5] * ay + L[6] * az),
        tz = az + r.tz - (L[8] * ax + L[9] * ay + L[10] * az)
      for (let k = 0; k < 3; k++) {
        const a = P[k * 4],
          c = P[k * 4 + 1],
          d = P[k * 4 + 2],
          o = i * 12 + k * 4
        g[o] = a * L[0] + c * L[4] + d * L[8]
        g[o + 1] = a * L[1] + c * L[5] + d * L[9]
        g[o + 2] = a * L[2] + c * L[6] + d * L[10]
        g[o + 3] = a * tx + c * ty + d * tz + P[k * 4 + 3]
      }
    }
  }
  /** Where a point on the cloth is now. */
  at(bone, p) {
    const g = this.g,
      o = bone * 12
    return [0, 4, 8].map(k => g[o + k] * p[0] + g[o + k + 1] * p[1] + g[o + k + 2] * p[2] + g[o + k + 3])
  }
  /** A floppy joint: chases a target angle with overshoot. */
  spring(key, target, dt, k = 90, d = 7) {
    const s = (this.sp[key] ||= { v: 0, a: target })
    const h = min(dt, 1 / 30)
    for (let i = 0; i < 2; i++) {
      s.v += (((target - s.a) * k - s.v * d) * h) / 2
      s.a += (s.v * h) / 2
    }
    s.a = clamp(s.a, target - 1.6, target + 1.6)
    return s.a
  }
}
const T = new Float32Array(12)
function rows(y, z, x, sx, sy, sz) {
  // Ry * Rz * Rx * S
  const cy = cos(y),
    sY = sin(y),
    cz = cos(z),
    sZ = sin(z),
    cx = cos(x),
    sX = sin(x)
  T[0] = cy * cz * sx
  T[1] = (-cy * sZ * cx + sY * sX) * sy
  T[2] = (cy * sZ * sX + sY * cx) * sz
  T[3] = 0
  T[4] = sZ * sx
  T[5] = cz * cx * sy
  T[6] = -cz * sX * sz
  T[7] = 0
  T[8] = -sY * cz * sx
  T[9] = (sY * sZ * cx + cy * sX) * sy
  T[10] = (-sY * sZ * sX + cy * cx) * sz
  T[11] = 0
  return T.slice()
}

// How each toy carries itself: stride, bounce, lean, sway, weight, idle habit.
const WAY = [
  { st: 5.2, bo: 0.07, sw: 0.1, idle: 'proud', hit: 'slash' },
  { st: 6.5, bo: 0.06, sw: 0.05, idle: 'tremble', hit: 'sling' },
  { st: 6, bo: 0.03, sw: 0.2, idle: 'snap', hit: 'bite' },
  { st: 7, bo: 0.05, sw: 0.09, idle: 'snuffle', hit: 'ram' },
  { st: 7, bo: 0.05, sw: 0.06, idle: 'groom', hit: 'claw' },
  { st: 5.5, bo: 0.1, sw: 0.1, idle: 'beat', hit: 'cymbal' },
  { st: 3.6, bo: 0.04, sw: 0.07, idle: 'slow', hit: 'stomp' },
  { st: 6, bo: 0.07, sw: 0.06, idle: 'chew', hit: 'ram' },
  { st: 7, bo: 0.02, sw: 0.24, idle: 'waddle', hit: 'throw' },
  { st: 5, bo: 0.05, sw: 0.12, idle: 'wave', hit: 'slap' },
  { st: 5, bo: 0.08, sw: 0.05, idle: 'sway', hit: 'spin' },
  { st: 4, bo: 0.04, sw: 0.05, idle: 'gaze', hit: 'neck' },
  { st: 5, bo: 0.3, sw: 0.04, idle: 'gulp', hit: 'hop' },
  { st: 6, bo: 0.16, sw: 0.12, idle: 'yap', hit: 'neck' },
  { st: 5.4, bo: 0.06, sw: 0.09, idle: 'puff', hit: 'breath' },
  { st: 4, bo: 0.06, sw: 0.06, idle: 'flutter', hit: 'dust' },
]
export const TOY_SCALE = 1.36

/** o: {x,y,z,speed,face,vx,vy,act,state,hp(0-1),over,stun,flash,wet,lead,link,cheer,calmCam} */
export function poseToy(rig, i, o, time, dt, cam) {
  const w = WAY[i],
    b = rig.b,
    s = (rig.s ||= { ph: i * 1.7, sq: 0, sv: 0, face: o.face, pvx: 0, pvy: 0, ax: 0, ay: 0, look: 0, hop: 0, blink: 0, down: 0, tilt: 0 })
  rig.rest()
  const t = time + i * 3.17,
    sad = clamp((0.55 - o.hp) / 0.55),
    run = clamp(o.speed / 1.6)
  s.ph += min(o.speed, 6) * w.st * dt * 0.55
  // Turn a shoulder to the player, so faces are seen.
  s.face += wrapA(o.face - s.face) * min(1, dt * 10)
  const away = wrapA(cam - s.face)
  const face = s.face + clamp(away, -1.9, 1.9) * (abs(away) > 2.5 ? 0.3 : 0.46)
  // Acceleration drives every floppy part.
  const ax = clamp((o.vx - s.pvx) / max(dt, 0.008), -30, 30),
    ay = clamp((o.vy - s.pvy) / max(dt, 0.008), -30, 30)
  s.pvx = o.vx
  s.pvy = o.vy
  s.ax = mix(s.ax, ax, 0.25)
  s.ay = mix(s.ay, ay, 0.25)
  const fwd = s.ax * cos(s.face) + s.ay * sin(s.face),
    side = -s.ax * sin(s.face) + s.ay * cos(s.face)
  const flop = clamp(-fwd * 0.035 - run * 0.22, -1, 1),
    bob = abs(sin(s.ph)),
    A = o.act,
    hit = o.state === 1 && A > 0
  // Squash and stretch, on a spring that events can kick.
  s.sv += (-s.sq * 260 - s.sv * 13) * min(dt, 0.033)
  s.sq = clamp(s.sq + s.sv * min(dt, 0.033), -0.4, 0.4)
  let sy = 1 + s.sq + sin(t * 2.1) * 0.012 * (1 - run),
    px = 0,
    py = bob * w.bo * run,
    pitch = -run * 0.1,
    roll = sin(s.ph) * w.sw * run * 0.5,
    yaw = 0,
    sc = TOY_SCALE * (o.big || 1) * (1 + o.over * 0.16)
  const head = b.head || b.body,
    body = b.body
  // Hurt toys sag, favour one side, and look at the floor.
  body.z -= sad * 0.16
  body.x += sad * 0.13 * (i % 2 ? 1 : -1)
  head.z -= sad * 0.3
  head.x += sad * 0.16
  sy *= 1 - sad * 0.07
  if (sad > 0.3) {
    roll += sin(t * 3.1) * 0.025 * sad
  }
  // Legs and arms.
  const leg = (r, p) => {
    if (r) {
      r.z += sin(p) * 0.75 * run
      r.ty += max(0, cos(p)) * 0.05 * run
    }
  }
  leg(b.legL, s.ph)
  leg(b.legR, s.ph + PI)
  leg(b.fL, s.ph)
  leg(b.fR, s.ph + PI)
  leg(b.bL, s.ph + PI)
  leg(b.bR, s.ph)
  if (b.armL && b.legL) {
    b.armL.z += sin(s.ph + PI) * 0.5 * run - sad * 0.2
    b.armR.z += sin(s.ph) * 0.5 * run - sad * 0.2
    b.armL.x -= 0.06 - sin(t * 1.9) * 0.03
    b.armR.x += 0.06 - sin(t * 1.9) * 0.03
  }
  for (let k = 0; k < 8; k++) {
    const r = b['t' + k]
    if (r) {
      r.z += sin(t * 2.4 + k * 1.7) * 0.13 + sin(s.ph + k * 2.3) * 0.3 * run
      r.y += sin(t * 1.7 + k) * 0.12
    }
  }
  // Look at whatever matters.
  if (o.look != null) s.look = mix(s.look, clamp(wrapA(o.look - s.face), -0.8, 0.8), min(1, dt * 6))
  else s.look *= 0.96
  head.y -= s.look * 0.5 + clamp(wrapA(cam - face), -1.3, 1.3) * 0.3 * (abs(away) > 2.5 ? 0.4 : 1)
  head.z += sin(t * 1.3) * 0.025
  body.x += clamp(side * 0.01, -0.15, 0.15)
  // Idle habits, seldom and brief.
  const cyc = (t * 0.23) % 1,
    idle = (1 - run) * (1 - sad) * (o.state === 0 ? 1 : 0),
    beat = pulse(cyc, 0.5, 0.72) * idle
  if (w.idle === 'proud') {
    body.z += 0.07 * idle
    head.z += beat * 0.25
    head.y += sin(cyc * 60) * 0.1 * beat
    if (b.sword) b.armR.z += beat * 1.3
  }
  if (w.idle === 'tremble') {
    const j = (0.35 + sad) * (1 - run)
    body.x += sin(t * 34) * 0.018 * j
    head.x += sin(t * 31) * 0.03 * j
    head.y += sin(t * 1.1) * 0.35 * idle
  }
  if (w.idle === 'snap' && b.jaw) {
    b.jaw.z -= max(0, sin(t * 9)) * 0.35 * beat
    head.y += sin(t * 0.9) * 0.25 * idle
  }
  if (w.idle === 'snuffle') {
    head.z += sin(t * 13) * 0.06 * beat
    head.y += sin(t * 0.8) * 0.2 * idle
  }
  if (w.idle === 'groom' && b.armL) {
    b.armL.z += beat * 1.7
    head.x += beat * 0.3
    head.z -= beat * 0.2
  }
  if (w.idle === 'beat') {
    const q = sin(t * 7.5)
    body.z += q * 0.035
    head.x += sin(t * 3.75) * 0.09
    b.armL.y -= 0.35 + 0.25 * q
    b.armR.y += 0.35 + 0.25 * q
    b.armL.z += 0.5
    b.armR.z += 0.5
    sy += abs(q) * 0.02
  }
  if (w.idle === 'slow') {
    head.z += sin(t * 0.8) * 0.05
    if (b.earL) {
      b.earL.y += sin(t * 1.4) * 0.22
      b.earR.y -= sin(t * 1.4) * 0.22
    }
    if (b.trunk) {
      b.trunk.z += sin(t * 1.1) * 0.14
      b.trunk2.z += sin(t * 1.1 - 0.8) * 0.2 + beat * 0.8
    }
  }
  if (w.idle === 'chew') {
    head.z += sin(t * 8) * 0.025
    head.x += sin(t * 4) * 0.03
  }
  if (w.idle === 'waddle' && b.armL) {
    b.armL.x -= 0.25 + sin(t * 5) * 0.12 * beat
    b.armR.x += 0.25 + sin(t * 5) * 0.12 * beat
  }
  if (w.idle === 'sway') {
    roll += sin(t * 1.6) * 0.05
    if (b.armL) {
      b.armL.z += beat * 1.2
      b.armR.z += beat * 1.2
    }
  }
  if (w.idle === 'gaze') {
    if (b.neck) {
      b.neck.z += sin(t * 0.7) * 0.06
      b.neck2.z += sin(t * 0.7 + 0.5) * 0.06
    }
    head.y += sin(t * 0.5) * 0.5 * idle
  }
  if (w.idle === 'gulp') {
    sy += max(0, sin(t * 2.6)) * 0.035
    py += max(0, sin(s.ph)) * 0.35 * run
  }
  if (w.idle === 'yap') {
    if (b.jaw) b.jaw.z -= max(0, sin(t * 11)) * 0.3 * (beat + 0.15)
    if (b.neck) b.neck.x += sin(t * 1.8) * 0.13
    py += max(0, sin(s.ph)) * 0.18 * run
  }
  if (w.idle === 'puff') {
    sy += beat * 0.05
    head.z += beat * 0.3
  }
  for (const k of ['wingL', 'hindL', 'wingR', 'hindR']) {
    const r = b[k]
    if (!r) continue
    const l = k.endsWith('L') ? 1 : -1,
      f = sin(t * (4 + run * 9 + (hit ? 14 : 0))) * (0.3 + run * 0.25) * (1 - sad * 0.6)
    r.y -= l * (0.3 + f + sad * 0.7)
  }
  // Striking: wind up, let go, recover.
  if (hit) {
    const up = ease(clamp(A / 0.38)) * (1 - ease(clamp((A - 0.38) / 0.14))),
      go = pulse(A, 0.36, 0.8),
      k = w.hit
    if (k === 'slash') {
      b.armR.z += up * 2.4 - go * 0.9
      b.armR.x -= up * 0.3
      if (b.sword) b.sword.z += up * 0.4 - go * 1.0
      body.y += up * 0.35 - go * 0.5
      px += go * 0.35
      pitch -= go * 0.2 - up * 0.12
    } else if (k === 'sling') {
      b.armL.z += 1.3
      b.armR.z += 1.3 + go * 0.4
      b.armR.tx -= up * 0.22
      body.z += up * 0.16 - go * 0.08
      head.z += up * 0.1
      px -= go * 0.08
    } else if (k === 'bite') {
      if (b.jaw) b.jaw.z -= up * 0.75
      head.z += up * 0.4 - go * 0.2
      px += go * 0.55 - up * 0.12
      sy += up * 0.05
      if (b.tail) b.tail.y += sin(A * 20) * 0.4
    } else if (k === 'ram') {
      px += go * 0.5 - up * 0.2
      pitch += up * 0.14 - go * 0.26
      head.z -= up * 0.25
    } else if (k === 'claw') {
      const l = floor2(o.hits) ? 'armL' : 'armR'
      b[l].z += up * 2.2 + go * 0.4
      b[l].y += (l === 'armL' ? 1 : -1) * go * 0.9
      px += go * 0.4
      body.y += (l === 'armL' ? 1 : -1) * go * 0.4
      py += go * 0.16
    } else if (k === 'cymbal') {
      b.armL.y += up * 0.8 - go * 0.75
      b.armR.y -= up * 0.8 - go * 0.75
      b.armL.z += 0.7
      b.armR.z += 0.7
      sy += go * 0.1
      py += go * 0.1
    } else if (k === 'stomp') {
      pitch += up * 0.42 - go * 0.1
      py += up * 0.12
      if (b.trunk) {
        b.trunk.z += up * 1.1
        b.trunk2.z += up * 0.9
      }
      if (b.fL) {
        b.fL.z += up * 0.9
        b.fR.z += up * 0.9
      }
      sy -= pulse(A, 0.5, 0.8) * 0.16
    } else if (k === 'throw') {
      b.armR.z += up * 2.6 - go * 0.7
      body.z += up * 0.14 - go * 0.24
      roll += go * 0.1
    } else if (k === 'slap') {
      for (let q = 0; q < 8; q++) {
        const r = b['t' + q]
        r.z += q < 2 || q > 5 ? up * 1.1 - go * 0.5 : up * 0.2
        r.ty += up * 0.06
      }
      sy += up * 0.12 - go * 0.12
      py += up * 0.1
    } else if (k === 'spin') {
      yaw += ease(A) * PI * 4
      py += go * 0.14
      if (b.armL) {
        b.armL.x -= 1.2 * go
        b.armR.x += 1.2 * go
      }
    } else if (k === 'neck') {
      if (b.neck) {
        b.neck.z += up * 0.55 - go * 0.85
        if (b.neck2) b.neck2.z += up * 0.4 - go * 0.7
      }
      head.z += go * 0.5
      px += go * 0.18
    } else if (k === 'hop') {
      py += pulse(A, 0.15, 0.6) * 0.9
      sy += pulse(A, 0.15, 0.45) * 0.18 - pulse(A, 0.56, 0.8) * 0.28
      px += go * 0.2
    } else if (k === 'breath') {
      head.z += up * 0.4 - go * 0.22
      if (b.jaw) b.jaw.z -= go * 0.5
      sy += up * 0.08
      pitch += up * 0.08 - go * 0.1
      if (b.wingL) {
        b.wingL.x -= up * 0.5
        b.wingR.x += up * 0.5
      }
    } else if (k === 'dust') {
      py += up * 0.25
      pitch -= go * 0.3
      px += go * 0.2
    }
  }
  if (o.state === 3) {
    yaw += time * 17
    for (const k of ['armL', 'armR']) if (b[k]) b[k].x += k === 'armL' ? -1.35 : 1.35
    roll += 0.08
  }
  if (o.state === 4) {
    pitch -= 0.35
    sy *= 1.1
    for (const k of ['armL', 'armR']) if (b[k]) b[k].z += 2.2
  }
  // Links tug everyone upright and pleased.
  if (o.link && o.state === 0) {
    py += abs(sin(t * 4.2)) * 0.035 * idle
    body.z += 0.04
  }
  if (o.cheer > 0) {
    const c = o.cheer
    py += abs(sin(t * 8)) * 0.34 * c
    for (const [k, l] of [
      ['armL', -1],
      ['armR', 1],
    ])
      if (b[k]) {
        b[k].z += 2.5 * c
        b[k].x += l * 0.5 * c
      }
    head.z += 0.25 * c
    sy += sin(t * 16) * 0.05 * c
  }
  // Pegged out to dry, or held up by two small hands.
  if (o.hang) {
    pitch = 0
    for (const [k, l] of [
      ['armL', -1],
      ['armR', 1],
    ])
      if (b[k]) {
        b[k].z += 2.75
        b[k].x += l * 0.25
      }
    for (const [k, l] of [
      ['legL', 1],
      ['legR', -1],
    ])
      if (b[k]) b[k].z += sin(t * 1.6 + l) * 0.16 - 0.1
    head.z -= 0.16
    roll += sin(t * 1.35) * 0.05
    sy *= 1.03
  }
  if (o.held) {
    for (const [k, l] of [
      ['armL', -1],
      ['armR', 1],
    ])
      if (b[k]) {
        b[k].x += l * 0.55
        b[k].z += 0.3
      }
    for (const [k, l] of [
      ['legL', 1],
      ['legR', -1],
    ])
      if (b[k]) b[k].z += sin(t * 1.2 + l) * 0.1 + 0.15
  }
  if (o.stun > 0) {
    roll += sin(t * 12) * 0.1
    head.x += sin(t * 7) * 0.4
    head.z -= 0.2
  }
  if (o.flash > 0) {
    px -= o.flash * 0.16
    pitch += o.flash * 0.2
  }
  // Flopped: a toy with not enough inside.
  s.down = mix(s.down, o.state === 2 ? 1 : 0, min(1, dt * 7))
  const d = s.down
  if (d > 0.01) {
    roll = mix(roll, i % 2 ? 1.35 : -1.35, d)
    pitch *= 1 - d
    sy = mix(sy, 0.84, d)
    py = mix(py, 0.16, d)
    for (const [k, v] of [
      ['armL', 0.9],
      ['armR', -0.6],
      ['legL', 0.5],
      ['legR', -0.4],
    ])
      if (b[k]) b[k].z = mix(b[k].z, v, d)
    head.z = mix(head.z, -0.5, d)
    head.x = mix(head.x, 0.3, d)
  }
  // Floppy parts.
  const F = (k, zt, xt, st, da) => {
    const r = b[k]
    if (r) {
      r.z += rig.spring(k + 'z', zt, dt, st, da)
      r.x += rig.spring(k + 'x', xt, dt, st, da)
    }
  }
  const up = -s.sv * 0.04
  F('earL', flop * 1.1 + up, clamp(side * 0.02, -0.5, 0.5) + sad * 0.35, 120, 6)
  F('earR', flop * 1.1 + up, clamp(side * 0.02, -0.5, 0.5) - sad * 0.35, 120, 6)
  if (i === 1) {
    const l = b.earL,
      r = b.earR
    if (l) {
      l.z += up * 1.5 + bob * run * 0.3
      r.z += up * 1.5 + bob * run * 0.25
    }
  }
  const wag = sin(t * (3 + run * 5)) * (0.2 + (o.link ? 0.2 : 0)) * (1 - sad * 0.8)
  if (b.tail) {
    b.tail.y += wag
    b.tail.z += rig.spring('tz', flop * 0.8 - sad * 0.4, dt, 80, 6)
  }
  if (b.tail2) {
    b.tail2.y += sin(t * (3 + run * 5) - 0.9) * 0.3 * (1 - sad * 0.8)
    b.tail2.z += rig.spring('t2z', flop, dt, 50, 5)
  }
  F('shield', flop * 0.4, up, 120, 7)
  const wide = 1 + (1 - sy) * 0.55,
    W = sc * wide * (1 + o.over * 0.13)
  const fx = cos(s.face),
    fz = sin(s.face)
  rig.solve(o.x + fx * px, o.z + py * sc, o.y + fz * px, -face + yaw, pitch, roll, W, sc * sy, W)
  s.up = sc * sy
  return s
}
const floor2 = n => n % 2

/** Thimble, and her mice at a smaller scale. */
export function poseMouse(rig, o, time, dt, cam, sc = 1) {
  const b = rig.b,
    s = (rig.s ||= { ph: 0, face: o.face, pull: 0, pv: 0 })
  rig.rest()
  const t = time + (o.seed || 0),
    run = clamp(o.speed / 3)
  s.ph += min(o.speed, 13) * dt * 4.6
  s.face += wrapA(o.face - s.face) * min(1, dt * 12)
  const aw = wrapA(cam - s.face),
    face = s.face + clamp(aw, -1.8, 1.8) * 0.32
  const q = sin(s.ph)
  b.legL.z = q * 0.95 * run
  b.legR.z = -q * 0.95 * run
  b.body.z = -run * 0.24
  b.head.z = run * 0.2 + sin(t * 2) * 0.03
  b.head.y = sin(t * 0.9) * 0.25 * (1 - run)
  // Pulling tight is a whole-body job.
  s.pull = max(0, s.pull - dt * 2.6)
  const p = s.pull,
    h = pulse(1 - p, 0, 0.9)
  b.armR.z = 0.15 + run * 0.5 + sin(t * 1.7) * 0.05 + h * 1.9
  b.armR.x = -0.1
  b.armL.z = -q * 0.6 * run + (o.work > 0 ? 0.8 + sin(t * 9) * 0.25 : 0) + h * 1.2
  b.body.z += h * 0.5
  b.body.y = h * 0.5
  const f = rig.spring('e', -run * 0.5, dt, 130, 7)
  b.earL.z = f
  b.earR.z = f
  b.earL.x = sin(t * 1.3) * 0.05
  b.earR.x = -sin(t * 1.3) * 0.05
  b.tail.y = sin(t * 3) * 0.3
  b.tail2.y = sin(t * 3 - 1) * 0.5
  b.tail.z = rig.spring('t', -run * 0.3, dt, 60, 5)
  if (b.scarf) {
    const g = rig.spring('sc', -run * 1.0 - (o.wind || 0) * 0.4, dt, 60, 5)
    b.scarf.z = g * -0.35
    b.scarf2.z = g * -0.3
    b.scarf.y = sin(t * 5) * 0.15 * run
    b.scarf2.y = sin(t * 5 - 1) * 0.3 * (run + 0.2)
  }
  if (o.cheer) {
    b.armL.z += 2 * o.cheer
    b.armR.z += 1.2 * o.cheer
  }
  rig.solve(
    o.x,
    abs(cos(s.ph)) * 0.1 * run + (o.cheer || 0) * abs(sin(t * 8)) * 0.3,
    o.y,
    -face,
    0,
    q * 0.06 * run,
    sc,
    sc * (1 + sin(t * 2.4) * 0.012),
    sc,
  )
  return s
}

/** Everything on the other side. */
export function poseFoe(rig, f, time, dt, cam, S = 1) {
  const b = rig.b,
    k = f.kind,
    s = (rig.s ||= { ph: f.seed * 9 || 0, face: f.face, sq: 0, sv: 0, px: f.x, py: f.y })
  rig.rest()
  const t = time + (f.seed || 0) * 17,
    sp = f.speed ?? hypot(f.vx, f.vy),
    run = clamp(sp / 1.4)
  s.ph += sp * dt * 4
  s.face += wrapA(f.face - s.face) * min(1, dt * (k >= 16 ? 4 : 8))
  const aw = wrapA(cam - s.face),
    face = s.face + clamp(aw, -1.9, 1.9) * (k === 20 ? 0.3 : 0.3)
  s.sv += (-s.sq * 220 - s.sv * 12) * min(dt, 0.033)
  s.sq = clamp(s.sq + s.sv * min(dt, 0.033), -0.35, 0.35)
  const wd = f.state === 1 ? clamp(f.t / max(0.1, f.wind)) : 0,
    wound = f.state === 1 ? 1 - wd : 0
  let sy = 1 + s.sq,
    py = 0,
    pitch = 0,
    roll = 0,
    px = 0,
    sc = S
  if (k === 0 || k === 7) {
    const fl = sin(t * 26) * 0.75
    b.wingL.y = -fl - 0.35
    b.wingR.y = fl + 0.35
    py = -0.35 + sin(t * 3.1) * 0.12
    pitch = -0.18 - run * 0.1 + wound * 0.5
    b.body.z = sin(t * 4) * 0.08
    roll = sin(t * 1.9) * 0.1
  } else if (k === 1) {
    py = abs(sin(s.ph)) * 0.2 * run
    sy *= 1 + sin(s.ph * 2) * 0.09 * run + sin(t * 3) * 0.025
    roll = sin(t * 2.1) * 0.08
    b.body.y = sin(t * 1.3) * 0.12
  } else if (k === 2) {
    const u = sin(s.ph * 1.4 + t)
    b.s1.ty = max(0, u) * 0.1
    b.s2.ty = max(0, -u) * 0.12
    b.s3.ty = max(0, u) * 0.06
    b.head.z = 0.06 + sin(t * 4) * 0.08 + wound * 0.5
    sy *= 1 + u * 0.05
    px = -wound * 0.15
  } else if (k === 3) {
    b.body.y = sin(s.ph * 2.2 + t * 4) * 0.16
    b.tail.y = sin(s.ph * 2.2 + t * 4 - 1) * 0.4
    b.tail2.y = sin(s.ph * 2.2 + t * 4 - 2) * 0.6
  } else if (k === 4 || k === 5) {
    const u = sin(t * 2.6)
    sy *= 1 + u * 0.07 + wound * 0.22
    b.body.x = sin(t * 1.8) * 0.06
    b.body.z = cos(t * 1.5) * 0.05 - run * 0.1
    if (k === 5) py = abs(sin(s.ph * 1.5)) * 0.12
  } else if (k === 6) {
    b.legL.z = sin(s.ph * 1.6) * 0.35
    b.legR.z = -sin(s.ph * 1.6) * 0.35
    b.body.z = sin(s.ph * 3.2) * 0.02 + wound * 0.16
    b.head.z = -wound * 0.25 + sin(t * 2) * 0.05
    px = -wound * 0.3
  } else if (k === 8) {
    py = -0.5 + sin(t * 2.4) * 0.12
    b.tail.y = sin(t * 5) * 0.5
    b.tail2.y = sin(t * 5 - 1.2) * 0.8
    roll = sin(t * 2.2) * 0.22
  } else if (k === 9) {
    b.body.z = -s.ph * 0.5
    b.body.x = sin(t) * 0.1
  } else if (k === 10) {
    b.legL.z = sin(s.ph * 2) * 0.9
    b.legR.z = -sin(s.ph * 2) * 0.9
    b.body.z = -0.18
    b.head.z = 0.1
    b.head.y = sin(t * 2.3) * 0.5
    py = abs(sin(s.ph * 2)) * 0.06
  } else if (k === 11) {
    b.body.z = sin(t * 3) * 0.05 + wound * 0.25
    b.tail.y = sin(t * 2.2) * 0.35
    b.tail2.y = sin(t * 2.2 - 0.9) * 0.5
    sy *= 1 + sin(t * 19) * 0.012
  } else if (k === 16) {
    b.head.z = 0.05 + sin(t * 1.7) * 0.07 + wound * 0.42
    b.head.y = sin(t * 1.1) * 0.12
    b.s1.ty = max(0, sin(s.ph)) * 0.12
    b.s2.ty = max(0, sin(s.ph - 1.4)) * 0.14
    b.s3.ty = max(0, sin(s.ph - 2.6)) * 0.1
    b.s3.y = sin(t * 1.4) * 0.16
    px = -wound * 0.4
    sy *= 1 + sin(t * 2.3) * 0.015
  } else if (k === 17) {
    sy *= 1 + sin(t * 1.7) * 0.045 + wound * 0.13
    b.body.x = sin(t * 1.1) * 0.05
    b.armL.z = sin(t * 1.4) * 0.15 + wound * 1.1
    b.armR.z = -sin(t * 1.4) * 0.15 + wound * 1.1
  } else if (k === 18) {
    py = 0.15 + sin(t * 1.6) * 0.16
    b.head.z = sin(t * 1.3) * 0.08 + wound * 0.35
    b.armL.x = sin(t * 1.5) * 0.22 - wound * 0.7
    b.armR.x = -sin(t * 1.5) * 0.22 + wound * 0.7
    b.tail.y = sin(t * 3) * 0.4
    b.tail2.y = sin(t * 3 - 1) * 0.7
    b.scarf.y = sin(t * 4) * 0.3
    b.scarf2.y = sin(t * 4 - 1) * 0.5
    b.scarf.z = 0.15 + sin(t * 2.7) * 0.15
  } else if (k === 19) {
    const v = sin(t * 38) * 0.008
    b.body.ty = v
    b.head.tx = sin(t * 2.3) * 0.16 + wound * -0.35
    b.head.y = sin(t * 1.2) * 0.2
    b.bag.sx = b.bag.sz = 1 + sin(t * 5) * 0.045 + (f.phase ? 0.06 : 0)
    b.bag.sy = 1 + sin(t * 5 + 1) * 0.03
    b.hose.x = sin(t * 2) * 0.06
    b.body.z = wound * 0.12
  } else if (k === 20) {
    const tired = f.tired || 0,
      fl = sin(t * mix(5, 1.4, tired)) * mix(0.42, 0.1, tired)
    for (const [n, l, q] of [
      ['wingL', 1, 1],
      ['wingR', -1, 1],
      ['hindL', 1, 0.8],
      ['hindR', -1, 0.8],
    ])
      b[n].y = -l * (0.16 + fl * q + tired * 0.55)
    py = mix(0.75 + sin(t * 2.1) * 0.2, 0, tired)
    b.head.z = sin(t * 1.4) * 0.06 + wound * 0.3 - tired * 0.42
    b.head.x = tired * 0.14
    b.body.z = -tired * 0.1
    b.armL.z = sin(t * 1.5) * 0.15 + wound * 1.4
    b.armR.z = -sin(t * 1.5) * 0.15 + wound * 1.4
    b.legL.z = -0.3 * (1 - tired)
    b.legR.z = -0.45 * (1 - tired)
    b.earL.z = sin(t * 2.2) * 0.12 - tired * 0.5
    b.earR.z = sin(t * 2.2 + 0.6) * 0.12 - tired * 0.5
    pitch = -0.08 * (1 - tired)
  }
  if (wound > 0.7) roll += sin(t * 50) * 0.025
  if (f.state === 4) {
    sy *= 0.7
    roll = 0
  }
  if (f.down > 0) {
    roll += min(1, f.down) * 1.3
    py *= 0.3
  }
  if (f.state === 6) {
    py += abs(sin(t * 7)) * 0.22
  }
  if (f.flash > 0) {
    px -= f.flash * 0.2
    sy *= 1 - f.flash * 0.1
  }
  const W = sc * (1 + (1 - sy) * 0.5)
  s.h = py
  rig.solve(f.x + cos(s.face) * px, f.z + py * sc, f.y + sin(s.face) * px, -face, pitch, roll, W, sc * sy, W)
  return s
}

/** The Big Softy. */
export function poseBig(rig, o, time, dt, cam) {
  const b = rig.b,
    s = (rig.s ||= { ph: 0, face: o.face, sq: 0, sv: 0 })
  rig.rest()
  const t = time,
    run = clamp(o.speed / 1.3)
  s.ph += o.speed * dt * 2.7
  s.face += wrapA(o.face - s.face) * min(1, dt * 5)
  const face = s.face + clamp(wrapA(cam - s.face), -1.8, 1.8) * 0.34,
    q = sin(s.ph)
  s.sv += (-s.sq * 120 - s.sv * 8) * min(dt, 0.033)
  s.sq = clamp(s.sq + s.sv * min(dt, 0.033), -0.3, 0.3)
  b.legL.z = q * 0.5 * run
  b.legR.z = -q * 0.5 * run
  b.body.x = q * 0.09 * run
  b.body.z = -0.06 * run + sin(t * 1.4) * 0.02
  b.head.x = -q * 0.1 * run + sin(t * 0.9) * 0.04
  b.head.z = sin(t * 1.3) * 0.04
  b.armL.z = -q * 0.4 * run
  b.armR.z = q * 0.4 * run
  const A = o.act
  if (A > 0) {
    const up = ease(clamp(A / 0.4)) * (1 - ease(clamp((A - 0.4) / 0.14))),
      go = pulse(A, 0.38, 0.85)
    b.armL.z += up * 2.6 - go * 0.3
    b.armR.z += up * 2.6 - go * 0.3
    b.body.z += up * 0.2 - go * 0.4
    b.head.z += up * 0.2
  }
  const f = rig.spring('e', -run * 0.4 - s.sv * 0.04, dt, 70, 5)
  b.earL.z = f
  b.earR.z = f * 0.4
  b.tail.y = sin(t * 2.4) * 0.3
  b.tail2.y = sin(t * 2.4 - 0.8) * 0.45
  const sy = 1 + s.sq + sin(t * 1.7) * 0.012,
    W = o.scale * (1 + (1 - sy) * 0.5)
  rig.solve(o.x, abs(q) * 0.1 * run, o.y, -face, 0, 0, W, o.scale * sy, W)
  return s
}
