/**
 * Genera la documentación de la web a partir de los documentos del repositorio, para que la web nunca tenga una copia
 * vieja: se ejecuta antes de `next dev` y de `next build` (predev, prebuild) y escribe contenido/docs/generado/.
 *
 * - En español se lee siempre el original: README.md, la ayuda de la aplicación (ui/src/model/help.ts), las guías para
 *   IA, CONTRIBUTING.md, los avisos de terceros…
 * - En inglés se usan las traducciones que viven junto a cada original (README.en.md, docs/PROGRAMAR.en.md…). Cada una
 *   guarda la huella del original que se tradujo; si el original cambia, la página en inglés avisa de que puede ir por
 *   detrás. Tras actualizar una traducción, `node scripts/documentacion.mjs --sellar-md` guarda las huellas nuevas.
 * - La ayuda en inglés sale sola de los textos de la aplicación (ui/src/i18n/en.json): no hay otra copia que traducir.
 * - Lo que no tiene traducción sale en español también en /en/docs, con un aviso.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import ts from 'typescript'
import { aHtml, textoPlano, titulosDe } from './markdown.mjs'

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const RAIZ = path.resolve(WEB, '..')
const SALIDA = path.join(WEB, 'contenido/docs/generado')
const REPOSITORIO = 'https://github.com/Willksoft/primecut'
const SELLAR_MD = process.argv.includes('--sellar-md') || process.argv.includes('--sellar')
/** Direcciones en inglés de los apartados de la ayuda que no coinciden con su título de ahora: no se rompen los enlaces. */
const DIRECCION_AYUDA_EN = { 'Cortar y montar': 'cutting-and-assembling', 'Imagen y color': 'image-and-color' }

// Sin BOM y con saltos \n: en Windows git deja \r\n y la huella tiene que salir igual que al publicar.
const leer = (archivo) => readFileSync(path.join(RAIZ, archivo), 'utf8').replace(/^﻿/, '').replace(/\r\n/g, '\n')
const huella = (texto) => createHash('sha256').update(texto).digest('hex').slice(0, 12)
const slug = (texto) =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** La ayuda de la aplicación: se transpila help.ts y se importa, así sale tal cual la ve la persona en la app. */
async function ayudaDeLaApp() {
  const fuente = leer('ui/src/model/help.ts')
  const js = ts.transpileModule(fuente, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
  const carpeta = mkdtempSync(path.join(tmpdir(), 'primecut-ayuda-'))
  try {
    const archivo = path.join(carpeta, 'help.mjs')
    writeFileSync(archivo, js)
    const { HELP } = await import(pathToFileURL(archivo).href)
    return HELP
  } finally {
    rmSync(carpeta, { recursive: true, force: true })
  }
}

/** La ayuda en inglés, con los mismos textos que la aplicación. Lo que aún no tiene traducción sale en español y se avisa. */
function ayudaEnIngles(ayuda) {
  const textos = JSON.parse(leer('ui/src/i18n/en.json'))
  return ayuda.map((categoria) => {
    let faltan = 0
    const en = (texto) => {
      if (texto in textos) return textos[texto]
      faltan++
      return texto
    }
    const topics = categoria.topics.map((t) => ({ title: en(t.title), about: t.about && en(t.about), steps: t.steps.map(en), tips: t.tips?.map(en) }))
    const name = en(categoria.name)
    if (faltan) console.warn(`Ayuda en inglés: a «${categoria.name}» le faltan ${faltan} textos en ui/src/i18n/en.json.`)
    return { name, topics, completa: faltan === 0 }
  })
}

// ---------- Traducciones ----------

const CABECERA = /^<!-- fuente: (\S+) (\w+) -->\n/

/** Las skills no admiten esa primera línea (empiezan por su cabecera y las leen las IA): su huella va en este archivo. */
const HUELLAS = path.join(WEB, 'contenido/docs/en/huellas.json')
const huellas = existsSync(HUELLAS) ? JSON.parse(readFileSync(HUELLAS, 'utf8')) : {}
const esSkill = (archivo) => archivo.startsWith('agent/skills/')

/** Traducción en Markdown (ruta desde la raíz del repositorio): el texto sin la cabecera y la huella del original. */
function traduccionMd(archivo) {
  const ruta = path.join(RAIZ, archivo)
  if (!existsSync(ruta)) return null
  const texto = readFileSync(ruta, 'utf8').replace(/\r\n/g, '\n')
  const m = texto.match(CABECERA)
  return { texto: m ? texto.slice(m[0].length) : texto, huella: m?.[2] ?? huellas[archivo] ?? null, ruta }
}

function sellarMd(archivo, fuente) {
  const t = traduccionMd(archivo)
  if (!t) return
  if (esSkill(archivo)) {
    huellas[archivo] = huella(leer(fuente))
    return
  }
  writeFileSync(t.ruta, `<!-- fuente: ${fuente} ${huella(leer(fuente))} -->\n${t.texto}`)
}

// ---------- Páginas ----------

/** Qué documentos entran y dónde. Las de la ayuda se añaden solas, una por apartado. */
const DOCUMENTOS = [
  { es: 'manual', en: 'manual', grupo: 'uso', fuente: 'README.md', traduccion: 'README.en.md', titulo: { es: 'Manual completo', en: 'Full manual' }, descripcion: { es: 'Todo lo que hace la aplicación, apartado por apartado: abrir, proyectos, añadir, efectos, plantillas, exportar, límites y cómo está hecha.', en: 'Everything the app does, section by section: opening, projects, adding, effects, templates, exporting, limits and how it is built.' } },
  { es: 'guia-para-ia', en: 'ai-guide', grupo: 'ia', fuente: 'GUIA-PARA-IA.md', traduccion: 'GUIA-PARA-IA.en.md', titulo: { es: 'Guía para usarla con una IA', en: 'Using it with an AI' } },
  { es: 'ia/mcp-y-consola', en: 'ai/mcp-and-console', grupo: 'ia', fuente: 'agent/README.md', traduccion: 'agent/README.en.md' },
  { es: 'ia/navegador', en: 'ai/browser', grupo: 'ia', fuente: 'ui/public/agentes.md', traduccion: 'ui/public/agentes.en.md' },
  { es: 'contribuir', en: 'contributing', grupo: 'desarrollo', fuente: 'CONTRIBUTING.md', traduccion: 'CONTRIBUTING.en.md' },
  { es: 'programar', en: 'coding', grupo: 'desarrollo', fuente: 'docs/PROGRAMAR.md', traduccion: 'docs/PROGRAMAR.en.md', titulo: { es: 'Cómo se crea todo con código', en: 'How everything is built with code' }, descripcion: { es: 'Con ejemplos: videos en capas, textos animados, efectos, entradas, transiciones, piezas, materiales, cámaras y plugins.', en: 'With examples: layered videos, animated text, effects, entrances, transitions, pieces, materials, cameras and plugins.' } },
  { es: 'biblioteca', en: 'library', grupo: 'uso', fuente: 'docs/BIBLIOTECA.md', traduccion: 'docs/BIBLIOTECA.en.md' },
  { es: 'mac-y-linux', en: 'mac-and-linux', grupo: 'uso', fuente: 'mac/LEEME.md', traduccion: 'mac/README.en.md' },
  { es: 'registro-de-cambios', en: 'changelog-file', grupo: 'uso', fuente: 'CHANGELOG.md', traduccion: 'CHANGELOG.en.md', titulo: { es: 'Registro de cambios', en: 'Changelog' } },
  { es: 'quitar-fondo', en: 'background-removal', grupo: 'desarrollo', fuente: 'docs/QUITAR-FONDO.md', traduccion: 'docs/QUITAR-FONDO.en.md' },
  { es: 'avisos-de-terceros', en: 'third-party-notices', grupo: 'licencias', fuente: 'AVISOS-DE-TERCEROS.md', traduccion: 'AVISOS-DE-TERCEROS.en.md' },
  { es: 'licencia', en: 'license', grupo: 'licencias', fuente: 'LICENSE', texto: 'en', titulo: { es: 'Licencia MIT', en: 'MIT License' }, descripcion: { es: 'El texto de la licencia del código (en inglés, que es el que vale).', en: 'The license text for the code.' } },
]

// La referencia para IA: la skill y cada uno de sus temas, con su traducción en la carpeta de la skill en inglés.
// «desarrollo.md» es interna (reglas para quien toca el código) y no va a la web.
const SKILLS = 'agent/skills/primecut'
const SKILLS_EN = 'agent/skills/primecut-en'
DOCUMENTOS.push({ es: 'ia/skill', en: 'ai/skill', grupo: 'referencia', fuente: `${SKILLS}/SKILL.md`, traduccion: `${SKILLS_EN}/SKILL.md`, titulo: { es: 'La skill «primecut»', en: 'The “primecut” skill' } })
for (const archivo of readdirSync(path.join(RAIZ, SKILLS)).filter((a) => a.endsWith('.md') && a !== 'SKILL.md' && a !== 'desarrollo.md').sort()) {
  const base = archivo.replace(/\.md$/, '')
  DOCUMENTOS.push({ es: `ia/${base}`, en: `ai/${base}`, grupo: 'referencia', fuente: `${SKILLS}/${archivo}`, traduccion: `${SKILLS_EN}/${archivo}` })
}
DOCUMENTOS.push({ es: 'ia/promo', en: 'ai/promo', grupo: 'referencia', fuente: 'agent/skills/promo-primecut/SKILL.md', traduccion: 'agent/skills/promo-primecut-en/SKILL.md', titulo: { es: 'La skill «promo-primecut»', en: 'The “promo-primecut” skill' } })

/** Separa el bloque `---` del principio (las skills lo llevan, con su descripción). */
function sinCabecera(md) {
  const m = md.match(/^---\n([\s\S]*?)\n---\n/)
  if (!m) return { md, descripcion: null }
  const d = m[1].match(/^description:\s*(.+)$/m)
  return { md: md.slice(m[0].length), descripcion: d ? d[1].trim() : null }
}

/** La línea «Español · English» de los documentos del repositorio: en la web el idioma se cambia arriba. */
const sinIdiomas = (md) => md.replace(/^\*\[?Español\]?(\([^)]*\))? · \[?English\]?(\([^)]*\))?\*\r?\n\r?\n?/m, '')

/** El primer título de nivel 1 es el de la página: se quita del cuerpo. */
function separarTitulo(md) {
  const m = md.match(/^\s*#\s+(.+)\n/)
  return m ? { titulo: textoPlano(m[1]), cuerpo: md.slice(m[0].length) } : { titulo: null, cuerpo: md }
}

function primerParrafo(md) {
  for (const bloque of md.split(/\n\s*\n/)) {
    const b = bloque.trim()
    if (!b || /^(#|```|\||[-*] |\d+\. |>|---)/.test(b)) continue
    return recortar(textoPlano(b))
  }
  return ''
}

const recortar = (texto, max = 170) => (texto.length <= max ? texto : `${texto.slice(0, texto.lastIndexOf(' ', max - 1))}…`)

async function generar() {
  const ayuda = await ayudaDeLaApp()
  const ayudaEn = ayudaEnIngles(ayuda)

  if (SELLAR_MD) {
    for (const d of DOCUMENTOS) if (d.traduccion) sellarMd(d.traduccion, d.fuente)
    writeFileSync(HUELLAS, `${JSON.stringify(huellas, null, 2)}\n`)
    console.log('Huellas de las traducciones actualizadas.')
  }

  // Las páginas de la ayuda, una por apartado.
  const paginasAyuda = ayuda.map((categoria, n) => {
    const en = ayudaEn[n]
    return { categoria, en, es: `guia/${slug(categoria.name)}`, enSlug: `guide/${DIRECCION_AYUDA_EN[categoria.name] ?? slug(en.name)}` }
  })

  const rutas = Object.fromEntries([...paginasAyuda.map((p) => [p.es, p.enSlug]), ...DOCUMENTOS.map((d) => [d.es, d.en])])
  const porArchivo = new Map(DOCUMENTOS.map((d) => [d.fuente, d]))
  // Las traducciones enlazan a las otras traducciones (README.en.md…): llevan a la misma página.
  for (const d of DOCUMENTOS) if (d.traduccion) porArchivo.set(d.traduccion, d)

  // Títulos de cada documento en los dos idiomas, para pasar las anclas (#…) de uno a otro.
  const titulos = new Map()
  for (const d of DOCUMENTOS) {
    if (d.texto) continue
    const es = titulosDe(sinCabecera(leer(d.fuente)).md).map((t) => t.id)
    const t = d.traduccion ? traduccionMd(d.traduccion) : null
    const en = t ? titulosDe(sinCabecera(t.texto).md).map((x) => x.id) : null
    titulos.set(d.fuente, { es, en: en && en.length === es.length ? en : null })
  }

  const direccion = (lang, slugEs, ancla, archivoDestino) => {
    // Siempre la ruta interna en español: la web la pasa al idioma de la página con ruta().
    const base = `/documentacion/${slugEs}`
    if (!ancla) return base
    const t = titulos.get(archivoDestino)
    if (lang === 'en' && t?.en) {
      const n = t.es.indexOf(decodeURIComponent(ancla))
      if (n >= 0) return `${base}#${t.en[n]}`
    }
    return `${base}#${ancla}`
  }

  /** Adónde lleva un enlace de un documento: a otra página de la documentación, a GitHub o a una web. */
  const enlazador = (lang, archivo, usaTraduccion) => (href) => {
    if (/^(https?|mailto):/i.test(href)) {
      const propia = href.match(/^https:\/\/primecutpro\.vercel\.app(\/.*)?$/)
      return propia ? { href: propia[1] || '/', externo: false } : { href, externo: true }
    }
    const [camino, ancla] = href.split('#')
    if (!camino) {
      // Un ancla de la misma página: en la traducción, los títulos (y sus ids) están en inglés.
      const t = titulos.get(archivo)
      const n = lang === 'en' && usaTraduccion && t?.en ? t.es.indexOf(decodeURIComponent(ancla)) : -1
      return { href: `#${n >= 0 ? t.en[n] : ancla}`, externo: false }
    }
    let destino = path.posix.normalize(path.posix.join(path.posix.dirname(archivo), camino)).replace(/^\.\//, '')
    destino = destino.replace(/^\.agents\/skills\//, 'agent/skills/').replace(/\/$/, '')
    const doc = porArchivo.get(destino)
    if (doc) return { href: direccion(lang, doc.es, ancla, destino), externo: false }
    // Las imágenes del README viven en la carpeta pública de la web.
    if (destino.startsWith('web/public/')) return { href: destino.slice('web/public'.length), externo: false }
    if (destino === 'ui/src/model/help.ts') return { href: '/documentacion', externo: false }
    const completo = path.join(RAIZ, destino)
    const carpeta = existsSync(completo) && statSync(completo).isDirectory()
    return { href: `${REPOSITORIO}/${carpeta ? 'tree' : 'blob'}/main/${destino}${ancla ? `#${ancla}` : ''}`, externo: true }
  }

  const paginas = {}

  for (const p of paginasAyuda) {
    const temas = (categoria) =>
      categoria.topics.map((t) => ({ id: slug(t.title), titulo: t.title, about: t.about ?? null, pasos: t.steps, consejos: t.tips ?? [] }))
    const resumen = (categoria) => recortar(categoria.topics.map((t) => t.title).join(' · '))
    paginas[p.es] = {
      enSlug: p.enSlug,
      grupo: 'uso',
      fuente: 'ui/src/model/help.ts',
      es: { tipo: 'guia', idioma: 'es', estado: 'ok', titulo: p.categoria.name, descripcion: resumen(p.categoria), temas: temas(p.categoria) },
      en: { tipo: 'guia', idioma: 'en', estado: p.en.completa ? 'ok' : 'desactualizada', titulo: p.en.name, descripcion: resumen(p.en), temas: temas(p.en) },
    }
  }

  for (const d of DOCUMENTOS) {
    const original = leer(d.fuente)
    const version = (lang) => {
      if (d.texto) {
        const parrafos = original.split(/\n\s*\n/).map((b) => `<p>${b.trim().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`)
        return { tipo: 'md', idioma: d.texto, estado: 'ok', titulo: d.titulo[lang], descripcion: d.descripcion[lang], html: parrafos.join('\n'), indice: [] }
      }
      const t = lang === 'en' && d.traduccion ? traduccionMd(d.traduccion) : null
      const usaTraduccion = Boolean(t)
      const { md, descripcion } = sinCabecera(sinIdiomas(usaTraduccion ? t.texto : original))
      const { titulo, cuerpo } = separarTitulo(md)
      const { html, titulos: indice } = aHtml(cuerpo, { enlace: enlazador(lang, d.fuente, usaTraduccion) })
      const estado = lang === 'es' || d.texto ? 'ok' : !usaTraduccion ? 'sin-traducir' : t.huella === huella(original) ? 'ok' : 'desactualizada'
      return {
        tipo: 'md',
        idioma: lang === 'en' && !usaTraduccion ? 'es' : lang,
        estado,
        titulo: d.titulo?.[lang] ?? titulo ?? d.es,
        descripcion: d.descripcion?.[lang] ?? recortar(descripcion ?? primerParrafo(cuerpo)),
        html,
        indice: indice.filter((x) => x.nivel === 2).map(({ id, texto }) => ({ id, texto })),
      }
    }
    paginas[d.es] = { enSlug: d.en, grupo: d.grupo, fuente: d.fuente, es: version('es'), en: version('en') }
  }

  // El orden del índice y del menú lateral.
  const orden = ['uso', 'ia', 'referencia', 'desarrollo', 'licencias']
  const grupos = orden.map((id) => ({ id, paginas: Object.keys(paginas).filter((k) => paginas[k].grupo === id) }))

  mkdirSync(SALIDA, { recursive: true })
  writeFileSync(path.join(SALIDA, 'rutas.json'), `${JSON.stringify(rutas, null, 2)}\n`)
  writeFileSync(path.join(SALIDA, 'docs.json'), JSON.stringify({ grupos, paginas }))
  const sinTraducir = Object.values(paginas).filter((p) => p.en.estado !== 'ok').length
  console.log(`Documentación: ${Object.keys(paginas).length} páginas (${sinTraducir} en inglés sin traducir o por actualizar).`)
}

await generar()
