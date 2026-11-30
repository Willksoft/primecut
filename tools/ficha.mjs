/**
 * La ficha de un proyecto listo: cada capa con sus tiempos, medidas, colores y fotogramas clave,
 * sacada del mismo código que lo monta.
 *
 *   node tools/ficha.mjs sfx        escribe docs/recetas/sfx.md
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { shapeName } from '../ui/src/model/shapes.ts'
import { LAYER_FX } from '../ui/src/model/layerfx.ts'
import { LIBRARY } from '../ui/src/model/motionplans.ts'
import { READY } from '../ui/src/model/ready.ts'

const id = process.argv[2]
const ready = READY.find((r) => r.id === id)
if (!ready) {
  console.error(`Indica un proyecto: ${READY.map((r) => r.id).join(', ')}`)
  process.exit(1)
}
const plan = ready.plan([])

const percent = (v) => `${Math.round(v * 1000) / 10} %`
const seconds = (v) => `${Math.round(v * 100) / 100} s`
const EASES = { linear: 'constante', brake: 'frena al llegar', smooth: 'suave', speed: 'arranca despacio', back: 'se pasa y vuelve', elastic: 'muelle', bounce: 'rebota' }

/** Qué es y cómo se ve, con los nombres que tiene en el panel. */
function look(title) {
  if (!title) return 'Archivo'
  if (title.graphic) return `Pieza «${title.graphic.kind}»`
  const parts = []
  if (title.shape) {
    const s = title.shape
    parts.push(shapeName(s.kind), `ancho ${percent(s.width)} y alto ${percent(s.height)} del alto del cuadro`, `color ${title.color}`)
    if (s.color2) parts.push(`segundo color ${s.color2}`)
    if (s.paint) parts.push(`relleno ${s.paint === 'angulo' ? `degradado a ${s.angle}°` : s.paint}`)
    if (title.outline) parts.push(`borde ${title.outline} de ${percent(s.stroke ?? 0.008)}`)
    if (s.corner) parts.push(`esquinas ${Math.round(s.corner * 100)} %`)
    if (s.points) parts.push(`${s.points.length} puntos`)
    if (s.photo) parts.push(`rellena con una foto (${s.photo.split(':').pop()})`)
  } else {
    parts.push(`Texto «${title.text}»`, `letra ${percent(title.size)} del alto`, `color ${title.color}`)
    if (title.bold) parts.push('negrita')
    if (title.gradient) parts.push(`degradado ${title.gradient.join(' → ')}`)
  }
  if (title.glow) parts.push(`resplandor ${title.glow}`)
  for (const [id, name] of LAYER_FX) {
    const value = title.fx?.[id]
    if (value === undefined) continue
    if (id === 'glow') parts.push(`propiedad ${name}: ${value.color}, alcance ${percent(value.size)}, intensidad ${value.strength}×`)
    else if (id === 'shadow') parts.push(`propiedad ${name}: ${value.color}, suavidad ${percent(value.size)}`)
    else parts.push(`propiedad ${name}: ${id === 'hue' ? `${value}°` : percent(value)}`)
  }
  for (const [param, track] of Object.entries({ ...title.fxKeys, ...title.colorKeys }))
    parts.push(`${param} animado: ${track.keys.map(([at, v]) => `${seconds(at)} → ${v}`).join(', ')}`)
  parts.push(`centro en ${percent(title.x)} × ${percent(title.y)}`)
  return parts.join(', ')
}

/** Los fotogramas clave tal como se leen en el panel «Animar». */
function motion(item) {
  if (!item.keys?.length) return 'Quieta'
  const steps = item.keys.map((k) => {
    const changes = []
    if (k.x) changes.push(`X ${percent(k.x)}`)
    if (k.y) changes.push(`Y ${percent(k.y)}`)
    if (k.zoom !== 1) changes.push(`escala ${percent(k.zoom)}`)
    if (k.rotate) changes.push(`giro ${k.rotate}°`)
    if (k.opacity !== 1) changes.push(`opacidad ${percent(k.opacity)}`)
    return `a ${seconds(k.at)}: ${changes.join(', ') || 'en su sitio'}`
  })
  return `${steps.join(' · ')} (${EASES[item.keyEase ?? 'smooth']})`
}

const layers = [...plan.items].sort((a, b) => b.lane - a.lane || a.at - b.at)
const lines = [
  `# ${ready.name}`,
  '',
  `${plan.ratio} · ${seconds(plan.seconds)} · ${layers.length} capas y ${plan.original ? `su audio original («${plan.original}»)` : `${plan.sounds.length} sonidos`}. Generada con \`node tools/ficha.mjs ${id}\`.`,
  '',
  'Las capas van de arriba abajo, como en el timeline. «Entra» es el segundo del video; las claves cuentan desde que entra la capa.',
  'X e Y de una clave son lo que se aparta de su sitio, en parte del ancho y del alto del cuadro.',
  '',
  '| Pista | Capa | Entra | Dura | Cómo es | Cómo se mueve |',
  '|---|---|---|---|---|---|',
  ...layers.map((i) => `| ${i.lane} | ${i.name ?? '—'} | ${seconds(i.at)} | ${seconds(i.to - i.from)} | ${look(i.title)} | ${motion(i)} |`),
  '',
  '## Sonidos',
  '',
  '| Entra | Sonido de tu biblioteca | Si no está |',
  '|---|---|---|',
  ...plan.sounds.map((s) => `| ${seconds(s.at)} | ${LIBRARY[s.id].slice(0, 2).join(' / ')} | el «${LIBRARY[s.id][2]}» de la aplicación |`),
  '',
]

const folder = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'recetas')
mkdirSync(folder, { recursive: true })
writeFileSync(join(folder, `${id}.md`), lines.join('\n'))
console.log(`docs/recetas/${id}.md: ${layers.length} capas`)
