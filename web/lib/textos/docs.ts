/** Textos de la sección de documentación. */
import type { GrupoId } from '../documentacion'
import type { Idioma } from '../i18n'

const es = {
  miga: 'Documentación',
  titulo: 'Documentación',
  metaDescripcion:
    'Toda la documentación de Prime Cut Pro: la ayuda paso a paso de la aplicación, el manual completo, cómo usarla con una IA, cómo contribuir y las licencias.',
  entrada:
    'La ayuda de la aplicación paso a paso, el manual completo, las guías para usarla con una IA y lo que necesitas para contribuir. Sale del mismo repositorio que la aplicación, así que siempre está al día.',
  buscar: 'Buscar en la documentación',
  buscarEjemplo: 'Por ejemplo: subtítulos, exportar, quitar fondo…',
  sinResultados: (q: string) => `Nada coincide con «${q}». Prueba con otra palabra o mira el manual completo.`,
  resultados: (n: number) => (n === 1 ? '1 resultado' : `${n} resultados`),
  grupos: {
    uso: 'Usar la aplicación',
    ia: 'Con una IA',
    referencia: 'Referencia para IA',
    desarrollo: 'Desarrollo',
    licencias: 'Licencias',
  } satisfies Record<GrupoId, string>,
  gruposTexto: {
    uso: 'Paso a paso, igual que la ayuda de la aplicación (Configuración → Ayuda), y el manual con todo.',
    ia: 'Cómo una IA puede crear y editar videos con Prime Cut Pro: servidor MCP, consola, la ventana abierta o el navegador.',
    referencia: 'Los temas que lee una IA mientras trabaja: capas, piezas, animar, sonidos, exportar, límites y fallos.',
    desarrollo: 'Cómo cambiar la aplicación, cómo se proponen cambios y cómo funcionan sus partes.',
    licencias: 'La licencia del código y el material de terceros que acompaña a la aplicación.',
  } satisfies Record<GrupoId, string>,
  enEstaPagina: 'En esta página',
  conviene: 'Conviene saber',
  anterior: 'Anterior',
  siguiente: 'Siguiente',
  verFuente: 'Ver el original en GitHub',
  temas: (n: number) => (n === 1 ? '1 tema' : `${n} temas`),
  avisoSinTraducir: '',
  avisoDesactualizada: '',
  menu: 'Secciones de la documentación',
  verEspanol: 'Ver el original en español',
}

const en: typeof es = {
  miga: 'Docs',
  titulo: 'Documentation',
  metaDescripcion:
    'All of Prime Cut Pro’s documentation: the app’s step-by-step help, the full manual, how to use it with an AI, how to contribute, and the licenses.',
  entrada:
    'The app’s help step by step, the full manual, guides for using it with an AI, and what you need to contribute. It comes from the same repository as the app, so it is always up to date. The app’s interface is in Spanish: the Spanish label of each button is shown in parentheses.',
  buscar: 'Search the docs',
  buscarEjemplo: 'For example: subtitles, export, remove background…',
  sinResultados: (q: string) => `Nothing matches “${q}”. Try another word or check the full manual.`,
  resultados: (n: number) => (n === 1 ? '1 result' : `${n} results`),
  grupos: {
    uso: 'Using the app',
    ia: 'With an AI',
    referencia: 'AI reference',
    desarrollo: 'Development',
    licencias: 'Licenses',
  },
  gruposTexto: {
    uso: 'Step by step, the same as the app’s help (Settings → Help, «Configuración → Ayuda»), plus the manual with everything.',
    ia: 'How an AI can create and edit videos with Prime Cut Pro: MCP server, command line, the open window or the browser.',
    referencia: 'The topics an AI reads while it works: layers, pieces, animation, sounds, export, limits and errors. In Spanish.',
    desarrollo: 'How to change the app, how to propose changes and how its parts work.',
    licencias: 'The license for the code and the third-party material that comes with the app.',
  },
  enEstaPagina: 'On this page',
  conviene: 'Good to know',
  anterior: 'Previous',
  siguiente: 'Next',
  verFuente: 'View the original on GitHub',
  temas: (n: number) => (n === 1 ? '1 topic' : `${n} topics`),
  avisoSinTraducir: 'This page is only available in Spanish for now. AI assistants can read it as it is.',
  avisoDesactualizada: 'The Spanish original changed after this translation was made, so some details may be behind.',
  menu: 'Documentation sections',
  verEspanol: 'See the Spanish original',
}

export const textosDocs: Record<Idioma, typeof es> = { es, en }
