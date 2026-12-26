// Prime Cut Pro para Mac y Linux: una ventana de Chromium (Electron) con la aplicación de siempre detrás.
// Arranca el programa (src/PrimeCut.Mac, la misma aplicación que la de Windows) en modo servidor, espera su aviso con
// la dirección y la abre aquí. Al cerrar la ventana le pide que se cierre (guarda y para) y espera a que termine.
'use strict'

const { app, BrowserWindow, dialog, powerMonitor, shell } = require('electron')
const { spawn } = require('node:child_process')
const fs = require('node:fs')
const net = require('node:net')
const os = require('node:os')
const path = require('node:path')

// Los videos suenan sin tener que pulsar antes, como en la ventana de Windows.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required')
// Al exportar, la interfaz suelta la memoria de cada cuadro (ui/src/media/tidy.ts).
app.commandLine.appendSwitch('js-flags', '--expose-gc')

/** El programa: dentro del paquete (Resources/host) o, al probar, el que diga PRIMECUT_HOST. */
function hostPath() {
  if (process.env.PRIMECUT_HOST) return process.env.PRIMECUT_HOST
  const name = process.platform === 'win32' ? 'PrimeCutPro.exe' : 'PrimeCutPro'
  return app.isPackaged ? path.join(process.resourcesPath, 'host', name) : path.join(__dirname, 'host', name)
}

/** FFmpeg junto al programa, o el de Homebrew. Sin él no se puede importar ni exportar. */
function hasFfmpeg() {
  const folders = [path.dirname(hostPath()), '/opt/homebrew/bin', '/usr/local/bin', '/usr/bin']
  return folders.some((folder) => ['ffmpeg', 'ffmpeg.exe'].some((name) => fs.existsSync(path.join(folder, name))))
}

/** ¿Está libre ese puerto? Con 0, el sistema da uno. Devuelve el número o 0. */
function freePort(port) {
  return new Promise((resolve) => {
    const probe = net.createServer()
    probe.once('error', () => resolve(0))
    probe.listen(port, '127.0.0.1', () => {
      const { port: given } = probe.address()
      probe.close(() => resolve(given))
    })
  })
}

/**
 * Siempre el mismo puerto: Chromium guarda los ajustes, los macros y la biblioteca de la interfaz por dirección, y con otro
 * puerto parecería recién instalada. Solo si lo tiene otro programa se usa uno distinto, por esta vez.
 */
async function usualPort() {
  const note = path.join(app.getPath('userData'), 'puerto.txt')
  const usual = fs.existsSync(note) ? Number.parseInt(fs.readFileSync(note, 'utf8'), 10) || 0 : 0
  if (usual) return (await freePort(usual)) || freePort(0)
  const chosen = await freePort(0)
  fs.mkdirSync(path.dirname(note), { recursive: true })
  fs.writeFileSync(note, String(chosen))
  return chosen
}

let host = null
let window = null
let quitting = false
let asked = 0

/**
 * Cerrar es cosa del programa: pregunta si hay algo a medias (exportando, sin guardar), guarda y sale; al salir él, sale la
 * ventana. Si no contesta, cerrar otra vez lo termina.
 */
function closeHost(event) {
  if (quitting || !host || host.exitCode !== null) return
  event.preventDefault()
  host.kill('SIGTERM')
  if (Date.now() - asked < 8000) setTimeout(() => host.kill('SIGKILL'), 5000).unref()
  asked = Date.now()
}

function waitForNotice(file, seconds) {
  return new Promise((resolve, reject) => {
    const started = Date.now()
    const tick = () => {
      if (host && host.exitCode !== null) return reject(new Error('El programa se cerró al arrancar.'))
      try {
        const notice = JSON.parse(fs.readFileSync(file, 'utf8'))
        if (typeof notice.direccion === 'string') return resolve(notice.direccion)
      } catch {
        // Aún no está (o está a medio escribir): se vuelve a mirar enseguida.
      }
      if (Date.now() - started > seconds * 1000) return reject(new Error('El programa no contestó a tiempo.'))
      setTimeout(tick, 150)
    }
    tick()
  })
}

async function start() {
  if (!hasFfmpeg()) {
    const answer = await dialog.showMessageBox({
      type: 'warning',
      message: 'Falta FFmpeg',
      detail:
        process.platform === 'darwin'
          ? 'Prime Cut Pro usa FFmpeg para abrir y exportar videos. Instálalo con Homebrew:\n\nbrew install ffmpeg\n\ny vuelve a abrir la aplicación.'
          : 'Prime Cut Pro usa FFmpeg para abrir y exportar videos. Instálalo con el gestor de tu distribución, por ejemplo:\n\nsudo apt install ffmpeg\n\ny vuelve a abrir la aplicación.',
      buttons: ['Abrir de todos modos', 'Salir'],
      defaultId: 1,
    })
    if (answer.response === 1) return app.quit()
  }

  const notice = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'primecut-')), 'aviso.json')
  let errors = ''
  // PRIMECUT_VENTANA: tiene ventana propia (Espacios, «Código», actualizarse sola), no una pestaña del navegador.
  host = spawn(hostPath(), ['--servidor', notice, String(await usualPort())], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, PRIMECUT_VENTANA: '1' } })
  host.stderr.on('data', (chunk) => {
    errors = (errors + chunk.toString()).slice(-4000)
  })
  host.on('exit', () => {
    if (!quitting) {
      quitting = true
      app.quit()
    }
  })

  let address
  try {
    address = await waitForNotice(notice, 60)
  } catch (e) {
    dialog.showErrorBox('Prime Cut Pro no pudo iniciar', `${e instanceof Error ? e.message : e}\n\n${errors}`)
    quitting = true
    host.kill('SIGTERM')
    return app.quit()
  }

  window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: '#0f0f11',
    title: 'Prime Cut Pro',
    show: false,
    webPreferences: { contextIsolation: true, sandbox: true, preload: path.join(__dirname, 'preload.js') },
  })
  const origin = new URL(address).origin
  // La ventana solo enseña la interfaz propia; los enlaces de fuera van al navegador.
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith(origin)) shell.openExternal(url)
    return { action: 'deny' }
  })
  window.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(origin)) {
      event.preventDefault()
      shell.openExternal(url)
    }
  })
  // Si la página se cae (casi siempre, por falta de memoria), se vuelve a abrir con el mismo proyecto; si se repite, se para.
  let falls = []
  window.webContents.on('render-process-gone', (event, details) => {
    if (quitting || details.reason === 'clean-exit') return
    falls = [...falls.filter((at) => Date.now() - at < 120000), Date.now()]
    if (falls.length > 3) return dialog.showErrorBox('Prime Cut Pro', 'La ventana se cae una y otra vez. Tu proyecto está guardado: cierra otros programas y vuelve a abrir la aplicación.')
    const again = new URL(address)
    again.searchParams.set('recuperado', '')
    window.loadURL(again.href)
  })
  window.once('ready-to-show', () => window.show())
  window.on('close', closeHost)
  await window.loadURL(address)
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!window) return
    if (window.isMinimized()) window.restore()
    window.focus()
  })
  app.whenReady().then(start)
  app.on('window-all-closed', () => app.quit())
  app.on('before-quit', closeHost)
  // Se apaga el equipo o se cierra la sesión: se guarda y se sale sin preguntar, para no pararlo.
  app.whenReady().then(() => powerMonitor.on('shutdown', () => {
    quitting = true
    if (host && host.exitCode === null) host.kill('SIGTERM')
  }))
}
