param(
  # El instalador (PrimeCutPro-Setup.exe) o el paquete de la Store (.msix).
  [Parameter(Mandatory)] [string]$Paquete,
  [Parameter(Mandatory)] [string]$Capturas
)
# Instala Prime Cut Pro como lo haría cualquiera, en un Windows limpio (sin FFmpeg propio), y la usa: abre la ventana,
# importa, monta, escribe subtítulos y exporta en varios formatos (mac/comprobar-funciones.mjs). Pensado para el Windows
# de GitHub: instala de verdad, no lo lances en tu equipo.
$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot
New-Item -ItemType Directory -Force $Capturas | Out-Null
$Capturas = (Resolve-Path $Capturas).Path
$Paquete = (Resolve-Path $Paquete).Path
Write-Host "$(Split-Path -Leaf $Paquete): $((Get-FileHash $Paquete).Hash)"
if (Get-Command ffmpeg -ErrorAction SilentlyContinue) { throw 'Este Windows ya tiene FFmpeg: la prueba no diría si el paquete trae el suyo.' }

$familia = $null
if ($Paquete -like '*.msix') {
  # Sin la firma de Microsoft no se instala tal cual: se registra su contenido, que da la misma aplicación empaquetada.
  New-Item -Force 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\AppModelUnlock' | Out-Null
  Set-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\AppModelUnlock' AllowDevelopmentWithoutDevLicense 1 -Type DWord
  $carpeta = Join-Path $env:RUNNER_TEMP 'tienda'
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  [IO.Compression.ZipFile]::ExtractToDirectory($Paquete, $carpeta)
  # En un .msix los espacios y acentos de los nombres van escritos como en una dirección (%20).
  Get-ChildItem $carpeta -Recurse | Sort-Object { $_.FullName.Length } -Descending | Where-Object { $_.Name -match '%[0-9A-Fa-f]{2}' } |
    ForEach-Object { Rename-Item -LiteralPath $_.FullName ([Uri]::UnescapeDataString($_.Name)) }
  foreach ($sobra in 'AppxSignature.p7x', 'AppxBlockMap.xml', '[Content_Types].xml', 'AppxMetadata') {
    Remove-Item -LiteralPath (Join-Path $carpeta $sobra) -Recurse -Force -ErrorAction SilentlyContinue
  }
  Import-Module Appx -UseWindowsPowerShell -WarningAction SilentlyContinue -ErrorAction SilentlyContinue
  Add-AppxPackage -Register (Join-Path $carpeta 'AppxManifest.xml')
  $familia = (Get-AppxPackage WillkSoft.PrimeCutPro).PackageFamilyName
  if (-not $familia) { throw 'El paquete de la Store no se instaló.' }
} else {
  $carpeta = Join-Path $env:LOCALAPPDATA 'Programs\Prime Cut Pro'
  $instalar = Start-Process $Paquete -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART' -Wait -PassThru
  if ($instalar.ExitCode -ne 0) { throw "El instalador terminó con el código $($instalar.ExitCode)." }
}
$programa = Join-Path $carpeta 'Prime Cut Pro.exe'
if (-not (Test-Path $programa)) { throw "No está $programa." }
Write-Host "Instalada en $carpeta"

function Abrir([string]$Argumentos) {
  if ($familia) {
    $datos = @{ PackageFamilyName = $familia; AppId = 'PrimeCutPro'; Command = $programa }
    if ($Argumentos) { $datos.Args = $Argumentos }
    Invoke-CommandInDesktopPackage @datos
  } elseif ($Argumentos) { Start-Process $programa -ArgumentList $Argumentos }
  else { Start-Process $programa }
}
function Cerrar { Get-Process 'Prime Cut Pro' -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 3 }

Write-Host '== FFmpeg'
$ffmpeg = Join-Path $carpeta 'ffmpeg.exe'
$version = & $ffmpeg -hide_banner -version
if ($LASTEXITCODE -ne 0) { throw 'El FFmpeg que trae no arranca.' }
Write-Host $version[0]

$medios = Join-Path $env:RUNNER_TEMP 'medios'
New-Item -ItemType Directory -Force $medios | Out-Null
$voz = Join-Path $medios 'voz.wav'
powershell -NoProfile -Command "Add-Type -AssemblyName System.Speech; `$v = New-Object System.Speech.Synthesis.SpeechSynthesizer; `$v.SetOutputToWaveFile('$voz'); `$v.Speak('Hello, welcome to the test. Today we are going to make a video with titles, music and a lot of motion.'); `$v.Dispose()"
& $ffmpeg -v error -y -f lavfi -i 'testsrc2=s=1280x720:r=30:d=8' -i $voz -filter_complex '[1:a]apad[a]' -map 0:v -map '[a]' -t 8 -c:v libx264 -pix_fmt yuv420p -c:a aac (Join-Path $medios 'toma.mp4')
& $ffmpeg -v error -y -f lavfi -i 'mandelbrot=s=1200x800' -frames:v 1 (Join-Path $medios 'Foto Ñandú.png')
& $ffmpeg -v error -y -f lavfi -i 'sine=440:d=10' -c:a aac (Join-Path $medios 'Canción.m4a')

Write-Host '== Ventana'
# La directiva de WebView2 abre el puerto de depuración sin tocar la aplicación.
$directiva = 'HKLM:\SOFTWARE\Policies\Microsoft\Edge\WebView2\AdditionalBrowserArguments'
New-Item -Force $directiva | Out-Null
Set-ItemProperty $directiva 'Prime Cut Pro.exe' '--remote-debugging-port=9444'
Abrir ''
node "$raiz/mac/comprobar-ventana.mjs" 9444 120
$ventana = $LASTEXITCODE
Start-Sleep 4
Add-Type -AssemblyName System.Drawing, System.Windows.Forms
$pantalla = [Windows.Forms.Screen]::PrimaryScreen.Bounds
$foto = New-Object Drawing.Bitmap $pantalla.Width, $pantalla.Height
[Drawing.Graphics]::FromImage($foto).CopyFromScreen(0, 0, 0, 0, $foto.Size)
$foto.Save((Join-Path $Capturas 'ventana.png'))
Cerrar
if ($ventana -ne 0) { throw 'La ventana no enseña la interfaz.' }

Write-Host '== Funciones'
# El programa entero en una pestaña: así se le dan las mismas órdenes que en Mac y Linux.
$aviso = Join-Path $medios 'aviso.json'
Abrir "--servidor `"$aviso`" 0"
for ($i = 0; $i -lt 60 -and -not (Test-Path $aviso); $i++) { Start-Sleep 1 }
if (-not (Test-Path $aviso)) { throw 'El programa no arrancó en modo servidor.' }
Start-Sleep 1
# La dirección lleva la clave: no se escribe en el registro.
$direccion = (Get-Content -Raw $aviso | ConvertFrom-Json).direccion
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
Start-Process $edge -ArgumentList '--remote-debugging-port=9333', '--no-first-run', '--window-size=1500,950', "--user-data-dir=`"$medios\perfil`"", $direccion
node "$raiz/mac/comprobar-ventana.mjs" 9333 90
$env:PRIMECUT_PESTANA = '1'
node "$raiz/mac/comprobar-funciones.mjs" 9333 $medios $Capturas $carpeta
$funciones = $LASTEXITCODE
if ($funciones -ne 0) {
  # Lo que ayuda a entender un fallo: lo que anotó la aplicación, el modelo de voz y si este equipo llega a él.
  $propia = Join-Path $env:LOCALAPPDATA 'Prime Cut Pro'
  Get-ChildItem (Join-Path $propia 'Registro') -Filter *.log -ErrorAction SilentlyContinue | ForEach-Object { Get-Content $_.FullName -Tail 25 } | ForEach-Object { $_ -replace 'clave=[^&\s]+', 'clave=…' }
  Get-ChildItem $propia, (Join-Path $env:LOCALAPPDATA "Packages\$familia\LocalCache") -Recurse -File -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -like 'ggml*' -or $_.DirectoryName -like '*Models*' } | ForEach-Object { "Modelo: $($_.Length) $($_.FullName)" }
  "PRIMECUT_MODEL: «$env:PRIMECUT_MODEL»"
  curl.exe -sL -o NUL --max-time 60 -w 'Modelo de voz desde aquí: código %{http_code}, %{size_download} bytes en %{time_total} s\n' https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin
}
Cerrar
if ($funciones -ne 0) { throw 'Alguna función no va: mira resultados.txt.' }
Write-Host 'Todo bien'
