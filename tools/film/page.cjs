// Serves docs/ and opens a page of it for the camera.
const { chromium, firefox, webkit } = require(
  process.env.PLAYWRIGHT ? require('path').resolve(process.env.PLAYWRIGHT, 'node_modules/playwright') : 'playwright',
)
const http = require('http'),
  fs = require('fs'),
  path = require('path')
const root = path.resolve(__dirname, '../../docs')
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
  '.gz': 'application/octet-stream',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.vtt': 'text/vtt',
}
exports.open = async (o = {}) => {
  const srv = http.createServer((q, r) => {
    let p = path.join(root, decodeURIComponent(q.url.split('?')[0]))
    if (p.endsWith('/')) p += 'index.html'
    fs.readFile(p, (e, d) => {
      if (e) {
        r.writeHead(404)
        return r.end()
      }
      const h = { 'content-type': mime[path.extname(p)] || 'application/octet-stream' }
      const R = q.headers.range && /bytes=(\d+)-(\d*)/.exec(q.headers.range)
      if (R) {
        const a = +R[1],
          b = R[2] ? +R[2] : d.length - 1
        h['content-range'] = `bytes ${a}-${b}/${d.length}`
        h['accept-ranges'] = 'bytes'
        r.writeHead(206, h)
        return r.end(d.subarray(a, b + 1))
      }
      r.writeHead(200, h)
      r.end(d)
    })
  })
  await new Promise(k => srv.listen(0, '127.0.0.1', k))
  const url = `http://127.0.0.1:${srv.address().port}/`
  const B = { chromium, firefox, webkit }[o.browser || 'chromium']
  const b = await B.launch(
    o.browser && o.browser !== 'chromium'
      ? {}
      : {
          args: o.soft
            ? []
            : ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
        },
  )
  const ctx = await b.newContext({
    viewport: { width: o.w || 1440, height: o.h || 810 },
    deviceScaleFactor: o.dpr || 1,
    hasTouch: !!o.touch,
    isMobile: !!o.touch && (o.browser || 'chromium') === 'chromium',
    reducedMotion: o.calm ? 'reduce' : 'no-preference',
  })
  const page = await ctx.newPage()
  const errs = []
  page.on('console', m => {
    const t = m.text()
    if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|Driver Message/.test(t))) {
      errs.push(t)
      if (!o.quiet) console.log('[' + m.type() + ']', t.slice(0, 400))
    }
  })
  page.on('pageerror', e => {
    errs.push(e.message)
    console.log('ERR', e.message.slice(0, 900), (e.stack || '').split('\n').slice(1, 4).join(' | '))
  })
  return {
    b,
    ctx,
    page,
    url,
    errs,
    close: async () => {
      await b.close()
      srv.close()
    },
  }
}
