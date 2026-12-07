/** Pruebas del aviso de texto que no se lee sobre su fondo. */
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { contraste, tandas } from './lectura.ts'
import { renderer } from './render.ts'
import { review } from './review.ts'
import { call } from './tools.ts'

const liso = (color: number[], pixeles = 100) => Uint8Array.from({ length: pixeles * 3 }, (_, i) => color[i % 3])

test('el contraste se mide en los píxeles que cambian al poner el texto', () => {
  const blanco = liso([255, 255, 255])
  const conNegro = Uint8Array.from(blanco)
  conNegro.fill(0, 0, 90)
  assert.ok(Math.abs(contraste(conNegro, blanco) - 21) < 0.1)
  const conGrisClaro = Uint8Array.from(blanco)
  conGrisClaro.fill(230, 0, 90)
  assert.ok(contraste(conGrisClaro, blanco) < 1.4)
  // Si nada cambia, el texto no se ve.
  assert.equal(contraste(blanco, blanco), 1)
})

test('solo se quitan a la vez los textos que no coinciden donde se miran', () => {
  const t = (capa: number, desde: number, hasta: number) => ({ capa, desde, hasta, segundos: [desde + 1] })
  const grupos = tandas([t(1, 0, 3), t(2, 3, 6), t(3, 0, 6)])
  assert.deepEqual(grupos.map((g) => g.map((x) => x.capa)), [[1, 2], [3]])
})

const raiz = mkdtempSync(join(tmpdir(), 'primecut-lectura-prueba-'))
after(() => rmSync(raiz, { recursive: true, force: true }))

/** ¿Están la aplicación (pinta cuadros sin ventana) y FFmpeg? */
function hayAplicacion(): boolean {
  try {
    renderer()
    return true
  } catch {
    // Sin la aplicación compilada no se pueden pintar cuadros: la prueba se salta.
    return false
  }
}

test('la revisión avisa del texto claro sobre fondo claro y deja pasar el que se lee', { timeout: 200_000 }, (t) => {
  if (!hayAplicacion()) return t.skip('sin la aplicación compilada')
  const proyecto = join(raiz, 'lectura.primecut')
  call('primecut_nuevo', { proyecto, nombre: 'Lectura', formato: '9:16', segundos: 4 })
  call('primecut_capas', {
    proyecto,
    capas: [
      { tipo: 'forma', nombre: 'Fondo', en: 0, hasta: 4, forma: 'rect', ancho: 1, alto: 1, x: 0.5, y: 0.5, color: '#f4f1ea' },
      { tipo: 'texto', nombre: 'Se lee', en: 0, hasta: 4, texto: 'Texto oscuro', x: 0.5, y: 0.35, letra: 0.06, color: '#16161a' },
      { tipo: 'texto', nombre: 'No se lee', en: 0, hasta: 4, texto: 'Texto muy claro', x: 0.5, y: 0.65, letra: 0.06, color: '#e9e6df' },
    ],
  })
  const deLectura = (como?: { lectura: boolean }) => review(proyecto, como).hallazgos.filter((h) => /sobre lo que tiene detrás|No se ve el texto/.test(h.que))
  assert.deepEqual(deLectura().map((h) => [h.nivel, h.nombreDeCapa]), [['aviso', 'No se lee']])
  assert.deepEqual(deLectura({ lectura: false }), [])
})
