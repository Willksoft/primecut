/** Dibuja los modelos 3D con WebGL, igual en el visor y al exportar (ver model/model3d.ts y model/models.ts). */
import { unpackModel, type Mesh } from '../model/model3d'
import { onModel, packedModel } from '../model/models'
import type { VistaModelo } from '../model/ownpiece-types'
import { darPorApagada, falloDeDibujo } from './grafica.ts'
import { arrived } from './stored'

const VERTEX = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 uv; layout(location=3) in vec3 tint;
uniform mat3 u_turn; uniform float u_far, u_zoom;
out vec3 v_n; out vec3 v_p; out vec2 v_uv; out vec3 v_tint;
void main() {
  vec3 at = u_turn * p;
  v_n = u_turn * n; v_p = at; v_uv = uv; v_tint = tint;
  float deep = u_far - at.z;
  gl_Position = vec4(at.xy * u_zoom, (deep - u_far) * 0.5 * deep / u_far, deep);
}`

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 v_n; in vec3 v_p; in vec2 v_uv; in vec3 v_tint;
uniform vec4 u_color; uniform float u_metal, u_rough, u_light, u_shine, u_far; uniform vec3 u_side; uniform bool u_textured; uniform sampler2D u_map;
out vec4 color;
vec3 studio(vec3 d, float rough) {
  float up = smoothstep(-0.6 - rough * 0.4, 0.75 + rough * 0.4, d.y);
  vec3 c = mix(vec3(0.10, 0.10, 0.12), vec3(0.95, 0.97, 1.0), up);
  float tight = mix(26.0, 3.0, rough);
  c += vec3(1.5) * pow(max(dot(d, u_side), 0.0), tight) * mix(1.0, 0.35, rough);
  c += vec3(0.55, 0.6, 0.7) * pow(max(dot(d, normalize(vec3(-u_side.x, 0.25, -0.35))), 0.0), tight * 0.6) * mix(1.0, 0.4, rough);
  return c;
}
void main() {
  vec3 view = normalize(vec3(0.0, 0.0, u_far) - v_p);
  vec3 n = normalize(v_n);
  if (dot(n, view) < 0.0) n = -n;
  vec4 paint = u_color * vec4(v_tint, 1.0);
  if (u_textured) { vec4 t = texture(u_map, v_uv); paint *= vec4(pow(t.rgb, vec3(2.2)), t.a); }
  if (paint.a < 0.02) discard;
  float rough = clamp(u_rough, 0.05, 1.0);
  vec3 f0 = mix(vec3(0.04), paint.rgb, u_metal);
  float facing = max(dot(n, view), 0.0);
  vec3 fresnel = f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - facing, 5.0);
  float key = max(dot(n, u_side), 0.0);
  vec3 around = mix(vec3(0.20, 0.20, 0.23), vec3(0.62, 0.64, 0.68), n.y * 0.5 + 0.5);
  float back = pow(max(dot(n, normalize(vec3(-u_side.x, 0.3, -0.6))), 0.0), 2.0) * 0.35;
  vec3 c = paint.rgb * (1.0 - u_metal) * (around + key * 0.85 + back) * u_light;
  vec3 h = normalize(u_side + view);
  float a = rough * rough; float nh = max(dot(n, h), 0.0); float q = nh * nh * (a * a - 1.0) + 1.0;
  float glint = min(a * a / (3.1416 * q * q), 18.0) * key * 0.25;
  c += fresnel * (studio(reflect(-view, n), rough) * mix(0.5, 1.0, u_metal) + glint) * u_shine * u_light;
  c = c / (1.0 + max(max(c.r, c.g), c.b) * 0.12);
  color = vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)) * paint.a, paint.a);
}`

interface Loaded {
  mesh: Mesh
  images: (ImageBitmap | null)[]
}
interface OnCard {
  vao: WebGLVertexArrayObject
  textures: (WebGLTexture | null)[]
  buffers: WebGLBuffer[]
}
interface Engine {
  canvas: OffscreenCanvas
  gl: WebGL2RenderingContext
  program: WebGLProgram
  at: Map<string, WebGLUniformLocation | null>
  cards: Map<string, OnCard>
}

const loaded = new Map<string, Loaded>()
const loading = new Map<string, Promise<void>>()
const broken = new Set<string>()
let engine: Engine | null = null

/** Desempaqueta un modelo y abre sus texturas. Uno dañado se queda sin dibujar: la pieza lo dice. */
function load(id: string): Promise<void> {
  const going = loading.get(id)
  if (going) return going
  const packed = packedModel(id)
  if (!packed) return Promise.resolve()
  const made = (async () => {
    try {
      const mesh = unpackModel(packed)
      const images = await Promise.all(
        mesh.textures.map((t) =>
          createImageBitmap(new Blob([t.bytes as BlobPart], { type: t.mime }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).catch(() => null),
        ),
      )
      loaded.set(id, { mesh, images })
    } catch (e) {
      console.warn('No se pudo abrir el modelo 3D', e)
      broken.add(id)
    }
    arrived()
  })()
  loading.set(id, made)
  return made
}
onModel((id) => void load(id))

/** Espera a los modelos que se están abriendo: antes de exportar tienen que estar todos. */
export const loadModels = async (): Promise<void> => {
  await Promise.all(loading.values())
}

/** El motor llegó a funcionar: si ahora no se puede abrir, es que la gráfica se fue, no que el equipo no pueda. */
let funciona = false

function start(): Engine | null {
  if (engine && !engine.gl.isContextLost()) return engine
  const canvas = new OffscreenCanvas(2, 2)
  const gl = canvas.getContext('webgl2', { alpha: true, depth: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true })
  if (!gl) {
    if (funciona) darPorApagada()
    return null
  }
  const program = gl.createProgram()!
  const sources: [number, string][] = [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ]
  for (const [type, code] of sources) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, code)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw falloDeDibujo(gl, `Modelo 3D: ${gl.getShaderInfoLog(shader)}`)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw falloDeDibujo(gl, `Modelo 3D: ${gl.getProgramInfoLog(program)}`)
  canvas.addEventListener('webglcontextlost', () => {
    engine = null
    arrived()
  })
  const names = ['u_turn', 'u_far', 'u_zoom', 'u_color', 'u_metal', 'u_rough', 'u_light', 'u_shine', 'u_side', 'u_textured', 'u_map']
  engine = { canvas, gl, program, at: new Map(names.map((name) => [name, gl.getUniformLocation(program, name)])), cards: new Map() }
  funciona = true
  return engine
}

/** La malla en la tarjeta gráfica; se guardan las ocho últimas. */
function card(e: Engine, id: string, { mesh, images }: Loaded): OnCard {
  const known = e.cards.get(id)
  if (known) return known
  const { gl, cards } = e
  if (cards.size >= 8) {
    const [oldest, old] = [...cards][0]
    gl.deleteVertexArray(old.vao)
    for (const buffer of old.buffers) gl.deleteBuffer(buffer)
    for (const texture of old.textures) gl.deleteTexture(texture)
    cards.delete(oldest)
  }
  const vao = gl.createVertexArray()!
  gl.bindVertexArray(vao)
  const buffers: WebGLBuffer[] = []
  const attribute = (n: number, size: number, data: Float32Array | undefined) => {
    if (!data) return
    const buffer = gl.createBuffer()!
    buffers.push(buffer)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(n)
    gl.vertexAttribPointer(n, size, gl.FLOAT, false, 0, 0)
  }
  attribute(0, 3, mesh.positions)
  attribute(1, 3, mesh.normals)
  attribute(2, 2, mesh.uvs)
  attribute(3, 3, mesh.colors)
  const order = gl.createBuffer()!
  buffers.push(order)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW)
  const textures = images.map((image) => {
    if (!image) return null
    const texture = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    return texture
  })
  const made = { vao, textures, buffers }
  cards.set(id, made)
  return made
}

const rad = (degrees: number) => (degrees * Math.PI) / 180

/** Girar (Y), inclinar (X) y ladear (Z), por columnas como lo quiere WebGL. */
function turning({ giro, inclinacion, ladeo }: VistaModelo): Float32Array {
  const [cy, sy] = [Math.cos(rad(giro)), Math.sin(rad(giro))]
  const [cx, sx] = [Math.cos(rad(inclinacion)), Math.sin(rad(inclinacion))]
  const [cz, sz] = [Math.cos(rad(-ladeo)), Math.sin(rad(-ladeo))]
  const rows = [
    [cz * cy - sz * sx * sy, -sz * cx, cz * sy + sz * sx * cy],
    [sz * cy + cz * sx * sy, cz * cx, sz * sy - cz * sx * cy],
    [-cx * sy, sx, cx * cy],
  ]
  return new Float32Array([0, 1, 2].flatMap((c) => rows.map((r) => r[c])))
}

const FINISHES: Record<string, { metal: number; rough: number }> = {
  mate: { metal: 0, rough: 0.95 },
  brillante: { metal: 0, rough: 0.12 },
  metal: { metal: 1, rough: 0.35 },
  cromo: { metal: 1, rough: 0.06 },
}

const linear = (hex: string): number[] => [1, 3, 5].map((i) => ((parseInt(hex.slice(i, i + 2), 16) || 0) / 255) ** 2.2)

/** Cuánto más ancho que el modelo es su lienzo: así gira sin cortarse por las esquinas. */
export const ROOM = 1.95
const BIGGEST = 2400

/**
 * El modelo, visto así, en un lienzo cuadrado transparente de `pixels` de lado (que abarca ROOM veces su tamaño).
 * undefined si no existe o no se puede dibujar; null si todavía se está abriendo. El lienzo se reutiliza: hay que
 * pintarlo enseguida.
 */
export function drawModel(id: string, vista: VistaModelo, pixels: number): OffscreenCanvas | null | undefined {
  if (!packedModel(id) || broken.has(id)) return undefined
  const ready = loaded.get(id)
  if (!ready) {
    void load(id)
    return null
  }
  const e = start()
  if (!e) return undefined
  const { gl, canvas, at } = e
  const side = Math.max(2, Math.min(BIGGEST, Math.ceil(pixels)))
  if (canvas.width !== side) canvas.width = canvas.height = side
  const { vao, textures } = card(e, id, ready)
  gl.viewport(0, 0, side, side)
  gl.depthMask(true)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
  gl.enable(gl.DEPTH_TEST)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.useProgram(e.program)
  gl.bindVertexArray(vao)
  if (!ready.mesh.colors) gl.vertexAttrib3f(3, 1, 1, 1)
  const far = 3.4 / Math.max(0.2, Math.min(2, vista.perspectiva))
  gl.uniformMatrix3fv(at.get('u_turn')!, false, turning(vista))
  gl.uniform1f(at.get('u_far')!, far)
  gl.uniform1f(at.get('u_zoom')!, (far * 2) / ROOM)
  gl.uniform1f(at.get('u_light')!, vista.luz)
  gl.uniform1f(at.get('u_shine')!, vista.reflejos)
  const from = [Math.sin(rad(vista.lado)) * 0.8, 0.62, Math.cos(rad(vista.lado)) * 0.8]
  const long = Math.hypot(...from)
  gl.uniform3f(at.get('u_side')!, from[0] / long, from[1] / long, from[2] / long)
  gl.uniform1i(at.get('u_map')!, 0)
  gl.activeTexture(gl.TEXTURE0)
  const finish = FINISHES[vista.acabado]
  const own = /^#[0-9a-f]{6}$/i.test(vista.color) ? linear(vista.color) : null
  // Primero lo macizo y después lo transparente, que deja ver lo de detrás.
  for (const clear of [false, true]) {
    if (clear) gl.enable(gl.BLEND)
    else gl.disable(gl.BLEND)
    gl.depthMask(!clear)
    for (const part of ready.mesh.parts) {
      if (part.color[3] < 0.999 !== clear) continue
      const texture = own || part.texture === undefined ? null : textures[part.texture]
      const [r, g, b] = own ?? part.color
      gl.uniform4f(at.get('u_color')!, r, g, b, part.color[3])
      gl.uniform1f(at.get('u_metal')!, finish?.metal ?? part.metal)
      gl.uniform1f(at.get('u_rough')!, finish?.rough ?? part.rough)
      gl.uniform1i(at.get('u_textured')!, texture ? 1 : 0)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.drawElements(gl.TRIANGLES, part.count, gl.UNSIGNED_INT, part.start * 4)
    }
  }
  gl.depthMask(true)
  gl.bindVertexArray(null)
  return canvas
}
