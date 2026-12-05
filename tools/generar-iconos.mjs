/**
 * Saca de lucide-react (licencia ISC) el trazado de todos sus iconos, para poder
 * dibujarlos y animarlos en el video: ui/src/model/iconos.json.
 *
 *   node tools/generar-iconos.mjs
 */
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const folder = join(root, 'ui/node_modules/lucide-react/dist/esm/icons')

const n = (v) => Number(v ?? 0)

/** Todo a trazos SVG, que es lo que entiende Path2D. */
function toPath([tag, a]) {
  if (tag === 'path') return a.d
  if (tag === 'line') return `M${a.x1} ${a.y1}L${a.x2} ${a.y2}`
  if (tag === 'polyline' || tag === 'polygon') return `M${a.points.trim()}${tag === 'polygon' ? 'Z' : ''}`
  if (tag === 'circle' || tag === 'ellipse') {
    const [cx, cy, rx, ry] = [n(a.cx), n(a.cy), n(a.rx ?? a.r), n(a.ry ?? a.r)]
    return `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`
  }
  if (tag === 'rect') {
    const [x, y, w, h] = [n(a.x), n(a.y), n(a.width), n(a.height)]
    const r = Math.min(n(a.rx ?? a.ry), w / 2, h / 2)
    if (!r) return `M${x} ${y}h${w}v${h}h${-w}Z`
    return `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`
  }
  throw new Error(`Forma sin tratar: ${tag}`)
}

const icons = {}
for (const file of readdirSync(folder).filter((f) => f.endsWith('.mjs'))) {
  const data = (await import(pathToFileURL(join(folder, file)).href)).__iconData
  // Los alias solo reexportan otro icono.
  if (!data || !data.node || `${data.name}.mjs` !== file) continue
  icons[data.name] = data.node.map(toPath)
}
const sorted = Object.fromEntries(Object.entries(icons).sort(([a], [b]) => a.localeCompare(b)))
writeFileSync(join(root, 'ui/src/model/iconos.json'), JSON.stringify(sorted))
// El aviso de licencia viaja con el proyecto y con lo que se empaquete.
mkdirSync(join(root, 'tools/licencias'), { recursive: true })
copyFileSync(join(root, 'ui/node_modules/lucide-react/LICENSE'), join(root, 'tools/licencias/Lucide-ISC-LICENSE.txt'))
console.log(`${Object.keys(sorted).length} iconos, ${(JSON.stringify(sorted).length / 1024).toFixed(0)} KB`)
console.log(readFileSync(join(root, 'ui/node_modules/lucide-react/package.json'), 'utf8').match(/"license":\s*"([^"]+)"/)?.[1])
