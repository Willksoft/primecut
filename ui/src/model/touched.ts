/**
 * Todo lo que se ha tocado de un texto, en palabras cortas: sus animaciones con sus ajustes, la letra, el contorno, la
 * sombra, el material, la fusión… Lo usan la línea de tiempo (para que se vea sin abrir el clip) y el inspector (el
 * resumen de los dos editores). Solo cuenta lo que se aparta de un texto recién creado.
 */
import { loopOf, motionOf } from './anim.ts'
import { blendOf } from './blend.ts'
import { curveById } from './curves.ts'
import type { Tune } from './animtune.ts'
import { LAYER_FX } from './layerfx.ts'
import { fontName, type Title } from './title.ts'

export interface Touched {
  /** Para agrupar y colorear: movimiento, letra o aspecto. */
  group: 'motion' | 'type' | 'look'
  label: string
}

const ANCHORS: Record<string, string> = {
  'top-left': 'arriba izq.',
  top: 'arriba',
  'top-right': 'arriba der.',
  left: 'izquierda',
  right: 'derecha',
  'bottom-left': 'abajo izq.',
  bottom: 'abajo',
  'bottom-right': 'abajo der.',
}

const percent = (v: number) => `${Math.round(v * 100)} %`

/** Los ajustes de una animación en pocas palabras: «150 %, retraso 0,3 s, Elastic Out». */
export function tuneWords(tune: Tune | undefined): string[] {
  if (!tune) return []
  const out: string[] = []
  if (tune.intensity !== undefined) out.push(`fuerza ${percent(tune.intensity)}`)
  if (tune.distance !== undefined) out.push(`distancia ${percent(tune.distance)}`)
  if (tune.delay) out.push(`retraso ${tune.delay.toFixed(1)} s`)
  if (tune.stagger !== undefined) out.push(`escalonado ${Math.round(tune.stagger * 1000)} ms`)
  const curve = curveById(tune.curve)
  if (curve) out.push(curve.name)
  if (tune.blur) out.push('con desenfoque')
  if (tune.repeat) out.push(`${tune.repeat} ${tune.repeat === 1 ? 'vez' : 'veces'}`)
  return out
}

/** Lo tocado de un texto, en el orden en que se ve en el editor: movimiento, letra y aspecto. */
export function touchedOf(clip: { title?: Title; blend?: string; opacity?: number }): Touched[] {
  const title = clip.title
  if (!title || title.shape || title.graphic) return []
  const out: Touched[] = []
  const add = (group: Touched['group'], label: string | false | undefined | 0 | null) => {
    if (label) out.push({ group, label })
  }
  const withTune = (name: string, slot: keyof NonNullable<Title['animTune']>) => {
    const words = tuneWords(title.animTune?.[slot])
    return words.length ? `${name} (${words.join(', ')})` : name
  }
  const enters = motionOf(title.animIn)
  const leaves = motionOf(title.animOut)
  const loops = loopOf(title.animLoop)
  add('motion', enters && `Entrada: ${withTune(enters.name, 'in')}`)
  add('motion', leaves && `Salida: ${withTune(leaves.name, 'out')}`)
  add('motion', loops && `Bucle: ${withTune(loops.name, 'loop')}`)
  const stress = loopOf(title.animEmphasis)
  add('motion', stress && `Énfasis: ${withTune(stress.name, 'emphasis')}`)
  add('motion', title.anchor && `Anclaje: ${ANCHORS[title.anchor] ?? title.anchor}`)
  add('motion', title.animators?.length && `${title.animators.length} animador${title.animators.length > 1 ? 'es' : ''}`)
  if ((enters || leaves) && title.animTime !== undefined) add('motion', `Dura ${title.animTime.toFixed(1)} s`)

  add('type', title.font && `Letra: ${fontName(title.font)}`)
  add('type', title.weight && title.weight !== (title.bold ? 700 : 500) && `Peso ${title.weight}`)
  add('type', title.align === 'justify' && 'Justificado')
  add('type', title.italic && 'Cursiva')
  add('type', title.underline && 'Subrayado')
  add('type', title.strike && 'Tachado')
  add('type', title.uppercase ? 'Mayúsculas' : title.textCase === 'lower' ? 'Minúsculas' : title.textCase === 'capitalize' ? 'Cada Palabra' : false)
  add('type', title.wordSpacing && `Palabras ${title.wordSpacing > 0 ? '+' : ''}${Math.round(title.wordSpacing * 100)}`)
  add('type', title.figures && `Cifras fijas ${Math.round(title.figures * 100)}`)
  add('type', title.blockWidth !== undefined && `Ancho ${Math.round(title.blockWidth * 100)} %`)
  add('type', title.spacing && `Espaciado ${title.spacing > 0 ? '+' : ''}${Math.round(title.spacing * 100)}`)
  add('type', title.leading !== undefined && Math.abs(title.leading - 1.25) > 0.001 && `Interlineado ${title.leading.toFixed(2)}`)
  add('type', title.skew && `Inclinado ${Math.round(title.skew)}°`)

  add('look', title.gradient?.length && `Degradado${title.gradientAngle ? ` ${Math.round(title.gradientAngle)}°` : ''}`)
  add('look', title.outline && 'Contorno')
  add('look', title.outline2 && 'Segundo contorno')
  add('look', title.glow && 'Brillo')
  add('look', title.drop && 'Sombra dura')
  add('look', title.extrude && 'Canto 3D')
  add('look', title.echo && 'Eco')
  add('look', title.mark && 'Franja')
  add('look', title.box && 'Caja')
  add('look', title.material && 'Material')
  add('look', title.backdrop && 'Desenfoca el fondo')
  for (const [id, name] of LAYER_FX) add('look', title.fx?.[id] !== undefined && name)
  add('look', blendOf(clip.blend) && `Fusión: ${blendOf(clip.blend)!.name}`)
  add('look', clip.opacity !== undefined && clip.opacity < 0.999 && `Opacidad ${percent(clip.opacity)}`)
  return out
}
