// Small WebGL2 and matrix helpers. Matrices are column-major Float32Array(16).
import { safe } from './shaders.js'

export const M = {
  id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(o, a, b) {
    for (let c = 0; c < 4; c++) {
      const x = b[c * 4],
        y = b[c * 4 + 1],
        z = b[c * 4 + 2],
        w = b[c * 4 + 3]
      for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * x + a[r + 4] * y + a[r + 8] * z + a[r + 12] * w
    }
    return o
  },
  persp(fov, asp, n, f) {
    const t = 1 / Math.tan(fov / 2),
      m = new Float32Array(16)
    m[0] = t / asp
    m[5] = t
    m[10] = (f + n) / (n - f)
    m[11] = -1
    m[14] = (2 * f * n) / (n - f)
    return m
  },
  ortho(l, r, b, t, n, f) {
    const m = new Float32Array(16)
    m[0] = 2 / (r - l)
    m[5] = 2 / (t - b)
    m[10] = -2 / (f - n)
    m[12] = -(r + l) / (r - l)
    m[13] = -(t + b) / (t - b)
    m[14] = -(f + n) / (f - n)
    m[15] = 1
    return m
  },
  look(e, c, u) {
    let z = norm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]),
      x = norm(cross(u, z)),
      y = cross(z, x)
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1])
  },
  inv(m) {
    const o = new Float32Array(16),
      [a, b, c, d, e, f, g, h, i, j, k, l, n, p, q, r] = m,
      A = a * f - b * e,
      B = a * g - c * e,
      C = a * h - d * e,
      D = b * g - c * f,
      E = b * h - d * f,
      F = c * h - d * g,
      G = i * p - j * n,
      H = i * q - k * n,
      I = i * r - l * n,
      J = j * q - k * p,
      K = j * r - l * p,
      L = k * r - l * q
    let t = A * L - B * K + C * J + D * I - E * H + F * G
    t = 1 / t
    o[0] = (f * L - g * K + h * J) * t
    o[1] = (c * K - b * L - d * J) * t
    o[2] = (p * F - q * E + r * D) * t
    o[3] = (k * E - j * F - l * D) * t
    o[4] = (g * I - e * L - h * H) * t
    o[5] = (a * L - c * I + d * H) * t
    o[6] = (q * C - n * F - r * B) * t
    o[7] = (i * F - k * C + l * B) * t
    o[8] = (e * K - f * I + h * G) * t
    o[9] = (b * I - a * K - d * G) * t
    o[10] = (n * E - p * C + r * A) * t
    o[11] = (j * C - i * E - l * A) * t
    o[12] = (f * H - e * J - g * G) * t
    o[13] = (a * J - b * H + c * G) * t
    o[14] = (p * B - n * D - q * A) * t
    o[15] = (i * D - j * B + k * A) * t
    return o
  },
}
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const norm = a => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
export const mix = (a, b, t) => a + (b - a) * t
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
export const ease = t => t * t * (3 - 2 * t)
export const hex = h => {
  const n = parseInt(h.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255].map(v => {
    v /= 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
}

export function program(gl, vs, fs, defs = '') {
  const head =
    '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler2DShadow;\n' +
    defs +
    '\n' +
    safe
  const p = gl.createProgram()
  const parts = [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ].map(([t, s]) => {
    const h = gl.createShader(t)
    gl.shaderSource(h, head + s)
    gl.compileShader(h)
    gl.attachShader(p, h)
    return h
  })
  gl.linkProgram(p)
  let ready = false
  const loc = {}
  return {
    p,
    use() {
      if (!ready) {
        if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
          const log = parts.map(h => gl.getShaderInfoLog(h)).join('\n') + gl.getProgramInfoLog(p)
          throw Error('Shader: ' + log.slice(0, 900))
        }
        const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS)
        for (let i = 0; i < n; i++) {
          const a = gl.getActiveUniform(p, i),
            k = a.name.replace('[0]', '')
          loc[k] = gl.getUniformLocation(p, a.name)
        }
        ready = true
      }
      gl.useProgram(p)
      return loc
    },
    loc,
  }
}
export function tex(gl, w, h, ifmt, fmt, type, o = {}) {
  const t = gl.createTexture(),
    T = o.target || gl.TEXTURE_2D
  gl.bindTexture(T, t)
  gl.texImage2D(T, 0, ifmt, w, h, 0, fmt, type, o.data || null)
  gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, o.min || gl.LINEAR)
  gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, o.mag || gl.LINEAR)
  gl.texParameteri(T, gl.TEXTURE_WRAP_S, o.wrap || gl.CLAMP_TO_EDGE)
  gl.texParameteri(T, gl.TEXTURE_WRAP_T, o.wrap || gl.CLAMP_TO_EDGE)
  return t
}
