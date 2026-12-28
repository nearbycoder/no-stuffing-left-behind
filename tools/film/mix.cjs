// The game's own sounds for every filmed shot, laid end to end, rendered offline.
const { open } = require('./page.cjs')
const fs = require('fs')
const { TL } = require('./timeline.cjs')
;(async () => {
  const g = await open({ w: 640, h: 360 }),
    p = g.page
  await p.goto(g.url + 'play/?quality=low')
  await p.waitForSelector('html[data-ready]')
  const ev = []
  for (const [s, at, len] of TL)
    for (const [t, n, o] of JSON.parse(fs.readFileSync(`../../.work/film/${s}/events.json`))) if (t < len - 0.05) ev.push([at + t, n, o])
  const L = TL.at(-1)[1] + TL.at(-1)[2]
  const b64 = await p.evaluate(
    async ({ ev, L }) => {
      const { Audio } = await import(new URL('js/audio.js', location.href).href)
      const R = 44100,
        off = new OfflineAudioContext(2, Math.ceil(L * R), R)
      let now = 0
      const ctx = new Proxy(off, {
        get(t, k) {
          if (k === 'currentTime') return now
          if (k === 'state') return 'running'
          const v = t[k]
          return typeof v === 'function' ? v.bind(t) : v
        },
      })
      const a = new Audio({ music: 0, effects: 1, voices: 0, mute: false })
      a.ctx = ctx
      a.effects = off.createGain()
      a.effects.gain.value = 0.95
      a.effects.connect(off.destination)
      a.send = off.createGain()
      a.room = off.createConvolver()
      a.room.buffer = a.hall(1.3, 2.6)
      const w = off.createGain()
      w.gain.value = 0.32
      a.room.connect(w)
      w.connect(a.effects)
      a.send.connect(a.effects)
      a.send.connect(a.room)
      a.strings = [196, 262].map(f => a.string(f))
      const base = new URL('audio/', location.href),
        j = await (await fetch(new URL('audio.json', base))).json()
      a.map = j
      for (const [k, v] of Object.entries(j.sfx)) {
        a.bank[k] = []
        for (let i = 0; i < v.n; i++)
          a.bank[k][i] = await off.decodeAudioData(await (await fetch(new URL(`sfx/${k}-${i}.mp3`, base))).arrayBuffer())
      }
      for (const [t, n, o] of ev.sort((x, y) => x[0] - y[0])) {
        now = t
        a.sfx(n, o)
      }
      const out = await off.startRendering(),
        n = out.length,
        d = new Int16Array(n * 2),
        A = out.getChannelData(0),
        B = out.getChannelData(1)
      let pk = 0
      for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(A[i]), Math.abs(B[i]))
      const m = Math.min(1, 0.89 / pk)
      for (let i = 0; i < n; i++) {
        d[i * 2] = A[i] * m * 32767
        d[i * 2 + 1] = B[i] * m * 32767
      }
      const u = new Uint8Array(d.buffer)
      let s = ''
      for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192))
      return btoa(s)
    },
    { ev, L },
  )
  fs.writeFileSync('../../.work/film/effects.raw', Buffer.from(b64, 'base64'))
  console.log(ev.length, 'sounds', L, 's')
  await g.close()
})()
