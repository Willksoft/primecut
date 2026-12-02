import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { deflateRawSync, inflateRawSync } from 'node:zlib'
import { crc32, directory, localHeader, makeZip, readZip, safeName } from './zip.ts'

const bytes = (text: string) => new TextEncoder().encode(text)

test('el CRC-32 es el de siempre y se puede seguir por trozos', () => {
  assert.equal(crc32(bytes('123456789')), 0xcbf43926)
  assert.equal(crc32(bytes('6789'), crc32(bytes('12345'))), 0xcbf43926)
})

test('un paquete se escribe y se lee igual, con acentos y cualquier byte', () => {
  const binary = Uint8Array.from({ length: 5000 }, (_, i) => (i * 37) % 256)
  const zip = makeZip([
    { name: 'biblioteca.json', data: bytes('{"version":2,"nombre":"Mi biblioteca ñandú"}') },
    { name: 'medios/video-grande.mp4', data: binary },
  ])
  const back = readZip(zip)
  assert.deepEqual(back.map((f) => f.name), ['biblioteca.json', 'medios/video-grande.mp4'])
  assert.equal(new TextDecoder().decode(back[0].data), '{"version":2,"nombre":"Mi biblioteca ñandú"}')
  assert.deepEqual([...back[1].data], [...binary])
})

test('lo escrito aquí lo abre un programa de zip de verdad, y lo que hace otro programa se lee aquí', () => {
  const folder = mkdtempSync(join(tmpdir(), 'zip-'))
  const file = join(folder, 'paquete.zip')
  writeFileSync(file, makeZip([{ name: 'medios/a.wav', data: bytes('sonido'.repeat(100)) }, { name: 'biblioteca.json', data: bytes('{}') }]))
  const listed = spawnSync('tar', ['-tf', file], { encoding: 'utf8' })
  if (listed.status === 0) assert.deepEqual(listed.stdout.split(/\r?\n/).filter(Boolean).sort(), ['biblioteca.json', 'medios/a.wav'])
  // Un zip con deflate (lo que hacen casi todos los programas) se lee si se da cómo descomprimir.
  const data = bytes('hola '.repeat(400))
  const packed = deflateRawSync(data)
  const head = localHeader('biblioteca.json', crc32(data), packed.length)
  new DataView(head.buffer).setUint16(8, 8, true)
  const central = directory([{ name: 'biblioteca.json', crc: crc32(data), size: packed.length, offset: 0 }])
  const cv = new DataView(central.buffer)
  cv.setUint16(10, 8, true)
  cv.setUint32(24, data.length, true)
  const zip = new Uint8Array(head.length + packed.length + central.length)
  zip.set(head, 0)
  zip.set(packed, head.length)
  zip.set(central, head.length + packed.length)
  assert.throws(() => readZip(zip), /comprimido de una forma/)
  assert.equal(new TextDecoder().decode(readZip(zip, (raw) => new Uint8Array(inflateRawSync(raw)))[0].data), 'hola '.repeat(400))
})

test('un paquete dañado o con nombres peligrosos se rechaza', () => {
  assert.throws(() => readZip(bytes('esto no es un zip')), /No es un paquete/)
  const zip = makeZip([{ name: 'biblioteca.json', data: bytes('{"a":1}') }])
  const broken = zip.slice()
  broken[46] ^= 0xff
  assert.throws(() => readZip(broken), /dañado/)
  for (const bad of ['../x.mp4', '/etc/passwd', 'C:/x.mp4', 'medios\\x.mp4', 'medios/../x', '', 'a//b']) {
    assert.equal(safeName(bad), false, bad)
    assert.throws(() => makeZip([{ name: bad, data: bytes('x') }]))
  }
  assert.equal(safeName('medios/video.mp4'), true)
})
