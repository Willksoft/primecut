/**
 * La dirección de un archivo de `public/` (fotos de muestra, capturas de la promo). En la aplicación la interfaz vive
 * en la raíz; en la demo web, en /demo/. Se calcula al pedirla: en las pruebas con Node no hay `import.meta.env`.
 */
export function publicUrl(path: string): string {
  const base = import.meta.env?.BASE_URL ?? '/'
  return `${base.endsWith('/') ? base : `${base}/`}${path.replace(/^\//, '')}`
}
