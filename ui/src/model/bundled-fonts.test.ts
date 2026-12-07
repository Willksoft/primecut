import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { BUNDLED_FONTS, bundledFont } from './bundled-fonts.ts'
import { loadReady, READY } from './ready.ts'
import { parseOwnFont } from './title.ts'

await loadReady()
const PUBLICO = fileURLToPath(new URL('../../public/letras/', import.meta.url))

test('cada letra incluida tiene su archivo, con el id de su contenido, y un peso de los de las capas', () => {
  for (const font of BUNDLED_FONTS) {
    const ruta = join(PUBLICO, `${font.id}.woff2`)
    assert.ok(existsSync(ruta), `falta public/letras/${font.id}.woff2 (${font.name})`)
    const bytes = readFileSync(ruta)
    assert.equal(bytes.subarray(0, 4).toString('latin1'), 'wOF2', font.name)
    // El mismo id que da «biblioteca importarLetra»: la incluida y la importada son la misma letra.
    assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0, 16), font.id, font.name)
    assert.ok(Number.isInteger(font.weight) && font.weight % 100 === 0 && font.weight >= 100 && font.weight <= 900, font.name)
    assert.ok(font.origen.length > 20, `${font.name}: di de dónde sale y su licencia`)
  }
  assert.equal(new Set(BUNDLED_FONTS.map((f) => f.id)).size, BUNDLED_FONTS.length, 'cada letra una vez')
})

test('las letras propias de los proyectos listos vienen con la aplicación (no dependen de la biblioteca de nadie)', () => {
  for (const ready of READY) {
    const usadas = JSON.stringify(ready.plan([]).items).match(/own:[^"\\]+/g) ?? []
    for (const value of usadas) {
      const own = parseOwnFont(value)
      assert.ok(own, `${ready.id}: ${value}`)
      const incluida = bundledFont(own.id)
      assert.ok(incluida, `${ready.id}: la letra «${own.name}» no está incluida (node tools/letras/incluir-letra.mjs)`)
      assert.equal(own.weight, incluida.weight, `${ready.id}: «${own.name}» con el peso con que se incluyó`)
    }
  }
})
