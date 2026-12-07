/** Nombres de letra: compararlos para sugerir una parecida y encontrar las que faltan. */

export const normalizeFontName = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/** Las instaladas cuyo nombre se parece al que se busca, de más a menos. */
export function similarFontNames(name: string, names: readonly string[], limit = 5): string[] {
  const wanted = normalizeFontName(name)
  if (!wanted) return []
  const score = (candidate: string): number => {
    const other = normalizeFontName(candidate)
    if (other === wanted) return 1000
    if (other.includes(wanted) || wanted.includes(other)) return 500 - Math.abs(other.length - wanted.length)
    const left = new Set(wanted.split(' ').filter(Boolean))
    const right = new Set(other.split(' ').filter(Boolean))
    let shared = 0
    for (const word of left) if (right.has(word)) shared++
    const prefix = [...wanted].findIndex((c, i) => other[i] !== c)
    return shared * 40 + Math.max(0, prefix < 0 ? wanted.length : prefix)
  }
  return names
    .map((candidate) => ({ name: candidate, value: score(candidate) }))
    .filter((item) => item.value >= 10)
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name, 'es'))
    .slice(0, limit)
    .map((item) => item.name)
}

/** Las letras `prefix` de un dato (un proyecto) que no están en la lista, sin repetir. */
export function missingFontNames(data: unknown, installed: readonly string[], prefix = 'sys:'): string[] {
  if (!installed.length) return []
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  // Solo los campos de letra: un texto que diga «sys:…» no es una fuente.
  const found = [...(JSON.stringify(data)?.matchAll(new RegExp(`"(?:font|fuente)"\\s*:\\s*"(${escaped}[^"]+)"`, 'g')) ?? [])].map((match) => match[1])
  const known = new Set(installed.map(normalizeFontName))
  const missing = new Map<string, string>()
  for (const value of found) {
    const name = value.slice(prefix.length)
    if (!known.has(normalizeFontName(name))) missing.set(normalizeFontName(name), name)
  }
  return [...missing.values()]
}
