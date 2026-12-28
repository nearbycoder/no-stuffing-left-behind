// Embroidery drawn once into small textures. Each is a few satin-stitched
// shapes: [colour, path], in a 100 by 100 box.
const c = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
const petals = (n, x, y, r, w, off = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + off,
      p = (d, q) => `${(x + Math.cos(a) * d - Math.sin(a) * q).toFixed(1)} ${(y + Math.sin(a) * d + Math.cos(a) * q).toFixed(1)}`
    return `M${p(6, 0)}Q${p(r * 0.6, w)} ${p(r, 0)}Q${p(r * 0.6, -w)} ${p(6, 0)}`
  }).join('')
const star = (n, x, y, R, r) =>
  'M' +
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (i * Math.PI) / n - Math.PI / 2,
      d = i % 2 ? r : R
    return `${(x + Math.cos(a) * d).toFixed(1)} ${(y + Math.sin(a) * d).toFixed(1)}`
  }).join('L') +
  'Z'
export const motifArt = [
  [
    ['#e9dcb4', 'M50 48C30 12 6 20 12 40C16 54 36 56 50 52C64 56 84 54 88 40C94 20 70 12 50 48'],
    ['#b7a27a', 'M50 54C36 56 24 66 30 80C38 88 48 74 50 58C52 74 62 88 70 80C76 66 64 56 50 54'],
    ['#5f86a0', c(27, 36, 6) + c(73, 36, 6)],
    ['#4b382c', 'M47 34h6v44h-6z'],
  ],
  [
    [
      '#6f8f3a',
      'M50 8C60 14 58 22 66 22C74 22 76 32 68 38C78 40 80 50 70 54C78 58 74 70 62 68C62 76 54 78 50 74C46 78 38 76 38 68C26 70 22 58 30 54C20 50 22 40 32 38C24 32 26 22 34 22C42 22 40 14 50 8',
    ],
    ['#c9b25a', 'M48 22h4v68h-4z'],
    ['#8a5a32', c(74, 80, 9)],
  ],
  [
    ['#4f7a3c', 'M46 56C44 74 48 84 40 94L46 95C54 84 52 72 54 56ZM52 78C64 66 76 70 80 78C70 86 60 86 52 80'],
    ['#c23b4b', petals(6, 50, 38, 32, 19)],
    ['#e58a92', petals(5, 50, 38, 19, 12, 0.3)],
    ['#e8c35a', c(50, 38, 6)],
  ],
  [
    ['#f0c040', 'M58 4L24 54H46L36 96L78 38H54L68 4Z'],
    ['#fff0b0', 'M55 14L36 48H50L46 70L64 44H48Z'],
  ],
  [
    ['#4d94b8', 'M50 6C60 30 80 46 80 66A30 30 0 0 1 20 66C20 46 40 30 50 6'],
    ['#bfe3ee', 'M36 52C28 62 30 76 42 82C36 74 34 64 36 52'],
  ],
  [
    [
      '#4a6078',
      'M46 26h8v52C68 76 76 68 78 58L70 60L82 44L92 60L85 58C82 78 68 90 50 92C32 90 18 78 15 58L8 60L18 44L30 60L22 58C24 68 32 76 46 78ZM32 34h36v8H32Z',
    ],
    ['#d8a94a', c(50, 17, 11)],
  ],
  [
    ['#ec9a34', star(12, 50, 50, 46, 27)],
    ['#ffd766', c(50, 50, 22)],
    ['#ec9a34', c(50, 50, 7)],
  ],
  [
    ['#d1303c', 'M50 90C16 64 8 46 12 30C18 10 42 10 50 30C58 10 82 10 88 30C92 46 84 64 50 90'],
    ['#f2a0a0', 'M24 32C26 22 36 20 40 26C32 26 28 32 28 40C24 38 24 36 24 32'],
  ],
  [
    ['#c9ccd2', 'M50 4L58 16V60H42V16Z'],
    ['#8c5a34', 'M46 66h8v20h-8z'],
    ['#d8a94a', 'M28 58h44v9H28ZM43 84h14v10H43Z'],
  ],
  [
    [
      '#35508c',
      'M6 30C28 28 40 36 50 48C60 30 78 18 96 18C84 28 78 40 68 54C64 66 60 72 72 92C58 84 52 76 48 70C44 78 34 86 22 88C34 78 38 66 38 58C30 44 20 36 6 30',
    ],
    ['#e9dcc0', 'M42 56C50 52 60 54 64 58C58 66 50 68 44 64Z'],
    ['#c5523c', c(66, 45, 6)],
  ],
  [
    ['#f3e6bc', star(4, 50, 50, 48, 13)],
    ['#8fb4d8', star(4, 50, 50, 26, 26)],
    ['#ffffff', star(4, 50, 50, 24, 7)],
  ],
  [
    [
      '#e0a02c',
      [
        [50, 26],
        [29, 38],
        [71, 38],
        [29, 62],
        [71, 62],
        [50, 74],
        [50, 50],
      ]
        .map(([x, y]) => star(3, x, y, 12.5, 12.5))
        .join(''),
    ],
    [
      '#fff0b8',
      [
        [50, 26],
        [29, 62],
        [71, 38],
      ]
        .map(([x, y]) => c(x, y, 5))
        .join(''),
    ],
  ],
]
export function drawMotif(g, i, size) {
  g.save()
  g.scale(size / 100, size / 100)
  for (const [col, d] of motifArt[i]) {
    g.fillStyle = col
    g.fill(new Path2D(d))
  }
  g.restore()
}
export function motifTexture(gl, S = 128) {
  const cv = Object.assign(document.createElement('canvas'), { width: S, height: S }),
    g = cv.getContext('2d', { willReadFrequently: true })
  const t = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, t)
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 7, gl.RGBA8, S, S, motifArt.length)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  motifArt.forEach((_, i) => {
    g.clearRect(0, 0, S, S)
    drawMotif(g, i, S)
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, S, S, 1, gl.RGBA, gl.UNSIGNED_BYTE, cv)
  })
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  return t
}
/** The same motif as inline SVG, for menus. */
export const motifSvg = i =>
  `<svg viewBox="0 0 100 100" aria-hidden="true">${motifArt[i].map(([f, d]) => `<path fill="${f}" d="${d}"/>`).join('')}</svg>`
