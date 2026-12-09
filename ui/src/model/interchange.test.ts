import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import type { Item } from './connected.ts'
import { framesOf, readEdl, timecode, writeEdl } from './interchange-edl.ts'
import { pathFromUrl, pathUrl, readXmeml, writeXmeml } from './interchange-xml.ts'
import { cutLength, projectOf, sequenceOf, timebaseOf, type SourceFacts } from './interchange.ts'
import { parse, restore } from './project.ts'
import { length, type Clip } from './timeline.ts'

const facts: Record<string, SourceFacts> = {
  a: { path: 'C:\\Videos\\Mi viaje\\uno & dos.mp4', name: 'uno & dos.mp4', duration: 60, width: 1920, height: 1080, fps: 30, hasAudio: true, audioOnly: false, still: false },
  m: { path: 'C:\\Videos\\musica.mp3', name: 'musica.mp3', duration: 120, width: 0, height: 0, fps: 0, hasAudio: true, audioOnly: true, still: false },
}
const byPath = new Map(Object.values(facts).map((f) => [f.path, f]))

const clip = (id: number, from: number, to: number, extra: Partial<Clip> = {}): Clip => ({ id, mediaId: 'a', from, to, volume: 1, muted: false, ...extra })
const item = (id: number, at: number, lane: number, extra: Partial<Item> = {}): Item => ({ ...clip(id, 0, 4, extra), at, lane })

const montage = {
  clips: [clip(1, 2, 6), clip(2, 10, 20, { speed: 2 }), clip(3, 30, 33, { volume: 0.5 })],
  items: [item(4, 1, 1, { from: 40, to: 42 }), item(5, 0, -1, { mediaId: 'm', from: 5, to: 17 }), item(6, 2, 2, { title: {} as Clip['title'], mediaId: '#text' })],
  markers: [{ id: 1, at: 3, name: 'Aquí' }],
}
const size = { name: 'Prueba', fps: 30, width: 1920, height: 1080 }

test('el montaje en cortes: posiciones, velocidad y lo que se queda fuera', () => {
  const { sequence, left } = sequenceOf(montage, (id) => facts[id], size)
  const main = sequence.cuts.filter((c) => c.lane === 0)
  assert.deepEqual(main.map((c) => [c.at, c.from, c.to, c.speed]), [[0, 2, 6, 1], [4, 10, 20, 2], [9, 30, 33, 1]])
  assert.equal(sequence.cuts.find((c) => c.lane === -1)?.path, facts.m.path)
  assert.ok(left.includes('1 textos, formas y piezas'))
})

test('un clip compuesto viaja deshecho y recortado a lo que se usa', () => {
  const inner = { clips: [clip(10, 0, 5), clip(11, 20, 25)], items: [] }
  const { sequence } = sequenceOf({ clips: [{ ...clip(9, 3, 8), mediaId: '#compound', inner }], items: [] }, (id) => facts[id], size)
  assert.deepEqual(sequence.cuts.map((c) => [c.at, c.from, c.to]), [[0, 3, 5], [2, 20, 23]])
})

test('XML: ida y vuelta sin perder cortes, velocidad, volumen ni marcadores', () => {
  const { sequence } = sequenceOf(montage, (id) => facts[id], size)
  const xml = writeXmeml(sequence, byPath)
  assert.match(xml, /<!DOCTYPE xmeml>/)
  const { sequence: back } = readXmeml(xml)
  const shape = (cuts: typeof back.cuts) =>
    cuts.map((c) => [c.path, c.lane, +c.at.toFixed(2), +c.from.toFixed(2), +c.to.toFixed(2), +c.speed.toFixed(2), +c.volume.toFixed(2), c.muted])
  const order = (cuts: typeof back.cuts) => [...cuts].sort((a, b) => a.lane - b.lane || a.at - b.at)
  assert.deepEqual(shape(order(back.cuts)), shape(order(sequence.cuts)))
  assert.deepEqual(back.markers, [{ at: 3, name: 'Aquí' }])
  assert.equal(back.width, 1920)
  assert.equal(back.name, 'Prueba')
})

test('XML: las rutas con espacios, signos y unidad de Windows vuelven igual', () => {
  for (const path of [facts.a.path, '/Users/ana/Vídeos/ñandú 100%.mov', 'D:\\a#b?\\c.mp4']) assert.equal(pathFromUrl(pathUrl(path)), path)
})

test('XML de otro programa: transición en medio y clip con start -1', () => {
  const file = '<file id="f1"><name>v.mp4</name><pathurl>file://localhost/C%3a/v.mp4</pathurl></file>'
  const rate = '<rate><timebase>25</timebase><ntsc>FALSE</ntsc></rate>'
  const xml =
    `<?xml version="1.0"?><!DOCTYPE xmeml><xmeml version="4"><project><children><sequence><name>S</name>${rate}<media><video><track>` +
    `<clipitem id="a"><name>A</name><start>0</start><end>-1</end><in>100</in><out>210</out>${file}</clipitem>` +
    `<transitionitem><start>90</start><end>110</end></transitionitem>` +
    `<clipitem id="b"><name>B</name><start>-1</start><end>150</end><in>500</in><out>560</out><file id="f1"/></clipitem>` +
    `</track></video></media></sequence></children></project></xmeml>`
  const { sequence, skipped } = readXmeml(xml)
  assert.deepEqual(sequence.cuts.map((c) => [c.at, c.from, c.to, c.path]), [[0, 4, 8, 'C:\\v.mp4'], [4, 20.4, 22.4, 'C:\\v.mp4']])
  assert.deepEqual(skipped, ['1 transiciones (quedan como corte)'])
})

test('un XML que no es de montaje se rechaza con un mensaje claro', () => {
  assert.throws(() => readXmeml('<fcpxml></fcpxml>'), /Final Cut 7/)
  assert.throws(() => readXmeml('<!DOCTYPE x [<!ENTITY y "z">]><xmeml/>'), /DTD/)
})

test('códigos de tiempo, también «drop frame»', () => {
  assert.equal(timecode(30 * 3600 + 31, 30), '01:00:01:01')
  assert.equal(framesOf('01:00:01:01', 30), 30 * 3601 + 1)
  // En 29,97 con salto, el minuto 1 empieza en el fotograma 1800 (se llama 00:01:00;02).
  assert.equal(framesOf('00:01:00;02', 30), 1800)
  assert.deepEqual(timebaseOf(29.97), { timebase: 30, ntsc: true })
})

test('EDL: ida y vuelta de la pista principal y el sonido; avisa de lo que no cabe', () => {
  const { sequence } = sequenceOf(montage, (id) => facts[id], size)
  const { text, left } = writeEdl(sequence, byPath)
  assert.match(text, /^TITLE: Prueba/)
  assert.match(left[0], /^1 clips de las pistas de encima/)
  const { sequence: back } = readEdl(text, 30)
  const main = back.cuts.filter((c) => c.lane === 0)
  assert.deepEqual(main.map((c) => [c.at, c.from, c.to, c.speed, c.path]), [
    [0, 2, 6, 1, facts.a.path],
    [4, 10, 20, 2, facts.a.path],
    [9, 30, 33, 1, facts.a.path],
  ])
  assert.deepEqual(back.cuts.filter((c) => c.lane === -1).map((c) => [c.at, c.from, c.to]), [[0, 5, 17]])
})

test('lo traído se convierte en un proyecto que la aplicación abre', () => {
  const { sequence } = sequenceOf(montage, (id) => facts[id], size)
  const holed = { ...sequence, cuts: sequence.cuts.map((c) => (c.lane === 0 && c.at >= 9 ? { ...c, at: c.at + 1 } : c)) }
  const project = parse(projectOf(holed))
  assert.equal(project.format, '16:9')
  assert.equal(project.media.length, 2)
  const restored = restore(project, ['x', 'y'])
  assert.deepEqual(restored.clips.map((c) => +length(c).toFixed(3)), [4, 5, 1, 3])
  assert.deepEqual(restored.items.map((i) => [i.at, i.lane]).sort(), [[0, -1], [1, 1]])
  assert.equal(sequence.cuts.reduce((sum, c) => sum + cutLength(c), 0), 4 + 5 + 3 + 2 + 12)
})
