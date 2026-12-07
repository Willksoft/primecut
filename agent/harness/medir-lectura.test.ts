import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { grupoDeLlamada, informe, medirRegistro, registrosDe } from './medir-lectura.ts'

const T0 = Date.UTC(2026, 11, 5, 22, 0, 0)
const ev = (s: number, e: Record<string, unknown>): string => JSON.stringify({ en: new Date(T0 + s * 1000).toISOString(), ...e })

// Una sesión pequeña: lee la guía, trabaja (con una consulta de ayuda a la vez), busca en el catálogo y contesta.
const REGISTRO = [
  ev(0, { tipo: 'inicio', proveedor: 'simulado', modelo: 'prueba', herramientas: 18 }),
  ev(0, { tipo: 'encargo', encargo: 'Anuncio de 10 s' }),
  ev(0, { tipo: 'paso', paso: 1, maximo: 40 }),
  ev(2, { tipo: 'tokens', contexto: 7000 }),
  ev(2, { tipo: 'llamada', id: 'a', herramienta: 'primecut_guia', datos: '{"tema":"guia"}' }),
  ev(2, { tipo: 'llamada', id: 'a2', herramienta: 'primecut_mas', datos: '{"orden":"primecut_capas"}' }),
  ev(2.05, { tipo: 'resultado', id: 'a2', ms: 40 }),
  ev(2.1, { tipo: 'resultado', id: 'a', herramienta: 'primecut_guia', ok: true, ms: 100 }),
  ev(2.1, { tipo: 'paso', paso: 2, maximo: 40 }),
  ev(5, { tipo: 'tokens', contexto: 10000 }),
  ev(5, { tipo: 'llamada', id: 'b', herramienta: 'primecut_mas', datos: '{"orden":"primecut_capas"}' }),
  ev(5, { tipo: 'llamada', id: 'c', herramienta: 'primecut_capas', datos: '{"proyecto":"x.primecut"}' }),
  ev(6, { tipo: 'resultado', id: 'b', ms: 50 }),
  ev(6, { tipo: 'resultado', id: 'c', ms: 1000 }),
  ev(6, { tipo: 'paso', paso: 3, maximo: 40 }),
  ev(9, { tipo: 'tokens', contexto: 11000 }),
  ev(9, { tipo: 'llamada', id: 'd', herramienta: 'primecut_catalogo', datos: '{"que":"fotos","buscar":"mar"}' }),
  ev(9.5, { tipo: 'resultado', id: 'd', ms: 500 }),
  ev(9.5, { tipo: 'paso', paso: 4, maximo: 40 }),
  ev(12, { tipo: 'tokens', contexto: 12500 }),
  ev(12.5, { tipo: 'fin', resumen: {} }),
  '{"en":"2026-12-05T22:00:13', // cortada: se ignora
].join('\n')

test('la puerta lee la ayuda salvo cuando ejecuta otra orden', () => {
  assert.equal(grupoDeLlamada('primecut_mas', '{}'), 'ayuda')
  assert.equal(grupoDeLlamada('primecut_mas', '{"orden":"primecut_color","detalle":true,"datos":{}}'), 'ayuda')
  assert.equal(grupoDeLlamada('primecut_mas', '{"orden":"primecut_plantillas","datos":{}}'), 'catalogo')
  assert.equal(grupoDeLlamada('primecut_mas', '{"orden":"primecut_desde_plantilla","datos":{"plantilla":"tpl"}}'), undefined)
  assert.equal(grupoDeLlamada('primecut_mas', 'no es json'), 'ayuda')
  assert.equal(grupoDeLlamada('primecut_guia', '{"tema":"recrear"}'), 'guias')
  assert.equal(grupoDeLlamada('primecut_capas', '{}'), undefined)
})

test('mide el arranque, la lectura antes de trabajar y los pasos que solo leen', () => {
  const m = medirRegistro(REGISTRO, 'sesion')
  assert.ok(m)
  assert.equal(m.segundos, 12.5)
  assert.equal(m.pasos, 4)
  assert.equal(m.contextoInicial, 7000)
  assert.equal(m.primeraRespuesta, 2)
  assert.equal(m.hastaTrabajar, 5)
  assert.equal(m.primeraOrden, 'capas')
  assert.equal(m.pasosAlEmpezar, 1)
  assert.deepEqual(m.leidoAlEmpezar, ['guia:guia', 'ayuda:capas'])
  assert.equal(m.contextoAlTrabajar, 10000)
  // Solo leen el paso 1 (2,1 s) y el 3 (3,5 s); el 2 trabaja aunque también consulte la ayuda.
  assert.deepEqual(m.soloLeer, { pasos: 2, segundos: 5.6, ordenes: 0.6, porcentaje: 45, tokens: 4500 })
  assert.deepEqual(m.lecturas, { guias: 1, ayuda: 2, catalogo: 1 })
  const texto = informe(m)
  assert.match(texto, /primera orden de trabajo a los 5 s \(capas\) tras 1 paso leyendo: guia:guia, ayuda:capas;/)
  assert.match(texto, /2 pasos solo de leer, 5,6 s \(45 %/)
})

test('una sesión que no llegó a hablar con el modelo no se mide; una que solo lee no tiene primera orden', () => {
  assert.equal(medirRegistro([ev(0, { tipo: 'inicio', modelo: 'prueba' }), ev(0, { tipo: 'paso', paso: 1 })].join('\n')), undefined)
  const leyendo = medirRegistro(REGISTRO.split('\n').slice(0, 8).join('\n'))
  assert.ok(leyendo)
  assert.equal(leyendo.hastaTrabajar, undefined)
  assert.match(informe(leyendo), /no llegó a trabajar/)
})

test('encuentra los registros de una sesión, de una carpeta de sesiones o uno suelto', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'medir-lectura-'))
  try {
    for (const sesion of ['b-segunda', 'a-primera']) {
      mkdirSync(join(raiz, sesion, 'harness'), { recursive: true })
      writeFileSync(join(raiz, sesion, 'harness', 'registro.jsonl'), REGISTRO)
    }
    mkdirSync(join(raiz, 'sin-registro'))
    const suelto = join(raiz, 'a-primera', 'harness', 'registro.jsonl')
    assert.deepEqual(registrosDe([raiz]), [suelto, join(raiz, 'b-segunda', 'harness', 'registro.jsonl')])
    assert.deepEqual(registrosDe([join(raiz, 'a-primera')]), [suelto])
    assert.deepEqual(registrosDe([suelto]), [suelto])
    assert.throws(() => registrosDe([join(raiz, 'no-existe')]), /No existe/)
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
})
