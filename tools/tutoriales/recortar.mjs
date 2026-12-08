/**
 * Recorta un clip ya grabado en web/public/media/funciones: quita el principio (`desde`, en segundos) y se queda con una
 * caja de la imagen (`caja`: ancho, alto, x, y), y rehace la portada y los capítulos (que se corren lo mismo).
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SALIDA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../web/public/media/funciones')

export function recortar(slug, { desde, caja: [w, h, x, y], portada }) {
  const video = path.join(SALIDA, `${slug}.mp4`)
  const nuevo = path.join(SALIDA, `${slug}.nuevo.mp4`)
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(desde), '-i', video, '-vf', `crop=${w}:${h}:${x}:${y},format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-movflags', '+faststart', '-an', nuevo])
  renameSync(nuevo, video)
  const duracion = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video]).toString().trim())
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(portada), '-i', video, '-frames:v', '1', '-q:v', '3', path.join(SALIDA, `${slug}.jpg`)])
  const archivo = path.join(SALIDA, `${slug}.json`)
  const datos = JSON.parse(readFileSync(archivo, 'utf8'))
  const marcas = datos.marcas.map((m) => ({ id: m.id, t: Math.max(0, Number((m.t - desde).toFixed(2))) }))
  writeFileSync(archivo, `${JSON.stringify({ duracion: Number(duracion.toFixed(2)), marcas }, null, 2)}\n`)
  console.log(`[${slug}] recortado: ${duracion.toFixed(1)} s`)
}
