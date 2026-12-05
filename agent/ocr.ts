/**
 * Leer los textos de un cuadro con el OCR que ya trae Windows (Windows.Media.Ocr) desde PowerShell:
 * sin dependencias, sin descargar nada. Si el equipo no lo tiene, se dice y se sigue: el estudio vale
 * igual sin textos.
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cropFilter, frameAt } from './video.ts'

export interface TextoLeido {
  texto: string
  x: number
  y: number
  ancho: number
  alto: number
}

export interface OcrResult {
  disponible: boolean
  nota: string
  textos?: TextoLeido[]
}

const round = (v: number, digits = 4) => Math.round(v * 10 ** digits) / 10 ** digits

const script = (paths: string[]) => {
  const quoted = paths.map((path) => `'${path.replace(/'/g, "''")}'`).join(',')
  return `
$ErrorActionPreference = 'Stop'
# Sin esto, las tildes y las eñes llegan rotas.
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'
})[0]
function Await($task, $type) {
  $net = $asTask.MakeGenericMethod($type).Invoke($null, @($task))
  $net.Wait(-1) | Out-Null
  $net.Result
}
[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime] | Out-Null
[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime] | Out-Null
[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime] | Out-Null
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if ($null -eq $engine) {
  ConvertTo-Json -InputObject @([pscustomobject]@{ disponible = $false; nota = 'Windows no tiene ningún idioma de OCR instalado.' }) -Compress
  exit 0
}
$paths = @(${quoted})
$resultados = @()
foreach ($path in $paths) {
  try {
    $file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($path)) ([Windows.Storage.StorageFile])
    $stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
    $decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
    $bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
    $result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
    $w = [double]$decoder.PixelWidth
    $h = [double]$decoder.PixelHeight
    $textos = @()
    foreach ($line in $result.Lines) {
      $minX = [double]::MaxValue; $minY = [double]::MaxValue; $maxX = -1.0; $maxY = -1.0
      foreach ($word in $line.Words) {
        $r = $word.BoundingRect
        if ($r.X -lt $minX) { $minX = $r.X }
        if ($r.Y -lt $minY) { $minY = $r.Y }
        if (($r.X + $r.Width) -gt $maxX) { $maxX = $r.X + $r.Width }
        if (($r.Y + $r.Height) -gt $maxY) { $maxY = $r.Y + $r.Height }
      }
      if ($maxX -lt 0 -or $w -le 0 -or $h -le 0) { continue }
      $textos += [pscustomobject]@{
        texto = $line.Text
        x = [Math]::Round((($minX + $maxX) / 2) / $w, 4)
        y = [Math]::Round((($minY + $maxY) / 2) / $h, 4)
        ancho = [Math]::Round(($maxX - $minX) / $h, 4)
        alto = [Math]::Round(($maxY - $minY) / $h, 4)
      }
    }
    $resultados += [pscustomobject]@{ disponible = $true; nota = ''; textos = $textos }
  } catch {
    $resultados += [pscustomobject]@{ disponible = $false; nota = ('No se pudo leer ' + $path); textos = @() }
  }
}
ConvertTo-Json -InputObject @($resultados) -Compress -Depth 4
`
}

function normalize(parsed: OcrResult): OcrResult {
  if (!parsed.disponible) return { disponible: false, nota: parsed.nota || 'El OCR de Windows no está disponible.' }
  return {
    disponible: true,
    nota: '',
    textos: (parsed.textos ?? [])
      .filter((t) => typeof t.texto === 'string' && t.texto.trim().length > 0)
      .map((t) => ({ texto: t.texto.trim(), x: round(t.x), y: round(t.y), ancho: round(t.ancho), alto: round(t.alto) })),
  }
}

const none = (many: unknown[], nota: string): OcrResult[] => many.map(() => ({ disponible: false, nota }))

/** Lee varias imágenes con un solo arranque de Windows OCR. */
export function ocrImages(images: string[]): OcrResult[] {
  if (!images.length) return []
  try {
    const out = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script(images)], {
      timeout: Math.max(25_000, images.length * 10_000),
      maxBuffer: 16 * 1024 * 1024,
      windowsHide: true,
    })
    const lines = out.stdout?.toString('utf8').trim().split(/\r?\n/).filter(Boolean) ?? []
    const text = lines.at(-1)
    if (!text) return none(images, 'El OCR de Windows no respondió; los textos no se pudieron leer.')
    const parsed = JSON.parse(text) as OcrResult | OcrResult[]
    const list = Array.isArray(parsed) ? parsed : [parsed]
    const fallback = list.find((entry) => !entry.disponible)
    return images.map((_, i) => normalize(list[i] ?? fallback ?? { disponible: false, nota: 'No se pudo leer ese cuadro.' }))
  } catch {
    // Cualquier fallo del OCR no puede estropear el estudio: se avisa y se sigue sin textos.
    return none(images, 'No se pudo usar el OCR de Windows; el estudio sigue sin textos.')
  }
}

/** Los textos del video en varios segundos; con `crop`, solo los de esa zona (y con sus medidas). */
export function ocrMany(video: string, times: number[], crop?: string): OcrResult[] {
  if (!times.length) return []
  const folder = mkdtempSync(join(tmpdir(), 'primecut-ocr-'))
  try {
    return ocrImages(times.map((at, i) => frameAt(video, at, join(folder, `cuadro-${String(i + 1).padStart(3, '0')}.png`), cropFilter(crop))))
  } catch {
    // Un cuadro que no se puede sacar no estropea el estudio: se sigue sin textos.
    return none(times, 'No se pudieron sacar los cuadros para leer los textos.')
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}
