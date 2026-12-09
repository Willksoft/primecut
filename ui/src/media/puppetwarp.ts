/** Deforma una imagen con la marioneta: una malla fina cuyos vértices se mueven y llevan la imagen consigo. */
import { warp, type Point } from '../model/puppet'

/** Cuánto aire se deja alrededor, en fracción de la imagen: por ahí asoma lo que se sale. */
export const PUPPET_ROOM = 0.3
const COLUMNS = 48

interface Painter {
  canvas: OffscreenCanvas
  gl: WebGLRenderingContext
  place: number
  from: number
  points: WebGLBuffer
  uv: WebGLBuffer
}

let painter: Painter | null = null

function ready(): Painter {
  if (painter && !painter.gl.isContextLost()) return painter
  const canvas = new OffscreenCanvas(2, 2)
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: true })
  if (!gl) throw new Error('Este equipo no puede deformar la imagen (falta WebGL).')
  const shader = (type: number, source: string) => {
    const made = gl.createShader(type)!
    gl.shaderSource(made, source)
    gl.compileShader(made)
    return made
  }
  const program = gl.createProgram()!
  gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 place; attribute vec2 from; varying vec2 at; void main() { at = from; gl_Position = vec4(place, 0.0, 1.0); }'))
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, 'precision mediump float; uniform sampler2D image; varying vec2 at; void main() { gl_FragColor = texture2D(image, at); }'))
  gl.linkProgram(program)
  gl.useProgram(program)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  for (const [name, value] of [
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
  ])
    gl.texParameteri(gl.TEXTURE_2D, name, value)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  painter = { canvas, gl, place: gl.getAttribLocation(program, 'place'), from: gl.getAttribLocation(program, 'from'), points: gl.createBuffer()!, uv: gl.createBuffer()! }
  return painter
}

/**
 * `image` mide `width`×`height`. `rest` y `now` van en fracción de la imagen. `room` es el aire que se deja a cada
 * lado (el resultado mide `1 + 2·room` veces la imagen).
 */
export function puppetWarp(image: OffscreenCanvas, width: number, height: number, rest: Point[], now: Point[], room = PUPPET_ROOM): OffscreenCanvas {
  const { canvas, gl, place, from, points, uv } = ready()
  canvas.width = Math.round(width * (1 + 2 * room))
  canvas.height = Math.round(height * (1 + 2 * room))
  gl.viewport(0, 0, canvas.width, canvas.height)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)

  const pixels = (list: Point[]) => list.map(([x, y]): Point => [x * width, y * height])
  const pinned = pixels(rest)
  const moved = pixels(now)
  const columns = COLUMNS
  const rows = Math.max(4, Math.min(96, Math.round((COLUMNS * height) / width)))
  const where = new Float32Array((columns + 1) * (rows + 1) * 2)
  const source = new Float32Array(where.length)
  for (let r = 0; r <= rows; r++)
    for (let c = 0; c <= columns; c++) {
      const i = (r * (columns + 1) + c) * 2
      source[i] = c / columns
      source[i + 1] = r / rows
      const [x, y] = warp(pinned, moved, [(c / columns) * width, (r / rows) * height])
      where[i] = ((x / width + room) / (1 + 2 * room)) * 2 - 1
      where[i + 1] = 1 - ((y / height + room) / (1 + 2 * room)) * 2
    }
  // Dos triángulos por casilla.
  const triangles = new Uint16Array(columns * rows * 6)
  for (let r = 0, n = 0; r < rows; r++)
    for (let c = 0; c < columns; c++) {
      const a = r * (columns + 1) + c
      const b = a + columns + 1
      triangles.set([a, b, a + 1, a + 1, b, b + 1], n)
      n += 6
    }

  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
  for (const [buffer, data, attribute] of [
    [points, where, place],
    [uv, source, from],
  ] as const) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW)
    gl.enableVertexAttribArray(attribute)
    gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0)
  }
  const order = gl.createBuffer()
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STREAM_DRAW)
  gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0)
  gl.deleteBuffer(order)
  return canvas
}
