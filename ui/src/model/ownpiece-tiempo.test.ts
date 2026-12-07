import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dibujarPieza, LienzoFalso, probarPieza } from './ownpiece.ts'
import { clavesDeTexto, valorEnTiempo } from './ownpiece-tiempo.ts'

test('las claves «segundo:valor» se leen en orden, con varias columnas, y lo que no se entiende se salta', () => {
  assert.deepEqual(clavesDeTexto('2:1 0:-0.3;\n1.5:0.5:4, nada 3: x:2'), [[0, -0.3], [1.5, 0.5, 4], [2, 1]])
  assert.deepEqual(clavesDeTexto(''), [])
})

test('el valor en el tiempo: en línea recta, quieto o suave, con los extremos y los saltos', () => {
  const claves = clavesDeTexto('0:0 2:10 2:20 4:30:7')
  assert.equal(valorEnTiempo(claves, -1), 0)
  assert.equal(valorEnTiempo(claves, 1), 5)
  // Dos claves en el mismo segundo: un salto. Antes, la recta hacia la primera; justo en él y después, la segunda.
  assert.ok(Math.abs(valorEnTiempo(claves, 1.999) - 9.995) < 1e-9)
  assert.equal(valorEnTiempo(claves, 2), 20)
  assert.equal(valorEnTiempo(claves, 3), 25)
  assert.equal(valorEnTiempo(claves, 9), 30)
  assert.equal(valorEnTiempo(claves, 1, 1, 0, 'mantener'), 0)
  assert.equal(valorEnTiempo(claves, 0.5, 1, 0, 'suave'), 10 * 0.25 * 0.25 * (3 - 2 * 0.25))
  // Otra columna: solo cuentan las claves que la tienen; sin ninguna, el valor de reserva.
  assert.equal(valorEnTiempo(claves, 1, 2), 7)
  assert.equal(valorEnTiempo(claves, 1, 3, 0.5), 0.5)
})

/** Un lienzo que apunta la x de cada rectángulo que se rellena. */
class Apunta extends LienzoFalso {
  xs: number[] = []
  fillRect(x?: number): void {
    if (typeof x === 'number') this.xs.push(x)
  }
}

const pinta = (codigo: string, segundos: number) => {
  const lienzo = new Apunta()
  const r = dibujarPieza({ codigo, lienzo, ancho: 1000, alto: 1000, segundos, duracion: 4, escala: 1 })
  assert.equal(r.ok, true, r.error?.mensaje)
  return lienzo.xs
}

test('el guion lee una animación entera de un ajuste de texto con enTiempo', () => {
  const codigo = `
    const recorrido = ajusteTexto('Recorrido en el tiempo', '0:100 2:300')
    g.fillRect(enTiempo(recorrido, t), 0, 10, 10)
    g.fillRect(enTiempo([[0, 0], [2, 50]], t, 1, 0, 'mantener'), 0, 10, 10)
    g.fillRect(enTiempo('', t, 1, 42), 0, 10, 10)
  `
  assert.deepEqual(pinta(codigo, 1), [200, 0, 42])
  assert.deepEqual(pinta(codigo, 3), [300, 50, 42])
  const r = probarPieza(codigo, { ancho: 1000, alto: 1000 })
  assert.equal(r.ok, true, r.error?.mensaje)
  assert.deepEqual(r.ajustes.map((a) => a.nombre), ['Recorrido en el tiempo'])
  // Una curva que no existe o una lista que no lo es: error claro, con su línea.
  const mala = probarPieza("enTiempo('0:1', t, 1, 0, 'rebote')", {})
  assert.equal(mala.ok, false)
  assert.match(mala.error?.mensaje ?? '', /lineal, mantener, suave/)
  assert.match(probarPieza('enTiempo(5, t)', {}).error?.mensaje ?? '', /segundo:valor/)
  // Una pieza vieja que trae su propio enTiempo sigue funcionando: el suyo manda.
  assert.deepEqual(pinta('function enTiempo(s) { return 7 }\ng.fillRect(enTiempo(t), 0, 1, 1)', 1), [7])
})
