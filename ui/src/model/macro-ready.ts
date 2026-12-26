/** Macros que vienen con la aplicación: cada uno junta varios ajustes que de otro modo se ponen de uno en uno. Se usan como los grabados. */
import { patchOf, type Macro, type Step } from './macro.ts'
import type { Clip } from './timeline.ts'

const BLANK: Clip = { id: 0, mediaId: '', from: 0, to: 1, volume: 1, muted: false }

/** El paso que pone esos valores y deja lo demás como esté. */
const put = (values: Partial<Clip>): Step => ({ do: 'change', patches: [patchOf(BLANK, { ...BLANK, ...values })!] })

const ready = (id: string, name: string, ...steps: Step[]): Macro => ({ id: `listo-${id}`, name, steps })

export const READY_MACROS: Macro[] = [
  ready(
    'suave',
    'Entra y sale suave',
    put({ motion: { in: { id: 'blurfade', amount: 0.5, duration: 0.6, ease: 'brake' }, out: { id: 'blurfade', amount: 0.5, duration: 0.5, ease: 'speedup' } }, fadeIn: 0.4, fadeOut: 0.4 }),
  ),
  ready('golpe', 'Aparece con golpe', put({ motion: { in: { id: 'punch', amount: 0.6, duration: 0.5, ease: 'back' }, blur: true } })),
  ready('camara', 'Cámara que se acerca', put({ motion: { in: { id: 'fade', amount: 0.5, duration: 0.4, ease: 'smooth' }, combo: { id: 'kbin', amount: 0.4, duration: 6, ease: 'smooth' } } })),
  ready('flota', 'Flota en el aire', put({ motion: { in: { id: 'up', amount: 0.5, duration: 0.8, ease: 'brake' }, combo: { id: 'float', amount: 0.35, duration: 4, ease: 'smooth' } }, layerStyle: { shadow: { color: '#000000', strength: 0.4, blur: 0.05, x: 0, y: 0.03 } } })),
  ready(
    'pegatina',
    'Pegatina que salta',
    put({
      motion: { in: { id: 'elastic', amount: 0.6, duration: 0.8, ease: 'brake' } },
      layerStyle: { stroke: { color: '#ffffff', size: 0.01 }, shadow: { color: '#000000', strength: 0.45, blur: 0.025, x: 0, y: 0.012 } },
    }),
  ),
  ready('cine', 'Look de cine', put({ filter: { id: 'tealorange', amount: 0.6 }, effects: [{ id: 'vignette', amount: 0.35 }, { id: 'grain', amount: 0.2 }] })),
  ready('recuerdo', 'Recuerdo antiguo', put({ filter: { id: 'vintage', amount: 0.8 }, effects: [{ id: 'vignette', amount: 0.5 }, { id: 'grain', amount: 0.45 }], motion: { combo: { id: 'kbout', amount: 0.3, duration: 8, ease: 'smooth' } } })),
  ready('lenta', 'Cámara lenta suave', put({ speed: 0.5, motionBlur: true, fadeIn: 0.3, fadeOut: 0.3 })),
]
