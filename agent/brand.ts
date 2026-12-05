/**
 * Kit de marca: colores, letra y logo de una marca, guardados una vez en «Marcas» (junto a los
 * proyectos) para que cualquier agente los ponga en cualquier proyecto sin que se los repitan.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { basename, extname, join, resolve } from 'node:path'
import { FONTS } from '../ui/src/model/title.ts'
import { TAKES_LOGO } from '../ui/src/model/graphics.ts'
import { aplicarTema, temaDesdeMarca } from '../ui/src/model/interfaz.ts'
import * as core from './core.ts'
import { systemFontProblem } from './systemfonts.ts'

const fail = (message: string): never => {
  throw new core.UsageError(message)
}

export interface Brand {
  nombre: string
  /** Paleta de la marca, #rrggbb: la usan las piezas con colores. */
  colores?: string[]
  /** Color de los textos sueltos. */
  colorTexto?: string
  /** Una de las fuentes del catálogo (primecut_catalogo, «fuentes»). */
  fuente?: string
  /** Ruta de su logo. */
  logo?: string
  /** Cómo habla y cómo se ve: una frase para quien escriba los textos. */
  tono?: string
}

export const BRANDS = () => process.env.PRIMECUT_BRANDS ?? join(core.projectFolder(), 'Marcas')

const slug = (name: string) => name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const isColor = (v: unknown): v is string => typeof v === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)
const fileOf = (name: string) => join(BRANDS(), `${slug(name) || fail('Falta el nombre de la marca.')}.json`)

export const read = (name: string): Brand => {
  const file = fileOf(name)
  if (!existsSync(file)) return fail(`No hay una marca llamada «${name}». Mira las que hay con accion «listar».`)
  return JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''))
}

function check(brand: Brand): Brand {
  if (brand.colores !== undefined && !(Array.isArray(brand.colores) && brand.colores.every(isColor))) fail('«colores» son colores #rrggbb.')
  if (brand.colorTexto !== undefined && !isColor(brand.colorTexto)) fail('«colorTexto» es un color #rrggbb.')
  if (brand.fuente !== undefined && !/^(sys|web|own):/.test(brand.fuente) && !FONTS.some((f) => f.id === brand.fuente)) fail(`No existe la fuente «${brand.fuente}»: mira primecut_catalogo, «fuentes».`)
  if (brand.fuente?.startsWith('sys:')) {
    const problem = systemFontProblem(brand.fuente)
    if (problem) fail(problem)
  }
  if (brand.logo !== undefined && brand.logo !== '' && !existsSync(brand.logo)) fail(`No encuentro el logo ${brand.logo}.`)
  return brand
}

export function brand(how: { accion?: string; nombre?: string; colores?: string[]; colorTexto?: string; fuente?: string; logo?: string; tono?: string; proyecto?: string }) {
  const action = how.accion ?? 'listar'
  if (action === 'listar') {
    const folder = BRANDS()
    const names = existsSync(folder) ? readdirSync(folder).filter((f) => extname(f) === '.json').map((f) => basename(f, '.json')) : []
    return { carpeta: folder, marcas: names.map((n) => read(n)) }
  }
  if (!how.nombre) return fail('Falta «nombre» de la marca.')
  if (action === 'ver') return read(how.nombre)
  if (action === 'borrar') {
    read(how.nombre)
    rmSync(fileOf(how.nombre))
    return { borrada: how.nombre }
  }
  if (action === 'guardar') {
    const file = fileOf(how.nombre)
    // Guardar sobre una marca que existe cambia solo lo que se dice.
    const before: Partial<Brand> = existsSync(file) ? read(how.nombre) : {}
    const next = check({
      ...before,
      nombre: how.nombre,
      ...(how.colores !== undefined ? { colores: how.colores } : {}),
      ...(how.colorTexto !== undefined ? { colorTexto: how.colorTexto } : {}),
      ...(how.fuente !== undefined ? { fuente: how.fuente } : {}),
      ...(how.logo !== undefined ? { logo: how.logo ? resolve(how.logo) : '' } : {}),
      ...(how.tono !== undefined ? { tono: how.tono } : {}),
    })
    mkdirSync(BRANDS(), { recursive: true })
    const part = `${file}.tmp`
    writeFileSync(part, JSON.stringify(next, null, 2))
    renameSync(part, file)
    return next
  }
  if (action === 'aplicar') {
    if (!how.proyecto) return fail('Falta «proyecto» para aplicarle la marca.')
    const kit = read(how.nombre)
    const s = core.load(how.proyecto)
    const changed = { textos: 0, piezas: 0, logos: 0 }
    for (const item of s.items) {
      const title = item.title
      if (!title) continue
      if (!title.graphic) {
        if (title.shape) continue
        if (kit.fuente) title.font = kit.fuente
        if (kit.colorTexto) title.color = kit.colorTexto
        if (kit.fuente || kit.colorTexto) changed.textos++
        continue
      }
      const palette = kit.colores?.length && title.graphic.colors?.length ? title.graphic.colors.map((_, i) => kit.colores![i % kit.colores!.length]) : undefined
      if (palette) {
        core.applyChange(s, item, { colors: palette })
        changed.piezas++
      }
      if (kit.logo && TAKES_LOGO.has(title.graphic.kind)) {
        core.applyChange(s, item, { logo: kit.logo })
        changed.logos++
      }
    }
    // Si el proyecto tiene tema de interfaz, la marca y el tema son lo mismo.
    if (s.rest?.interfaz) {
      const tema = temaDesdeMarca(kit)
      s.items = aplicarTema(s.items, tema)
      s.rest = { ...s.rest, interfaz: { tema } }
      changed.piezas += s.items.filter((item) => item.title?.interfaz).length
    }
    core.save(s)
    return { marca: kit.nombre, cambiado: changed, nota: 'Mira el resultado con primecut_ver_cuadros: las piezas con colores usan la paleta en su orden y los textos, la letra y el color de texto de la marca.' }
  }
  return fail('La acción es listar, ver, guardar, aplicar o borrar.')
}
