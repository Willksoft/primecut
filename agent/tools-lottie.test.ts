import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import * as core from './core.ts'
import { call } from './tools.ts'
import { makeZip } from '../ui/src/model/zip.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-lottie-'))
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))

let count = 0
function project(): string {
  const file = join(folder, `lottie-${++count}.primecut`)
  core.newProject(file, { format: '16:9', seconds: 4 })
  call('primecut_capas', {
    proyecto: file,
    capas: [
      { tipo: 'forma', nombre: 'Caja', forma: 'rect', ancho: 0.3, alto: 0.2, x: 0.3, y: 0.4, color: '#ff3355', en: 0, hasta: 3, claves: [{ en: 0, x: -0.1, opacidad: 0.4 }, { en: 2, x: 0.2, escala: 1.3, giro: 20, opacidad: 1 }] },
      { tipo: 'texto', nombre: 'Hola', texto: 'Hola', en: 0.5, hasta: 3, x: 0.6, y: 0.3, escala: 0.08 },
    ],
  })
  return file
}

test('exporta el proyecto y lo vuelve a importar como capas editables', () => {
  const file = project()
  const out = join(folder, 'salida.json')
  const result = call('primecut_lottie', { orden: 'exportar', proyecto: file, archivo: out, fps: 30 }) as { archivo: string; capas: number; noViaja?: string[] }
  assert.ok(existsSync(result.archivo))
  assert.ok(result.capas >= 2)
  const json = JSON.parse(readFileSync(result.archivo, 'utf8')) as { layers: unknown[]; fr: number; op: number }
  assert.equal(json.fr, 30)
  assert.equal(json.layers.length, result.capas)
  const target = join(folder, 'destino.primecut')
  core.newProject(target, { format: '16:9', seconds: 4 })
  const back = call('primecut_lottie', { orden: 'importar', proyecto: target, archivo: out }) as { capas: number; segundos: number; avisos?: string[] }
  assert.equal(back.capas, result.capas)
  assert.ok(back.segundos >= 2.5)
  const saved = core.load(target)
  assert.ok(saved.items.some((item) => item.name === 'Caja'))
  assert.ok(saved.items.some((item) => item.title?.text === 'Hola'))
})

test('exporta solo las capas pedidas', () => {
  const file = project()
  const out = join(folder, 'solo.json')
  const result = call('primecut_lottie', { orden: 'exportar', proyecto: file, archivo: out, capas: ['Caja'] }) as { capas: number }
  assert.equal(result.capas, 1)
  const json = JSON.parse(readFileSync(out, 'utf8')) as { layers: { nm: string }[] }
  assert.equal(json.layers[0].nm, 'Caja')
})

test('importa un Lottie de After Effects con precomposición, padre e imagen', () => {
  const png = core.blackPng(2, 2).toString('base64')
  const json = {
    v: '5.7.4', fr: 30, ip: 0, op: 60, w: 400, h: 200,
    assets: [
      { id: 'comp_0', layers: [{ ty: 4, ind: 1, nm: 'Dentro', ip: 0, op: 60, ks: { p: { a: 0, k: [200, 100] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } }, shapes: [{ ty: 'gr', it: [{ ty: 'rc', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [60, 40] } }, { ty: 'fl', c: { a: 0, k: [0, 1, 0, 1] }, o: { a: 0, k: 100 } }] }] }] },
      { id: 'image_0', w: 2, h: 2, p: `data:image/png;base64,${png}`, e: 1 },
    ],
    layers: [
      { ty: 3, ind: 1, nm: 'Padre', ip: 0, op: 60, ks: { p: { a: 1, k: [{ t: 0, s: [100, 50] }, { t: 60, s: [300, 50] }] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } } },
      { ty: 4, ind: 2, nm: 'Hija', parent: 1, ip: 0, op: 60, ks: { p: { a: 0, k: [0, 20] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } }, shapes: [{ ty: 'gr', it: [{ ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [30, 30] } }, { ty: 'fl', c: { a: 0, k: [1, 0, 0, 1] }, o: { a: 0, k: 100 } }] }] },
      { ty: 2, ind: 3, nm: 'Foto', ip: 0, op: 60, refId: 'image_0', ks: { p: { a: 0, k: [360, 160] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } } },
      { ty: 0, ind: 4, nm: 'Precomp', ip: 0, op: 60, refId: 'comp_0', ks: { p: { a: 0, k: [200, 100] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } } },
    ],
  }
  const source = join(folder, 'after.json')
  writeFileSync(source, JSON.stringify(json))
  const target = join(folder, 'after.primecut')
  core.newProject(target, { format: '16:9', seconds: 4 })
  const result = call('primecut_lottie', { orden: 'importar', proyecto: target, archivo: source }) as { capas: number; imagenes: number; avisos?: string[] }
  assert.ok(result.capas >= 4)
  assert.equal(result.imagenes, 1)
  assert.ok(result.avisos?.some((warning) => /emparentado/i.test(warning)))
  const saved = core.load(target)
  const photo = saved.items.find((item) => item.title?.shape?.photo)!
  assert.ok(photo)
  assert.ok(existsSync(photo.title!.shape!.photo!))
  assert.ok(saved.items.some((item) => item.inner))
  const round = join(folder, 'after-vuelta.json')
  const again = call('primecut_lottie', { orden: 'exportar', proyecto: target, archivo: round }) as { imagenes: number; noViaja?: string[] }
  assert.ok(again.imagenes >= 1, JSON.stringify(again))
})

test('lee un .lottie (zip) y avisa de lo que no viaja al exportar', () => {
  const json = {
    v: '5.7.4', fr: 24, ip: 0, op: 24, w: 100, h: 100,
    layers: [{ ty: 4, ind: 1, nm: 'Cuadro', ip: 0, op: 24, ks: { p: { a: 0, k: [50, 50] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } }, shapes: [{ ty: 'gr', it: [{ ty: 'rc', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [40, 40] } }, { ty: 'fl', c: { a: 0, k: [0, 0, 1, 1] }, o: { a: 0, k: 100 } }] }] }],
  }
  const zip = join(folder, 'paquete.lottie')
  writeFileSync(zip, makeZip([{ name: 'animations/anim.json', data: new TextEncoder().encode(JSON.stringify(json)) }]))
  const target = join(folder, 'zip.primecut')
  core.newProject(target, { format: '16:9', seconds: 3 })
  const result = call('primecut_lottie', { orden: 'importar', proyecto: target, archivo: zip }) as { capas: number }
  assert.equal(result.capas, 1)
  call('primecut_capas', { proyecto: target, capas: [{ tipo: 'pieza', pieza: 'nt-stack', texto: 'Aviso', en: 0, hasta: 2 }] })
  const out = join(folder, 'con-pieza.json')
  const warned = call('primecut_lottie', { orden: 'exportar', proyecto: target, archivo: out }) as { noViaja?: string[] }
  assert.ok(warned.noViaja?.some((warning) => /pieza/i.test(warning)))
})
