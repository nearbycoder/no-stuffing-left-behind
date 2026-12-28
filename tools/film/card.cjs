const { open } = require('./page.cjs')
;(async () => {
  const g = await open({ w: 1920, h: 1080 }),
    p = g.page
  await p.goto(g.url + 'index.html')
  await p.setContent(
    `<style>@font-face{font-family:A;src:url(${g.url}fonts/averia-700.woff2);font-weight:700}@font-face{font-family:A;src:url(${g.url}fonts/averia-400i.woff2);font-style:italic}html,body{background:transparent;margin:0;height:100%;font-family:A;color:#f4e8d0;text-align:center}.t{position:absolute;left:0;right:0;top:70px;font-weight:700;font-size:172px;line-height:.9;letter-spacing:-.02em;text-shadow:0 3px 0 #7a5b3e,0 7px 0 #5c4330,0 18px 40px #000d,0 0 90px #000a}.r{color:#ff6a54;text-shadow:0 3px 0 #7c1712,0 7px 0 #5b100d,0 18px 40px #000d,0 0 90px #000a}.g{position:absolute;left:0;right:0;bottom:104px;font:italic 52px A;text-shadow:0 3px 14px #000,0 0 40px #000}.u{position:absolute;left:0;right:0;bottom:48px;font:700 32px A;color:#ffd9a0;text-shadow:0 2px 10px #000,0 0 30px #000}</style><div class=t>No Stuffing<br><span class=r>Left Behind</span></div><div class=g>They do the fighting. You do the sewing.</div><div class=u>Free, in your browser</div>`,
  )
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(400)
  await p.evaluate(() => {
    for (const q of document.querySelectorAll('.g,.u')) q.style.visibility = 'hidden'
  })
  await p.screenshot({ path: '../../.work/film/title.png', omitBackground: true })
  await p.evaluate(() => {
    document.querySelector('.t').style.visibility = 'hidden'
    for (const q of document.querySelectorAll('.g,.u')) q.style.visibility = 'visible'
  })
  await p.screenshot({ path: '../../.work/film/tag.png', omitBackground: true })
  await g.close()
})()
