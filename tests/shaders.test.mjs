// Undefined maths in GLSL comes out differently on every driver: a power of a
// negative number is NaN on Vulkan and often 0 on OpenGL, which once blacked out
// a face. The shaders use a handful of safe helpers instead; this keeps it so.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import * as shaders from '../docs/play/js/shaders.js'

const docs = new URL('../docs/', import.meta.url)
const text = f => readFileSync(new URL(f, docs), 'utf8')
const glsl = Object.entries(shaders).filter(([name, src]) => name !== 'safe' && typeof src === 'string')
const clean = src => src.replace(/\/\/[^\n]*/g, '')

// Every call of `name(`, with its arguments split at the top level.
function calls(src, name) {
  const out = []
  for (const m of src.matchAll(new RegExp(`(?<![\\w.])${name}\\(`, 'g'))) {
    const args = ['']
    let depth = 0
    for (let i = m.index + m[0].length; i < src.length; i++) {
      const c = src[i]
      if (c === ')' && depth === 0) break
      if ('([{'.includes(c)) depth++
      if (')]}'.includes(c)) depth--
      if (c === ',' && depth === 0) args.push('')
      else args[args.length - 1] += c
    }
    out.push(args)
  }
  return out
}

test('the scanner finds what it is looking for', () => {
  assert.deepEqual(calls('a=pow(1.-dot(n,v),3.);powr(b,2.);', 'pow'), [['1.-dot(n,v)', '3.']])
  assert.deepEqual(calls('sqrt(max(0.,x))', 'sqrt'), [['max(0.', 'x)']].map(a => [a.join(',')]))
})

test('no bare pow, smoothstep, normalize, log, acos or asin in any shader', () => {
  assert.ok(glsl.length > 15, 'the shaders were found')
  for (const [name, src] of glsl)
    for (const bare of ['pow', 'smoothstep', 'normalize', 'log', 'log2', 'acos', 'asin'])
      assert.deepEqual(calls(clean(src), bare), [], `${name} calls ${bare}(): use powr, ramp or unit`)
})

test('square roots are of things that cannot be negative', () => {
  // wor() keeps squared distances in a and b; d2 is floored where it is made
  const known = new Set(['a', 'b', 'd2', '(float(i)+.5)/10.'])
  for (const [name, src] of glsl)
    for (const root of ['sqrt', 'inversesqrt'])
      for (const [x] of calls(clean(src), root)) assert.ok(/^(max|abs|dot)\(/.test(x) || known.has(x), `${name}: ${root}(${x})`)
  for (const [name, src] of glsl)
    for (const m of clean(src).matchAll(/\bd2=([^;]*);/g))
      if (/inversesqrt\(d2\)/.test(src) && /uLamp|uFlash/.test(m[1])) assert.match(m[1], /^max\(/, name)
})

test('no angle of a point at the origin, and no division by a length of nothing', () => {
  for (const [name, src] of glsl) {
    for (const a of calls(clean(src), 'atan')) assert.equal(a.length, 1, `${name}: use angle(y,x)`)
    assert.doesNotMatch(clean(src), /\/(dot|length|fwidth|abs)\(/, name)
  }
})

// Anti-aliasing reads vertex values a little outside a triangle, so a colour
// can arrive negative or far too bright: single black or white pixels.
test('vertex colours are clamped before cloth is lit', () => {
  const uses = [...clean(shaders.clothF).matchAll(/\bvC\b(?!;)/g)].length
  assert.equal(uses, 1)
  assert.match(shaders.clothF, /own=clamp\(vC,0\.,1\.\)/)
  // and a glow that fades as 1 - v*v would go dark past the edge of its line
  for (const [name, src] of glsl)
    for (const m of clean(src).matchAll(/(max\(0\.,)?1\.-(v\*v|r|q\.[xy]\*q\.[xy]|\w*\*?\(r-[^;]*?\))\)/g))
      assert.ok(m[1], `${name}: ${m[0]} can go below nothing`)
  assert.match(shaders.clothF, /ao=clamp\(vX\.y,0\.,1\.\)/)
})

test('the helpers guard what they say they guard', () => {
  assert.match(shaders.safe, /powr\(float x,float y\)\{return pow\(max\(x,0\.\),y\);\}/)
  assert.match(shaders.safe, /vec3 unit\(vec3 v\)\{return v\*inversesqrt\(max\(dot\(v,v\),1e-12\)\);\}/)
  for (const [name, src] of glsl)
    for (const [, y] of calls(clean(src), 'powr')) assert.match(y, /^(\d*\.?\d*|1\.\/2\.2|mix\(60\.,6\.,rough\))$/, `${name}: power ${y}`)
})

// GLSL ES reads a plain sampler2D at low precision unless told otherwise, which
// turns a depth texture into stripes on some drivers.
test('every shader is compiled with full precision for floats and samplers', () => {
  const kinds = new Set(glsl.flatMap(([, src]) => [...src.matchAll(/\b[iu]?sampler\w+/g)].map(m => m[0])))
  assert.ok(kinds.has('sampler2D'))
  const files = readdirSync(docs, { recursive: true }).filter(f => /\.(js|html)$/.test(f))
  const makers = files.filter(f => /\.shaderSource\(/.test(text(f)))
  assert.deepEqual(makers, ['play/js/gl.js'], 'all shaders go through one place')
  for (const f of makers) for (const k of ['float', 'int', ...kinds]) assert.ok(text(f).includes(`precision highp ${k};`), `${f}: ${k}`)
  assert.ok(text('play/js/gl.js').includes('safe'), 'the helpers are put in front of every shader')
  for (const f of files.filter(f => !/shaders\.js$/.test(f))) assert.doesNotMatch(text(f), /gl_Position|gl_FragCoord/, `${f} has a shader of its own`)
})
