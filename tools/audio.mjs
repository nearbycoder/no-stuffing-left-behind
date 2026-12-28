// Writes docs/play/audio/audio.json from the files that are there.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
const base = 'docs/play/audio/',
  dur = f => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString()
const sfx = {}
for (const f of fs.readdirSync(base + 'sfx')) {
  const k = f.replace(/-\d+\.mp3$/, '')
  ;(sfx[k] ||= { n: 0 }).n++
}
const voice = {}
for (const f of fs.readdirSync(base + 'voice').sort())
  if (!f.startsWith('trailer')) voice[f.slice(0, -4)] = +dur(base + 'voice/' + f).toFixed(2)
// Lines in the script with no recording: the game plays these on an instrument instead.
import { beats, barks, pairs, ending } from '../docs/play/js/script.js'
const want = []
for (const [id, L] of Object.entries(beats)) L.forEach((l, i) => want.push([`beat-${id}-${i}`, l[0]]))
pairs.forEach((p, n) => p.forEach((l, i) => want.push([`pair-${n}-${i}`, l[0]])))
ending.forEach((l, i) => want.push([`end-${i}`, l[0]]))
for (const [who, K] of Object.entries(barks))
  Object.entries(K).forEach(([k, L]) => L?.forEach((_, i) => want.push([`bark-${who}-${k}-${i}`, who])))
const unvoiced = want
  .filter(([k]) => !voice[k])
  .map(([k, who]) => ({ line: k, who, played: { corduroy: 'rubber band', nell: 'muted horn' }[who] || 'strings' }))
const music = JSON.parse(fs.readFileSync(base + 'music/loops.json'))
fs.writeFileSync(base + 'audio.json', JSON.stringify({ sfx, voice, music, unvoiced }))
console.log(
  Object.keys(sfx).length,
  'effects',
  Object.keys(voice).length,
  'voices',
  Object.keys(music).length,
  'pieces',
  unvoiced.length,
  'played instead of spoken',
)
