# Empaqueta la carpeta app\ en dist\PrimeCutPro-Setup.exe con IExpress, que trae Windows.
# Con -ConFFmpeg el instalador lleva dentro FFmpeg y funciona en un equipo sin nada instalado.
param([string]$App, [switch]$ConFFmpeg)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
if (-not $App) { $App = Join-Path $root 'app' }
$dist = Join-Path $root 'dist'
$staging = Join-Path $dist 'paquete'
$setup = Join-Path $dist $(if ($ConFFmpeg) { 'PrimeCutPro-Setup-completo.exe' } else { 'PrimeCutPro-Setup.exe' })

if (-not (Test-Path -LiteralPath (Join-Path $app 'Prime Cut Pro.exe'))) { throw 'Primero genera la aplicación con publicar.cmd.' }
# Con certificado (ver firmar.ps1), la aplicación va firmada dentro del paquete y el instalador también.
& (Join-Path $PSScriptRoot 'firmar.ps1') -Archivos (Join-Path $app 'Prime Cut Pro.exe')
New-Item -ItemType Directory -Force -Path $staging | Out-Null
$zip = Join-Path $staging 'app.zip'
if (Test-Path -LiteralPath $zip) { Remove-Item -LiteralPath $zip -Force }
Compress-Archive -Path (Join-Path $app '*') -DestinationPath $zip
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'instalar.ps1'), (Join-Path $PSScriptRoot 'desinstalar.ps1') -Destination $staging -Force
if (Test-Path -LiteralPath $setup) { Remove-Item -LiteralPath $setup -Force }

$files = 'app.zip', 'instalar.ps1', 'desinstalar.ps1'
$tools = Join-Path $staging 'ffmpeg.zip'
if (Test-Path -LiteralPath $tools) { Remove-Item -LiteralPath $tools -Force }
if ($ConFFmpeg) {
    $ffmpeg = (Get-Command ffmpeg.exe -ErrorAction Stop).Source
    # winget deja en el PATH un enlace: se copia el archivo de verdad.
    $link = (Get-Item -LiteralPath $ffmpeg).Target
    if ($link) { $ffmpeg = @($link)[0] }
    $bin = Split-Path $ffmpeg
    $license = Join-Path (Split-Path $bin) 'LICENSE'
    if (-not (Test-Path -LiteralPath $license)) { throw "No encuentro la licencia de FFmpeg en $license; sin ella no se puede incluir." }
    $notice = Join-Path $staging 'FFmpeg-LICENSE.txt'
    Copy-Item -LiteralPath $license -Destination $notice -Force
    Compress-Archive -Path $ffmpeg, (Join-Path $bin 'ffprobe.exe'), $notice -DestinationPath $tools
    Remove-Item -LiteralPath $notice -Force
    $files += 'ffmpeg.zip'
}
$strings = (0..($files.Count - 1) | ForEach-Object { "FILE$_=`"$($files[$_])`"" }) -join "`r`n"
$entries = (0..($files.Count - 1) | ForEach-Object { "%FILE$_%=" }) -join "`r`n"

$sed = Join-Path $dist 'paquete.sed'
@"
[Version]
Class=IEXPRESS
SEDVersion=3
[Options]
PackagePurpose=InstallApp
ShowInstallProgramWindow=1
HideExtractAnimation=0
UseLongFileName=1
InsideCompressed=0
CAB_FixedSize=0
CAB_ResvCodeSigning=0
RebootMode=N
InstallPrompt=%InstallPrompt%
DisplayLicense=%DisplayLicense%
FinishMessage=%FinishMessage%
TargetName=%TargetName%
FriendlyName=%FriendlyName%
AppLaunched=%AppLaunched%
PostInstallCmd=%PostInstallCmd%
AdminQuietInstCmd=%AdminQuietInstCmd%
UserQuietInstCmd=%UserQuietInstCmd%
SourceFiles=SourceFiles
[Strings]
InstallPrompt=
DisplayLicense=
FinishMessage=
TargetName=$setup
FriendlyName=Prime Cut Pro
AppLaunched=powershell.exe -NoProfile -ExecutionPolicy Bypass -File instalar.ps1
PostInstallCmd=<None>
AdminQuietInstCmd=
UserQuietInstCmd=
$strings
[SourceFiles]
SourceFiles0=$staging\
[SourceFiles0]
$entries
"@ | Set-Content -LiteralPath $sed -Encoding Default

# IExpress no entiende rutas entre comillas: se le da el nombre desde su carpeta.
Start-Process -FilePath "$env:SystemRoot\System32\iexpress.exe" -ArgumentList '/N', 'paquete.sed' -WorkingDirectory $dist -Wait
if (-not (Test-Path -LiteralPath $setup)) { throw 'IExpress no generó el instalador.' }
Remove-Item -LiteralPath $sed -Force
& (Join-Path $PSScriptRoot 'firmar.ps1') -Archivos $setup
"Listo: $setup ($([math]::Round((Get-Item -LiteralPath $setup).Length / 1MB)) MB)"
