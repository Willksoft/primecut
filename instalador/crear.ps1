# Convierte la carpeta app\ en dist\PrimeCutPro-Setup.exe, un asistente de instalación hecho con Inno Setup.
# Lleva dentro FFmpeg (tools\ffmpeg.ps1) y funciona en un equipo sin nada instalado: no hay otra versión.
#
#   -App      la aplicación, si no es app\
#   -Salida   dónde dejarlo, si no es dist\
#   -Prueba   un instalador de pruebas (PrimeCutPro-Prueba.exe): no toca los accesos directos ni la copia de verdad
#   -SinFFmpeg  solo con -Prueba: más pequeño
param([string]$App, [string]$Salida, [string]$Version, [switch]$Prueba, [switch]$SinFFmpeg)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
if (-not $App) { $App = Join-Path $root 'app' }
if (-not $Salida) { $Salida = Join-Path $root 'dist' }
$setup = Join-Path $Salida $(if ($Prueba) { 'PrimeCutPro-Prueba.exe' } else { 'PrimeCutPro-Setup.exe' })
$exe = Join-Path $App 'Prime Cut Pro.exe'
if (-not (Test-Path -LiteralPath $exe)) { throw 'Primero genera la aplicación con publicar.cmd.' }

$folders = "$env:LOCALAPPDATA\Programs\Inno Setup 6", "${env:ProgramFiles(x86)}\Inno Setup 6", "$env:ProgramFiles\Inno Setup 6"
$iscc = @((Get-Command ISCC.exe -ErrorAction SilentlyContinue).Source) + @($folders | ForEach-Object { Join-Path $_ 'ISCC.exe' }) |
    Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1
if (-not $iscc) { throw 'Falta Inno Setup 6.7 o posterior: https://jrsoftware.org/isdl.php (o «winget install JRSoftware.InnoSetup»).' }

if (-not $Version) { $Version = (Get-Item -LiteralPath $exe).VersionInfo.ProductVersion.Split('+')[0] }
# Con certificado (ver firmar.ps1), la aplicación va firmada dentro del paquete y el instalador también.
if (-not $Prueba) { & (Join-Path $PSScriptRoot 'firmar.ps1') -Archivos $exe }

# El Node que hubiera en app\ no va: cada equipo se queda el suyo o lo descarga cuando le hace falta.
$pieces = @(Get-ChildItem -LiteralPath $App -Force | Where-Object { $_.Name -ne 'node' } | ForEach-Object { $_.Name }) -join '|'
$options = '/Q', "/DApp=$App", "/DVersion=$Version", "/DPiezas=$pieces", "/DSalida=$Salida"
if ($Prueba) { $options += '/DPrueba' }
if (-not ($Prueba -and $SinFFmpeg)) {
    $bin = & (Join-Path $root 'tools\ffmpeg.ps1')
    $libraries = @(Get-ChildItem -LiteralPath $bin -Filter *.dll | ForEach-Object { $_.Name }) -join '|'
    $options += "/DFFmpeg=$bin", "/DLicencia=$(Join-Path (Split-Path $bin) 'LICENSE')", "/DLibrerias=$libraries"
}

New-Item -ItemType Directory -Force -Path $Salida | Out-Null
if (Test-Path -LiteralPath $setup) { Remove-Item -LiteralPath $setup -Force }
& $iscc @options (Join-Path $PSScriptRoot 'instalador.iss')
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $setup)) { throw 'Inno Setup no generó el instalador.' }
if (-not $Prueba) { & (Join-Path $PSScriptRoot 'firmar.ps1') -Archivos $setup }
"Listo: $setup ($([math]::Round((Get-Item -LiteralPath $setup).Length / 1MB)) MB)"