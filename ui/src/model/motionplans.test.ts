import assert from 'node:assert/strict'
import { test } from 'node:test'
import { base64 } from './color.ts'
import { graphicClock, graphicTitle, GRAPHICS } from './graphics.ts'
import { agentAd, appAd, kinetic, LIBRARY, MUSIC, REAL, type MotionPlan } from './motionplans.ts'
import { SOUND_PACKS } from './soundPrompts.ts'
import { RATE, SOUNDS, wav } from './sfx.ts'
import { length } from './timeline.ts'

const sound = (plan: MotionPlan) => {
  for (const item of plan.items) assert.ok(item.at >= 0 && item.at + length(item) <= plan.seconds + 0.002, `${item.title?.text} acaba en ${item.at + length(item)}`)
  for (const a of plan.items)
    for (const b of plan.items)
      if (a !== b && a.lane === b.lane) assert.ok(a.at + length(a) <= b.at + 0.002 || b.at + length(b) <= a.at + 0.002, `pista ${a.lane} en ${a.at} y ${b.at}`)
  for (const s of plan.sounds) {
    // Cada señal tiene sustituto de la aplicación y está entre lo que se genera con ElevenLabs.
    const [group, name, own] = LIBRARY[s.id] ?? ['', '', s.id]
    assert.ok(SOUNDS.some((x) => x.id === own) && s.at >= 0 && s.at < plan.seconds, `${s.id} en ${s.at}`)
    if (group) assert.ok(SOUND_PACKS.find((p) => p.group === group)?.rows.some((r) => r[0] === name), `${group}/${name}`)
  }
  assert.ok(SOUND_PACKS.find((p) => p.group === MUSIC[plan.music!][0])?.rows.some((r) => r[0] === MUSIC[plan.music!][1]))
}

test('las plantillas de motion caben en su duración y no se pisan', () => {
  const words = kinetic(['we', "we/don't", 'just/edit', 'repeat...', 'fin'], 0.5)
  sound(words)
  assert.equal(words.ratio, '9:16')
  assert.equal(words.items.filter((i) => i.lane === 2).length, 5)
  assert.equal(words.items.find((i) => i.title?.text === 'repeat')?.title?.animIn, 'step|char|forward')
  sound(appAd({ headline: 'a', second: 's', punch: 'p', ring: 'r', brand: 'b', prompt: 'c', button: 'd', listTitle: 'e', list: '1\n2\n3', closing: 'f' }))
})

test('la plantilla Agente dura 35,5 s, no pisa capas y usa sus textos', () => {
  const plan = agentAd({
    role: 'Asistente', name: 'Ana', goal: 'ayudar', greeting: 'Hola', brand: 'Marca Agents', channels: 'API\nWeb',
    question: '¿Qué hay?', answer: 'Nada', first: 'Rápido', second: 'Fiable', reply: 'Claro', action: 'Reservar', tool: 'CRM', tagline: 'Lema',
  })
  sound(plan)
  assert.equal(plan.ratio, '9:16')
  assert.equal(plan.items.at(-1)!.title!.text, 'Marca Agents')
  assert.ok(plan.items.some((i) => i.title?.text === '||Marca Agents'))
  assert.ok(Math.abs(Math.max(...plan.items.map((i) => i.at + length(i))) - 35.54) < 0.01)
})

test('los sonidos de snd.dev tienen los nombres con que se instalaron', () => {
  const names = /^(Botón|Seleccionar|Interruptor (encender|apagar)|Toque [1-5]|Deslizar( [1-5])?|Tecla [1-5]|Transición (sube|baja)|Celebración|Notificación) · (industrial|sine|piano)$/
  for (const [cue, [group, list]] of Object.entries(REAL)) {
    assert.ok(LIBRARY[cue], cue)
    for (const name of list) assert.ok(names.test(name) && group.toLowerCase().endsWith(name.split(' · ')[1]), `${group}/${name}`)
  }
})

test('cada sonido suena, no satura y es siempre el mismo', () => {
  assert.ok(SOUNDS.length >= 20)
  assert.equal(new Set(SOUNDS.map((s) => s.id)).size, SOUNDS.length)
  for (const s of SOUNDS) {
    const samples = s.samples()
    const peak = samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
    assert.ok(samples.length > RATE * 0.03 && peak > 0.3 && peak <= 1, `${s.id}: ${samples.length} ${peak}`)
    assert.ok(Math.abs(samples[0]) < 0.01 && Math.abs(samples[samples.length - 1]) < 0.01, `${s.id} chasquea`)
    assert.deepEqual(s.samples().slice(0, 500), samples.slice(0, 500), s.id)
  }
  // Un sonido largo se tiene que poder codificar entero.
  const long = wav(SOUNDS.find((s) => s.id === 'riser')!.samples())
  assert.equal(base64(long).length, Math.ceil(long.length / 3) * 4)
  const file = wav(SOUNDS[0].samples())
  assert.equal(String.fromCharCode(...file.slice(0, 4)), 'RIFF')
  assert.equal(file.length, 44 + SOUNDS[0].samples().length * 2)
})

test('de fábrica nada se para; pedido quieto, un elemento sí, y un fondo nunca', () => {
  for (const kind of GRAPHICS) {
    const title = graphicTitle(kind.kind)
    if (kind.group === 'Fondos') assert.notEqual(graphicClock(title, 20), graphicClock(title, 21), kind.kind)
    else if (kind.settles) {
      assert.notEqual(graphicClock(title, 20), graphicClock(title, 21), kind.kind)
      const quiet = { ...title, graphic: { ...title.graphic!, loop: 'quieto' } }
      assert.equal(graphicClock(quiet, 20), graphicClock(quiet, 21), kind.kind)
    }
  }
})
