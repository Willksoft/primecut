/**
 * Animación de interfaces: montar componentes con un tema común y aplicar gestos ya hechos
 * (clic, toque, escribir, desplazar, acercar, abrir, cerrar, mensaje, interruptor, aviso).
 * Todo son capas normales con nombre «Componente: parte» y fotogramas clave editables.
 */
import { MAX_LANES } from '../ui/src/model/connected.ts'
import { length } from '../ui/src/model/timeline.ts'
import { aplicarTema, COMPONENTES, construirComponente, parseTema, TEMAS, temaById, temaDesdeMarca, type InterfazTema } from '../ui/src/model/interfaz.ts'
import { aplicarGesto, GESTOS, type GestoId } from '../ui/src/model/interfaz-gestos.ts'
import { read as readBrand } from './brand.ts'
import * as core from './core.ts'
import { edit, fail, number, optNum, optStr, project, string, type Tool } from './toolkit.ts'

const temaOf = (s: core.Session): InterfazTema => {
  const saved = (s.rest?.interfaz as { tema?: unknown } | undefined)?.tema
  return parseTema(saved)
}

const laneAbove = (items: core.Session['items'], from: number, to: number): number => {
  const busy = items.filter((i) => i.lane > 0 && i.at < to && i.at + length(i) > from).map((i) => i.lane)
  return Math.min(MAX_LANES, Math.max(0, ...busy) + 1)
}

const layerOf = (s: core.Session, what: string | number): number[] => {
  const ordered = core.ordered(s)
  const found = typeof what === 'number' ? ordered[what - 1] : ordered.find((i) => i.name === what || i.name?.startsWith(`${what}:`))
  if (!found) fail(`No hay una capa «${what}». Mira las capas con primecut_ver.`)
  const group = found!.group
  return group ? s.items.filter((i) => i.group === group).map((i) => i.id) : [found!.id]
}

export const TOOLS_INTERFAZ: Tool[] = [
  {
    name: 'primecut_interfaz',
    description:
      'Monta una pantalla de aplicación con componentes que comparten un tema y aplica gestos ya hechos. Componentes: botón, tarjeta, campo, buscador, burbuja mía y ajena, barra superior y lateral, menú, interruptor, aviso, modal, fila de lista, pestañas, progreso, ventana de navegador y marco de teléfono. Cada uno son capas normales con nombre «Componente: parte», agrupadas y editables. «tema» cambia a la vez todos los componentes del proyecto sin tocar lo pintado a mano (temas: claro, oscuro, vidrio, arena, noche, menta); «marca» toma la paleta y la letra de una marca guardada. «gesto» va sobre la capa o el grupo indicado en «capa». Sin componente, sin tema y sin gesto, dice qué hay.',
    properties: {
      proyecto: project,
      componente: { type: 'string', enum: COMPONENTES.map((c) => c.id), description: 'Qué componente montar, en «en» y encima de lo que haya' },
      tema: { type: 'string', enum: TEMAS.map((t) => t.id), description: 'Tema listo: claro, oscuro, vidrio, arena, noche o menta' },
      marca: string('Nombre de una marca guardada (primecut_marca): su paleta y su letra pasan al tema'),
      texto: string('Texto principal del componente o del gesto'),
      segundoTexto: string('Segundo texto del componente'),
      en: number('Segundo en que entra el componente o empieza el gesto'),
      segundos: number('Cuánto dura el componente'),
      x: number('Centro horizontal, 0 a 1'),
      y: number('Centro vertical, 0 a 1'),
      tamano: number('Escala del componente (1 = como viene)'),
      gesto: { type: 'string', enum: GESTOS.map((g) => g.id), description: 'Gesto: clic, toque, escribir, desplazar, acercar, abrir, cerrar, mensaje, interruptor o notificacion' },
      capa: string('Número de capa (como en primecut_ver) o su nombre; si es un grupo, va todo el grupo'),
      duracion: number('Segundos del gesto (0,2 a 0,5; acercar y aviso algo más)'),
      zoom: number('Cuánto se acerca la cámara (1,12 por defecto)'),
      distancia: number('Cuánto se desplaza la lista o la interruptor, en fracción del cuadro'),
    },
    run: (a) => {
      const path = String(a.proyecto ?? '')
      const componente = optStr(a.componente, 'componente')
      const temaId = optStr(a.tema, 'tema')
      const marca = optStr(a.marca, 'marca')
      const gesto = optStr(a.gesto, 'gesto') as GestoId | undefined
      const capaRaw = optStr(a.capa, 'capa')
      const capa = capaRaw !== undefined && /^\d+$/.test(capaRaw) ? Number(capaRaw) : capaRaw
      if (componente && !COMPONENTES.some((c) => c.id === componente)) fail(`No existe el componente «${componente}».`)
      if (gesto && !GESTOS.some((g) => g.id === gesto)) fail(`No existe el gesto «${gesto}».`)
      if (!componente && !temaId && !marca && !gesto)
        return {
          componentes: COMPONENTES,
          temas: TEMAS.map((t) => ({ id: t.id, nombre: t.nombre, claro: t.claro })),
          gestos: GESTOS,
          nota: 'Pasa «componente», «tema» o «gesto». El gesto necesita «capa» (número o nombre) o, si no, la capa 1.',
        }
      return edit(path, (s) => {
        const base = marca ? temaDesdeMarca(readBrand(marca)) : temaId ? temaById(temaId) : temaOf(s)
        const theme = temaId ? { ...base, ...temaById(temaId) } : base
        const at = Math.max(0, a.en === undefined ? 0 : Number(a.en))
        const out: Record<string, unknown> = { tema: theme.id }
        let nuevas: number[] = []
        if (componente) {
          const seconds = Number(a.segundos ?? 5)
          const [canvasW, canvasH] = core.SIZES[s.format] ?? [1920, 1080]
          const built = construirComponente(componente, theme, {
            at,
            seconds,
            x: optNum(a.x, 'x'),
            y: optNum(a.y, 'y'),
            tamano: optNum(a.tamano, 'tamano'),
            aspecto: canvasW / canvasH,
            texto: optStr(a.texto, 'texto'),
            segundoTexto: optStr(a.segundoTexto, 'segundoTexto'),
          })
          if (!built.length) fail(`El componente «${componente}» no tiene capas.`)
          const baseLane = laneAbove(s.items, at, at + seconds)
          if (baseLane + built.length - 1 > MAX_LANES) fail('No quedan pistas libres para el componente.')
          const group = 1 + Math.max(0, ...s.items.map((i) => i.group ?? 0))
          const added = built.map((item, i) => ({ ...item, lane: baseLane + i, group }))
          s.items = [...s.items, ...added]
          nuevas = added.map((item) => item.id)
          core.fitTo(s, at + seconds)
          out.componente = { id: componente, capas: added.length, pista: `${baseLane} a ${baseLane + added.length - 1}`, grupo: group }
        }
        if (temaId || marca) {
          s.items = aplicarTema(s.items, theme)
          s.rest = { ...s.rest, interfaz: { tema: theme } }
        }
        if (gesto) {
          // Sin capa, el gesto va sobre el componente recién puesto o, si no hay, sobre la primera.
          const ids = capa !== undefined ? layerOf(s, capa) : nuevas.length ? nuevas : s.items.length ? [core.ordered(s)[0].id] : []
          if (!ids.length) fail('No hay capas para el gesto: monta antes un componente.')
          const result = aplicarGesto(s.items, ids, gesto, at, {
            duracion: optNum(a.duracion, 'duracion'),
            zoom: optNum(a.zoom, 'zoom'),
            distancia: optNum(a.distancia, 'distancia'),
            tema: theme,
          })
          s.items = result.items
          core.fitTo(s, Math.max(at, ...result.added.map((item) => item.at + length(item))))
          out.gesto = { id: gesto, capas: ids.length, nuevas: result.added.length }
        }
        return out
      })
    },
  },
]
