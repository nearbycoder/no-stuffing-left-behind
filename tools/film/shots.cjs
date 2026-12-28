// The trailer, shot by shot. Everything here is the real game, stepped a frame at a time.
const P = (e, a, f = 0.5) => ({ eye: e, at: a, fov: f, up: [0, 1, 0] })
module.exports = {
  war: {
    save: 'lifeline13',
    len: 5.4,
    warm: 200,
    act(A, T) {
      if (!A.d && T > 0.2) {
        A.d = 1
      }
      if (T > 2.6 && !A.e) {
        A.e = 1
        A.sew(A.team().slice(0, 3))
      }
    },
    cam(A, T, k) {
      const e = A.ease(k)
      return {
        eye: [A.mix(3, 11, e), A.mix(5.2, 7.5, e), A.mix(19, 17.5, e)],
        at: [A.mix(7.5, 11, e), 1.2, A.mix(4.6, 5, e)],
        fov: 0.62,
        up: [0, 1, 0],
      }
    },
  },
  brave: {
    save: 'lifeline6',
    len: 2.7,
    warm: 150,
    pre(A, i) {
      if (i < 140) return
    },
    act(A, T) {},
    cam(A, T, k) {
      const t = A.toy(0)
      A.cx = A.mix(A.cx ?? t.x, t.x, 0.08)
      A.cy = A.mix(A.cy ?? t.y, t.y, 0.08)
      return { eye: [A.cx + 4.6 - k * 0.8, 2.3, A.cy + 6.2 - k * 0.6], at: [A.cx + 0.5, 1.35, A.cy], fov: 0.46, up: [0, 1, 0] }
    },
  },
  bad: {
    len: 3,
    warm: 150,
    setup(A) {
      A.s.fresh(12)
      A.st.frame(1 / 60, 1 / 60)
    },
    pre(A, i) {
      A.poke(A.toy(0), A.abi.Toy, 'hp', 40)
    },
    act(A, T) {
      if (T > 0.5 && A.toy(0).state !== 2) {
        A.poke(A.toy(0), A.abi.Toy, 'hp', 0.5)
      }
    },
    cam(A, T, k) {
      const t = A.toy(0)
      A.cx = A.mix(A.cx ?? t.x, t.x, 0.08)
      return { eye: [A.cx + 1.2, 3.4, t.y + 8.6 - k], at: [A.cx - 0.7, 1, t.y], fov: 0.46, up: [0, 1, 0] }
    },
  },
  thimble: {
    len: 5.3,
    lead: 1.2,
    warm: 60,
    setup(A) {
      A.s.fresh(12)
    },
    act(A, T) {
      if (!A.g && T > 1.4) {
        A.g = 1
        A.sew([0])
      }
    },
    opts(A, T) {
      return { cheer: 0 }
    },
    cam(A, T, k) {
      const w = A.s.w
      A.x = A.mix(A.x ?? w.tx, A.st.stand?.x ?? w.tx, 0.05)
      A.y = A.mix(A.y ?? w.ty, A.st.stand?.y ?? w.ty, 0.05)
      const e = A.ease(k)
      return {
        eye: [A.x + A.mix(2.2, 1.2, e), A.mix(1.8, 2.3, e), A.y + A.mix(5.6, 7, e)],
        at: [A.x + 0.1, A.mix(1.45, 1.3, e), A.y],
        fov: 0.42,
        up: [0, 1, 0],
      }
    },
  },
  thread: {
    save: 'lifeline6',
    len: 7.6,
    warm: 260,
    act(A, T) {
      if (T < 0.5) return
      const t = A.team()
      A.l ??= [t[1], t[0], t[2], t[3]].filter(x => x !== undefined)
      if (T < 4.3) A.trace(A.l, (T - 0.5) / 3.7)
      else if (!A.p) {
        A.p = 1
        A.trace(A.l, 1)
        A.s.act('PULL')
      }
    },
    cam(A, T, k) {
      const e = A.ease(T / 4.2),
        f = A.ease((T - 4.2) / 2.6),
        t = A.s.w,
        L = A.team().map(i => A.toy(i)),
        x = L.reduce((a, q) => a + q.x, 0) / L.length
      A.mx = A.mix(A.mx ?? x, x, 0.03)
      return {
        eye: [A.mx + A.mix(-2, 1.2, e), A.mix(A.mix(3.6, 6, e), 8.2, f), A.mix(A.mix(13, 14.5, e), 17.6, f)],
        at: [A.mx, 1, 5.2],
        fov: 0.56,
        up: [0, 1, 0],
      }
    },
  },
  tent: {
    save: 'tripwire9',
    len: 2.5,
    warm: 240,
    act(A, T) {
      const t = A.team()
      A.l ??= [t[0], t[1], t[2], t[0]]
      if (T < 1.05) A.trace(A.l, T / 1.0)
      else if (!A.p) {
        A.p = 1
        A.trace(A.l, 1)
        A.s.act('PULL')
      }
    },
    cam(A, T, k) {
      return { eye: [8.6 + k, 9.5, 15.2], at: [8.8, 0.8, 5.4], fov: 0.56, up: [0, 1, 0] }
    },
  },
  ring: {
    save: 'overstuffed19',
    len: 2.5,
    warm: 120,
    act(A, T) {
      const t = A.team()
      const cx = t.reduce((a, i) => a + A.toy(i).x, 0) / t.length,
        cy = t.reduce((a, i) => a + A.toy(i).y, 0) / t.length
      A.l ??= (q => [...q, q[0]])(
        t
          .slice()
          .sort((a, b) => Math.atan2(A.toy(a).y - cy, A.toy(a).x - cx) - Math.atan2(A.toy(b).y - cy, A.toy(b).x - cx))
          .slice(0, 5),
      )
      if (T < 1.05) A.trace(A.l, T / 1.0)
      else if (!A.p) {
        A.p = 1
        A.trace(A.l, 1)
        A.s.act('PULL')
      }
    },
    cam(A, T, k) {
      return { eye: [8.4 - k, 13.5, 13.4], at: [8.2, 0.4, 5.6], fov: 0.56, up: [0, 1, 0] }
    },
  },
  star: {
    save: 'lifeline22',
    len: 2.6,
    warm: 75,
    setup(A) {
      A.o = [0, 7, 3, 10, 6, 2, 5, 1].filter(i => A.toy(i).on === 1 && A.s.k.owned(i)).slice(0, 5)
      A.at = A.o.map((_, n) => [8.8 + 4.5 * Math.cos(n * Math.PI * 0.4), 5.5 + 4 * Math.sin(n * Math.PI * 0.4)])
    },
    pre(A) {
      A.o.forEach((i, n) => {
        A.poke(A.toy(i), A.abi.Toy, 'x', A.at[n][0])
        A.poke(A.toy(i), A.abi.Toy, 'y', A.at[n][1])
      })
      if (!A.oo) {
        A.oo = 1
        for (const i of A.team()) if (!A.o.includes(i)) A.s.act('STATION', i, 9)
      }
    },
    act(A, T) {
      if (!A.l) {
        A.pts = A.at
        A.at = 0
        A.l = [0, 2, 4, 1, 3, 0].map(q => A.o[q])
      }
      if (T < 1.35) {
        A.trace(A.l, T / 1.3)
        A.o.forEach((i, n) => {
          A.poke(A.toy(i), A.abi.Toy, 'x', A.pts[n][0])
          A.poke(A.toy(i), A.abi.Toy, 'y', A.pts[n][1])
        })
      } else if (!A.p) {
        A.p = 1
        A.trace(A.l, 1)
        A.s.act('PULL')
      }
    },
    cam(A, T, k) {
      return { eye: [9.4 + k * 0.6, 15, 13.2], at: [9.2, 0.4, 5.7], fov: 0.56, up: [0, 1, 0] }
    },
  },
  wire: {
    save: 'tripwire24',
    len: 2.6,
    warm: 200,
    act(A, T) {
      A.l ??= [33, 36]
      if (T < 0.8) A.trace(A.l, T / 0.75)
      else if (!A.p) {
        A.p = 1
        A.trace(A.l, 1)
        A.s.act('PULL')
      }
    },
    cam(A, T, k) {
      return { eye: [13.4, 6, 16.8 - k], at: [14.4, 0.8, 5.6], fov: 0.6, up: [0, 1, 0] }
    },
  },
  patch: {
    save: 'patchwork13',
    len: 2.5,
    warm: 70,
    act(A, T) {
      if (T > 0.6 && !A.p) {
        A.p = 1
        A.sew(A.team().slice(0, 4))
      }
    },
    cam(A, T, k) {
      const t = A.team()
        .map(i => [i, A.s.k.graft(i)])
        .find(q => q[1] < 16)
      const q = A.toy(t ? t[0] : 0)
      A.x = A.mix(A.x ?? q.x, q.x, 0.1)
      A.y = A.mix(A.y ?? q.y, q.y, 0.1)
      return { eye: [A.x + 2.8 - k, 2.9, A.y + 6.6], at: [A.x + 0.2, 1.15, A.y], fov: 0.46, up: [0, 1, 0] }
    },
  },
  quilt: {
    save: 'lifeline28',
    len: 3.4,
    warm: 240,
    setup(A) {
      A.poke(A.s.w, A.abi.World, 'quilt', 100)
    },
    pre(A, i) {
      if (i === 200) A.poke(A.s.w, A.abi.World, 'quilt', 100)
    },
    act(A, T) {
      if (T > 0.3 && !A.p) {
        A.p = 1
        A.s.act('QUILT')
      }
    },
    cam(A, T, k) {
      const e = A.ease(k),
        w = A.s.w
      return {
        eye: [A.mix(9, 11.4, e), A.mix(5, 4, e), A.mix(18, 16.4, e)],
        at: [A.mix(9, w.big ? w.big_x + 0.8 : 9, e), A.mix(1, 2, e), 5],
        fov: 0.56,
        up: [0, 1, 0],
      }
    },
  },
  wash: {
    save: 'lifeline22',
    len: 6.3,
    warm: 20,
    setup(A) {
      A.poke(A.s.k, A.abi.Keep, 'floss', 300)
      A.poke(A.s.k, A.abi.Keep, 'floss_all', 300)
      A.poke(A.s.k, A.abi.Keep, 'reach', 22)
      for (let i = 0; i < 16; i++) A.poke(A.s.k, A.abi.Keep, 'scars_all', 9, i)
      console.log('wash', A.s.act('WASH'))
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < 16; i++) for (let m = 0; m < 12; m++) if (A.s.act('EMBROIDER', i, (m * 5 + i + r) % 12)) break
      A.st.washPick = 0
    },
    opts(A, T) {
      A.st.washPick = T < 2.1 ? 0 : T < 4.2 ? 6 : 2
      return { wash: true }
    },
  },
  lawn: {
    save: 'lifeline28',
    len: 6,
    warm: 330,
    act(A, T) {
      const t = A.team().filter(i => A.toy(i).x > 5)
      if (T > 0.2 && !A.a) {
        A.a = 1
        A.sew([...t.slice(0, 3)])
      }
      A.l ??= [...t.slice(1, 6)]
      if (T > 0.7 && T < 3.6) A.trace(A.l, (T - 0.7) / 2.8)
      else if (T >= 3.6 && !A.p) {
        A.p = 1
        A.trace(A.l, 1)
        A.s.act('PULL')
      }
    },
    cam(A, T, k) {
      const e = A.ease(k)
      return {
        eye: [A.mix(6.5, 9.8, e), A.mix(6.4, 12.5, e), A.mix(16, 18.5, e)],
        at: [A.mix(9.4, 9.4, e), A.mix(1.2, 1, e), 5],
        fov: 0.6,
        up: [0, 1, 0],
      }
    },
  },
  end: {
    len: 9.5,
    warm: 30,
    setup(A) {
      A.s.fresh(12)
    },
    pre(A) {
      A.hold = 0
    },
    act(A) {
      A.hold = 1
    },
    opts(A, T) {
      return { cover: true }
    },
  },
}
