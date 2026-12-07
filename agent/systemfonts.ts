/**
 * Las letras instaladas en Windows, para el agente: la misma detección que la aplicación
 * (System.Windows.Media.Fonts) hecha desde Node con PowerShell, sin instalar nada. Se guarda
 * durante la sesión: una letra instalada después se ve al volver a abrir el catálogo.
 */
import { spawnSync } from 'node:child_process'
import { normalizeFontName, similarFontNames } from '../ui/src/model/fontmatch.ts'

export interface InstalledFont {
  name: string
  weights: number[]
  italic: boolean
}

let cache: InstalledFont[] | null = null

const SCRIPT = String.raw`
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationCore
$en = [System.Windows.Markup.XmlLanguage]::GetLanguage('en-us')
$found = @{}
$sources = @()
foreach ($folder in @((Join-Path $env:WINDIR 'Fonts'), (Join-Path $env:LOCALAPPDATA 'Microsoft\Windows\Fonts'))) {
  if (Test-Path $folder) { $sources += [System.Windows.Media.Fonts]::GetFontFamilies($folder) }
}
if ($sources.Count -eq 0) { $sources += [System.Windows.Media.Fonts]::SystemFontFamilies }
foreach ($fam in $sources) {
  $name = if ($fam.FamilyNames.ContainsKey($en)) { $fam.FamilyNames[$en] } else { @($fam.FamilyNames.Values)[0] }
  if ([string]::IsNullOrWhiteSpace($name)) { continue }
  if (-not $found.ContainsKey($name)) { $found[$name] = @{ name = $name; weights = New-Object 'System.Collections.Generic.HashSet[int]'; italic = $false } }
  $entry = $found[$name]
  try {
    foreach ($t in $fam.GetTypefaces()) {
      [void]$entry.weights.Add([int]$t.Weight.ToOpenTypeWeight())
      if ($t.Style.ToString() -match 'Italic|Oblique') { $entry.italic = $true }
    }
  } catch { }
  if ($entry.weights.Count -eq 0) { [void]$entry.weights.Add(400) }
}
$out = foreach ($e in $found.Values) { [pscustomobject]@{ name = $e.name; weights = @($e.weights | Sort-Object); italic = $e.italic } }
ConvertTo-Json -InputObject @($out) -Compress -Depth 4
`

function read(): InstalledFont[] {
  const fromEnv = process.env.PRIMECUT_SYSTEM_FONTS
  if (fromEnv) {
    try {
      return tidy(JSON.parse(fromEnv))
    } catch {
      // Si la variable no trae una lista válida, se pregunta a Windows.
    }
  }
  try {
    const script = Buffer.from(SCRIPT, 'utf16le').toString('base64')
    const run = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', script], {
      encoding: 'utf8',
      timeout: 20_000,
      windowsHide: true,
    })
    if (run.status !== 0 || !run.stdout?.trim()) return []
    return tidy(JSON.parse(run.stdout))
  } catch {
    // Sin PowerShell o sin PresentationCore no hay lista: las fuentes se validan como antes.
    return []
  }
}

function tidy(raw: unknown): InstalledFont[] {
  if (!Array.isArray(raw)) return []
  return raw
    .flatMap((item): InstalledFont[] => {
      if (!item || typeof item !== 'object') return []
      const entry = item as Record<string, unknown>
      if (typeof entry.name !== 'string' || !entry.name.trim()) return []
      const weights = Array.isArray(entry.weights)
        ? [...new Set(entry.weights.filter((w): w is number => typeof w === 'number').map((w) => Math.max(100, Math.min(900, Math.round(w)))))]
        : [400]
      return [{ name: entry.name.trim(), weights: weights.length ? weights.sort((a, b) => a - b) : [400], italic: entry.italic === true }]
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))
}

/** Las instaladas, en orden y sin repetir; se leen una vez por sesión. */
export function installedFonts(): InstalledFont[] {
  cache ??= read()
  return cache
}

/** Olvida la lista (para una prueba o tras instalar una letra en la misma sesión). */
export function resetSystemFonts(): void {
  cache = null
}

/** Nombres instalados parecidos, para sugerir cuando falta uno. */
export function similarSystemFont(name: string, limit = 5): string[] {
  return similarFontNames(name, installedFonts().map((f) => f.name), limit)
}

/**
 * Comprueba una letra `sys:`. Devuelve el error con las parecidas, o null si vale.
 * Con `weight`/`italic` solo rechaza lo que la familia no trae (si se pudo leer la lista).
 */
export function systemFontProblem(font: string, weight?: number, italic?: boolean): string | null {
  if (!font.startsWith('sys:')) return null
  const list = installedFonts()
  // Sin lista no se puede asegurar nada: se deja como antes.
  if (!list.length) return null
  const name = font.slice('sys:'.length).trim()
  const family = list.find((f) => normalizeFontName(f.name) === normalizeFontName(name))
  if (!family) {
    const similar = similarSystemFont(name)
    const hint = similar.length ? ` Parecidas: ${similar.map((n) => `«${n}»`).join(', ')}.` : ''
    return `No está instalada la letra «${name}».${hint} Mira primecut_catalogo con que "fuentes" o usa sys:Nombre.`
  }
  if (weight && family.weights.length && !family.weights.some((w) => w === weight)) {
    return `«${family.name}» no trae el peso ${weight}. Los que hay: ${family.weights.join(', ')}.`
  }
  if (italic && !family.italic) return `«${family.name}» no trae cursiva. Quita «cursiva» o elige otra letra.`
  return null
}
