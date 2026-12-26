/**
 * Un Google de mentira para la autoprueba «nube»: entrar (con PKCE), Drive y permisos, en la memoria de este proceso.
 * Hace a propósito lo que Google hace de verdad y suele romper: pide calma una vez, caduca un pase, corta la subida a
 * trozos y no enseña un archivo ajeno (los que empiezan por «oculto») hasta que se elige en su selector. También hace de
 * cliente: comenta el video en cuanto se le deja y aprueba la segunda versión.
 *   node tests/google-simulado.mjs [puerto]   y la aplicación con PRIMECUT_GOOGLE_URL=http://127.0.0.1:<puerto>
 */
import { createHash, randomBytes } from 'node:crypto'
import { createServer } from 'node:http'

const puerto = Number(process.argv[2] ?? 8791)
const PERMISO = 'https://www.googleapis.com/auth/drive.file'
const id = () => randomBytes(16).toString('hex')

const archivos = new Map()
const codigos = new Map()
const subidas = new Map()
const permisos = new Map()
const comentarios = new Map()
let pases = new Set()
let calma = true
let caduca = true
const persona = { displayName: 'Prueba', emailAddress: 'prueba@ejemplo.test', permissionId: 'prueba-1' }

/** El cliente escribe un poco después de que le llegue, si el enlace le deja comentar. */
const dice = (archivo, content) => {
  if (!permisos.get(archivo)?.some((p) => p.type === 'anyone' && p.role === 'commenter')) return
  comentarios.set(archivo, [...(comentarios.get(archivo) ?? []), { id: id(), content, createdTime: new Date(Date.now() + 1500).toISOString(), author: { displayName: 'Café Luna' } }])
}

const cuerpo = async (peticion) => {
  const trozos = []
  for await (const trozo of peticion) trozos.push(trozo)
  return Buffer.concat(trozos)
}

/** Las dos partes de un «multipart/related»: los datos y el contenido. */
function partes(peticion, datos) {
  const marca = /boundary="?([^";]+)"?/.exec(peticion.headers['content-type'] ?? '')?.[1]
  if (!marca) throw new Error('sin marca de partes')
  const corte = Buffer.from(`--${marca}`)
  const salida = []
  for (let en = datos.indexOf(corte); en >= 0; ) {
    const sigue = datos.indexOf(corte, en + corte.length)
    if (sigue < 0) break
    const parte = datos.subarray(en + corte.length + 2, sigue - 2)
    salida.push(parte.subarray(parte.indexOf('\r\n\r\n') + 4))
    en = sigue
  }
  return { meta: JSON.parse(salida[0].toString() || '{}'), contenido: salida[1] }
}

const crear = (meta, contenido) => {
  const nuevo = { id: id(), name: meta.name, parents: meta.parents ?? [], contenido, visto: !String(meta.name).startsWith('oculto') }
  archivos.set(nuevo.id, nuevo)
  return nuevo
}
const ficha = (a) => ({
  id: a.id,
  name: a.name,
  trashed: false,
  ...(a.contenido ? { md5Checksum: createHash('md5').update(a.contenido).digest('hex'), size: String(a.contenido.length) } : {}),
  capabilities: { canEdit: true, canShare: true },
})

createServer(async (peticion, respuesta) => {
  const url = new URL(peticion.url, `http://127.0.0.1:${puerto}`)
  const json = (codigo, datos, cabeceras = {}) => {
    respuesta.writeHead(codigo, { 'Content-Type': 'application/json', ...cabeceras })
    respuesta.end(datos === null ? '' : JSON.stringify(datos))
  }
  try {
    const metodo = peticion.method
    const datos = await cuerpo(peticion)
    const ruta = url.pathname
    if (ruta === '/listo') return json(200, {})

    if (ruta === '/auth') {
      const q = url.searchParams
      if (q.get('scope') !== PERMISO || q.get('code_challenge_method') !== 'S256' || !q.get('redirect_uri')?.startsWith('http://127.0.0.1:')) return json(400, { error: 'invalid_request' })
      const elegidos = q.get('trigger_onepick') === 'true' ? (q.get('file_ids') ?? '').split(',').filter((f) => archivos.has(f)) : []
      for (const f of elegidos) archivos.get(f).visto = true
      const codigo = id()
      codigos.set(codigo, { reto: q.get('code_challenge'), vuelta: q.get('redirect_uri') })
      const vuelta = new URL(q.get('redirect_uri'))
      vuelta.search = new URLSearchParams({ state: q.get('state'), code: codigo, scope: PERMISO, ...(elegidos.length ? { picked_file_ids: elegidos.join(',') } : {}) }).toString()
      respuesta.writeHead(302, { Location: vuelta.href })
      return respuesta.end()
    }
    if (ruta === '/token') {
      const f = new URLSearchParams(datos.toString())
      if (f.get('grant_type') === 'authorization_code') {
        const dado = codigos.get(f.get('code'))
        codigos.delete(f.get('code'))
        const reto = createHash('sha256').update(f.get('code_verifier') ?? '').digest('base64url')
        if (!dado || dado.reto !== reto || dado.vuelta !== f.get('redirect_uri')) return json(400, { error: 'invalid_grant' })
      } else if (f.get('refresh_token') !== 'renovar') return json(400, { error: 'invalid_grant' })
      const pase = id()
      pases.add(pase)
      return json(200, { access_token: pase, refresh_token: 'renovar', expires_in: 3600, scope: PERMISO, token_type: 'Bearer' })
    }
    if (ruta === '/revoke') return json(200, {})

    // Drive: con un pase bueno, o nada.
    const sesion = /^\/subida\/(\w+)$/.exec(ruta)
    if (!pases.has((peticion.headers.authorization ?? '').replace('Bearer ', ''))) return json(401, { error: { code: 401 } })
    if (caduca && metodo === 'POST') {
      caduca = false
      pases = new Set()
      return json(401, { error: { code: 401 } })
    }
    if (calma && metodo === 'POST') {
      calma = false
      return json(403, { error: { errors: [{ reason: 'userRateLimitExceeded' }] } })
    }

    if (ruta === '/drive/v3/about') return json(200, { user: persona })
    if (ruta === '/drive/v3/files' && metodo === 'POST') {
      const carpeta = crear(JSON.parse(datos.toString()), null)
      permisos.set(carpeta.id, [{ id: persona.permissionId, type: 'user', role: 'owner', displayName: persona.displayName, emailAddress: persona.emailAddress }])
      return json(200, { id: carpeta.id })
    }

    const deQuien = /^\/drive\/v3\/files\/([\w-]+)\/permissions(?:\/([\w-]+))?$/.exec(ruta)
    if (deQuien) {
      const lista = permisos.get(deQuien[1]) ?? (archivos.has(deQuien[1]) ? permisos.set(deQuien[1], []).get(deQuien[1]) : null)
      if (!lista) return json(404, { error: { code: 404 } })
      if (metodo === 'GET') return json(200, { permissions: lista })
      if (metodo === 'POST') {
        const p = JSON.parse(datos.toString())
        if (p.type === 'anyone') {
          lista.push({ id: 'anyoneWithLink', ...p })
          dice(deQuien[1], 'Más grande el logo')
          return json(200, { id: 'anyoneWithLink' })
        }
        lista.push({ id: `p${lista.length}`, type: 'user', role: p.role, displayName: p.emailAddress.split('@')[0], emailAddress: p.emailAddress })
        return json(200, { id: `p${lista.length - 1}` })
      }
      const en = lista.findIndex((p) => p.id === deQuien[2])
      if (en < 0) return json(404, { error: { code: 404 } })
      if (metodo === 'DELETE') {
        lista.splice(en, 1)
        return json(204, null)
      }
      lista[en].role = JSON.parse(datos.toString()).role
      return json(200, { id: lista[en].id })
    }

    const dichos = /^\/drive\/v3\/files\/([\w-]+)\/comments$/.exec(ruta)
    if (dichos) return json(200, { comments: comentarios.get(dichos[1]) ?? [] })

    const uno = /^(\/upload)?\/drive\/v3\/files\/([\w-]+)$/.exec(ruta)
    if (uno) {
      const a = archivos.get(uno[2])
      if (!a?.visto) return json(404, { error: { code: 404 } })
      if (metodo === 'PATCH') {
        if (url.searchParams.get('uploadType') === 'resumable') {
          const clave = id()
          subidas.set(clave, { meta: JSON.parse(datos.toString()), trozos: Buffer.alloc(0), cortada: true, encima: a })
          return json(200, null, { Location: `http://127.0.0.1:${puerto}/subida/${clave}` })
        }
        a.contenido = partes(peticion, datos).contenido
        return json(200, ficha(a))
      }
      if (url.searchParams.get('alt') !== 'media') return json(200, ficha(a))
      respuesta.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': a.contenido.length })
      return respuesta.end(a.contenido)
    }
    if (ruta === '/upload/drive/v3/files' && metodo === 'POST') {
      if (url.searchParams.get('uploadType') === 'multipart') {
        const { meta, contenido } = partes(peticion, datos)
        return json(200, ficha(crear(meta, contenido)))
      }
      const clave = id()
      subidas.set(clave, { meta: JSON.parse(datos.toString()), trozos: Buffer.alloc(0), cortada: false })
      return json(200, null, { Location: `http://127.0.0.1:${puerto}/subida/${clave}` })
    }
    if (sesion && metodo === 'PUT') {
      const s = subidas.get(sesion[1])
      const [, de, total] = /bytes (\d+)-\d+\/(\d+)/.exec(peticion.headers['content-range'])
      if (Number(de) !== s.trozos.length) return json(400, { error: 'trozo fuera de sitio' })
      // La primera vez llega solo la mitad: hay que seguir desde donde dice Drive.
      const llega = s.cortada ? datos : datos.subarray(0, Math.ceil(datos.length / 2))
      s.cortada = true
      s.trozos = Buffer.concat([s.trozos, llega])
      if (s.trozos.length < Number(total)) return json(308, null, { Range: `bytes=0-${s.trozos.length - 1}` })
      if (s.encima) {
        s.encima.contenido = s.trozos
        dice(s.encima.id, 'Aprobado')
        return json(200, { id: s.encima.id })
      }
      return json(200, { id: crear(s.meta, s.trozos).id })
    }
    json(404, { error: { code: 404 } })
  } catch (e) {
    console.error(e)
    json(500, { error: String(e) })
  }
}).listen(puerto, '127.0.0.1', () => console.log(`Google simulado en http://127.0.0.1:${puerto}`))
