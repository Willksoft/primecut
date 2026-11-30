/**
 * Genera la biblioteca de sonidos con ElevenLabs, con la clave que hay en .env.
 *
 *   node tools/generar-sonidos.mjs --lista          dice qué generaría; no llama a nadie
 *   node tools/generar-sonidos.mjs                  los sonidos preparados que falten
 *   node tools/generar-sonidos.mjs --hasta-agotar   además, variaciones hasta quedar sin créditos
 *
 * Los deja donde los busca la aplicación: Documentos\Prime Cut Pro\Sonidos\<grupo>\<nombre>.mp3.
 * Lo que ya está no se vuelve a pedir. La clave nunca se escribe en pantalla.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SOUND_PACKS } from '../ui/src/model/soundPrompts.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const folder = join(homedir(), 'Documents', 'Prime Cut Pro', 'Sonidos')
const listOnly = process.argv.includes('--lista')
const everything = process.argv.includes('--hasta-agotar')

const safe = (name) => name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '').trim().replace(/\.+$/, '')
const rows = SOUND_PACKS.flatMap((pack) => pack.rows.map(([name, prompt, seconds]) => ({ group: pack.group, name, prompt, seconds })))

function pending() {
  const versions = everything ? 30 : 1
  const list = []
  for (let version = 1; version <= versions; version++)
    for (const row of rows) {
      const name = version === 1 ? row.name : `${row.name} ${version}`
      const path = join(folder, safe(row.group), `${safe(name)}.mp3`)
      if (!existsSync(path)) list.push({ ...row, name, path })
    }
  return list
}

function key() {
  let text = ''
  try {
    text = readFileSync(join(root, '.env'), 'utf8')
  } catch {
    // Sin archivo: se avisa abajo.
  }
  const line = text.split(/\r?\n/).find((l) => l.startsWith('ELEVENLABS_API_KEY='))
  const value = line?.slice('ELEVENLABS_API_KEY='.length).trim().replace(/^["']|["']$/g, '')
  if (!value) {
    console.error('Falta la clave: pégala en el archivo .env, después de ELEVENLABS_API_KEY=, y guarda.')
    process.exit(1)
  }
  return value
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const list = pending()
console.log(`${list.length} sonidos por generar en ${folder}`)
if (listOnly) {
  for (const group of SOUND_PACKS.map((p) => p.group)) console.log(`  ${group}: ${list.filter((r) => r.group === group).length}`)
  console.log(`  Segundos de audio pedidos: ${Math.round(list.reduce((sum, r) => sum + r.seconds, 0))}`)
  process.exit(0)
}

const apiKey = key()
let done = 0
for (const row of list) {
  let response
  for (let attempt = 1; ; attempt++) {
    response = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', {
      method: 'POST',
      headers: { 'xi-api-key': apiKey, 'content-type': 'application/json' },
      body: JSON.stringify({ text: row.prompt, duration_seconds: Math.min(30, Math.max(0.5, row.seconds)), prompt_influence: 0.5 }),
      signal: AbortSignal.timeout(180_000),
    })
    if (response.ok) break
    const body = await response.text()
    // Demasiadas peticiones a la vez: se espera y se repite. Sin saldo, no.
    if (response.status === 429 && !body.includes('quota_exceeded') && attempt < 6) {
      await wait(attempt * 5000)
      continue
    }
    if (body.includes('quota_exceeded')) console.log(`Se acabaron los créditos tras generar ${done}.`)
    else console.error(`ElevenLabs respondió ${response.status}: ${body.slice(0, 300)}`)
    process.exit(body.includes('quota_exceeded') ? 0 : 1)
  }
  mkdirSync(dirname(row.path), { recursive: true })
  writeFileSync(`${row.path}.parte`, Buffer.from(await response.arrayBuffer()))
  renameSync(`${row.path}.parte`, row.path)
  done++
  const cost = response.headers.get('character-cost')
  console.log(`${done}/${list.length} ${row.group} · ${row.name}${cost ? ` (coste ${cost})` : ''}`)
}
console.log(`Listo: ${done} sonidos nuevos.`)
