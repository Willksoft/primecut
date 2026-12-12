/**
 * Junta los tutoriales en video para la web: los textos (tools/tutoriales/<slug>.textos.json) y lo que dejó la
 * grabación (public/media/tutoriales/<slug>.json, con la duración y el segundo de cada capítulo). Corre antes de dev y
 * de build y escribe contenido/tutoriales/generado/tutoriales.json. Un tutorial sin video o sin textos no sale.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const TEXTOS = path.resolve(WEB, '../tools/tutoriales')
const MEDIOS = path.join(WEB, 'public/media/tutoriales')
const SALIDA = path.join(WEB, 'contenido/tutoriales/generado')

/** El orden de la web: de lo primero que se hace a lo último. Los que no estén aquí van al final. */
const ORDEN = [
  'primer-video',
  'usar-una-plantilla',
  'texto-animado',
  'piezas-animadas',
  'transiciones',
  'animar-entrada-y-salida',
  'efectos-de-video',
  'color-y-luts',
  'velocidad-y-camara-lenta',
  'video-encima',
  'formas-y-cristal',
  'camara-3d',
  'plugin-contador',
  'notificaciones-animadas',
  'volumen-y-fundidos',
  'formato-vertical',
  'exportar',
]

/** Tutoriales que se graban pero no se enseñan en la web: la web presenta motion graphics, no cortar. */
const OCULTOS = ['cortar-y-recortar']

const leerJson = (archivo) => JSON.parse(readFileSync(archivo, 'utf8'))

const slugs = existsSync(TEXTOS) ? readdirSync(TEXTOS).filter((a) => a.endsWith('.textos.json')).map((a) => a.replace('.textos.json', '')).filter((s) => !OCULTOS.includes(s)) : []
slugs.sort((a, b) => (ORDEN.indexOf(a) + 1 || 999) - (ORDEN.indexOf(b) + 1 || 999))

const tutoriales = []
const avisos = []
for (const slug of slugs) {
  const grabacion = path.join(MEDIOS, `${slug}.json`)
  if (!existsSync(path.join(MEDIOS, `${slug}.mp4`)) || !existsSync(grabacion)) {
    avisos.push(`${slug}: sin video grabado`)
    continue
  }
  const textos = leerJson(path.join(TEXTOS, `${slug}.textos.json`))
  const { duracion, marcas } = leerJson(grabacion)
  const pasos = marcas.map((m) => {
    const texto = textos.pasos.find((x) => x.id === m.id)
    if (!texto) throw new Error(`${slug}: el capítulo «${m.id}» no tiene texto en ${slug}.textos.json`)
    return { id: m.id, t: m.t, es: texto.es, en: texto.en }
  })
  tutoriales.push({
    slug,
    en: textos.en,
    titulo: textos.titulo,
    descripcion: textos.descripcion,
    ayuda: textos.ayuda ?? null,
    duracion,
    video: `/media/tutoriales/${slug}.mp4`,
    portada: `/media/tutoriales/${slug}.jpg`,
    pasos,
  })
}

mkdirSync(SALIDA, { recursive: true })
writeFileSync(path.join(SALIDA, 'tutoriales.json'), `${JSON.stringify(tutoriales, null, 2)}\n`)
writeFileSync(path.join(SALIDA, 'rutas.json'), `${JSON.stringify(Object.fromEntries(tutoriales.map((t) => [t.slug, t.en])), null, 2)}\n`)
console.log(`Tutoriales: ${tutoriales.length}${avisos.length ? ` (${avisos.join('; ')})` : ''}.`)
