// The lawn, for one night: garden things a thread can be tied to, the gate he
// waited by, and a few thousand blades of wet grass.
import { Model, e, c, b, t, f, pack, lin, MAT } from './kit.mjs'
export const lawn = []
const add = (key, o = {}) => {
  const m = new Model(key, { cell: 0.055, scale: 8, ...o }).bones_({ root: [null, [0, 0, 0]] })
  lawn.push([key, m])
  return m
}
const R = 'root',
  TAU = Math.PI * 2
const pot = (x, y, z, r, h) =>
  f(R, [x, y + h / 2, z], Math.hypot(r, h), p => {
    const u = (p[1] - y) / h,
      q = Math.hypot(p[0] - x, p[2] - z),
      w = r * (0.68 + 0.32 * u) + (u > 0.8 ? 0.05 : 0)
    return Math.max(Math.abs(q - w + 0.05) - 0.05, -(p[1] - y), p[1] - y - h) * 0.8
  })
{
  // Bird bath
  const m = add('yard0')
  m.part(
    'linen',
    '#8f918c',
    [
      c(R, [0, 0, 0], [0, 0.2, 0], 0.55, 0.42),
      c(R, [0, 0.2, 0], [0, 1.6, 0], 0.2, 0.15),
      e(R, [0, 0.8, 0], [0.24, 0.1, 0.24]),
      f(R, [0, 1.8, 0], 1, p => {
        const q = Math.hypot(p[0], p[2]),
          y = 1.62 + q * q * 0.34
        return Math.max(Math.abs(p[1] - y) - 0.07, q - 0.85) * 0.7
      }),
    ],
    { k: 0.07 },
  )
  m.part('gloss', '#3c5668', [f(R, [0, 1.78, 0], 0.7, p => Math.max(Math.abs(p[1] - 1.77) - 0.025, Math.hypot(p[0], p[2]) - 0.6))], {
    cell: 0.04,
  })
}
{
  // Flowerpots, one tipped over
  const m = add('yard1')
  m.part('card', '#a4583a', [pot(0, 0, 0, 0.55, 0.85), pot(-0.75, 0, 0.35, 0.38, 0.6)], { k: 0.01 })
  m.part('dust', '#3a2a20', [e(R, [0, 0.74, 0], [0.46, 0.12, 0.46]), e(R, [-0.75, 0.5, 0.35], [0.3, 0.1, 0.3])])
  const gr = [],
    fl = []
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      r = 0.16 + 0.05 * (i % 3),
      h = 1.35 + 0.22 * (i % 4)
    gr.push(c(R, [Math.cos(a) * 0.1, 0.7, Math.sin(a) * 0.1], [Math.cos(a) * r * 2, h, Math.sin(a) * r * 2], 0.03, 0.022))
    for (let j = 0; j < 5; j++) {
      const q = (j / 5) * TAU
      fl.push(e(R, [Math.cos(a) * r * 2 + Math.cos(q) * 0.1, h + 0.03, Math.sin(a) * r * 2 + Math.sin(q) * 0.1], [0.075, 0.03, 0.075]))
    }
  }
  m.part('felt', '#4d6b3a', gr, { k: 0.02, cell: 0.035 })
  m.part('felt', '#c9c2dd', fl, { k: 0.02, cell: 0.035 })
}
{
  // Three toadstools
  const m = add('yard2')
  for (const [x, z, s] of [
    [0, 0, 1],
    [0.62, 0.3, 0.66],
    [-0.45, 0.42, 0.5],
  ]) {
    m.part('linen', '#d8cdb2', [c(R, [x, 0, z], [x + 0.04 * s, 0.85 * s, z], 0.17 * s, 0.12 * s)], { k: 0.05 })
    m.part('velvet', '#a83c33', [
      f(R, [x, 0.95 * s, z], 0.6 * s, p => {
        const v = [p[0] - x - 0.04 * s, p[1] - 0.82 * s, p[2] - z],
          d = Math.hypot(v[0] / 1, v[1] / 0.72, v[2] / 1)
        return Math.max(d - 0.52 * s, -v[1]) * 0.8
      }),
    ])
    m.part(
      'felt',
      '#eadfc6',
      [0, 1, 2, 3, 4].map(i => {
        const a = i * 1.9,
          r = (i ? 0.3 : 0) * s,
          y = 0.82 * s + 0.72 * Math.sqrt(Math.max(0, (0.52 * s) ** 2 - r * r))
        return e(R, [x + 0.04 * s + Math.cos(a) * r, y, z + Math.sin(a) * r], [0.09 * s, 0.035, 0.09 * s])
      }),
      { cell: 0.035 },
    )
  }
}
{
  // Watering can
  const m = add('yard3')
  m.part(
    'metal',
    '#6d8583',
    [
      f(R, [0, 0.5, 0], 0.8, p => {
        const q = Math.hypot(p[0], p[2])
        return Math.max(q - 0.5 + p[1] * 0.06, -p[1], p[1] - 0.95) - 0.02
      }),
      c(R, [0.4, 0.25, 0], [1.25, 1.1, 0], 0.1, 0.07),
      c(R, [1.2, 1.05, 0], [1.38, 1.24, 0], 0.08, 0.2),
      f(R, [-0.35, 0.75, 0], 0.8, p => Math.hypot(Math.hypot((p[0] + 0.42) / 1, (p[1] - 0.62) / 1.15) - 0.42, p[2]) - 0.05),
      f(R, [0, 1.05, 0], 0.6, p => Math.max(Math.hypot(Math.hypot(p[0], p[1] - 0.92) - 0.36, p[2]) - 0.045, 0.9 - p[1])),
    ],
    { k: 0.04 },
  )
}
{
  // A stump with rings
  const m = add('yard4')
  m.part(
    'wood',
    '#5d4430',
    [
      f(R, [0, 0.4, 0], 0.95, p => {
        const a = Math.atan2(p[2], p[0]),
          q = Math.hypot(p[0], p[2]),
          w = 0.62 + 0.05 * Math.sin(a * 7) + Math.max(0, 0.35 - p[1]) * (0.35 + 0.3 * Math.sin(a * 5 + 1))
        return Math.max(q - w, -p[1], p[1] - 0.85) * 0.7
      }),
    ],
    { k: 0.04 },
  )
  m.part('wood', '#c3a073', [f(R, [0, 0.86, 0], 0.7, p => Math.max(Math.abs(p[1] - 0.86) - 0.02, Math.hypot(p[0], p[2]) - 0.56))])
  m.part('felt', '#63803f', [e(R, [0.42, 0.5, 0.4], [0.18, 0.3, 0.15]), e(R, [-0.5, 0.2, 0.35], [0.22, 0.16, 0.18])], { k: 0.05 })
}
{
  // The washing-line prop
  const m = add('yard5', { cell: 0.06 })
  m.part(
    'wood',
    '#7d6347',
    [
      c(R, [0, 0, 0], [0, 4.3, 0], 0.13, 0.1),
      b(R, [0, 3.7, 0], [0.09, 0.09, 1.15], 0.03),
      c(R, [0, 2.9, 0], [0, 3.65, 0.85], 0.06),
      c(R, [0, 2.9, 0], [0, 3.65, -0.85], 0.06),
    ],
    { k: 0.05 },
  )
  m.part('yarn', '#d9d2bd', [c(R, [0, 3.8, 1.05], [0.1, 0.9, 1.02], 0.03), t(R, [0.1, 0.8, 1.02], 0.16, 0.03, { rot: [90, 0, 0] })], {
    cell: 0.035,
  })
}
const bush = (x, y, z, r, q) =>
  f(R, [x, y, z], r * 1.3, p => {
    const v = [p[0] - x, (p[1] - y) * 1.1, p[2] - z],
      d = Math.hypot(...v)
    return (
      (d -
        r *
          (1 +
            0.1 * Math.sin(v[0] * 7 + q) * Math.sin(v[1] * 8 + q * 2) * Math.sin(v[2] * 7) +
            0.05 * Math.sin(v[0] * 17 + v[2] * 15 + v[1] * 13))) *
      0.7
    )
  })
{
  // Along the edge: pickets, the gate standing open, a hedge, stepping stones.
  const m = add('yard', { cell: 0.09, scale: 32 })
  const pk = (x, z, h = 1.9, r = 0) =>
    f(R, [x, h / 2, z], h, p => {
      const cs = Math.cos(r),
        sn = Math.sin(r),
        u = (p[0] - x) * cs + (p[2] - z) * sn,
        w = -(p[0] - x) * sn + (p[2] - z) * cs
      return Math.max(Math.abs(u) - 0.17, Math.abs(w) - 0.045, -p[1], p[1] - h + Math.abs(u) * 0.9) * 0.8
    })
  const white = '#aeb2ae',
    a = []
  for (let i = 0; i < 12; i++) a.push(pk(7.6 + i * 0.56, -2.5, 1.85 + 0.08 * Math.sin(i * 7)))
  for (let i = 0; i < 12; i++) a.push(pk(17.6 + i * 0.56, -2.5, 1.85 + 0.08 * Math.sin(i * 5)))
  m.part('wood', white, a, { k: 0.01, cell: 0.08 })
  m.part(
    'wood',
    '#949a97',
    [
      b(R, [10.7, 0.55, -2.58], [3.4, 0.09, 0.05]),
      b(R, [10.7, 1.3, -2.58], [3.4, 0.09, 0.05]),
      b(R, [20.7, 0.55, -2.58], [3.4, 0.09, 0.05]),
      b(R, [20.7, 1.3, -2.58], [3.4, 0.09, 0.05]),
    ],
    { cell: 0.07 },
  )
  m.part(
    'wood',
    '#a3a7a2',
    [
      b(R, [14.25, 1.25, -2.5], [0.17, 1.25, 0.17], 0.04),
      b(R, [17.15, 1.25, -2.5], [0.17, 1.25, 0.17], 0.04),
      e(R, [14.25, 2.62, -2.5], [0.2, 0.2, 0.2]),
      e(R, [17.15, 2.62, -2.5], [0.2, 0.2, 0.2]),
    ],
    { k: 0.04, cell: 0.08 },
  )
  const g = 1.05,
    cs = Math.cos(g),
    sn = Math.sin(g),
    G = u => [14.45 + u * cs, -2.5 + u * sn]
  m.part(
    'wood',
    white,
    [0, 1, 2, 3, 4].map(i => pk(...G(0.25 + i * 0.52), 1.7 + 0.22 * Math.sin(((i + 0.5) / 5) * Math.PI), g)),
    { k: 0.01, cell: 0.075 },
  )
  m.part(
    'wood',
    '#949a97',
    [0.5, 1.25].map(y => c(R, [G(0)[0], y, G(0)[1]], [G(2.6)[0], y, G(2.6)[1]], 0.06)),
    { cell: 0.06 },
  )
  {
    const m = add('hedge', { cell: 0.16, scale: 32 })
    // Hedge behind the fort and along the far fence.
    const B = []
    for (let i = 0; i < 9; i++) B.push(bush(-3.1, 1.0 + 0.25 * Math.sin(i * 2.3), -1.6 + i * 1.75, 1.35, i))
    for (let i = 0; i < 4; i++) B.push(bush(-1.3 + i * 1.9, 0.9, -3.3, 1.2 + 0.1 * Math.sin(i * 3), i + 4))
    for (let i = 0; i < 5; i++) B.push(bush(24.8, 1 + 0.2 * Math.sin(i), -1.5 + i * 2.8, 1.6, i))
    m.part('boucle', '#2f4a2c', B, { k: 0.2, cell: 0.16 })
  }
  m.part(
    'linen',
    '#7d8283',
    [0, 1, 2, 3, 4].map(i =>
      f(R, [15.7 - i * 0.75, 0.02, -1.5 + i * 1.6], 0.8, p => {
        const x = p[0] - 15.7 + i * 0.75,
          z = p[2] + 1.5 - i * 1.6,
          q = Math.hypot(x * (1 + 0.1 * (i % 2)), z * 1.15) * (1 + 0.05 * Math.sin(Math.atan2(z, x) * 5 + i))
        return Math.max(q - 0.62, Math.abs(p[1] - 0.015) - 0.045) * 0.8
      }),
    ),
    { cell: 0.06 },
  )
  m.part('card', '#a4583a', [pot(12.4, 0, 12.3, 0.5, 0.75), pot(7.2, 0, 12.5, 0.4, 0.6)], { cell: 0.06 })
  m.part('boucle', '#4c6b38', [bush(12.4, 1.05, 12.3, 0.55, 1), bush(7.2, 0.85, 12.5, 0.42, 3)], { cell: 0.06 })
}
/** Blades of grass: longer by the edges, trodden down where the army stands. */
export function grass() {
  let s = 7
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647
  const m = { pos: [], nor: [], col: [], mat: [], ao: [], bi: [], bw: [], seam: [] },
    tr = [],
    cs = ['#3f5f2c', '#547a37', '#6b8c44', '#38552f', '#7c8f4e'].map(lin)
  const blade = (x, z, h, w, lean, dir, c) => {
    const o = m.pos.length / 3,
      dx = Math.cos(dir),
      dz = Math.sin(dir),
      px = -dz * w,
      pz = dx * w
    for (const [u, q] of [
      [0, 1],
      [0, -1],
      [0.55, 0.7],
      [0.55, -0.7],
      [1, 0],
    ]) {
      const l = lean * u * u
      m.pos.push(x + dx * l + px * q, h * u, z + dz * l + pz * q)
      m.nor.push(-dx * 0.35 * u + px * q * 4, 0.9, -dz * 0.35 * u + pz * q * 4)
      const k = 0.45 + 0.75 * u
      m.col.push(c[0] * k, c[1] * k, c[2] * k)
      m.mat.push(MAT.felt)
      m.ao.push(0.35 + 0.65 * u)
      m.bi.push(0, 0)
      m.bw.push(1)
      m.seam.push(1)
    }
    tr.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4)
  }
  for (let n = 0; n < 2300; n++) {
    let x = rnd() * 27 - 3.2,
      z = rnd() * 16.5 - 3
    const edge = Math.max(0, z - 10.6, -0.2 - z, 1.2 - x, x - 19),
      mid = edge > 0 ? 1 : 0.42 + 0.3 * Math.sin(x * 0.9 + 2 * Math.sin(z * 0.7))
    if (rnd() > 0.45 + mid * 0.6) continue
    const k = 4 + ((rnd() * 3) | 0),
      H = 0.2 + mid * 0.3 + Math.min(0.35, edge * 0.16)
    for (let i = 0; i < k; i++) {
      const a = rnd() * TAU
      blade(
        x + Math.cos(a) * 0.09,
        z + Math.sin(a) * 0.09,
        H * (0.6 + 0.6 * rnd()),
        0.022 + 0.012 * rnd(),
        H * (0.25 + 0.5 * rnd()),
        a,
        cs[(rnd() * 5) | 0],
      )
    }
  }
  return pack(new Model('grass', { scale: 32 }).bones_({ root: [null, [0, 0, 0]] }), m, tr, [])
}
