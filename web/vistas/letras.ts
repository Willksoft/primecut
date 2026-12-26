import localFont from 'next/font/local'

const dmSans = localFont({
  src: [
    { path: '../fuentes/dm-sans-latin-wght-normal.woff2', weight: '100 1000', style: 'normal' },
    { path: '../fuentes/dm-sans-latin-ext-wght-normal.woff2', weight: '100 1000', style: 'normal' },
  ],
  variable: '--letra',
  display: 'swap',
  fallback: ['system-ui', 'Segoe UI', 'sans-serif'],
})

// Letra de la marca (PrimeCut): Inter, más gruesa y compacta que la del resto de la web.
const inter = localFont({
  src: [{ path: '../fuentes/inter-latin-wght-normal.woff2', weight: '100 900', style: 'normal' }],
  variable: '--letra-marca',
  display: 'swap',
  fallback: ['system-ui', 'Segoe UI', 'sans-serif'],
})

/** Las clases que dan sus letras al documento: van en <html>. */
export const letras = `${dmSans.variable} ${inter.variable}`
