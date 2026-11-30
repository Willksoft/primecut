/**
 * Los SVG (logos, iconos) se importan como fotos: la aplicación pide aquí un PNG con huecos.
 * Se dibuja como imagen, así que lo que traiga de código o de enlaces de fuera no se ejecuta ni se pide.
 */
import { svgSize } from '../model/svgsize'

export async function svgToPng(base64: string): Promise<string> {
  let text = new TextDecoder().decode(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)))
  // Sin su espacio de nombres no se dibuja.
  if (!/<svg[^>]*\sxmlns=/i.test(text)) text = text.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"')
  const document_ = new DOMParser().parseFromString(text, 'image/svg+xml')
  const root = document_.documentElement
  if (root.localName !== 'svg' || document_.querySelector('parsererror')) throw new Error('No es un SVG que se pueda leer')
  const size = svgSize(root.getAttribute('width'), root.getAttribute('height'), root.getAttribute('viewBox'))
  if (size.viewBox) root.setAttribute('viewBox', size.viewBox)
  root.setAttribute('width', String(size.width))
  root.setAttribute('height', String(size.height))
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(document_))}`
  await image.decode()
  const canvas = new OffscreenCanvas(size.width, size.height)
  canvas.getContext('2d')!.drawImage(image, 0, 0, size.width, size.height)
  const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

;(window as unknown as { __svgToPng: typeof svgToPng }).__svgToPng = svgToPng
