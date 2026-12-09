/**
 * El JSX de la aplicación: el de React, que además traduce lo que se lee en los elementos del navegador (su texto y
 * sus rótulos). Con `translate="no"` o en lo que se escribe a mano, no se toca nada.
 */
import { createElement, Fragment, type ElementType, type Key } from 'react'
import * as real from 'react/jsx-runtime'
import { language, tr } from './lang.ts'

export type { JSX } from 'react/jsx-runtime'
export { Fragment, createElement }

const SPOKEN = ['title', 'aria-label', 'placeholder', 'alt', 'label', 'data-tip', 'aria-description', 'aria-valuetext']

const said = (child: unknown): unknown => (typeof child === 'string' ? tr(child) : Array.isArray(child) ? child.map(said) : child)

export function spoken(type: ElementType, props: unknown): unknown {
  if (language === 'es' || typeof type !== 'string') return props
  const out = { ...(props as Record<string, unknown>) }
  for (const name of SPOKEN) if (typeof out[name] === 'string') out[name] = tr(out[name] as string)
  if (out.translate !== 'no' && !out.contentEditable && type !== 'textarea' && out.children !== undefined) {
    // Una opción sin «value» usa su texto como valor: se guarda el original.
    if (type === 'option' && out.value === undefined && typeof out.children === 'string') out.value = out.children
    out.children = said(out.children)
  }
  return out
}

export const jsx = (type: ElementType, props: unknown, key?: Key) => real.jsx(type, spoken(type, props), key)
export const jsxs = (type: ElementType, props: unknown, key?: Key) => real.jsxs(type, spoken(type, props), key)
