// El personaje del agente es el mismo en la aplicación y en la web: aquí se copia de ui/ a web/components/personaje/.
//   node scripts/personaje.mjs            lo copia
//   node scripts/personaje.mjs --comprobar   falla si la copia se quedó atrás (lo usa la prueba de ui/)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const web = join(dirname(fileURLToPath(import.meta.url)), '..')
const ui = join(web, '..', 'ui', 'src')
const AVISO = 'Copia de ui/src hecha por web/scripts/personaje.mjs: se cambia allí, no aquí.'

/** Cada copia, con lo que hay que añadirle para la web. */
export function copias() {
  const leer = (ruta) => readFileSync(join(ui, ruta), 'utf8').replaceAll('\r\n', '\n')
  // Aquí van todos juntos en una carpeta, y Next no quiere la extensión en los import.
  const codigo = (ruta) => `// ${AVISO}\n${leer(ruta).replace(/from '\.{1,2}\/(?:model\/)?([\w-]+)\.ts'/g, "from './$1'")}`
  return {
    'Personaje.tsx': `'use client'\n\n${codigo('components/Personaje.tsx').replace("from 'react'\n", "from 'react'\nimport './personaje.css'\nimport './mascotas.css'\n")}`,
    'mascota.ts': codigo('mascota.ts'),
    'mascotas.ts': codigo('model/mascotas.ts'),
    'mascotas-cosas.ts': codigo('model/mascotas-cosas.ts'),
    'muelles.ts': codigo('muelles.ts').replace("'./muelles'", "'./muelles-cuentas'"),
    'muelles-cuentas.ts': codigo('model/muelles.ts'),
    'mascotas.css': `/* ${AVISO} */\n${leer('styles/43-mascotas.css')}`,
    'personaje.css': `/* ${AVISO} */\n${leer('styles/32-personaje.css')}`,
  }
}

/** Las que no son iguales a su original. */
export function atrasadas() {
  return Object.entries(copias()).flatMap(([nombre, texto]) => {
    const ruta = join(web, 'components', 'personaje', nombre)
    return existsSync(ruta) && readFileSync(ruta, 'utf8').replaceAll('\r\n', '\n') === texto ? [] : [nombre]
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--comprobar')) {
    const lista = atrasadas()
    if (lista.length) {
      console.error(`Se quedó atrás: ${lista.join(', ')}. Ejecuta «node scripts/personaje.mjs» en web/.`)
      process.exit(1)
    }
  } else if (existsSync(ui)) {
    mkdirSync(join(web, 'components', 'personaje'), { recursive: true })
    for (const [nombre, texto] of Object.entries(copias())) writeFileSync(join(web, 'components', 'personaje', nombre), texto)
    console.log('Personaje copiado de la aplicación.')
  }
}
