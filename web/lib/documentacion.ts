import { AYUDA, PAGINAS } from './documentacion-generada'

/** Un tema de la ayuda de la aplicación, igual que en Configuración → Ayuda. */
export interface TemaAyuda {
  title: string
  about?: string
  steps: string[]
  tips?: string[]
  ancla: string
}

export interface Ayuda {
  slug: string
  nombre: string
  temas: TemaAyuda[]
}

export type Grupo = 'usar' | 'crear' | 'ia' | 'agentes'

/** Una guía del repositorio (README, biblioteca, plugins, guías para IA…) en markdown. */
export interface Pagina {
  slug: string
  grupo: Grupo
  titulo: string
  resumen: string
  /** El archivo del repositorio del que sale. */
  fuente: string
  markdown: string
}

export const GRUPOS: { id: Grupo | 'ayuda'; nombre: string; texto: string }[] = [
  { id: 'ayuda', nombre: 'Ayuda de la aplicación', texto: 'Los mismos temas que Configuración → Ayuda, paso a paso.' },
  { id: 'usar', nombre: 'Manual', texto: 'Todo lo que hace Prime Cut Pro, en una página.' },
  { id: 'crear', nombre: 'Crear, compartir y ampliar', texto: 'Packs, plugins, biblioteca propia y código.' },
  { id: 'ia', nombre: 'Con una IA', texto: 'Qué camino usar según lo que puede hacer tu IA.' },
  { id: 'agentes', nombre: 'Guías para agentes', texto: 'La skill completa que leen Claude, Codex, Gemini y las demás para hacer videos.' },
]

export const ayuda = AYUDA
export const paginas = PAGINAS

export const paginaPorSlug = (slug: string) => PAGINAS.find((p) => p.slug === slug)
export const ayudaPorSlug = (slug: string) => AYUDA.find((a) => a.slug === slug)
export const todasLasRutas = () => [...AYUDA.map((a) => a.slug), ...PAGINAS.map((p) => p.slug)]
