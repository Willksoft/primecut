/**
 * Clip de la página «Exportar video»: la ventana «Exportar» de la aplicación (la interfaz real, servida con
 * `npm run dev` en ui/ a http://localhost:5173) con un proyecto abierto, pasando por sus preajustes: YouTube,
 * Reels / TikTok, cuadrado, solo audio y los formatos con transparencia. No exporta nada: la demo web solo graba el visor.
 *
 *   APP_URL=http://localhost:5173/ node exportar.mjs
 *
 * Deja web/public/media/funciones/exportar.mp4, .jpg y .json. RUTAS: ver agente.mjs.
 */
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { empezar } from './grabador.mjs'
import { recortar } from './recortar.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const APP = process.env.APP_URL ?? 'http://localhost:5173/'
const NOMBRE = 'Motor de voz'
const rutas = process.env.RUTAS ? (await import(pathToFileURL(process.env.RUTAS).href)).default : null

const t = await empezar('exportar', {
  url: APP,
  salida: path.join(RAIZ, 'web/public/media/funciones'),
  ancho: 1600,
  alto: 1000,
  antes: rutas ?? undefined,
  listo: async (p) => {
    await p.waitForTimeout(9000)
    await p.getByRole('button', { name: 'Plantillas', exact: true }).first().click()
    await p.waitForTimeout(2500)
    await p.getByPlaceholder('Buscar una plantilla').fill(NOMBRE)
    await p.waitForTimeout(1500)
    await p.getByText(NOMBRE, { exact: true }).first().click()
    await p.waitForTimeout(9000)
    // El visor en un cuadro con algo que ver: la ventana de exportar lo enseña.
    await p.evaluate(async () => {
      const { player } = await import('/src/store.ts')
      player.seek(21)
      const raf = () => new Promise((r) => requestAnimationFrame(() => r()))
      for (let k = 0; k < 300 && player.pending; k++) await raf()
    })
    await p.waitForTimeout(1500)
  },
})
const { p } = t
const preajuste = (nombre) => p.getByRole('button', { name: nombre, exact: true })

await t.marca('abrir')
await t.pausa(1200)
await t.clic(p.getByRole('button', { name: 'Exportar', exact: true }).first(), { espera: 2200 })
await t.marca('preajustes')
for (const nombre of ['Reels / TikTok', 'Cuadrado', 'Solo audio', 'YouTube 1080p']) {
  await t.clic(preajuste(nombre), { espera: 1800 })
}
await t.marca('transparencia')
for (const nombre of ['WebM con alfa', 'ProRes con alfa', 'PNG con alfa', 'YouTube 1080p']) {
  await t.clic(preajuste(nombre), { espera: 1800 })
}
await t.marca('listo')
await t.mover(p.getByRole('button', { name: 'Añadir a la cola' }))
await t.pausa(1500)
await t.terminar({ portada: 6 })
// La ventana de exportar ocupa el centro: se deja solo ella, desde que se abre.
recortar('exportar', { desde: 5.2, caja: [940, 800, 330, 100], portada: 8 })
