# El FFmpeg que va dentro del instalador y del paquete de la Microsoft Store. Deja en tools\ffmpeg (fuera de git) el
# «full» de gyan.dev en su versión compartida: hace lo mismo que la de siempre y pesa la mitad, porque ffmpeg.exe y
# ffprobe.exe usan las mismas bibliotecas (.dll). Se descarga la primera vez y se comprueba su huella.
# Devuelve la carpeta con ffmpeg.exe, ffprobe.exe y sus .dll; la licencia queda en la de encima.
$ErrorActionPreference = 'Stop'
$version = '8.1.1'
$url = "https://github.com/GyanD/codexffmpeg/releases/download/$version/ffmpeg-$version-full_build-shared.zip"
$sha256 = '4296b396bdfd5fbc3dfc75ab4c8703354a56963232d65c4182993543df2d2f45'
$folder = Join-Path $PSScriptRoot 'ffmpeg'
$bin = Join-Path $folder "ffmpeg-$version-full_build-shared\bin"

if (-not (Test-Path -LiteralPath (Join-Path $bin 'ffmpeg.exe'))) {
    New-Item -ItemType Directory -Force -Path $folder | Out-Null
    $zip = Join-Path $folder "ffmpeg-$version.zip"
    if (-not (Test-Path -LiteralPath $zip)) {
        Write-Host "Descargando FFmpeg $version..."
        & "$env:SystemRoot\System32\curl.exe" --fail --location --silent --show-error --output "$zip.part" $url
        if ($LASTEXITCODE -ne 0) { throw 'No se pudo descargar FFmpeg.' }
        Move-Item -LiteralPath "$zip.part" -Destination $zip -Force
    }
    if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $sha256) {
        Remove-Item -LiteralPath $zip -Force
        throw 'El FFmpeg descargado no es el esperado (la huella no coincide). Vuelve a intentarlo.'
    }
    Expand-Archive -LiteralPath $zip -DestinationPath $folder -Force
    Remove-Item -LiteralPath $zip -Force
}
if (-not (Test-Path -LiteralPath (Join-Path (Split-Path $bin) 'LICENSE'))) { throw 'Falta la licencia de FFmpeg; sin ella no se puede incluir.' }
$bin
