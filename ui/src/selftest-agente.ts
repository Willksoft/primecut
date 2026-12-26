/**
 * «agente»: la pantalla «Agente» de punta a punta con el harness de verdad y el guion simulado (sin
 * red ni clave): un video nuevo, otro encargo sobre él, abrirlo en el editor, un cambio sobre el
 * proyecto abierto que entra solo, «Deshacer lo del agente» y qué pasa si la persona toca el proyecto
 * mientras trabaja; y traducir los subtítulos con ese mismo modelo. Parte de la autoprueba de la aplicación (selftest.ts, que la llama).
 */
import { startAgente, useAgente, vista } from './agente'
import { DENUNCIAR_IA } from './denunciar'
import { platform } from './platform'
import { setPref } from './preferences'
import { currentStep, markStep, sleep, state, until } from './selftest-shared'
import { setSubtitles, useStore } from './store'
import { TITLE } from './model/title'

const boton = (texto: string) =>
  [...document.querySelectorAll<HTMLButtonElement>('.agente button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === texto)

/** Escribe en el campo de abajo como la persona y lo manda con el botón redondo. */
/** El botón «Agente» despliega dos opciones: esta es la segunda. */
async function abrirDesdeElMenu() {
  document.querySelector<HTMLButtonElement>('header .agente-boton')!.click()
  const opcion = () => [...document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')].find((b) => b.textContent === 'Abrir harness')
  await until(() => Boolean(opcion()), 'que salga el menú del agente')
  opcion()!.click()
}

async function escribir(texto: string): Promise<void> {
  const campo = document.querySelector<HTMLTextAreaElement>('.agente textarea')!
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(campo, texto)
  campo.dispatchEvent(new Event('input', { bubbles: true }))
  await sleep(150)
  boton('Enviar')!.click()
}

const textos = () => state().items.flatMap((it) => (it.title?.text ? [it.title.text] : []))
const v = () => vista(useAgente.getState())
const turnos = () => v().turnos
const terminado = (n: number) => () => turnos().length === n && !v().trabajando && Boolean(turnos()[n - 1]?.resumen)
const bitacora = () => document.querySelector('.agente-lista')?.textContent ?? ''

export async function agentScreen(): Promise<object> {
  const checks: Record<string, boolean | string> = {}
  // Lo comprobado hasta un fallo también va en el informe.
  try {
    // En la autoprueba el canal del agente no arranca solo (main.tsx): se abre aquí.
    // Sin lo que dejaron otras pasadas: las conversaciones se guardan en el perfil de la ventana.
    localStorage.removeItem('primecut.agente.conversaciones')
    startAgente()
    // Sin preguntas al cambiar de proyecto: se guarda solo.
    setPref('saveMode', 'auto')
    await platform.agentSaveSettings('simulado', 'guion')

    markStep('abrir la pantalla')
    await abrirDesdeElMenu()
    await until(() => Boolean(document.querySelector('.agente')), 'que se abra la pantalla del agente')
    await until(() => Boolean(useAgente.getState().ajustes), 'leer los ajustes del agente')
    // Con un proyecto guardado y con algo, la conversación nueva es sobre él; si no, un proyecto nuevo.
    const conAlgo = Boolean(state().projectId) && state().items.length + state().clips.length > 0
    checks['la conversación nueva empieza sobre lo abierto'] = v().modo === (conAlgo ? 'proyecto' : 'nuevo') || `${v().modo} (proyecto ${String(state().projectId)})`
    checks['el modelo elegido se ve abajo, sin guiones'] = /guion/i.test(document.querySelector('.agente-modelo')?.textContent ?? '') || document.querySelector('.agente-modelo')?.textContent || 'sin botón'
    // El modelo y su clave: la lista de modelos del proveedor sale en el panel.
    document.querySelector<HTMLButtonElement>('.agente-modelo')!.click()
    await until(() => document.querySelectorAll('.agente-modelos [role="option"]').length > 0, 'que salga la lista de modelos', 30_000)
    checks['el panel del modelo marca el elegido'] = Boolean(document.querySelector('.agente-modelos [aria-selected="true"]')) || document.querySelector('.agente-ajustes-nota')?.textContent || 'sin elegido'
    // El permiso para otras IA del equipo vive aquí, explicado, y no en la cabecera del editor.
    checks['«Otras IA» está en los ajustes del agente, explicado'] =
      ((document.querySelector('.agente-otras p')?.textContent?.length ?? 0) > 40 && !document.querySelector('header .ai-badge')) || 'falta el apartado o sigue el botón de la cabecera'
    await platform.snap('agente-otras-ia')
    // Otro proveedor (sin clave en la prueba): salen los modelos que conoce, con su logo y su nombre sin guiones.
    document.querySelector<HTMLButtonElement>('.agente-proveedor')!.click()
    await sleep(150)
    ;[...document.querySelectorAll<HTMLButtonElement>('.dropdown-list [role="option"]')].find((b) => b.textContent?.includes('OpenCode Go'))!.click()
    await until(() => document.querySelectorAll('.agente-modelos [role="option"]').length > 5, 'que salgan los modelos de OpenCode Go', 60_000).catch((e: Error) => {
      throw new Error(`${e.message}. En pantalla: ${document.querySelector('.agente-ajustes')?.textContent?.slice(0, 400) ?? 'sin panel'}`)
    })
    const nombres = [...document.querySelectorAll('.agente-modelo-nombre')].map((e) => e.textContent ?? '')
    checks['los nombres van sin guiones'] = (nombres.includes('DeepSeek V4.1 Flash 1017') && !nombres.some((n) => n.includes('-'))) || nombres.slice(0, 8).join(' | ')
    checks['cada modelo lleva su logo'] = document.querySelectorAll('.agente-modelos .logo-modelo:not(.logo-modelo-vacio)').length === document.querySelectorAll('.agente-modelos [role="option"]').length || 'faltan logos'
    await platform.snap('agente-modelos')
    boton('Cancelar')!.click()
    await sleep(150)
    await platform.snap('agente-vacio')

    markStep('un saludo no monta nada: pregunta')
    const proyectoNuevo = () => [...document.querySelectorAll<HTMLButtonElement>('.agente-accion')].find((b) => b.textContent?.trim() === 'Video nuevo')!.click()
    proyectoNuevo()
    await sleep(200)
    await escribir('hola')
    await until(() => turnos().length === 1 && !v().trabajando && Boolean(turnos()[0].resumen), 'que conteste al saludo', 120_000)
    const saludoFin = turnos()[0].resumen!
    checks['a «hola» pregunta en vez de montar'] = (saludoFin.estado === 'pregunta' && !v().resultado) || `${saludoFin.estado} resultado=${String(Boolean(v().resultado))}`
    checks['y propone por dónde empezar'] = document.querySelectorAll('.agente-sugerencias button').length >= 2 || 'sin sugerencias'
    const lado = (sel: string) => {
      const el = document.querySelector(sel)
      return el ? getComputedStyle(el).alignSelf : 'no está'
    }
    checks['lo tuyo a la derecha y lo del agente a la izquierda'] = (/end$/.test(lado('.agente-dicho')) && /start$/.test(lado('.agente-resumen'))) || `${lado('.agente-dicho')} / ${lado('.agente-resumen')}`
    await sleep(500)
    await platform.snap('agente-pregunta')

    markStep('video nuevo')
    proyectoNuevo()
    await sleep(200)
    const abiertoAntes = state().projectId
    const itemsAntes = state().items.length
    await escribir('Un video de prueba para la cafetería')
    await until(() => v().trabajando || turnos().length > 0, 'que el agente empiece')
    // El panel de la derecha mientras monta (el visor y el timeline del proyecto), para enseñarlo. Si el guion
    // acaba antes de entregar algo, no hay captura: no es un fallo.
    const visorVivo = () => Boolean(document.querySelector('.agente-visor canvas:not([hidden])'))
    const viendo = () => v().trabajando && visorVivo()
    await until(() => viendo() || terminado(1)(), 'que enseñe lo que va montando', 180_000)
    if (viendo()) {
      checks['la lista dice «trabajando» sin puntos'] =
        (Boolean(document.querySelector('.agente-conv .agente-vivo')) && !document.querySelector('.agente-lado .agente-puntos')) || 'sin palabra o con puntos'
      await platform.snap('agente-trabajando')
    }
    await until(terminado(1), 'que el agente termine el video nuevo', 180_000)
    const primero = turnos()[0].resumen!
    checks['el video nuevo termina revisado'] = (primero.estado === 'terminado' && primero.existeProyecto) || JSON.stringify(primero).slice(0, 300)
    checks['la bitácora lo cuenta en frases'] = (bitacora().includes('Creó el video') && bitacora().includes('Listo y revisado')) || bitacora().slice(0, 300)
    // El visor reproduce el proyecto: darle a reproducir hace avanzar el reloj.
    const reloj = () => document.querySelector('.agente-visor-reloj')?.textContent ?? ''
    checks['el visor tiene el proyecto para reproducir'] = (visorVivo() && Boolean(boton('Reproducir'))) || 'sin visor'
    const antesDePlay = reloj()
    boton('Reproducir')?.click()
    await until(() => reloj() !== antesDePlay, 'que avance el visor', 10_000).catch(() => undefined)
    checks['al darle a reproducir avanza'] = reloj() !== antesDePlay || reloj()
    await sleep(600)
    await platform.snap('agente-visor')
    boton('Pausar')?.click()
    checks['el timeline del agente (el del editor) trae sus capas'] = Number(document.querySelector<HTMLElement>('.agente-tl')?.dataset.capas ?? 0) > 0 || 'vacío'
    checks['el proyecto abierto no se tocó'] = (state().projectId === abiertoAntes && state().items.length === itemsAntes) || 'cambió'
    checks['la conversación sale en la barra lateral'] = [...document.querySelectorAll('.agente-conv span')].some((e) => /cafeter/i.test(e.textContent ?? '')) || 'no sale'
    checks['lo creado por la IA se puede denunciar'] = (document.querySelectorAll('.agente-cuenta button').length === turnos().length && DENUNCIAR_IA.startsWith('https://primecutpro.app/')) || 'sin «Denunciar contenido»'
    checks['ofrece abrirlo o descartarlo'] = (Boolean(boton('Abrir en el editor')) && Boolean(boton('Descartar'))) || 'faltan botones'
    await platform.snap('agente-nuevo')

    markStep('otro encargo sobre el video nuevo')
    await escribir('Ahora con el horario abajo')
    await until(terminado(2), 'que termine el segundo encargo', 180_000)
    const segundo = turnos()[1].resumen!
    checks['el segundo encargo sigue sobre el mismo video'] = (segundo.estado === 'terminado' && bitacora().includes('Leyó el video')) || bitacora().slice(-300)

    markStep('abrir en el editor')
    const resultado = v().resultado
    boton('Abrir en el editor')!.click()
    await until(() => !useAgente.getState().abierta && state().projectId !== abiertoAntes, 'que se abra el video del agente', 60_000)
    checks['se abre como proyecto y la conversación queda dentro de él'] = (v().modo === 'proyecto' && v().proyectoId === state().projectId) || `${v().modo} ${String(v().proyectoId)}`
    checks['trae lo que montó, con los dos encargos'] = textos().some((t) => /horario abajo/i.test(t)) || textos().join(' | ')
    // El fondo va en la pista principal, no flotando encima de un hueco vacío.
    checks['la pista principal lleva el fondo'] = state().clips.some((c) => c.mediaId === TITLE) || state().clips.map((c) => c.mediaId).join(' ')
    await until(() => state().projects.some((p) => p.id === state().projectId), 'que salga en «Tus videos»', 10_000).catch(() => undefined)
    checks['está en «Tus videos»'] = state().projects.some((p) => p.id === state().projectId) || 'no aparece'
    checks['el resultado sigue en la carpeta del agente'] = Boolean(resultado)

    markStep('cambio sobre el proyecto abierto')
    await abrirDesdeElMenu()
    await until(() => Boolean(document.querySelector('.agente')), 'volver a abrir la pantalla')
    const antes = textos().join(' | ')
    const cuantas = state().items.length
    const pasado = state().past.length
    await escribir('Pon el precio grande')
    await until(terminado(3), 'que termine el cambio sobre el proyecto', 180_000)
    await until(() => v().aplicado, 'que el cambio entre en el proyecto', 20_000)
    checks['entra solo en el proyecto abierto'] = textos().some((t) => /precio/i.test(t)) || textos().join(' | ')
    checks['como un solo paso de deshacer'] = state().past.length === pasado + 1 || `${pasado} → ${state().past.length}`
    checks['la barra lateral lista el proyecto con su conversación'] = [...document.querySelectorAll('.agente-proyecto[data-elegido] .agente-proyecto-nombre span')].some((e) => e.textContent === state().project) || 'no aparece'
    checks['ofrece deshacerlo'] = Boolean(boton('Deshacer lo del agente')) || 'sin botón'
    await platform.snap('agente-proyecto')
    boton('Deshacer lo del agente')!.click()
    await until(() => !v().aplicado, 'deshacer lo del agente')
    checks['«Deshacer lo del agente» lo deja como estaba'] = (textos().join(' | ') === antes && state().items.length === cuantas) || textos().join(' | ')

    markStep('la persona toca el proyecto mientras trabaja')
    await escribir('Cambia el color del fondo')
    await until(() => v().trabajando, 'que empiece el cuarto encargo')
    // Un marcador puesto a mano mientras trabaja.
    useStore.setState((s) => ({ markers: [...s.markers, { id: 9001, at: 0.5, name: 'mío' }] }))
    await until(terminado(4), 'que termine el cuarto encargo', 180_000)
    await sleep(500)
    checks['si la persona cambió algo, pregunta'] = (v().conflicto && Boolean(boton('Dejar el mío'))) || `conflicto=${v().conflicto}`
    const marcadores = state().markers.length
    boton('Dejar el mío')?.click()
    await sleep(300)
    checks['«Dejar el mío» no toca nada'] = (state().markers.length === marcadores && !textos().some((t) => /color del fondo/i.test(t))) || textos().join(' | ')
    await platform.snap('agente-conflicto')

    markStep('otra conversación en el mismo proyecto')
    const proyecto = state().projectId
    ;[...document.querySelectorAll<HTMLButtonElement>('.agente-proyecto-fila .icon')].find((b) => b.getAttribute('aria-label')?.includes(state().project ?? '-'))!.click()
    await sleep(200)
    checks['«+» del proyecto empieza otra conversación sobre él'] = (v().conversacion === null && v().proyectoId === proyecto) || `${String(v().conversacion?.id)} ${String(v().proyectoId)}`
    await escribir('Añade el teléfono')
    await until(terminado(1), 'que termine la segunda conversación', 180_000)
    await until(() => v().aplicado, 'que el cambio de la segunda conversación entre', 20_000)
    const suyas = useAgente.getState().conversaciones.filter((c) => c.proyectoId === proyecto)
    checks['el proyecto tiene sus dos conversaciones'] = suyas.length === 2 || String(suyas.length)
    checks['y se ven dentro del proyecto en la barra lateral'] = document.querySelectorAll('.agente-proyecto[data-elegido] .agente-conv').length === 2 || String(document.querySelectorAll('.agente-proyecto[data-elegido] .agente-conv').length)
    checks['volver a la primera la enseña con su historia'] = await (async () => {
      ;[...document.querySelectorAll<HTMLButtonElement>('.agente-conv > button')].find((b) => /cafeter/i.test(b.textContent ?? ''))!.click()
      await sleep(200)
      return turnos().length === 4 || String(turnos().length)
    })()
    await sleep(900)
    checks['las conversaciones se guardan en este equipo'] = (localStorage.getItem('primecut.agente.conversaciones')?.length ?? 0) > 100 || 'no se guardaron'
    await platform.snap('agente-conversaciones')

    markStep('bienvenida con historia')
    const deAntes = useAgente.getState().activa
    boton('Nueva conversación')!.click()
    await sleep(300)
    const saludo = document.querySelector('.agente-bienvenida h1')?.textContent ?? ''
    checks['una conversación nueva saluda de nuevo'] = saludo.includes('de nuevo') || saludo || 'sin saludo'
    await platform.snap('agente-bienvenida')
    boton('Conversación anterior')!.click()
    await sleep(200)
    checks['«atrás» vuelve a la conversación de antes'] = useAgente.getState().activa === deAntes || String(useAgente.getState().activa)

    markStep('arrastrar archivos encima')
    // Un logo y un video arrastrados: se ofrece soltarlos como material o como referencia, y no entran al editor.
    const arrastrados = new DataTransfer()
    arrastrados.items.add(new File(['x'], 'logo.jpg', { type: 'image/jpeg' }))
    arrastrados.items.add(new File(['x'], 'referencia.mp4', { type: 'video/mp4' }))
    const arrastrar = (donde: Element, tipo: string) => donde.dispatchEvent(new DragEvent(tipo, { bubbles: true, cancelable: true, dataTransfer: arrastrados }))
    const enBiblioteca = state().order.length
    arrastrar(document.querySelector('.agente-centro')!, 'dragenter')
    await sleep(250)
    checks['al arrastrar archivos encima, ofrece material o referencia'] = document.querySelectorAll('.agente-soltar > div').length === 2 || String(document.querySelectorAll('.agente-soltar > div').length)
    await platform.snap('agente-soltar')
    arrastrar(document.querySelector('.agente-soltar > div')!, 'drop')
    await sleep(600)
    checks['soltarlos no los mete en el editor'] = (!document.querySelector('.agente-soltar') && state().order.length === enBiblioteca) || `${state().order.length - enBiblioteca} nuevos`

    markStep('volver al editor')
    boton('Volver al editor')!.click()
    await sleep(200)
    checks['«Volver al editor» cierra la pantalla'] = !document.querySelector('.agente') || 'sigue abierta'

    markStep('traducir los subtítulos')
    setSubtitles([
      { from: 0.2, to: 1.2, text: 'Welcome home.' },
      { from: 1.4, to: 2.4, text: 'Come in.' },
    ])
    useStore.setState({ section: 'captions', selection: [] })
    const traducir = () => document.querySelector<HTMLButtonElement>('.library .caption-translate')
    await until(() => Boolean(traducir()), 'que salga «Traducir»')
    const pasos = state().past.length
    traducir()!.click()
    await until(() => textos().includes('Traducido: Come in.'), 'que lleguen los subtítulos traducidos', 60_000)
    checks['los subtítulos salen traducidos, cada uno en su sitio'] =
      state().items.some((i) => i.title?.text === 'Traducido: Welcome home.' && Math.abs(i.at - 0.2) < 0.05) || textos().join(' | ')
    checks['y se deshacen de una vez'] = state().past.length === pasos + 1 || `${pasos} → ${state().past.length}`
    await platform.snap('subtitulos-traducidos')
    return { checks }
  } catch (e) {
    return { checks, error: (e as Error).message, paso: currentStep() }
  }
}
