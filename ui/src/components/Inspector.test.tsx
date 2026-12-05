/**
 * Pruebas de caracterización del inspector: para cada tipo de cosa que se puede elegir, sus tarjetas (con todas abiertas) y
 * cada pestaña de dentro, el HTML que sale queda guardado (carpeta __snapshots__). Sirven para partir o cambiar el componente por dentro con la certeza
 * de que por fuera sigue igual. Si un cambio es a propósito: `npx vitest run -u` y se revisa la diferencia en git.
 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, test } from 'vitest'
import type { MediaDto } from '../platform'
import { CHROMA } from '../model/chroma'
import { ADJUSTMENT, EFFECTS, FILTERS } from '../model/fx'
import { MASK } from '../model/mask'
import type { Item } from '../model/connected'
import { shaped } from '../model/shapes'
import { graphicTitle } from '../model/graphics'
import { newClip, type Clip } from '../model/timeline'
import { styled, TITLE } from '../model/title'
import { useStore, type Media } from '../store'
import { Inspector } from './Inspector'

let root: Root | null = null
let host: HTMLElement | null = null

afterEach(async () => {
  await act(async () => root?.unmount())
  host?.remove()
  root = null
  host = null
  useStore.setState({ clips: [], items: [], media: {}, order: [], selection: [], inspectorTab: 'video' })
  localStorage.clear()
})

/** El HTML sin lo que cambia de una vez a otra (los identificadores que reparte React). */
const clean = (html: string) =>
  html
    .replace(/:r[0-9a-z]+:/g, ':id:')
    .replace(/id="[^"]*:id:[^"]*"/g, 'id=":id:"')
    // La muestra de la animación avanza sola con el reloj: su momento no es parte de lo que se comprueba.
    .replace(/(<input[^>]*aria-label="Momento de la muestra")[^>]*>(<output[^>]*>)[^<]*(<\/output>)/g, '$1>$2momento$3')
    // Reproducir y Pausar dependen de si la muestra estaba en marcha al hacer la foto.
    .replace(/<button class="studio-play"[^>]*>[\s\S]*?<\/button>/g, '<button class="studio-play">Reproducir</button>')

function mediaDto(over: Partial<MediaDto>): MediaDto {
  return {
    id: 'm1',
    name: 'toma.mp4',
    path: 'C:/videos/toma.mp4',
    size: 1_000_000,
    duration: 8,
    width: 1920,
    height: 1080,
    codec: 'h264',
    fps: 30,
    hasAudio: true,
    videoStart: 0,
    audioOnly: false,
    previewUrl: null,
    previewSize: 0,
    preparing: null,
    peaksUrl: null,
    exportProblem: null,
    signature: '1920x1080',
    error: null,
    ...over,
  }
}

const medium = (over: Partial<MediaDto>): Media => ({ info: mediaDto(over) })
const layer = (clip: Clip, lane = 1, at = 0): Item => ({ ...clip, at, lane })
const titleClip = (title: Clip['title']): Clip => ({ ...newClip(TITLE, 3), muted: true, title })

async function mount(): Promise<HTMLElement> {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => root!.render(<Inspector />))
  return host
}

const all = (element: HTMLElement, selector: string) => [...element.querySelectorAll<HTMLElement>(selector)]
const titles = (element: HTMLElement) => all(element, '.section > header > .section-title').map((t) => t.textContent!.trim())
const press = (button: HTMLElement) => act(async () => button.click())

/** Abre todas las tarjetas, también las que aparecen al abrir otras. */
async function openAll(element: HTMLElement): Promise<void> {
  for (let n = 0; n < 4; n++) for (const title of all(element, '.section-title[aria-expanded="false"]')) await press(title)
}

/** Enseña lo elegido con todo abierto: sus tarjetas, el HTML y cada pestaña de dentro de una tarjeta. */
async function everyCard(): Promise<{ names: string[]; pages: Record<string, string> }> {
  const element = await mount()
  await openAll(element)
  const pages: Record<string, string> = { todo: clean(element.innerHTML) }
  const inner = all(element, '.card-tabs [role=tab]').map((t) => [t.closest<HTMLElement>('.section')!.dataset.card!, t.textContent!.trim()])
  for (const [card, name] of inner) {
    const find = () => element.querySelector<HTMLElement>(`.section[data-card="${card}"]`)!
    await press(all(find(), '.card-tabs [role=tab]').find((t) => t.textContent!.trim() === name)!)
    pages[`${card} · ${name}`] = clean(find().innerHTML)
  }
  return { names: titles(element), pages }
}

const scenes: Record<string, () => void> = {
  'un texto': () => {
    const item = layer(titleClip(styled('title', 'Hola mundo')))
    useStore.setState({ items: [item], selection: [item.id] })
  },
  'una forma': () => {
    const item = layer(titleClip(shaped('rect')))
    useStore.setState({ items: [item], selection: [item.id] })
  },
  'una pieza animada': () => {
    const item = layer(titleClip(graphicTitle('lg-chip')))
    useStore.setState({ items: [item], selection: [item.id] })
  },
  'un fondo animado': () => {
    const item = layer(titleClip(graphicTitle('aurora')))
    useStore.setState({ items: [item], selection: [item.id] })
  },
  'un video de la pista principal': () => {
    const clip = newClip('m1', 8)
    useStore.setState({ clips: [clip], media: { m1: medium({}) }, order: ['m1'], selection: [clip.id] })
  },
  'un video encima': () => {
    const base = newClip('m2', 8)
    const over = layer(newClip('m1', 5), 1, 1)
    useStore.setState({ clips: [base], items: [over], media: { m1: medium({}), m2: medium({ id: 'm2', name: 'otro.mp4' }) }, order: ['m1', 'm2'], selection: [over.id] })
  },
  'un video con efectos, filtro, máscara, croma y color': () => {
    const clip: Clip = {
      ...newClip('m1', 8),
      effects: [{ id: EFFECTS[0].id, amount: 0.5 }],
      filter: { id: FILTERS[0].id, amount: 0.7 },
      mask: { ...MASK },
      chroma: { ...CHROMA },
      color: { exposure: 0.2, contrast: 0.1, saturation: 0.3, temperature: 0, tint: 0, hue: 0 },
      fadeIn: 0.5,
      fadeOut: 0.5,
      volume: 0.5,
    }
    useStore.setState({ clips: [clip], media: { m1: medium({}) }, order: ['m1'], selection: [clip.id] })
  },
  'un video acelerado y recolocado': () => {
    const clip: Clip = { ...newClip('m1', 8), speed: 2, look: { fill: true, zoom: 1.4, x: 0.1, y: -0.1, rotate: 5, crop: [0.1, 0, 0.1, 0] } }
    useStore.setState({ clips: [clip], media: { m1: medium({}) }, order: ['m1'], selection: [clip.id] })
  },
  'un texto con efectos puestos': () => {
    const clip: Clip = { ...titleClip(styled('title', 'Con efectos')), effects: [{ id: EFFECTS[0].id, amount: 0.4 }] }
    useStore.setState({ items: [layer(clip)], selection: [clip.id] })
  },
  'una foto': () => {
    const clip = newClip('p1', 5)
    useStore.setState({ clips: [clip], media: { p1: medium({ id: 'p1', name: 'foto.jpg', image: true, hasAudio: false, width: 1200, height: 800, codec: 'mjpeg' }) }, order: ['p1'], selection: [clip.id] })
  },
  'un sonido': () => {
    const sound = layer(newClip('s1', 6), -1, 0)
    useStore.setState({ items: [sound], media: { s1: medium({ id: 's1', name: 'musica.mp3', audioOnly: true, width: 0, height: 0, codec: 'mp3' }) }, order: ['s1'], selection: [sound.id] })
  },
  'una capa de ajuste': () => {
    const item = layer({ ...newClip(ADJUSTMENT, 4), muted: true })
    useStore.setState({ items: [item], selection: [item.id] })
  },
  'varios textos a la vez': () => {
    const a = layer(titleClip(styled('title', 'Uno')), 1, 0)
    const b = layer(titleClip(styled('title', 'Dos')), 2, 0)
    useStore.setState({ items: [a, b], selection: [a.id, b.id] })
  },
}

describe('Inspector', () => {
  test('sin nada elegido no enseña nada', async () => {
    const element = await mount()
    expect(element.innerHTML).toBe('')
  })

  for (const [name, setup] of Object.entries(scenes)) {
    test(`con ${name} enseña sus tarjetas y lo de cada una`, async () => {
      setup()
      const { names, pages } = await everyCard()
      expect(names.length).toBeGreaterThan(1)
      expect(names).toMatchSnapshot('tarjetas')
      for (const [page, html] of Object.entries(pages)) expect(html).toMatchSnapshot(page)
    })
  }

  test('el buscador deja solo las tarjetas que lo mencionan y, al borrarlo, vuelven todas', async () => {
    scenes['un video de la pista principal']()
    const element = await mount()
    const input = element.querySelector<HTMLInputElement>('input[type="search"]')!
    const write = (text: string) =>
      act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text)
        input.dispatchEvent(new Event('input', { bubbles: true }))
      })
    const shown = () => all(element, '.section:not([data-nomatch]) > header > .section-title').map((t) => t.textContent!.trim())
    const before = shown()
    await write('exposicion')
    expect(shown()).toContain('Color')
    expect(shown()).not.toContain('Velocidad')
    await write('zzzz')
    expect(shown()).toEqual([])
    expect(element.textContent).toContain('Ningún ajuste se llama')
    await write('')
    expect(shown()).toEqual(before)
  })

  test('al pedir un tema desde fuera se abre su tarjeta, y tocar otra cambia el tema', async () => {
    scenes['un video de la pista principal']()
    const element = await mount()
    const info = () => element.querySelector<HTMLElement>('.section[data-card="info"] > header > .section-title')!
    expect(info().getAttribute('aria-expanded')).toBe('false')
    await act(async () => useStore.setState({ inspectorTab: 'info' }))
    expect(info().getAttribute('aria-expanded')).toBe('true')
    await act(async () => {
      element.querySelector('.section[data-card="motion-presets"] .section-title')!.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    })
    expect(useStore.getState().inspectorTab).toBe('motion')
  })
})
