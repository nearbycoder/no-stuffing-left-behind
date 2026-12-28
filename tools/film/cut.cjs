const { TL, VO, D } = require('./timeline.cjs'),
  { execFileSync: x } = require('child_process'),
  fs = require('fs')
process.chdir(__dirname + '/../../.work/film')
const M = '../../docs/media/',
  L = 61.9 + D,
  q = n => (n + D).toFixed(2)
const text = [
  'Every night, the toys in the attic go to war.',
  'They are very brave.',
  'They are not very good.',
  'Luckily, they have Thimble.\nAnd Thimble has a needle.',
  'One red thread, from toy to toy.\nPull it tight, and everyone holds together.',
  'Three corners make a tent. A ring sets them spinning.\nA star? Stand well back.',
  'String a tripwire. Borrow a patch.\nSew the whole army into one very large idea.',
  'And when they come back from the wash,\nevery scar is embroidery.',
  "So pick up the thread. Somebody's leaking.",
  'No Stuffing Left Behind.',
  'They do the fighting. You do the sewing.',
]
const vo = VO.map(([t, i]) => ({ t, i, f: `../../tools/film/audio/trailer-${i}.mp3` }))
const dur = f => +x('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString()
const ts = s => `00:${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(3).padStart(6, '0')}`
fs.writeFileSync(M + 'trailer.vtt', 'WEBVTT\n\n' + vo.map(({ t, i, f }) => `${ts(t)} --> ${ts(t + dur(f) + 0.1)}\n${text[i]}\n`).join('\n'))
fs.writeFileSync(
  M + 'transcript.txt',
  'No Stuffing Left Behind: trailer transcript\n\n' +
    [
      ['A lamplit attic. A small army of stuffed toys faces a crowd of moths.', 0],
      ['A bear with an eyepatch swings his sword.', 1],
      ['He is hit once and falls on his face in a cloud of stuffing.', 2],
      ['A white mouse holds a needle taller than she is.', 3],
      ['A glowing red thread is drawn through four toys and pulled tight. Their seams close.', 4],
      [
        'The game as you play it. A pointer draws one thread along four toys, and the ones lying down get up. Then it opens the workbox and sews on a patch called Proper Knots: links last 8 seconds, then 14.',
        null,
      ],
      ['A triangle, a ring and a star of thread, each going off in its own way.', 5],
      ['A thread between two bits of furniture. A bear with crocodile teeth. Eight toys sewn into one giant.', 6],
      ['Toys hang on a washing line, embroidered where they were torn.', 7],
      ['A rainy lawn at night. Threads run through a whole army.', 8],
      ['Thimble, Sir Reginald and Corporal Corduroy at sunset, under the title.', 9],
      ['', 10],
    ]
      .map(([d, i]) => (d ? `[${d}]\n` : '') + (i === null ? '' : `Narrator: ${text[i].replace('\n', ' ')}\n`))
      .join('\n') +
    '\nMusic: toy piano, brushes and muted brass. Sound effects are from the game.\n',
)
// picture
const list = TL.map(([s, , len]) => {
  const n = Math.round(len * 30)
  const F = fs.readdirSync(s).filter(f => f.endsWith('.jpg')).length
  if (F < n) throw s + F + '<' + n
  return Array.from({ length: n }, (_, i) => `file '${s}/${String(i).padStart(4, '0')}.jpg'\nduration ${1 / 30}`).join('\n')
}).join('\n')
fs.writeFileSync('list.txt', list)
const v = `[0:v]scale=1920:1080,setsar=1,fps=30,eq=contrast=1.14:brightness=-0.075:saturation=1.05:enable='gte(t,${q(52.4)})',fade=in:0:14,fade=out:st=${q(61.0)}:d=0.85[a];[1:v]format=rgba,fade=in:st=0:d=0.5:alpha=1,setpts=PTS+${q(53.1)}/TB[t];[2:v]format=rgba,fade=in:st=0:d=0.5:alpha=1,setpts=PTS+${q(56.3)}/TB[g];[a][t]overlay=eof_action=pass:enable='gte(t,${q(53.1)})'[b];[b][g]overlay=eof_action=pass:enable='gte(t,${q(56.3)})',fade=out:st=${q(61.0)}:d=0.85,format=yuv420p[v]`
// sound: narration on top, music steps back for it, effects in between
const A = [
  '-f',
  's16le',
  '-ar',
  '44100',
  '-ac',
  '2',
  '-i',
  'effects.raw',
  '-i',
  '../../tools/film/audio/trailer-music.mp3',
  ...vo.flatMap(q => ['-i', q.f]),
]
const mixf =
  vo
    .map(
      (q, k) =>
        `[${k + 2}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${Math.round(q.t * 1000)}|${Math.round(q.t * 1000)}[n${k}]`,
    )
    .join(';') +
  `;${vo.map((_, k) => `[n${k}]`).join('')}amix=inputs=${vo.length}:normalize=0,apad,atrim=0:${L},volume=1.5,asplit=3[vo][k1][k2];[0:a]aresample=48000,volume=0.62,apad,atrim=0:${L}[fx0];[1:a]aresample=48000,volume=0.62,asplit[ma][mb];[ma]atrim=0:${21.48 + D + 0.12},asetpts=PTS-STARTPTS[m1];[mb]atrim=21.36,asetpts=PTS-STARTPTS[m2];[m1][m2]acrossfade=d=0.24:c1=qsin:c2=qsin,atrim=0:${L},afade=out:st=${q(59.4)}:d=2.5[mu0];[mu0][k1]sidechaincompress=threshold=0.03:ratio=5:attack=60:release=500[mu];[fx0][k2]sidechaincompress=threshold=0.04:ratio=3:attack=30:release=300[fx];[vo][mu][fx]amix=inputs=3:normalize=0,alimiter=limit=0.89[m]`
x('ffmpeg', ['-y', '-v', 'error', ...A, '-filter_complex', mixf, '-map', '[m]', '-ar', '48000', 'mix.wav'])
const j = JSON.parse(
  /\{[\s\S]*\}/.exec(
    require('child_process')
      .spawnSync('ffmpeg', ['-i', 'mix.wav', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'])
      .stderr.toString(),
  )[0],
)
x('ffmpeg', [
  '-y',
  '-v',
  'error',
  '-i',
  'mix.wav',
  '-af',
  `loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`,
  '-ar',
  '48000',
  'final.wav',
])
const pic = [
  '-f',
  'concat',
  '-safe',
  '0',
  '-i',
  'list.txt',
  '-loop',
  '1',
  '-t',
  '9',
  '-i',
  'title.png',
  '-loop',
  '1',
  '-t',
  '6',
  '-i',
  'tag.png',
  '-i',
  'final.wav',
]
x(
  'ffmpeg',
  [
    '-y',
    '-v',
    'error',
    ...pic,
    '-filter_complex',
    v,
    '-map',
    '[v]',
    '-map',
    '3:a',
    '-t',
    String(L),
    '-c:v',
    'libx264',
    '-preset',
    'slow',
    '-crf',
    '23',
    '-maxrate',
    '5500k',
    '-bufsize',
    '11M',
    '-profile:v',
    'high',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-movflags',
    '+faststart',
    M + 'trailer-hd.mp4',
  ],
  { stdio: 'inherit' },
)
x('ffmpeg', [
  '-y',
  '-v',
  'error',
  '-i',
  M + 'trailer-hd.mp4',
  '-vf',
  'scale=1280:720:flags=lanczos',
  '-c:v',
  'libx264',
  '-preset',
  'slow',
  '-crf',
  '24',
  '-maxrate',
  '2300k',
  '-bufsize',
  '4600k',
  '-c:a',
  'aac',
  '-b:a',
  '160k',
  '-movflags',
  '+faststart',
  M + 'trailer.mp4',
])
// the loop for the first patch: the thread shot
x('ffmpeg', [
  '-y',
  '-v',
  'error',
  '-framerate',
  '30',
  '-i',
  'thread/%04d.jpg',
  '-vf',
  'scale=960:540:flags=lanczos,format=yuv420p',
  '-an',
  '-c:v',
  'libx264',
  '-preset',
  'slow',
  '-crf',
  '25',
  '-movflags',
  '+faststart',
  M + 'loop.mp4',
])
x('ffmpeg', ['-y', '-v', 'error', '-i', 'thread/0110.jpg', '-vf', 'scale=960:-1', '-q:v', '4', M + 'loop.jpg'])
x('ffmpeg', ['-y', '-v', 'error', '-ss', q(55.5), '-i', M + 'trailer-hd.mp4', '-frames:v', '1', '-q:v', '3', M + 'poster.jpg'])
for (const f of ['trailer-hd.mp4', 'trailer.mp4', 'loop.mp4'])
  console.log(f, (fs.statSync(M + f).size / 1e6).toFixed(1) + ' MB', dur(M + f))
const e = require('child_process')
  .spawnSync('ffmpeg', ['-i', M + 'trailer.mp4', '-af', 'ebur128=peak=true', '-f', 'null', '-'])
  .stderr.toString()
console.log(e.slice(e.lastIndexOf('Summary')).replace(/\s+/g, ' '))
