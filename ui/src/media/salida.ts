/**
 * El reloj de la reproducción es el del sonido. En un equipo sin salida de audio (escritorio remoto, altavoces
 * desactivados) ese reloj no corre y el video se quedaría clavado: entonces suena por una salida muda, que sí lo mueve.
 */
export interface Salida {
  readonly currentTime: number
  resume(): Promise<void>
  /** Chromium 110 o más nuevo: con `none` no usa ningún aparato y con texto vacío, el de Windows. */
  setSinkId?(sink: string | { type: 'none' }): Promise<void>
}

const PASO = 10
/** Un aparato de verdad, aunque sea Bluetooth, arranca antes de esto. */
const PACIENCIA = 1500

const mudas = new WeakSet<Salida>()

const callar = (e: unknown) => console.warn('salida de audio', e)

async function corre(salida: Salida, espera: number): Promise<boolean> {
  const antes = salida.currentTime
  for (let pasado = 0; pasado < espera; pasado += PASO) {
    await new Promise((listo) => setTimeout(listo, PASO))
    if (salida.currentTime > antes) return true
  }
  return false
}

/** Pone en marcha el sonido y vuelve cuando su reloj ya corre. */
export async function despertar(salida: Salida, espera = PACIENCIA): Promise<void> {
  // Sin aparato, esta promesa puede no resolverse nunca: no se espera por ella.
  const lista = salida.resume()
  lista.catch(callar)
  if (await corre(salida, espera)) return
  if (salida.setSinkId && !mudas.has(salida)) {
    try {
      await salida.setSinkId({ type: 'none' })
      mudas.add(salida)
      salida.resume().catch(callar)
      if (await corre(salida, espera)) return
    } catch (e) {
      callar(e)
    }
  }
  // El navegador puede estar esperando a que la persona toque la página.
  await lista
}

/** Al conectar unos altavoces o unos auriculares, vuelve a sonar por ellos. */
export function alConectarAparato(salida: Salida): void {
  if (!mudas.has(salida) || !salida.setSinkId) return
  mudas.delete(salida)
  salida.setSinkId('').catch(callar)
}
