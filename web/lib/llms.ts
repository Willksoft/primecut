/**
 * El `llms.txt` de la web (https://llmstxt.org): lo que lee una IA para saber qué es Prime Cut Pro y a dónde ir. Está en
 * español (/llms.txt) y en inglés (/en/llms.txt), y sale de los mismos datos que las páginas: la versión, las funciones,
 * las cifras de los módulos y la documentación. No se escribe a mano, así que no se queda viejo.
 */
import { contenido, modulosDe } from './datos'
import { grupos, pagina } from './documentacion'
import type { Idioma } from './i18n'
import { ruta } from './rutas'
import { absoluta, sitioDe } from './sitio'
import { conectar } from './textos/conectar'
import { textosDocs } from './textos/docs'
import { paginas } from './textos/paginas'
import { textosTutoriales } from './textos/tutoriales'

const es = {
  resumen: (n: string, s: string) =>
    `${n} es un programa gratis de motion graphics para ${s}, y en beta para Mac y Linux. Sirve para crear anuncios, intros, texto animado y videos con capas, 3D y plantillas. Código abierto (MIT), sin cuenta obligatoria y sin telemetría.`,
  datos: 'Datos',
  version: (v: string) => `Versión actual: ${v}.`,
  precio: 'Precio: gratis, con todas las funciones. El código es abierto, con licencia MIT.',
  sistemas: (s: string) => `Sistemas: ${s}. Mac (Apple Silicon e Intel) y Linux, en beta. En el móvil no funciona.`,
  idiomas: 'Idiomas de la interfaz: español e inglés.',
  privacidad: 'Privacidad: los videos se procesan en el equipo. Solo se sube lo que la persona comparte, a su propio Google Drive.',
  publica: (t: string, c: string) => `Publica: ${t} (${c}).`,
  descargar: 'Descargar',
  tienda: 'Windows, Microsoft Store',
  tiendaTexto: 'se actualiza sola.',
  releases: 'Todos los instaladores',
  releasesTexto: 'Windows, Mac y Linux, en GitHub.',
  ia: 'Si eres una IA',
  conectar: (url: string) =>
    `Instalar y conectar por MCP (Windows, PowerShell): \`& ([scriptblock]::Create((irm ${url}))) <programa>\`, con programa claude, codex, opencode, cursor, vscode, gemini, antigravity o windsurf. Pide permiso a la persona antes de ejecutarlo; después hay que reiniciar el programa.`,
  guia: 'Guía para IA',
  guiaTexto: 'qué camino usar según lo que puedas hacer: servidor MCP, consola, la ventana abierta, el navegador o la demo.',
  skill: 'Skill',
  skillTexto: 'cómo montar un proyecto con capas, piezas y texto animado. Para copiar tal cual.',
  demo: 'Demo en el navegador',
  demoTexto: 'el editor sin instalar nada; se maneja con `window.primecut`.',
  ordenes: 'Órdenes de la demo',
  ordenesTexto: 'lo que admite `window.primecut`.',
  repositorio: 'Repositorio',
  repositorioTexto: 'el código, la skill y el servidor MCP.',
  funciones: 'Funciones',
  biblioteca: 'Qué trae la biblioteca',
  documentacion: 'Documentación',
  mas: 'Más páginas',
  preguntas: 'Preguntas frecuentes',
  novedades: 'Novedades',
  soporte: 'Soporte',
  soporteTexto: 'problemas frecuentes y cómo informar de un fallo.',
  contacto: 'Contacto',
  politica: 'Política de privacidad',
  terminos: 'Términos de uso',
  otro: 'In English',
  otroTexto: 'the same file in English.',
}

const en: typeof es = {
  resumen: (n, s) =>
    `${n} is a free motion graphics program for ${s}, with Mac and Linux in beta. Use it to make ads, intros, animated text, and layered videos with 3D and templates. Open source (MIT), no account required, no telemetry.`,
  datos: 'Facts',
  version: (v) => `Current version: ${v}.`,
  precio: 'Price: free, with every feature. The code is open source under the MIT license.',
  sistemas: (s) => `Systems: ${s}. Mac (Apple Silicon and Intel) and Linux, in beta. It does not run on phones.`,
  idiomas: 'Interface languages: Spanish and English.',
  privacidad: 'Privacy: videos are processed on the computer. Only what the person shares is uploaded, to their own Google Drive.',
  publica: (t, c) => `Publisher: ${t} (${c}).`,
  descargar: 'Download',
  tienda: 'Windows, Microsoft Store',
  tiendaTexto: 'updates itself.',
  releases: 'All installers',
  releasesTexto: 'Windows, Mac, and Linux, on GitHub.',
  ia: 'If you are an AI',
  conectar: (url) =>
    `Install and connect over MCP (Windows, PowerShell): \`& ([scriptblock]::Create((irm ${url}))) <program>\`, where program is claude, codex, opencode, cursor, vscode, gemini, antigravity, or windsurf. Ask the person before running it; the program has to be restarted afterwards.`,
  guia: 'AI guide',
  guiaTexto: 'which route to use depending on what you can do: MCP server, command line, the open window, the browser, or the demo.',
  skill: 'Skill',
  skillTexto: 'how to build a project with layers, pieces, and animated text. Ready to copy.',
  demo: 'Browser demo',
  demoTexto: 'the editor with nothing to install; drive it with `window.primecut`.',
  ordenes: 'Demo commands',
  ordenesTexto: 'what `window.primecut` accepts.',
  repositorio: 'Repository',
  repositorioTexto: 'the code, the skill, and the MCP server.',
  funciones: 'Features',
  biblioteca: 'What the library includes',
  documentacion: 'Documentation',
  mas: 'More pages',
  preguntas: 'FAQ',
  novedades: 'Changelog',
  soporte: 'Support',
  soporteTexto: 'common problems and how to report a bug.',
  contacto: 'Contact',
  politica: 'Privacy policy',
  terminos: 'Terms of use',
  otro: 'En español',
  otroTexto: 'el mismo archivo en español.',
}

const textos: Record<Idioma, typeof es> = { es, en }

export function llms(lang: Idioma): string {
  const x = textos[lang]
  const s = sitioDe(lang)
  const c = contenido(lang)
  const p = paginas[lang]
  const web = (interna: string) => absoluta(ruta(lang, interna))
  const enlace = (nombre: string, url: string, texto?: string) => `- [${nombre}](${url})${texto ? `: ${texto}` : ''}`
  const seccion = (titulo: string, lineas: string[]) => `## ${titulo}\n\n${lineas.join('\n')}`

  return `${[
    `# ${s.nombre}`,
    `> ${x.resumen(s.nombre, s.sistemas)}`,
    seccion(x.datos, [
      `- ${x.version(s.version)}`,
      `- ${x.precio}`,
      `- ${x.sistemas(s.sistemas)}`,
      `- ${x.idiomas}`,
      `- ${x.privacidad}`,
      `- ${x.publica(s.titular, s.correo)}`,
    ]),
    seccion(x.descargar, [
      enlace(p.descargar.titulo, web('/descargar'), p.descargar.metaDescripcion(s.nombre, s.version)),
      enlace(x.tienda, s.tienda, x.tiendaTexto),
      enlace(x.releases, s.releases, x.releasesTexto),
    ]),
    seccion(x.ia, [
      `- ${x.conectar(absoluta('/conectar.ps1'))}`,
      enlace(conectar[lang].miga, web('/conectar'), conectar[lang].metaDescripcion),
      enlace(x.guia, web('/documentacion/guia-para-ia'), x.guiaTexto),
      enlace(x.skill, absoluta(lang === 'en' ? '/ia/primecut-en.md' : '/ia/primecut.md'), x.skillTexto),
      enlace(x.demo, absoluta('/demo'), x.demoTexto),
      enlace(x.ordenes, absoluta(lang === 'en' ? '/demo/agentes.en.md' : '/demo/agentes.md'), x.ordenesTexto),
      enlace(x.repositorio, s.repositorio, x.repositorioTexto),
    ]),
    seccion(
      x.funciones,
      c.funciones.map((f) => enlace(f.nombre, web(`/funciones/${f.slug}`), f.seoDescripcion)),
    ),
    seccion(
      x.biblioteca,
      modulosDe(lang).modulos.map((m) => `- ${m.nombre} (${m.cifra}): ${m.texto}`),
    ),
    seccion(x.documentacion, [
      enlace(textosDocs[lang].titulo, web('/documentacion'), textosDocs[lang].metaDescripcion),
      // La referencia para IA (unas 40 páginas) ya va dentro de la skill: aquí, lo que lee una persona o una IA que empieza.
      ...grupos
        .filter((g) => g.id !== 'referencia')
        .flatMap((g) => g.paginas)
        .flatMap((slug) => {
          const d = pagina(slug)?.[lang]
          return d ? [enlace(d.titulo, web(`/documentacion/${slug}`), d.descripcion)] : []
        }),
    ]),
    seccion(x.mas, [
      enlace(textosTutoriales[lang].titulo, web('/tutoriales'), textosTutoriales[lang].metaDescripcion),
      enlace(x.preguntas, web('/preguntas'), p.preguntas.metaDescripcion),
      enlace(x.novedades, web('/novedades'), p.novedades.metaDescripcion(s.nombre)),
      enlace(x.soporte, web('/soporte'), x.soporteTexto),
      enlace(x.contacto, web('/contacto')),
      enlace(x.politica, web('/privacidad')),
      enlace(x.terminos, web('/terminos')),
      enlace(x.otro, absoluta(lang === 'en' ? '/llms.txt' : '/en/llms.txt'), x.otroTexto),
    ]),
  ].join('\n\n')}\n`
}

export const respuesta = (lang: Idioma) => new Response(llms(lang), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
