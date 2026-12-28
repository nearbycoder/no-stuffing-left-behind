// Films real play, one frame at a time. node film.cjs shot [scale] [fps] : writes ../../.work/film/<shot>/%04d.jpg and events.json
const { open } = require('./page.cjs')
const fs = require('fs')
const name = process.argv[2],
  scale = +process.argv[3] || 1,
  fps = +process.argv[4] || 30,
  only = process.argv[5] ? +process.argv[5] : 0
const S = require('./shots.cjs')[name]
;(async () => {
  const W = Math.round(1920 * scale),
    H = Math.round(1080 * scale)
  const g = await open({ w: W, h: H }),
    p = g.page
  await p.goto(g.url + 'play/?quality=high')
  await p.waitForSelector('html[data-ready]', { timeout: 60000 })
  const dir = `../../.work/film/${name}`
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(dir, { recursive: true })
  await p.exposeFunction('put', (i, b) => fs.writeFileSync(`${dir}/${String(i).padStart(4, '0')}.jpg`, Buffer.from(b, 'base64')))
  const sv = S.save ? fs.readFileSync(`saves/${S.save}.bin`).toString('base64') : null
  const ev = await p.evaluate(
    async ({ sv, src, fps, len, only }) => {
      const S = eval('(' + src + ')')
      const G = game,
        s = G.sim,
        st = G.stage,
        r = st.r
      G.lost = true
      await new Promise(k => setTimeout(k, 200))
      if (sv) s.load(Uint8Array.from(atob(sv), c => c.charCodeAt(0)))
      G.state = 'play'
      G.ui.quiet()
      document.querySelector('#cover')?.remove()
      r.dyn = 1
      G.settings.quality = 'high'
      const log = []
      let T = 0
      G.audio.sfx = (n, o = {}) => log.push([+T.toFixed(3), n, o])
      G.ui.say = G.ui.bark = G.ui.pop = G.ui.hint = () => {}
      const A = {
        log,
        poke: (o, row, n, v, i = 0) => {
          const q = row.find(x => x[0] === n)
          q[1] === 'f64' ? (s.f[o.at + q[3] + i] = v) : (s.u[(o.at + q[3] + i) * 2] = v)
        },
        abi: (await import(new URL('js/bindings.js', location.href).href)).abi,
        s,
        st,
        G,
        mix: (a, b, t) => a + (b - a) * t,
        ease: t => {
          t = Math.max(0, Math.min(1, t))
          return t * t * (3 - 2 * t)
        },
        toy: i => s.toys[i],
        near() {
          return [...Array(48).keys()].map(i => s.foes[i]).filter(f => f.on && f.state !== 6)
        },
        team() {
          return [...Array(16).keys()].filter(i => s.toys[i].on === 1 && s.k.owned(i) && s.toys[i].state !== 5)
        },
        sew(l, c) {
          if (!s.act('BEGIN', l[0])) return false
          for (const i of l.slice(1)) s.act('NODE', i)
          if (c) s.act('NODE', l[0])
          return s.act('PULL')
        },
        /* a hand drawing slowly along a list of points */ trace(l, k) {
          const t = s.threads[9]
          const P = n => (n < 16 ? [s.toys[n].x, s.toys[n].y] : n >= 32 && n < 64 ? G.posts[n - 32] : [s.foes[n - 64].x, s.foes[n - 64].y])
          const f = Math.max(0, Math.min(0.9999, k)) * (l.length - 1),
            i = f | 0,
            u = f - i
          const a = P(l[i]),
            b = P(l[i + 1])
          if (!A.on) {
            A.on = 1
            s.act('BEGIN', l[0])
            A.at = 0
          }
          if (i > A.at) {
            s.act('NODE', l[i])
            A.at = i
          }
          s.point(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 0.02, 1)
          if (k >= 1 && A.at < l.length - 1) {
            s.act('NODE', l[l.length - 1])
            A.at = l.length - 1
          }
        },
      }
      if (st.r.loadModels && s.k.night >= 26) {
        st.lawnOn = 1
        await r.loadModels(new URL('assets/lawn.bin.gz', location.href))
      }
      await S.setup?.(A)
      const view = document.querySelector('#view')
      for (let i = 0; i < (S.warm ?? 90); i++) {
        s.step(1)
        G.heard()
        S.pre?.(A, i)
        if (i % 2 === 0) st.frame(1 / 30, 1 / 30, { noThimble: false })
      }
      for (let i = 0; i < (S.lead || 0) * fps; i++) {
        for (let q = 0; q < 60 / fps; q++) {
          s.step(1)
          G.heard()
        }
        st.frame(1 / fps, 1 / fps, { view: S.cam?.(A, 0, 0) })
      }
      log.length = 0
      const n = Math.round(len * fps)
      for (let i = 0; i < n; i++) {
        T = i / fps
        const k = T / len
        const sub = Math.round(60 / fps)
        for (let q = 0; q < sub; q++) {
          S.act?.(A, T + q / 60, k)
          if (!A.hold) {
            s.step(1)
          }
          G.heard()
        }
        if (only && i !== Math.round(only * fps))
          if (only) {
            st.frame(1 / fps, (1 / fps) * s.w.slow, { view: S.cam?.(A, T, k), ...(S.opts?.(A, T, k) || {}) })
            continue
          }
        st.frame(1 / fps, (1 / fps) * (s.w.phase === 4 ? 1 : s.w.slow), { view: S.cam?.(A, T, k), ...(S.opts?.(A, T, k) || {}) })
        const b = await new Promise(k => view.toBlob(k, 'image/jpeg', 0.96))
        const u = new Uint8Array(await b.arrayBuffer())
        let t = ''
        for (let j = 0; j < u.length; j += 8192) t += String.fromCharCode(...u.subarray(j, j + 8192))
        await put(i, btoa(t))
      }
      return log
    },
    {
      sv,
      src:
        '{' +
        Object.entries(S)
          .filter(([, v]) => typeof v === 'function' || typeof v === 'number')
          .map(([k, v]) => (typeof v === 'number' ? `${k}:${v}` : v.toString()))
          .join(',') +
        '}',
      fps,
      len: S.len,
      only,
    },
  )
  fs.writeFileSync(`${dir}/events.json`, JSON.stringify(ev))
  console.log(name, fs.readdirSync(dir).length - 1, 'frames', ev.length, 'sounds', g.errs.slice(0, 4))
  await g.close()
})()
