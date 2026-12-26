/**
 * «nube»: entrar con Google, compartir un proyecto por turnos y los tableros, con el Google simulado de
 * tests/google-simulado.mjs. «Ana» es la otra persona: cambia los archivos de Drive como los cambiaría su aplicación.
 * Parte de la autoprueba de la aplicación (selftest.ts, que la llama).
 */
import { enviarAlCliente, mirarClientes } from './cliente'
import { compartirProyecto, darTurno, empezarNube, pedir, sincronizarAhora, situacion, useCompartido } from './compartido'
import { abrirProyecto } from './videos'
import { abrirTableros, cerrarTableros, compartirTablero, crearEspacio, crearTablero, traerEspacio } from './espacios'
import { cosasDe, espacioNuevo, ponerCosa } from './model/espacio'
import { apuntar, documentoNuevo, fusionar, iguales, leerDocumento, mediosDe, nombreDe, poner, ponerVersion, soltarTurno, textoDe, tomarTurno, versionDe, type Documento, type Persona } from './model/nube'
import type { ProjectFile } from './model/project'
import { cambiarTarjeta, carpetasDe, comentar, crearCarpeta, crearTarjeta, estadosDe, guardarEn, moverTarjeta, tableroNuevo } from './model/tablero'
import { abrirInvitacion, ahora, borrarTablero, cargarTableros, invitacion, ponerTableroCompartido, salirDeLaCuenta, sincronizarTablero, tocar, useNube, verTablero } from './nube'
import { nubeApi, type Enlace } from './nubeApi'
import { platform } from './platform'
import { setPref } from './preferences'
import { createProject, currentProject, loadProject, openStored, saveNow } from './projectFiles'
import { currentStep, markStep, sleep, state, until } from './selftest-shared'
import { setSubtitles, useStore } from './store'
import { setTheme } from './theme'

const ANA: Persona = { id: 'ana-2', nombre: 'Ana', correo: 'ana@ejemplo.test' }

/** Ana cambia un documento compartido en Drive. Como su aplicación: si se escribió a la vez y se pisó, lo vuelve a subir. */
async function ana(enlace: Enlace, nombre: string, cambio: (doc: Documento) => Documento): Promise<void> {
  const enDrive = async () => leerDocumento(JSON.parse((await nubeApi.leer(enlace.archivo)).texto!))!
  let hay = await enDrive()
  const suyo = cambio(hay)
  for (let vez = 0; vez < 6; vez++) {
    await nubeApi.escribir({ archivo: enlace.archivo }, nombre, JSON.stringify(fusionar(hay, suyo)))
    await sleep(400)
    hay = await enDrive()
    if (iguales(fusionar(hay, suyo), hay)) return
  }
  throw new Error('Lo de Ana no se queda en Drive.')
}

const textos = () => state().items.flatMap((it) => (it.title?.text ? [it.title.text] : []))
const boton = (texto: string) => [...document.querySelectorAll<HTMLButtonElement>('dialog[open] button')].find((b) => b.textContent?.trim() === texto)

export async function cloudSharing(): Promise<object> {
  const checks: Record<string, boolean | string> = {}
  try {
    setPref('saveMode', 'auto')
    await empezarNube()
    // Fuera lo que dejó la pasada anterior: su Google simulado ya no existe.
    await cargarTableros()
    for (const id of Object.keys(useNube.getState().tableros)) await borrarTablero(id)
    checks['al empezar no hay nadie dentro'] = (useNube.getState().disponible && !useNube.getState().cuenta) || JSON.stringify(useNube.getState().cuenta)

    markStep('un proyecto guardado, con su video')
    const datos = currentProject()
    await createProject('Anuncio')
    await loadProject(datos, state().projectId, 'Anuncio')
    setSubtitles([{ from: 0.2, to: 1.2, text: 'Uno' }])
    await saveNow()
    const id = state().projectId!
    const v = () => useCompartido.getState().vinculos[id]

    markStep('entrar desde «Compartir»')
    await until(() => Boolean(document.querySelector('.nube-boton')), 'el botón de compartir')
    document.querySelector<HTMLButtonElement>('.nube-boton')!.click()
    await until(() => Boolean(boton('Entrar con Google')), 'el botón de entrar')
    await platform.snap('nube-entrar')
    boton('Entrar con Google')!.click()
    await until(() => Boolean(useNube.getState().cuenta), 'entrar con Google', 20_000)
    checks['entra por el navegador y sabe quién es'] = useNube.getState().cuenta?.nombre === 'Prueba' || JSON.stringify(useNube.getState().cuenta)

    markStep('compartir el proyecto')
    await until(() => Boolean(boton('Compartir')), 'el botón «Compartir»')
    boton('Compartir')!.click()
    await until(() => Boolean(v()?.base) && !v().pendiente && !useCompartido.getState().subiendo, 'que suba el proyecto', 60_000)
    checks['sube una versión y el turno es de aquí'] = (versionDe(v().doc)?.numero === 1 && situacion(v()).mio) || JSON.stringify(v().doc.filas)
    checks['el video sube una vez, con su nombre'] = mediosDe(v().doc).map((m) => m.nombre).join() === 'cfr.mp4' || JSON.stringify(mediosDe(v().doc))
    const { texto: subido } = await nubeApi.leer(v().proyecto)
    const enDrive = JSON.parse(subido!) as ProjectFile
    checks['en Drive no va ninguna ruta de este equipo'] = (enDrive.media.includes('Medios/cfr.mp4') && !/[A-Z]:\\\\/.test(subido!)) || enDrive.media.join(' ')

    markStep('invitar')
    await until(() => Boolean(document.querySelector('.nube-invitar input')), 'el campo del correo')
    const correo = document.querySelector<HTMLInputElement>('.nube-invitar input')!
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(correo, ANA.correo)
    correo.dispatchEvent(new Event('input', { bubbles: true }))
    await sleep(150)
    boton('Invitar')!.click()
    await until(() => document.querySelectorAll('.nube-personas li').length === 2, 'que salga la persona invitada', 15_000)
    await platform.snap('nube-compartido')
    boton('Listo')!.click()

    markStep('cambiar y subir')
    setSubtitles([
      { from: 0.2, to: 1.2, text: 'Uno' },
      { from: 1.4, to: 2.4, text: 'Dos' },
    ])
    await sincronizarAhora()
    checks['un cambio sube como otra versión'] = versionDe(v().doc)?.numero === 2 || `versión ${versionDe(v().doc)?.numero}`
    checks['y queda dicho quién lo hizo'] = v().doc.historial[0]?.que === 'capas' || JSON.stringify(v().doc.historial[0])
    checks['el video no vuelve a subir'] = mediosDe(v().doc).length === 1 || `${mediosDe(v().doc).length}`

    markStep('el turno de Ana')
    await darTurno()
    checks['dar el turno lo deja libre'] = situacion(v()).turno === null || String(situacion(v()).turno)
    await ana(v().enlace, 'equipo.json', (doc) => tomarTurno(doc, ANA, ahora())!)
    await sincronizarAhora()
    checks['se ve que edita Ana'] = (situacion(v()).turno === 'Ana' && Boolean(document.querySelector('.nube-franja'))) || String(situacion(v()).turno)
    const antes = textos().join()
    setSubtitles([{ from: 0.2, to: 1.2, text: 'No debería entrar' }])
    await sleep(100)
    checks['mientras edita Ana no se cambia nada aquí'] = textos().join() === antes || textos().join()
    await platform.snap('nube-turno-de-ana')

    markStep('traer lo de Ana')
    const deAna = async (de: string, a: string) => {
      const { texto } = await nubeApi.leer(v().proyecto)
      await nubeApi.escribir({ archivo: v().proyecto }, 'proyecto.primecut', texto!.replaceAll(`"${de}"`, `"${a}"`))
      await ana(v().enlace, 'equipo.json', (doc) => apuntar(ponerVersion(doc, ANA, ahora()).doc, ANA, { que: 'capas', cuenta: [0, 0, 1] }, ahora()))
    }
    await deAna('Dos', 'Dos de Ana')
    await sincronizarAhora()
    checks['llega solo lo que hizo Ana'] = textos().includes('Dos de Ana') || textos().join()
    checks['el video sigue siendo el de aquí'] = state().order.length > 0 && !currentProject().media.some((m) => m.startsWith('Medios/')) ? true : currentProject().media.join(' ')
    checks['y el historial dice que fue Ana'] = v().doc.historial[0]?.nombre === 'Ana' || JSON.stringify(v().doc.historial[0])

    markStep('pedir el turno')
    await pedir()
    const { texto: pedido } = await nubeApi.leer(v().enlace.archivo)
    checks['a Ana le llega que se lo piden'] = /"pide":\[\{"quien":"prueba-1"/.test(pedido!) || 'no llegó'
    await ana(v().enlace, 'equipo.json', (doc) => soltarTurno(doc, ANA, ahora()))
    await sincronizarAhora()
    await until(() => situacion(v()).mio, 'que toque editar aquí', 20_000)
    await sleep(2500)

    markStep('los dos a la vez')
    setSubtitles([{ from: 0.2, to: 1.2, text: 'Lo mío' }])
    await saveNow()
    await deAna('Dos de Ana', 'Otra vez Ana')
    await sincronizarAhora()
    await until(() => state().projects.some((p) => p.name === 'Anuncio (mi versión)'), 'que se guarde mi versión aparte', 20_000)
    checks['si se toca a la vez entra lo de Drive'] = textos().includes('Otra vez Ana') || textos().join()
    const copia = state().projects.find((p) => p.name === 'Anuncio (mi versión)')!
    await openStored(copia.id)
    await until(() => state().projectId === copia.id && useCompartido.getState().id === null, 'abrir mi versión', 20_000)
    checks['y lo mío queda en otro proyecto'] = textos().includes('Lo mío') || textos().join()
    await until(() => situacion(v()).turno === null, 'que al salir se suelte el turno', 20_000)

    markStep('un tablero')
    await abrirTableros()
    await until(() => document.querySelectorAll('.niveles li').length === 4, 'que se explique qué va dentro de qué')
    await sleep(500)
    const nombre = document.querySelector<HTMLInputElement>('.proyecto-nombre')!
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(nombre, 'Café Luna')
    nombre.dispatchEvent(new Event('input', { bubbles: true }))
    await platform.snap('nube-niveles')
    await sleep(500)
    document.querySelector<HTMLButtonElement>('.tablero-empezar .primary')!.click()
    checks['el proyecto se crea con su nombre'] = nombreDe(useNube.getState().tableros[useNube.getState().activo!].doc) === 'Café Luna' || 'otro nombre'
    const tablero = useNube.getState().activo!
    const t = () => useNube.getState().tableros[tablero]
    const primero = estadosDe(t().doc)[0].id
    tocar(tablero, (doc, quien, en) => crearTarjeta(doc, primero, 'Reel de Navidad', quien, en).doc)
    // Dentro del proyecto, una carpeta; al verla solo salen sus videos.
    tocar(tablero, (doc, quien, en) => crearCarpeta(crearCarpeta(doc, 'Reels', quien, en).doc, 'Anuncios', quien, en).doc)
    const [reels, anuncios] = carpetasDe(t().doc)
    tocar(tablero, (doc, quien, en) => guardarEn(doc, estadosDe(doc)[0].tarjetas[0].id, reels.id, quien, en))
    const carpetaDe = (nombre: string) => [...document.querySelectorAll<HTMLButtonElement>('.tableros-carpeta button:not(.icon)')].find((b) => b.title === nombre)
    await until(() => Boolean(carpetaDe(anuncios.nombre)), 'que salgan sus carpetas')
    carpetaDe('Anuncios')!.click()
    await until(() => document.querySelectorAll('.video-ficha').length === 0, 'que la otra carpeta esté vacía')
    carpetaDe('Reels')!.click()
    await until(() => document.querySelectorAll('.video-ficha').length === 1, 'que la carpeta enseñe su video')
    checks['el proyecto tiene carpetas y ellas, sus videos'] = carpetasDe(t().doc).map((c) => `${c.nombre} ${c.cuantas}`).join() === 'Reels 1,Anuncios 0' || JSON.stringify(carpetasDe(t().doc))
    await sleep(300)
    await platform.snap('nube-carpeta')
    await sleep(500)
    document.querySelector<HTMLButtonElement>('.tableros-uno[data-activo] button')!.click()
    await until(() => document.querySelectorAll('.video-ficha').length === 1, 'que salga la tarjeta')
    useNube.setState({ dialogo: { clase: 'tablero', id: tablero } })
    await until(() => Boolean(boton('Compartir')), 'compartir el tablero')
    boton('Compartir')!.click()
    await until(() => Boolean(t().enlace) && document.querySelectorAll('.nube-personas li').length === 1, 'que se comparta el tablero', 20_000)
    boton('Listo')!.click()
    const tarjeta = estadosDe(t().doc)[0].tarjetas[0].id
    const segundo = estadosDe(t().doc)[1].id
    // A la vez: Ana la mueve y comenta, y aquí se le pone el cliente.
    await ana(t().enlace!, 'tablero.json', (doc) => comentar(moverTarjeta(doc, tarjeta, segundo, null, ANA, ahora()), tarjeta, 'Aprobado', ANA, ahora()))
    tocar(tablero, (doc, quien, en) => cambiarTarjeta(doc, tarjeta, { cliente: 'Luna' }, quien, en))
    await until(() => estadosDe(t().doc)[1].tarjetas.length === 1 && !t().enlace?.pendiente, 'que se junten los dos cambios', 20_000)
    const junta = estadosDe(t().doc)[1].tarjetas[0]
    checks['lo de Ana y lo de aquí se juntan'] = (junta.cliente === 'Luna' && junta.comentarios === 1) || JSON.stringify(junta)
    const { texto: tableroEnDrive } = await nubeApi.leer(t().enlace!.archivo)
    checks['y en Drive queda todo'] = (tableroEnDrive!.includes('Luna') && tableroEnDrive!.includes('Aprobado')) || 'falta algo'
    await sleep(500)
    await platform.snap('nube-tablero')
    await sleep(700)
    const guardado = (await nubeApi.tableros()).find((d) => leerDocumento(d.doc)?.id === tablero)
    checks['el tablero está guardado en el equipo'] = Boolean(guardado && JSON.stringify(guardado).includes('Aprobado')) || 'no está'

    markStep('unirse a un tablero de Ana')
    const suyo = tableroNuevo('De Ana', 'blanco', ANA, ahora())
    const carpeta = await nubeApi.carpeta('oculto De Ana')
    const { id: archivo } = await nubeApi.escribir({ carpeta }, 'oculto.json', JSON.stringify(suyo))
    checks['lo de otra persona no se ve sin elegirlo'] = (await nubeApi.meta([archivo])).archivos[0] === null || 'se ve'
    const { doc, enlace } = await abrirInvitacion(invitacion('De Ana', { carpeta, archivo, edita: true, comparte: true, huella: null, pendiente: false }))
    ponerTableroCompartido(doc, enlace)
    await sincronizarTablero(doc.id)
    checks['con la invitación se abre'] = textoDe(useNube.getState().tableros[doc.id].doc, 'doc', 'nombre') === 'De Ana' || 'no se abrió'

    markStep('un espacio de equipo')
    const espacio = (await crearEspacio('Estudio'))!
    const e = () => useNube.getState().tableros[espacio]
    const dentro = crearTablero('Del equipo', 'videos', espacio)
    await until(() => useNube.getState().tableros[dentro]?.enlace?.espacio === espacio, 'que el tablero entre en el espacio', 20_000)
    checks['el tablero va en la carpeta del espacio'] = useNube.getState().tableros[dentro].enlace!.carpeta === e().enlace!.carpeta || 'en otra'
    await until(() => !e().enlace!.pendiente, 'que suba el espacio', 20_000)
    const { texto: indice } = await nubeApi.leer(e().enlace!.archivo)
    checks['y todo el equipo lo ve en el índice'] = cosasDe(leerDocumento(JSON.parse(indice!))!).map((c) => c.nombre).join() === 'Del equipo' || indice!
    // Lo de dentro son videos de verdad: el que no se ha empezado se crea al abrirlo y, compartido, se queda en su sitio.
    const enCarpeta = () => estadosDe(useNube.getState().tableros[dentro].doc).flatMap((x) => x.tarjetas)
    tocar(dentro, (doc, quien, en) => crearTarjeta(doc, estadosDe(doc)[0].id, 'Reel nuevo', quien, en).doc)
    await abrirProyecto(dentro, enCarpeta()[0])
    checks['un video del proyecto se abre en el editor'] = (state().project === 'Reel nuevo' && state().screen === 'editor' && enCarpeta()[0].proyecto?.id === state().projectId && !useNube.getState().abierta) || `${state().project}, ${JSON.stringify(enCarpeta())}`
    await compartirProyecto(dentro)
    checks['compartirlo en su proyecto no lo repite'] = (enCarpeta().length === 1 && Boolean(enCarpeta()[0].proyecto?.codigo)) || JSON.stringify(enCarpeta())
    checks['y va dentro del espacio'] = useCompartido.getState().vinculos[state().projectId!]?.enlace.espacio === espacio || 'fuera'
    await abrirTableros()
    // Ana mete uno suyo: llega solo. Y otro que Google no deja ver: se ofrece abrirlo.
    const meterAna = async (nombre: string, titulo: string) => {
      const doc = tableroNuevo(titulo, 'videos', ANA, ahora())
      const { id: archivo } = await nubeApi.escribir({ carpeta: e().enlace!.carpeta }, nombre, JSON.stringify(doc))
      await ana(e().enlace!, 'espacio.json', (d) => ponerCosa(d, { id: doc.id, clase: 'tablero', nombre: titulo, carpeta: e().enlace!.carpeta, archivo }, ANA, ahora()))
      return doc.id
    }
    const deAnaEnEspacio = await meterAna('Reels.json', 'Reels')
    const cerrado = await meterAna('oculto-reels.json', 'Cerrado')
    await sincronizarTablero(espacio)
    await traerEspacio(espacio, true)
    checks['lo que mete Ana llega solo'] = Boolean(useNube.getState().tableros[deAnaEnEspacio]) || 'no llegó'
    checks['lo que Google no deja ver se ofrece'] = (useNube.getState().cerrados[espacio]?.length === 1 && !useNube.getState().tableros[cerrado]) || JSON.stringify(useNube.getState().cerrados)
    await until(() => Boolean(document.querySelector('.tableros-faltan')), 'el botón de ver lo que falta')
    document.querySelector<HTMLButtonElement>('.tableros-faltan')!.click()
    await until(() => Boolean(useNube.getState().tableros[cerrado]), 'que al elegirlo se vea', 20_000)
    checks['y al elegirlo se ve'] = !useNube.getState().cerrados[espacio]?.length || 'sigue cerrado'
    await compartirTablero(dentro, espacio)
    checks['un espacio se entiende al leerlo'] = leerDocumento(JSON.parse(JSON.stringify(espacioNuevo('x', ANA, 1))))?.clase === 'espacio'

    markStep('mandar un video al cliente')
    const uso = () => useNube.getState().tableros[tablero]
    const laTarjeta = () => estadosDe(uso().doc).flatMap((x) => x.tarjetas).find((x) => x.id === tarjeta)!
    checks['el espacio nuevo queda a la vista, con sus tableros'] = (useNube.getState().lugar === espacio && document.querySelectorAll('.tableros-uno[data-activo]').length === 3) || `${useNube.getState().lugar}, ${document.querySelectorAll('.tableros-uno[data-activo]').length}`
    await platform.snap('nube-espacio')
    verTablero(tablero)
    const video = (await nubeApi.elegirVideo())!
    await enviarAlCliente({ tablero, tarjeta: laTarjeta() }, video)
    const mandado = laTarjeta().video?.archivo
    checks['el video sube y queda con el cliente'] = Boolean(mandado && !laTarjeta().revision) || state().notice || 'no subió'
    // El cliente solo puede comentar (y lo hace el Google simulado) si el enlace se le abrió para eso.
    await mirarClientes(0)
    checks['lo que comenta llega a la tarjeta'] = (laTarjeta().revision?.es === 'cambios' && laTarjeta().comentarios === 2) || JSON.stringify(laTarjeta())
    await enviarAlCliente({ tablero, tarjeta: laTarjeta() }, video)
    checks['otra versión conserva el enlace'] = (laTarjeta().video?.archivo === mandado && laTarjeta().revision === null) || JSON.stringify(laTarjeta().video)
    await mirarClientes(0)
    checks['si escribe «Aprobado» queda aprobada'] = laTarjeta().revision?.es === 'aprobada' || JSON.stringify(laTarjeta().revision)
    // Las dos vistas: por columnas y, dentro de su carpeta, con sus datos abiertos.
    document.querySelector<HTMLButtonElement>('.tablero-vistas button:last-child')!.click()
    await until(() => document.querySelectorAll('.columna .tarjeta').length === 1, 'que se vean las columnas')
    await sleep(300)
    await platform.snap('nube-columnas')
    await sleep(500)
    document.querySelector<HTMLButtonElement>('.tablero-vistas button:first-child')!.click()
    carpetaDe('Reels')!.click()
    await until(() => document.querySelectorAll('.video-ficha').length > 0, 'que se vean las portadas')
    const menu = async (opcion: string) => {
      document.querySelector<HTMLButtonElement>('.video-ficha header .menu-button')!.click()
      await sleep(250)
      const boton = [...document.querySelectorAll<HTMLButtonElement>('.menu-list [role="menuitem"]')].find((b) => b.textContent?.trim() === opcion)
      if (!boton) throw new Error(`el menú del video no tiene «${opcion}»`)
      await platform.snap('nube-menu')
      boton.click()
      await sleep(400)
    }
    const fichas = () => document.querySelectorAll('.video-ficha').length
    const cuantas = fichas()
    await menu('Duplicar')
    await until(() => fichas() === cuantas + 1, 'que se duplique el video')
    checks['un video se duplica en su carpeta'] = [...document.querySelectorAll('.video-ficha strong')].some((e) => e.textContent?.includes('(copia)')) || 'sin copia'
    await menu('Detalles')
    await platform.snap('nube-cliente')
    await sleep(500)
    setTheme('light')
    await sleep(400)
    await platform.snap('nube-claro')
    await sleep(500)
    setTheme('dark')
    cerrarTableros()

    markStep('salir')
    await salirDeLaCuenta()
    checks['al salir no queda nadie dentro'] = useNube.getState().cuenta === null || 'sigue dentro'
    // Sin cuenta, un documento nuevo sigue sirviendo: los tableros no la necesitan.
    checks['los tableros siguen aquí sin cuenta'] = [tablero, espacio, dentro].every((t) => t in useNube.getState().tableros) && poner(documentoNuevo('tablero'), 'doc', { nombre: 'x' }, 'local', 1).v === 1
    useStore.setState({ notice: null })
    return { checks }
  } catch (e) {
    return { checks: { ...checks, [`se paró en: ${currentStep()}`]: (e as Error).message }, notice: state().notice }
  }
}
