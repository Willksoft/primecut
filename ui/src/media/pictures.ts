/** Las fotos de la biblioteca ya abiertas, por identificador: de aquí las toman los gráficos. */
export const pictures = new Map<string, ImageBitmap>()

/**
 * Copias reducidas de cada foto. Una foto de móvil dibujada entera en cada cuadro de un
 * carrusel (y en cada miniatura) frena el equipo: se usa la copia más pequeña que baste.
 */
const copies = new WeakMap<ImageBitmap, ImageBitmap[]>()
const SIZES = [360, 960, 1920]

export async function prepare(image: ImageBitmap): Promise<void> {
  if (copies.has(image)) return
  const made: ImageBitmap[] = []
  copies.set(image, made)
  for (const width of SIZES) {
    if (width >= image.width * 0.8) break
    made.push(await createImageBitmap(image, { resizeWidth: width, resizeHeight: Math.max(1, Math.round((image.height * width) / image.width)), resizeQuality: 'high' }))
  }
}

/** La copia que basta para dibujarla de `width` píxeles de ancho; si no hay, la original. */
export const sized = (image: ImageBitmap, width: number): ImageBitmap => copies.get(image)?.find((c) => c.width >= width) ?? image
