/**
 * El módulo «Código»: un video escrito como módulo JavaScript (.mjs), el sistema propio de Prime Cut Pro (ver
 * agent/codigo.ts). Aquí solo lo que no depende de la ventana: el ejemplo de partida y los nombres.
 */

/** Con lo que empieza el módulo la primera vez: corto, que se vea entero y que enseñe lo que se puede calcular. */
export const EJEMPLO_CODIGO = `// Un video escrito en código. Cambia algo y pulsa «Ver» (Ctrl+Intro).
// Las capas son las de primecut_capas: textos, formas, piezas, fotos,
// videos, sonido y HTML con @keyframes. Guía: tema «codigo».
const marca = { fondo: '#ffffff', tinta: '#0b0b0f', acento: '#2f6bff' }
const pasos = ['Escribe', 'Mira', 'Exporta']

export default {
  nombre: 'Video en código',
  formato: '16:9',
  segundos: 5,
  capas: [
    { tipo: 'forma', forma: 'rect', ancho: 1.778, alto: 1, color: marca.fondo, en: 0, hasta: 5 },
    { texto: 'Dale vida a tus ideas', letra: 0.09, color: marca.tinta, y: 0.42, en: 0.2, hasta: 5 },
    // Una capa por paso, cada una un poco más tarde.
    ...pasos.map((paso, i) => ({
      texto: paso, letra: 0.05, color: marca.acento,
      x: 0.32 + i * 0.18, y: 0.6, en: 0.8 + i * 0.3, hasta: 5,
    })),
  ],
}
`

/** El nombre del archivo que se propone al guardar: el de la composición, sin lo que Windows no admite. */
export function nombreDeArchivo(codigo: string): string {
  const nombre = /\bnombre\s*:\s*(['"`])([^'"`\n]{1,60})\1/.exec(codigo)?.[2] ?? 'video'
  const limpio = nombre.replace(/[<>:"/\\|?*]/g, '').replace(/\s+/g, ' ').trim()
  return `${limpio || 'video'}.mjs`
}
