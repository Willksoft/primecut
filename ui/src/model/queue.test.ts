import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chapterList, chaptersFor } from './chapters.ts'
import { restore, serialize } from './project.ts'
import { parseQueue, withPaths, type ExportJob } from './queue.ts'
import { newClip } from './timeline.ts'
import { styled, TITLE } from './title.ts'

const markers = [
  { at: 65, name: 'Segunda parte' },
  { at: 12, name: 'Primera' },
  { at: 3700, name: 'Final' },
]

test('los capítulos empiezan en cero y se miden desde el tramo', () => {
  assert.deepEqual(chaptersFor([], 0, 100), [])
  assert.deepEqual(chaptersFor(markers, 0, 100), [
    { at: 0, name: 'Inicio' },
    { at: 12, name: 'Primera' },
    { at: 65, name: 'Segunda parte' },
  ])
  assert.deepEqual(chaptersFor(markers, 12, 66), [
    { at: 0, name: 'Primera' },
    { at: 53, name: 'Segunda parte' },
  ])
})

test('lista de capítulos para pegar en la descripción', () => {
  assert.equal(chapterList(chaptersFor(markers, 0, 4000)), '0:00 Inicio\n0:12 Primera\n1:05 Segunda parte\n1:01:40 Final')
})

test('la cola se guarda con rutas y se lee de vuelta', () => {
  const clip = { media: 'm1', from: 0, to: 1, volume: 1 }
  const job: ExportJob = {
    picture: [
      { ...clip, media: '' },
      { ...clip, layers: [{ media: 'm2', from: 0, box: [] }, { media: '', title: '0', from: 0, box: [] }] },
    ],
    settings: { name: 'uno' } as ExportJob['settings'],
    mix: { main: [clip], extra: [{ ...clip, media: 'm2', at: 2 }] },
    titles: [{ title: styled('title', 'Hola') }],
    drawn: { width: 640, height: 360 },
    fps: 30,
    chapters: [],
  }
  const saved = withPaths(job, (id) => `C:\\videos\\${id}.mp4`)
  assert.equal(saved.picture[0].media, '')
  assert.deepEqual(
    saved.picture[1].layers!.map((l) => l.media),
    ['C:\\videos\\m2.mp4', ''],
  )
  assert.equal(saved.mix!.extra[0].media, 'C:\\videos\\m2.mp4')
  assert.equal(job.mix!.extra[0].media, 'm2')
  assert.deepEqual(parseQueue(JSON.stringify([{ id: 1, name: 'uno.mp4', job: saved }, { name: 'roto' }]))[0].job, saved)
  assert.equal(parseQueue(JSON.stringify([{ name: 'roto' }])).length, 0)
  assert.deepEqual(parseQueue('{'), [])
})

test('la letra elegida de un título se guarda con el proyecto', () => {
  const title = { ...newClip(TITLE, 3), title: { ...styled('title', 'Hola'), font: 'georgia' } }
  const file = serialize([], [title], [], () => undefined)
  assert.equal(restore(file, []).clips[0].title?.font, 'georgia')
})
