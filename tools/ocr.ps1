# Lee el texto de una o varias imágenes con el OCR de Windows y escribe, por imagen, las palabras con su caja (JSON).
# Uso: powershell -NoProfile -File tools\ocr.ps1 -Imagenes a.png,b.png -Salida resultado.json [-Idioma es-ES]
param(
  [Parameter(Mandatory = $true)][string[]]$Imagenes,
  [Parameter(Mandatory = $true)][string]$Salida,
  [string]$Idioma = 'es-ES'
)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Globalization.Language, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Storage.StorageFile, Windows.Foundation, ContentType = WindowsRuntime]

$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op, [Type]$type) {
  $task = $asTask.MakeGenericMethod($type).Invoke($null, @($op))
  $task.Wait() | Out-Null
  return $task.Result
}

$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new($Idioma))
if (-not $engine) { throw "No hay OCR para $Idioma" }

$all = @()
foreach ($path in $Imagenes) {
  $full = (Resolve-Path $path).Path
  $file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($full)) ([Windows.Storage.StorageFile])
  $stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
  $decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  $result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
  $words = @()
  foreach ($line in $result.Lines) {
    foreach ($word in $line.Words) {
      $r = $word.BoundingRect
      $words += [pscustomobject]@{ texto = $word.Text; x = [math]::Round($r.X, 1); y = [math]::Round($r.Y, 1); w = [math]::Round($r.Width, 1); h = [math]::Round($r.Height, 1) }
    }
  }
  $all += [pscustomobject]@{ imagen = [System.IO.Path]::GetFileName($path); ancho = $bitmap.PixelWidth; alto = $bitmap.PixelHeight; palabras = $words }
  $stream.Dispose()
}
$all | ConvertTo-Json -Depth 6 | Set-Content -Path $Salida -Encoding UTF8
