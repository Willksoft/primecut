/** Montar una plantilla de motion graphics: base negra, capas y sus sonidos. Parte del almacén (store.ts, que lo vuelve a exportar). */
import { isBlank } from './model/background'
import { connect, type Item } from './model/connected'
import { LIBRARY, MUSIC, REAL, type MotionPlan } from './model/motionplans'
import { SOUNDS, wav } from './model/sfx'
import { hosted, platform } from './platform'
import { adopt } from './projectFiles'
import { blackBase, generated } from './additions'
import { timelineView } from './timelineView'
import { ask, dismiss, get, notify, player, useStore } from './store'

export async function applyMotion(plan: MotionPlan): Promise<void> {
  if (get().progress !== null) return
  if (!isBlank(get().clips, get().items) && !(await ask({ title: '¿Montar aquí?', text: 'Sustituye lo que hay en el timeline. Con Deshacer vuelve.', action: 'Montar' })))
    return
  player.pause()
  try {
    // Primero los archivos: si algo falla, el timeline no se toca.
    const mine = (await platform.soundLibrary()).sounds
    /** De la biblioteca propia, ya abierto y con su onda; null si no está. */
    const fromLibrary = async (group: string, name: string): Promise<string | null> => {
      const found = mine.find((s) => s.group === group && s.name === name)
      if (!found) return null
      const made = await platform.soundImport(found.path)
      if (!get().order.includes(made.id)) await adopt(made)
      // En un audio que la aplicación ya conoce, la forma de onda llega antes que el archivo abierto: hacen falta los dos.
      for (let waited = 0; waited < 600; waited++) {
        const media = get().media[made.id]
        if (!media || (media.asset && media.peaks)) break
        await new Promise((resolve) => setTimeout(resolve, 50))
      }
      return get().media[made.id]?.asset ? made.id : null
    }
    // Con el audio del video de referencia, ese es todo el sonido.
    const original = plan.original ? await fromLibrary('Audio original', plan.original) : null
    const ids = new Map<string, string>()
    /** Señales que alternan varios archivos (teclas). */
    const variants = new Map<string, string[]>()
    for (const id of new Set(original && !plan.effects ? [] : plan.sounds.map((s) => s.id))) {
      const [folder, names] = REAL[id] ?? ['', []]
      const real: string[] = []
      for (const name of names) {
        const made = await fromLibrary(folder, name)
        if (made) real.push(made)
      }
      if (real.length) {
        ids.set(id, real[0])
        if (real.length > 1) variants.set(id, real)
        continue
      }
      const [group, name, own] = LIBRARY[id] ?? ['', '', id]
      let made = group ? await fromLibrary(group, name) : null
      // En el navegador de prueba no hay dónde guardar sonidos: se monta sin ellos.
      if (!made && hosted) {
        const sound = SOUNDS.find((s) => s.id === own)!
        made = await generated(sound.name, '.wav', () => wav(sound.samples()))
      }
      if (made) ids.set(id, made)
    }
    const music = plan.music && !original ? await fromLibrary(...MUSIC[plan.music]) : null
    /** El volumen que deja el pico de cada archivo en el mismo sitio: unos vienen muy altos y otros flojos. */
    const level = (id: string, target: number) => {
      const peaks = get().media[id]?.peaks
      let most = 0
      for (const v of peaks ?? []) most = Math.max(most, v)
      return most ? Math.round(Math.min(2, (target * 255) / most) * 100) / 100 : target
    }
    blackBase(plan.seconds, plan.ratio)
    let items: Item[] = plan.items
    const place = (id: string | undefined, at: number, most: number, extra: Partial<Item>) => {
      const media = id ? get().media[id] : undefined
      if (!id || !media?.asset) return
      const placed = connect(items, id, Math.min(media.asset.media.duration, plan.seconds - at, most), at, true)
      items = placed.items.map((i) => (i.id === placed.added.id ? { ...i, duck: false, ...extra } : i))
    }
    // La música primero, para que quede en la pista de más arriba del audio y por debajo del resto.
    const own = (music && get().media[music]?.asset?.media.duration) || 0
    const from = plan.musicAt ?? 0
    const room = plan.seconds - from
    if (music && own) {
      const volume = level(music, 0.22)
      // Si le falta muy poco, se estira (sin cambiar el tono); si no, se repite hasta el final.
      if (own >= room * 0.92)
        place(music, from, room, { volume, fadeIn: 0.3, fadeOut: 1.2, ...(own < room - 0.05 ? { speed: Math.round((own / room) * 1000) / 1000 } : {}) })
      else
        for (let at = from; at < plan.seconds - 0.05; at += own)
          place(music, Math.round(at * 1000) / 1000, own, { volume, ...(at > from ? {} : { fadeIn: 0.3 }), ...(at + own >= plan.seconds - 0.05 ? { fadeOut: 1.2 } : {}) })
    }
    // Entero, o a trozos si el montaje acorta la canción (con un fundido mínimo para que no chasquee).
    if (original && plan.cuts) for (const [from, to, at] of plan.cuts) place(original, at, to - from, { from, to, volume: 1, ...(at ? { fadeIn: 0.03 } : {}), ...(at + to - from < plan.seconds ? { fadeOut: 0.03 } : {}) })
    else if (original) place(original, 0, plan.seconds, { volume: 1 })
    // Sobre una canción entera, los efectos van más bajos.
    const softer = original ? 0.6 : 1
    for (const cue of original && !plan.effects ? [] : plan.sounds) {
      const id = ids.get(cue.id)
      const keys = variants.get(cue.id)
      if (keys) {
        // Una pulsación tras otra, a un ritmo que no suene a máquina.
        let at = cue.at
        for (let n = 0; at < Math.min(plan.seconds, cue.at + (cue.seconds ?? 0.8)); n++) {
          const key = keys[(n * 3) % keys.length]
          place(key, Math.round(at * 1000) / 1000, 1, { volume: level(key, 0.4) })
          at += 0.085 + (n % 3) * 0.02
        }
        continue
      }
      // Por debajo del máximo: varios efectos a la vez se suman y saturarían.
      if (id) place(id, cue.at, cue.seconds ?? plan.seconds, { volume: level(id, 0.55 * softer), ...(cue.seconds ? { fadeOut: 0.2 } : {}) })
    }
    useStore.setState({ items, selection: [], ...(plan.fps ? { fps: plan.fps } : {}) })
    dismiss('duck-hint')
    player.seek(0)
    timelineView.fit()
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}
