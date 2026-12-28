// Everything on the dark side of the attic, and the Big Softy. Order matches
// the kinds in sim/foes.blood where there is one.
import { Model, e, c, b, t, f, pair } from './kit.mjs'
import { butterfly } from './toys.mjs'
export const foes = []
const add = m => (foes.push(m), m)
const glowEyes = (bn, x, y, z, r = 0.045, tilt = 1) =>
  pair(s => c(bn, [x, y + 0.02 * tilt, z * 0.55 * s], [x - 0.02, y + 0.055 * tilt, z * 1.5 * s], r, r * 0.55))

const mothWing = (s, bn, cx, cy, rx, ry, x0 = -0.03) =>
  f(bn, [x0, cy, cx * s], Math.max(rx, ry) + 0.1, p => {
    const u = p[2] * s - cx,
      v = p[1] - cy,
      a = Math.atan2(v, u)
    const rr = 1 + 0.05 * Math.sin(a * 6) + 0.035 * Math.sin(a * 15 + 1)
    return Math.max((Math.hypot(u / rx, v / ry) - rr) * Math.min(rx, ry), Math.abs(p[0] - x0 + p[2] * s * 0.22) - 0.02) * 0.85
  })
const moth = (name, k, extra) => {
  const m = add(
    new Model(name, { cell: 0.034 * k }).bones_({
      root: [null, [0, 0, 0]],
      body: ['root', [0, 0.22 * k, 0]],
      wingL: ['body', [0, 0.3 * k, 0.07 * k]],
      wingR: ['body', [0, 0.3 * k, -0.07 * k]],
    }),
  )
  const tone = p => {
    const z = Math.abs(p[2]) / k,
      y = p[1] / k,
      d = Math.hypot(z - 0.36, y - 0.42)
    return d < 0.06 ? '#5e564f' : d < 0.1 ? '#c3b9ab' : Math.sin(z * 34 + y * 9) > 0.55 ? '#8f867b' : '#b3a99c'
  }
  const S = a => a.map(v => v * k)
  m.part(
    'wing',
    tone,
    pair((s, L) => {
      const w = [mothWing(s, 'wing' + L, 0.35, 0.42, 0.33, 0.21), mothWing(s, 'wing' + L, 0.26, 0.15, 0.22, 0.15)]
      return w.map(q => f(q.bone, S(q.c), q.r * k, p => q.d(p.map(v => v / k)) * k))
    }),
    { k: 0.01, keep: 1, soft: 0.02 },
  )
  m.part(
    'mohair',
    '#8b8177',
    [e('body', S([-0.02, 0.22, 0]), S([0.11, 0.2, 0.11])), e('body', S([0.03, 0.42, 0]), S([0.115, 0.11, 0.12]))],
    { k: 0.04 * k },
  )
  m.part(
    'gloss',
    '#0d0a0a',
    pair(s => e('body', S([0.12, 0.44, 0.06 * s]), 0.032 * k)),
    { cell: 0.016 * k },
  )
  m.part(
    'yarn',
    '#6d645b',
    pair(s => c('body', S([0.06, 0.5, 0.05 * s]), S([0.17, 0.68, 0.16 * s]), 0.014 * k, 0.024 * k)),
    { cell: 0.018 * k },
  )
  extra?.(m, k)
  return m
}
moth('moth', 1.15) // 0
{
  const m = add(new Model('bunny', { cell: 0.05 }).bones_({ root: [null, [0, 0, 0]], body: ['root', [0, 0.3, 0]] })) // 1
  m.part(
    'dust',
    '#8c8580',
    [
      e('body', [0, 0.34, 0], [0.34, 0.29, 0.34]),
      e('body', [-0.2, 0.24, 0.16], 0.18),
      e('body', [-0.14, 0.26, -0.2], 0.17),
      e('body', [0.1, 0.5, 0.1], 0.16),
      e('body', [0.06, 0.52, -0.12], 0.15),
    ],
    { k: 0.08 },
  )
  m.part('glow', '#ffe9b0', glowEyes('body', 0.37, 0.36, 0.11, 0.055), { cell: 0.02, keep: 1 })
}
{
  const m = add(
    new Model('worm', { cell: 0.04 }).bones_({
      root: [null, [0, 0, 0]],
      head: ['root', [0.36, 0.24, 0]],
      s1: ['root', [0.12, 0.2, 0]],
      s2: ['root', [-0.12, 0.2, 0]],
      s3: ['root', [-0.36, 0.18, 0]],
    }),
  ) // 2
  const col = p => (Math.sin(p[0] * 26) > 0.2 ? '#cbb88f' : '#a78f66')
  m.part(
    'sock',
    col,
    [
      e('head', [0.4, 0.3, 0], [0.22, 0.23, 0.23]),
      e('s1', [0.14, 0.25, 0], [0.2, 0.22, 0.23]),
      e('s2', [-0.1, 0.23, 0], [0.2, 0.21, 0.22]),
      e('s3', [-0.34, 0.2, 0], [0.18, 0.18, 0.19]),
      e('s3', [-0.52, 0.15, 0], [0.12, 0.12, 0.13]),
    ],
    { k: 0.035 },
  )
  m.part('felt', '#4a2c22', [e('head', [0.585, 0.26, 0], [0.05, 0.075, 0.1])], { cell: 0.026 })
  m.part(
    'felt',
    '#efe5cc',
    pair(s => c('head', [0.63, 0.3, 0.035 * s], [0.64, 0.2, 0.03 * s], 0.025, 0.01)),
    { cell: 0.018, bald: 1 },
  )
  m.part(
    'gloss',
    '#0e0a09',
    pair(s => e('head', [0.54, 0.4, 0.12 * s], 0.04)),
    { cell: 0.02 },
  )
}
{
  const m = add(
    new Model('fish', { cell: 0.034 }).bones_({
      root: [null, [0, 0, 0]],
      body: ['root', [0.1, 0.12, 0]],
      tail: ['body', [-0.15, 0.1, 0]],
      tail2: ['tail', [-0.4, 0.08, 0]],
    }),
  ) // 3
  m.part(
    'tin',
    '#aab1ba',
    [
      e('body', [0.16, 0.13, 0], [0.2, 0.105, 0.15]),
      e('body', [-0.02, 0.13, 0], [0.18, 0.1, 0.13]),
      e('tail', [-0.2, 0.11, 0], [0.16, 0.08, 0.1]),
      e('tail2', [-0.4, 0.09, 0], [0.14, 0.055, 0.06]),
    ],
    { k: 0.025 },
  )
  m.part(
    'yarn',
    '#8d929b',
    [
      pair(s => c('body', [0.32, 0.16, 0.05 * s], [0.62, 0.28, 0.2 * s], 0.015, 0.006)),
      ...[-1, 0, 1].map(i => c('tail2', [-0.5, 0.09, 0.02 * i], [-0.78, 0.13, 0.14 * i], 0.014, 0.006)),
    ],
    { cell: 0.018, k: 0.01 },
  )
  m.part(
    'gloss',
    '#0c0b10',
    pair(s => e('body', [0.29, 0.18, 0.08 * s], 0.032)),
    { cell: 0.016 },
  )
}
const damp = (name, k) => {
  const m = add(new Model(name, { cell: 0.055 * k }).bones_({ root: [null, [0, 0, 0]], body: ['root', [0, 0.3 * k, 0]] })),
    S = a => a.map(v => v * k)
  const pud = [...Array(9)].map((_, i) => {
    const a = i * 0.7 + 0.2,
      r = 0.62 + 0.16 * Math.sin(i * 2.3)
    return e('root', S([Math.cos(a) * r, 0.035, Math.sin(a) * r]), S([0.24, 0.06, 0.22]))
  })
  m.part('damp', '#3d4a57', [e('body', S([0, 0.36, 0]), S([0.44, 0.44, 0.47])), e('root', S([0, 0.08, 0]), S([0.7, 0.12, 0.7])), ...pud], {
    k: 0.17 * k,
  })
  m.part('glow', '#d9f3ff', glowEyes('body', 0.475 * k, 0.42 * k, 0.13 * k, 0.055 * k), { cell: 0.024 * k, keep: 1 })
  m.part(
    'felt',
    '#5e93a3',
    [
      [0.1, 0.7, 0.3],
      [0.3, 0.55, -0.25],
      [-0.1, 0.74, -0.12],
    ].map(([x, y, z]) => e('body', S([x, y, z]), S([0.05, 0.075, 0.05]))),
    { cell: 0.03 * k },
  )
  return m
}
damp('damp', 1.2) // 4
damp('drip', 0.56) // 5
{
  const m = add(
    new Model('beetle', { cell: 0.045 }).bones_({
      root: [null, [0, 0, 0]],
      body: ['root', [0, 0.28, 0]],
      head: ['body', [0.4, 0.26, 0]],
      legL: ['root', [0, 0.2, 0.3]],
      legR: ['root', [0, 0.2, -0.3]],
    }),
  ) // 6
  m.part(
    'leather',
    p => (Math.sin(p[0] * 9 + Math.abs(p[2]) * 5) > 0.35 ? '#7e4a28' : '#4b2a1b'),
    [e('body', [-0.08, 0.32, 0], [0.52, 0.32, 0.44])],
    { seam: 'x', clip: p => 0.17 - p[1] },
  )
  m.part(
    'felt',
    '#2e211c',
    [
      e('body', [-0.05, 0.22, 0], [0.48, 0.14, 0.4]),
      e('head', [0.48, 0.27, 0], [0.2, 0.16, 0.22]),
      pair((s, L) => [0, 1, 2].map(i => c('leg' + L, [0.24 - i * 0.27, 0.2, 0.32 * s], [0.3 - i * 0.33, 0.02, 0.6 * s], 0.045, 0.03))),
      pair(s => c('head', [0.62, 0.24, 0.09 * s], [0.8, 0.2, 0.03 * s], 0.035, 0.012)),
    ],
    { k: 0.03 },
  )
  m.part('glow', '#ffd9a0', glowEyes('head', 0.65, 0.3, 0.1, 0.035), { cell: 0.018, keep: 1 })
}
moth('officer', 1.75, (m, k) => {
  // 7
  m.part(
    'felt',
    '#5d2730',
    [
      f('body', [0, 0.28 * k, 0], 0.3 * k, p => {
        const r = Math.hypot(p[0] + 0.02 * k, p[2]) - 0.125 * k
        return Math.max(Math.abs(r) - 0.016, Math.abs(p[1] - 0.24 * k + p[2] * 0.8) * 0.78 - 0.035 * k)
      }),
      e('body', [0.03 * k, 0.545 * k, 0], [0.1 * k, 0.045 * k, 0.105 * k]),
      e('body', [0.12 * k, 0.525 * k, 0], [0.07 * k, 0.015 * k, 0.08 * k]),
    ],
    { cell: 0.03 },
  )
  m.part('metal', '#c8a14c', [e('body', [0.12 * k, 0.555 * k, 0], 0.024 * k), e('body', [0.115 * k, 0.22 * k, 0.02 * k], 0.026 * k)], {
    cell: 0.02,
  })
})
{
  const m = add(
    new Model('wisp', { cell: 0.05 }).bones_({
      root: [null, [0, 0, 0]],
      body: ['root', [0, 0.3, 0]],
      tail: ['body', [-0.2, 0.3, 0]],
      tail2: ['tail', [-0.55, 0.3, 0]],
    }),
  ) // 8
  m.part(
    'dust',
    '#aebdc9',
    [
      e('body', [0.05, 0.34, 0], [0.25, 0.24, 0.24]),
      c('tail', [-0.1, 0.34, 0.02], [-0.45, 0.26, 0.1], 0.18, 0.11),
      c('tail2', [-0.45, 0.26, 0.1], [-0.85, 0.34, -0.05], 0.11, 0.03),
    ],
    { k: 0.1 },
  )
  m.part('glow', '#e6fbff', [...glowEyes('body', 0.31, 0.38, 0.09, 0.04, -1), e('body', [0.32, 0.25, 0], [0.03, 0.05, 0.045])], {
    cell: 0.02,
    keep: 1,
  })
}
{
  const m = add(new Model('ball', { cell: 0.045 }).bones_({ root: [null, [0, 0, 0]], body: ['root', [0, 0.5, 0]] })) // 9 a mothball: chalky, chipped, in its paper band, and cross about it
  const dir = (a, h) => {
      const q = Math.sqrt(1 - h * h)
      return [Math.cos(a) * q * 0.5, 0.5 + h * 0.5, Math.sin(a) * q * 0.5]
    },
    pits = [...Array(26)]
      .map((_, n) => [dir(n * 2.4, 1 - (n + 0.5) / 13), 0.05 + ((n * 7) % 5) * 0.012])
      .filter(([q]) => !(q[0] > 0.3 && Math.abs(q[2]) < 0.3))
  const near = p => Math.min(...pits.map(([q, r]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / r))
  m.part('card', p => (near(p) < 1.05 ? '#7d8a99' : near(p) < 1.5 ? '#a9b3bd' : '#c9cfd2'), [e('body', [0, 0.5, 0], 0.5)], {
    cut: [...pits.map(([q, r]) => e('body', q, r)), e('body', [-0.3, 0.86, 0.22], 0.17), e('body', [0.02, 0.12, -0.4], 0.15)],
    ripple: p => 0.014 * Math.sin(p[0] * 17) * Math.sin(p[1] * 15) * Math.sin(p[2] * 16),
  })
  m.part(
    'felt',
    p => (Math.abs(p[2]) > 0.1 && Math.sin(Math.atan2(p[0], p[1] - 0.5) * 14) > 0.55 ? '#e8d9b4' : '#a3342c'),
    [
      f('body', [0, 0.5, 0], 0.56, p => {
        const y = p[1] - 0.5,
          r = Math.hypot(p[0], y, p[2])
        return Math.max(Math.abs(r - 0.515) - 0.018, Math.abs(p[0] + 0.16 + 0.02 * Math.sin(Math.atan2(p[2], y) * 9)) - 0.085)
      }),
    ],
    { cell: 0.035 },
  )
  m.part('dust', '#8c8580', [e('body', [-0.1, 0.06, 0.22], [0.12, 0.06, 0.1]), e('body', [-0.36, 0.72, -0.24], [0.08, 0.09, 0.08])], {
    k: 0.03,
  })
  m.part(
    'felt',
    '#2b2026',
    pair(s => c('body', [0.44, 0.7, 0.05 * s], [0.385, 0.775, 0.24 * s], 0.035, 0.022)).concat(
      c('body', [0.475, 0.36, -0.1], [0.475, 0.36, 0.1], 0.02, 0.02),
    ),
    { cell: 0.024 },
  )
  m.part('glow', '#ffd9a0', glowEyes('body', 0.475, 0.56, 0.13, 0.045), { cell: 0.02, keep: 1 })
}
{
  const m = add(
    new Model('thief', { cell: 0.04 }).bones_({
      root: [null, [0, 0, 0]],
      body: ['root', [0, 0.3, 0]],
      head: ['body', [0.2, 0.5, 0]],
      legL: ['root', [0, 0.15, 0.1]],
      legR: ['root', [0, 0.15, -0.1]],
    }),
  ) // 10
  m.part(
    'felt',
    '#4f5663',
    [
      e('body', [0.04, 0.34, 0], [0.18, 0.24, 0.18]),
      pair((s, L) => c('leg' + L, [0.03, 0.16, 0.09 * s], [0.08, 0.04, 0.1 * s], 0.055, 0.05)),
    ],
    { k: 0.05 },
  )
  m.part(
    'tin',
    '#aab1ba',
    [e('head', [0.16, 0.58, 0], [0.18, 0.15, 0.16]), pair(s => c('head', [0.26, 0.66, 0.05 * s], [0.44, 0.86, 0.18 * s], 0.014, 0.006))],
    { k: 0.02, cell: 0.03 },
  )
  m.part(
    'leather',
    '#1f1a1c',
    [
      f('head', [0.16, 0.6, 0], 0.24, p =>
        Math.max(
          Math.abs(Math.hypot((p[0] - 0.16) / 0.19, (p[1] - 0.58) / 0.16, p[2] / 0.17) - 1) * 0.16 - 0.014,
          Math.abs(p[1] - 0.61) - 0.045,
        ),
      ),
    ],
    { cell: 0.024 },
  )
  m.part(
    'gloss',
    '#f3eeda',
    pair(s => e('head', [0.325, 0.61, 0.07 * s], 0.036)),
    { cell: 0.018 },
  )
  m.part('linen', '#cbb68d', [e('body', [-0.26, 0.5, 0], [0.27, 0.3, 0.28]), c('body', [-0.2, 0.75, 0], [-0.12, 0.86, 0], 0.1, 0.13)], {
    k: 0.06,
    seam: 'z',
  })
}
{
  const m = add(
    new Model('nozzle', { cell: 0.045 }).bones_({
      root: [null, [0, 0, 0]],
      body: ['root', [0, 0.3, 0]],
      tail: ['body', [-0.3, 0.3, 0]],
      tail2: ['tail', [-0.75, 0.3, 0]],
    }),
  ) // 11
  m.part(
    'tin',
    '#7a2f35',
    [
      f('body', [0.2, 0.24, 0], 0.6, p => {
        const x = p[0] - 0.2,
          u = Math.max(0, Math.min(1, (x + 0.3) / 0.55)),
          w = 0.13 + u * 0.3,
          h = 0.16 - u * 0.02
        return Math.max(Math.abs(p[2]) - w, Math.abs(p[1] - 0.22) - h, Math.abs(x) - 0.28) * 0.8 - 0.02
      }),
    ],
    { cut: [b('body', [0.5, 0.2, 0], [0.18, 0.085, 0.36], 0.03)] },
  )
  const hose = []
  for (let i = 0; i < 13; i++)
    hose.push(
      t(i < 5 ? 'tail' : 'tail2', [-0.14 - i * 0.085, 0.26 + Math.sin(i * 0.5) * 0.08, Math.sin(i * 0.4) * 0.09], 0.075, 0.042, {
        rot: [0, 0, 90],
      }),
    )
  m.part('leather', '#2b2a2e', hose, { k: 0.02, cell: 0.034 })
  m.part('glow', '#ffd38a', glowEyes('body', 0.27, 0.42, 0.13, 0.04), { cell: 0.02, keep: 1 })
}
while (foes.length < 16) foes.push(null)
{
  const m = add(
    new Model('gnaw', { cell: 0.075 }).bones_({
      root: [null, [0, 0, 0]],
      head: ['root', [0.7, 0.9, 0]],
      s1: ['root', [0.1, 0.6, 0]],
      s2: ['root', [-0.6, 0.55, 0]],
      s3: ['root', [-1.2, 0.45, 0]],
    }),
  ) // 16 Major Gnaw
  const col = p => (Math.sin(p[0] * 11) > 0.25 ? '#c9b487' : '#9b8058')
  m.part(
    'sock',
    col,
    [
      e('head', [0.75, 1.05, 0], [0.62, 0.66, 0.66]),
      e('s1', [0.15, 0.7, 0], [0.6, 0.66, 0.72]),
      e('s2', [-0.55, 0.62, 0], [0.6, 0.62, 0.7]),
      e('s3', [-1.2, 0.48, 0], [0.5, 0.5, 0.56]),
      e('s3', [-1.7, 0.34, 0], [0.32, 0.33, 0.36]),
      ...[0, 1, 2, 3].flatMap(i => pair(s => e(['s1', 's1', 's2', 's3'][i], [0.45 - i * 0.48, 0.1, 0.5 * s], [0.13, 0.14, 0.13]))),
    ],
    { k: 0.1 },
  )
  m.part('felt', '#3f221c', [e('head', [1.27, 0.9, 0], [0.16, 0.24, 0.32])], { cell: 0.05 })
  m.part(
    'felt',
    '#efe5cc',
    pair(s => c('head', [1.41, 1.06, 0.1 * s], [1.45, 0.72, 0.09 * s], 0.08, 0.035)),
    { cell: 0.035, bald: 1 },
  )
  m.part(
    'gloss',
    '#100b0a',
    pair(s => e('head', [1.2, 1.3, 0.3 * s], [0.09, 0.11, 0.11])),
    { cell: 0.035 },
  )
  m.part(
    'felt',
    '#5f4a30',
    pair(s => c('head', [1.24, 1.48, 0.16 * s], [1.14, 1.42, 0.44 * s], 0.05)),
    { cell: 0.035, bald: 1 },
  )
  m.part('tin', '#8d8c86', [e('head', [0.66, 1.42, 0], [0.6, 0.44, 0.64])], { clip: p => 1.48 - p[1] + (p[0] - 0.66) * 0.12, cell: 0.05 })
  m.part(
    'metal',
    '#c8a14c',
    [e('head', [0.66, 1.9, 0], 0.08), c('head', [0.66, 1.86, 0], [0.66, 2.1, 0], 0.03, 0.01), t('head', [0.66, 1.5, 0], 0.63, 0.035)],
    { cell: 0.035 },
  )
  m.part(
    'felt',
    '#7c2a30',
    [
      f('s1', [0.15, 0.75, 0], 0.85, p =>
        Math.max(
          Math.abs(Math.hypot((p[0] - 0.15) / 0.6, (p[1] - 0.7) / 0.66, p[2] / 0.72) - 1.05) * 0.6 - 0.03,
          Math.abs(p[1] - 0.75 + p[2] * 0.8) * 0.78 - 0.1,
        ),
      ),
    ],
    { cell: 0.05 },
  )
}
{
  const m = add(
    new Model('leak', { cell: 0.09 }).bones_({
      root: [null, [0, 0, 0]],
      body: ['root', [0, 0.8, 0]],
      armL: ['body', [0.2, 1, 0.8]],
      armR: ['body', [0.2, 1, -0.8]],
    }),
  ) // 17
  const pud = [...Array(12)].map((_, i) => {
    const a = i * 0.55,
      r = 1.55 + 0.35 * Math.sin(i * 2.3)
    return e('root', [Math.cos(a) * r, 0.05, Math.sin(a) * r], [0.5, 0.1, 0.46])
  })
  m.part(
    'damp',
    '#3a4856',
    [
      e('body', [0, 1.0, 0], [0.95, 1.1, 1.05]),
      e('body', [0.1, 1.8, 0], [0.62, 0.55, 0.66]),
      e('root', [0, 0.15, 0], [1.6, 0.24, 1.6]),
      ...pud,
      pair((s, L) => [
        c('arm' + L, [0.1, 1.2, 0.85 * s], [0.6, 0.8, 1.4 * s], 0.26, 0.2),
        c('arm' + L, [0.6, 0.8, 1.4 * s], [0.95, 0.3, 1.35 * s], 0.2, 0.24),
      ]),
    ],
    { k: 0.36 },
  )
  m.part('glow', '#d9f3ff', glowEyes('body', 0.84, 1.72, 0.22, 0.1), { cell: 0.04, keep: 1 })
  m.part('gloss', '#0b1118', [e('body', [0.98, 1.34, 0], [0.1, 0.15, 0.27])], { cell: 0.045 })
  m.part(
    'felt',
    '#5e93a3',
    [
      [0.5, 2.05, 0.4],
      [0.3, 2.2, -0.35],
      [0.75, 1.0, 0.5],
      [0.8, 0.8, -0.45],
      [-0.2, 2.25, 0.1],
    ].map(([x, y, z]) => e('body', [x, y, z], [0.1, 0.16, 0.1])),
    { cell: 0.05 },
  )
  m.part(
    'tin',
    '#8f979c',
    [
      f('body', [0, 2.5, 0], 0.6, p => {
        const y = p[1] - 2.42,
          r = Math.hypot(p[0], p[2]),
          R = 0.34 + y * 0.22
        return Math.max(Math.abs(r - R) - 0.025, Math.abs(y) - 0.24)
      }),
      f('body', [0, 2.66, 0], 0.5, p => Math.max(Math.hypot(p[0], p[2]) - 0.4, Math.abs(p[1] - 2.65) - 0.025)),
    ],
    { cell: 0.05 },
  )
}
{
  const m = add(
    new Model('draught', { cell: 0.075 }).bones_({
      root: [null, [0, 0, 0]],
      body: ['root', [0, 1.3, 0]],
      head: ['body', [0.1, 2, 0]],
      armL: ['body', [0.1, 1.7, 0.5]],
      armR: ['body', [0.1, 1.7, -0.5]],
      tail: ['body', [0, 0.9, 0]],
      tail2: ['tail', [0, 0.4, 0]],
      scarf: ['body', [-0.2, 1.75, 0]],
      scarf2: ['scarf', [-0.8, 1.8, 0.1]],
    }),
  ) // 18
  m.part(
    'dust',
    '#9fb2c1',
    [
      e('body', [0, 1.35, 0], [0.5, 0.55, 0.55]),
      c('tail', [0, 1.0, 0], [-0.1, 0.55, 0.15], 0.42, 0.28),
      c('tail2', [-0.1, 0.55, 0.15], [0.05, 0.12, -0.05], 0.28, 0.08),
      pair((s, L) => [
        c('arm' + L, [0.05, 1.6, 0.5 * s], [0.5, 1.35, 0.95 * s], 0.2, 0.15),
        c('arm' + L, [0.5, 1.35, 0.95 * s], [0.95, 1.5, 0.9 * s], 0.15, 0.1),
      ]),
    ],
    { k: 0.2 },
  )
  m.part('dust', '#b4c5d1', [e('head', [0.08, 2.12, 0], [0.42, 0.4, 0.42])], { k: 0.1 })
  m.part('glow', '#eafcff', [...glowEyes('head', 0.52, 2.18, 0.16, 0.07, -1), e('head', [0.53, 1.96, 0], [0.05, 0.1, 0.09])], {
    cell: 0.032,
    keep: 1,
  })
  m.part(
    'yarn',
    p => (Math.sin(p[0] * 9) > 0 ? '#5c6d8e' : '#c5b99c'),
    [
      t('body', [0.03, 1.78, 0], 0.36, 0.13),
      c('scarf', [-0.2, 1.76, 0.15], [-0.8, 1.85, 0.2], 0.14, 0.13),
      c('scarf2', [-0.8, 1.85, 0.2], [-1.45, 1.7, 0.05], 0.13, 0.08),
    ],
    { k: 0.05, cell: 0.055 },
  )
  m.part(
    'felt',
    '#a9622b',
    [
      [0.4, 1.2, 0.4],
      [-0.3, 1.5, 0.5],
      [0.3, 0.8, -0.4],
      [-0.3, 0.5, 0.3],
      [0.6, 1.5, -0.7],
    ].map(([x, y, z], i) => e('body', [x, y, z], [0.13, 0.04, 0.09], { rot: [i * 40, i * 70, 30] })),
    { cell: 0.036 },
  )
}
{
  const m = add(
    new Model('vacuum', { cell: 0.08 }).bones_({
      root: [null, [0, 0, 0]],
      body: ['root', [-0.4, 0.9, 0]],
      head: ['root', [1, 0.4, 0]],
      bag: ['body', [-0.5, 1.6, 0]],
      hose: ['body', [0.1, 1.9, 0]],
    }),
  ) // 19
  m.part(
    'tin',
    '#7c2b32',
    [
      e('body', [-0.35, 0.85, 0], [0.85, 0.68, 0.78]),
      f('head', [1.05, 0.42, 0], 1.4, p => {
        const x = p[0] - 1.05,
          u = Math.max(0, Math.min(1, (x + 0.5) / 0.9)),
          w = 0.5 + u * 0.62,
          h = 0.34 - u * 0.04
        return Math.max(Math.abs(p[2]) - w, Math.abs(p[1] - 0.4) - h, Math.abs(x) - 0.46) * 0.85 - 0.05
      }),
    ],
    { k: 0.16, cut: [b('head', [1.5, 0.32, 0], [0.32, 0.17, 0.96], 0.06)] },
  )
  m.part('card', '#1d1517', [b('head', [1.32, 0.33, 0], [0.05, 0.19, 0.98], 0.02)], { cell: 0.06 })
  const br = []
  for (let i = 0; i < 17; i++) br.push(c('head', [1.5, 0.16, -0.9 + i * 0.1125], [1.55, 0.03, -0.9 + i * 0.1125], 0.035))
  m.part('yarn', '#d6c9a8', br, { cell: 0.04, k: 0.02 })
  m.part('linen', p => (Math.abs(Math.sin(p[2] * 8)) > 0.82 ? '#8b7a5c' : '#b9a57e'), [e('bag', [-0.75, 1.75, 0], [0.66, 0.95, 0.66])], {
    seam: 'z',
    ripple: p => 0.02 * Math.sin(p[1] * 9 + p[2] * 4),
  })
  m.part('metal', '#c8a14c', [t('body', [-0.4, 1.45, 0], 0.34, 0.07), t('body', [-0.35, 0.85, 0], 0.84, 0.05)], { cell: 0.055 })
  const hs = []
  for (let i = 0; i < 20; i++) {
    const u = i / 19,
      a = u * Math.PI
    hs.push(
      t('hose', [-0.1 + u * 1.0, 1.35 + Math.sin(a) * 1.15 - u * 0.65, 0], 0.13, 0.07, {
        rot: [0, 0, 90 - 180 * (0.5 - Math.abs(u - 0.5)) * (u < 0.5 ? 1 : -1)],
      }),
    )
  }
  m.part('leather', '#26252a', hs, { k: 0.04, cell: 0.055 })
  m.part(
    'glow',
    '#ffcf7a',
    pair(s => e('body', [0.4, 1.08, 0.32 * s], [0.1, 0.13, 0.13])),
    { cell: 0.045, keep: 1 },
  )
  m.part(
    'gloss',
    '#171214',
    pair(s => e('body', [0.49, 1.08, 0.32 * s], [0.03, 0.07, 0.07])),
    { cell: 0.03 },
  )
}
{
  const m = add(
    new Model('general', { cell: 0.08 }).bones_(
      Object.fromEntries(
        Object.entries({
          root: [null, [0, 0, 0]],
          body: ['root', [0, 0.55, 0]],
          head: ['body', [0.1, 1.05, 0]],
          wingL: ['body', [-0.12, 0.9, 0.1]],
          wingR: ['body', [-0.12, 0.9, -0.1]],
          hindL: ['body', [-0.12, 0.66, 0.1]],
          hindR: ['body', [-0.12, 0.66, -0.1]],
          earL: ['head', [0.12, 1.45, 0.1]],
          earR: ['head', [0.12, 1.45, -0.1]],
          armL: ['body', [0.12, 0.8, 0.2]],
          armR: ['body', [0.12, 0.8, -0.2]],
          legL: ['root', [0, 0.3, 0.12]],
          legR: ['root', [0, 0.3, -0.12]],
        }).map(([k, [p, a]]) => [k, [p, a.map(v => v * 2)]]),
      ),
    ),
  ) // 20
  m.parts.push(...butterfly(2, true).parts)
}
{
  // 21 The Big Softy: the whole army, more or less in the right order.
  const m = add(
    new Model('softy', { cell: 0.085 }).bones_({
      root: [null, [0, 0, 0]],
      body: ['root', [0, 0.9, 0]],
      head: ['body', [0.1, 2.2, 0]],
      armL: ['body', [0.05, 1.95, 0.85]],
      armR: ['body', [0.05, 1.95, -0.85]],
      legL: ['root', [0, 0.9, 0.5]],
      legR: ['root', [0, 0.9, -0.5]],
      earL: ['head', [0, 3.2, 0.5]],
      earR: ['head', [0, 3.2, -0.5]],
      tail: ['body', [-0.8, 0.9, 0]],
      tail2: ['tail', [-1.4, 0.6, 0]],
    }),
  )
  m.part(
    'patch',
    '#ffffff',
    [
      e('body', [0, 1.45, 0], [0.9, 0.98, 0.95]),
      pair((s, L) => [
        c('leg' + L, [0, 0.75, 0.48 * s], [0.08, 0.3, 0.52 * s], 0.44, 0.4),
        e('leg' + L, [0.28, 0.2, 0.54 * s], [0.5, 0.22, 0.36]),
        c('arm' + L, [0.05, 1.9, 0.8 * s], [0.5, 1.3, 1.25 * s], 0.33, 0.28),
        e('arm' + L, [0.62, 1.2, 1.3 * s], [0.34, 0.32, 0.33]),
      ]),
      c('tail', [-0.75, 0.8, 0], [-1.35, 0.45, 0.1], 0.36, 0.22),
      c('tail2', [-1.35, 0.45, 0.1], [-1.95, 0.6, 0.25], 0.22, 0.08),
    ],
    { k: 0.22, seam: 'x' },
  )
  m.part(
    'mohair',
    '#a9713a',
    [
      e('head', [0.1, 2.7, 0], [0.78, 0.72, 0.82]),
      pair(s => e('head', [0.35, 2.45, 0.36 * s], 0.4)),
      e('earR', [0, 3.3, -0.62], [0.17, 0.34, 0.34]),
    ],
    { k: 0.16, seam: 'x' },
  )
  m.part('felt', '#e9d3a5', [e('head', [0.78, 2.48, 0], [0.38, 0.3, 0.36])], {})
  m.part('felt', '#2a1b16', [e('head', [1.13, 2.62, 0], [0.11, 0.09, 0.14])], { cell: 0.04 })
  m.part(
    'cord',
    '#c9a16d',
    [c('earL', [0, 3.2, 0.5], [-0.2, 3.95, 0.75], 0.2, 0.26), c('earL', [-0.2, 3.95, 0.75], [-0.1, 4.35, 1.05], 0.26, 0.16)],
    { k: 0.1 },
  )
  m.part('gloss', '#33211a', [e('head', [0.75, 2.95, 0.38], [0.08, 0.17, 0.17])], { cell: 0.04 })
  m.part('gloss', '#c79a5c', [e('head', [0.76, 2.93, -0.38], [0.08, 0.15, 0.15])], { cell: 0.04 })
  m.part(
    'yarn',
    '#56742c',
    [0, 1, 2, 3, 4].map(i =>
      e(i < 4 ? 'body' : 'tail', [-0.82 - (i === 4 ? 0.2 : 0) + Math.abs(i - 1.5) * 0.06, 2.15 - i * 0.33, 0], [0.2, 0.17, 0.1]),
    ),
    { k: 0.05 },
  )
}
{
  // 22 a puff of cotton
  const m = add(new Model('puff', { cell: 0.062 }).bones_({ root: [null, [0, 0, 0]] }))
  m.part(
    'dust',
    '#e6dccb',
    [
      e('root', [0, 0.0, 0], 0.2),
      e('root', [0.15, 0.05, 0.05], 0.14),
      e('root', [-0.13, 0.06, 0.08], 0.15),
      e('root', [0.02, 0.13, -0.08], 0.14),
      e('root', [-0.03, -0.08, 0.13], 0.13),
    ],
    { k: 0.07 },
  )
}
