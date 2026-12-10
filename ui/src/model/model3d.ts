/**
 * Lee modelos 3D (.glb, .gltf de un solo archivo, .obj y .stl) y los deja en una malla sencilla: posiciones centradas
 * (el lado más largo mide 1), normales, textura y color de cada parte. Esa malla se guarda empaquetada en el proyecto
 * (ver models.ts) y la dibuja media/model3d.ts. No conoce el navegador: la usan también la consola y el MCP.
 */

export interface MeshPart {
  /** Desde qué índice y cuántos. */
  start: number
  count: number
  /** Color lineal de 0 a 1, con su opacidad. */
  color: [number, number, number, number]
  metal: number
  rough: number
  texture?: number
}

export interface MeshTexture {
  mime: string
  bytes: Uint8Array
}

export interface Mesh {
  positions: Float32Array
  normals: Float32Array
  uvs?: Float32Array
  colors?: Float32Array
  indices: Uint32Array
  parts: MeshPart[]
  textures: MeshTexture[]
}

export const MODEL_FILES = ['glb', 'gltf', 'obj', 'stl']
export const isModelName = (name: string): boolean => new RegExp(`\\.(${MODEL_FILES.join('|')})$`, 'i').test(name)

/** Con más triángulos que estos el visor dejaría de ir fluido. */
export const MAX_TRIANGLES = 400_000
export const MAX_MODEL_BYTES = 80_000_000

const TOO_MANY = 'El modelo tiene más de 400.000 triángulos: simplifícalo antes de importarlo.'
const BROKEN = 'El modelo está incompleto o dañado.'
const PLAIN: Omit<MeshPart, 'start' | 'count'> = { color: [0.6, 0.61, 0.64, 1], metal: 0, rough: 0.5 }

/** Va juntando vértices y partes; al terminar los centra y calcula lo que falte. */
class Builder {
  positions: number[] = []
  normals: number[] = []
  uvs: number[] = []
  colors: number[] = []
  indices: number[] = []
  parts: MeshPart[] = []
  hasUv = false
  hasColor = false
  /** Vértices a los que hay que calcularles la normal. */
  bare: number[] = []

  get vertices(): number {
    return this.positions.length / 3
  }

  part(start: number, how: Omit<MeshPart, 'start' | 'count'>): void {
    const count = this.indices.length - start
    if (count > 0) this.parts.push({ start, count, ...how })
    if (this.indices.length / 3 > MAX_TRIANGLES) throw new Error(TOO_MANY)
  }

  done(textures: MeshTexture[] = []): Mesh {
    const { positions, normals, indices } = this
    if (!indices.length) throw new Error('El modelo no tiene ninguna superficie que dibujar.')
    const missing = new Set(this.bare)
    if (missing.size)
      for (let i = 0; i < indices.length; i += 3) {
        const [a, b, c] = [indices[i] * 3, indices[i + 1] * 3, indices[i + 2] * 3]
        const u = [0, 1, 2].map((k) => positions[b + k] - positions[a + k])
        const v = [0, 1, 2].map((k) => positions[c + k] - positions[a + k])
        const face = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
        for (const at of [a, b, c]) if (missing.has(at / 3)) for (let k = 0; k < 3; k++) normals[at + k] += face[k]
      }
    const low = [Infinity, Infinity, Infinity]
    const high = [-Infinity, -Infinity, -Infinity]
    for (let i = 0; i < positions.length; i++) {
      const value = positions[i]
      if (!Number.isFinite(value)) throw new Error(BROKEN)
      low[i % 3] = Math.min(low[i % 3], value)
      high[i % 3] = Math.max(high[i % 3], value)
    }
    const size = Math.max(...high.map((h, k) => h - low[k])) || 1
    const placed = Float32Array.from(positions, (value, i) => (value - (low[i % 3] + high[i % 3]) / 2) / size)
    const turned = new Float32Array(normals.length)
    for (let i = 0; i < normals.length; i += 3) {
      const long = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1
      for (let k = 0; k < 3; k++) turned[i + k] = normals[i + k] / long
    }
    return {
      positions: placed,
      normals: turned,
      ...(this.hasUv ? { uvs: Float32Array.from(this.uvs) } : {}),
      ...(this.hasColor ? { colors: Float32Array.from(this.colors) } : {}),
      indices: Uint32Array.from(indices),
      parts: this.parts,
      textures,
    }
  }
}

// ---------- glTF ----------

interface Accessor {
  bufferView?: number
  byteOffset?: number
  componentType: number
  count: number
  type: string
  normalized?: boolean
  sparse?: unknown
}
interface Primitive {
  attributes: Record<string, number>
  indices?: number
  material?: number
  mode?: number
}
interface Node3 {
  mesh?: number
  children?: number[]
  matrix?: number[]
  translation?: number[]
  rotation?: number[]
  scale?: number[]
  skin?: number
}
interface Gltf {
  scene?: number
  scenes?: { nodes?: number[] }[]
  nodes?: Node3[]
  meshes?: { primitives: Primitive[] }[]
  materials?: {
    pbrMetallicRoughness?: { baseColorFactor?: number[]; baseColorTexture?: { index: number }; metallicFactor?: number; roughnessFactor?: number }
    alphaMode?: string
  }[]
  textures?: { source?: number; extensions?: Record<string, { source?: number }> }[]
  images?: { uri?: string; mimeType?: string; bufferView?: number }[]
  accessors?: Accessor[]
  bufferViews?: { buffer: number; byteOffset?: number; byteLength: number; byteStride?: number }[]
  buffers?: { uri?: string; byteLength: number }[]
  extensionsRequired?: string[]
}

/** Matriz 4×4 por columnas. */
type Mat4 = number[]
const IDENTITY: Mat4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
const times = (a: Mat4, b: Mat4): Mat4 =>
  Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + (i % 4)] * b[(i >> 2) * 4 + k], 0))

function placeOf(node: Node3): Mat4 {
  if (node.matrix?.length === 16) return node.matrix
  const [x, y, z, w] = node.rotation ?? [0, 0, 0, 1]
  const [sx, sy, sz] = node.scale ?? [1, 1, 1]
  const [tx, ty, tz] = node.translation ?? [0, 0, 0]
  return [
    (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1,
  ]
}

const fromDataUri = (uri: string): Uint8Array => {
  const comma = uri.indexOf(',')
  const body = uri.slice(comma + 1)
  return /;base64$/i.test(uri.slice(0, comma)) ? bytesOf(body) : new TextEncoder().encode(decodeURIComponent(body))
}

/** Extensiones obligatorias que no cambian lo que se lee aquí. */
const FINE = /^(KHR_materials_|KHR_texture_transform|KHR_mesh_quantization|EXT_texture_webp)/
const COMPONENTS: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }

/** Tipo de número de glTF → cuántos bytes ocupa, cuál es su máximo y cómo se lee. */
const NUMBERS: Record<number, [bytes: number, most: number, read: (raw: DataView, at: number) => number]> = {
  5120: [1, 127, (raw, at) => raw.getInt8(at)],
  5121: [1, 255, (raw, at) => raw.getUint8(at)],
  5122: [2, 32767, (raw, at) => raw.getInt16(at, true)],
  5123: [2, 65535, (raw, at) => raw.getUint16(at, true)],
  5125: [4, 1, (raw, at) => raw.getUint32(at, true)],
  5126: [4, 1, (raw, at) => raw.getFloat32(at, true)],
}

function readGltf(gltf: Gltf, chunk: Uint8Array | undefined): Mesh {
  const strange = (gltf.extensionsRequired ?? []).find((e) => !FINE.test(e))
  if (strange) throw new Error(`El modelo viene comprimido (${strange}) y no se puede leer: expórtalo como GLB sin comprimir.`)
  const buffers = (gltf.buffers ?? []).map((b) => {
    if (!b.uri) return chunk ?? new Uint8Array()
    if (!b.uri.startsWith('data:')) throw new Error('Ese .gltf necesita otros archivos: expórtalo como .glb, que lo lleva todo dentro.')
    return fromDataUri(b.uri)
  })
  const view = (n: number): Uint8Array => {
    const v = gltf.bufferViews?.[n]
    const buffer = v && buffers[v.buffer]
    const from = v?.byteOffset ?? 0
    if (!buffer || from + v.byteLength > buffer.length) throw new Error(BROKEN)
    return buffer.subarray(from, from + v.byteLength)
  }
  const read = (n: number): { data: Float64Array; size: number; count: number } => {
    const a = gltf.accessors?.[n]
    if (!a || !(a.count >= 0) || a.count > 10_000_000) throw new Error(BROKEN)
    if (a.sparse) throw new Error('El modelo usa datos dispersos, que no se admiten: vuelve a exportarlo como GLB.')
    const size = COMPONENTS[a.type] ?? 1
    const data = new Float64Array(a.count * size)
    if (a.bufferView === undefined || !a.count) return { data, size, count: a.count }
    const kind = NUMBERS[a.componentType]
    if (!kind) throw new Error(BROKEN)
    const [wide, most, number] = kind
    const bytes = view(a.bufferView)
    const step = gltf.bufferViews![a.bufferView].byteStride || wide * size
    const from = a.byteOffset ?? 0
    if (from + step * (a.count - 1) + wide * size > bytes.length) throw new Error(BROKEN)
    const raw = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    const unit = a.normalized ? most : 1
    for (let i = 0; i < a.count; i++) for (let k = 0; k < size; k++) data[i * size + k] = number(raw, from + i * step + k * wide) / unit
    return { data, size, count: a.count }
  }

  const textures: MeshTexture[] = []
  const known = new Map<number, number | undefined>()
  const textureOf = (n: number): number | undefined => {
    if (known.has(n)) return known.get(n)
    const texture = gltf.textures?.[n]
    const image = gltf.images?.[texture?.source ?? texture?.extensions?.EXT_texture_webp?.source ?? -1]
    let made: number | undefined
    if (image?.bufferView !== undefined) made = textures.push({ mime: image.mimeType ?? 'image/png', bytes: view(image.bufferView).slice() }) - 1
    else if (image?.uri?.startsWith('data:')) {
      const mime = image.mimeType ?? /^data:([^;,]+)/.exec(image.uri)?.[1] ?? 'image/png'
      made = textures.push({ mime, bytes: fromDataUri(image.uri) }) - 1
    }
    known.set(n, made)
    return made
  }

  const out = new Builder()
  const add = (primitive: Primitive, place: Mat4): void => {
    // Solo triángulos sueltos: ni líneas ni puntos.
    if ((primitive.mode ?? 4) !== 4) return
    const { POSITION, NORMAL, TEXCOORD_0, COLOR_0 } = primitive.attributes as Record<string, number | undefined>
    if (POSITION === undefined) return
    const position = read(POSITION)
    const normal = NORMAL !== undefined ? read(NORMAL) : undefined
    const uv = TEXCOORD_0 !== undefined ? read(TEXCOORD_0) : undefined
    const paint = COLOR_0 !== undefined ? read(COLOR_0) : undefined
    if (uv) out.hasUv = true
    if (paint) out.hasColor = true
    const base = out.vertices
    for (let i = 0; i < position.count; i++) {
      const [x, y, z] = [position.data[i * 3], position.data[i * 3 + 1], position.data[i * 3 + 2]]
      for (let r = 0; r < 3; r++) out.positions.push(place[r] * x + place[4 + r] * y + place[8 + r] * z + place[12 + r])
      if (normal) {
        const [nx, ny, nz] = [normal.data[i * 3], normal.data[i * 3 + 1], normal.data[i * 3 + 2]]
        for (let r = 0; r < 3; r++) out.normals.push(place[r] * nx + place[4 + r] * ny + place[8 + r] * nz)
      } else {
        out.normals.push(0, 0, 0)
        out.bare.push(base + i)
      }
      out.uvs.push(uv ? uv.data[i * 2] : 0, uv ? uv.data[i * 2 + 1] : 0)
      for (let k = 0; k < 3; k++) out.colors.push(paint ? paint.data[i * paint.size + k] : 1)
    }
    const start = out.indices.length
    if (primitive.indices !== undefined) {
      const list = read(primitive.indices)
      for (let i = 0; i + 2 < list.count; i += 3) {
        const three = [list.data[i], list.data[i + 1], list.data[i + 2]]
        if (three.every((n) => n < position.count)) out.indices.push(base + three[0], base + three[1], base + three[2])
      }
    } else for (let i = 0; i + 2 < position.count; i += 3) out.indices.push(base + i, base + i + 1, base + i + 2)
    const material = primitive.material !== undefined ? gltf.materials?.[primitive.material] : undefined
    const pbr = material?.pbrMetallicRoughness
    const [r = 1, g = 1, b = 1, a = 1] = pbr?.baseColorFactor ?? []
    const texture = pbr?.baseColorTexture ? textureOf(pbr.baseColorTexture.index) : undefined
    out.part(start, {
      color: [r, g, b, material?.alphaMode === 'BLEND' ? a : 1],
      metal: material ? (pbr?.metallicFactor ?? 1) : 0,
      rough: pbr?.roughnessFactor ?? (material ? 1 : 0.6),
      ...(texture !== undefined ? { texture } : {}),
    })
  }
  let visited = 0
  const walk = (n: number, above: Mat4, depth: number): void => {
    const node = gltf.nodes?.[n]
    if (!node || depth > 64 || ++visited > 20_000) return
    const place = times(above, placeOf(node))
    // Lo que va con esqueleto ya está en su sitio: su nodo no cuenta.
    if (node.mesh !== undefined) for (const primitive of gltf.meshes?.[node.mesh]?.primitives ?? []) add(primitive, node.skin !== undefined ? IDENTITY : place)
    for (const child of node.children ?? []) walk(child, place, depth + 1)
  }
  const roots = gltf.scenes?.[gltf.scene ?? 0]?.nodes
  if (roots?.length) for (const n of roots) walk(n, IDENTITY, 0)
  else for (const mesh of gltf.meshes ?? []) for (const primitive of mesh.primitives) add(primitive, IDENTITY)
  return out.done(textures)
}

function readGlb(bytes: Uint8Array): Mesh {
  const raw = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (bytes.length < 20 || raw.getUint32(0, true) !== 0x46546c67) throw new Error('El archivo no es un GLB.')
  let gltf: Gltf | undefined
  let chunk: Uint8Array | undefined
  for (let at = 12; at + 8 <= bytes.length; ) {
    const long = raw.getUint32(at, true)
    const type = raw.getUint32(at + 4, true)
    const body = bytes.subarray(at + 8, at + 8 + long)
    if (type === 0x4e4f534a) gltf = gltfOf(body)
    else if (type === 0x004e4942) chunk ??= body
    at += 8 + long
  }
  if (!gltf) throw new Error(BROKEN)
  return readGltf(gltf, chunk)
}

function gltfOf(bytes: Uint8Array): Gltf {
  try {
    return JSON.parse(new TextDecoder().decode(bytes)) as Gltf
  } catch {
    throw new Error(BROKEN)
  }
}

// ---------- OBJ y STL ----------

function readObj(text: string): Mesh {
  const out = new Builder()
  const v: number[][] = []
  const vt: number[][] = []
  const vn: number[][] = []
  const seen = new Map<string, number>()
  const pick = (list: number[][], n: string | undefined) => (n ? list[Number(n) < 0 ? list.length + Number(n) : Number(n) - 1] : undefined)
  const corner = (key: string): number => {
    const known = seen.get(key)
    if (known !== undefined) return known
    const [a, b, c] = key.split('/')
    const at = pick(v, a)
    if (!at) throw new Error(BROKEN)
    const n = out.vertices
    out.positions.push(at[0], at[1], at[2])
    const normal = pick(vn, c)
    out.normals.push(normal?.[0] ?? 0, normal?.[1] ?? 0, normal?.[2] ?? 0)
    if (!normal) out.bare.push(n)
    const uv = pick(vt, b)
    out.uvs.push(uv?.[0] ?? 0, 1 - (uv?.[1] ?? 0))
    // Muchos programas guardan el color de cada punto detrás de su posición.
    if (at.length >= 6) out.hasColor = true
    out.colors.push(at[3] ?? 1, at[4] ?? 1, at[5] ?? 1)
    seen.set(key, n)
    return n
  }
  for (const line of text.split('\n')) {
    const [word, ...rest] = line.trim().split(/\s+/)
    if (word === 'v') v.push(rest.map(Number))
    else if (word === 'vt') vt.push(rest.map(Number))
    else if (word === 'vn') vn.push(rest.map(Number))
    else if (word === 'f') {
      const corners = rest.map(corner)
      for (let i = 1; i + 1 < corners.length; i++) out.indices.push(corners[0], corners[i], corners[i + 1])
    }
  }
  out.part(0, { ...PLAIN, ...(out.hasColor ? { color: [1, 1, 1, 1] } : {}) })
  return out.done()
}

function readStl(bytes: Uint8Array): Mesh {
  const out = new Builder()
  const raw = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const count = bytes.length >= 84 ? raw.getUint32(80, true) : 0
  const point = (x: number, y: number, z: number): void => {
    out.bare.push(out.vertices)
    out.indices.push(out.vertices)
    // En los STL «arriba» es la Z.
    out.positions.push(x, z, -y)
    out.normals.push(0, 0, 0)
    out.uvs.push(0, 0)
    out.colors.push(1, 1, 1)
  }
  if (count && bytes.length === 84 + count * 50) {
    if (count > MAX_TRIANGLES) throw new Error(TOO_MANY)
    for (let i = 0; i < count; i++)
      for (let k = 0; k < 3; k++) {
        const at = 84 + i * 50 + 12 + k * 12
        point(raw.getFloat32(at, true), raw.getFloat32(at + 4, true), raw.getFloat32(at + 8, true))
      }
  } else
    for (const found of new TextDecoder().decode(bytes).matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)) point(Number(found[1]), Number(found[2]), Number(found[3]))
  out.indices.length -= out.indices.length % 3
  out.part(0, PLAIN)
  return out.done()
}

/** Lee un modelo por su nombre (la terminación dice qué es). */
export function readModel(name: string, bytes: Uint8Array): Mesh {
  if (bytes.length > MAX_MODEL_BYTES) throw new Error('El modelo pesa demasiado (máximo 80 MB).')
  const kind = /\.([a-z]+)$/i.exec(name)?.[1].toLowerCase()
  if (kind === 'glb') return readGlb(bytes)
  if (kind === 'gltf') return readGltf(gltfOf(bytes), undefined)
  if (kind === 'obj') return readObj(new TextDecoder().decode(bytes))
  if (kind === 'stl') return readStl(bytes)
  throw new Error('Ese archivo no es un modelo 3D: usa .glb, .gltf, .obj o .stl.')
}

// ---------- Empaquetado ----------

export function bytesOf(base64: string): Uint8Array {
  const text = atob(base64.replace(/\s/g, ''))
  const out = new Uint8Array(text.length)
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i)
  return out
}

function base64Of(bytes: Uint8Array): string {
  let text = ''
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(text)
}

interface Header {
  v: 1
  vertices: number
  indices: number
  uv: boolean
  colors: boolean
  parts: MeshPart[]
  textures: { mime: string; bytes: number }[]
}

const padded = (n: number) => (n + 3) & ~3

/** La malla en un texto que cabe en el proyecto: posiciones de 16 bits, normales y colores de 8. */
export function packModel(mesh: Mesh): string {
  const vertices = mesh.positions.length / 3
  const header: Header = {
    v: 1,
    vertices,
    indices: mesh.indices.length,
    uv: Boolean(mesh.uvs),
    colors: Boolean(mesh.colors),
    parts: mesh.parts,
    textures: mesh.textures.map((t) => ({ mime: t.mime, bytes: t.bytes.length })),
  }
  const head = new TextEncoder().encode(JSON.stringify(header))
  const blocks: ArrayBufferView[] = [
    new Uint32Array([head.length]),
    head,
    Int16Array.from(mesh.positions, (p) => Math.round(Math.max(-1, Math.min(1, p * 2)) * 32767)),
    Int8Array.from(mesh.normals, (n) => Math.round(Math.max(-1, Math.min(1, n)) * 127)),
    ...(mesh.uvs ? [mesh.uvs] : []),
    ...(mesh.colors ? [Uint8Array.from(mesh.colors, (c) => Math.round(Math.max(0, Math.min(1, c)) * 255))] : []),
    vertices > 65535 ? new Uint32Array(mesh.indices) : new Uint16Array(mesh.indices),
    ...mesh.textures.map((t) => t.bytes),
  ]
  const out = new Uint8Array(blocks.reduce((sum, b) => sum + padded(b.byteLength), 0))
  let at = 0
  for (const block of blocks) {
    out.set(new Uint8Array(block.buffer, block.byteOffset, block.byteLength), at)
    at += padded(block.byteLength)
  }
  return base64Of(out)
}

export function unpackModel(packed: string): Mesh {
  const bytes = bytesOf(packed)
  let at = 0
  const take = (length: number): ArrayBuffer => {
    if (!(length >= 0) || at + length > bytes.length) throw new Error(BROKEN)
    const part = bytes.slice(at, at + length).buffer
    at += padded(length)
    return part
  }
  const long = new Uint32Array(take(4))[0]
  const header = JSON.parse(new TextDecoder().decode(take(long))) as Header
  const positions = Float32Array.from(new Int16Array(take(header.vertices * 6)), (p) => p / 65534)
  const normals = Float32Array.from(new Int8Array(take(header.vertices * 3)), (n) => n / 127)
  const uvs = header.uv ? new Float32Array(take(header.vertices * 8)) : undefined
  const colors = header.colors ? Float32Array.from(new Uint8Array(take(header.vertices * 3)), (c) => c / 255) : undefined
  const indices = header.vertices > 65535 ? new Uint32Array(take(header.indices * 4)) : Uint32Array.from(new Uint16Array(take(header.indices * 2)))
  if (indices.some((n) => n >= header.vertices)) throw new Error(BROKEN)
  return {
    positions,
    normals,
    ...(uvs ? { uvs } : {}),
    ...(colors ? { colors } : {}),
    indices,
    parts: header.parts.filter((p) => p.start >= 0 && p.start + p.count <= indices.length),
    textures: header.textures.map((t) => ({ mime: t.mime, bytes: new Uint8Array(take(t.bytes)) })),
  }
}
