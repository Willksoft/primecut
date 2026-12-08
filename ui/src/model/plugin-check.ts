/**
 * Revisar un plugin antes de guardarlo o instalarlo: cada opción tiene que pedir animaciones, piezas y transiciones
 * que existen, y cada «{id}» tiene que ser un ajuste. Lo usan el creador de la aplicación, la instalación y las IA.
 */
import { LOOPS, MOTIONS } from './anim.ts'
import { TRANSITIONS } from './fx.ts'
// Las transiciones propias (k-…) se suman al catálogo al cargar su módulo.
import './ktrans.ts'
import { GRAPHICS } from './graphics.ts'
import { movesOf } from './motion.ts'
import { packageContent } from './plugin-package.ts'
import { textAnimationOf } from './plugin-parts.ts'
import { everyChoice, missingIds, refsOf, resolveActions, type PluginDef } from './plugins.ts'

const textIds = new Set(MOTIONS.map((m) => m.id))
const loops = new Set(LOOPS.map((l) => l.id))

/** Lo que pide un plugin que no existe en la aplicación, dicho para quien lo escribe. Vacío si todo existe. */
export function problemsOf(plugin: PluginDef): string[] {
  const out = new Set<string>()
  for (const id of missingIds(plugin)) out.add(`Las acciones piden «{${id}}» y ningún ajuste se llama «${id}».`)
  for (const values of everyChoice(plugin)) {
    const refs = refsOf(resolveActions(plugin, values))
    for (const m of refs.moves) if (!movesOf(m.slot).some((k) => k.id === m.id)) out.add(`No existe la animación de clip «${m.id}» (mira primecut_catalogo «animacionesDeClip»).`)
    for (const t of refs.texts) {
      const id = textAnimationOf(t)
      if (!(id && textIds.has(id)) && !loops.has(t)) out.add(`No existe la animación de texto «${t}» (mira primecut_catalogo «animaciones»).`)
    }
    for (const p of refs.pieces) if (!GRAPHICS.some((g) => g.kind === p)) out.add(`No existe la pieza «${p}» (mira primecut_catalogo «piezas»).`)
    for (const t of refs.transitions) if (!TRANSITIONS.some((x) => x.id === t)) out.add(`No existe la transición «${t}» (mira primecut_catalogo «transiciones»).`)
  }
  return [...out]
}

/**
 * Lo que trae un archivo de plugins: el `plugin.json` de un .pcp, uno suelto, una lista o `{plugins: […]}` (también una
 * biblioteca entera). Lanza un error si el .pcp es de una versión del formato más nueva.
 */
export const pluginsInFile = (raw: unknown): unknown[] => packageContent(raw)
