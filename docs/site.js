// The front page is a quilt that's come apart. Seven patches, six seams.
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)],
  calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const { PI, sin, cos, hypot, random, min, max } = Math
// ---- who's here
const MUGS = [
  [0, 'Sir Reginald Bearington', 'Knight. Leads from the front, leaks from the head.'],
  [1, 'Corporal Corduroy', 'Slingshot. Would like it noted that he did say.'],
  [2, 'Knit', "Bites everyone. It's nothing personal."],
  [3, 'Pincushion', "Four hundred pins. Don't hug without asking."],
  [4, 'The Duchess', 'Velvet. Has never been sat on, and never will be.'],
  [5, 'Monty', "Drummer. Everybody's faster near the drum."],
  [6, 'Nell', 'Stamps the floor flat, and remembers why.'],
  [7, 'Barbara', 'Mends the toys beside her by being woolly at them.'],
  [9, 'Octavia', 'Eight arms. Uses all of them.'],
  [11, 'Gerald', 'Lookout. Can see the biscuits from here.'],
  [12, 'Beans', 'Lands on things.'],
  [14, 'Cinder', 'A dragon who worries about setting fire to people.'],
]
$('#mugs').innerHTML = MUGS.map(
  ([i, n, t]) =>
    `<li><button data-t="${i}"><img src="media/toys/t${i}.webp" width="400" height="400" loading="lazy" alt=""><span><b>${n}</b>${t}</span></button></li>`,
).join('')
const SHOTS = [
  ['01-first-thread', 'Night 1. The first thread.'],
  ['02-shapes', 'Night 10. Three corners make a tent.'],
  ['03-wash-day', 'Wash Day. Old scars become embroidery.'],
  ['04-many-threads', "Night 23. Everybody's holding on to somebody."],
  ['06-the-lawn', 'Night 29. The only one out of doors.'],
  ['05-workbox', 'The workbox. Fourteen of these are one thing or the other.'],
  ['07-phone', 'On a phone.', 1],
  ['08-phone-quilt', 'The workbox, thumb-sized.', 1],
  ['09-phone-lawn', 'Out in the rain.', 1],
]
$('#shots').innerHTML = SHOTS.map(
  ([f, t, tall]) =>
    `<a href="media/shots/${f}.jpg" class="${tall ? 'tall' : ''}"><img src="media/shots/${f}.webp" width="${tall ? 780 : 1200}" height="${tall ? 1688 : 675}" loading="lazy" alt=""><span>${t}</span></a>`,
).join('')
// ---- small sounds, only once somebody has touched the page
let ac,
  on = true
const N = [0, 2, 4, 7, 9, 12, 14, 16]
function pluck(n, g = 0.25, at = 0) {
  if (!on) return
  try {
    ac ||= new AudioContext()
    ac.resume()
    const f = 196 * 2 ** (N[n % 8] / 12),
      R = ac.sampleRate,
      len = (R * 1.2) | 0,
      b = ac.createBuffer(1, len, R),
      a = b.getChannelData(0),
      p = Math.round(R / f),
      r = Float32Array.from({ length: p }, () => random() * 2 - 1)
    let q = 0,
      i = 0
    for (let k = 0; k < len; k++) {
      const v = r[i]
      r[i] = (v * 0.52 + q * 0.48) * 0.995
      q = v
      i = (i + 1) % p
      a[k] = v * min(1, k / 40)
    }
    const s = ac.createBufferSource(),
      v = ac.createGain()
    s.buffer = b
    v.gain.value = g
    s.connect(v).connect(ac.destination)
    s.start(ac.currentTime + at)
  } catch {}
}
let clip
const speak = f => {
  if (!on) return
  try {
    clip?.pause()
    clip = new Audio(`play/audio/voice/${f}.mp3`)
    clip.volume = 0.8
    clip.play().catch(() => {})
  } catch {}
}
$('#hush').onclick = e => {
  on = !on
  e.target.textContent = on ? 'Sound on' : 'Sound off'
  e.target.setAttribute('aria-pressed', !on)
  if (!on) clip?.pause()
}
let wt
function word(who, text, voice) {
  const w = $('#word')
  w.innerHTML = `${who ? `<b>${who}:</b> ` : ''}${text}`
  w.classList.add('on')
  clearTimeout(wt)
  wt = setTimeout(() => w.classList.remove('on'), 2600 + text.length * 45)
  if (voice) speak(voice)
}
function fluff(x, y, n = 10) {
  if (calm) return
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i'),
      s = 10 + random() * 22,
      a = random() * 2 * PI,
      d = 40 + random() * 120
    e.className = 'fluff'
    e.style.cssText = `width:${s}px;height:${s}px;left:${x - s / 2}px;top:${y - s / 2}px`
    document.body.append(e)
    e.animate(
      [
        { transform: 'none', opacity: 1 },
        { transform: `translate(${cos(a) * d}px,${sin(a) * d * 0.6 - 50}px)`, opacity: 1, offset: 0.45, easing: 'ease-in' },
        { transform: `translate(${cos(a) * d * 1.3}px,${240 + random() * 160}px) rotate(200deg)`, opacity: 0 },
      ],
      { duration: 1300 + random() * 700, easing: 'ease-out' },
    ).onfinish = () => e.remove()
  }
}
// ---- the thread: a line of points that fall and pull
const cv = $('#sewn'),
  c = cv.getContext('2d')
let W, H, D
const fit = () => {
  D = min(2, devicePixelRatio)
  W = innerWidth
  H = innerHeight
  cv.width = W * D
  cv.height = H * D
}
fit()
addEventListener('resize', fit)
let rope = null,
  trail = [],
  needle = false,
  going = false
function run() {
  c.setTransform(D, 0, 0, D, 0, 0)
  c.clearRect(0, 0, W, H)
  const now = performance.now()
  if (rope) {
    const P = rope.p,
      n = P.length,
      a = rope.from(),
      b = rope.to
    const L = max(40, hypot(b[0] - a[0], b[1] - a[1]) * 1.06) / (n - 1)
    for (const p of P) {
      const vx = (p.x - p.u) * 0.92,
        vy = (p.y - p.v) * 0.92
      p.u = p.x
      p.v = p.y
      p.x += vx
      p.y += vy + 0.7
    }
    for (let k = 0; k < 14; k++) {
      P[0].x = a[0]
      P[0].y = a[1]
      P[n - 1].x = b[0]
      P[n - 1].y = b[1]
      for (let i = 1; i < n; i++) {
        const p = P[i - 1],
          q = P[i],
          dx = q.x - p.x,
          dy = q.y - p.y,
          d = hypot(dx, dy) || 1,
          f = (d - L) / d / 2
        p.x += dx * f
        p.y += dy * f
        q.x -= dx * f
        q.y -= dy * f
      }
    }
    const path = () => {
      c.beginPath()
      c.moveTo(P[0].x, P[0].y)
      for (let i = 1; i < n - 1; i++) c.quadraticCurveTo(P[i].x, P[i].y, (P[i].x + P[i + 1].x) / 2, (P[i].y + P[i + 1].y) / 2)
      c.lineTo(P[n - 1].x, P[n - 1].y)
    }
    c.lineCap = c.lineJoin = 'round'
    path()
    c.strokeStyle = '#ff5a4555'
    c.lineWidth = 16
    c.stroke()
    path()
    c.strokeStyle = '#7d1410'
    c.lineWidth = 7
    c.stroke()
    path()
    c.strokeStyle = '#ff6450'
    c.lineWidth = 5
    c.stroke()
    path()
    c.setLineDash([3, 6])
    c.strokeStyle = '#ffc0a8'
    c.lineWidth = 2
    c.stroke()
    c.setLineDash([])
  }
  if (trail.length) {
    trail = trail.filter(t => now - t.t < 2600)
    c.setLineDash([12, 9])
    c.lineCap = 'round'
    c.lineWidth = 3.5
    for (let i = 1; i < trail.length; i++) {
      const p = trail[i - 1],
        q = trail[i]
      c.globalAlpha = max(0, 1 - (now - q.t) / 2600)
      c.lineDashOffset = -q.d
      c.strokeStyle = '#ff5a45'
      c.beginPath()
      c.moveTo(p.x, p.y - (scrollY - p.s))
      c.lineTo(q.x, q.y - (scrollY - q.s))
      c.stroke()
    }
    c.globalAlpha = 1
    c.setLineDash([])
  }
  if (rope || trail.length) requestAnimationFrame(run)
  else going = false
}
const go = () => {
  if (!going) {
    going = true
    requestAnimationFrame(run)
  }
}
// ---- seams
const patches = $$('.patch'),
  seams = [],
  SAY = [
    'There we go.',
    'Hold still. Done.',
    "Now that's a stitch.",
    "Never mind. There's more thread.",
    'Look at you lot.',
    'Good as new. Better.',
  ],
  CLIP = ['bark-thimble-1-0', 'bark-thimble-1-2', 'bark-thimble-4-0', 'bark-thimble-3-1', 'bark-thimble-4-1', 'bark-thimble-1-1']
patches.slice(0, -1).forEach((p, i) => {
  const s = document.createElement('div'),
    x = [22, 74, 38, 66, 26, 58][i]
  s.className = 'seam'
  s.style.setProperty('--x', x + '%')
  let d = 'M0 6'
  for (let k = 1; k <= 60; k++) d += `L${((k / 60) * 1000).toFixed(0)} ${k % 2 ? 46 : 6}`
  s.innerHTML = `<button class="a" aria-label="Sew this patch to the next one"></button><p>${i ? '' : 'from here'}</p><button class="b" tabindex="-1" aria-hidden="true"></button><svg viewBox="0 0 1000 52" preserveAspectRatio="none"><path pathLength="1" vector-effect="non-scaling-stroke" d="${d}"/></svg>`
  p.after(s)
  seams.push(s)
  const [a, b] = $$('button', s),
    mid = e => {
      const r = e.getBoundingClientRect()
      return [r.left + r.width / 2, r.top + r.height / 2]
    }
  for (const [from, to] of [
    [a, b],
    [b, a],
  ])
    from.addEventListener('pointerdown', e => {
      if (e.button || rope) return
      e.preventDefault()
      try {
        from.setPointerCapture(e.pointerId)
      } catch {}
      const o = mid(from)
      let far = 0
      rope = {
        p: Array.from({ length: 22 }, () => ({ x: o[0], y: o[1], u: o[0], v: o[1] })),
        from: () => mid(from),
        to: [e.clientX, e.clientY],
      }
      go()
      pluck(0)
      const mv = q => {
          rope.to = [q.clientX, q.clientY]
          far = max(far, hypot(q.clientX - o[0], q.clientY - o[1]))
        },
        up = q => {
          from.removeEventListener('pointermove', mv)
          from.removeEventListener('pointerup', up)
          from.removeEventListener('pointercancel', up)
          const m = mid(to),
            hit = hypot(q.clientX - m[0], q.clientY - m[1]) < 62
          rope = null
          if (hit && q.type === 'pointerup') sew(i)
          else if (far > 12) word('Thimble', 'Button to button. Nearly.')
          else s.dataset.tap = 1
        }
      from.addEventListener('pointermove', mv)
      from.addEventListener('pointerup', up)
      from.addEventListener('pointercancel', up)
    })
  a.addEventListener('click', e => {
    if (e.detail === 0) sew(i)
    else if (s.dataset.tap) {
      word('Thimble', 'Hold it and drag, down to the other button.')
      s.dataset.tap = ''
    }
  })
})
const count = () => {
  const n = $$('.seam.done').length
  $('#count').textContent =
    n === 0 ? 'Six seams have come undone on this page.' : n < 6 ? `${n} of 6 seams sewn.` : "All one quilt. That'll keep somebody warm."
  return n
}
function sew(i, quiet) {
  const s = seams[i]
  if (s.classList.contains('done')) return
  const y = s.getBoundingClientRect()
  s.classList.add('done')
  patches[i].classList.add('low', 'straight')
  patches[i + 1].classList.add('top', 'straight')
  const n = count()
  if (quiet) return
  for (let k = 0; k < 5; k++) pluck(k + (i % 3), 0.22, k * 0.06)
  fluff(y.left + (y.width * parseFloat(s.style.getPropertyValue('--x'))) / 100, y.top - 50, 8)
  if (n < 6) word('Thimble', SAY[i], CLIP[i])
  else {
    word('Thimble', SAY[5], CLIP[5])
    ;[0, 2, 4, 5, 7].forEach((k, j) => pluck(k, 0.3, 0.5 + j * 0.12))
  }
}
function rip(i) {
  const s = seams[i]
  s.classList.remove('done')
  patches[i].classList.remove('low')
  patches[i + 1].classList.remove('top')
  if (!seams[i - 1]?.classList.contains('done')) patches[i].classList.remove('straight')
  if (!seams[i + 1]?.classList.contains('done')) patches[i + 1].classList.remove('straight')
  count()
}
count()
// ---- the loose thread
const T = $('#title'),
  loose = $('#loose')
$$('span', T).forEach(s => {
  const t = s.textContent
  s.setAttribute('aria-hidden', 'true')
  s.innerHTML = [...t].map(l => (l === ' ' ? ' ' : `<i>${l}</i>`)).join('')
})
T.setAttribute('aria-label', 'No Stuffing Left Behind')
let pulls = 0
const LINES = ["Please don't pull that.", 'That was holding something up.', 'I only just did those.', 'Right. Give it here.']
function pull() {
  const L = $$('i:not(.off)', T),
    n = pulls++
  for (let k = 0; k < 5 && L.length; k++) {
    const e = L.splice((random() * L.length) | 0, 1)[0],
      r = e.getBoundingClientRect()
    e.classList.add('off')
    e.style.transform = `translate(${(random() - 0.5) * 90}px,${innerHeight * 0.8}px) rotate(${(random() - 0.5) * 260}deg)`
    e.style.opacity = 0
    if (k < 3) fluff(r.left + r.width / 2, r.top + r.height / 2, 4)
    pluck(4 - k, 0.2, k * 0.05)
  }
  const done = seams.findLastIndex(s => s.classList.contains('done'))
  if (done >= 0 && n % 2) rip(done)
  word('Thimble', LINES[min(3, n)])
  if (n >= 3) {
    pulls = 0
    setTimeout(() => {
      $$('i', T).forEach((e, k) =>
        setTimeout(() => {
          e.classList.remove('off')
          e.style.transform = ''
          e.style.opacity = ''
          if (k % 4 === 0) pluck((k / 3) | 0, 0.16)
        }, k * 45),
      )
    }, 1500)
  }
}
loose.addEventListener('pointerdown', e => {
  e.preventDefault()
  const y0 = e.clientY
  let done = false
  try {
    loose.setPointerCapture(e.pointerId)
  } catch {}
  const mv = q => {
      const d = max(0, min(150, q.clientY - y0))
      loose.style.transform = `scaleY(${1 + d / 170})`
      if (d > 90 && !done) {
        done = true
        pull()
      }
    },
    up = () => {
      loose.removeEventListener('pointermove', mv)
      loose.removeEventListener('pointerup', up)
      loose.removeEventListener('pointercancel', up)
      loose.style.transform = ''
      loose.style.transition = 'transform .4s cubic-bezier(.3,2,.5,1)'
      if (!done) pull()
    }
  loose.style.transition = ''
  loose.addEventListener('pointermove', mv)
  loose.addEventListener('pointerup', up)
  loose.addEventListener('pointercancel', up)
})
loose.addEventListener('click', e => {
  if (e.detail === 0) pull()
})
// ---- Knit bites whoever is standing next to him
let bites = 0
$$('#mugs button').forEach(
  b =>
    (b.onclick = () => {
      const t = +b.dataset.t
      if (t === 2) {
        const all = $$('#mugs li'),
          at = all.indexOf(b.parentNode),
          v = all[at - 1 - (bites % 2) * 0]
        bites++
        if (!v.classList.contains('bit')) {
          v.classList.add('bit')
          const r = v.getBoundingClientRect()
          fluff(r.right - 20, r.top + 90, 14)
          word('Knit', 'Corporal smells of biscuits.', 'bark-knit-0-0')
          pluck(1)
        } else {
          v.classList.remove('bit')
          word('Thimble', 'Got you.', 'bark-thimble-2-0')
        }
      } else {
        pluck(t % 8)
        const n = MUGS.find(m => m[0] === t)
        word('', n[1] + ' would rather be in the attic.')
      }
    }),
)
// ---- the box
let knocks = 0
$('#box').onclick = e => {
  const b = e.currentTarget,
    L = [
      "It's taped shut.",
      'Something inside moved over.',
      'Somebody has written their name on the bottom, in crayon.',
      'Empty. They all went home.',
    ][min(3, knocks++)]
  b.classList.remove('shake')
  void b.offsetWidth
  b.classList.add('shake')
  pluck(0, 0.3)
  if (knocks > 3) b.classList.add('open')
  word('', L)
}
// ---- a moth. Three stitches and it's yours.
const moth = document.createElement('button')
moth.id = 'moth'
moth.setAttribute('aria-label', 'A torn moth. Sew it up?')
moth.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><g class="w"><path d="M31 30C22 8 2 10 5 26c2 8 14 8 26 8zM31 34C18 34 9 42 14 51c5 6 14-4 17-15z" fill="#a9a0a8" stroke="#6f6470" stroke-width="1.500" stroke-dasharray="3 2.500"/></g><g class="w"><path d="M33 30C42 8 62 10 59 26c-2 8-14 8-26 8zM33 34c13 0 22 8 17 17-5 6-14-4-17-15z" fill="#a9a0a8" stroke="#6f6470" stroke-width="1.500" stroke-dasharray="3 2.500"/><path class="tear" d="M46 14l3 8-5 3 5 6" fill="none" stroke="#fff6e4" stroke-width="3.500"/></g><path d="M28 14c-3-6-6-7-9-7M36 14c3-6 6-7 9-7" fill="none" stroke="#5b4d55" stroke-width="2"/><ellipse cx="32" cy="32" rx="6" ry="15" fill="#d8cdb8"/><circle cx="29.500" cy="21" r="1.800" fill="#1a1012"/><circle cx="34.500" cy="21" r="1.800" fill="#1a1012"/></svg>`
$('#sewing').append(moth)
let st = 0,
  mx = -40,
  my = -40,
  ptr = [innerWidth / 2, 200],
  sewn = false
addEventListener(
  'pointermove',
  e => {
    ptr = [e.clientX, e.clientY]
    if (needle && e.pointerType === 'mouse') {
      const l = trail.at(-1),
        d = l ? hypot(e.clientX - l.x, e.clientY - l.y) : 99
      if (d > 5) {
        trail.push({ x: e.clientX, y: e.clientY, s: scrollY, t: performance.now(), d: (l?.d || 0) + d })
        go()
      }
    }
  },
  { passive: true },
)
moth.onclick = () => {
  if (sewn) {
    word('', "It would like to stay, if that's all right.")
    return
  }
  st++
  pluck(st + 2)
  const r = moth.getBoundingClientRect()
  fluff(r.left + 37, r.top + 30, 3)
  if (st < 3) {
    word('', st === 1 ? "One stitch. It's stopped shaking." : 'Two.')
    return
  }
  sewn = true
  $('.tear', moth).setAttribute('stroke', '#ff5a45')
  moth.setAttribute('aria-label', 'A mended moth')
  document.body.append(moth)
  moth.style.position = 'fixed'
  moth.style.pointerEvents = 'none'
  mx = r.left
  my = r.top
  word('Thimble', 'There. You can go home now.')
  needle = true
}
let seen = false
new IntersectionObserver(
  e => {
    seen = e[0].isIntersecting
    if (seen) fly()
  },
  { rootMargin: '100px' },
).observe($('#sewing'))
let flying = false
function fly() {
  if (flying) return
  flying = true
  const f = t => {
    if (!seen && !sewn) {
      flying = false
      return
    }
    const s = calm ? 0 : t / 1000
    if (sewn) {
      const X = ptr[0] + 26 + sin(s * 1.7) * 30,
        Y = ptr[1] - 66 + cos(s * 2.3) * 16
      mx += (X - mx) * 0.05
      my += (Y - my) * 0.05
      moth.style.transform = `translate(${mx}px,${my}px)`
    } else {
      const B = $('#sewing'),
        w = B.clientWidth,
        X = w * (0.76 + 0.16 * sin(s * 0.5)) - 37,
        Y = 46 + 60 * (1 + sin(s * 0.83)) + 9 * sin(s * 5)
      moth.style.transform = `translate(${X}px,${Y}px) rotate(${sin(s * 1.3) * 16}deg)`
    }
    if (calm && !sewn) {
      flying = false
      return
    }
    requestAnimationFrame(f)
  }
  requestAnimationFrame(f)
}
// ---- the little film plays only while you're looking at it
const loop = $('#loop')
if (calm) {
  loop.controls = true
} else
  new IntersectionObserver(
    e => {
      e[0].isIntersecting
        ? loop.play().catch(() => {
            loop.controls = true
          })
        : loop.pause()
    },
    { threshold: 0.3 },
  ).observe(loop)
