/** El JSX de desarrollo: igual que jsx-runtime.ts, con los avisos de React. */
import type { ElementType, Key } from 'react'
import * as real from 'react/jsx-dev-runtime'
import { spoken } from './jsx-runtime.ts'

export type { JSX } from 'react/jsx-runtime'
export { Fragment } from 'react'

export const jsxDEV = (type: ElementType, props: unknown, key: Key | undefined, isStatic: boolean, source?: unknown, self?: unknown) =>
  (real.jsxDEV as (...a: unknown[]) => ReturnType<typeof real.jsxDEV>)(type, spoken(type, props), key, isStatic, source, self)
