// The renderer: one warm lamp, one cold corner, and a lot of cloth.
import { M, program, tex, norm, mix, clamp } from './gl.js'
import * as S from './shaders.js'
import { motifTexture } from './motifs.js'

export const TIERS = {
  low: { px: 1.3, scale: 0.85, msaa: 0, shadow: 1024, shells: 3, steps: 0, fog: 4, low: true, bloom: 4 },
  medium: { px: 1.6, scale: 1, msaa: 4, shadow: 2048, shells: 7, steps: 8, fog: 4, bloom: 5 },
  high: { px: 2, scale: 1, msaa: 4, shadow: 3072, shells: 13, steps: 14, fog: 3, bloom: 6 },
}
const unpack = async url => {
  const r = await fetch(url)
  if (!r.ok) throw Error('Missing ' + url)
  // Some hosts hand the file over already unpacked.
  const raw = new Uint8Array(await r.arrayBuffer())
  const b =
    raw[0] === 31 && raw[1] === 139
      ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
      : raw.buffer
  const n = new DataView(b).getUint32(4, true)
  return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), b, at: 8 + n }
}

export class Renderer {
  constructor(canvas, tier = 'high') {
    this.canvas = canvas
    const gl = (this.gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    }))
    if (!gl) throw Error('This attic needs WebGL2')
    this.hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float')
    this.aniso = gl.getExtension('EXT_texture_filter_anisotropic')
    this.models = {}
    this.view = { eye: [10, 14, 22], at: [10, 0, 5.5], fov: 0.5, up: [0, 1, 0] }
    this.VP = M.id()
    this.IVP = M.id()
    this.light = {
      sun: norm([-0.6, 0.74, 0.5]),
      sunC: [1.55, 0.93, 0.5],
      rimD: norm([0.6, 0.3, -0.72]),
      rimC: [0.3, 0.46, 0.82],
      ambW: [0.17, 0.098, 0.085],
      ambC: [0.05, 0.068, 0.125],
      lamp: [2.62, 2.12, 5.5],
      lampC: [3.6, 1.75, 0.6],
      fog: [0.028, 0.037, 0.066],
      sky0: [0.1, 0.09, 0.22],
      sky1: [1.25, 0.42, 0.2],
      moon: 0,
      dust: 1,
      rain: 0,
      grade: [1, 1, 1],
      vig: 1,
      grey: 0,
      exposure: 1,
    }
    this.flash = [0, 0, 0, 0]
    this.flashC = [1, 0.5, 0.3]
    this.iris = [0, 0, 0, 0]
    this.blur = 1
    this.setTier(tier)
    this.buffers()
  }
  setTier(name) {
    this.tier = name
    const q = (this.q = TIERS[name]),
      gl = this.gl,
      d = q.low ? '#define LOW' : ''
    this.P = {
      depth: program(gl, S.depthV, S.depthF),
      cloth: program(gl, S.clothV, S.clothF, d),
      shell: program(gl, S.clothV, S.clothF, '#define SHELL\n' + d),
      room: program(gl, S.roomV, S.roomF, d),
      rope: program(gl, S.ropeV, S.ropeF),
      sprite: program(gl, S.spriteV, S.spriteF),
      mark: program(gl, S.markV, S.markF),
      fill: program(gl, S.fillV, S.fillF),
      blob: program(gl, S.blobV, S.blobF),
      bright: program(gl, S.quadV, S.brightF),
      down: program(gl, S.quadV, S.downF),
      up: program(gl, S.quadV, S.upF),
      fog: program(gl, S.quadV, S.fogF, '#define STEPS ' + Math.max(1, q.steps)),
      final: program(gl, S.quadV, S.finalF, d),
    }
    if (this.sh) gl.deleteTexture(this.sh)
    this.sh = tex(gl, q.shadow, q.shadow, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE)
    this.shF ||= gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shF)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.sh, 0)
    if (!this.gt) {
      const [f, t] = this.hdr ? [gl.RGBA16F, gl.HALF_FLOAT] : [gl.RGBA8, gl.UNSIGNED_BYTE]
      this.gt = tex(gl, 384, 208, f, gl.RGBA, t)
      this.gF = gl.createFramebuffer()
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.gF)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.gt, 0)
    }
    this.GR = [-4, -4, 1 / 30, 1 / 20]
    this.W = 0
    this.resize(true)
  }
  buffers() {
    const gl = this.gl
    this.empty = gl.createVertexArray()
    // Fabrics.
    const n = 15,
      Z = 512
    const t = (this.fab = gl.createTexture())
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, t)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, Z, Z, n)
    const p = program(gl, S.quadV, S.fabricF),
      f = gl.createFramebuffer(),
      u = p.use()
    gl.bindFramebuffer(gl.FRAMEBUFFER, f)
    gl.viewport(0, 0, Z, Z)
    gl.disable(gl.BLEND)
    gl.disable(gl.DEPTH_TEST)
    gl.bindVertexArray(this.empty)
    for (let i = 0; i < n; i++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, i)
      gl.uniform1i(u.uL, i)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, t)
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.REPEAT],
      [gl.TEXTURE_WRAP_T, gl.REPEAT],
    ])
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v)
    if (this.aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4)
    gl.deleteFramebuffer(f)
    this.mot = motifTexture(gl)
    // Room: floor and two walls.
    const q = []
    const quad = (a, b, c, d, n) => {
      for (const v of [a, b, c, b, d, c]) q.push(...v, ...n)
    }
    quad([-3.7, 0, -3.7], [-3.7, 0, 40], [60, 0, -3.7], [60, 0, 40], [0, 1, 0])
    quad([-3.7, 0, -3.7], [60, 0, -3.7], [-3.7, 14, -3.7], [60, 14, -3.7], [0, 0, 1])
    quad([-3.7, 0, 40], [-3.7, 0, -3.7], [-3.7, 14, 40], [-3.7, 14, -3.7], [1, 0, 0])
    this.room = this.vao(new Float32Array(q), [
      [3, 24, 0],
      [3, 24, 12],
    ])
    // Streams.
    const stream = (attrs, stride, inst) => {
      const v = gl.createVertexArray(),
        b = gl.createBuffer()
      gl.bindVertexArray(v)
      gl.bindBuffer(gl.ARRAY_BUFFER, b)
      let o = 0
      attrs.forEach((n, i) => {
        gl.enableVertexAttribArray(i)
        gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, o)
        if (inst) gl.vertexAttribDivisor(i, 1)
        o += n * 4
      })
      return { v, b, size: 0 }
    }
    this.st = {
      rope: stream([4, 4, 4], 12),
      sprite: stream([4, 4, 4], 12, 1),
      glow: stream([4, 4, 4], 12, 1),
      mark: stream([4, 4, 4], 12, 1),
      fill: stream([3, 4], 7),
      blob: stream([4, 4], 8, 1),
    }
    gl.bindVertexArray(null)
  }
  vao(data, attrs) {
    const gl = this.gl,
      v = gl.createVertexArray()
    gl.bindVertexArray(v)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    attrs.forEach(([n, s, o], i) => {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, s, o)
    })
    return v
  }
  async loadModels(url) {
    const gl = this.gl,
      { head, b, at } = await unpack(url)
    for (const m of head) {
      const v = gl.createVertexArray()
      gl.bindVertexArray(v)
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(b, at + m.v, m.count * 24), gl.STATIC_DRAW)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(b, at + m.i, m.total * 2), gl.STATIC_DRAW)
      const A = (i, n, t, nm, o) => {
        gl.enableVertexAttribArray(i)
        gl.vertexAttribPointer(i, n, t, nm, 24, o)
      }
      A(0, 3, gl.SHORT, true, 0)
      A(1, 4, gl.BYTE, true, 8)
      A(2, 4, gl.UNSIGNED_BYTE, false, 12)
      A(3, 4, gl.UNSIGNED_BYTE, true, 16)
      A(4, 1, gl.UNSIGNED_BYTE, true, 20)
      m.vao = v
      m.id = Object.fromEntries(m.bones.map((q, i) => [q.name, i]))
      this.models[m.key] = m
    }
    gl.bindVertexArray(null)
  }
  resize(force) {
    const gl = this.gl,
      q = this.q,
      c = this.canvas,
      w = c.clientWidth || c.width,
      h = c.clientHeight || c.height
    const d = this.fixed ? 1 : Math.min(devicePixelRatio || 1, q.px) * q.scale * (this.dyn || 1),
      W = Math.max(2, Math.round((this.fixed?.[0] || w) * d)),
      H = Math.max(2, Math.round((this.fixed?.[1] || h) * d))
    if (!force && W === this.W && H === this.H) return
    this.W = W
    this.H = H
    c.width = W
    c.height = H
    for (const k of this.kill || [])
      k[0] === 't' ? gl.deleteTexture(k[1]) : k[0] === 'r' ? gl.deleteRenderbuffer(k[1]) : gl.deleteFramebuffer(k[1])
    const K = (this.kill = []),
      [F, T] = this.hdr ? [gl.RGBA16F, gl.HALF_FLOAT] : [gl.RGBA8, gl.UNSIGNED_BYTE]
    const target = (w, h, depth) => {
      const t = tex(gl, w, h, F, gl.RGBA, T),
        f = gl.createFramebuffer()
      gl.bindFramebuffer(gl.FRAMEBUFFER, f)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
      K.push(['t', t], ['f', f])
      const o = { t, f, w, h }
      if (depth) {
        o.d = tex(gl, w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, { min: gl.NEAREST, mag: gl.NEAREST })
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, o.d, 0)
        K.push(['t', o.d])
      }
      return o
    }
    this.main = target(W, H, true)
    this.ms = null
    const max = Math.min(q.msaa, gl.getInternalformatParameter(gl.RENDERBUFFER, F, gl.SAMPLES)?.[0] || 0)
    if (max > 1) {
      const f = gl.createFramebuffer(),
        c = gl.createRenderbuffer(),
        z = gl.createRenderbuffer()
      gl.bindFramebuffer(gl.FRAMEBUFFER, f)
      gl.bindRenderbuffer(gl.RENDERBUFFER, c)
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, max, F, W, H)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c)
      gl.bindRenderbuffer(gl.RENDERBUFFER, z)
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, max, gl.DEPTH_COMPONENT24, W, H)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z)
      K.push(['f', f], ['r', c], ['r', z])
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) this.ms = f
    }
    this.fogT = target(Math.ceil(W / q.fog), Math.ceil(H / q.fog))
    this.bl = []
    let bw = W >> 1,
      bh = H >> 1
    for (let i = 0; i < q.bloom && bw > 6 && bh > 6; i++) {
      this.bl.push(target(bw, bh))
      bw >>= 1
      bh >>= 1
    }
  }
  camera() {
    const v = this.view,
      asp = this.W / this.H,
      P = M.persp(v.fov, asp, 4, 90),
      L = M.look(v.eye, v.at, v.up || [0, 1, 0])
    if (v.shift) {
      P[8] = v.shift[0]
      P[9] = v.shift[1]
    }
    M.mul(this.VP, P, L)
    this.IVP = M.inv(this.VP)
    this.R = [L[0], L[4], L[8]]
    this.U = [L[1], L[5], L[9]]
  }
  project(x, y, z) {
    const m = this.VP,
      w = m[3] * x + m[7] * y + m[11] * z + m[15]
    return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w) * 0.5 + 0.5, 0.5 - ((m[1] * x + m[5] * y + m[9] * z + m[13]) / w) * 0.5, w]
  }
  /** Where a screen point (0 to 1) meets a level plane. */
  pick(u, v, h = 0) {
    const m = this.IVP,
      a = [u * 2 - 1, 1 - v * 2],
      at = z => {
        const o = [0, 1, 2, 3].map(r => m[r] * a[0] + m[r + 4] * a[1] + m[r + 8] * z + m[r + 12])
        return [o[0] / o[3], o[1] / o[3], o[2] / o[3]]
      }
    const p = at(-1),
      q = at(1),
      t = (h - p[1]) / (q[1] - p[1])
    return [p[0] + (q[0] - p[0]) * t, p[2] + (q[2] - p[2]) * t]
  }
  common(u, unit = 0) {
    const gl = this.gl,
      l = this.light
    gl.uniformMatrix4fv(u.uVP, false, this.VP)
    gl.uniform3fv(u.uEye, this.view.eye)
    gl.uniform3fv(u.uSun, l.sun)
    gl.uniform3fv(u.uSunC, l.sunC)
    gl.uniform3fv(u.uRimD, l.rimD)
    gl.uniform3fv(u.uRimC, l.rimC)
    gl.uniform3fv(u.uAmbW, l.ambW)
    gl.uniform3fv(u.uAmbC, l.ambC)
    gl.uniform3fv(u.uLamp, l.lamp)
    gl.uniform3fv(u.uLampC, l.lampC)
    gl.uniform4fv(u.uFlash, this.flash)
    gl.uniform3fv(u.uFlashC, this.flashC)
    gl.uniformMatrix4fv(u.uSVP, false, this.SVP)
    gl.uniform4fv(u.uGR, this.GR)
    gl.uniform1f(u.uTime, this.time)
    gl.uniform1i(u.uFab, 0)
    gl.uniform1i(u.uMotif, 1)
    gl.uniform1i(u.uShadow, 2)
    gl.uniform1i(u.uGround, 3)
  }
  stream(name, data, n) {
    const s = this.st[name],
      gl = this.gl
    gl.bindVertexArray(s.v)
    gl.bindBuffer(gl.ARRAY_BUFFER, s.b)
    const v = data.subarray(0, n)
    if (v.byteLength > s.size) {
      s.size = Math.max(4096, (v.byteLength * 1.5) | 0)
      gl.bufferData(gl.ARRAY_BUFFER, s.size, gl.DYNAMIC_DRAW)
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, v)
  }
  /** scene: { items: [{m, bones, scale?...}], ropes, sprites, glows, marks, fills, blobs } */
  draw(scene, time) {
    const gl = this.gl,
      q = this.q,
      P = this.P
    if (gl.isContextLost()) return
    this.time = time
    this.resize()
    this.camera()
    const sc = this.shadowC || [9.6, 1, 5]
    const s = this.light.sun
    this.SVP = M.mul(
      M.id(),
      M.ortho(-14.5, 14.5, -9.5, 9.5, 1, 50),
      M.look([sc[0] + s[0] * 25, sc[1] + s[1] * 25, sc[2] + s[2] * 25], sc, [0, 1, 0]),
    )
    gl.colorMask(true, true, true, true)
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
    // Floor light and contact shade.
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.gF)
    gl.viewport(0, 0, 384, 208)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.disable(gl.DEPTH_TEST)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    if (scene.blobs.n) {
      const u = P.blob.use()
      gl.uniform4fv(u.uGR, this.GR)
      this.stream('blob', scene.blobs.a, scene.blobs.n)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, scene.blobs.n / 8)
    }
    gl.disable(gl.BLEND)
    // Shadows.
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shF)
    gl.viewport(0, 0, q.shadow, q.shadow)
    gl.enable(gl.DEPTH_TEST)
    gl.depthMask(true)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.POLYGON_OFFSET_FILL)
    gl.polygonOffset(1.6, 3)
    {
      const u = P.depth.use()
      gl.uniformMatrix4fv(u.uVP, false, this.SVP)
      for (const it of scene.items)
        if (it.shadow !== false && !(it.fade < 0.5)) {
          const m = this.models[it.m]
          if (!m) continue
          gl.bindVertexArray(m.vao)
          gl.uniform1f(u.uScale, m.scale)
          gl.uniform4fv(u.uB, it.bones)
          gl.drawElements(gl.TRIANGLES, m.total, gl.UNSIGNED_SHORT, 0)
        }
    }
    gl.disable(gl.POLYGON_OFFSET_FILL)
    // The attic.
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms || this.main.f)
    gl.viewport(0, 0, this.W, this.H)
    const fg = this.light.fog
    gl.clearColor(fg[0] * 0.4, fg[1] * 0.4, fg[2] * 0.4, 1)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    const bind = (i, t, T = gl.TEXTURE_2D) => {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(T, t)
    }
    bind(0, this.fab, gl.TEXTURE_2D_ARRAY)
    bind(1, this.mot, gl.TEXTURE_2D_ARRAY)
    bind(2, this.sh)
    bind(3, this.gt)
    const each = (prog, shell) => {
      const u = prog.use()
      this.common(u)
      for (const it of scene.items) {
        const m = this.models[it.m]
        if (!m || it.hide || (shell && (!m.fuzzy || it.shells === 0))) continue
        gl.bindVertexArray(m.vao)
        gl.uniform1f(u.uScale, m.scale)
        gl.uniform4fv(u.uB, it.bones)
        gl.uniform1f(u.uPuff, it.puff || 0)
        gl.uniform4fv(u.uTint, it.tint || Z4)
        gl.uniform4fv(u.uRim, it.rim || Z4)
        gl.uniform1f(u.uWet, it.wet || 0)
        gl.uniform1f(u.uFill, it.fill || 0)
        gl.uniform1f(u.uDark, it.dark || 0)
        gl.uniform1f(u.uFade, it.fade ?? 1)
        const n = it.decs || 0
        gl.uniform1i(u.uDecs, n)
        if (n) {
          gl.uniform4fv(u.uDec, it.dec)
          gl.uniform4fv(u.uDecN, it.decN)
        }
        if (shell) {
          const k = Math.max(2, Math.round(q.shells * (it.shells || 1)))
          gl.uniform1f(u.uShells, k)
          gl.uniform1f(u.uFur, it.fur ?? 1)
          gl.uniform3fv(u.uLag, it.lag || Z4.subarray(0, 3))
          gl.drawElementsInstanced(gl.TRIANGLES, m.fuzzy, gl.UNSIGNED_SHORT, 0, k)
        } else gl.drawElements(gl.TRIANGLES, m.total, gl.UNSIGNED_SHORT, 0)
      }
    }
    gl.disable(gl.CULL_FACE)
    each(P.cloth, false)
    {
      const u = P.room.use()
      this.common(u)
      const l = this.light
      gl.uniform3fv(u.uSky0, l.sky0)
      gl.uniform3fv(u.uSky1, l.sky1)
      gl.uniform1f(u.uRain, l.rain)
      gl.uniform1f(u.uMoon, l.moon)
      gl.uniform1f(u.uLawn, this.lawn ? 1 : 0)
      gl.bindVertexArray(this.room)
      gl.drawArrays(gl.TRIANGLES, 0, 18)
    }
    // Marks under everyone's feet.
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.depthMask(false)
    if (scene.fills.n) {
      const u = P.fill.use()
      gl.uniformMatrix4fv(u.uVP, false, this.VP)
      gl.uniform1f(u.uTime, time)
      this.stream('fill', scene.fills.a, scene.fills.n)
      gl.drawArrays(gl.TRIANGLES, 0, scene.fills.n / 7)
    }
    if (scene.marks.n) {
      const u = P.mark.use()
      gl.uniformMatrix4fv(u.uVP, false, this.VP)
      gl.uniform1f(u.uTime, time)
      this.stream('mark', scene.marks.a, scene.marks.n)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, scene.marks.n / 12)
    }
    gl.disable(gl.BLEND)
    gl.depthMask(true)
    if (this.ms) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
    if (q.shells) each(P.shell, true)
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
    // Thread, then its light.
    gl.enable(gl.BLEND)
    if (scene.ropes.n) {
      const u = P.rope.use(),
        n = scene.ropes.n / 12,
        h = scene.halo.n / 12
      gl.uniformMatrix4fv(u.uVP, false, this.VP)
      gl.uniform1f(u.uTime, time)
      this.stream('rope', scene.ropes.a, scene.ropes.n)
      gl.uniform1f(u.uHalo, 0)
      gl.drawArrays(gl.TRIANGLES, 0, n)
      if (h) {
        gl.depthMask(false)
        this.stream('rope', scene.halo.a, scene.halo.n)
        gl.uniform1f(u.uHalo, 1)
        gl.drawArrays(gl.TRIANGLES, 0, h)
        gl.depthMask(true)
      }
    }
    gl.depthMask(false)
    if (scene.sprites.n) {
      const u = P.sprite.use()
      gl.uniformMatrix4fv(u.uVP, false, this.VP)
      gl.uniform3fv(u.uR, this.R)
      gl.uniform3fv(u.uU, this.U)
      this.stream('sprite', scene.sprites.a, scene.sprites.n)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, scene.sprites.n / 12)
    }
    gl.depthMask(true)
    gl.disable(gl.BLEND)
    gl.disable(gl.DEPTH_TEST)
    if (this.ms) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.main.f)
      gl.blitFramebuffer(0, 0, this.W, this.H, 0, 0, this.W, this.H, gl.COLOR_BUFFER_BIT, gl.NEAREST)
      gl.blitFramebuffer(0, 0, this.W, this.H, 0, 0, this.W, this.H, gl.DEPTH_BUFFER_BIT, gl.NEAREST)
    }
    gl.bindVertexArray(this.empty)
    const pass = (p, t, f) => {
      const u = p.use()
      gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null)
      gl.viewport(0, 0, t ? t.w : this.W, t ? t.h : this.H)
      f(u)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    pass(P.fog, this.fogT, u => {
      const l = this.light
      bind(0, this.main.d)
      gl.uniform1i(u.uDepth, 0)
      bind(2, this.sh)
      gl.uniform1i(u.uShadow, 2)
      gl.uniformMatrix4fv(u.uIVP, false, this.IVP)
      gl.uniform3fv(u.uEye, this.view.eye)
      gl.uniform3fv(u.uLamp, l.lamp)
      gl.uniform3fv(u.uLampC, l.lampC)
      gl.uniformMatrix4fv(u.uSVP, false, this.SVP)
      gl.uniform3fv(u.uSunC, l.sunC)
      gl.uniform3fv(u.uFogC, l.fog)
      gl.uniform1f(u.uTime, time)
      gl.uniform1f(u.uDust, q.steps ? l.dust : 0)
      gl.uniform4fv(u.uFlash, this.flash)
      gl.uniform3fv(u.uFlashC, this.flashC)
    })
    const B = this.bl
    B.forEach((t, i) =>
      pass(i ? P.down : P.bright, t, u => {
        const s = i ? B[i - 1] : this.main
        bind(0, s.t)
        gl.uniform1i(u.a, 0)
        gl.uniform2f(u.px, (1 / s.w) * (i ? 1 : 0.9), (1 / s.h) * (i ? 1 : 0.9))
      }),
    )
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    for (let i = B.length - 2; i >= 0; i--)
      pass(P.up, B[i], u => {
        bind(0, B[i + 1].t)
        gl.uniform1i(u.a, 0)
        gl.uniform2f(u.px, 1 / B[i + 1].w, 1 / B[i + 1].h)
        gl.uniform1f(u.k, 0.8)
      })
    gl.disable(gl.BLEND)
    pass(P.final, null, u => {
      bind(0, this.main.t)
      bind(1, B[0].t)
      bind(2, B[Math.min(3, B.length - 1)].t)
      bind(3, this.fogT.t)
      bind(4, this.main.d)
      gl.uniform1i(u.uC, 0)
      gl.uniform1i(u.uBl, 1)
      gl.uniform1i(u.uB2, 2)
      gl.uniform1i(u.uFog, 3)
      gl.uniform1i(u.uDepth, 4)
      gl.uniformMatrix4fv(u.uIVP, false, this.IVP)
      gl.uniform2f(u.uPx, 1 / this.W, 1 / this.H)
      gl.uniform1f(u.uTime, time)
      gl.uniform1f(u.uBlur, this.blur)
      const g = this.light.grade,
        e = this.light.exposure
      gl.uniform3f(u.uGrade, g[0] * e, g[1] * e, g[2] * e)
      gl.uniform1f(u.uVig, this.light.vig)
      gl.uniform1f(u.uGrey, this.light.grey)
      gl.uniform4fv(u.uIris, this.iris)
      gl.uniform1f(u.uAsp, this.W / this.H)
    })
    for (let i = 0; i < 5; i++) {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, null)
    }
  }
}
const Z4 = new Float32Array(4)
/** A growing float list. */
export class Bag {
  constructor(n = 4096) {
    this.a = new Float32Array(n)
    this.n = 0
  }
  clear() {
    this.n = 0
  }
  push(...v) {
    if (this.n + v.length > this.a.length) {
      const b = new Float32Array(this.a.length * 2)
      b.set(this.a)
      this.a = b
    }
    this.a.set(v, this.n)
    this.n += v.length
  }
}
