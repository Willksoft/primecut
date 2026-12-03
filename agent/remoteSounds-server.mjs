/**
 * Servidor HTTP de prueba para `remoteSounds.test.ts`. Va en un proceso aparte porque la descarga
 * usa curl de forma síncrona y, en el mismo proceso, bloquearía al servidor.
 *
 * Escribe el puerto en la primera línea de la salida normal.
 */
import { createServer } from 'node:http'

const BODIES = new Map([
  ['/sfx/efectos/uno.mp3', Buffer.from('uno')],
  ['/sfx/efectos/dos.mp3', Buffer.from('dos')],
  ['/sfx/efectos/boom.mp3', Buffer.from('contenido de prueba')],
  ['/sfx/efectos/otro.mp3', Buffer.from('otro contenido')],
  ['/sfx/efectos/grande.mp3', Buffer.alloc(4096, 7)],
])

const server = createServer((request, response) => {
  const path = new URL(request.url ?? '/', 'http://127.0.0.1').pathname
  const body = BODIES.get(path)
  if (!body) {
    response.statusCode = 404
    response.end('no')
    return
  }
  response.setHeader('content-length', String(body.length))
  response.end(body)
})

server.listen(0, '127.0.0.1', () => {
  const address = server.address()
  if (address && typeof address !== 'string') process.stdout.write(`${address.port}\n`)
})

const stop = () => server.close(() => process.exit(0))
process.on('SIGTERM', stop)
process.on('SIGINT', stop)
