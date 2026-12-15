# Arma el paquete MSIX de la Microsoft Store: dist\microsoft-store\PrimeCutPro_<versión>.0_x64.msix.
# La versión sale de src\PrimeCut.App\PrimeCut.App.csproj. La firma la pone la Store: aquí va sin firmar.
# Compila en dist\microsoft-store\pkg, así que no toca app\ ni hace falta cerrar la aplicación.
#
#   -SinInterfaz   no repite «npm run build» (si ui\dist ya está al día)
#
# Necesita el SDK de Windows 10/11 (makeappx y makepri), Python con Pillow (iconos), Node 24 y FFmpeg.
param([switch]$SinInterfaz)
$ErrorActionPreference = 'Stop'
$root = Split-Path (Split-Path $PSScriptRoot)
$salida = Join-Path $root 'dist\microsoft-store'
$pkg = Join-Path $salida 'pkg'
$pri = Join-Path $salida 'pri'
$proyecto = Join-Path $root 'src\PrimeCut.App\PrimeCut.App.csproj'
$version = ([xml](Get-Content -LiteralPath $proyecto -Raw -Encoding UTF8)).SelectSingleNode('//Version').InnerText.Trim()
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw "Versión rara en el proyecto: $version" }

$sdk = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\*\x64\makeappx.exe" -ErrorAction SilentlyContinue |
    Sort-Object FullName -Descending | Select-Object -First 1 | ForEach-Object { Split-Path $_.FullName }
if (-not $sdk) { throw 'Falta el SDK de Windows (makeappx.exe).' }

# Un programa que falla no para el script solo: se mira su código de salida.
function Invoke-Paso([string]$nombre, [scriptblock]$paso) {
    "— $nombre"
    $ErrorActionPreference = 'Continue'
    & $paso
    $codigo = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'
    if ($codigo) { throw "$nombre falló (código $codigo)." }
}

foreach ($carpeta in $pkg, $pri) { if (Test-Path -LiteralPath $carpeta) { Remove-Item -LiteralPath $carpeta -Recurse -Force } }
New-Item -ItemType Directory -Force -Path $pkg, $pri | Out-Null

# 1. La aplicación, como en publicar.cmd: interfaz, anfitrión VST, ejecutable y la parte de las IA con su Node.
if (-not $SinInterfaz) { Invoke-Paso 'Interfaz' { npm --prefix (Join-Path $root 'ui') run build } }
Invoke-Paso 'Plugins VST' { powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root 'src\PrimeCut.Vst\compilar.ps1') }
Invoke-Paso 'Aplicación' {
    & "$env:ProgramFiles\dotnet\dotnet.exe" publish $proyecto -c Release -r win-x64 --self-contained true `
        -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:DebugType=none -o $pkg --nologo -v quiet
}
Invoke-Paso 'Agentes' { node (Join-Path $root 'tools\empaquetar-ia.mjs') $pkg }

# 2. FFmpeg dentro, con su licencia, como en el instalador. winget deja en el PATH un enlace: se usa el archivo de verdad.
$ffmpeg = (Get-Command ffmpeg.exe).Source
$link = (Get-Item -LiteralPath $ffmpeg).Target
if ($link) { $ffmpeg = @($link)[0] }
$bin = Split-Path $ffmpeg
Copy-Item -LiteralPath $ffmpeg, (Join-Path $bin 'ffprobe.exe') -Destination $pkg -Force
Copy-Item -LiteralPath (Join-Path (Split-Path $bin) 'LICENSE') -Destination (Join-Path $pkg 'FFmpeg-LICENSE.txt') -Force

# 3. Fuera lo que no hace falta para ejecutar.
Get-ChildItem -LiteralPath $pkg -File | Where-Object { $_.Extension -in '.xml', '.lib', '.pdb' } | Remove-Item -Force

# 4. Manifiesto con la versión, iconos y su índice de recursos (makepri mira solo el manifiesto y los iconos).
Invoke-Paso 'Iconos' { python (Join-Path $PSScriptRoot 'iconos.py') (Join-Path $root 'assets\icono.png') (Join-Path $pri 'Assets') }
$manifiesto = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'AppxManifest.xml')).Replace('{VERSION}', "$version.0")
[IO.File]::WriteAllText((Join-Path $pri 'AppxManifest.xml'), $manifiesto, (New-Object Text.UTF8Encoding $false))
Copy-Item -LiteralPath (Join-Path $pri 'AppxManifest.xml') -Destination $pkg
Copy-Item -LiteralPath (Join-Path $pri 'Assets') -Destination $pkg -Recurse
$config = Join-Path $salida 'priconfig.xml'
Invoke-Paso 'Configuración de recursos' { & "$sdk\makepri.exe" createconfig /cf $config /dq es /pv 10.0.0 /o | Out-Null }
Invoke-Paso 'Índice de recursos' { & "$sdk\makepri.exe" new /pr $pri /cf $config /mn (Join-Path $pri 'AppxManifest.xml') /of (Join-Path $pkg 'resources.pri') /o | Out-Null }

# 5. El paquete. La carpeta pkg se queda para probarlo: Add-AppxPackage -Register dist\microsoft-store\pkg\AppxManifest.xml
$msix = Join-Path $salida "PrimeCutPro_$version.0_x64.msix"
Invoke-Paso 'Paquete' { & "$sdk\makeappx.exe" pack /d $pkg /p $msix /o | Select-Object -Last 3 }
Remove-Item -LiteralPath $pri, $config -Recurse -Force
"Listo: $msix ($([math]::Round((Get-Item -LiteralPath $msix).Length / 1MB)) MB)"
