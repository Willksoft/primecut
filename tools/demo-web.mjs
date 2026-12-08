// Construye la demo web (la interfaz sin la aplicación de Windows) en web/public/demo, que la web sirve en /demo/.
// Uso: node tools/demo-web.mjs   (o «npm run build:demo» en ui/). Se vuelve a ejecutar al sacar cada versión.
import { spawnSync } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const ui = join(root, 'ui')
const out = join(root, 'web', 'public', 'demo')

if (existsSync(out)) rmSync(out, { recursive: true, force: true })
const vite = spawnSync('npx', ['vite', 'build', '--outDir', out, '--emptyOutDir'], {
  cwd: ui,
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, VITE_DEMO: '1' },
})
if (vite.status !== 0) process.exit(vite.status ?? 1)
console.log(`\nDemo lista en ${out} (se sirve en /demo/).`)
