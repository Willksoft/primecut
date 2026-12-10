/**
 * El modelo 3D de muestra de los clips de la web: un cohete de juguete hecho aquí mismo (sin derechos de nadie).
 *
 *   node tools/tutoriales/cohete.mjs <carpeta>/Cohete.glb
 */
import { writeFileSync } from 'node:fs'

const VUELTA = 64
const mallas = []

/** Una forma de revolución: perfil de [radio, altura] de abajo arriba; `mueve` la coloca. */
function torno(perfil, material, mueve = (p) => p, vuelta = VUELTA) {
  const pos = []
  const idx = []
  const filas = perfil.length
  for (const [r, y] of perfil)
    for (let j = 0; j <= vuelta; j++) {
      const a = (j / vuelta) * Math.PI * 2
      pos.push(mueve([r * Math.sin(a), y, r * Math.cos(a)]))
    }
  for (let i = 0; i + 1 < filas; i++)
    for (let j = 0; j < vuelta; j++) {
      const a = i * (vuelta + 1) + j
      const b = a + vuelta + 1
      idx.push(a, a + 1, b, a + 1, b + 1, b)
    }
  mallas.push({ pos, idx, material })
}

/** Puntos de una curva suave entre los del perfil (Catmull-Rom). */
function curva(puntos, pasos = 10) {
  const en = (i) => puntos[Math.max(0, Math.min(puntos.length - 1, i))]
  const out = []
  for (let i = 0; i + 1 < puntos.length; i++)
    for (let k = 0; k < pasos; k++) {
      const t = k / pasos
      const [a, b, c, d] = [en(i - 1), en(i), en(i + 1), en(i + 2)]
      out.push([0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)))
    }
  out.push(puntos.at(-1))
  return out
}

const CUERPO = curva([[0.42, -1.05], [0.66, -0.6], [0.74, 0], [0.64, 0.65], [0.5, 1.0]])
const radioEn = (y) => {
  const i = Math.max(1, CUERPO.findIndex((p) => p[1] >= y))
  const [a, b] = [CUERPO[i - 1], CUERPO[i]]
  return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])
}
const tramo = (desde, hasta, sale = 0) => Array.from({ length: 24 }, (_, i) => desde + ((hasta - desde) * i) / 23).map((y) => [radioEn(y) + sale, y])

const [BLANCO, ROJO, METAL, VIDRIO, OSCURO] = [0, 1, 2, 3, 4]
torno(CUERPO, BLANCO)
// La punta, con una bola arriba.
torno(curva([[0.5, 1.0], [0.36, 1.3], [0.16, 1.6], [0.02, 1.74]]), ROJO)
torno(Array.from({ length: 17 }, (_, i) => [Math.sin((i / 16) * Math.PI) * 0.09, 1.78 - Math.cos((i / 16) * Math.PI) * 0.09]), METAL)
// Dos anillos y la tobera.
torno([[radioEn(0.96), 0.94], [radioEn(0.96) + 0.03, 0.96], [0.53, 1.02], [0.49, 1.04]], METAL)
torno([...tramo(-0.62, -0.5, 0.012)], ROJO)
torno([[0.42, -1.05], [0.3, -1.06], [0.28, -1.12], [0.4, -1.34], [0.43, -1.35], [0.36, -1.3], [0.22, -1.1], [0, -1.08]], OSCURO)

/** Pega una pieza a la pared del cuerpo, mirando hacia fuera. */
const pared = (y, angulo, sale = 0) => ([px, py, pz]) => {
  const r = radioEn(y) + sale + py
  const [x, z] = [px, r]
  return [x * Math.cos(angulo) + z * Math.sin(angulo), y + pz, z * Math.cos(angulo) - x * Math.sin(angulo)]
}
const aro = (radio, grueso) => Array.from({ length: 13 }, (_, i) => [radio + Math.cos((i / 12) * Math.PI * 2) * grueso, Math.sin((i / 12) * Math.PI * 2) * grueso])
for (const [y, angulo, radio] of [[0.3, 0, 0.27], [-0.25, 0, 0.16], [0.3, Math.PI, 0.27]]) {
  torno(aro(radio, 0.05), METAL, pared(y, angulo, 0.03))
  torno(Array.from({ length: 9 }, (_, i) => [radio * Math.cos((i / 8) * (Math.PI / 2)), -0.03 + Math.sin((i / 8) * (Math.PI / 2)) * radio * 0.28]), VIDRIO, pared(y, angulo, 0.05))
}

/** Las aletas: una silueta con grosor, cuatro veces. */
const ALETA = curva([[0.6, -0.15], [0.95, -0.55], [1.12, -1.0], [1.14, -1.38], [0.98, -1.3], [0.78, -1.08], [0.45, -1.0]], 6)
for (let n = 0; n < 4; n++) {
  const a = (n / 4) * Math.PI * 2 + Math.PI / 4
  const pon = (x, y, z) => [x * Math.sin(a) + z * Math.cos(a), y, x * Math.cos(a) - z * Math.sin(a)]
  const pos = []
  const idx = []
  const medio = [0.72, -0.8]
  for (const z of [0.055, -0.055]) {
    const base = pos.length
    pos.push(pon(medio[0], medio[1], z * 1.3))
    for (const [x, y] of ALETA) pos.push(pon(x, y, z))
    for (let i = 0; i < ALETA.length; i++) {
      const [b, c] = [base + 1 + i, base + 1 + ((i + 1) % ALETA.length)]
      idx.push(...(z > 0 ? [base, c, b] : [base, b, c]))
    }
  }
  const base = pos.length
  for (const [x, y] of ALETA) pos.push(pon(x, y, 0.055), pon(x, y, -0.055))
  for (let i = 0; i < ALETA.length; i++) {
    const [p, q] = [base + i * 2, base + ((i + 1) % ALETA.length) * 2]
    idx.push(p, q, p + 1, q, q + 1, p + 1)
  }
  mallas.push({ pos, idx, material: ROJO })
}

// ---------- El archivo ----------

const trozos = []
let largo = 0
const gltf = {
  asset: { version: '2.0', generator: 'Prime Cut Pro' },
  scene: 0,
  scenes: [{ nodes: mallas.map((_, i) => i) }],
  nodes: mallas.map((_, i) => ({ mesh: i })),
  meshes: [],
  accessors: [],
  bufferViews: [],
  materials: [
    ['Blanco', [0.93, 0.94, 0.96, 1], 0, 0.22],
    ['Rojo', [0.86, 0.06, 0.07, 1], 0.1, 0.25],
    ['Metal', [0.9, 0.78, 0.5, 1], 1, 0.25],
    ['Vidrio', [0.05, 0.35, 0.75, 1], 0.3, 0.06],
    ['Oscuro', [0.08, 0.08, 0.1, 1], 0.8, 0.4],
  ].map(([name, baseColorFactor, metallicFactor, roughnessFactor]) => ({ name, doubleSided: true, pbrMetallicRoughness: { baseColorFactor, metallicFactor, roughnessFactor } })),
}
const guarda = (datos, type, componentType, count, extra = {}) => {
  const bytes = Buffer.from(datos.buffer)
  gltf.bufferViews.push({ buffer: 0, byteOffset: largo, byteLength: bytes.length })
  trozos.push(bytes)
  largo += bytes.length
  return gltf.accessors.push({ bufferView: gltf.bufferViews.length - 1, componentType, count, type, ...extra }) - 1
}
for (const { pos, idx, material } of mallas) {
  const min = [0, 1, 2].map((k) => Math.min(...pos.map((p) => p[k])))
  const max = [0, 1, 2].map((k) => Math.max(...pos.map((p) => p[k])))
  const POSITION = guarda(Float32Array.from(pos.flat()), 'VEC3', 5126, pos.length, { min, max })
  const indices = guarda(Uint32Array.from(idx), 'SCALAR', 5125, idx.length)
  gltf.meshes.push({ primitives: [{ attributes: { POSITION }, indices, material }] })
}
gltf.buffers = [{ byteLength: largo }]
let json = Buffer.from(JSON.stringify(gltf))
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)])
const entero = (...n) => {
  const b = Buffer.alloc(n.length * 4)
  n.forEach((x, i) => b.writeUInt32LE(x, i * 4))
  return b
}
const salida = process.argv[2] ?? 'Cohete.glb'
writeFileSync(salida, Buffer.concat([entero(0x46546c67, 2, 28 + json.length + largo), entero(json.length, 0x4e4f534a), json, entero(largo, 0x004e4942), ...trozos]))
console.log(`${salida}: ${mallas.reduce((n, m) => n + m.idx.length / 3, 0)} triángulos`)
