/**
 * Clip de la página «Espacios»: un espacio de equipo con sus proyectos, sus carpetas y sus videos por estado. Es la
 * interfaz real, servida con `npm run dev` en ui/ (http://localhost:5173), con un equipo de ejemplo: no entra en Google ni
 * habla con Drive, los datos se ponen en el estado de la pantalla.
 *
 *   APP_URL=http://localhost:5173/ node espacios.mjs
 *
 * Deja web/public/media/funciones/espacios.mp4, .jpg y .json. Con CANAL=chrome se usa el Chrome instalado.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { empezar } from './grabador.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const APP = process.env.APP_URL ?? 'http://localhost:5173/'

/** Título, estado (0 a 3), carpeta, cliente, responsable, días hasta la entrega y portada (de web/public/media/plantillas). */
const VIDEOS = [
  ['Teaser de lanzamiento', 0, 'Reels', 'Café Aurora', 'Leo', 9, 'lanzamiento'],
  ['Historias de la semana', 0, 'Reels', 'Café Aurora', 'Ana', 6, 'sonidos-premium'],
  ['Presentación de la app', 1, 'Anuncios', 'Café Aurora', 'Ana', 3, 'anuncio-de-app'],
  ['Pedidos sin esperas', 1, 'Anuncios', 'Café Aurora', 'Marta', 4, 'que-el-trabajo-fluya'],
  ['Conoce a tu asistente', 2, 'Anuncios', 'Café Aurora', 'Leo', 2, 'tu-director-de-marketing'],
  ['Panel de clientes', 3, 'Web', 'Café Aurora', 'Marta', 1, 'panel-web'],
]
const portadas = Object.fromEntries(
  VIDEOS.map(([, , , , , , p]) => [p, `data:image/jpeg;base64,${readFileSync(path.join(RAIZ, `web/public/media/plantillas/${p}.jpg`)).toString('base64')}`]),
)

const t = await empezar('espacios', {
  url: APP,
  salida: path.join(RAIZ, 'web/public/media/funciones'),
  ancho: 1440,
  alto: 900,
  listo: async (p) => {
    await p.waitForTimeout(9000)
    await p.evaluate(
      async ({ VIDEOS, portadas }) => {
        const { useStore } = await import('/src/store.ts')
        const { useNube, ponerTablero } = await import('/src/nube.ts')
        const { nubeApi } = await import('/src/nubeApi.ts')
        const T = await import('/src/model/tablero.ts')
        const { espacioNuevo } = await import('/src/model/espacio.ts')
        const ana = { id: 'ana', nombre: 'Ana', correo: 'ana@ejemplo.com' }
        const gente = { Ana: ana, Leo: { id: 'leo', nombre: 'Leo', correo: 'leo@ejemplo.com' }, Marta: { id: 'marta', nombre: 'Marta', correo: 'marta@ejemplo.com' } }
        // Nada sale de esta página: lo que pediría a Drive contesta con el equipo de ejemplo.
        nubeApi.personas = async () => [{ ...ana, papel: 'dueño' }, { ...gente.Leo, papel: 'edita' }, { ...gente.Marta, papel: 'edita' }]
        nubeApi.guardarTablero = async () => null
        nubeApi.tableros = async () => []
        nubeApi.meta = () => new Promise(() => undefined)
        const ahora = Date.now()
        const enlace = (n) => ({ carpeta: `c${n}`, archivo: `a${n}`, edita: true, comparte: true, huella: '1', pendiente: false })
        const espacio = espacioNuevo('Estudio Norte', ana, ahora)
        let doc = T.tableroNuevo('Café Aurora', 'videos', ana, ahora - 5e7)
        const carpetas = {}
        for (const nombre of ['Reels', 'Anuncios', 'Web']) {
          const r = T.crearCarpeta(doc, nombre, ana, ahora - 4e7)
          doc = r.doc
          carpetas[nombre] = r.id
        }
        const estados = T.estadosDe(doc)
        const projects = []
        VIDEOS.forEach(([titulo, estado, carpeta, cliente, persona, dias, portada], i) => {
          const quien = gente[persona]
          const r = T.crearTarjeta(doc, estados[estado].id, titulo, quien, ahora - 3e7 + i * 9e5, carpetas[carpeta])
          const fecha = new Date(ahora + dias * 864e5).toISOString().slice(0, 10)
          doc = T.cambiarTarjeta(r.doc, r.id, { cliente, persona, fecha, proyecto: { id: `v${i}`, nombre: titulo } }, quien, ahora - 2e7 + i * 9e5)
          if (i === 4) {
            doc = T.enviarVideo(doc, r.id, 'video', quien, ahora - 9e6)
            doc = T.comentar(doc, r.id, '¡Me encanta el final! Apruébalo tal cual.', { id: 'cliente', nombre: 'Sofía', correo: '' }, ahora - 5e6)
            doc = T.revisar(doc, r.id, 'aprobada', { id: 'cliente', nombre: 'Sofía', correo: '' }, ahora - 4e6)
          }
          if (i === 5) doc = T.revisar(doc, r.id, 'aprobada', { id: 'cliente', nombre: 'Sofía', correo: '' }, ahora - 3e6)
          projects.push({ id: `v${i}`, name: titulo, modified: ahora - i * 36e5, thumbnail: portadas[portada] })
        })
        useStore.setState({ projects })
        localStorage.setItem('primecut.nube.lugar', espacio.id)
        useNube.setState({ disponible: true, cuenta: ana, cargados: true, tableros: {} })
        ponerTablero(espacio.id, { doc: espacio, enlace: enlace(0) })
        ponerTablero(doc.id, { doc, enlace: { ...enlace(1), espacio: espacio.id } })
        for (const [i, nombre] of ['Inmobiliaria Costa', 'Gimnasio Pulso'].entries()) {
          const otro = T.tableroNuevo(nombre, 'videos', ana, ahora - 6e7)
          ponerTablero(otro.id, { doc: otro, enlace: { ...enlace(i + 2), espacio: espacio.id } })
        }
        useNube.setState({ lugar: espacio.id, activo: doc.id, abierta: true })
      },
      { VIDEOS, portadas },
    )
    // Empieza ya en las columnas, con los videos a la vista.
    await p.getByRole('group', { name: 'Cómo se ven' }).getByRole('button', { name: /olumnas/ }).click()
    await p.waitForTimeout(2500)
  },
})
const { p } = t
const espacios = p.getByRole('region', { name: 'Espacios' })

await t.marca('estados')
await t.pausa(1500)
// De «En edición» a «En revisión», arrastrando.
const ficha = espacios.locator('.tarjeta', { hasText: 'Presentación de la app' })
const destino = await espacios.locator('.columna').nth(2).boundingBox()
await t.arrastrar(ficha, [destino.x + destino.width / 2, destino.y + 80], 1100)
await t.pausa(1000)
await t.marca('cliente')
await t.clic(espacios.locator('.tarjeta', { hasText: 'Conoce a tu asistente' }), { espera: 2600 })
await t.marca('proyecto')
await t.clic(espacios.getByRole('button', { name: 'Anuncios' }).first(), { espera: 1800 })
await t.marca('equipo')
await t.clic(espacios.getByRole('button', { name: 'Compartir', exact: true }), { espera: 2800 })
await t.terminar()
