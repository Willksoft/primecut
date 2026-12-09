/**
 * El informe de diagnóstico (Configuración → General): la aplicación suma lo del equipo y los últimos errores
 * (src/PrimeCut.App/Registro.cs); aquí se añade lo que solo sabe la interfaz y se copia al portapapeles para pegarlo
 * en un correo o en una consulta. No lleva proyectos, nombres de archivos ni textos de los videos.
 */
import { locale } from './i18n/lang'
import { platform } from './platform'
import { notify, useStore } from './store'

/** El nombre de la tarjeta gráfica que usa el visor (WebGL), o por qué no hay. */
function graphicsCard(): string {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
    if (!gl) return 'sin WebGL'
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    return String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
  } catch (error) {
    return `no se pudo leer (${error instanceof Error ? error.message : 'error'})`
  }
}

/** El navegador de la ventana (Edge/WebView2) tal como se presenta: lleva su versión. */
const browserVersion = (): string => /Edg\/([\d.]+)/.exec(navigator.userAgent)?.[1] ?? navigator.userAgent

/** Pide el informe, lo guarda en la carpeta del registro y lo deja copiado; avisa de dónde quedó. */
export async function saveDiagnostic(): Promise<void> {
  try {
    const report = await platform.diagnostic({
      gpu: graphicsCard(),
      pantalla: `${screen.width}×${screen.height} a ${window.devicePixelRatio} de escala`,
      idioma: locale,
      navegador: browserVersion(),
      clips: useStore.getState().clips.length,
    })
    let copied = true
    try {
      await navigator.clipboard.writeText(report.text)
    } catch {
      // Sin permiso del portapapeles (pasa con la ventana sin foco): el informe queda igualmente guardado.
      copied = false
    }
    notify(copied ? 'Informe guardado y copiado. Mándalo desde primecutpro.app/soporte; no lleva tus proyectos.' : 'Informe guardado. Mándalo desde primecutpro.app/soporte; no lleva tus proyectos.', {
      kind: 'success',
      key: 'diagnostic',
    })
  } catch (error) {
    notify(`No se pudo guardar el informe: ${error instanceof Error ? error.message : String(error)}`, { kind: 'error', key: 'diagnostic' })
  }
}
