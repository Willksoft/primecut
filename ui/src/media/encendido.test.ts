import assert from 'node:assert/strict'
import { test } from 'node:test'
import { encendido } from './encendido.ts'

const pintor = (apagado: boolean) => ({ gl: { isContextLost: () => apagado } })

test('un pintor encendido se conserva y uno apagado o que falta se rehace', () => {
  const vivo = pintor(false)
  const otro = pintor(false)
  assert.equal(encendido(vivo, () => otro), vivo)
  assert.equal(encendido(pintor(true), () => otro), otro)
  assert.equal(encendido(null, () => otro), otro)
  assert.equal(encendido(undefined, () => otro), otro)
})
