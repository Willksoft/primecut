/**
 * Órdenes para meter un SVG (de Figma o de cualquier sitio) en un proyecto como capas
 * editables: formas, trazados, textos e imágenes. La conversión es la misma que usa la
 * aplicación (ui/src/model/svg-import.ts), así que lo que hace un agente se puede retocar luego.
 */
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { tidyMask } from '../ui/src/model/mask.ts'
import { importSvg, placeSvgLayers, type SvgImage, type SvgLayer } from '../ui/src/model/svg-import.ts'
import { newClip } from '../ui/src/model/timeline.ts'
import { TITLE, type Title } from '../ui/src/model/title.ts'
import type { Item } from '../ui/src/model/connected.ts'
import * as core from './core.ts'
import { boolean, edit, fail, number, optBool, optNum, optStr, project, string, type Tool } from './toolkit.ts'

/** Guarda una imagen incrustada junto al proyecto y devuelve su ruta. Nunca pisa otra. */
function saveImage(file: string, image: SvgImage): string {
  const extension = image.mime === 'image/jpeg' ? '.jpg' : image.mime === 'image/gif' ? '.gif' : image.mime === 'image/webp' ? '.webp' : '.png'
  const folder = join(dirname(file), 'Recursos')
  mkdirSync(folder, { recursive: true })
  const hash = createHash('sha1').update(image.base64).digest('hex').slice(0, 10)
  const path = join(folder, `svg-${hash}${extension}`)
  try {
    // Si ya estaba (mismo contenido), se reutiliza.
    readFileSync(path)
  } catch {
    writeFileSync(path, Buffer.from(image.base64, 'base64'))
  }
  return path
}

export const TOOLS_SVG: Tool[] = [
  {
    name: 'primecut_svg',
    description:
      'Mete un SVG (por ejemplo, «Copiar como SVG» de Figma) como CAPAS EDITABLES: rectángulos y círculos con su radio, trazados con arcos, textos con su letra y tamaño, grupos con sus transformaciones, relleno, trazo, opacidad, degradados, sombras sencillas e imágenes incrustadas. Conserva los nombres y el orden de apilado y escala todo para que quepa en el cuadro. Devuelve cuántas capas ha creado, sus nombres y los avisos de lo que no se pudo convertir.',
    properties: {
      proyecto: project,
      archivo: string('Ruta de un archivo .svg'),
      texto: string('El SVG como texto (si no hay archivo): empieza por <svg'),
      en: number('Segundo en que entra (0)'),
      segundos: number('Cuánto dura (5)'),
      x: number('Centro horizontal, 0 a 1 (0,5)'),
      y: number('Centro vertical, 0 a 1 (0,5)'),
      tamano: number('Escala del SVG entero (1 = como viene)'),
      grupo: boolean('Juntar las capas en un compuesto editable (si no caben en las pistas, se hace igual)'),
    },
    required: ['proyecto'],
    run: (a) => {
      const path = optStr(a.archivo, 'archivo')
      const text = optStr(a.texto, 'texto')
      if (!path && !text) fail('Di «archivo» (una ruta .svg) o «texto» (el SVG pegado).')
      const source = path ? readFileSync(core.file(path), 'utf8') : text!
      const at = Math.max(0, optNum(a.en, 'en') ?? 0)
      const seconds = Math.max(0.05, optNum(a.segundos, 'segundos') ?? 5)
      return edit(String(a.proyecto), (s) => {
        const [w, h] = core.SIZES[s.format] ?? core.SIZES['16:9']
        const result = (() => {
          try {
            return importSvg(source, { aspect: w / h })
          } catch (error) {
            return fail((error as Error).message)
          }
        })()
        if (!result.layers.length) fail(result.warnings[0] ?? 'El SVG no tenía nada que se pudiera convertir.')
        const busy = new Set(
          s.items
            .filter((item) => item.lane > 0 && item.at < at + seconds - 0.001 && item.at + (item.to - item.from) > at + 0.001)
            .map((item) => item.lane),
        )
        const lanes = Array.from({ length: 64 }, (_, i) => i + 1).filter((lane) => !busy.has(lane))
        if (!lanes.length) fail(`No queda ninguna pista libre entre ${at} y ${at + seconds} s.`)
        const warnings = [...result.warnings]
        const placed = placeSvgLayers(
          result.layers,
          { at, seconds, x: optNum(a.x, 'x'), y: optNum(a.y, 'y'), scale: optNum(a.tamano, 'tamano'), group: optBool(a.grupo, 'grupo'), lanes },
          (title: Title, name: string, meta: SvgLayer): Item => {
            let shaped: Title = title
            if (meta.image) {
              try {
                const image = saveImage(s.file, meta.image)
                if (!s.media.includes(image)) s.media.push(image)
                shaped = { ...title, shape: { ...title.shape!, photo: image } }
              } catch (error) {
                warnings.push(`No se pudo guardar la imagen «${name}»: ${(error as Error).message}`)
              }
            }
            const mask = tidyMask(meta.mask)
            return {
              ...newClip(TITLE, seconds),
              from: 0,
              to: seconds,
              muted: true,
              at,
              lane: 1,
              name,
              title: shaped,
              ...(meta.opacity !== undefined && meta.opacity < 1 ? { opacity: meta.opacity } : {}),
              ...(mask ? { mask } : {}),
            }
          },
        )
        warnings.push(...placed.warnings)
        s.items.push(...placed.items)
        const end = Math.max(0, ...s.items.filter((item) => item.lane > 0).map((item) => item.at + (item.to - item.from)))
        core.fitTo(s, end)
        return {
          capas: result.layers.length,
          nombres: result.layers.slice(0, 40).map((layer) => layer.name),
          ...(placed.groups ? { compuestos: placed.groups } : {}),
          ...(warnings.length ? { avisos: warnings.slice(0, 20) } : {}),
        }
      })
    },
  },
]
