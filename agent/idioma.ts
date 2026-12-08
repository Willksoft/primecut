/**
 * El idioma en que el servidor MCP habla a la IA: español (lo de siempre) o inglés. Se elige con `--idioma=en` o con la
 * variable PRIMECUT_IDIOMA (en, english, inglés). Los nombres de las órdenes y de sus datos no cambian: son la API.
 */
export type Idioma = 'es' | 'en'

const INGLES = /^(en|english|ingl[eé]s)$/i

/** El idioma pedido: el argumento manda sobre la variable de entorno. */
export function idioma(argv: readonly string[] = process.argv, env: NodeJS.ProcessEnv = process.env): Idioma {
  const arg = argv.find((a) => a.startsWith('--idioma='))?.slice('--idioma='.length)
  if (arg !== undefined) return INGLES.test(arg.trim()) ? 'en' : 'es'
  if (argv.includes('--en')) return 'en'
  return INGLES.test((env.PRIMECUT_IDIOMA ?? '').trim()) ? 'en' : 'es'
}
