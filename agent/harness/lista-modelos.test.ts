/** La lista de modelos al pegar una clave (lista-modelos.ts), contra un servidor local: sin red ni claves de verdad. */
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import test from 'node:test'
import { catalogo, juntar, leerRespuesta, listarModelos } from './lista-modelos.ts'

const CLAVE = 'clave-de-prueba-abcdef123456'

async function servidor(responder: (auth: string | undefined) => { status: number; cuerpo: unknown }) {
  const s = createServer((req, res) => {
    const { status, cuerpo } = responder(req.headers.authorization)
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(cuerpo))
  })
  await new Promise<void>((listo) => s.listen(0, '127.0.0.1', listo))
  return { url: `http://127.0.0.1:${(s.address() as AddressInfo).port}/v1`, cerrar: () => new Promise<void>((listo) => s.close(() => listo())) }
}

test('con la clave pegada, la lista es la que da el proveedor, con el nombre del catálogo', async () => {
  const s = await servidor((auth) =>
    auth === `Bearer ${CLAVE}`
      ? { status: 200, cuerpo: { data: [{ id: 'deepseek-v4.1-flash' }, { id: 'modelo-nuevo-x2' }, { id: 'text-embedding-3' }, { id: 'deepseek-v4.1-flash' }] } }
      : { status: 401, cuerpo: {} },
  )
  try {
    const lista = await listarModelos('opencode-go', { url: s.url, entorno: { OPENCODE_API_KEY: CLAVE } })
    assert.equal(lista.enVivo, true)
    assert.deepEqual(
      lista.modelos.map((m) => m.id),
      ['deepseek-v4.1-flash', 'modelo-nuevo-x2'],
    )
    assert.ok(lista.modelos[0].nombre?.startsWith('DeepSeek'), 'el nombre sale del catálogo')
    assert.equal(lista.modelos[0].imagenes, true)
    assert.ok(!JSON.stringify(lista).includes(CLAVE), 'la clave no sale en la lista')
  } finally {
    await s.cerrar()
  }
})

test('si el proveedor no acepta la clave, lo dice y deja el catálogo', async () => {
  const s = await servidor(() => ({ status: 401, cuerpo: { error: 'no' } }))
  try {
    const lista = await listarModelos('opencode-go', { url: s.url, entorno: { OPENCODE_API_KEY: CLAVE } })
    assert.equal(lista.enVivo, false)
    assert.match(lista.aviso ?? '', /no aceptó la clave/)
    assert.ok(lista.modelos.length > 5)
  } finally {
    await s.cerrar()
  }
})

test('sin clave o sin respuesta, el catálogo (y el simulado, su guion)', async () => {
  const sinClave = await listarModelos('deepseek', { entorno: {} })
  assert.equal(sinClave.enVivo, false)
  assert.deepEqual(sinClave.modelos, catalogo('deepseek'))
  const caido = await listarModelos('deepseek', { url: 'http://127.0.0.1:9/v1', entorno: { DEEPSEEK_API_KEY: CLAVE }, msMax: 2000 })
  assert.equal(caido.enVivo, false)
  assert.ok(caido.aviso && !caido.aviso.includes(CLAVE))
  assert.deepEqual((await listarModelos('simulado')).modelos.map((m) => m.id), ['guion'])
})

test('lee la forma de Google y la de OpenRouter (con lo que ve)', () => {
  const google = leerRespuesta(
    {
      models: [
        { name: 'models/gemini-3-pro', displayName: 'Gemini 3 Pro', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/text-embedding-004', supportedGenerationMethods: ['embedContent'] },
      ],
    },
    'google',
  )
  assert.deepEqual(google, [{ id: 'gemini-3-pro', nombre: 'Gemini 3 Pro' }])
  const router = leerRespuesta({ data: [{ id: 'qwen/qwen4-max', name: 'Qwen: Qwen4 Max', architecture: { input_modalities: ['text'] } }] }, 'openai')
  assert.deepEqual(router, [{ id: 'qwen/qwen4-max', nombre: 'Qwen: Qwen4 Max', imagenes: false }])
  assert.deepEqual(juntar([{ id: 'whisper-1' }, { id: 'gpt-x' }], []), [{ id: 'gpt-x' }])
})
