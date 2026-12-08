/**
 * Clip de la página «Agentes de IA»: la pantalla «Agente» de la aplicación (la interfaz real, servida con
 * `npm run dev` en ui/ a http://localhost:5173) con una conversación de ejemplo: se escribe el encargo, el
 * agente trabaja paso a paso, mira cómo queda y entrega. No llama a ningún modelo: los pasos se cargan en el
 * estado de la pantalla con sus tiempos, igual que lo haría el agente al avisar de lo que hace.
 *
 *   APP_URL=http://localhost:5173/ node agente.mjs
 *
 * Deja web/public/media/funciones/agente.mp4, .jpg y .json (con los tres capítulos: bienvenida, trabajando y listo).
 * Si el navegador no llega a cdn.jsdelivr.net (letras de las plantillas), RUTAS apunta a un módulo que las sirve en local.
 */
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { empezar } from './grabador.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const APP = process.env.APP_URL ?? 'http://localhost:5173/'
const NOMBRE = 'Motor de voz'
const ENCARGO = 'Haz un video horizontal de 50 s que presente nuestro motor de voz: una conversación con un cliente, el esquema del motor y el cierre con la marca. Minimalista, en grises.'

const rutas = process.env.RUTAS ? (await import(pathToFileURL(process.env.RUTAS).href)).default : null

/** Abre la plantilla, saca seis cuadros del visor (lo que «mirará» el agente) y deja la pantalla Agente con su barra lateral llena. */
async function preparar(p) {
  await p.waitForTimeout(9000)
  await p.getByRole('button', { name: 'Plantillas', exact: true }).first().click()
  await p.waitForTimeout(2500)
  await p.getByPlaceholder('Buscar una plantilla').fill(NOMBRE)
  await p.waitForTimeout(1500)
  await p.getByText(NOMBRE, { exact: true }).first().click()
  await p.waitForTimeout(9000)
  await p.evaluate(async () => {
    const { useStore } = await import('/src/store.ts')
    useStore.setState({ format: '16:9' })
  })
  await p.waitForTimeout(2500)
  const cuadros = []
  for (const t of [3.2, 21, 30, 15.2, 44, 52.5]) {
    cuadros.push(
      await p.evaluate(async (t) => {
        const { player } = await import('/src/store.ts')
        player.seek(t)
        const raf = () => new Promise((r) => requestAnimationFrame(() => r()))
        for (let k = 0; k < 300 && player.pending; k++) await raf()
        await raf()
        await raf()
        const c = [...document.querySelectorAll('canvas')].find((x) => x.width === 1280 && x.height === 720)
        const o = document.createElement('canvas')
        o.width = 640
        o.height = 360
        o.getContext('2d').drawImage(c, 0, 0, 640, 360)
        return o.toDataURL('image/jpeg', 0.88)
      }, t),
    )
  }
  await p.addStyleTag({ content: '.agente-nota{display:none!important}' })
  await p.evaluate(async () => {
    const { useAgente, abrirAgente, nuevaConversacion } = await import('/src/agente.ts')
    const ahora = Date.now()
    const conv = (id, titulo, h, turnos = []) => ({ id, titulo, proyectoId: null, turnos, resultado: null, antes: null, aplicado: false, conflicto: false, firmaAlEmpezar: null, datos: null, creada: ahora - h * 3600e3, actualizada: ahora - h * 3600e3 })
    const otro = (en, enc) => ({ encargo: enc, inicio: ahora - en, registros: [{ en: 1000, evento: { tipo: 'fin', resumen: { estado: 'terminado', motivo: '', proyecto: 'x', existeProyecto: true, segundos: 90, costeUsd: 0.05, revision: { aprobado: true, pendientes: [] } } } }] })
    useAgente.setState({
      conversaciones: [
        conv('c2', 'Reel de lanzamiento de la app', 3, [otro(3 * 3600e3, 'Un reel vertical de 15 s para lanzar la app')]),
        conv('c3', 'Anuncio de auriculares', 26, [otro(26 * 3600e3, 'Recrea este anuncio con mi producto')]),
        conv('c4', 'Subtítulos del podcast', 50, [otro(50 * 3600e3, 'Pon subtítulos al episodio y una portada')]),
      ],
      activa: null,
      enMarcha: null,
      ajustes: { available: true, proveedor: 'deepseek', modelo: 'deepseek-v4-pro', proveedores: [{ id: 'deepseek', nombre: 'DeepSeek', variable: 'DEEPSEEK_API_KEY', guardada: true, entorno: false }] },
    })
    abrirAgente()
    nuevaConversacion()
  })
  await p.waitForTimeout(1500)
  return cuadros
}

const estado = { cuadros: [] }
const t = await empezar('agente', {
  url: APP,
  salida: path.join(RAIZ, 'web/public/media/funciones'),
  ancho: 1600,
  alto: 1000,
  antes: rutas ? rutas : undefined,
  listo: async (p) => {
    estado.cuadros = await preparar(p)
  },
})

const { p } = t

/** Pone en la conversación activa los pasos que ya pasaron: `en` va en ms desde que empezó a trabajar. */
const poner = (hasta, { fin = false, cuadros }) =>
  p.evaluate(
    async ({ hasta, fin, cuadros, encargo }) => {
      const { useAgente } = await import('/src/agente.ts')
      const { projectData } = await import('/src/store.ts')
      const r = (en, evento) => ({ en: en * 1000, evento })
      const res = (en, herramienta, texto, urls = []) => r(en, { tipo: 'resultado', herramienta, ok: true, texto, urls })
      const todos = [
        r(1, { tipo: 'inicio', proyecto: 'Motor de voz', modelo: 'deepseek-v4-pro' }),
        r(3, { tipo: 'modelo', texto: 'Voy a leer la guía y buscar en el catálogo piezas de voz con orbes.' }),
        res(5, 'primecut_guia', 'ok'),
        res(9, 'primecut_catalogo', 'ok'),
        res(14, 'primecut_desde_plantilla', 'ok'),
        r(18, { tipo: 'modelo', texto: 'Cambio los textos por la conversación de un cliente que quiere mover su entrega.' }),
        res(26, 'primecut_capas', 'ok'),
        res(31, 'primecut_agregar_texto', 'ok'),
        res(38, 'primecut_ver_cuadros', 'ok', cuadros.slice(0, 3)),
        r(44, { tipo: 'modelo', texto: 'El esquema del motor queda pequeño: lo agrando y separo las etiquetas.' }),
        res(52, 'primecut_cambiar', 'ok'),
        res(57, 'primecut_logo', 'ok'),
        res(63, 'primecut_ver_cuadros', 'ok', cuadros.slice(3, 6)),
      ]
      const registros = todos.slice(0, hasta)
      if (fin) {
        registros.push(res(70, 'primecut_revisar', '{"aprobado": true}'))
        registros.push(r(72, { tipo: 'fin', resumen: { estado: 'terminado', motivo: '', proyecto: 'C:/Harness/motor-de-voz/proyecto.primecut', existeProyecto: true, segundos: 72, costeUsd: 0.04, revision: { aprobado: true, pendientes: [] } } }))
      }
      const ahora = Date.now()
      const ultimo = registros.at(-1)
      const turno = { encargo, inicio: ahora - (ultimo.en + 800), registros, ...(fin ? { resumen: ultimo.evento.resumen } : {}) }
      useAgente.setState((s) => ({
        conversaciones: [
          { id: 'c1', titulo: 'Video del motor de voz', proyectoId: null, turnos: [turno], resultado: fin ? 'C:/Harness/motor-de-voz/proyecto.primecut' : null, antes: null, aplicado: false, conflicto: false, firmaAlEmpezar: null, datos: hasta >= 5 ? projectData() : null, creada: ahora, actualizada: ahora },
          ...s.conversaciones.filter((c) => c.id !== 'c1'),
        ],
        activa: 'c1',
        enMarcha: fin ? null : 'c1',
      }))
    },
    { hasta, fin, cuadros, encargo: ENCARGO },
  )

// 1. Bienvenida: se escribe el encargo.
await t.marca('bienvenida')
await t.pausa(1200)
await t.clic(p.getByLabel('Mensaje para el agente'), { espera: 600 })
await t.escribir(ENCARGO, 22)
await t.pausa(900)

// 2. Trabajando: cada paso entra cuando le toca (los tiempos del agente, acortados a un ritmo que se pueda seguir).
await t.marca('trabajando')
for (let n = 1; n <= 13; n++) {
  await poner(n, { cuadros: estado.cuadros })
  await t.pausa(n === 9 ? 1200 : 950)
  // Al llegar a los primeros cuadros, se abre uno en el visor: es lo que el agente miró.
  if (n === 9) {
    await t.clic(p.getByRole('button', { name: 'Ver en grande' }).first(), { espera: 1800 })
  }
}
await t.pausa(600)

// 3. Listo: la revisión da el visto bueno, y el resultado se reproduce en el mismo visor.
await t.marca('listo')
await poner(13, { fin: true, cuadros: estado.cuadros })
await t.pausa(1000)
await t.clic(p.getByRole('button', { name: 'Ver el video' }), { espera: 600 })
await t.clic(p.getByRole('button', { name: 'Reproducir', exact: true }), { espera: 7000 })
await t.terminar({ portada: 30 })
