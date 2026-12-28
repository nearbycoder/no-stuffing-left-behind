// Everything made of words and buttons. It asks the Blood module for every
// price and number, and sends commands back.
import { patches, groups, motifs, tempers, kinds, consts as C } from './bindings.js'
import { patchIcon, svg } from './icons.js'
import { motifSvg } from './motifs.js'
import { cast, TOYS, toyRole, nightNames, dreams, hints } from './script.js'
const $ = (s, r = document) => r.querySelector(s)
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
export const fmt = n => {
  if (n < 1000) return String(Math.floor(n))
  const u = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi']
  let i = 0
  while (n >= 1000 && i < u.length - 1) {
    n /= 1000
    i++
  }
  return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.floor(n)) + u[i]
}
const FAB = ['#a8372f', '#3f6f78', '#8a6a35', '#b04a4a', '#b9793a', '#5a7a46', '#6d4f86', '#4b5a8c']
const STAT = {
  0: ['Stuffing per mend', v => fmt(v)],
  1: ['Thread on the spool', v => v.toFixed(1)],
  2: ['Thread wound back each second', v => v.toFixed(1)],
  3: ['A link can take', v => fmt(v)],
  4: ['Links last', v => (v > 999 ? 'for ever' : v.toFixed(0) + 's')],
  5: ['Army stuffing', v => fmt(v)],
  6: ['Army damage each second', v => fmt(v)],
  7: ['Threads at once', v => v],
  8: ['A mouse sews every', v => (v ? v.toFixed(1) + 's' : 'never')],
  9: ['The treadle runs every', v => (v ? v.toFixed(0) + 's' : 'never')],
  10: ['Stuffing from everything', v => '×' + v.toFixed(2)],
  11: ['Places in the line', v => v],
  12: ['The right moment lasts', v => v.toFixed(1) + 's'],
  13: ['Speed of time while drawing', v => Math.round(v * 100) + '%'],
  14: ["Pay while you're away", v => Math.round(v * 100) + '%'],
  15: ['Each extra toy adds', v => '+' + Math.round(v * 100) + '%'],
  17: ['Extra stuffing', v => Math.round(v * 100) + '%'],
}
export const COINS = {
  0: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff3df" stroke="#b79d7c" stroke-width="1.2" d="M6 18a4.500 4.500 0 0 1 0-9 5.500 5.500 0 0 1 10-3 5 5 0 0 1 3 9 4 4 0 0 1-6 3 5 5 0 0 1-7 0z"/><path fill="none" stroke="#d3bd9d" stroke-width="1.1" stroke-linecap="round" d="M8 12c1-2 3-2 4 0M13 9c1-1 3-1 3 1M11 16c2 1 3 0 4-1"/></svg>',
  1: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.500" fill="#e0a13c" stroke="#7b4d14" stroke-width="1.300"/><circle cx="12" cy="12" r="6.500" fill="none" stroke="#8f5c1c" stroke-width="1.200"/><g fill="#5c3809"><circle cx="9.800" cy="9.800" r="1.300"/><circle cx="14.200" cy="9.800" r="1.300"/><circle cx="9.800" cy="14.200" r="1.300"/><circle cx="14.200" cy="14.200" r="1.300"/></g></svg>',
  2: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="#7fc6e8" stroke-width="3" stroke-linecap="round" d="M5 6c10-4 14 3 7 6s-3 9 7 6"/><path fill="none" stroke="#c9ecfa" stroke-width="1" stroke-dasharray="2 2" d="M5 6c10-4 14 3 7 6s-3 9 7 6"/></svg>',
}
const COINN = ['stuffing', 'buttons', 'floss']
const LEARN = {
  2: [
    'A straight line',
    'Sew three toys in a row and they run faster and hit quicker.',
    '<path d="M12 32H80"/><g fill="#e8d6b0"><circle cx="12" cy="32" r="8"/><circle cx="46" cy="32" r="8"/><circle cx="80" cy="32" r="8"/></g>',
  ],
  4: [
    'A triangle is a tent',
    'Go round three toys and back to the first. Everyone inside is shielded.',
    '<path fill="#ff5a4533" d="M46 8L82 54H10Z"/><g fill="#e8d6b0"><circle cx="46" cy="10" r="8"/><circle cx="82" cy="54" r="8"/><circle cx="10" cy="54" r="8"/></g>',
  ],
  8: [
    'A loop is a spin',
    'Close a ring through four or more toys and set them all whirling.',
    '<ellipse fill="#ff5a4533" cx="46" cy="32" rx="34" ry="22"/><g fill="#e8d6b0"><circle cx="46" cy="10" r="7"/><circle cx="80" cy="32" r="7"/><circle cx="46" cy="54" r="7"/><circle cx="12" cy="32" r="7"/></g>',
  ],
  12: [
    'Tripwires',
    'Thread two pieces of furniture together. Whatever crosses it falls over.',
    '<path d="M14 50L78 44"/><path fill="#b98a5a" d="M8 20h10v36H8zM74 16h10v36H74z" stroke="none"/>',
  ],
  13: [
    'Tie a bow',
    'Go round four toys so your thread crosses itself. Everyone on it goes off like a cracker.',
    '<path fill="#ff5a4533" d="M12 12V52L80 12V52Z"/><g fill="#e8d6b0"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="52" r="7"/><circle cx="80" cy="12" r="7"/><circle cx="80" cy="52" r="7"/></g>',
  ],
  20: [
    'A star',
    'Five toys, every line crossing. Everything in the attic stops to look at it.',
    '<path fill="#ff5a4533" d="M46 4L60 58 10 24H82L32 58Z"/>',
  ],
  15: [
    'Patches',
    'Sew a bit of one toy onto another, and its power goes too. In the Line-up.',
    '<rect x="22" y="10" width="48" height="44" rx="4" fill="#5b8390" stroke="#e8d6b0" stroke-dasharray="6 4"/>',
  ],
  18: [
    'One big quilt',
    "Every shape fills the quilt. When it's full, sew the whole army into one.",
    '<path fill="#a8372f" stroke="none" d="M22 8h16v16H22zM54 8h16v16H54zM38 24h16v16H38zM22 40h16v16H22zM54 40h16v16H54z"/><rect x="22" y="8" width="48" height="48"/>',
  ],
  26: [
    'Friends at the door',
    'Everyone you mend stands guard by the fort. Each stops one thief.',
    '<path fill="#a8372f" stroke="none" d="M46 6L84 58H8Z"/><path fill="#1b1015" stroke="none" d="M46 26L60 58H32Z"/><g fill="#b9ad9c" stroke="none"><circle cx="20" cy="46" r="9"/><circle cx="72" cy="46" r="9"/></g><path d="M12 56H80"/>',
  ],
  28: [
    'Out on the lawn',
    'No walls out here. Some of them come from behind.',
    '<path d="M88 32H58M68 22L58 32l10 10M4 32h30M24 22l10 10-10 10"/><circle fill="#e8d6b0" cx="46" cy="32" r="8" stroke="none"/>',
  ],
  24: [
    'Sew them, too',
    'A thread can run through a moth. Three stitches and it goes home mended.',
    '<path d="M8 50L40 30 84 14"/><path fill="#b9ad9c" stroke="none" d="M46 32c-14-20-30-12-24 2s18 10 24 0c6 10 18 14 24 0s-10-22-24-2"/>',
  ],
  50: [
    'A clean thread',
    'Found in the tub. The first thread of every wave costs nothing and mends half as much again. Make it a long one.',
    '<path d="M8 44C24 8 40 60 56 26S80 14 86 30"/><g stroke="#ffe2b0"><path d="M20 12v10M15 17h10M70 44v10M65 49h10"/></g>',
  ],
  51: [
    'Fluffed up',
    'Found in the tub. Sew up someone who has flopped and they bounce back, and everything on top of them goes flying.',
    '<circle fill="#e8d6b0" cx="46" cy="40" r="13" stroke="none"/><path d="M22 28L10 18M70 28L82 18M46 18V6"/>',
  ],
  52: [
    'Nobody left out',
    'Found in the tub. Put every toy on one thread and half of your spool comes back.',
    '<ellipse fill="#ff5a4533" cx="46" cy="32" rx="38" ry="24"/><g fill="#e8d6b0" stroke="none"><circle cx="20" cy="24" r="6"/><circle cx="40" cy="14" r="6"/><circle cx="66" cy="18" r="6"/><circle cx="74" cy="38" r="6"/><circle cx="50" cy="50" r="6"/><circle cx="24" cy="44" r="6"/></g>',
  ],
  53: [
    'Thinks better of it',
    'Found in the tub. The first thread to snap in each wave ties itself back.',
    '<path d="M6 32h26M60 32h26M32 32c4-16 24-16 28 0-4 16-24 16-28 0"/>',
  ],
  54: [
    "The lamp's out",
    "Toys who can't see fight at half speed. Anyone on a thread can see by its glow.",
    '<path fill="#ff5a4533" d="M10 46L46 22 82 46"/><g fill="#e8d6b0" stroke="none"><circle cx="10" cy="46" r="7"/><circle cx="46" cy="22" r="7"/><circle cx="82" cy="46" r="7"/></g>',
  ],
  55: [
    'They want the pillows',
    "This lot won't stop to fight. They're going straight for the fort.",
    '<path fill="#a8372f" stroke="none" d="M26 8L48 56H4Z"/><path d="M88 32H54M64 22L54 32l10 10"/>',
  ],
  56: [
    "Somebody's had the coats",
    "One enormous moth. It's mostly other moths.",
    '<path fill="#b9ad9c" stroke="none" d="M46 34C24-4-2 14 8 36s30 16 38 0c8 16 28 22 38 0S68-4 46 34"/>',
  ],
}
export class UI {
  constructor(game) {
    this.g = game
    this.hud = $('#hud')
    this.panel = $('#panel')
    this.sayEl = $('#say')
    this.queue = []
    this.isOpen = false
    this.tab = 'quilt'
    this.pick = 0
    this.toy = 0
    this.lines = 0
    this.barkAt = 0
    this.said = {}
    this.shown = {}
    this.t = 0
    this.muted = 0
    this.hud.innerHTML = `<div class="purse"><div class="tape coin" id="c0" title="Stuffing">${COINS[0]}<b>0</b></div><div class="tape coin sm" id="c1" title="Buttons" hidden>${COINS[1]}<b>0</b></div><div class="tape coin sm" id="c2" title="Floss" hidden>${COINS[2]}<b>0</b></div></div>
<div class="night"><div class="tape"><small id="nn">Night 1</small><span id="nt"></span></div><div class="waves" id="wv"></div><div class="tape twist" id="twist" hidden></div><div class="fort" id="fort" role="img" hidden>${svg('tent')}<div><i></i></div><b id="cross" hidden></b></div><div class="boss" id="boss" hidden><span></span><div><i></i></div></div></div>
<div class="corner"><button class="round" id="b-mute" aria-label="Sound">${svg('sound')}</button><button class="round" id="b-menu" aria-label="Pause and settings">${svg('menu')}</button></div>
<div class="spool" id="spool" role="img" aria-label="Thread left"><svg viewBox="0 0 104 128"><defs><linearGradient id="wd" x1="0" x2="1"><stop offset="0" stop-color="#8a5f37"/><stop offset=".35" stop-color="#e0b47c"/><stop offset="1" stop-color="#7a5230"/></linearGradient><linearGradient id="td" x1="0" x2="1"><stop offset="0" stop-color="#6d0f0c"/><stop offset=".35" stop-color="#ff6450"/><stop offset="1" stop-color="#7d1410"/></linearGradient></defs><rect x="36" y="18" width="32" height="92" fill="url(#wd)"/><g id="wound"></g><ellipse cx="52" cy="112" rx="42" ry="11" fill="#6b4526"/><ellipse cx="52" cy="107" rx="42" ry="11" fill="url(#wd)"/><ellipse cx="52" cy="20" rx="42" ry="11" fill="#6b4526"/><ellipse cx="52" cy="15" rx="42" ry="11" fill="url(#wd)"/><ellipse cx="52" cy="15" rx="9" ry="3" fill="#3a2414"/><text x="52" y="70" text-anchor="middle" font-size="24" font-weight="700" fill="#fff3da" stroke="#4d0d0a" stroke-width="4" paint-order="stroke" id="sn"></text></svg></div>
<button class="btn quiltbtn" id="b-quilt">${svg('quilt')} Quilt them all</button>
<div class="shop"><button class="cloth next" id="b-next" hidden></button><button class="cloth work" id="b-work">${svg('quilt')}<span>Workbox</span></button></div>`
    $('#b-mute').onclick = () => game.audio.toggle()
    $('#b-menu').onclick = () => this.open('settings')
    $('#b-work').onclick = () => this.open('quilt')
    $('#b-next').onclick = () => this.buyNext()
    $('#b-quilt').onclick = () => game.quilt()
    this.wound = $('#wound')
    this.portraits = {}
  }
  mute(on) {
    $('#b-mute').innerHTML = svg(on ? 'mute' : 'sound')
    $('#b-mute').setAttribute('aria-label', on ? 'Sound is off' : 'Sound is on')
  }
  face(who) {
    const c = cast[who]
    const k = who === 'general' ? 'f20' : c?.toy !== undefined ? 't' + c.toy : who === 'thimble' ? 'thimble' : null
    return k && this.portraits[k] ? `<img alt="" src="${this.portraits[k]}">` : ''
  }
  // ---- the bits on top of the attic
  tick(dt) {
    const { sim } = this.g,
      w = sim.w,
      k = sim.k
    this.t += dt
    const set = (id, v) => {
      if (this.shown[id] === v) return false
      const was = this.shown[id]
      this.shown[id] = v
      return was !== undefined
    }
    this.fl =
      this.fl === undefined ? k.fluff : Math.abs(k.fluff - this.fl) < 1 ? k.fluff : this.fl + (k.fluff - this.fl) * Math.min(1, dt * 9)
    const f = fmt(this.fl)
    if (this.shown.f !== f) {
      this.shown.f = f
      $('#c0 b').textContent = f
    }
    for (const [i, v] of [
      [1, k.buttons],
      [2, k.floss],
    ])
      if (this.shown['c' + i] !== v) {
        const el = $('#c' + i),
          up = v > this.shown['c' + i]
        this.shown['c' + i] = v
        el.hidden = !v && !(i === 2 && k.washes)
        $('b', el).textContent = v
        if (up) {
          el.classList.remove('bump')
          void el.offsetWidth
          el.classList.add('bump')
        }
      }
    const title =
      k.mode === 1
        ? ['The end of autumn', 'The Last Night']
        : k.mode === 3
          ? ['Nightmare', dreams[k.dream][0]]
          : k.mode === 4
            ? ['Box Draft', 'Night ' + (k.night + 1)]
            : ['Night ' + (k.night + 1), nightNames[k.night] || '']
    if (set('nt', title.join('|')) || !$('#nt').textContent) {
      $('#nn').textContent = title[0]
      $('#nt').textContent = title[1]
    }
    const tw = w.phase === 1 ? w.twist : 0
    if (this.shown.tw !== tw) {
      this.shown.tw = tw
      const e = $('#twist')
      e.hidden = !tw
      e.textContent = ['', "The lamp's out", 'After the pillows', 'One enormous moth'][tw] || ''
    }
    const clean = k.washes >= C.FIND_CRISP && k.mode !== 1 && w.phase === 1 && w.crisp !== w.wave + 1
    if (this.shown.clean !== clean) {
      this.shown.clean = clean
      $('#spool').classList.toggle('clean', clean)
    }
    const wv = [w.waves, w.wave, w.phase, k.mode === 1].join()
    if (set('wv', wv) || !$('#wv').children.length)
      $('#wv').innerHTML =
        k.mode === 1
          ? ''
          : Array.from(
              { length: w.waves },
              (_, i) => `<i class="${w.phase === 2 || i < w.wave ? 'did' : i === w.wave && w.phase === 1 ? 'on' : ''}"></i>`,
            ).join('')
    const b = w.boss < 48 ? sim.foes[w.boss] : null,
      bs = b && b.on === 1 && b.kind < 20
    if (set('boss', !!bs) || bs) {
      $('#boss').hidden = !bs
      if (bs) {
        const n = { 16: 'Major Gnaw', 17: 'The Leak', 18: 'The Draught', 19: 'The Vacuum' }[b.kind]
        if (set('bn', n) || !$('#boss span').textContent) $('#boss span').textContent = n
        $('#boss i').style.width = Math.max(0, (b.hp / b.max) * 100).toFixed(1) + '%'
      }
    }
    // How much of the fort is left, once anybody has their eye on it.
    const fq = Math.max(0, Math.round((w.fort / Math.max(1, w.fort_max)) * 100)),
      fs = k.mode !== 1 && (k.night >= 3 || fq < 100 || k.cross > 0),
      fk = [fq, fs, k.cross].join()
    if (this.shown.fort !== fk) {
      const e = $('#fort'),
        was = parseInt(this.shown.fort)
      this.shown.fort = fk
      e.hidden = !fs
      $('i', e).style.width = fq + '%'
      e.classList.toggle('low', fq < 35)
      e.setAttribute('aria-label', `Fort: ${fq} percent${k.cross ? `. The army is cross: ${k.cross * 15} percent stronger` : ''}`)
      $('#cross').hidden = !k.cross
      $('#cross').textContent = `Cross +${k.cross * 15}%`
      if (fq < was) {
        e.classList.remove('hit')
        void e.offsetWidth
        e.classList.add('hit')
      }
    }
    if (w.phase === 1 && !this.g.paused) {
      const n = (this.log ||= { t: 0, dry: 0, tied: 0 })
      n.t += dt
      if (w.spool < 4) n.dry += dt
      if ([0, 1, 2].some(q => sim.threads[q].on === 2)) n.tied += dt
    }
    // The spool thins as thread is used.
    const u = Math.max(0, Math.min(1, w.spool / Math.max(1, w.spool_max))),
      q = Math.round(u * 40)
    if (this.shown.sp !== q) {
      this.shown.sp = q
      const R = 17 + 21 * Math.sqrt(u)
      let s = ''
      if (u > 0.01)
        for (let i = 0; i < 12; i++)
          s += `<path d="M${52 - R} ${27 + i * 6.6}q${R} 7 ${2 * R} 0" stroke="url(#td)" stroke-width="7" fill="none"/><path d="M${52 - R} ${27 + i * 6.6}q${R} 7 ${2 * R} 0" stroke="#5a0b0855" stroke-width="1" fill="none" transform="translate(0 3.300)"/>`
      this.wound.innerHTML = s
      $('#sn').textContent = Math.floor(w.spool)
      $('#spool').setAttribute('aria-label', `Thread left: ${Math.floor(w.spool)} of ${Math.floor(w.spool_max)}`)
    }
    if (this.shown.sn !== Math.floor(w.spool)) {
      this.shown.sn = Math.floor(w.spool)
      $('#sn').textContent = Math.floor(w.spool)
    }
    if (w.draw_dry && !this.dry) {
      $('#spool').classList.remove('dry')
      void $('#spool').offsetWidth
      $('#spool').classList.add('dry')
      this.g.audio.sfx('dry')
    }
    this.dry = w.draw_dry
    const ql = w.quilt >= 100 && w.big === 0 && w.phase === 1
    if (set('ql', ql)) {
      $('#b-quilt').classList.toggle('on', ql)
      this.sayEl.classList.toggle('up', ql)
    }
    this.slow = (this.slow || 0) - dt
    if (this.slow <= 0) {
      this.slow = 0.3
      this.refreshNext()
    }
    this.speak(dt)
  }
  /** The patch worth sewing on next. The rules decide. */
  best() {
    const id = this.g.sim.stat(22)
    return id < 102 ? id : -1
  }
  refreshNext() {
    const { sim } = this.g,
      id = this.best(),
      el = $('#b-next'),
      k = sim.k
    let n = 0
    for (let i = 0; i < 102; i++) if (sim.refusal(i) === 0 && !(i >= 50 && i < 90 && !k.pattern && i % 10)) n++
    const key = id < 0 ? '' : id + '|' + k.patch(id)
    const p = patches[id]
    if (this.shown.next !== key) {
      this.shown.next = key
      el.hidden = id < 0
      if (id >= 0) {
        const g = groups.findIndex(g => id >= g.from && id < g.from + g.n)
        el.innerHTML = `<span class="sq" style="background:${FAB[g]}">${patchIcon(id)}</span><b>${esc(p.name)}</b><span class="sh">${esc(this.short(id))}</span>${STAT[sim.stat(15, id)] ? `<span class="nums">${esc(this.short(id, 1))}</span>` : ''}<span class="cost">${COINS[0]}<i style="font-style:normal"></i></span><span class="bar"><i></i></span>`
      }
    }
    if (id >= 0) {
      const c = sim.price(id),
        can = k.fluff >= c
      el.classList.toggle('can', can)
      $('.cost i', el).textContent =
        fmt(c) + (can && !this.g.input.touch && this.g.input.mode !== 'pointer' ? (this.g.input.mode === 'pad' ? ' · Y' : ' · B') : '')
      $('.bar i', el).style.width = Math.min(100, (k.fluff / c) * 100) + '%'
      $('.cost svg', el).setAttribute('width', 18)
      $('.cost svg', el).setAttribute('height', 18)
      if (can && !this.wasCan) this.g.audio.sfx('ready')
      this.wasCan = can
    }
    const w = $('#b-work'),
      d = $('.dot', w)
    if (n && !d) w.insertAdjacentHTML('beforeend', `<span class="dot">${n}</span>`)
    else if (d) n ? (d.textContent = n) : d.remove()
  }
  /** A lost night: what you keep, and one thing worth changing. */
  lost(kept) {
    const { sim } = this.g,
      k = sim.k,
      w = sim.w,
      n = this.log || { t: 1, dry: 0, tied: 0 }
    this.log = null
    if (k.mode === 4) return
    const fort = w.fort <= 0
    let own = 0,
      ready = 0
    for (let i = 0; i < 16; i++) if (k.owned(i)) own++
    for (let i = 0; i < 90; i++) if (sim.refusal(i) === 0 && !(i >= 50 && !k.pattern)) ready++
    const wire = sim.stat(18, C.LEARN_WIRE),
      line = sim.stat(8),
      room = sim.quote(C.ROOM1, 0),
      tips = [
        [fort && wire, 'They ran past everyone. String a tripwire between two bits of furniture near the fort.'],
        [fort, 'They ran past everyone. Stand somebody quick in the back row.'],
        [line < Math.min(room, own), "There's an empty place in the line. Somebody on the shelf would love it.", 'line'],
        [ready > 2, `${ready} patches are waiting in the workbox, and you can pay for them.`, 'quilt'],
        [n.dry / n.t > 0.4, 'The spool was empty half the night. Shorter threads, or a bigger spool.', 'quilt'],
        [n.tied / n.t < 0.35, 'Toys on one thread share every knock. Try to keep two or three of them joined.'],
        [sim.stat(3) === 0, 'Three in the front row make a wall, and everyone takes less.', 'line'],
        [k.best >= 5 && sim.stat(5) && k.cross > 2, 'Wash Day would turn all those scars into something useful.', 'wash'],
        [true, 'Try the other half of an either/or patch. Swapping is free.', 'quilt'],
      ]
    const start = k.cross > 1 && !fort ? (k.cross - 1) % 3 : 0,
      fit = tips.filter(t => t[0]),
      [, tip, tab] = fit[Math.min(start, fit.length - 1)],
      soft = k.cross >= 3 && k.assist < 2
    $('.learn')?.remove()
    $('.lost')?.remove()
    const el = document.createElement('div')
    el.className = 'lost cloth'
    el.setAttribute('role', 'status')
    el.innerHTML = `<b>${fort ? 'They got into the fort' : "Everyone's flat"}</b><p>You keep <strong>${fmt(kept)}</strong> stuffing${k.mode < 3 ? `, and the army's cross: ${k.cross * 15}% stronger until you win` : ''}.</p><p class="tip">${esc(tip)}</p><div class="row">${tab ? `<button class="btn quiet" data-t>${{ line: 'Open the line-up', quilt: 'Open the workbox', wash: 'Wash Day' }[tab]}</button>` : ''}${soft ? '<button class="btn quiet" data-soft>Make nights gentler</button>' : ''}</div>`
    this.hud.append(el)
    const go = () => {
      el.classList.add('off')
      setTimeout(() => el.remove(), 400)
    }
    setTimeout(go, 9000)
    const t = $('[data-t]', el),
      s = $('[data-soft]', el)
    if (t)
      t.onclick = () => {
        el.remove()
        this.open(tab)
      }
    if (s)
      s.onclick = () => {
        sim.act('ASSIST', k.assist + 1)
        this.g.save()
        this.toastLine('Nights are gentler now. Settings can change it back.')
        s.textContent = 'Done'
        s.disabled = true
      }
  }
  short(id, bare) {
    const s = this.g.sim.stat(15, id),
      S = STAT[s]
    if (!S) return patches[id].text.split('. ')[0].replace(/\.$/, '')
    const a = S[1](this.g.sim.quote(id, 0)),
      b = S[1](this.g.sim.quote(id, 1))
    return a === 'never' ? `${S[0]} ${b}` : `${bare ? '' : S[0] + ' '}${a} → ${b}`
  }
  buyNext() {
    const id = this.best()
    if (id >= 0) this.buy(id)
  }
  buy(id) {
    const ok = this.g.sim.act('BUY', id)
    if (ok) {
      this.g.bought(id)
      this.shown.next = null
      this.refreshNext()
      if (this.isOpen && this.tab === 'quilt') this.quiltUpdate()
    } else this.g.audio.sfx('no')
    return ok
  }
  // ---- speech
  say(who, text, o = {}) {
    this.queue.push({ who, text, ...o })
  }
  /** Forget everything waiting to be said. */
  quiet() {
    this.queue = []
    if (this.cur) {
      this.cur.el.remove()
      this.cur = null
    }
    this.sayEl.textContent = ''
    this.g.audio.duck(false)
    this.hint(null)
    this.shown = {}
  }
  bark(who, kind, list) {
    const now = this.t
    if (this.cur || this.queue.length || now < this.barkAt || !list?.length) return
    const key = who + kind
    const i = (this.said[key] = (this.said[key] ?? Math.floor(Math.random() * list.length)) + 1) % list.length
    this.barkAt = now + 7 + Math.random() * 5
    this.say(who, list[i], { bark: true, voice: `bark-${who}-${kind}-${i}` })
  }
  speak(dt) {
    if (this.cur) {
      this.cur.t -= dt
      if (this.cur.t > 0) return
      const el = this.cur.el
      el.classList.add('off')
      setTimeout(() => el.remove(), 320)
      this.cur = null
      this.gap = 0.25
      if (!this.queue.length) this.g.audio.duck(false)
    }
    if ((this.gap = (this.gap || 0) - dt) > 0 || !this.queue.length || (this.isOpen && this.g.sim.w.phase !== 4)) return
    const q = this.queue.shift(),
      c = cast[q.who]
    const words = q.text.split(' '),
      read = 1.1 + q.text.length * 0.052,
      A = this.g.audio,
      len = A.voice(q.voice, q.bark, q.who, q.text, read - 0.5) || 0,
      played = q.voice && A.map && !A.map.voice[q.voice]
    if (!q.bark) this.g.audio.duck(true)
    const el = document.createElement('div')
    el.className = 'line cloth' + (q.bark ? ' bark' : '') + (played ? ' played' : '')
    if (!this.g.settings.caption && len && !played && !this.g.settings.mute) el.classList.add('sr')
    el.style.setProperty('--who', c.colour)
    el.innerHTML = `${this.face(q.who)}<span>${c.name ? `<b>${esc(c.name)}</b>` : ''}${played ? words.map((s, i) => `<i style="animation-delay:${((i / words.length) * (read - 0.5)).toFixed(2)}s">${esc(s)}</i>`).join(' ') : esc(q.text)}</span>`
    this.sayEl.append(el)
    while (this.sayEl.children.length > 2) this.sayEl.firstChild.remove()
    this.cur = { el, t: Math.max(len + 0.35, read) }
  }
  learn(n) {
    const L = LEARN[n]
    if (!L) return
    $('.learn')?.remove()
    const el = document.createElement('div')
    el.className = 'learn cloth'
    el.setAttribute('role', 'status')
    el.innerHTML = `<svg viewBox="0 0 92 64" fill="none" stroke="#ff5a45" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round">${L[2]}</svg><span><b>${L[0]}</b>${L[1]}</span>`
    this.hud.append(el)
    setTimeout(() => {
      el.classList.add('off')
      setTimeout(() => el.remove(), 400)
    }, 8500)
    this.g.audio.sfx('learn')
  }
  hint(text) {
    const old = $('.learn')
    if (!text) {
      if (old?.dataset.hint) old.remove()
      return
    }
    if (old) {
      if (old.dataset.hint) old.querySelector('span').textContent = text
      return
    }
    const el = document.createElement('div')
    el.className = 'learn cloth'
    el.dataset.hint = 1
    el.innerHTML = `<span>${esc(text)}</span>`
    this.hud.append(el)
  }
  device(m) {
    if (this.g.sim.k.strokes < 2) this.hint(hints[m])
  }
  toastLine(t) {
    $('#live').textContent = t
  }
  pop(x, y, text, cls = '') {
    if (this.g.settings.quiet) return
    const el = document.createElement('div')
    el.className = 'pop ' + cls
    el.textContent = text
    const near = (this.pops = (this.pops || []).filter(p => this.t - p.t < 0.8)).filter(
      p => Math.abs(p.x - x) < 90 && Math.abs(p.y - y) < 34,
    ).length
    this.pops.push({ x, y, t: this.t })
    if (near > 3) return
    y -= near * 26
    el.style.left = x + 'px'
    el.style.top = y + 'px'
    this.hud.append(el)
    setTimeout(() => el.remove(), 950)
  }
  toast(html, label, done) {
    const el = document.createElement('div')
    el.className = 'toast cloth'
    el.innerHTML = html + `<button class="btn">${label}</button>`
    $('#game').append(el)
    const b = $('button', el)
    this.hold = el
    b.onclick = () => {
      el.remove()
      this.hold = null
      done?.()
    }
    b.focus()
  }
  // ---- the workbox
  open(tab = 'quilt', note) {
    if (this.g.state === 'cover' || this.g.state === 'ending') return
    const k = this.g.sim.k
    if (this.g.sim.w.phase === 4) tab = tab === 'settings' ? tab : 'wash'
    this.g.input.cancel()
    this.isOpen = true
    this.tab = tab
    this.noteText = note
    this.g.paused = true
    this.panel.hidden = false
    $('#game').classList.add('menu')
    this.g.audio.sfx('open')
    this.draw()
  }
  close() {
    $('.lost')?.remove()
    if (this.g.sim.w.phase === 4) {
      if (this.tab !== 'wash') {
        this.tab = 'wash'
        this.draw()
      }
      return
    }
    if (this.g.sim.w.phase === 5) return
    this.isOpen = false
    this.g.paused = false
    this.panel.hidden = true
    this.panel.classList.remove('clear')
    $('#game').classList.remove('menu')
    this.g.audio.sfx('close')
    this.g.view.focus({ preventScroll: true })
    this.g.save()
  }
  tabs() {
    const k = this.g.sim.k,
      w = this.g.sim.w
    if (w.phase === 4)
      return [
        ['wash', 'Wash Day', 'wash'],
        ['quilt', 'Quilt', 'quilt'],
        ['settings', 'Settings', 'gear'],
      ]
    const t = [
      ['quilt', 'Quilt', 'quilt'],
      ['line', 'Line-up', 'toy'],
    ]
    if (k.best >= 5) t.push(['wash', 'Wash Day', 'wash'])
    if (k.ended || k.best >= 12) t.push(['nights', k.ended ? 'After' : 'Nights', 'moon'])
    t.push(['settings', 'Settings', 'gear'])
    return t
  }
  shift(d) {
    const t = this.tabs().map(x => x[0])
    this.tab = t[(t.indexOf(this.tab) + d + t.length) % t.length]
    this.draw()
  }
  scroll(d) {
    for (const e of this.panel.querySelectorAll('.sheet,.body,.sheet2,.right'))
      if (e.scrollHeight > e.clientHeight + 4) {
        e.scrollTop += d
        return
      }
  }
  draw() {
    const k = this.g.sim.k,
      p = this.panel,
      wash = this.g.sim.w.phase === 4 && this.tab === 'wash'
    p.classList.toggle('clear', wash)
    p.innerHTML = `<div class="tabs"><div class="tl" role="tablist">${this.tabs()
      .map(
        ([id, n, i]) =>
          `<button class="tab" role="tab" aria-selected="${id === this.tab}" data-tab="${id}" aria-label="${n}">${svg(i)}<span>${n}</span></button>`,
      )
      .join(
        '',
      )}</div><span class="sp"></span><span class="coin">${COINS[0]}<b id="p0">${fmt(k.fluff)}</b></span>${k.buttons || k.best > 1 ? `<span class="coin">${COINS[1]}<b id="p1">${k.buttons}</b></span>` : ''}${k.washes || k.floss ? `<span class="coin">${COINS[2]}<b id="p2">${k.floss}</b></span>` : ''}${this.g.sim.w.phase === 4 ? '' : `<button class="round" data-close aria-label="Back to the attic">${svg('close')}</button>`}</div><div class="body" role="tabpanel"></div>`
    for (const b of p.querySelectorAll('[data-tab]'))
      b.onclick = () => {
        this.tab = b.dataset.tab
        this.draw()
        $(`[data-tab="${this.tab}"]`, p)?.focus()
      }
    const x = $('[data-close]', p)
    if (x) x.onclick = () => this.close()
    const body = $('.body', p)
    this[{ quilt: 'drawQuilt', line: 'drawLine', wash: 'drawWash', nights: 'drawNights', settings: 'drawSettings' }[this.tab]](body)
    if (!p.contains(document.activeElement))
      (
        body.querySelector('[aria-current=true],[aria-pressed=true]') ||
        body.querySelector('button:not([disabled])') ||
        p.querySelector('button')
      )?.focus({ preventScroll: true })
  }
  coins() {
    const k = this.g.sim.k
    for (const [i, v] of [
      [0, fmt(k.fluff)],
      [1, k.buttons],
      [2, k.floss],
    ]) {
      const e = $('#p' + i)
      if (e) e.textContent = v
    }
  }
  cellState(i) {
    const { sim } = this.g,
      k = sim.k,
      own = k.patch(i) > 0,
      r = sim.refusal(i),
      max = k.patch(i) >= sim.stat(14, i)
    return {
      own,
      r,
      max,
      cls: `${own ? 'own ' : ''}${r === 0 ? 'can ' : own ? '' : r === 3 ? 'open ' : r === 4 ? 'swap ' : r === 2 ? 'shut ' : 'hid '}`,
    }
  }
  drawQuilt(body) {
    const { sim } = this.g,
      k = sim.k
    const wash = sim.w.phase === 4
    if (wash && this.pick < 90) this.pick = 90
    else if (!wash) {
      const b = this.best()
      if (b >= 0 && !this.kept) this.pick = b
    }
    this.kept = false
    const W = [6, 4, 4, 5, 5, 5, 5, 4]
    const names = [
      '',
      'Lifeline: one long thread',
      'Overstuffed: let them burst',
      'Tripwire: the thread bites',
      'Patchwork: everybody is everybody',
    ]
    body.innerHTML = `<div class="quilt"><div class="sheet">${groups
      .map((g, gi) => {
        if (gi === 7 && !k.washes && !k.floss && !k.ended) return ''
        if (gi > 2 && gi < 7 && k.best < 6) return ''
        if (wash && gi < 7) return ''
        const pat = gi - 2
        return `<section class="blockq" style="--f:${FAB[gi]}"><h2>${gi > 2 && gi < 7 ? names[pat] : g.name}${gi === 7 ? '<small>kept for good</small>' : gi > 2 ? `<small>${k.pattern === pat || k.pattern2 === pat ? 'your pattern' : k.pattern ? '' : 'pick one'}</small>` : ''}</h2><div class="cells" style="--n:${W[gi]}">${Array.from(
          { length: g.n },
          (_, j) => {
            const i = g.from + j,
              f = sim.stat(21, i),
              cell = i => `<button class="cell" data-i="${i}" aria-label="${esc(patches[i].name)}">${patchIcon(i)}<em hidden></em></button>`
            return f < 102 ? (f > i ? `<span class="pair">${cell(i)}<u>or</u>${cell(f)}</span>` : '') : cell(i)
          },
        ).join('')}</div></section>`
      })
      .join('')}</div><aside class="detail cloth"></aside></div>`
    for (const b of body.querySelectorAll('.cell')) {
      b.onclick = () => {
        const i = +b.dataset.i
        if (this.pick === i && this.g.input.mode !== 'pointer') {
          this.buy(i)
          return
        }
        this.pick = i
        this.quiltUpdate()
      }
      b.onfocus = () => {
        if (this.g.input.mode !== 'pointer' && this.pick !== +b.dataset.i) {
          this.pick = +b.dataset.i
          this.quiltUpdate()
        }
      }
    }
    this.quiltUpdate()
    const c = $(`.cell[data-i="${this.pick}"]`, body)
    c?.scrollIntoView({ block: 'center', inline: 'center' })
  }
  quiltUpdate() {
    const { sim } = this.g,
      k = sim.k,
      body = $('.body', this.panel)
    this.coins()
    if (!$('.quilt', body)) return
    for (const b of body.querySelectorAll('.cell')) {
      const i = +b.dataset.i,
        s = this.cellState(i)
      b.className = 'cell ' + s.cls
      b.setAttribute('aria-current', i === this.pick)
      const e = $('em', b),
        many = sim.stat(14, i) > 1
      e.hidden = !(many && s.own)
      if (many) e.textContent = k.patch(i)
      b.setAttribute(
        'aria-label',
        `${patches[i].name}${s.own ? ', sewn on' : s.r === 0 ? ', can be sewn on' : s.r === 4 ? ', the other half is sewn on, swap for free' : ''}`,
      )
    }
    const i = this.pick,
      p = patches[i],
      s = this.cellState(i),
      g = groups.findIndex(g => i >= g.from && i < g.from + g.n),
      stat = STAT[sim.stat(15, i)],
      coin = sim.stat(13, i),
      d = $('.detail', body),
      need = sim.stat(12, i),
      night = sim.stat(11, i),
      pat = i >= 50 && i < 90 ? Math.floor((i - 50) / 10) + 1 : 0
    let note = ''
    if (s.r === 1 && !s.max && !(s.own && sim.stat(14, i) === 1))
      note =
        k.best < night ? `The pattern turns up on night ${night + 1}.` : need < 102 ? `Needs ${patches[need].name} beside it first.` : ''
    else if (s.r === 2) note = "You're following another pattern. Unpick that one first."
    else if (pat && k.pattern === 0) note = 'Sewing this on chooses the pattern. The other three close, but you can always unpick.'
    const mate = sim.stat(21, i),
      M = patches[mate]?.name,
      scis = sim.has(C.H_SCISS)
    if (M && !note)
      note =
        s.r === 4
          ? `Instead of ${M}. Swap as often as you like.`
          : s.own
            ? `Swaps with ${M}, free, whenever you like.`
            : `Either this or ${M}. You can swap later for nothing.`
    d.style.setProperty('--f', FAB[g])
    d.innerHTML = `<span class="sq">${patchIcon(i)}</span><h2>${esc(p.name)}</h2><p>${esc(p.text)}</p>${stat ? `<div class="ba"><span>${stat[0]}</span>${stat[1](sim.quote(i, 0))}${s.max ? '' : ` <i>→ ${stat[1](sim.quote(i, 1))}</i>`}</div>` : ''}${note ? `<p class="note">${esc(note)}</p>` : ''}${s.r === 4 ? '<button class="btn" data-turn>Swap, for free</button>' : s.max ? '<p class="note">Sewn on.</p>' : `<button class="btn" ${s.r === 0 ? '' : 'disabled'}>${s.own ? 'Sew another' : 'Sew it on'} <span class="cost">${COINS[coin].replace('<svg', '<svg width="20" height="20"')}${coin ? sim.price(i) : fmt(sim.price(i))}</span></button>`}${k.pattern && pat ? `<button class="btn quiet" data-un>${this.unsure ? 'Really unpick it?' : `Unpick, ${scis ? 'all' : '70%'} back`}</button>` : ''}`
    const b = $('.btn:not([data-un])', d)
    if (b && s.r === 4)
      b.onclick = () => {
        if (sim.act('TURN', i)) {
          this.g.audio.sfx('patch')
          this.g.save()
          this.quiltUpdate()
          $('.detail .btn', body)?.focus({ preventScroll: true })
        }
      }
    else if (b)
      b.onclick = () => {
        this.buy(i)
        $('.detail .btn', body)?.focus({ preventScroll: true })
      }
    const u = $('[data-un]', d)
    if (u)
      u.onclick = () => {
        if (!this.unsure) {
          this.unsure = true
          u.textContent = 'Really unpick it?'
          setTimeout(() => {
            this.unsure = false
          }, 4000)
          return
        }
        this.unsure = false
        if (sim.act('UNPICK')) {
          this.g.audio.sfx('snap')
          this.quiltUpdate()
        }
      }
  }
  // ---- who stands where
  drawLine(body) {
    const { sim } = this.g,
      k = sim.k,
      at = {}
    for (let i = 0; i < 16; i++) if (k.owned(i) && k.slot(i) < 9) at[k.slot(i)] = i
    if (!k.owned(this.toy)) this.toy = 0
    const t = this.toy,
      name = cast[TOYS[t]].name,
      F = ['No formation', 'Wall', 'Wedge', 'Huddle'][sim.stat(3)],
      FT = [
        'Three in front, one ahead of two, or three at the back.',
        'Three in front: everyone takes less.',
        'One ahead of two: everyone hits harder.',
        'Three at the back: everyone mends better.',
      ][sim.stat(3)]
    const canG = sim.stat(18, C.LEARN_PATCH),
      P = tempers[t]
    // On a wide screen the front is on the right, where the trouble comes from.
    body.innerHTML = `<div class="line-up"><div class="cloth" style="align-self:start"><div class="posts">${[0, 1, 2]
      .map(r =>
        [0, 1, 2]
          .map(c => {
            const s = c * 3 + r,
              i = at[s]
            return `<button class="post" data-s="${s}" aria-pressed="${i === t}" aria-label="${['Back', 'Middle', 'Front'][c]} row${i !== undefined ? ', ' + cast[TOYS[i]].name : ', empty'}">${i !== undefined ? `<img alt="" src="${this.portraits['t' + i] || ''}">` : ''}</button>`
          })
          .join(''),
      )
      .join(
        '',
      )}</div><div class="rowsl"><span>Back</span><span>Middle</span><span>Front</span></div><p style="padding:6px 20px 2px;font-size:.95rem"><b>${F}.</b> ${FT} ${sim.stat(8)} of ${sim.quote(C.ROOM1, 0)} places taken. Pick a toy, then an empty place, or drag them.</p><div class="mugs">${TOYS.map((id, i) => (k.owned(i) ? (k.slot(i) > 8 ? `<button class="mug" data-m="${i}" aria-pressed="${i === t}" aria-label="${esc(cast[id].name)}, on the shelf"><img alt="" src="${this.portraits['t' + i] || ''}"></button>` : '') : `<span class="mug none" style="display:grid;place-items:center" aria-hidden="true">?</span>`)).join('')}</div></div>
<div class="sheet2 cloth"><div class="who"><img alt="" src="${this.portraits['t' + t] || ''}"><div><h2>${esc(name)}</h2><p>${esc(toyRole[t])}</p><div class="facts"><span>Stuffing <b>${fmt(sim.stat(1, t))}</b></span><span>Hits for <b>${fmt(sim.stat(2, t))}</b></span><span>Nights <b>${k.served(t)}</b></span><span>Seen off <b>${k.kills(t)}</b></span><span>Mended <b>${k.mends(t)}</b></span><span>Scars <b>${k.scars_all(t)}</b></span></div></div></div>
<div class="row">${k.slot(t) < 9 ? '<button class="btn quiet" data-rest>Rest on the shelf</button>' : '<button class="btn" data-join>Join the line</button>'}</div>
<h3>Temperament</h3><div class="two">${P.map((q, j) => `<button class="pick" data-t="${j + 1}" aria-pressed="${k.temper(t) === j + 1}" ${!k.temper_owned(t) && k.buttons < 3 ? 'disabled' : ''}><b>${esc(q.name)}</b><span>${esc(q.text)}</span></button>`).join('')}</div>${k.temper_owned(t) ? '' : `<p class="note">The first choice costs 3 buttons. Changing your mind is free.</p>`}
${
  canG
    ? `<h3>Borrowed patch</h3><p>${
        [k.graft(t), k.graft2(t)]
          .filter(x => x < 16)
          .map((x, n) => `${n ? '' : 'From '}<b>${esc(cast[TOYS[x]].name)}</b>`)
          .join(' and ') || 'None yet'
      }. ${sim.stat(7) ? `A patch costs ${sim.stat(7)} buttons.` : 'Patches are free.'}</p><div class="mugs" style="padding:0;grid-template-columns:repeat(auto-fill,minmax(58px,66px))">${TOYS.map((id, i) => (k.owned(i) && i !== t ? `<button class="mug" data-g="${i}" aria-pressed="${k.graft(t) === i || k.graft2(t) === i}" aria-label="Patch from ${esc(cast[id].name)}" ${k.buttons < sim.stat(7) ? 'disabled style="opacity:.45"' : ''}><img alt="" src="${this.portraits['t' + i] || ''}"></button>` : '')).join('')}</div>`
    : ''
}
${this.history(t)}</div></div>`
    const sel = i => {
      this.toy = i
      this.keep(body, () => this.draw())
    }
    for (const b of body.querySelectorAll('.post')) {
      b.onclick = () => {
        const s = +b.dataset.s,
          i = at[s]
        if (i === undefined) {
          if (sim.act('STATION', t, s)) this.g.audio.sfx('button')
          else this.g.audio.sfx('no')
          this.keep(body, () => this.draw())
        } else sel(i)
      }
    }
    // Drag a portrait to a place.
    for (const b of body.querySelectorAll('.post,.mug[data-m]'))
      b.addEventListener('pointerdown', e => {
        const i = b.dataset.m !== undefined ? +b.dataset.m : at[+b.dataset.s]
        if (i === undefined) return
        const img = b.querySelector('img').cloneNode()
        let on = false
        const x0 = e.clientX,
          y0 = e.clientY
        const mv = q => {
          if (!on && Math.hypot(q.clientX - x0, q.clientY - y0) > 12) {
            on = true
            img.style.cssText =
              'position:fixed;width:80px;height:80px;border-radius:14px;z-index:40;pointer-events:none;translate:-50% -50%;box-shadow:0 10px 24px #000'
            document.body.append(img)
          }
          if (on) {
            img.style.left = q.clientX + 'px'
            img.style.top = q.clientY + 'px'
          }
        }
        const up = q => {
          removeEventListener('pointermove', mv)
          removeEventListener('pointerup', up)
          removeEventListener('pointercancel', up)
          img.remove()
          if (!on) return
          const to = document.elementFromPoint(q.clientX, q.clientY)?.closest('.post,.mugs')
          if (to?.classList.contains('post')) sim.act('STATION', i, +to.dataset.s)
          else if (to) sim.act('STATION', i, 9)
          this.toy = i
          this.g.audio.sfx('button')
          this.draw()
        }
        addEventListener('pointermove', mv)
        addEventListener('pointerup', up)
        addEventListener('pointercancel', up)
      })
    for (const b of body.querySelectorAll('.mug[data-m]')) {
      b.style.touchAction = 'none'
      b.onclick = () => sel(+b.dataset.m)
    }
    for (const b of body.querySelectorAll('.post')) b.style.touchAction = 'none'
    const free = () => [7, 6, 8, 4, 3, 5, 1, 0, 2].find(s => at[s] === undefined)
    const j = $('[data-join]', body)
    if (j)
      j.onclick = () => {
        if (!sim.act('STATION', t, free())) {
          this.g.audio.sfx('no')
          j.insertAdjacentHTML('afterend', '<p class="note">The line is full. Rest somebody first.</p>')
          return
        }
        this.g.audio.sfx('button')
        this.draw()
      }
    const r = $('[data-rest]', body)
    if (r)
      r.onclick = () => {
        sim.act('STATION', t, 9)
        this.g.audio.sfx('button')
        this.draw()
      }
    for (const b of body.querySelectorAll('[data-t]'))
      b.onclick = () => {
        if (sim.act('TEMPER', t, +b.dataset.t)) this.g.audio.sfx('patch')
        this.keep(body, () => this.draw())
      }
    for (const b of body.querySelectorAll('[data-g]'))
      b.onclick = () => {
        const f = +b.dataset.g,
          second = sim.has(C.P_SPARE) && k.graft(t) < 16 && k.graft2(t) > 15
        if (k.graft(t) === f) sim.act('UNGRAFT', t, 0)
        else if (k.graft2(t) === f) sim.act('UNGRAFT', t, 1)
        else if (sim.act('GRAFT', t, f, second ? 1 : 0)) this.g.audio.sfx('patch')
        else this.g.audio.sfx('no')
        this.g.portrait(t)
        this.keep(body, () => this.draw())
      }
  }
  keep(body, f) {
    const s = $('.sheet2', body)?.scrollTop || 0,
      b = body.scrollTop,
      a = document.activeElement,
      key = a?.dataset && Object.entries(a.dataset)[0]
    f()
    const n = $('.body', this.panel)
    if ($('.sheet2', n)) $('.sheet2', n).scrollTop = s
    n.scrollTop = b
    if (key) n.querySelector(`[data-${key[0]}="${key[1]}"]`)?.focus({ preventScroll: true })
  }
  history(t) {
    const k = this.g.sim.k,
      out = []
    for (let j = 0; j < 5; j++) {
      const m = k.emb(t * 5 + j)
      if (m)
        out.push(
          `<div class="emb">${motifSvg(m - 1)}<span><b>${esc(motifs[m - 1].name)}</b>${esc(motifs[m - 1].text)} <i>Sewn on after night ${k.emb_night(t * 5 + j)}.</i></span></div>`,
        )
    }
    const joined = k.joined(t)
    return `<h3>Embroidery</h3>${out.length ? `<div class="embs">${out.join('')}</div>` : `<p>${k.scars_all(t) ? 'Plain cloth. Scars can be embroidered on Wash Day.' : 'Good as new.'}</p>`}<p class="small" style="margin:0">${t < 2 ? 'Here from the start.' : joined > 30 ? 'Came home on the last night.' : joined ? `Found in the dust on night ${joined}.` : ''}</p>`
  }
  // ---- Wash Day
  drawWash(body) {
    const { sim } = this.g,
      k = sim.k,
      w = sim.w
    if (w.phase !== 4) {
      const can = sim.stat(5) > 0,
        n = sim.stat(4)
      body.innerHTML = `<div class="list"><div class="box cloth"><h2>Wash Day</h2><p>Everyone goes in the tub and comes out clean, and the autumn starts again from any night you've reached. Old scars become embroidery, and that never washes out.</p></div><div class="two"><div class="box cloth"><h3>Comes out in the wash</h3><p>Stuffing, sewn-on patches, your pattern and borrowed patches.</p></div><div class="box cloth"><h3>Stays for good</h3><p>Every toy, buttons, temperaments, embroidery, heirlooms and how far you've been.</p></div></div><div class="box cloth"><h3>At the bottom of the tub</h3><p>${
        [50, 51, 52, 53]
          .filter(n => sim.told(n))
          .map(n => `<b>${LEARN[n][0]}.</b> ${LEARN[n][1].replace('Found in the tub. ', '')}`)
          .join('<br>') || 'Something always turns up, from the second wash on.'
      }</p></div><div class="box cloth" style="text-align:center;display:grid;gap:12px;justify-items:center"><p style="font-size:1.3rem;text-align:center">You'd have <b>${n}</b> ${COINS[2].replace('<svg', '<svg width="28" height="28" style="vertical-align:-6px"')} floss to sew with.</p>${k.reach < 5 ? '<p class="note">Get to night 6 on this run first.</p>' : ''}<button data-wash class="btn big" ${can ? '' : 'disabled'}>Run the bath</button></div></div>`
      $('.btn', body).onclick = () => this.g.wash()
      return
    }
    if (!k.owned(this.toy)) this.toy = 0
    const t = this.toy,
      open = motifs.map((m, i) => sim.stat(6, t, i)),
      top = Math.min(29, k.best)
    this.from = Math.min(this.from ?? Math.max(0, top - 3), top)
    this.g.stage.washPick = t
    const count = [0, 1, 2, 3, 4].filter(j => k.emb(t * 5 + j)).length
    body.innerHTML = `<div class="wash"><div></div><div class="right">${this.heirloom()}
<div class="box cloth"><h2>Embroidery</h2><p>Pick a toy from the line and choose what its scars turn into. Five pieces each, and each costs a little more.</p><div class="mugs" style="padding:10px 0 0;grid-template-columns:repeat(auto-fill,minmax(56px,1fr))">${TOYS.map((id, i) => (k.owned(i) ? `<button class="mug" data-m="${i}" aria-pressed="${i === t}" aria-label="${esc(cast[id].name)}"><img alt="" src="${this.portraits['t' + i] || ''}"></button>` : '')).join('')}</div></div>
<div class="box cloth"><h2>${esc(cast[TOYS[t]].name)}</h2><p>${count >= 5 ? 'Fully embroidered.' : count ? `${count} of 5 sewn on.` : k.scars_all(t) ? 'Plenty of scars to work with.' : 'Not a scratch yet, so nothing to embroider.'}</p><div class="motifs" style="margin-top:10px">${motifs
      .map((m, i) => {
        const has = [0, 1, 2, 3, 4].some(j => k.emb(t * 5 + j) === i + 1),
          c = open[i]
        return `<button class="motif" data-e="${i}" ${c > 0 && c <= k.floss ? '' : 'disabled'}>${motifSvg(i)}<b>${esc(m.name)}</b>${esc(m.text)}<br><b style="color:#9fd8f0">${has ? 'Sewn on' : c > 0 ? c + ' floss' : 'Needs a scar from ' + esc(m.from)}</b></button>`
      })
      .join('')}</div></div>
<div class="box cloth foot"><label class="set" style="padding:0"><span>Start again from <b id="fn">night ${this.from + 1}</b><small id="fnn">${esc(nightNames[this.from])}</small></span><input type="range" min="0" max="${top}" value="${this.from}" id="from" aria-label="Night to start from"></label><button class="btn big" data-go>Hang everyone up to dry</button></div></div></div>`
    for (const b of body.querySelectorAll('[data-m]'))
      b.onclick = () => {
        this.toy = +b.dataset.m
        this.keepR(body)
      }
    for (const b of body.querySelectorAll('[data-e]'))
      b.onclick = () => {
        if (sim.act('EMBROIDER', t, +b.dataset.e)) {
          this.g.audio.sfx('embroider')
          this.g.portrait(t)
          this.g.save()
          this.keepR(body)
        }
      }
    const keep = $('[data-keep]', body)
    if (keep)
      keep.onclick = () => {
        if (!this.buy(+keep.dataset.keep)) return
        this.g.save()
        this.keepR(body)
        $('[data-keep]:not([disabled])', this.panel)?.focus({ preventScroll: true })
      }
    $('[data-h]', body).onclick = () => {
      this.pick = 90
      this.tab = 'quilt'
      this.draw()
    }
    const f = $('#from', body)
    f.oninput = () => {
      this.from = +f.value
      $('#fn').textContent = 'night ' + (this.from + 1)
      $('#fnn').textContent = nightNames[this.from]
    }
    $('[data-go]', body).onclick = () => {
      if (sim.act('HANG', this.from)) {
        this.from = undefined
        this.isOpen = true
        this.g.sim.w
        this.close()
        this.g.hung()
      }
    }
  }
  /** One thing to keep for good, on the washing line's own page. */
  heirloom() {
    const { sim } = this.g,
      id = sim.stat(23),
      floss = sim.k.floss,
      more = '<button class="btn quiet" data-h>All the heirlooms</button>',
      top = `<div class="box cloth"><div class="row" style="align-items:center;justify-content:space-between"><h2 style="margin:0">${floss} floss</h2>${more}</div>`
    if (id > 101) return top + '<p>You have every heirloom. The rest is for embroidery.</p></div>'
    const short = sim.price(id) - floss
    return `${top}<div class="keep"><span class="sq" style="background:${FAB[7]}">${patchIcon(id)}</span><span><b>${esc(patches[id].name)}</b>${esc(patches[id].text)}</span><button class="btn" data-keep="${id}" ${short > 0 ? 'disabled' : ''}>${short > 0 ? `${short} more floss` : `Keep it: ${sim.price(id)} floss`}</button></div></div>`
  }
  keepR(body) {
    const s = $('.right', body)?.scrollTop || 0,
      b = body.scrollTop,
      key = Object.entries(document.activeElement?.dataset || {})[0]
    this.draw()
    const n = $('.body', this.panel)
    if ($('.right', n)) $('.right', n).scrollTop = s
    n.scrollTop = b
    if (key) n.querySelector(`[data-${key[0]}="${key[1]}"]`)?.focus({ preventScroll: true })
  }
  // ---- after the ending
  drawNights(body) {
    const { sim } = this.g,
      k = sim.k,
      top = Math.min(29, k.best)
    body.innerHTML = `<div class="list" style="max-width:1000px">${k.mode === 3 ? '<div class="box cloth row" style="align-items:center"><p style="flex:1">You\'re in a nightmare.</p><button class="btn quiet" data-leave>Wake up</button></div>' : ''}${
      k.ended
        ? `<div class="box cloth"><h2>Nightmares</h2><p>Ten bad dreams, each with one rule changed. The first win of each gives 6 buttons and 4 floss.</p></div><div class="dreams">${dreams
            .map(([n, d], i) => {
              const won = (k.dreams_won >> i) & 1,
                best = k.dream_best(i)
              return `<button class="pick" data-d="${i}" aria-pressed="${!!won}"><b>${esc(n)}</b><span>${esc(d)}${won ? ` Won in ${best.toFixed(0)}s.` : ''}</span></button>`
            })
            .join('')}</div>`
        : ''
    }<div class="box cloth"><h2>Box Draft</h2><p>A small separate autumn. Two toys, then pick one of three things after every night, until you lose. Best so far: <b>${k.draft_best}</b> nights. The next records give buttons.</p><div class="row" style="margin-top:10px"><button class="btn" data-draft>${sim.w.drafting ? 'Finish this draft' : 'Open the box'}</button></div></div>${k.mode === 0 || k.mode === 2 ? `<div class="box cloth"><h2>Any night again</h2><label class="set" style="padding:0"><span><b id="an">Night ${k.night + 1}</b><small id="ann">${esc(nightNames[k.night] || '')}</small></span><input id="any" type="range" min="0" max="${top}" value="${Math.min(top, k.night)}" aria-label="Night"></label><div class="row"><button class="btn quiet" data-any>Go there</button></div></div>` : ''}</div>`
    for (const b of body.querySelectorAll('[data-d]'))
      b.onclick = () => {
        if (sim.act('DREAM', +b.dataset.d)) this.close()
      }
    const L = $('[data-leave]', body)
    if (L)
      L.onclick = () => {
        sim.act('LEAVE')
        this.close()
      }
    $('[data-draft]', body).onclick = () => {
      if (sim.w.drafting) sim.act('LEAVE')
      else sim.act('DRAFT', Math.floor(Math.random() * 99999))
      this.close()
    }
    const a = $('#any', body)
    if (a) {
      a.oninput = () => {
        $('#an').textContent = 'Night ' + (+a.value + 1)
        $('#ann').textContent = nightNames[a.value]
      }
      $('[data-any]', body).onclick = () => {
        if (sim.act('NIGHT', +a.value)) this.close()
      }
    }
  }
  offer() {
    const { sim } = this.g
    this.isOpen = true
    this.g.paused = true
    this.panel.hidden = false
    $('#game').classList.add('menu', 'offers')
    const it = [0, 1, 2].map(j => {
      const o = sim.w.offers(j)
      if (o < 16) return [cast[TOYS[o]].name, toyRole[o], `<img alt="" src="${this.portraits['t' + o] || ''}">`]
      if (o >= 100 && o < 300) return [patches[o - 100].name, patches[o - 100].text, `<span class="face">${patchIcon(o - 100)}</span>`]
      return null
    })
    this.panel.innerHTML = `<div></div><div class="body" style="align-content:center"><div class="list" style="max-width:1000px;text-align:center"><h2 style="font-size:1.800rem">Out of the box, take one</h2><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px">${it.map((x, j) => (x ? `<button class="pick offer" data-o="${j}"><span>${x[2]}</span><b>${esc(x[0])}</b><span>${esc(x[1])}</span></button>` : '')).join('')}</div></div></div>`
    for (const b of this.panel.querySelectorAll('[data-o]'))
      b.onclick = () => {
        if (sim.act('TAKE', +b.dataset.o)) {
          this.g.audio.sfx('patch')
          this.isOpen = false
          this.g.paused = false
          this.panel.hidden = true
          $('#game').classList.remove('menu', 'offers')
        }
      }
    $('[data-o]', this.panel)?.focus()
  }
  // ---- settings
  drawSettings(body) {
    const g = this.g,
      s = g.settings,
      k = g.sim.k,
      sl = (id, n) =>
        `<label class="set cloth"><span>${n}</span><input type="range" min="0" max="100" value="${Math.round(s[id] * 100)}" data-v="${id}"></label>`,
      ck = (id, n, d) =>
        `<label class="set cloth"><span>${n}<small>${d}</small></span><input type="checkbox" data-c="${id}" ${s[id] ? 'checked' : ''}></label>`
    body.innerHTML = `<div class="list">${this.noteText ? `<div class="box cloth"><p>${esc(this.noteText)}</p></div>` : ''}${this.g.sim.w.phase === 4 ? '' : `<button class="btn big" data-back>Back to the attic</button>`}<h2>Sound</h2>${sl('music', 'Music')}${sl('effects', 'Effects')}${sl('voices', 'Voices')}${ck('mute', 'Mute everything', 'M does this too')}
<h2>Seeing and moving</h2><label class="set cloth"><span>Picture<small id="qn">Automatic is ${g.stage.r.tier} right now</small></span><select data-s="quality"><option value="auto">Automatic</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label><label class="set cloth"><span>Captions<small>A few of Corduroy\'s and Nell\'s lines are played, not spoken</small></span><select data-s="caption"><option value="0">Only when it isn\'t spoken</option><option value="1">Normal</option><option value="1.25">Large</option><option value="1.5">Larger</option></select></label>${ck('motion', 'Less movement', 'Still camera, calmer effects')}${ck('flash', 'Fewer flashes', 'No bright pops of light')}${ck('shake', 'No screen shake', '')}${ck('quiet', 'Hide floating numbers', '')}
<h2>Helping hand</h2><label class="set cloth"><span>How rough the nights are<small>Gentler nights hit softer, and good timing is easier</small></span><select data-s="assist"><option value="0">As written</option><option value="1">Gentler</option><option value="2">Much gentler</option></select></label><label class="set cloth"><span>Go straight on to the next night</span><input type="checkbox" id="auto" ${k.auto_on ? 'checked' : ''}></label>
<h2>Controls</h2><div class="box cloth"><table><tr><td>Touch or mouse</td><td>Drag from toy to toy. Let go to pull tight. Go back to the first toy to close a shape. Right click drops the thread.</td></tr><tr><td><kbd>←↑↓→</kbd></td><td>Hop between toys. <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> work too.</td></tr><tr><td><kbd>Space</kbd></td><td>Hold, hop, let go to pull. Or tap it once to start and again to pull. <kbd>Esc</kbd> drops the thread.</td></tr><tr><td><kbd>B</kbd> <kbd>E</kbd> <kbd>L</kbd> <kbd>Q</kbd></td><td>Sew on the next patch, open the workbox, the line-up, quilt everyone.</td></tr><tr><td>Gamepad</td><td>Stick to hop, hold A to draw, B to drop, Y next patch, X quilt, Select workbox, Start pause, bumpers change tabs.</td></tr></table></div>
<h2>Your save</h2><div class="box cloth"><p>Saved in this browser every few seconds. Nothing is sent anywhere.</p><div class="row" style="margin:10px 0"><button class="btn quiet" data-ex>Copy as text</button><button class="btn quiet" data-im>Load from text</button><button class="btn quiet" data-wipe>Start over</button></div><textarea id="sv" aria-label="Save as text" placeholder="Paste a save here, then press Load from text" spellcheck="false"></textarea><p class="note" id="svn" role="status"></p></div>
<h2>About</h2><div class="box cloth"><p>No Stuffing Left Behind. Rules written in Blood, pictures in WebGL2. <a href="../index.html">Front page</a>, <a href="https://github.com/nearbycoder/no-stuffing-left-behind" rel="noopener">source</a>, <a href="https://buymeacoffee.com/nearbycoder" rel="noopener">buy me a coffee</a>.</p>${k.ended ? '<div class="row" style="margin-top:10px"><button class="btn quiet" data-cr>See the ending again</button></div>' : ''}</div></div>`
    this.noteText = null
    const bk = $('[data-back]', body)
    if (bk) bk.onclick = () => this.close()
    for (const e of body.querySelectorAll('[data-v]'))
      e.oninput = () => {
        s[e.dataset.v] = e.value / 100
        g.apply()
        if (e.dataset.v !== 'music') {
          clearTimeout(this.sv)
          this.sv = setTimeout(() => (e.dataset.v === 'voices' ? g.audio.voice('bark-reginald-1-0') : g.audio.sfx('pull')), 160)
        }
      }
    for (const e of body.querySelectorAll('[data-c]'))
      e.onchange = () => {
        s[e.dataset.c] = e.checked
        g.apply()
      }
    for (const e of body.querySelectorAll('[data-s]')) {
      e.value = String(e.dataset.s === 'assist' ? k.assist : s[e.dataset.s])
      e.onchange = () => {
        if (e.dataset.s === 'assist') {
          g.sim.act('ASSIST', +e.value)
          g.save()
        } else {
          s[e.dataset.s] = e.dataset.s === 'caption' ? +e.value : e.value
          g.apply()
        }
        const q = $('#qn')
        if (q) q.textContent = `Automatic is ${g.stage.r.tier} right now`
      }
    }
    $('#auto', body).onchange = e => g.sim.act('AUTO', e.target.checked ? 1 : 0)
    const sv = $('#sv', body),
      nt = $('#svn', body)
    $('[data-ex]', body).onclick = async () => {
      sv.value = g.exportText()
      sv.select()
      try {
        await navigator.clipboard.writeText(sv.value)
        nt.textContent = 'Copied. Keep it somewhere safe.'
      } catch {
        nt.textContent = 'There it is. Copy it from the box.'
      }
    }
    $('[data-im]', body).onclick = () => {
      const r = g.importText(sv.value)
      nt.textContent = r === true ? 'Loaded.' : r
      if (r === true) this.draw()
    }
    const wb = $('[data-wipe]', body)
    wb.onclick = () => {
      if (!this.sure) {
        this.sure = true
        wb.textContent = 'Really start over?'
        setTimeout(() => {
          this.sure = false
          if (wb.isConnected) wb.textContent = 'Start over'
        }, 4000)
        return
      }
      this.sure = false
      g.wipe()
      this.close()
    }
    const cr = $('[data-cr]', body)
    if (cr)
      cr.onclick = () => {
        this.close()
        g.ending()
      }
  }
  /** Arrow keys and sticks move to the nearest thing in that direction. */
  move(dx, dy) {
    const a = document.activeElement,
      all = [...(this.hold || this.panel).querySelectorAll('button:not([disabled]),input,select,a,textarea')].filter(
        e => e.offsetParent !== null,
      )
    if (!all.includes(a)) {
      all[0]?.focus()
      return
    }
    if (a.matches('input[type=range]') && dx) {
      a.value = +a.value + dx * Math.max(1, (a.max - a.min) / 20)
      a.dispatchEvent(new Event('input'))
      return
    }
    if (a.matches('select') && dx) {
      a.selectedIndex = Math.max(0, Math.min(a.options.length - 1, a.selectedIndex + dx))
      a.dispatchEvent(new Event('change'))
      return
    }
    const r = a.getBoundingClientRect(),
      cx = r.left + r.width / 2,
      cy = r.top + r.height / 2
    let best = null,
      low = 1e9
    // The footer floats over the list, so it counts as coming after everything else.
    const foot = (this.hold || this.panel).querySelector('.foot'),
      low0 = foot && !foot.contains(a) ? 0 : foot?.getBoundingClientRect().top
    for (const e of all) {
      if (e === a) continue
      const q = e.getBoundingClientRect()
      let far = 0
      if (foot) {
        const ein = foot.contains(e),
          ain = foot.contains(a)
        if (ein && !ain) {
          if (dy < 1) continue
          far = 1e6
        } else if (ain && !ein && (dy > -1 || (q.top + q.height / 2 > low0 && e.closest('.wash')))) continue
      }
      const ex = q.left + q.width / 2 - cx,
        ey = q.top + q.height / 2 - cy,
        al = ex * dx + ey * dy
      if (al < 6) continue
      // How far to the side it is: nothing if the two overlap, though the better lined up wins a tie.
      const gap = dx ? Math.max(0, q.top - r.bottom, r.top - q.bottom) : Math.max(0, q.left - r.right, r.left - q.right),
        off = Math.abs(dx ? ey : ex),
        v = al + (gap > 0 ? off * 2.6 : off * 0.3) + far
      if (v < low) {
        low = v
        best = e
      }
    }
    if (best) {
      best.focus({ preventScroll: true })
      best.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      this.g.audio.sfx('tick')
    }
  }
}
