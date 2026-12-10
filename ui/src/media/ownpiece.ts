/** Dibuja una pieza propia (un guion en JavaScript) con el mismo código en el visor y al exportar. */
import type { Size } from '../model/compose'
import { dibujarPieza, EJEMPLO_PIEZA, PIEZA_PROPIA, type ContextoLienzo, type ImagenFuente } from '../model/ownpiece'
import type { Title } from '../model/title'
import { drawModel, ROOM } from './model3d'
import { picture } from './samples'

type G = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D

/** Las fotos de la capa ya abiertas, en el orden en que las pide «foto(i, …)». */
function fotoDe(title: Title, indice: number): ImagenFuente | undefined {
  const id = title.graphic?.images?.[indice]
  if (!id) return undefined
  return picture(id)
}

/** Un aviso pequeño sobre la capa: el guion falló, pero el proyecto sigue. */
function aviso(g: G, size: Size, mensaje: string): void {
  g.save()
  g.setTransform(1, 0, 0, 1, 0, 0)
  const height = Math.max(22, Math.round(size.height / 38))
  g.font = `600 ${height * 0.52}px "Inter Variable", Inter, "Segoe UI", sans-serif`
  g.textAlign = 'left'
  g.textBaseline = 'middle'
  const text = `Pieza propia: ${mensaje}`
  const width = Math.min(size.width - 24, g.measureText(text).width + height * 0.7)
  g.fillStyle = 'rgba(120, 12, 22, 0.82)'
  g.beginPath()
  g.roundRect(12, 12, width, height, height / 2)
  g.fill()
  g.fillStyle = '#ffffff'
  g.fillText(text, 12 + height * 0.35, 12 + height / 2)
  g.restore()
}

/**
 * Dibuja la pieza propia en el cuadro de la capa. W = 1000 × proporción y H = 1000, con el
 * origen arriba a la izquierda; x = y = 0,5 no desplaza. Si el guion falla, deja un aviso.
 */
export function dibujarPiezaPropia(g: G, title: Title, size: Size, segundos: number, duracion = 4): void {
  const graphic = title.graphic
  if (!graphic || graphic.kind !== PIEZA_PROPIA) return
  const alto = 1000
  const ancho = (size.width / size.height) * alto
  const factor = typeof graphic.size === 'number' && Number.isFinite(graphic.size) ? graphic.size : 1
  const escala = (size.height / alto) * factor
  const base = g as unknown as ContextoLienzo
  let falta = false
  g.save()
  try {
    g.translate(size.width / 2 + (title.x - 0.5) * size.width, size.height / 2 + (title.y - 0.5) * size.height)
    g.scale(escala, escala)
    g.translate(-ancho / 2, -alto / 2)
    const resultado = dibujarPieza({
      codigo: typeof graphic.code === 'string' && graphic.code.trim() ? graphic.code : EJEMPLO_PIEZA,
      lienzo: base,
      ancho,
      alto,
      segundos,
      duracion: Math.max(0.1, duracion),
      escala,
      texto: typeof title.text === 'string' ? title.text : '',
      segundo: typeof graphic.second === 'string' ? graphic.second : '',
      valor: typeof graphic.value === 'number' && Number.isFinite(graphic.value) ? graphic.value : 0,
      colores: Array.isArray(graphic.colors) ? graphic.colors.filter((c): c is string => typeof c === 'string') : [],
      ajustes: graphic.ajustes,
      obtenerFoto: (indice) => fotoDe(title, indice) ?? null,
      obtenerModelo: (indice, vista, pixeles) => {
        const id = graphic.models?.[indice]
        const imagen = id ? drawModel(id, vista, pixeles * ROOM) : undefined
        if (imagen === undefined) falta = true
        return imagen ? { imagen, margen: ROOM } : null
      },
    })
    if (falta) aviso(g, size, 'falta el modelo 3D')
    if (!resultado.ok && resultado.error) aviso(g, size, `${resultado.error.mensaje} (línea ${resultado.error.linea})`)
  } finally {
    g.restore()
  }
}
