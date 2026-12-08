/**
 * Plantillas de captions completas sacadas de los textos animados de la biblioteca: los estilos de Textos (PACKS, el
 * texto principal de cada uno) y los textos animados de los proyectos listos. Cada una lleva todo lo del texto —su
 * letra, colores, degradado, resplandor, sombras, contornos, efectos de capa, material y modo de fusión— y su
 * animación, que pasa a entrar palabra a palabra. Al generar los captions, cada tarjeta sale ya vestida así: no hay
 * que ir poniéndolo a mano. El tipo de una plantilla es «texto:<id>».
 */
import type { Title } from './title.ts'
import { PACKS } from './textpacks.ts'
import { projectTextStyles, type TextStyles } from './textstyles.ts'

export interface TextCaption {
  /** «pack-<id>» o «text-<id>». */
  id: string
  name: string
  group: string
  title: Title
  /** El modo de fusión de la capa, si el texto lo llevaba. */
  blend?: string
}

export const textCaptionKind = (id: string): string => `texto:${id}`

/** Lo que define el aspecto y el movimiento de un texto, sin su sitio, su tamaño ni sus claves en el tiempo. */
type Look = Omit<Title, 'text' | 'size' | 'x' | 'y' | 'align'>
function lookOf(title: Title): Look {
  const {
    text: _text,
    size: _size,
    x: _x,
    y: _y,
    align: _align,
    blockWidth: _width,
    pin: _pin,
    propKeys: _props,
    pathKeys: _path,
    colorKeys: _colors,
    fxKeys: _fx,
    clipMask: _mask,
    emphasisAt: _at,
    emphasisTime: _time,
    animEmphasis: _emphasis,
    anchor: _anchor,
    perspective: _perspective,
    cutout: _cutout,
    interfaz: _ui,
    materialKeys: _mk,
    materialColors: _mc,
    subtitle: _subtitle,
    ...rest
  } = title
  return rest
}

let built: TextCaption[] = []
let builtFrom: TextStyles | null = null

/** Todas, sin repetir diseño (dos textos que solo cambian de tamaño o sitio son la misma plantilla). */
export function textCaptions(): TextCaption[] {
  const styles = projectTextStyles()
  if (builtFrom === styles) return built
  const candidates: TextCaption[] = [
    ...PACKS.filter((p) => p.parts.length).map((p) => ({
      id: `pack-${p.id}`,
      name: p.name,
      group: `Textos animados · ${p.group}`,
      title: { ...p.parts[0].title, animIn: p.parts[0].title.animIn ?? p.parts[0].entry.in },
    })),
    ...styles.animated.map((t) => ({ id: `text-${t.id}`, name: t.name, group: 'Textos de proyectos', title: t.title, ...(t.blend ? { blend: t.blend } : {}) })),
  ]
  const seen = new Set<string>()
  const names = new Map<string, number>()
  built = []
  for (const c of candidates) {
    const key = JSON.stringify([lookOf(c.title), c.blend ?? ''])
    if (seen.has(key)) continue
    seen.add(key)
    // Los nombres no se repiten: el segundo «Agente inmobiliaria» pasa a ser «Agente inmobiliaria 2».
    const n = (names.get(c.name) ?? 0) + 1
    names.set(c.name, n)
    built.push(n > 1 ? { ...c, name: `${c.name} ${n}` } : c)
  }
  builtFrom = styles
  return built
}

export const textCaptionOf = (kind: string): TextCaption | undefined => (kind.startsWith('texto:') ? textCaptions().find((t) => t.id === kind.slice(6)) : undefined)

/** Una animación «de todo el texto» o «por líneas» pasa a ir palabra a palabra; letra a letra se queda. */
const byWord = (id: string | undefined): string | undefined => {
  if (!id) return id
  const [effect, unit, order] = id.split('|')
  return unit === 'all' || unit === 'line' ? `${effect}|word|${order ?? 'forward'}` : id
}

/** La tarjeta de captions con la plantilla: todo su aspecto, a la altura y el tamaño de unos captions. */
export function textCaptionTitle(template: TextCaption, text: string, portrait: boolean, y: number): Title {
  const animatorKeys = Object.fromEntries(Object.entries(template.title.propKeys ?? {}).filter(([name]) => name.startsWith('anim.')))
  const most = portrait ? 0.09 : 0.075
  return {
    ...lookOf(template.title),
    ...(Object.keys(animatorKeys).length ? { propKeys: animatorKeys } : {}),
    text,
    subtitle: true,
    align: 'center',
    x: 0.5,
    y,
    size: Math.max(portrait ? 0.07 : 0.06, Math.min(most, template.title.size)),
    blockWidth: 0.86,
    animIn: byWord(template.title.animIn),
    animTime: Math.min(template.title.animTime ?? 0.6, 0.6),
  }
}
