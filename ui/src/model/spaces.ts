/**
 * Las palabras de un párrafo, cada una con los espacios que lleva delante. Los espacios seguidos se respetan (un rótulo
 * monoespaciado los lleva a propósito: «REF  SR-07 / TOP») y el espacio duro (U+00A0) es parte de la palabra: por ahí no
 * se corta la línea. Los espacios del principio y del final del párrafo no cuentan.
 */
export function spacedWords(paragraph: string): { space: string; word: string }[] {
  return [...paragraph.matchAll(/([^\S ]*)((?:\S| )+)/g)].map((m, i) => ({ space: i === 0 ? '' : (m[1] ?? ''), word: m[2] ?? '' }))
}
