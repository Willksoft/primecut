import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AGENT_KIT } from './kit-agents.ts'
import { architect, buildYourApp, fluid, ideaToApp, LIBRARY, type MotionPlan, primePromo, primePromoFull, primePromoStory, showreel, listenTogether, swissPostcards, goodMorning, endlessQuestions, noMorePrompting, oneDesk, proFlow, smartInbox, speechEngine, voiceAgents } from './motionplans.ts'
import { BUILDER_KIT, CODER_KIT, INBOX_KIT, WORKFLOW_KIT } from './kit-launches.ts'
import { PROMO_KIT, STORY_KIT } from './kit-promo.ts'
import { DESK_KIT, FORMIA_KIT, MORNING_KIT, ONDA_KIT, QUESTIONS_KIT, SHOWREEL_KIT } from './kit-reels.ts'
import { SWISS_KIT } from './kit-swiss.ts'
import { ARCHITECT_KIT } from './kit-architect.ts'
import { SPEECH_KIT } from './kit-speech.ts'
import { ADJUSTMENT } from './fx.ts'
import { READY } from './ready.ts'
import { MAX_LANES } from './connected.ts'
import { compose } from './compose.ts'
import { newClip } from './timeline.ts'
import { TITLE } from './title.ts'

/** Los proyectos de siempre, sin las recreaciones (de Instagram y de RealtorVideo) (que se añaden delante). */
const BASE = READY.filter((r) => !/^(ig|rv)-/.test(r.id))

test('los proyectos en capas van sueltos: formas y textos con nombre, sin piezas empaquetadas', () => {
  const layered = BASE.slice(4, 10)
  assert.deepEqual(layered.map((r) => r.id), ['premium', 'focus', 'music', 'sfx-noche', 'sfx-verde', 'sfx'])
  for (const project of layered) {
    const plan = project.plan([])
    for (const item of plan.items) assert.ok(item.name && item.title && !item.title.graphic, `${project.id}: ${item.name}`)
    // Caben en las pistas que tiene el timeline.
    assert.ok(Math.max(...plan.items.map((i) => i.lane)) <= MAX_LANES, project.id)
    assert.equal(new Set(plan.items.map((i) => i.name)).size, plan.items.length, project.id)
    // Cada tarjeta y su onda se mueven con las mismas claves, y la onda va encima.
    for (const card of plan.items.filter((i) => i.name!.startsWith('Tarjeta '))) {
      const wave = plan.items.find((i) => i.name === card.name!.replace('Tarjeta', 'Onda'))!
      assert.deepEqual(wave.keys, card.keys)
      assert.ok(wave.lane > card.lane)
    }
    for (const item of plan.items) {
      const times = (item.keys ?? []).map((k) => k.at)
      assert.deepEqual(times, [...times].sort((a, b) => a - b), `${project.id}: ${item.name}`)
      assert.ok(times.every((t) => t >= -0.001 && t <= item.to + 0.001), `${project.id}: ${item.name}`)
    }
    // Suenan con los efectos en capas aparte o con el audio original entero.
    assert.ok(plan.sounds.length >= 5 || plan.original, project.id)
  }
})

test('«Un nombre nuevo» va en capas, con su audio y sin marcas', () => {
  const found = BASE[3]
  assert.equal(found.id, 'prism')
  const plan = found.plan([])
  assert.equal(plan.original, 'Un nombre nuevo')
  assert.equal(new Set(plan.items.map((i) => i.name)).size, plan.items.length)
  assert.ok(Math.max(...plan.items.map((i) => i.lane)) <= MAX_LANES, String(Math.max(...plan.items.map((i) => i.lane))))
  // Solo las motas y los iconos son piezas; lo demás, formas y textos sueltos.
  for (const item of plan.items) if (item.title!.graphic) assert.ok(['tx-swarm', 'icon'].includes(item.title!.graphic.kind), item.name)
  assert.ok(!/gemini|bard|google|youtube|gmail|harper/i.test(JSON.stringify(plan.items.map((i) => [i.name, i.title!.text]))))
})

test('las plantillas van primero, con nombres distintos y sus botones y degradados', () => {
  const templates = BASE.slice(0, 3)
  assert.deepEqual(templates.map((r) => r.id), ['tpl-lanzamiento', 'tpl-botones', 'tpl-producto'])
  for (const project of templates) {
    const plan = project.plan([])
    assert.equal(new Set(plan.items.map((i) => i.name)).size, plan.items.length, project.id)
    assert.ok(Math.max(...plan.items.map((i) => i.lane)) <= MAX_LANES, project.id)
    assert.ok(plan.items.some((i) => i.title?.graphic?.kind.startsWith('btn-')), project.id)
    assert.ok(plan.items.some((i) => i.title?.graphic?.kind.startsWith('bg-g-')), project.id)
    // El paso de una escena a otra va desenfocado, y lo que se desplaza lleva desenfoque de movimiento.
    assert.equal(plan.items.filter((i) => i.mediaId === ADJUSTMENT).length, 2, project.id)
    assert.ok(plan.items.filter((i) => i.keys?.some((k) => k.x || k.y)).every((i) => i.motionBlur), project.id)
    // Las claves de entrada caben en lo que dura su capa.
    for (const item of plan.items) assert.ok((item.keys ?? []).every((k) => k.at >= 0 && k.at <= item.to + 0.001), `${project.id}: ${item.name}`)
  }
})

test('lo que se mueve lleva desenfoque de movimiento, salvo en una recreación medida cuadro a cuadro', () => {
  const title = { text: 'Hola', x: 0.5, y: 0.5, size: 0.05, color: '#ffffff', box: false, bold: false, align: 'center' as const }
  const moving = { ...newClip(TITLE, 3600), to: 2, title, at: 0, lane: 1, keys: [{ at: 0, x: 0, y: 0.1, zoom: 1, rotate: 0, opacity: 1 }, { at: 1, x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 }] }
  const plan: MotionPlan = { ratio: '16:9', seconds: 2, items: [moving], sounds: [] }
  assert.equal(fluid(plan).items[0].motionBlur, true)
  // Medida: el original sale nítido y así se comparó; se abre igual.
  assert.equal(fluid({ ...plan, measured: true }).items[0].motionBlur, undefined)
})

test('una forma girada y ampliada se queda en su sitio, y lo que la sigue va con ella', () => {
  const canvas = { width: 1920, height: 1080 }
  const title = { text: '', x: 0.2, y: 0.3, size: 0.05, color: '#ffffff', box: false, bold: false, align: 'center' as const, shape: { kind: 'rect', width: 0.2, height: 0.2 } }
  const turned = { ...newClip(TITLE, 3600), to: 2, title, at: 0, lane: 1, link: 1, keys: [{ at: 0, x: 0, y: 0, zoom: 2, rotate: 90, opacity: 1 }] }
  const follower = { ...newClip(TITLE, 3600), to: 2, title: { ...title, x: 0.4 }, at: 0, lane: 2, follow: { link: 1, x: 0.2, y: 0.3, zoom: 1, rotate: 0 } }
  const base = { ...newClip('v', 10), from: 0, to: 2 }
  const { tracks } = compose([base], [turned, follower], canvas, () => canvas)
  /** Dónde cae en el cuadro el centro de la capa, según su geometría. */
  const centre = (layer: (typeof tracks)[number][number], x: number, y: number) => {
    const g = layer.keyed!(0).geometry
    const angle = (g.rotate * Math.PI) / 180
    const dx = (x - 0.5) * g.width * canvas.width
    const dy = (y - 0.5) * g.height * canvas.height
    return [g.x + (dx * Math.cos(angle) - dy * Math.sin(angle)) / canvas.width, g.y + (dx * Math.sin(angle) + dy * Math.cos(angle)) / canvas.height]
  }
  const [first, second] = tracks.slice(1).map((t) => t[0])
  const own = centre(first, 0.2, 0.3)
  assert.ok(Math.abs(own[0] - 0.2) < 1e-6 && Math.abs(own[1] - 0.3) < 1e-6, String(own))
  // La que sigue estaba 384 px a la derecha: con la guía al doble y girada 90°, queda 768 px debajo.
  const carried = centre(second, 0.4, 0.3)
  assert.ok(Math.abs(carried[0] - 0.2) < 1e-6 && Math.abs(carried[1] - (0.3 + 768 / 1080)) < 1e-6, String(carried))
})

test('cada proyecto listo trae sus capas dentro de su duración y sin pisarse', () => {
  for (const project of READY) {
    const plan = project.plan([])
    // Las postales son solo tres capas: cada una hace mucho.
    assert.ok(plan.items.length > (project.id === 'swiss' ? 2 : 5), project.id)
    assert.ok(project.poster < plan.seconds)
    for (const item of plan.items) assert.ok(item.at >= 0 && item.at + item.to <= plan.seconds + 0.01, project.id)
    for (const a of plan.items)
      for (const b of plan.items) if (a !== b && a.lane === b.lane) assert.ok(a.at + a.to <= b.at + 0.002 || b.at + b.to <= a.at + 0.002, `${project.id}: carril ${a.lane}`)
    for (const cue of plan.sounds) assert.ok(LIBRARY[cue.id] && cue.at < plan.seconds, `${project.id}: ${cue.id}`)
  }
})

test('los dos videos nuevos usan todas sus piezas y duran como ellos', () => {
  for (const [plan, kit, seconds] of [[speechEngine(), SPEECH_KIT, 54.1], [architect(), ARCHITECT_KIT, 67.3]] as const) {
    const used = new Set(plan.items.map((i) => i.title!.graphic!.kind))
    for (const piece of kit) assert.ok(used.has(piece.kind), piece.kind)
    assert.equal(plan.seconds, seconds)
    // Cada escena empieza donde acaba la anterior (o casi): sin huecos que se vean.
    const shown = plan.items.filter((i) => i.lane === 2).sort((a, b) => a.at - b.at)
    for (let i = 1; i < shown.length; i++) assert.ok(Math.abs(shown[i].at - shown[i - 1].at - shown[i - 1].to) < 0.15, `${shown[i].title!.graphic!.kind} en ${shown[i].at}`)
    for (const item of shown) for (const cue of item.title!.graphic!.cues ?? []) assert.ok(cue >= 0 && cue < item.to, item.title!.graphic!.kind)
    assert.ok(plan.original)
  }
})

test('los cuatro lanzamientos y la promo usan todas sus piezas y no dejan huecos', () => {
  const cases = [[smartInbox(), INBOX_KIT, 44.4], [ideaToApp(), BUILDER_KIT, 30.2], [proFlow(), WORKFLOW_KIT, 12], [buildYourApp(), CODER_KIT, 35.6]] as const
  for (const [plan, kit, seconds] of cases) {
    const used = new Set(plan.items.map((i) => i.title!.graphic!.kind))
    for (const piece of kit) assert.ok(used.has(piece.kind), piece.kind)
    assert.equal(plan.seconds, seconds)
    const shown = plan.items.filter((i) => i.lane === 2).sort((a, b) => a.at - b.at)
    for (let i = 1; i < shown.length; i++) assert.ok(Math.abs(shown[i].at - shown[i - 1].at - shown[i - 1].to) < 0.01, `${shown[i].title!.graphic!.kind} en ${shown[i].at}`)
  }
  // El anuncio propio: sin efectos, solo su música, cortada en compases y sin huecos.
  const promo = primePromo()
  // La corta y la completa suman todas las piezas del anuncio, sin huecos.
  const full = primePromoFull()
  const used = new Set([...promo.items, ...full.items].map((i) => i.title!.graphic!.kind))
  for (const piece of PROMO_KIT) assert.ok(used.has(piece.kind), piece.kind)
  assert.equal(promo.seconds, 84)
  assert.equal(full.seconds, 117.8)
  for (const plan of [promo, full]) {
    for (let i = 1; i < plan.items.length; i++) assert.ok(Math.abs(plan.items[i].at - plan.items[i - 1].at - plan.items[i - 1].to) < 0.01, `hueco en ${plan.items[i].at}`)
  }
  for (const item of full.items) assert.equal(item.at % 2, 0, item.title!.graphic!.kind)
  assert.equal(full.sounds.length, 0)
  assert.ok(full.original && !full.cuts)
  assert.equal(promo.sounds.length, 0)
  assert.ok(promo.original)
  assert.equal(promo.cuts!.reduce((sum, [from, to]) => sum + to - from, 0), promo.seconds)
  for (const [from, to, at] of promo.cuts!) assert.ok(from % 2 === 0 && to % 2 === 0 && at % 2 === 0)
  for (const item of promo.items) assert.equal(item.at % 2, 0, item.title!.graphic!.kind)
})

test('los cuatro videos de brillos, píxeles y escritorio y las postales usan sus piezas y duran como ellos', () => {
  const cases = [[goodMorning(), MORNING_KIT, 11.5], [endlessQuestions(), QUESTIONS_KIT, 15.58], [noMorePrompting(), FORMIA_KIT, 9.94], [oneDesk(), DESK_KIT, 18.45], [showreel(), SHOWREEL_KIT, 19.48], [listenTogether(), ONDA_KIT, 12.06]] as const
  for (const [plan, kit, seconds] of cases) {
    const used = new Set(plan.items.map((i) => i.title!.graphic!.kind))
    for (const piece of kit) assert.ok(used.has(piece.kind), piece.kind)
    assert.equal(plan.seconds, seconds)
    for (let i = 1; i < plan.items.length; i++) assert.ok(Math.abs(plan.items[i].at - plan.items[i - 1].at - plan.items[i - 1].to) < 0.01, `${plan.items[i].title!.graphic!.kind} en ${plan.items[i].at}`)
    assert.ok(plan.original)
  }
  const swiss = swissPostcards(['a'])
  assert.deepEqual(new Set(swiss.items.map((i) => i.title!.graphic!.kind)), new Set(SWISS_KIT.map((k) => k.kind)))
  assert.deepEqual(swiss.items[0].title!.graphic!.images, ['a'])
})

test('la promo del guion usa sus escenas, no deja huecos y su música cubre justo lo que dura', () => {
  const plan = primePromoStory()
  const used = new Set(plan.items.map((i) => i.title!.graphic!.kind))
  // El logo suelto es una pieza aparte: la promo lo lleva dentro de sus escenas.
  for (const piece of STORY_KIT) if (piece.kind !== 'pn-logo') assert.ok(used.has(piece.kind), piece.kind)
  assert.equal(plan.seconds, 163.8)
  for (let i = 1; i < plan.items.length; i++) assert.ok(Math.abs(plan.items[i].at - plan.items[i - 1].at - plan.items[i - 1].to) < 0.01, `hueco en ${plan.items[i].at}`)
  for (const item of plan.items) assert.equal(item.at % 2, 0, item.title!.graphic!.kind)
  let at = 0
  for (const [from, to, where] of plan.cuts!) {
    assert.equal(where, at)
    assert.ok(from % 2 === 0)
    at = Math.round((at + to - from) * 1000) / 1000
  }
  assert.equal(at, plan.seconds)
  // Los saltos de línea de las escenas son saltos de verdad, no la barra y la n escritas.
  for (const item of plan.items) assert.ok(!item.title!.graphic!.second?.includes(String.fromCharCode(92) + 'n'), item.title!.graphic!.kind)
  assert.ok(plan.effects)
  for (const sound of plan.sounds) assert.ok(LIBRARY[sound.id] && sound.at < plan.seconds, sound.id)
})

test('«Agentes de voz» usa todas las piezas nuevas, en un minuto', () => {
  const plan = voiceAgents('Ana|Voz')
  const used = new Set(plan.items.map((i) => i.title!.graphic!.kind))
  for (const piece of AGENT_KIT) assert.ok(used.has(piece.kind), piece.kind)
  assert.ok(Math.abs(plan.seconds - 60) < 1, String(plan.seconds))
  assert.equal(plan.items.filter((i) => i.title!.text === 'Ana|Voz').length, 2)
})
