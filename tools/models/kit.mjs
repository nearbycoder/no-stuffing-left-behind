// A small sculpting kit. Toys are written as soft blobs (distance fields),
// then meshed with surface nets. Each part has one fabric; parts meet at
// crisp seams. Bones and baked occlusion come from the same blobs.
export const lin = h => {
  const n = parseInt(h.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255].map(v => {
    v /= 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
}
const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len: a => Math.hypot(a[0], a[1], a[2]),
}

export const MAT = {
  mohair: 0,
  cord: 1,
  crochet: 2,
  velvet: 3,
  felt: 4,
  sock: 5,
  boucle: 6,
  fleece: 7,
  yarn: 8,
  linen: 9,
  gingham: 10,
  gloss: 11,
  metal: 12,
  leather: 13,
  wood: 14,
  tin: 15,
  patch: 16,
  pearl: 17,
  damp: 18,
  glow: 19,
  card: 20,
  dust: 21,
  wing: 22,
}
// How far the fuzz stands off each fabric, in floor units.
export const FUZZ = {
  0: 0.085,
  1: 0.016,
  2: 0.03,
  3: 0.012,
  4: 0.03,
  5: 0.024,
  6: 0.035,
  7: 0.04,
  8: 0.032,
  9: 0.014,
  10: 0.012,
  16: 0.02,
  21: 0.17,
  22: 0.022,
}

function rot(r) {
  // euler degrees, z then y then x; returns inverse rotation rows
  const [a, b, c] = r.map(v => (v * Math.PI) / 180),
    [sa, ca, sb, cb, sc, cc] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.sin(c), Math.cos(c)]
  const m = [
    [cb * cc, sa * sb * cc - ca * sc, ca * sb * cc + sa * sc],
    [cb * sc, sa * sb * sc + ca * cc, ca * sb * sc - sa * cc],
    [-sb, sa * cb, ca * cb],
  ]
  return p => [
    m[0][0] * p[0] + m[1][0] * p[1] + m[2][0] * p[2],
    m[0][1] * p[0] + m[1][1] * p[1] + m[2][1] * p[2],
    m[0][2] * p[0] + m[1][2] * p[1] + m[2][2] * p[2],
  ]
}
const wrap = (o, c, f, r) => {
  const q = o?.rot ? rot(o.rot) : null
  return {
    ...o,
    c,
    r,
    d: p => {
      let v = V.sub(p, c)
      if (q) v = q(v)
      return f(v)
    },
  }
}
/** Ellipsoid. */
export const e = (bone, c, r, o) => {
  if (typeof r === 'number') r = [r, r, r]
  return {
    bone,
    ...wrap(
      o,
      c,
      v => {
        const k0 = Math.hypot(v[0] / r[0], v[1] / r[1], v[2] / r[2]),
          k1 = Math.hypot(v[0] / r[0] ** 2, v[1] / r[1] ** 2, v[2] / r[2] ** 2)
        return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1
      },
      Math.max(...r),
    ),
  }
}
/** Tapered capsule from a to b. */
export const c = (bone, a, b, ra, rb = ra, o) => {
  const ab = V.sub(b, a),
    l2 = V.dot(ab, ab) || 1e-9
  return {
    bone,
    ...o,
    c: a.map((v, i) => (v + b[i]) / 2),
    r: Math.sqrt(l2) / 2 + Math.max(ra, rb),
    d: p => {
      const v = V.sub(p, a),
        h = Math.min(1, Math.max(0, V.dot(v, ab) / l2))
      return Math.hypot(v[0] - ab[0] * h, v[1] - ab[1] * h, v[2] - ab[2] * h) - ra - (rb - ra) * h
    },
  }
}
/** Rounded box. */
export const b = (bone, ctr, h, round = 0.03, o) => ({
  bone,
  ...wrap(
    o,
    ctr,
    v => {
      const q = v.map((x, i) => Math.abs(x) - h[i] + round)
      return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(...q), 0) - round
    },
    V.len(h),
  ),
})
/** Ring lying in the xz plane before rotation. */
export const t = (bone, ctr, R, r, o) => ({ bone, ...wrap(o, ctr, v => Math.hypot(Math.hypot(v[0], v[2]) - R, v[1]) - r, R + r) })
/** Any function of a point. */
export const f = (bone, ctr, r, d) => ({ bone, c: ctr, r, d })
/** Do something for the left (+z) and right (-z) side. */
export const pair = fn => [fn(1, 'L'), fn(-1, 'R')].flat()

export class Model {
  constructor(name, o = {}) {
    this.name = name
    this.o = o
    this.bones = []
    this.parts = []
  }
  bone(name, parent, at) {
    this.bones.push({ name, parent: parent ? this.bones.findIndex(b => b.name === parent) : -1, at })
    return this
  }
  bones_(o) {
    for (const [n, [p, at]] of Object.entries(o)) this.bone(n, p, at)
    return this
  }
  /** mat, colour (hex or function of point), blobs, options {k: blend, cell, cut: blobs, seam: 'x'|'y'|'z'|[normal,offset], keep} */
  part(mat, col, prims, o = {}) {
    this.parts.push({
      mat: MAT[mat],
      col: typeof col === 'string' ? lin(col) : col,
      prims: prims.flat(9),
      k: 0.08,
      ...o,
      cut: (o.cut || []).flat(9),
    })
    return this
  }
}

const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}
function field(part) {
  const { prims, cut, k, clip } = part
  return p => {
    let d = 1e9
    for (const q of prims) {
      if (V.len(V.sub(p, q.c)) - q.r > d + k + 0.3) continue
      d = smin(d, q.d(p), k)
    }
    for (const q of cut) d = -smin(-d, q.d(p), 0.03)
    if (clip) d = Math.max(d, clip(p))
    if (part.ripple) d += part.ripple(p)
    return d
  }
}

export function build(model) {
  const pos = [],
    nor = [],
    col = [],
    mat = [],
    ao = [],
    bi = [],
    bw = [],
    seam = [],
    fz = [],
    tris = [[], []]
  // Fuzz is clipped short round eyes, noses and mouths.
  const bare = model.parts.map((q, i) => ((q.mat === MAT.gloss || q.mat === MAT.glow || q.bald) && !q.nofade ? i : -1)).filter(i => i >= 0)
  const fields = model.parts.map(field)
  const whole = p => {
    let d = 1e9
    for (const f of fields) d = Math.min(d, f(p))
    return d
  }
  model.parts.forEach((part, pi) => {
    const F = fields[pi],
      cell = part.cell || model.o.cell || 0.045
    const lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9]
    for (const q of part.prims)
      for (let i = 0; i < 3; i++) {
        lo[i] = Math.min(lo[i], q.c[i] - q.r - cell * 2)
        hi[i] = Math.max(hi[i], q.c[i] + q.r + cell * 2)
      }
    const n = hi.map((h, i) => Math.ceil((h - lo[i]) / cell) + 1),
      [nx, ny, nz] = n
    const g = new Float32Array(nx * ny * nz),
      at = (x, y, z) => x + nx * (y + ny * z)
    for (let z = 0; z < nz; z++)
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) g[at(x, y, z)] = F([lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell])
    const id = new Int32Array(nx * ny * nz).fill(-1),
      start = pos.length / 3
    const drop = []
    for (let z = 0; z < nz - 1; z++)
      for (let y = 0; y < ny - 1; y++)
        for (let x = 0; x < nx - 1; x++) {
          let m = 0
          const v = []
          for (let i = 0; i < 8; i++) {
            const s = g[at(x + (i & 1), y + ((i >> 1) & 1), z + (i >> 2))]
            v.push(s)
            if (s < 0) m |= 1 << i
          }
          if (m === 0 || m === 255) continue
          let cx = 0,
            cy = 0,
            cz = 0,
            cn = 0
          for (let i = 0; i < 8; i++)
            for (const bit of [1, 2, 4]) {
              const j = i | bit
              if (j === i || v[i] < 0 === v[j] < 0) continue
              const u = v[i] / (v[i] - v[j])
              cx += (i & 1) + (bit === 1 ? u : 0)
              cy += ((i >> 1) & 1) + (bit === 2 ? u : 0)
              cz += (i >> 2) + (bit === 4 ? u : 0)
              cn++
            }
          let p = [lo[0] + (x + cx / cn) * cell, lo[1] + (y + cy / cn) * cell, lo[2] + (z + cz / cn) * cell]
          const grad = p => {
            const h = cell * 0.3
            const a = [
                F([p[0] + h, p[1], p[2]]) - F([p[0] - h, p[1], p[2]]),
                F([p[0], p[1] + h, p[2]]) - F([p[0], p[1] - h, p[2]]),
                F([p[0], p[1], p[2] + h]) - F([p[0], p[1], p[2] - h]),
              ],
              l = V.len(a) || 1
            return a.map(q => q / l)
          }
          let N = grad(p)
          for (let it = 0; it < 2; it++) {
            const d = Math.max(-cell, Math.min(cell, F(p)))
            p = p.map((q, i) => q - N[i] * d * 0.8)
          }
          N = grad(p)
          id[at(x, y, z)] = pos.length / 3
          pos.push(...p)
          nor.push(...N)
          // Colour from the nearest blobs, so a muzzle can be paler than a face.
          let best = part.prims.map(q => [q.d(p), q]).sort((a, b) => a[0] - b[0])
          let base = typeof part.col === 'function' ? part.col(p, N) : part.col
          if (typeof base === 'string') base = lin(base)
          const bc = best[0][1].col,
            sc = best[1]?.[1].col
          let c0 = bc ? lin(bc) : base
          if (best[1] && bc !== sc) {
            const c1 = sc ? lin(sc) : base,
              u = Math.max(0, 0.5 - (best[1][0] - best[0][0]) / (cell * 1.4))
            c0 = c0.map((q, i) => q + (c1[i] - q) * u)
          }
          col.push(...c0)
          mat.push(part.mat)
          // Bones.
          const w = {}
          const d0 = best[0][0]
          for (const [d, q] of best) {
            const bn = q.bone
            w[bn] = (w[bn] || 0) + Math.exp(-(d - d0) / (part.soft || 0.07))
          }
          const top = Object.entries(w)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 2)
          const bid = n => {
            const i = model.bones.findIndex(b => b.name === n)
            if (i < 0) throw Error(model.name + ': no bone ' + n)
            return i
          }
          const sum = top[0][1] + (top[1]?.[1] || 0)
          bi.push(bid(top[0][0]), bid((top[1] || top[0])[0]))
          bw.push(top[0][1] / sum)
          // Occlusion from the whole toy.
          let occ = 0
          for (const [s, k] of [
            [0.04, 0.3],
            [0.09, 0.28],
            [0.18, 0.24],
            [0.34, 0.18],
          ])
            occ += (Math.max(0, s - whole(p.map((q, i) => q + N[i] * s))) / s) * k
          ao.push(Math.max(0, 1 - occ * 1.15))
          let near = 1
          for (const q of bare) if (q !== pi) near = Math.min(near, Math.max(0, fields[q](p)) / ((FUZZ[part.mat] || 0.03) * 1.3))
          fz.push(0.08 + 0.92 * near * near)
          // Distance to the nearest seam plane.
          let sd = 1
          for (const s of [part.seam || []].flat()) {
            if (s === 'x') sd = Math.min(sd, Math.abs(p[2]))
            else if (s === 'z') sd = Math.min(sd, Math.abs(p[0] - part.prims[0].c[0]))
            else if (s === 'y') sd = Math.min(sd, Math.abs(p[1] - part.prims[0].c[1]))
            else if (typeof s === 'function') sd = Math.min(sd, Math.abs(s(p)))
          }
          seam.push(Math.min(1, sd / 0.12))
          let hidden = false
          if (!part.keep)
            for (let o = 0; o < fields.length; o++)
              if (o !== pi && fields[o](p) < -cell * 0.9) {
                hidden = true
                break
              }
          drop.push(hidden)
        }
    const bin = FUZZ[part.mat] && !part.bald ? 0 : 1
    const quad = (a, b, c, d, flip) => {
      if (a < 0 || b < 0 || c < 0 || d < 0) return
      if (drop[a - start] && drop[b - start] && drop[c - start] && drop[d - start]) return
      flip ? tris[bin].push(a, c, b, b, c, d) : tris[bin].push(a, b, c, b, d, c)
    }
    for (let z = 1; z < nz - 1; z++)
      for (let y = 1; y < ny - 1; y++)
        for (let x = 1; x < nx - 1; x++) {
          const s = g[at(x, y, z)] < 0
          if (s !== g[at(x + 1, y, z)] < 0) quad(id[at(x, y - 1, z - 1)], id[at(x, y, z - 1)], id[at(x, y - 1, z)], id[at(x, y, z)], !s)
          if (s !== g[at(x, y + 1, z)] < 0) quad(id[at(x - 1, y, z - 1)], id[at(x, y, z - 1)], id[at(x - 1, y, z)], id[at(x, y, z)], s)
          if (s !== g[at(x, y, z + 1)] < 0) quad(id[at(x - 1, y - 1, z)], id[at(x, y - 1, z)], id[at(x - 1, y, z)], id[at(x, y, z)], !s)
        }
  })
  return pack(model, { pos, nor, col, mat, ao, bi, bw, seam, fz }, tris[0], tris[1])
}
/** Drop unused vertices and pack. Fuzzy triangles come first. */
export function pack(model, m, fuzzy, plain) {
  const { pos, nor, col, mat, ao, bi, bw, seam, fz } = m,
    S = model.o.scale || 8
  const used = new Map(),
    idx = [...fuzzy, ...plain].map(i => {
      if (!used.has(i)) used.set(i, used.size)
      return used.get(i)
    })
  const count = used.size
  if (count > 65535) throw Error(model.name + ' is too heavy: ' + count)
  const STR = 24,
    buf = Buffer.alloc(count * STR)
  const lo = [9, 9, 9],
    hi = [-9, -9, -9]
  for (const [i, j] of used) {
    const o = j * STR
    for (let q = 0; q < 3; q++) {
      const v = pos[i * 3 + q]
      lo[q] = Math.min(lo[q], v)
      hi[q] = Math.max(hi[q], v)
      buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v / S)) * 32767), o + q * 2)
      buf.writeInt8(Math.round(nor[i * 3 + q] * 127), o + 8 + q)
      buf.writeUInt8(Math.round(Math.sqrt(Math.min(1, col[i * 3 + q])) * 255), o + 16 + q)
    }
    buf.writeInt8(Math.round(seam[i] * 127), o + 11)
    buf.writeUInt8(bi[i * 2], o + 12)
    buf.writeUInt8(bi[i * 2 + 1], o + 13)
    buf.writeUInt8(Math.round(bw[i] * 255), o + 14)
    buf.writeUInt8(mat[i], o + 15)
    buf.writeUInt8(Math.round(ao[i] * 255), o + 19)
    buf.writeUInt8(Math.round(255 * Math.min(1, ((FUZZ[mat[i]] || 0) / 0.2) * (fz ? fz[i] : 1))), o + 20)
  }
  // Places on the cloth that face the player: tears, darns and embroidery go here.
  const spots = [],
    cand = []
  const CL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 16, 9, 22]
  for (const [i] of used)
    if (CL.includes(mat[i]) && ao[i] > 0.72) {
      const n = nor.slice(i * 3, i * 3 + 3),
        f = n[0] * 0.5 + n[1] * 0.35 + n[2] * 0.79
      if (f > 0.62 && n[1] < 0.8) cand.push(i)
    }
  const w = i => {
    const b = model.bones[bi[i * 2]].name
    return (b === 'body' || b === 'root' ? 1.25 : b === 'head' ? 0.95 : 0.75) * (0.6 + 0.4 * ao[i])
  }
  for (let k = 0; k < 11 && cand.length; k++) {
    let best = -1,
      bs = -1
    for (const i of cand) {
      let d = k ? 9 : 1
      for (const s of spots) d = Math.min(d, Math.hypot(pos[i * 3] - s.p[0], pos[i * 3 + 1] - s.p[1], pos[i * 3 + 2] - s.p[2]))
      const v = d * w(i)
      if (v > bs) {
        bs = v
        best = i
      }
    }
    spots.push({
      p: pos.slice(best * 3, best * 3 + 3).map(v => +v.toFixed(3)),
      n: nor.slice(best * 3, best * 3 + 3).map(v => +v.toFixed(3)),
      b: bi[best * 2],
    })
  }
  const ib = Buffer.from(new Uint16Array(idx).buffer)
  return {
    name: model.name,
    bones: model.bones,
    count,
    fuzzy: fuzzy.length,
    total: idx.length,
    verts: buf,
    index: ib,
    scale: S,
    lo: lo.map(v => +v.toFixed(2)),
    hi: hi.map(v => +v.toFixed(2)),
    spots,
    ...model.o.data,
  }
}
