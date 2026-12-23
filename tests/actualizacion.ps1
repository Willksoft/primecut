# Prueba de una actualización de verdad, con la ventana abierta y sin pulsar nada. Usa el instalador de pruebas (otra
# identidad), una web de prueba en este equipo y datos aparte: no toca la copia de Prime Cut Pro instalada ni sus ajustes.
# Necesita Inno Setup y Node, y que no haya otra Prime Cut Pro abierta. Tarda unos tres minutos.
#   1. encuentra la versión nueva y la baja sola, 2. la descarga se corta y al volver a abrir sigue donde iba, 3. con la
#   ventana abierta no instala nada, 4. al cerrar la instala, 5. abrirla a mitad espera y se abre sola al terminar,
#   6. no deja restos, 7. lo que no es la versión anunciada no se instala y 8. si se apaga Windows, no empieza.
#
#   -App   la aplicación publicada (publicar.cmd la deja en app\)
param([string]$App)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
if (-not $App) { $App = Join-Path $root 'app' }
$node = (Get-Command node.exe -ErrorAction Stop).Source
$work = Join-Path ([IO.Path]::GetTempPath()) ('PrimeCutPro-actualiza-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\PrimeCutProPrueba_is1'
$pcp = 'HKCU:\Software\Classes\PrimeCutPro.Plugin'
$target = Join-Path $work 'José Pérez\Prime Cut Pro'
$exe = Join-Path $target 'Prime Cut Pro.exe'
$updates = Join-Path $work 'temporal\PrimeCutPro-actualizacion'
# Lo que quedara de otra vez: Windows a veces tarda en soltar un temporal del navegador de dentro.
Get-ChildItem ([IO.Path]::GetTempPath()) -Directory -Filter 'PrimeCutPro-actualiza-*' | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
$bad = 0

function Check([string]$what, [bool]$ok) {
    Write-Output "$(if ($ok) { 'bien' } else { 'MAL ' })  $what"
    if (-not $ok) { $script:bad++ }
}

function Wait-For([scriptblock]$ready, [int]$seconds) {
    $limit = (Get-Date).AddSeconds($seconds)
    while ((Get-Date) -lt $limit) {
        if (& $ready) { return $true }
        Start-Sleep -Milliseconds 300
    }
    $false
}

function Get-Running { @(Get-Process -Name 'Prime Cut Pro' -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $exe }) }
function Get-Log { if (Test-Path -LiteralPath "$work\web.txt") { @(Get-Content -LiteralPath "$work\web.txt") } else { @() } }

# Cerrar como quien pulsa la X.
function Close-App {
    # Recién abierta puede no tener ventana todavía: se insiste.
    if (-not (Wait-For { Get-Running | ForEach-Object { $null = $_.CloseMainWindow() }; Start-Sleep -Milliseconds 700; (Get-Running).Count -eq 0 } 90)) { throw 'La ventana no se cierra.' }
}

function Open-App {
    $process = Start-Process -FilePath $exe -PassThru
    if (-not (Wait-For { $process.Refresh(); $process.HasExited -or $process.MainWindowHandle -ne 0 } 120)) { throw 'La ventana no se abre.' }
}

function Set-Feed([string]$version, [string]$file) {
    $feed = @{ version = $version; descarga = 'https://primecutpro.app/descargar'; instalador = "http://127.0.0.1:$port/$file"; cambios = @() } | ConvertTo-Json
    [IO.File]::WriteAllText("$work\version.json", $feed)
}

Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class PruebaApagado {
    delegate bool Cada(IntPtr ventana, IntPtr dato);
    [DllImport("user32.dll")] static extern bool EnumWindows(Cada cada, IntPtr dato);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr ventana, out uint proceso);
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr ventana, uint mensaje, IntPtr w, IntPtr l);
    // WM_QUERYENDSESSION a todas las ventanas de ese proceso: WPF lo atiende en una que no se ve.
    public static void Avisar(int id) {
        EnumWindows((ventana, dato) => {
            uint proceso;
            GetWindowThreadProcessId(ventana, out proceso);
            if (proceso == id) PostMessage(ventana, 0x0011, IntPtr.Zero, IntPtr.Zero);
            return true;
        }, IntPtr.Zero);
    }
}
'@

if (@(Get-Process -Name 'Prime Cut Pro' -ErrorAction SilentlyContinue).Count -gt 0) { throw 'Cierra Prime Cut Pro antes de esta prueba.' }
if (-not (Test-Path -LiteralPath (Join-Path $App 'Prime Cut Pro.exe'))) { throw "No hay ninguna aplicación en $App." }
$saved = @{}
foreach ($name in 'TEMP', 'TMP', 'PRIMECUT_UPDATES_URL', 'PRIMECUT_PRUEBA_CARPETA', 'WEBVIEW2_USER_DATA_FOLDER') { $saved[$name] = [Environment]::GetEnvironmentVariable($name) }
# Al abrirse, la aplicación se apunta como la que abre los .pcp: al terminar se deja como estaba.
$opens = foreach ($part in 'DefaultIcon', 'shell\open\command') {
    $value = (Get-ItemProperty -LiteralPath "$pcp\$part" -ErrorAction SilentlyContinue).'(default)'
    if ($value) { @{ Path = "$pcp\$part"; Value = $value } }
}
$web = $null
try {
    foreach ($folder in 'temporal', 'datos', 'web') { New-Item -ItemType Directory -Force -Path (Join-Path $work $folder) | Out-Null }

    # La misma aplicación con dos instaladores: el nuevo lleva un archivo de más, que dice si se instaló.
    $installed = (Get-Item -LiteralPath (Join-Path $App 'Prime Cut Pro.exe')).VersionInfo.ProductVersion.Split('+')[0]
    $new = '99.1.0'
    $mark = Join-Path $App 'ui\prueba-actualizacion.txt'
    & (Join-Path $root 'instalador\crear.ps1') -App $App -Salida "$work\vieja" -Prueba -SinFFmpeg | Out-Null
    try {
        Set-Content -LiteralPath $mark -Value $new
        & (Join-Path $root 'instalador\crear.ps1') -App $App -Salida "$work\web" -Version $new -Prueba -SinFFmpeg | Out-Null
    }
    finally { Remove-Item -LiteralPath $mark -Force -ErrorAction SilentlyContinue }
    $arrived = Join-Path $target 'ui\prueba-actualizacion.txt'

    [IO.File]::WriteAllText("$work\web.mjs", @'
import { appendFileSync, createReadStream, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
const [folder] = process.argv.slice(2)
let cut = true
const server = createServer((q, r) => {
  const path = new URL(q.url, 'http://x').pathname
  appendFileSync(`${folder}/web.txt`, `${path} ${q.headers.range ?? '-'}\n`)
  if (path === '/version.json') return r.end(readFileSync(`${folder}/version.json`))
  const file = `${folder}/web/${path.slice(1)}`
  const size = statSync(file).size
  const from = Number(/bytes=(\d+)-/.exec(q.headers.range ?? '')?.[1] ?? 0)
  r.writeHead(from ? 206 : 200, { 'content-length': size - from, ...(from ? { 'content-range': `bytes ${from}-${size - 1}/${size}` } : {}) })
  r.on('finish', () => appendFileSync(`${folder}/web.txt`, 'entregada\n'))
  // La primera vez se corta por la mitad, como una conexión que se cae.
  if (!cut) return createReadStream(file, { start: from }).pipe(r)
  cut = false
  createReadStream(file, { start: from, end: Math.floor(size / 2) }).on('end', () => setTimeout(() => {
    r.destroy()
    appendFileSync(`${folder}/web.txt`, 'cortada\n')
  }, 500)).pipe(r, { end: false })
})
server.listen(0, '127.0.0.1', () => writeFileSync(`${folder}/puerto.txt`, String(server.address().port)))
'@)
    $web = Start-Process -FilePath $node -ArgumentList "`"$work\web.mjs`"", "`"$($work.Replace('\', '/'))`"" -WindowStyle Hidden -PassThru
    if (-not (Wait-For { Test-Path -LiteralPath "$work\puerto.txt" } 10)) { throw 'La web de prueba no arranca.' }
    Start-Sleep -Milliseconds 200
    $port = Get-Content -LiteralPath "$work\puerto.txt"
    Set-Feed $new 'PrimeCutPro-Prueba.exe'

    $env:TEMP = $env:TMP = Join-Path $work 'temporal'
    $env:PRIMECUT_PRUEBA_CARPETA = $target
    $env:PRIMECUT_UPDATES_URL = "http://127.0.0.1:$port/version.json"
    $env:WEBVIEW2_USER_DATA_FOLDER = Join-Path $work 'datos'
    $setup = Start-Process -FilePath "$work\vieja\PrimeCutPro-Prueba.exe" -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', "/DIR=`"$target`"" -PassThru -Wait
    if ($setup.ExitCode -ne 0 -or -not (Test-Path -LiteralPath $exe)) { throw 'No se instaló la versión de partida.' }

    Open-App
    Check "la $installed encuentra la $new y empieza a bajarla sola" (Wait-For { (Get-Log) -contains '/PrimeCutPro-Prueba.exe -' } 60)
    $part = Join-Path $updates "PrimeCutPro-Setup-$new.exe.part"
    $broken = Wait-For { (Get-Log) -contains 'cortada' } 60
    Start-Sleep -Seconds 1
    Close-App
    $half = if (Test-Path -LiteralPath $part) { (Get-Item -LiteralPath $part).Length } else { 0 }
    Check "la descarga se corta y se guarda lo que llegó ($([math]::Round($half / 1MB)) MB)" ($broken -and $half -gt 1MB)

    Open-App
    Check 'al volver a abrir sigue donde iba' (Wait-For { (Get-Log) -contains "/PrimeCutPro-Prueba.exe bytes=$half-" } 60)
    Check 'queda lista para instalarse' (Wait-For { Test-Path -LiteralPath "$updates\ayudante" } 60)
    Start-Sleep -Seconds 3
    Check 'con la ventana abierta no instala nada' (-not (Test-Path -LiteralPath $arrived) -and -not (Test-Path -LiteralPath "$updates\instalando"))

    # Ya no hay otra más nueva: así, al abrirse sola, no vuelve a empezar.
    Set-Feed $installed 'PrimeCutPro-Prueba.exe'
    Close-App
    Check 'al cerrar empieza a instalar' (Wait-For { Test-Path -LiteralPath "$updates\instalando" } 20)
    # Quien tiene prisa la abre a mitad.
    $eager = Start-Process -FilePath $exe -PassThru
    Check 'abrirla a mitad no abre la que se está cambiando' (Wait-For { $eager.Refresh(); $eager.HasExited } 15)
    Check 'termina de instalar' (Wait-For { -not (Test-Path -LiteralPath "$updates\instalando") } 240)
    Check 'es la versión nueva' (Test-Path -LiteralPath $arrived)
    Check 'se abre sola al terminar' (Wait-For { (Get-Running).Count -gt 0 } 20)
    Check 'no deja el instalador ni archivos apartados' (-not (Test-Path -LiteralPath "$updates\PrimeCutPro-Setup-$new.exe") -and
        @(Get-ChildItem -LiteralPath $target -Recurse -Force | Where-Object { $_.Name -match '\.viejo-' }).Count -eq 0)
    Start-Sleep -Seconds 3
    Close-App

    # Anuncia una y entrega otra: instalarla dejaría a la aplicación actualizándose sin fin.
    Remove-Item -LiteralPath $arrived -Force
    # Con datos nuevos, para que no cuente que hoy ya miró.
    $env:WEBVIEW2_USER_DATA_FOLDER = Join-Path $work 'datos 2'
    Set-Feed '99.2.0' 'PrimeCutPro-Prueba.exe'
    $before = (Get-Log).Count
    Open-App
    $asked = Wait-For { @(Get-Log | Select-Object -Skip $before) -contains 'entregada' } 90
    $thrown = Wait-For { @(Get-ChildItem -LiteralPath $updates -Filter '*99.2.0*').Count -eq 0 } 40
    Start-Sleep -Seconds 2
    Check 'lo que no es la versión anunciada se tira y no se instala' ($asked -and $thrown -and -not (Test-Path -LiteralPath "$updates\ayudante"))
    Close-App

    # Apagar Windows con la versión lista: se le manda a la aplicación el mismo mensaje que manda Windows, solo a ella.
    $env:WEBVIEW2_USER_DATA_FOLDER = Join-Path $work 'datos 3'
    Set-Feed $new 'PrimeCutPro-Prueba.exe'
    Open-App
    $ready = Wait-For { Test-Path -LiteralPath "$updates\ayudante" } 90
    Start-Sleep -Seconds 1
    [PruebaApagado]::Avisar((Get-Running)[0].Id)
    $closed = Wait-For { (Get-Running).Count -eq 0 } 25
    Start-Sleep -Seconds 5
    Check 'si se apaga Windows no empieza a instalar y lo bajado se queda' ($ready -and $closed -and -not (Test-Path -LiteralPath $arrived) -and
        -not (Test-Path -LiteralPath "$updates\instalando") -and (Test-Path -LiteralPath "$updates\PrimeCutPro-Setup-$new.exe"))
}
finally {
    Get-Running | ForEach-Object { $_.Kill() }
    foreach ($name in $saved.Keys) { [Environment]::SetEnvironmentVariable($name, $saved[$name]) }
    if ($web -and -not $web.HasExited) { $web.Kill() }
    # Se quita con su desinstalador, que también limpia su clave.
    if (Test-Path -LiteralPath "$target\unins000.exe") { Start-Process -FilePath "$target\unins000.exe" -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES' -Wait }
    Remove-Item -LiteralPath $key -Recurse -Force -ErrorAction SilentlyContinue
    foreach ($one in $opens) { Set-ItemProperty -LiteralPath $one.Path -Name '(default)' -Value $one.Value }
    # El navegador de dentro tarda un poco en soltar sus archivos.
    $null = Wait-For { Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue; -not (Test-Path -LiteralPath $work) } 20
}
if ($bad) { Write-Output "$bad comprobaciones mal."; exit 1 }
Write-Output 'La actualización funciona.'
