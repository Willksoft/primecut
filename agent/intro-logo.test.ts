import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import * as core from './core.ts'
import { call } from './tools.ts'
import { elegirEstilo, ESTILOS_INTRO, recientes } from './tools-intro.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-intro-'))
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))
// Las últimas intros se recuerdan en la carpeta de proyectos: la de la prueba.
process.env.PRIMECUT_PROJECTS = folder

interface Hecha {
  capa: number
  pieza: string
  estilo: string
  acabado: string
  nota: string
}

test('intro de logo: el estilo pedido, con o sin «li-» y sin tildes; uno que no exista se dice con la lista', () => {
  assert.equal(elegirEstilo('Píldoras', [], 0), 'pildoras')
  assert.equal(elegirEstilo('li-glitch', [], 0), 'glitch')
  assert.throws(() => elegirEstilo('fuego', [], 0), /circulos, confeti/)
  // Sin pedirlo, nunca uno de los seis últimos usados.
  const usados = ESTILOS_INTRO.slice(0, 6).map((e) => e.estilo)
  for (let semilla = 0; semilla < 30; semilla++) assert.ok(!usados.includes(elegirEstilo(undefined, usados, semilla)))
})

test('intro de logo: monta la pieza con logo, nombre, lema y acabado, y no repite estilo en las siguientes', () => {
  const proyecto = join(folder, 'intro.primecut')
  const logo = join(folder, 'logo.svg')
  writeFileSync(logo, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="#d81b3c"/></svg>')
  call('primecut_nuevo', { proyecto, formato: '16:9', segundos: 6 })
  const hecha = call('primecut_intro_logo', { proyecto, estilo: 'confeti', logo, nombre: 'Café Oliva', lema: 'Tostado cada mañana', acabado: 'color', colores: ['#f6d77a', '#0b0a08', '#ffffff'], sonido: false }) as unknown as Hecha
  assert.equal(hecha.pieza, 'li-confeti')
  assert.equal(hecha.acabado, 'color')
  assert.match(hecha.nota, /primecut_ver_cuadros/)
  const pieza = core.load(proyecto).items.find((i) => i.title?.graphic?.kind === 'li-confeti')!
  const g = pieza.title!.graphic!
  assert.equal(g.logo, logo)
  assert.equal(g.style, 'color')
  assert.deepEqual(g.colors, ['#f6d77a', '#0b0a08', '#ffffff'])
  assert.equal(pieza.title!.text, 'Café Oliva')
  assert.equal(g.second, 'Tostado cada mañana')
  assert.equal(recientes()[0], 'confeti')
  // Sin estilo, las siguientes no repiten ninguno de los ya usados.
  const vistos = new Set(['confeti'])
  for (let i = 0; i < 4; i++) {
    const otra = call('primecut_intro_logo', { proyecto, en: 6 + i * 5, sonido: false }) as unknown as Hecha
    assert.ok(!vistos.has(otra.estilo), `${otra.estilo} repetido`)
    vistos.add(otra.estilo)
  }
  assert.throws(() => call('primecut_intro_logo', { proyecto, acabado: 'plata' }), /acabado/)
})

test('intro de logo: sin «colores», con logo, toma los del logo; primecut_logo lo reemplaza en todas y también puede tomarlos', () => {
  const proyecto = join(folder, 'colores.primecut')
  const rojo = join(folder, 'rojo.svg')
  const verde = join(folder, 'verde.svg')
  writeFileSync(rojo, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="#d81b3c"/></svg>')
  writeFileSync(verde, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#1eb45a"/></svg>')
  call('primecut_nuevo', { proyecto, formato: '16:9', segundos: 6 })
  const hecha = call('primecut_intro_logo', { proyecto, estilo: 'pildoras', logo: rojo, sonido: false }) as unknown as Hecha & { colores: string[] }
  assert.equal(hecha.colores[0], '#d81b3c')
  const sinColores = call('primecut_intro_logo', { proyecto, estilo: 'marco', logo: rojo, coloresDelLogo: false, en: 6, sonido: false }) as unknown as Hecha & { colores: string[] }
  assert.notEqual(sinColores.colores[0], '#d81b3c')
  // Reemplazar el logo de todas: con sus colores, el acento pasa al verde.
  call('primecut_logo', { proyecto, logo: verde, coloresDelLogo: true })
  const intros = core.load(proyecto).items.filter((i) => i.title?.graphic?.kind.startsWith('li-'))
  assert.equal(intros.length, 2)
  for (const i of intros) {
    assert.equal(i.title!.graphic!.logo, verde)
    assert.equal(i.title!.graphic!.colors?.[0], '#1eb45a')
  }
})
