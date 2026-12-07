/**
 * El formato Lottie (Bodymovin): lo mínimo que se escribe y se lee aquí. Es JSON normal, así que
 * no hace falta ninguna librería. Solo se declara lo que usa la conversión; lo demás del archivo
 * se ignora sin ejecutarlo.
 */

export type LottieColor = [number, number, number, number?]

export interface LottieHandle {
  x: number | number[]
  y: number | number[]
}

export interface LottieKeyframe {
  /** Segundo (no cuadro) de la composición. */
  t: number
  /** Valor al empezar el tramo. */
  s?: number | number[]
  /** Valor al terminar (algunos exportadores lo omiten). */
  e?: number | number[]
  /** Curva de entrada y de salida, como en After Effects. */
  i?: LottieHandle
  o?: LottieHandle
  /** Tangentes espaciales de la posición. */
  to?: number[]
  ti?: number[]
  /** 1 = se queda quieto hasta la siguiente clave. */
  h?: 0 | 1
}

export interface LottieAnimated {
  a: 1
  k: LottieKeyframe[]
}

export interface LottieStatic {
  a?: 0
  k: number | number[] | LottieColor | LottiePath
}

export type LottieValue = LottieStatic | LottieAnimated

export interface LottieTransform {
  a?: LottieValue
  p?: LottieValue
  s?: LottieValue
  r?: LottieValue
  o?: LottieValue
  sk?: LottieValue
  sa?: LottieValue
}

export interface LottiePath {
  c?: boolean
  v: number[][]
  i: number[][]
  o: number[][]
}

export interface LottieShapeItem {
  ty: string
  nm?: string
  [key: string]: unknown
}

export interface LottieMask {
  inv?: boolean
  mode?: string
  pt?: LottieValue
  o?: LottieValue
  x?: LottieValue
}

export interface LottieTextDocument {
  t?: string
  f?: string
  s?: number
  fc?: number[]
  sc?: number[]
  sw?: number
  j?: number
  lh?: number
  ls?: number
  tr?: number
  ca?: number
}

export interface LottieText {
  d?: { k?: { s?: LottieTextDocument; t?: number }[] }
  a?: unknown[]
  p?: unknown
  m?: unknown
}

export interface LottieFont {
  fName?: string
  fFamily?: string
  fStyle?: string
  fWeight?: number
  ascent?: number
}

export interface LottieLayer {
  ty: number
  ind?: number
  nm?: string
  parent?: number
  ip?: number
  op?: number
  st?: number
  sr?: number
  ks?: LottieTransform
  shapes?: LottieShapeItem[]
  t?: LottieText
  refId?: string
  w?: number
  h?: number
  sw?: number
  sh?: number
  sc?: string
  masksProperties?: LottieMask[]
  tt?: number
  td?: number
  ef?: unknown[]
  x?: unknown
  [key: string]: unknown
}

export interface LottieAsset {
  id: string
  layers?: LottieLayer[]
  w?: number
  h?: number
  p?: string
  u?: string
  e?: number
}

export interface LottieAnimation {
  v: string
  fr: number
  ip: number
  op: number
  w: number
  h: number
  nm?: string
  ddd?: number
  assets?: LottieAsset[]
  fonts?: { list?: LottieFont[] }
  layers: LottieLayer[]
  markers?: unknown[]
}
