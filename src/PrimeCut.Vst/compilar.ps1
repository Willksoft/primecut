<#
Compila el anfitrión de plugins VST3 (bin\primecut-vst.exe) y, con -Prueba, el plugin de las autopruebas.
Necesita las herramientas de C++ de Visual Studio. El SDK de VST 3 (Steinberg, licencia MIT) se descarga
la primera vez en sdk\, siempre en las mismas revisiones; no se guarda en el repositorio.
#>
param([switch]$Prueba, [switch]$Siempre)
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$sdk = Join-Path $here 'sdk'
$bin = Join-Path $here 'bin'
$obj = Join-Path $here 'obj'
$exe = Join-Path $bin 'primecut-vst.exe'
$plugin = Join-Path $bin 'prueba\PrimeCutPrueba.vst3'

$sources = @(Get-Item (Join-Path $here 'host.cpp'), (Join-Path $here 'compilar.ps1'), (Join-Path $here 'prueba\ganancia.cpp'))
$newest = ($sources | Sort-Object LastWriteTime -Descending)[0].LastWriteTime
$done = (Test-Path $exe) -and (Get-Item $exe).LastWriteTime -gt $newest -and (-not $Prueba -or (Test-Path $plugin))
if ($done -and -not $Siempre) { "El anfitrión VST ya está compilado: $exe"; return }

# 21 MB: solo las tres carpetas del SDK que hacen falta.
$parts = @(
    @{ folder = 'base'; repo = 'vst3_base'; commit = 'fcf9da0bd27a16f7f03773a3a39822f28f5c8477' },
    @{ folder = 'pluginterfaces'; repo = 'vst3_pluginterfaces'; commit = '4f547e8e102b47de4a8b8aaf343c73b700786372' },
    @{ folder = 'public.sdk'; repo = 'vst3_public_sdk'; commit = '586dc5e6c8012c3e4b01c79389375cbe96bdb1da' })
foreach ($part in $parts) {
    $folder = Join-Path $sdk $part.folder
    if (Test-Path (Join-Path $folder 'LICENSE.txt')) { continue }
    "Descargando $($part.folder) del SDK de VST 3..."
    New-Item -ItemType Directory -Force $folder | Out-Null
    $ErrorActionPreference = 'Continue'   # git escribe su progreso por la salida de errores
    git -C $folder init -q
    git -C $folder fetch -q --depth 1 "https://github.com/steinbergmedia/$($part.repo).git" $part.commit
    git -C $folder checkout -q FETCH_HEAD
    $failed = $LASTEXITCODE -ne 0
    $ErrorActionPreference = 'Stop'
    if ($failed) { throw "No se pudo descargar $($part.folder)." }
}

$vswhere = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
if (-not (Test-Path $vswhere)) { throw 'Faltan las herramientas de C++ de Visual Studio.' }
$studio = & $vswhere -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
if (-not $studio) { throw 'Faltan las herramientas de C++ de Visual Studio.' }
$vcvars = Join-Path $studio 'VC\Auxiliary\Build\vcvars64.bat'

$common = @(
    'pluginterfaces\base\coreiids.cpp', 'pluginterfaces\base\funknown.cpp', 'pluginterfaces\base\ustring.cpp',
    'pluginterfaces\base\conststringtable.cpp', 'base\source\fobject.cpp', 'base\source\fstring.cpp',
    'base\source\fbuffer.cpp', 'base\source\fdebug.cpp', 'base\source\updatehandler.cpp', 'base\thread\source\flock.cpp',
    'public.sdk\source\common\commoniids.cpp', 'public.sdk\source\vst\vstinitiids.cpp',
    'public.sdk\source\vst\utility\stringconvert.cpp', 'public.sdk\source\common\commonstringconvert.cpp',
    'public.sdk\source\common\threadchecker_win32.cpp', 'base\source\baseiids.cpp')
$hosting = @(
    'public.sdk\source\common\memorystream.cpp', 'public.sdk\source\vst\hosting\module.cpp',
    'public.sdk\source\vst\hosting\module_win32.cpp', 'public.sdk\source\vst\hosting\hostclasses.cpp',
    'public.sdk\source\vst\hosting\pluginterfacesupport.cpp', 'public.sdk\source\vst\hosting\plugprovider.cpp',
    'public.sdk\source\vst\hosting\connectionproxy.cpp', 'public.sdk\source\vst\hosting\parameterchanges.cpp',
    'public.sdk\source\vst\hosting\processdata.cpp', 'public.sdk\source\vst\hosting\eventlist.cpp')
$plugging = @(
    'public.sdk\source\main\dllmain.cpp', 'public.sdk\source\main\pluginfactory.cpp', 'public.sdk\source\main\moduleinit.cpp',
    'public.sdk\source\common\pluginview.cpp', 'public.sdk\source\vst\vstsinglecomponenteffect.cpp',
    'public.sdk\source\vst\vstcomponentbase.cpp', 'public.sdk\source\vst\vstbus.cpp', 'public.sdk\source\vst\vstparameters.cpp')

function Invoke-Compiler([string]$name, [string[]]$files, [string]$output, [string]$extra, [string]$libraries) {
    $temp = Join-Path $obj $name
    New-Item -ItemType Directory -Force $temp, (Split-Path $output) | Out-Null
    $list = Join-Path $temp 'compilar.rsp'
    $lines = @('/nologo', '/std:c++17', '/EHsc', '/O2', '/MT', '/MP', '/utf-8', '/w', '/DRELEASE', '/DNDEBUG', '/DUNICODE', '/D_UNICODE', '/DNOMINMAX')
    $lines += "/I`"$sdk`""
    $lines += "/Fo`"$temp\\`""
    $lines += $files | ForEach-Object { "`"$_`"" }
    $lines += "/Fe`"$output`""
    $lines += "$extra /link $libraries"
    [IO.File]::WriteAllLines($list, $lines, (New-Object Text.UTF8Encoding($false)))
    $log = cmd /c "`"$vcvars`" >nul 2>&1 && cl @`"$list`" 2>&1"
    if ($LASTEXITCODE -ne 0) { $log | Select-Object -Last 30; throw "No se pudo compilar $name." }
}

Invoke-Compiler 'anfitrion' (@(Join-Path $here 'host.cpp') + (($common + $hosting) | ForEach-Object { Join-Path $sdk $_ })) $exe '' 'ole32.lib user32.lib shell32.lib /SUBSYSTEM:CONSOLE'
# La licencia MIT del SDK pide que su aviso viaje con lo compilado.
Copy-Item (Join-Path $sdk 'public.sdk\LICENSE.txt') (Join-Path $bin 'LICENCIA-VST3.txt') -Force
"Compilado: $exe"

if ($Prueba) {
    Invoke-Compiler 'prueba' (@(Join-Path $here 'prueba\ganancia.cpp') + (($common + $plugging) | ForEach-Object { Join-Path $sdk $_ })) $plugin '/LD' 'ole32.lib user32.lib /EXPORT:InitDll /EXPORT:ExitDll /EXPORT:GetPluginFactory'
    "Plugin de prueba: $plugin"
}
