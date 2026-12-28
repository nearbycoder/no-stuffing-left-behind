// Small tiling cloth textures for the menus and the landing page.
import { spawnSync } from 'node:child_process'
const S = 256,
  h = (x, y) => {
    let n = Math.imul(x * 374761393 + y * 668265263, 1274126177)
    n ^= n >>> 13
    n = Math.imul(n, 1103515245)
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296
  }
const vn = (x, y, p) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g),
    m = a => ((a % p) + p) % p
  return (h(m(i), m(j)) * (1 - u) + h(m(i + 1), m(j)) * u) * (1 - v) + (h(m(i), m(j + 1)) * (1 - u) + h(m(i + 1), m(j + 1)) * u) * v
}
const vn2 = (x, y, p, r) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g),
    m = a => ((a % p) + p) % p,
    n = a => ((a % r) + r) % r
  return (h(m(i), n(j)) * (1 - u) + h(m(i + 1), n(j)) * u) * (1 - v) + (h(m(i), n(j + 1)) * (1 - u) + h(m(i + 1), n(j + 1)) * u) * v
}
const save = (name, f) => {
  const b = Buffer.alloc(S * S * 4)
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const [v, a] = f(x, y),
        o = (y * S + x) * 4
      b[o] = b[o + 1] = b[o + 2] = v
      b[o + 3] = Math.max(0, Math.min(255, a))
    }
  const r = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-v',
      'error',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      `${S}x${S}`,
      '-i',
      '-',
      '-c:v',
      'libwebp',
      '-quality',
      '70',
      '-compression_level',
      '6',
      `docs/play/img/${name}.webp`,
    ],
    { input: b },
  )
  if (r.status) throw Error(r.stderr)
}
// Felt: short crossing fibres, light and dark.
save('felt', (x, y) => {
  let s = 0
  for (let k = 0; k < 6; k++) {
    const q = [
        [8, 128],
        [128, 8],
        [12, 96],
        [96, 12],
        [32, 128],
        [128, 32],
      ][k],
      n = vn2(
        (x / S) * q[0] + k * 5 + Math.sin((y / S) * 6.2832 * 2 + k) * 0.8,
        (y / S) * q[1] + k * 9 + Math.sin((x / S) * 6.2832 * 2 + k) * 2.2,
        q[0],
        q[1],
      )
    s += (n > 0.72 ? (n - 0.72) * 1.5 : 0) - (n < 0.24 ? (0.24 - n) * 1.5 : 0)
  }
  const c = vn(x / 32, y / 32, 8) - 0.5,
    v = s * 0.5 + c * 0.22
  return [v > 0 ? 255 : 0, Math.abs(v) * 90]
})
// Linen: over, under.
save('linen', (x, y) => {
  const p = 4,
    i = Math.floor(x / p),
    j = Math.floor(y / p),
    o = (i + j) % 2,
    f = (x % p) / p - 0.375,
    g = (y % p) / p - 0.375
  const t = o ? 1 - Math.abs(g) * 2 : 1 - Math.abs(f) * 2,
    r = h(o ? j : i + 99, o) - 0.5
  const v = (t - 0.55) * 0.7 + r * 0.35
  return [v > 0 ? 255 : 0, Math.abs(v) * 90]
})
