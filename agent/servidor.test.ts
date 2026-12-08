import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readNotice } from './servidor.ts'

test('la dirección del servidor para el navegador: se lee lo que deja la aplicación y lo roto no vale', () => {
  const written = '﻿{"direccion":"http://127.0.0.1:5000/?clave=abc","puerto":5000,"pid":42}'
  assert.deepEqual(readNotice(written), { direccion: 'http://127.0.0.1:5000/?clave=abc', puerto: 5000, pid: 42 })
  assert.equal(readNotice('{"direccion":"http://127.0.0.1:5000/"'), null) // a medio escribir
  assert.equal(readNotice('{"direccion":5000,"puerto":"5000","pid":42}'), null)
  assert.equal(readNotice('null'), null)
})
