/**
 * Mide los subtítulos como los hace la aplicación: voz de Windows con frases conocidas, el mismo reconocimiento
 * (whisper.cpp de FFmpeg), las mismas funciones de unir palabras y frases. Compara texto y tiempos con lo que se dijo.
 * Uso: 1) powershell -File voz-de-prueba.ps1 -Folder <carpeta>/tts   2) node medir.ts <carpeta> <ggml-base.bin>  (con ffmpeg 8+ en el PATH).
 * Escribe words.json con las palabras oídas. CHUNK=<s> cambia cuánto se junta en cada trozo (28 como la aplicación).
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { assembleCues } from '../../ui/src/model/srt.ts'
import { assembleWords, cards } from '../../ui/src/model/words.ts'

const [folder, model] = process.argv.slice(2)
const tts = join(folder, 'tts')
const phrases = readFileSync(join(tts, 'frases.txt'), 'utf8').replace(/^﻿/, '').split(/\r?\n/).filter(Boolean)
const ff = (args: string[]) => spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...args], { encoding: 'utf8' })

/** Dónde empieza y acaba lo que suena en un audio. */
function speechOf(file: string): [number, number] {
  const r = ff(['-i', file, '-af', 'silencedetect=n=-40dB:d=0.15', '-f', 'null', '-'])
  const text = r.stderr
  const dur = Number(/Duration: (\d+):(\d+):([\d.]+)/.exec(text)!.slice(1).reduce((s, v, i) => s + Number(v) * [3600, 60, 1][i], 0))
  const starts = [...text.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]))
  const ends = [...text.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]))
  const from = starts[0] === 0 || starts[0] < 0.02 ? ends[0] ?? 0 : 0
  const to = starts.length && (ends.length < starts.length || starts.at(-1)! > from) ? starts.at(-1)! : dur
  return [from, to]
}

// 1. Todo en un audio: frase, 0,8 s de silencio, frase…
const parts: string[] = []
const truth: { from: number; to: number; text: string }[] = []
let offset = 0
for (let i = 0; i < phrases.length; i++) {
  const file = join(tts, `frase${i + 1}.wav`)
  const probe = ff(['-i', file, '-f', 'null', '-']).stderr
  const dur = Number(/time=(\d+):(\d+):([\d.]+)/g.exec(probe) ? [...probe.matchAll(/time=(\d+):(\d+):([\d.]+)/g)].at(-1)!.slice(1).reduce((s, v, k) => s + Number(v) * [3600, 60, 1][k], 0) : 0)
  const [a, b] = speechOf(file)
  truth.push({ from: offset + a, to: offset + b, text: phrases[i] })
  parts.push(file)
  offset += dur + 0.8
}
const list = join(folder, 'lista.txt')
writeFileSync(list, parts.map((p) => `file '${p.replace(/\\/g, '/')}'\nfile '${join(folder, 'gap.wav').replace(/\\/g, '/')}'`).join('\n'))
// El silencio puede ser digital (ceros) o con un ruido de sala muy bajo, como en una grabación de verdad: GAP=sala.
ff(['-f', 'lavfi', '-i', process.env.GAP === 'sala' ? 'anoisesrc=r=22050:a=0.004:c=pink' : 'anullsrc=r=22050:cl=mono', '-t', '0.8', '-c:a', 'pcm_s16le', join(folder, 'gap.wav')])
const all = join(folder, 'todo.wav')
ff(['-f', 'concat', '-safe', '0', '-i', list, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', all])

// 2. Lo mismo que MediaTools.SpeechAsync + SpeechChunks + TranscribeAsync
const sil = ff(['-i', all, '-af', 'silencedetect=n=-35dB:d=0.4', '-f', 'null', '-']).stderr
const total = Number(/time=(\d+):(\d+):([\d.]+)/g.exec(sil) ? [...sil.matchAll(/time=(\d+):(\d+):([\d.]+)/g)].at(-1)!.slice(1).reduce((s, v, k) => s + Number(v) * [3600, 60, 1][k], 0) : 0)
const sStart = [...sil.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]))
const sEnd = [...sil.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]))
const speech: [number, number][] = []
let from = 0
let silent = false
for (let i = 0; i < Math.max(sStart.length, sEnd.length); i++) {
  if (sStart[i] !== undefined) {
    if (sStart[i] - from > 0.15) speech.push([from, sStart[i]])
    silent = true
  }
  if (sEnd[i] !== undefined) {
    from = sEnd[i]
    silent = false
  }
}
if (!silent && total - from > 0.15) speech.push([from, total])
const chunks: [number, number][] = []
for (const [a, b] of speech) {
  if (chunks.length && b - chunks.at(-1)![0] <= 28) chunks.at(-1)![1] = b
  else chunks.push([a, b])
}
const run = (wav: string, out: string, words: boolean) => {
  ff(['-i', wav, '-af', `whisper=model=${model}:language=es:use_gpu=false:queue=30:destination=${out}:format=srt${words ? ':max_len=1' : ''}`, '-f', 'null', '-'])
  return existsSync(out) ? readFileSync(out, 'utf8') : ''
}
const started = Date.now()
const heard = chunks.map(([a, b], i) => {
  const start = Math.max(0, a - Number(process.env.PAD ?? 0.2))
  const wav = join(folder, `trozo${i}.wav`)
  ff(['-ss', String(start), '-t', String(b - start + 0.2), '-i', all, '-c:a', 'pcm_s16le', wav])
  const srt = run(wav, `trozo${i}.srt`, false)
  const words = run(wav, `trozo${i}.w.srt`, true)
  return { from: start, to: b + 0.2, srt, words }
})
const seconds = (Date.now() - started) / 1000

// 3. Resultados
const cues = assembleCues(heard, speech)
const words = assembleWords(heard)
const bare = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean)
const said = phrases.flatMap(bare)
const got = words.flatMap((w) => bare(w.text))
// distancia de edición entre palabras
const d: number[][] = Array.from({ length: said.length + 1 }, (_, i) => Array.from({ length: got.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)))
for (let i = 1; i <= said.length; i++) for (let j = 1; j <= got.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (said[i - 1] === got[j - 1] ? 0 : 1))
const wer = d[said.length][got.length] / said.length
console.log(`audio ${total.toFixed(1)} s, reconocer tardó ${seconds.toFixed(1)} s (${(seconds / total).toFixed(2)}× el audio), trozos ${chunks.length}`)
console.log(`palabras dichas ${said.length}, oídas ${got.length}, errores de palabra (WER) ${(wer * 100).toFixed(1)} %`)
const errs: number[] = []
console.log('--- frases (inicio y fin reales vs oídos)')
for (const t of truth) {
  const inside = cues.filter((c) => c.from < t.to && c.to > t.from)
  const a = inside[0]?.from ?? NaN
  const b = inside.at(-1)?.to ?? NaN
  console.log(`${t.from.toFixed(2)}–${t.to.toFixed(2)} real | ${a.toFixed(2)}–${b.toFixed(2)} oído | ${inside.map((c) => c.text).join(' / ')}`)
  errs.push(Math.abs(a - t.from), Math.abs(b - t.to))
}
errs.sort((x, y) => x - y)
console.log(`error de tiempo de frase: mediana ${errs[Math.floor(errs.length / 2)].toFixed(2)} s, peor ${errs.at(-1)!.toFixed(2)} s`)
console.log('--- primeras palabras con su tiempo')
console.log(words.slice(0, 14).map((w) => `${w.text}@${w.from.toFixed(2)}-${w.to.toFixed(2)}`).join('  '))
const longest = [...words].sort((a, b) => b.to - b.from - (a.to - a.from)).slice(0, 5).map((w) => `${w.text} ${(w.to - w.from).toFixed(2)}s`)
console.log('palabras más largas:', longest.join(', '))
console.log('tarjetas:', cards(words, 4, 26).length)

writeFileSync(join(folder, 'words.json'), JSON.stringify(words))
