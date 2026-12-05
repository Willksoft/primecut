/** La prueba de configuración, guardado y recuperación. Parte de la autoprueba de la aplicación (selftest.ts, que las llama). */
import { platform } from './platform'
import { resetPrefs, setPref, usePrefs } from './preferences'
import { loadReady, READY } from './model/ready'
import type {} from './model/connected'
import {
  hasChanges,
  projectCanvas,
  addTitle,
  goHome,
  saveProject,
  createProject,
  openStored,
  openReady } from './store'

import { sleep, state, until } from './selftest-shared'

export async function settingsAndSaving(): Promise<object> {
  await loadReady()
  const checks: Record<string, boolean | string> = {}
  const button = (text: string, inside = 'body') => [...document.querySelectorAll<HTMLButtonElement>(`${inside} button`)].find((b) => b.textContent?.trim() === text)
  const press = (text: string, inside?: string) => button(text, inside)!.click()
  const asked = () => until(() => document.querySelector('dialog.confirm') !== null, 'la pregunta', 5000)
  const type = async (selector: string, value: string) => {
    const input = document.querySelector<HTMLInputElement>(selector)!
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await sleep(300)
  }
  const titles = () => state().items.filter((i) => i.title && !i.title.graphic).length
  resetPrefs()
  localStorage.removeItem('shortcuts')
  for (const old of await platform.projects()) await platform.deleteProject(old.id)

  await goHome()
  await sleep(600)
  // Nada se sale ni se corta: se mira apartado por apartado, también en una ventana pequeña.
  const spilled = (root: string) => {
    const box = document.querySelector(root)!.getBoundingClientRect()
    return [...document.querySelectorAll<HTMLElement>(`${root} :is(button, select, strong, span, p, summary, h3, dt, kbd, li, label)`)]
      .filter((el) => el.offsetParent && el.clientWidth > 0)
      .filter((el) => el.getBoundingClientRect().right > box.right + 1 || (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX === 'visible'))
      .map((el) => `${el.tagName} «${el.textContent?.trim().slice(0, 30)}»`)
  }
  press('Configuración', '.home-bar')
  await sleep(500)
  await platform.snap('ajustes-general')
  for (const [tab, name] of [['Guardado', 'ajustes-guardado'], ['Edición', 'ajustes-edicion'], ['Exportación', 'ajustes-exportacion'], ['Ayuda', 'ajustes-ayuda']]) {
    press(tab, '.settings nav')
    await sleep(300)
    await platform.snap(name)
  }
  await type('.help-search input', 'logo')
  const found = [...document.querySelectorAll('.help-topics summary')].map((s) => s.textContent)
  checks['la ayuda se busca'] = (found.length > 0 && found.length < 12 && found.includes('Poner mi logo')) || found.join(', ')
  await type('.help-search input', '')
  checks['la ayuda es completa'] = document.querySelectorAll('.help-topics summary').length >= 50 || `${document.querySelectorAll('.help-topics summary').length}`
  press('Exportar', '.help-categories')
  await sleep(300)
  checks['la ayuda se filtra por categoría'] = document.querySelectorAll('.help-topics section').length === 1
  document.querySelector<HTMLElement>('.help-topics summary')!.click()
  await sleep(400)
  await platform.snap('ajustes-ayuda-tema')
  press('Todas', '.help-categories')

  for (const [width, height] of [[1366, 700], [860, 560]]) {
    await platform.device(width, height, 1)
    await sleep(600)
    const bad: string[] = []
    for (const tab of ['General', 'Apariencia', 'Guardado', 'Edición', 'Exportación', 'Atajos', 'Ayuda']) {
      press(tab, '.settings nav')
      await sleep(350)
      const page = document.querySelector<HTMLElement>('.settings-page')!
      if (page.scrollWidth > page.clientWidth + 1) bad.push(`${tab}: se desplaza de lado`)
      bad.push(...spilled('.settings-page').map((s) => `${tab}: ${s}`), ...spilled('.settings nav'))
      await platform.snap(`tam-${width}-${tab.normalize('NFD').replace(/[^A-Za-z]/g, '')}`)
    }
    checks[`ajustes sin desbordes a ${width}×${height}`] = bad.length === 0 || bad.slice(0, 8).join(' | ')
  }
  press('General', '.settings nav')
  press('Guardado', '.settings nav')
  await sleep(200)
  press('Preguntarme', '.settings-page')
  checks['elegir preguntar'] = usePrefs.getState().saveMode === 'ask'
  document.querySelector<HTMLDialogElement>('dialog.help')!.close()

  await createProject('Prueba de guardado')
  const first = state().projectId!
  addTitle()
  await sleep(1500)
  checks['avisa de cambios sin guardar'] = (state().unsaved && document.querySelector('.unsaved') !== null) || `${state().unsaved} ${titles()}`
  checks['deja copia de recuperación'] = localStorage.getItem(`recovery:${first}`) !== null
  await platform.snap('editor-sin-guardar')

  let leaving = goHome()
  await asked()
  await platform.snap('pregunta-guardar')
  checks['tres salidas'] = Boolean(button('Cancelar', 'dialog.confirm') && button('No guardar', 'dialog.confirm') && button('Guardar', 'dialog.confirm'))
  press('Cancelar', 'dialog.confirm')
  await leaving
  checks['cancelar se queda'] = state().screen === 'editor' && titles() === 1

  await saveProject()
  await sleep(300)
  checks['guardar quita el aviso'] = !state().unsaved && !hasChanges() && localStorage.getItem(`recovery:${first}`) === null

  addTitle()
  await sleep(900)
  leaving = goHome()
  await asked()
  press('No guardar', 'dialog.confirm')
  await leaving
  checks['no guardar va al inicio'] = state().screen === 'home'
  await openStored(first)
  checks['lo no guardado se descartó'] = titles() === 1 || `${titles()}`

  await createProject('Para descartar')
  addTitle()
  await sleep(900)
  leaving = goHome()
  await asked()
  press('No guardar', 'dialog.confirm')
  await leaving
  const names = (await platform.projects()).map((p) => p.name)
  checks['un proyecto nuevo sin guardar no se queda'] = (names.length === 1 && names[0] === 'Prueba de guardado') || names.join(', ')

  // Una copia de recuperación que quedó de un cierre brusco.
  await openStored(first)
  addTitle()
  await sleep(900)
  const lost = localStorage.getItem(`recovery:${first}`)!
  leaving = goHome()
  await asked()
  press('No guardar', 'dialog.confirm')
  await leaving
  localStorage.setItem(`recovery:${first}`, lost)
  const opening = openStored(first)
  await asked()
  press('Recuperar', 'dialog.confirm')
  await opening
  await sleep(600)
  checks['recuperar los cambios'] = (titles() === 2 && state().unsaved) || `${titles()} ${state().unsaved}`

  setPref('saveMode', 'auto')
  await sleep(600)
  checks['volver a automático guarda'] = !hasChanges()
  leaving = goHome()
  await leaving
  await openStored(first)
  checks['automático no pregunta y conserva'] = titles() === 2 || `${titles()}`

  checks['el nombre va sobre el visor'] = document.querySelector('.viewer .viewer-title h1')?.textContent === 'Prueba de guardado' && !document.querySelector('.bar h1')
  await platform.snap('visor-con-nombre')
  document.querySelector<HTMLElement>('header [aria-label="Configuración"]')!.click()
  await sleep(500)
  checks['la configuración abre en el proyecto'] = document.querySelector('dialog.help .settings nav [aria-current="page"]')?.textContent === 'Proyecto' || 'no abrió en Proyecto'
  checks['configuración del proyecto sin desbordes'] = spilled('dialog.help .settings-page').join(' | ') || true
  await platform.snap('configuracion-proyecto')
  await type('#project-title', 'Nombre nuevo')
  document.querySelector('#project-title')!.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
  const pick = async (selector: string, value: string) => {
    const select = document.querySelector<HTMLSelectElement>(selector)!
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, value)
    select.dispatchEvent(new Event('change', { bubbles: true }))
    await sleep(500)
  }
  checks['ya no pide duración'] = !document.querySelector('#project-seconds')
  await pick('#project-resolution', '720')
  await pick('#project-fps', '25')
  document.querySelector<HTMLDialogElement>('dialog.help')!.close()
  await sleep(300)
  const frame = projectCanvas()
  checks['nombre, resolución y fotogramas'] = (state().project === 'Nombre nuevo' && state().fps === 25 && Math.min(frame.width, frame.height) === 720) || `${state().project} ${state().fps} ${frame.width}×${frame.height}`
  const id = state().projectId!
  await goHome()
  await openStored(id)
  checks['se guardan con el proyecto'] = (state().fps === 25 && state().resolution === 720) || `${state().fps} ${state().resolution}`

  const mine = (await platform.soundLibrary()).sounds.filter((s) => s.group === 'Audio original')
  checks['el audio de las plantillas llega a la biblioteca'] = mine.length === 19 || `${mine.length}`
  // Los sonidos que piden las plantillas y los proyectos listos, por grupo.
  const library = (await platform.soundLibrary()).sounds
  const inGroup = (group: string) => library.filter((s) => s.group === group).length
  checks['los sonidos de las plantillas llegan a la biblioteca'] = (inGroup('Premium verde') === 7 && inGroup('Premium naranja') === 7 && inGroup('SFX nocturno') >= 5 && inGroup('Transiciones') >= 6) || [inGroup('Premium verde'), inGroup('Premium naranja'), inGroup('SFX nocturno'), inGroup('Transiciones')].join()
  const swiss = READY.find((r) => r.id === 'swiss')!
  await openReady(swiss.name, swiss.plan)
  await sleep(2500)
  const heard = state().items.filter((i) => i.lane < 0).map((i) => state().media[i.mediaId]?.info.name)
  checks['la plantilla suena'] = heard.includes('Postales de Suiza.m4a') || heard.join(', ')
  const sounds = (await platform.soundLibrary()).sounds
  checks['los efectos propios llegan con nombre limpio'] =
    sounds.some((s) => s.group === 'Botones e interfaz' && s.name === 'Button 2') || `${sounds.filter((s) => s.group === 'Botones e interfaz').length}`
  const music = READY.find((r) => r.id === 'music')!
  await openReady(music.name, music.plan)
  await sleep(2500)
  const played = state().items.filter((i) => i.lane < 0).map((i) => state().media[i.mediaId]?.info.name)
  checks['y el anuncio de música, con la suya'] = played.includes('Tu sonido.m4a') || played.join(', ')

  resetPrefs()
  return { checks }
}
