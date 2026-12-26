/**
 * El cliente no instala nada: recibe un enlace de Google Drive, ve el video en su navegador y lo comenta allí, en el segundo
 * que quiera. Lo que escribe vuelve a la tarjeta; si escribe «Aprobado», queda aprobada.
 */
import { language } from './i18n/lang'
import { nombreDe } from './model/nube'
import { cambiarTarjeta, crearTarjeta, enviarVideo, estadosDe, recibirComentarios, tableroNuevo, type Tarjeta } from './model/tablero'
import { ahora, entrar, mensaje, ponerTablero, tocar, useNube, yo } from './nube'
import { nubeApi } from './nubeApi'
import { askMore, notify, useStore } from './store'

export const enlaceDelVideo = (archivo: string): string => `https://drive.google.com/file/d/${archivo}/view`

export const mensajeAlCliente = (titulo: string, archivo: string): string =>
  language === 'es'
    ? `Aquí tienes «${titulo}» para revisar: ${enlaceDelVideo(archivo)}\nPuedes comentar en el momento exacto del video. Si está listo, escribe «Aprobado».`
    : `Here's “${titulo}” for your review: ${enlaceDelVideo(archivo)}\nYou can comment at the exact moment in the video. If it's ready, write “Approved”.`

/** El último video que se exportó de cada proyecto: es el que se ofrece enviar. */
const exportados = new Map<string, string>()
export const recordarExportado = (ruta: string): void => {
  const { projectId } = useStore.getState()
  if (projectId && /\.(mp4|mov|webm|m4v|mkv)$/i.test(ruta)) exportados.set(projectId, ruta)
}
export const exportadoDe = (proyecto: string): string | undefined => exportados.get(proyecto)

export type Sitio = { tablero: string; tarjeta: Tarjeta }
/** Una tarjeta, o un proyecto que quizá aún no tiene la suya. */
export type Destino = Sitio | { proyecto: string; nombre: string }

/** La tarjeta que lleva un proyecto, si hay alguna. */
export function tarjetaDe(proyecto: string): Sitio | null {
  for (const [tablero, { doc }] of Object.entries(useNube.getState().tableros)) {
    if (doc.clase !== 'tablero') continue
    const tarjeta = estadosDe(doc)
      .flatMap((e) => e.tarjetas)
      .find((t) => t.proyecto?.id === proyecto)
    if (tarjeta) return { tablero, tarjeta }
  }
  return null
}

/** Una tarjeta para el proyecto en el tablero que se usa (o en uno nuevo de videos): ahí llega lo que diga el cliente. */
function tarjetaPara(proyecto: string, nombre: string): Sitio {
  const { tableros, activo } = useNube.getState()
  const sirve = (id: string | null) => Boolean(id && tableros[id]?.doc.clase === 'tablero' && (!tableros[id].enlace || tableros[id].enlace.edita))
  let tablero = sirve(activo) ? activo! : Object.keys(tableros).find(sirve)
  if (!tablero) {
    const doc = tableroNuevo(language === 'es' ? 'Producción de videos' : 'Video production', 'videos', yo(), ahora())
    tablero = doc.id
    ponerTablero(tablero, { doc, enlace: null })
  }
  tocar(tablero, (doc, quien, en) => {
    const estados = estadosDe(doc)
    const revision = estados.find((e) => /revisi|review/i.test(e.nombre)) ?? estados[0]
    const nueva = crearTarjeta(doc, revision.id, nombre, quien, en)
    return cambiarTarjeta(nueva.doc, nueva.id, { proyecto: { id: proyecto, nombre } }, quien, en)
  })
  return tarjetaDe(proyecto)!
}

const CARPETA = 'primecut.nube.clientes'
const ENVIO = 'cliente-envio'

/** La carpeta de los videos para clientes; si se borró en Drive, se hace otra. */
async function carpetaDeClientes(): Promise<string> {
  const clave = `${CARPETA}.${yo().id}`
  const guardada = localStorage.getItem(clave)
  if (guardada && (await nubeApi.meta([guardada])).archivos[0]) return guardada
  const nueva = await nubeApi.carpeta('Prime Cut Pro · Para clientes')
  localStorage.setItem(clave, nueva)
  return nueva
}

/** Sube el video y copia el mensaje con el enlace. Otra versión va encima de la anterior: el enlace no cambia. */
export async function enviarAlCliente(sitio: Destino, ruta: string): Promise<void> {
  if (!(await entrar())) return
  notify('Subiendo el video…', { kind: 'busy', key: ENVIO })
  const { tablero, tarjeta } = 'tarjeta' in sitio ? sitio : (tarjetaDe(sitio.proyecto) ?? tarjetaPara(sitio.proyecto, sitio.nombre))
  const nombre = `${tarjeta.titulo}${/\.\w+$/.exec(ruta)?.[0] ?? '.mp4'}`
  try {
    // Google dice «sin permiso» o «no está» del que mandó otra persona del equipo: entonces va uno nuevo.
    const puesto = tarjeta.video && (await nubeApi.meta([tarjeta.video.archivo])).archivos[0] ? tarjeta.video.archivo : null
    const archivo = await nubeApi.subir(ruta, nombre, puesto ? { encima: puesto } : { carpeta: await carpetaDeClientes() })
    if (!puesto) await nubeApi.publicar(archivo)
    tocar(tablero, (doc, quien, en) => enviarVideo(doc, tarjeta.id, archivo, quien, en))
    await copiarMensaje(tarjeta.titulo, archivo)
  } catch (e) {
    notify(mensaje(e), { kind: 'error', key: ENVIO })
  } finally {
    useNube.setState({ progreso: null })
  }
}

/** Elige el video (el último exportado del proyecto o uno del equipo), pregunta y lo manda. */
export async function mandar(destino: Destino): Promise<void> {
  const [proyecto, titulo] = 'tarjeta' in destino ? [destino.tarjeta.proyecto?.id, destino.tarjeta.titulo] : [destino.proyecto, destino.nombre]
  const hecho = proyecto ? exportadoDe(proyecto) : undefined
  let ruta: string | null = hecho ?? (await nubeApi.elegirVideo())
  if (!ruta) return
  const si = await askMore({
    title: `¿Enviar «${titulo}» a tu cliente?`,
    text: `«${ruta.split(/[\\/]/).pop()}» sube a tu Google Drive. Quien tenga el enlace lo ve y lo comenta.`,
    action: 'Enviar',
    ...(hecho ? { other: 'Elegir otro' } : {}),
  })
  if (si === 'other') ruta = await nubeApi.elegirVideo()
  if (si && ruta) await enviarAlCliente(destino, ruta)
}

export async function copiarMensaje(titulo: string, archivo: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(mensajeAlCliente(titulo, archivo))
    notify('Mensaje copiado. Pégalo donde hables con tu cliente.', { kind: 'success', key: ENVIO })
  } catch {
    // Sin el foco en la ventana, Windows no deja copiar: el botón de copiar sigue ahí.
    notify('Listo. Copia el enlace y mándaselo a tu cliente.', { kind: 'success', key: ENVIO })
  }
}

let ultima = 0
let mirando = false

/** Trae lo que han escrito los clientes en los videos que esperan respuesta. */
export async function mirarClientes(cadaCuanto: number): Promise<void> {
  if (mirando || !useNube.getState().cuenta || Date.now() - ultima < cadaCuanto) return
  mirando = true
  ultima = Date.now()
  try {
    for (const [tablero, { doc, enlace }] of Object.entries(useNube.getState().tableros)) {
      if (doc.clase !== 'tablero' || (enlace && !enlace.edita)) continue
      for (const t of estadosDe(doc).flatMap((e) => e.tarjetas)) {
        if (!t.video || t.revision?.es === 'aprobada') continue
        try {
          const dichos = await nubeApi.comentarios(t.video.archivo)
          tocar(tablero, (d) => {
            const { doc: junto, nuevos } = recibirComentarios(d, t.id, dichos, yo().nombre)
            const ultimo = nuevos.at(-1)
            if (ultimo) {
              const aprobada = estadosDe(junto).some((e) => e.tarjetas.some((x) => x.id === t.id && x.revision?.es === 'aprobada'))
              notify(aprobada ? `${ultimo.nombre} aprobó «${t.titulo}».` : `${ultimo.nombre} comentó en «${t.titulo}».`, { kind: aprobada ? 'success' : 'info', key: `cliente:${t.id}` })
            }
            return junto
          })
        } catch (e) {
          // El video lo mandó otra persona del equipo o se borró de Drive: lo suyo llega por su aplicación.
          console.warn(`Sin comentarios de «${t.titulo}» (${nombreDe(doc)})`, e)
        }
      }
    }
  } finally {
    mirando = false
  }
}
