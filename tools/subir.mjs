// Comandos del día a día, en un solo sitio. Se usa con `subir.cmd` en la raíz (o `node tools/subir.mjs`).
//
//   subir.cmd                       sube a main (willksoft) lo que ya está en commits
//   subir.cmd "mensaje"             guarda todo lo que haya cambiado en un commit con ese mensaje y lo sube
//   subir.cmd estado                rama, cambios sin guardar y commits sin subir
//   subir.cmd comprobar             npm run check (tipos, linter y todas las pruebas)
//   subir.cmd cambios               regenera CHANGELOG.md y sella las traducciones de la documentación
//   subir.cmd web                   compila la web (npm run build en web/)
//   subir.cmd instaladores          genera dist\PrimeCutPro-Setup.exe y dist\PrimeCutPro-Setup-completo.exe
//
// Solo existe el remoto `willksoft` (Willksoft/primecut) y se trabaja en `main`.
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const REMOTO = 'willksoft'
const RAMA = 'main'

/** Ejecuta un programa en la raíz del repositorio; devuelve su salida si se pide, y corta si falla. */
function correr(programa, args, { salida = false, permitirFallo = false, cwd = RAIZ } = {}) {
  const r = spawnSync(programa, args, { cwd, encoding: 'utf8', stdio: salida ? ['ignore', 'pipe', 'pipe'] : 'inherit', shell: process.platform === 'win32' && programa !== 'git' })
  if (r.status !== 0 && !permitirFallo) {
    if (salida && r.stderr) console.error(r.stderr)
    console.error(`\nFalló: ${programa} ${args.join(' ')}`)
    process.exit(r.status ?? 1)
  }
  return salida ? (r.stdout ?? '').trim() : ''
}

const git = (...args) => correr('git', args, { salida: true })
const gitVer = (...args) => correr('git', args)

function estado() {
  const rama = git('rev-parse', '--abbrev-ref', 'HEAD')
  const cambios = git('status', '--short')
  console.log(`Rama: ${rama}`)
  console.log(cambios ? `Sin guardar:\n${cambios}` : 'Sin cambios sin guardar.')
  correr('git', ['fetch', REMOTO], { permitirFallo: true })
  const sinSubir = git('log', '--oneline', `${REMOTO}/${RAMA}..HEAD`)
  console.log(sinSubir ? `Sin subir:\n${sinSubir}` : `Todo subido a ${REMOTO}/${RAMA}.`)
}

/** Guarda lo que haya (si se da un mensaje), trae lo nuevo del remoto y sube a main. */
function subir(mensaje) {
  const rama = git('rev-parse', '--abbrev-ref', 'HEAD')
  if (rama !== RAMA) {
    console.error(`Estás en «${rama}», no en «${RAMA}». Cambia de rama antes de subir.`)
    process.exit(1)
  }
  if (git('status', '--short')) {
    if (!mensaje) {
      console.error('Hay cambios sin guardar. Vuelve a ejecutar con un mensaje: subir.cmd "qué cambió"')
      process.exit(1)
    }
    gitVer('add', '-A')
    gitVer('commit', '-m', mensaje, '-m', 'Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>')
  }
  gitVer('fetch', REMOTO)
  const detras = git('rev-list', '--count', `HEAD..${REMOTO}/${RAMA}`)
  if (detras !== '0') {
    console.log(`El remoto tiene ${detras} commit(s) nuevos: se fusionan antes de subir.`)
    gitVer('merge', '--no-edit', `${REMOTO}/${RAMA}`)
  }
  const pendientes = git('rev-list', '--count', `${REMOTO}/${RAMA}..HEAD`)
  if (pendientes === '0') {
    console.log(`Nada que subir: ${REMOTO}/${RAMA} ya está al día.`)
    return
  }
  gitVer('push', REMOTO, RAMA)
  console.log(`\nSubidos ${pendientes} commit(s) a ${REMOTO}/${RAMA}.`)
}

const [orden, ...resto] = process.argv.slice(2)
switch (orden) {
  case undefined:
    subir()
    break
  case 'estado':
    estado()
    break
  case 'comprobar':
    correr('npm', ['run', 'check'])
    break
  case 'cambios':
    correr('npm', ['run', 'cambios'])
    correr('node', ['scripts/documentacion.mjs', '--sellar-md'], { cwd: path.join(RAIZ, 'web') })
    break
  case 'web':
    correr('npm', ['run', 'build'], { cwd: path.join(RAIZ, 'web') })
    break
  case 'instaladores':
    correr('cmd', ['/c', 'instalador.cmd', 'completo'])
    break
  default:
    subir([orden, ...resto].join(' '))
}
