// The attic: floor furniture, the pillow fort and everything a thread can be
// tied to. Built from the same soft shapes as the toys, plus one cloth
// simulation for the blanket. x runs right, z towards the player, y up.
import { Model, e, c, b, t, f, pack, lin, MAT } from './kit.mjs'
export const set = [] // [key, model]
const add = (key, o = {}) => {
  const m = new Model(key, { cell: 0.07, scale: 32, ...o }).bones_({ root: [null, [0, 0, 0]] })
  set.push([key, m])
  return m
}
const R = 'root'
const pillow = (at, w, h, th, rot) => {
  const r = rot.map(v => (v * Math.PI) / 180)
  const q = b(R, at, [0.01, 0.01, 0.01], 0, { rot }) // borrow the rotation
  const cr = Math.cos,
    sr = Math.sin,
    [a, bb, cc] = r
  const inv = p => {
    let [x, y, z] = [p[0] - at[0], p[1] - at[1], p[2] - at[2]]
    ;[x, y] = [x * cr(cc) + y * sr(cc), -x * sr(cc) + y * cr(cc)]
    ;[x, z] = [x * cr(bb) - z * sr(bb), x * sr(bb) + z * cr(bb)]
    ;[y, z] = [y * cr(a) + z * sr(a), -y * sr(a) + z * cr(a)]
    return [x, y, z]
  }
  return f(R, at, Math.hypot(w, h) + th, p => {
    const v = inv(p),
      u = v[0] / w,
      s = v[2] / h,
      pin =
        1 - 0.13 * (1 - Math.min(1, Math.abs(u)) ** 2) * Math.abs(s) ** 2 - 0.13 * (1 - Math.min(1, Math.abs(s)) ** 2) * Math.abs(u) ** 2
    const uu = Math.min(1, Math.abs(u) / pin),
      ss = Math.min(1, Math.abs(s) / pin)
    const T = th * Math.sqrt(Math.max(0, (1 - uu ** 3) * (1 - ss ** 3))) + 0.035
    const ed = Math.max(Math.abs(v[0]) - w * pin, Math.abs(v[2]) - h * pin)
    const wr = 0.012 * Math.sin(u * 9 + s * 4) * Math.max(uu, ss)
    return Math.max(Math.abs(v[1]) - T + wr, ed) * 0.7
  })
}

{
  // Fort: pillows, poles, trinkets.
  const m = add('fort')
  const P = (col, mat, ...pr) => m.part(mat, col, pr, { cell: 0.085, k: 0.02 })
  P('#c9b58f', 'linen', pillow([0.3, 0.75, 0.9], 1.35, 1.05, 0.42, [0, 25, 62]), pillow([0.2, 2.0, 1.5], 1.2, 0.95, 0.4, [8, -10, 70]))
  P('#a8483f', 'fleece', pillow([1.9, 0.34, 0.7], 1.05, 0.9, 0.4, [0, 24, 4]))
  P('#7f8f8a', 'linen', pillow([-0.7, 0.4, 4.3], 1.2, 1.1, 0.42, [0, 8, 8]), pillow([1.6, 0.36, 10.7], 1.0, 0.85, 0.38, [0, -24, 6]))
  P('#d8c69f', 'linen', pillow([0.6, 0.8, 10.0], 1.25, 1.0, 0.42, [-6, -18, 58]), pillow([-1.1, 1.5, 6.6], 1.4, 1.1, 0.45, [0, 0, 66]))
  P('#8c5b7a', 'fleece', pillow([2.6, 0.32, 9.0], 0.95, 0.8, 0.36, [4, 34, -4]))
  P('#c08a3e', 'velvet', pillow([0.5, 0.4, 5.6], 0.9, 0.9, 0.34, [0, 40, 0]), pillow([2.5, 0.3, 2.0], 0.7, 0.7, 0.3, [3, 12, 5]))
  const pole = (a, z, r = 0.1) => c(R, a, z, r, r * 0.85)
  m.part(
    'wood',
    '#6d482d',
    [
      pole([-0.2, 0, 1.5], [2.0, 4.0, 2.0], 0.11),
      pole([3.6, 0, 1.6], [1.5, 4.05, 2.05], 0.11),
      pole([-0.2, 0, 9.4], [2.0, 4.0, 8.9], 0.11),
      pole([3.6, 0, 9.3], [1.5, 4.05, 8.85], 0.11),
      pole([1.75, 3.72, 1.5], [1.75, 3.72, 9.4], 0.1),
    ],
    { k: 0.02, cell: 0.055 },
  )
  const tw = []
  for (const z of [2.03, 8.88])
    for (let i = 0; i < 5; i++) tw.push(t(R, [1.75, 3.6 + i * 0.055, z], 0.2 - i * 0.004, 0.035, { rot: [i * 9 - 18, 0, i * 7 - 12] }))
  m.part('yarn', '#b89a63', tw, { cell: 0.036, k: 0.02 })
  // The lantern hangs where the opening is.
  m.part(
    'metal',
    '#8a6a35',
    [
      t(R, [2.62, 2.42, 5.5], 0.17, 0.035),
      t(R, [2.62, 1.9, 5.5], 0.19, 0.04),
      c(R, [2.62, 2.5, 5.5], [2.62, 2.62, 5.5], 0.13, 0.03),
      c(R, [2.62, 1.84, 5.5], [2.62, 1.78, 5.5], 0.19, 0.2),
      ...[0, 1, 2, 3].map(i => {
        const a = (i * Math.PI) / 2 + 0.4
        return c(
          R,
          [2.62 + Math.cos(a) * 0.17, 2.42, 5.5 + Math.sin(a) * 0.17],
          [2.62 + Math.cos(a) * 0.18, 1.9, 5.5 + Math.sin(a) * 0.18],
          0.018,
        )
      }),
      t(R, [2.62, 2.72, 5.5], 0.09, 0.016, { rot: [90, 0, 0] }),
      c(R, [2.62, 2.8, 5.5], [2.55, 3.1, 5.5], 0.012),
    ],
    { cell: 0.03, k: 0.01 },
  )
  m.part('glow', '#ffcf84', [e(R, [2.62, 2.12, 5.5], [0.09, 0.17, 0.09])], { cell: 0.035, keep: 1 })
}
{
  // Bunting: two swags of felt flags.
  const m = add('bunting', { cell: 0.05 })
  const cols = ['#a63f38', '#c99a3e', '#557a86', '#6f7d49', '#8d5a7c', '#c7b48b']
  const rope = [],
    flags = []
  for (let i = 0; i <= 14; i++) {
    const u = i / 14,
      z = 2.1 + u * 6.8,
      y = 2.9 - Math.sin(u * Math.PI) * 0.42,
      x = 3.02 - Math.sin(u * Math.PI) * 0.1
    rope.push([x, y, z])
    if (i % 2 === 1) flags.push([x, y, z, (i - 1) / 2])
  }
  m.part(
    'yarn',
    '#cbb98f',
    rope.slice(1).map((q, i) => c(R, rope[i], q, 0.022)),
    { cell: 0.03, k: 0.01 },
  )
  for (const [x, y, z, i] of flags)
    m.part(
      'felt',
      cols[i % 6],
      [
        f(R, [x, y - 0.24, z], 0.5, p => {
          const v = y - p[1],
            w = 0.25 * (1 - v / 0.52)
          return Math.max(Math.abs(p[2] - z) - w, -v, v - 0.52, Math.abs(p[0] - x - v * 0.1 + Math.sin(p[2] * 8) * 0.02) - 0.022) * 0.8
        }),
      ],
      { cell: 0.034 },
    )
}
{
  // The box. Its label faces the wall for most of the story.
  const m = add('box', { cell: 0.06, scale: 8 })
  const w = 0.95,
    h = 0.62,
    d = 0.8
  const sd = (p, cx, cy, cz, a, bb, cc) => {
    const q = [Math.abs(p[0] - cx) - a, Math.abs(p[1] - cy) - bb, Math.abs(p[2] - cz) - cc]
    return Math.hypot(...q.map(v => Math.max(v, 0))) + Math.min(Math.max(...q), 0)
  }
  m.part(
    'card',
    '#a9834f',
    [
      f(R, [0, h, 0], 1.8, p => Math.max(sd(p, 0, h, 0, w, h, d), -sd(p, 0, h + 0.1, 0, w - 0.05, h + 0.02, d - 0.05))),
      b(R, [0, h * 2 - 0.06, d + 0.3], [w - 0.05, 0.03, 0.32], 0.02, { rot: [28, 0, 0] }),
      b(R, [0, h * 2 - 0.06, -d - 0.3], [w - 0.05, 0.03, 0.32], 0.02, { rot: [-28, 0, 0] }),
      b(R, [-w - 0.28, h * 2 - 0.1, 0], [0.3, 0.03, d - 0.05], 0.02, { rot: [0, 0, 32] }),
    ],
    { k: 0.02, cell: 0.05 },
  )
  // DONATE, in marker, by somebody in a hurry.
  const pen = {
    D: [
      [0, 0, 0, 1],
      [0, 1, 0.35, 0.92],
      [0.35, 0.92, 0.52, 0.6],
      [0.52, 0.6, 0.4, 0.15],
      [0.4, 0.15, 0, 0],
    ],
    O: [
      [0.25, 0, 0.04, 0.3],
      [0.04, 0.3, 0.06, 0.75],
      [0.06, 0.75, 0.28, 1],
      [0.28, 1, 0.5, 0.72],
      [0.5, 0.72, 0.48, 0.25],
      [0.48, 0.25, 0.25, 0],
    ],
    N: [
      [0, 0, 0.02, 1],
      [0.02, 1, 0.46, 0.02],
      [0.46, 0.02, 0.48, 1],
    ],
    A: [
      [0, 0, 0.26, 1],
      [0.26, 1, 0.52, 0],
      [0.1, 0.36, 0.42, 0.36],
    ],
    T: [
      [0.27, 0, 0.25, 1],
      [0, 0.97, 0.54, 1.02],
    ],
    E: [
      [0.02, 0, 0.02, 1],
      [0.02, 1, 0.46, 1],
      [0.02, 0.52, 0.38, 0.54],
      [0.02, 0, 0.48, 0.02],
    ],
  }
  const ink = []
  ;[...'DONATE'].forEach((ch, n) =>
    pen[ch].forEach(([a, b0, c0, d0]) => {
      const X = v => -0.74 + n * 0.255 + v * 0.36,
        Y = v => 0.47 + Math.sin(n * 1.7) * 0.018 + v * 0.33
      ink.push(c(R, [X(a), Y(b0), d + 0.004], [X(c0), Y(d0), d + 0.004], 0.021))
    }),
  )
  m.part('felt', '#241a1c', ink, { cell: 0.022, k: 0.004 })
}
{
  // Six things a thread can be tied to, by post number.
  const oak = '#7b5230',
    pale = '#a57f52'
  const a0 = add('post0', { cell: 0.05, scale: 8 }) // chair leg and rung
  a0.part(
    'wood',
    '#8d4f35',
    [
      c(R, [0, 0, 0], [0, 0.5, 0], 0.13, 0.17),
      e(R, [0, 0.62, 0], [0.23, 0.16, 0.23]),
      c(R, [0, 0.7, 0], [0, 1.5, 0], 0.12, 0.19),
      e(R, [0, 1.6, 0], [0.22, 0.1, 0.22]),
      c(R, [0, 1.6, 0], [0, 3.2, 0], 0.17, 0.2),
      c(R, [0, 0.95, -0.1], [0, 0.95, -2.4], 0.09),
      c(R, [0, 0, -2.4], [0, 3.2, -2.4], 0.15, 0.2),
      b(R, [0.0, 3.3, -1.2], [1.5, 0.13, 1.5], 0.08),
    ],
    { k: 0.06 },
  )
  const a1 = add('post1', { cell: 0.05, scale: 8 }) // cotton reel tower
  a1.part(
    'wood',
    pale,
    [0, 0.92, 1.12, 2.04].map(y =>
      f(R, [0, y + 0.06, 0], 0.7, p => {
        const r = Math.hypot(p[0], p[2])
        return Math.max(Math.abs(p[1] - y - 0.06) - 0.055, r - 0.47, 0.09 - r) - 0.012
      }),
    ),
    { k: 0.02 },
  )
  a1.part(
    'yarn',
    p => (p[1] < 1.1 ? '#3f6d7c' : '#c08a3a'),
    [e(R, [0, 0.55, 0], [0.4, 0.52, 0.4]), e(R, [0, 1.67, 0], [0.38, 0.52, 0.38])],
    {
      ripple: p => 0.012 * Math.sin(p[1] * 60 + Math.atan2(p[2], p[0])),
      clip: p => {
        const y = p[1] % 1.12
        return Math.max(0.12 - y, y - 0.98)
      },
    },
  )
  const a2 = add('post2', { cell: 0.045, scale: 8 }) // brass candlestick
  a2.part(
    'metal',
    '#b98d45',
    [
      f(
        R,
        [0, 0.06, 0],
        0.7,
        p =>
          Math.max(Math.abs(p[1] - 0.06 - Math.max(0, Math.hypot(p[0], p[2]) - 0.36) * 0.5) - 0.03, Math.hypot(p[0], p[2]) - 0.52) - 0.01,
      ),
      e(R, [0, 0.2, 0], [0.2, 0.14, 0.2]),
      c(R, [0, 0.2, 0], [0, 0.9, 0], 0.08, 0.1),
      e(R, [0, 0.62, 0], [0.17, 0.12, 0.17]),
      f(R, [0, 1, 0], 0.4, p => Math.max(Math.abs(p[1] - 1) - 0.03, Math.hypot(p[0], p[2]) - 0.27) - 0.01),
    ],
    { k: 0.06 },
  )
  a2.part('pearl', '#e6d9b8', [c(R, [0, 1.0, 0], [0.02, 1.6, 0], 0.13, 0.11), e(R, [0.09, 1.35, 0.06], [0.05, 0.16, 0.05])], { k: 0.05 })
  a2.part('felt', '#1d1714', [c(R, [0.02, 1.68, 0], [0.05, 1.82, 0], 0.014)], { cell: 0.02, bald: 1 })
  const a3 = add('post3', { cell: 0.05, scale: 8 }) // toy blocks
  const cols = ['#a84a3c', '#48707c', '#c2933f']
  for (const [i, x, y, z, r] of [
    [0, 0, 0.42, 0, 12],
    [1, 0.04, 1.24, 0.02, -16],
    [2, 0.98, 0.42, -0.2, 34],
  ])
    (a3.part('wood', '#b98f5c', [b(R, [x, y, z], [0.41, 0.41, 0.41], 0.07, { rot: [0, r, 0] })], {}),
      a3.part(
        'wood',
        cols[i],
        [
          b(R, [x, y, z], [0.425, 0.3, 0.3], 0.02, { rot: [0, r, 0] }),
          b(R, [x, y, z], [0.3, 0.3, 0.425], 0.02, { rot: [0, r, 0] }),
          b(R, [x, y, z], [0.3, 0.425, 0.3], 0.02, { rot: [0, r, 0] }),
        ],
        {},
      ))
  const a4 = add('post4', { cell: 0.055, scale: 8 }) // jar of buttons
  a4.part('pearl', '#b9cfc6', [c(R, [0, 0.08, 0], [0, 1.0, 0], 0.5), c(R, [0, 1.15, 0], [0, 1.3, 0], 0.4)], {
    k: 0.12,
    clip: p => Math.max(-p[1], p[1] - 1.45),
  })
  const bt = ['#b5483f', '#d8c08a', '#5b8390', '#73804a', '#9a6a8c']
  for (let i = 0; i < 5; i++)
    a4.part(
      'gloss',
      bt[i],
      [0, 1, 2, 3].map(j => {
        const a = i * 1.26 + j * 1.7,
          y = 0.2 + ((i * 3 + j * 7) % 10) * 0.1
        return t(R, [Math.cos(a) * 0.47, y, Math.sin(a) * 0.47], 0.08, 0.045, { rot: [80, i * 50 + j * 90, 10] })
      }),
      { cell: 0.04 },
    )
  a4.part('metal', '#b98d45', [c(R, [0, 1.45, 0], [0, 1.62, 0], 0.43, 0.42)], { clip: p => Math.max(1.4 - p[1], p[1] - 1.66) })
  const a5 = add('post5', { cell: 0.06, scale: 8 }) // umbrella stand / hat stand foot
  a5.part(
    'wood',
    '#5b3a28',
    [
      c(R, [0, 0.3, 0], [0, 3.6, 0], 0.14, 0.11),
      e(R, [0, 0.75, 0], [0.24, 0.16, 0.24]),
      ...[0, 1, 2, 3].map(i => {
        const a = (i * Math.PI) / 2 + 0.6
        return c(R, [0, 0.55, 0], [Math.cos(a) * 0.8, 0.08, Math.sin(a) * 0.8], 0.11, 0.09)
      }),
      e(R, [0, 3.6, 0], [0.2, 0.22, 0.2]),
      c(R, [0, 3.2, 0], [0.5, 3.5, 0.3], 0.06, 0.05),
      c(R, [0, 3.2, 0], [-0.5, 3.5, -0.3], 0.06, 0.05),
    ],
    { k: 0.08 },
  )
}
{
  // Along the walls: trunk, books, lamp, boxes, a forgotten rocking horse.
  const m = add('clutter', { cell: 0.09 })
  m.part('leather', '#5e3b29', [b(R, [8.2, 0.8, -2.1], [1.5, 0.75, 0.85], 0.08)], { cell: 0.1 })
  m.part(
    'leather',
    '#6e4730',
    [
      f(R, [8.2, 1.5, -2.1], 1.9, p =>
        Math.max(Math.hypot((p[1] - 1.5) / 0.55, (p[2] + 2.1) / 0.88) * 0.55 - 0.55, Math.abs(p[0] - 8.2) - 1.52, 1.55 - p[1]),
      ),
    ],
    { cell: 0.1 },
  )
  m.part(
    'metal',
    '#94713a',
    [...[-1, 0, 1].map(i => b(R, [8.2 + i * 1.1, 0.85, -2.1], [0.09, 0.8, 0.89], 0.02)), b(R, [8.2, 1.45, -1.2], [0.16, 0.2, 0.06], 0.03)],
    { cell: 0.06 },
  )
  const bk = ['#7d3a35', '#3f5b66', '#8a7040', '#59643f', '#6b4763']
  let y = 0.14
  for (let i = 0; i < 5; i++) {
    m.part(
      'linen',
      bk[i],
      [
        b(R, [12.3 + Math.sin(i * 2) * 0.08, y, -1.9], [0.85 - i * 0.05, 0.13, 0.62 - i * 0.03], 0.03, {
          rot: [0, Math.sin(i * 3) * 16, 0],
        }),
      ],
      { cell: 0.06 },
    )
    y += 0.27
  }
  m.part('pearl', '#8b7f73', [c(R, [12.3, 1.42, -1.9], [12.3, 1.55, -1.9], 0.3, 0.12), e(R, [12.3, 1.85, -1.9], [0.3, 0.32, 0.3])], {
    k: 0.1,
    cell: 0.06,
  })
  m.part(
    'linen',
    '#a98d5c',
    [
      f(R, [12.3, 2.75, -1.9], 1.3, p => {
        const u = p[1] - 2.7,
          r = Math.hypot(p[0] - 12.3, p[2] + 1.9)
        return Math.max(Math.abs(r - 0.78 + u * 0.42) - 0.035, Math.abs(u) - 0.55) * 0.85
      }),
    ],
    { cell: 0.07 },
  )
  m.part(
    'card',
    '#86683f',
    [b(R, [16.2, 0.95, -2.1], [1.2, 0.95, 0.95], 0.04), b(R, [16.5, 2.45, -2.2], [0.85, 0.55, 0.7], 0.04, { rot: [0, 14, 0] })],
    { cell: 0.1 },
  )
  m.part('card', '#5c452b', [b(R, [19.6, 1.2, -1.4], [1.1, 1.2, 1.1], 0.04, { rot: [0, 20, 0] })], { cell: 0.11 })
  m.part(
    'wood',
    '#74482e',
    [
      e(R, [22.6, 2.3, 0.4], [1.1, 0.6, 0.5]),
      c(R, [21.9, 2.5, 0.4], [21.3, 3.6, 0.4], 0.42, 0.3),
      c(R, [21.3, 3.6, 0.4], [20.7, 3.25, 0.4], 0.3, 0.2),
      ...[
        [-0.7, 0.25],
        [0.7, 0.25],
        [-0.7, -0.25],
        [0.7, -0.25],
      ].map(([x, z]) => c(R, [22.6 + x * 0.8, 2.1, 0.4 + z], [22.6 + x * 1.3, 0.4, 0.4 + z * 1.4], 0.17, 0.12)),
    ],
    { k: 0.14, cell: 0.1 },
  )
  m.part(
    'wood',
    '#4d3222',
    [0, 1].map(s =>
      f(R, [22.6, 0.5, 0.4], 2.2, p => {
        const r = Math.hypot(p[0] - 22.6, p[1] - 4.4)
        return Math.max(Math.abs(r - 4.15) - 0.1, Math.abs(p[2] - 0.4 - (s ? 0.42 : -0.42)) - 0.09, p[1] - 0.9, Math.abs(p[0] - 22.6) - 2)
      }),
    ),
    { cell: 0.09 },
  )
  m.part(
    'yarn',
    '#3f2f28',
    [0, 1, 2, 3, 4].map(i => e(R, [21.55 + i * 0.13, 3.75 - i * 0.28, 0.4], [0.2, 0.22, 0.14])),
    { k: 0.1, cell: 0.08 },
  )
  // Near the player: a spool, a thimble, loose buttons, a tape.
  m.part(
    'wood',
    '#ab8354',
    [0, 1.2].map(o =>
      f(R, [6.95 + o * 0.95, 0.5, 12.12 + o * 0.31], 0.7, p => {
        const x = p[0] - 6.95 - o * 0.95,
          z = p[2] - 12.12 - o * 0.31,
          y = p[1] - 0.52,
          u = x * 0.95 + z * 0.31,
          w = -x * 0.31 + z * 0.95
        return Math.max(Math.abs(u) - 0.06, Math.hypot(w, y) - 0.5, 0.1 - Math.hypot(w, y)) - 0.01
      }),
    ),
    { cell: 0.05, k: 0.01 },
  )
  m.part('yarn', '#b3202a', [c(R, [7.05, 0.5, 12.13], [7.95, 0.5, 12.43], 0.4)], {
    cell: 0.05,
    ripple: p => 0.016 * Math.sin(p[0] * 58 + p[2] * 19),
  })
}
{
  // Loose dark beams near the walls.
  const m = add('beams', { cell: 0.16 })
  m.part(
    'wood',
    '#5b3c28',
    [
      ...[1, 7.2, 13.4, 19.6].map(x => b(R, [x, 4.6, -3.3], [0.26, 5, 0.3], 0.06)),
      b(R, [10, 6.6, -3.2], [15, 0.28, 0.34], 0.06),
      ...[-0.8, 5.2, 11.2].map(z => b(R, [-3.3, 4.6, z], [0.3, 5, 0.26], 0.06)),
      b(R, [-3.2, 6.6, 5], [0.34, 0.28, 9], 0.06),
      c(R, [7.2, 4.4, -3.1], [9.6, 6.5, -3.1], 0.2),
      c(R, [13.4, 4.4, -3.1], [11, 6.5, -3.1], 0.2),
    ],
    { k: 0.02 },
  )
  m.part(
    'wood',
    '#8a6a4a',
    [
      b(R, [3.9, 6.0, -3.5], [1.7, 0.12, 0.18], 0.03),
      b(R, [3.9, 3.2, -3.4], [1.85, 0.14, 0.34], 0.03),
      b(R, [2.2, 4.6, -3.5], [0.12, 1.5, 0.18], 0.03),
      b(R, [5.6, 4.6, -3.5], [0.12, 1.5, 0.18], 0.03),
      b(R, [3.9, 4.6, -3.52], [0.07, 1.4, 0.1], 0.02),
      b(R, [3.9, 4.65, -3.52], [1.6, 0.07, 0.1], 0.02),
    ],
    { cell: 0.09, k: 0.01 },
  )
}
/** The blanket: a square of cloth let go over two poles. */
export function blanket() {
  const NX = 64,
    NZ = 72,
    W = 8.6,
    L = 8.6,
    p = [],
    q = [],
    pin = new Map()
  const id = (i, j) => i * (NZ + 1) + j
  // i runs across the ridge, from the floor behind to the opening in front.
  for (let i = 0; i <= NX; i++)
    for (let j = 0; j <= NZ; j++) {
      const u = i / NX,
        s = u * W - 5.0,
        z = 5.5 + (j / NZ - 0.5) * L
      const x = 1.75 + s * 0.55,
        y = 3.84 - Math.abs(s) * 0.74
      p.push([x, Math.max(y, 0.06), z])
      q.push([x, Math.max(y, 0.06), z])
    }
  for (let j = 0; j <= NZ; j += 1) {
    const i = Math.round((5.0 / W) * NX)
    if (j % 9 === 0) pin.set(id(i, j), [1.75, 3.84, 5.5 + (j / NZ - 0.5) * L * 0.95])
  }
  const cor = (j, x, y, z) => {
    for (let d = -1; d <= 1; d++) pin.set(id(NX, j + d), [x, y, z + d * 0.04])
  }
  cor(3, 3.75, 1.9, 1.35)
  cor(NZ - 3, 3.75, 1.9, 9.65)
  cor(NZ >> 1, 3.15, 3.0, 5.5)
  cor(Math.round(NZ * 0.25), 3.25, 2.75, 3.4)
  cor(Math.round(NZ * 0.75), 3.25, 2.75, 7.6)
  const con = []
  const link = (a, bb, r) => con.push([a, bb, r])
  const dx = W / NX,
    dz = L / NZ
  for (let i = 0; i <= NX; i++)
    for (let j = 0; j <= NZ; j++) {
      if (i < NX) link(id(i, j), id(i + 1, j), dx)
      if (j < NZ) link(id(i, j), id(i, j + 1), dz)
      if (i < NX && j < NZ) {
        link(id(i, j), id(i + 1, j + 1), Math.hypot(dx, dz))
        link(id(i + 1, j), id(i, j + 1), Math.hypot(dx, dz))
      }
      if (i < NX - 1) link(id(i, j), id(i + 2, j), dx * 2)
      if (j < NZ - 1) link(id(i, j), id(i, j + 2), dz * 2)
    }
  const bumps = [
    [0.3, 0.75, 0.9, 1.0],
    [0.2, 2.0, 1.5, 0.95],
    [0.6, 0.8, 10, 1.0],
    [-1.1, 1.3, 6.6, 1.1],
    [-0.7, 0.5, 4.3, 0.9],
  ]
  for (let it = 0; it < 420; it++) {
    for (let k = 0; k < p.length; k++) {
      const a = p[k],
        o = q[k],
        n = [a[0] + (a[0] - o[0]) * 0.96, a[1] + (a[1] - o[1]) * 0.96 - 0.0022, a[2] + (a[2] - o[2]) * 0.96]
      q[k] = a
      p[k] = n
    }
    for (let r = 0; r < 14; r++) {
      for (const [a, bb, l] of con) {
        const A = p[a],
          B = p[bb],
          d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
          m = Math.hypot(...d) || 1e-6,
          s = ((m - l) / m) * 0.5 * (l > dx * 1.7 ? 0.25 : 1)
        for (let n = 0; n < 3; n++) {
          A[n] += d[n] * s
          B[n] -= d[n] * s
        }
      }
      for (const [k, v] of pin) for (let n = 0; n < 3; n++) p[k][n] += (v[n] - p[k][n]) * 0.5
    }
    for (const v of p) {
      v[1] = Math.max(v[1], 0.05 + 0.03 * Math.sin(v[0] * 5 + v[2] * 3))
      for (const [x, y, z, R] of bumps) {
        const d = [v[0] - x, v[1] - y, v[2] - z],
          m = Math.hypot(...d)
        if (m < R) for (let n = 0; n < 3; n++) v[n] += (d[n] / m) * (R - m)
      }
      const rx = v[0] - 1.75,
        ry = v[1] - 3.72,
        rm = Math.hypot(rx, ry)
      if (rm < 0.13) {
        v[0] += (rx / rm) * (0.13 - rm)
        v[1] += (ry / rm) * (0.13 - rm)
      }
    }
  }
  const m = { pos: [], nor: [], col: [], mat: [], ao: [], bi: [], bw: [], seam: [] },
    tr = []
  const red = lin('#9c2f31'),
    cream = lin('#cdb692'),
    dark = lin('#5a1f28'),
    blue = lin('#4c5567')
  const plaid = (u, v) => {
    const band = q => {
      const s = ((q % 1) + 1) % 1
      return s < 0.42 ? 1 : s < 0.47 ? 0 : s < 0.53 ? 1 : 0
    }
    const a = band(u),
      bb = band(v)
    let c = [0, 1, 2].map(n => (a ? red[n] : cream[n]) * 0.5 + (bb ? red[n] : cream[n]) * 0.5)
    if (Math.abs((((u % 1) + 1) % 1) - 0.21) < 0.035 || Math.abs((((v % 1) + 1) % 1) - 0.21) < 0.035)
      c = c.map((q, n) => q * 0.45 + dark[n] * 0.55)
    if (Math.abs((((u % 1) + 1) % 1) - 0.73) < 0.02 || Math.abs((((v % 1) + 1) % 1) - 0.73) < 0.02)
      c = c.map((q, n) => q * 0.4 + blue[n] * 0.6)
    return c
  }
  for (const side of [1, -1])
    for (let i = 0; i <= NX; i++)
      for (let j = 0; j <= NZ; j++) {
        const A = p[id(Math.min(NX, i + 1), j)],
          B = p[id(Math.max(0, i - 1), j)],
          C = p[id(i, Math.min(NZ, j + 1))],
          D = p[id(i, Math.max(0, j - 1))]
        const a = A.map((v, n) => v - B[n]),
          bb = C.map((v, n) => v - D[n])
        let n = [bb[1] * a[2] - bb[2] * a[1], bb[2] * a[0] - bb[0] * a[2], bb[0] * a[1] - bb[1] * a[0]]
        const l = Math.hypot(...n) || 1
        n = n.map(v => (v / l) * side)
        const v = p[id(i, j)]
        // Creases: compare with the neighbours' average.
        let cx = 0
        if (i > 2 && i < NX - 2 && j > 2 && j < NZ - 2) {
          const av = [0, 1, 2].map(
            k =>
              (p[id(i + 3, j)]?.[k] ?? v[k]) / 4 +
              p[id(i - 3 < 0 ? 0 : i - 3, j)][k] / 4 +
              p[id(i, Math.min(NZ, j + 3))][k] / 4 +
              p[id(i, Math.max(0, j - 3))][k] / 4,
          )
          cx = (av[0] - v[0]) * n[0] + (av[1] - v[1]) * n[1] + (av[2] - v[2]) * n[2]
        }
        m.pos.push(...v.map((q, k) => q + n[k] * 0.02))
        m.nor.push(...n)
        m.col.push(...plaid((i / NX) * 7.2, (j / NZ) * 7.2))
        m.mat.push(MAT.fleece)
        m.ao.push(Math.max(0.25, Math.min(1, (side > 0 ? 0.95 : 0.5) - cx * 5) * Math.min(1, 0.55 + v[1] * 0.5)))
        m.bi.push(0, 0)
        m.bw.push(1)
        m.seam.push(Math.min(1, Math.min(i, j, NX - i, NZ - j) / 2.5))
      }
  const off = (NX + 1) * (NZ + 1)
  for (let i = 0; i < NX; i++)
    for (let j = 0; j < NZ; j++) {
      const a = id(i, j),
        bb = id(i + 1, j),
        cc = id(i, j + 1),
        d = id(i + 1, j + 1)
      tr.push(a, cc, bb, bb, cc, d)
      tr.push(a + off, bb + off, cc + off, bb + off, d + off, cc + off)
    }
  const M = new Model('blanket', { scale: 32 }).bones_({ root: [null, [0, 0, 0]] })
  return pack(M, m, tr, [])
}
