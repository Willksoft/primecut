/** Entrada del harness que viaja con la aplicación instalada (harness.mjs, ver tools/empaquetar-ia.mjs). */
import { principal } from './cli.ts'

process.exitCode = await principal(process.argv.slice(2))
