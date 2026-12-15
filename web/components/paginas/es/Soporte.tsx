import type { Metadata } from 'next'
import Link from 'next/link'
import { PaginaTexto } from '@/components/PaginaTexto'
import { sitio } from '@/lib/sitio'

export const metadatos: Metadata = {
  title: 'Soporte técnico',
  description: `Ayuda con ${sitio.nombre}: soluciones a los problemas más comunes (WebView2, FFmpeg, subtítulos, agente de IA) y cómo informar de un fallo.`,
}

const correo = `mailto:${sitio.correo}?subject=${encodeURIComponent(`Soporte de ${sitio.nombre}`)}`
const denuncia = `mailto:${sitio.correo}?subject=${encodeURIComponent(`Denuncia de contenido de IA en ${sitio.nombre}`)}`

export default function Soporte() {
  return (
    <PaginaTexto
      lang="es"
      titulo="Soporte técnico"
      miga="Soporte"
      ruta="/soporte"
      entrada={
        <>
          Casi todo tiene respuesta en la ayuda de la aplicación, que tiene guías paso a paso con buscador, y en las{' '}
          <Link href="/preguntas">preguntas frecuentes</Link>. Si no la encuentras, escríbenos.
        </>
      }
    >
      <h2>Problemas frecuentes</h2>

      <h3>La aplicación no abre o la ventana se queda en blanco</h3>
      <p>
        {sitio.nombre} necesita el componente WebView2 de Microsoft. Viene con Windows 11 y casi siempre con Windows 10. Si
        falta, instala el «Evergreen Runtime» desde la{' '}
        <a href="https://developer.microsoft.com/microsoft-edge/webview2/" rel="noopener">
          página de WebView2 de Microsoft
        </a>{' '}
        y vuelve a abrir la aplicación.
      </p>

      <h3>No puedo importar ni exportar videos</h3>
      <p>
        Para leer y escribir video hace falta FFmpeg, y el instalador ya lo lleva dentro. Si falta (por ejemplo, porque
        instalaste una versión anterior sin él), descarga el instalador desde <Link href="/descargar">Descargar</Link> y
        ábrelo encima del que tienes: tus proyectos no se tocan.
      </p>

      <h3>Los subtítulos automáticos no empiezan</h3>
      <p>
        La primera vez hay que descargar el modelo de voz (148 MB), así que necesitas conexión a internet. Después
        funcionan sin conexión. Si la descarga se corta, vuelve a pedirla.
      </p>

      <h3>El agente no responde o da un error de clave</h3>
      <p>
        La pantalla Agente usa tu propia clave del proveedor de IA. Comprueba que la clave está bien copiada, que tu cuenta
        con ese proveedor tiene saldo y que el modelo elegido sigue disponible. Puedes borrar la clave y volver a pegarla
        en los ajustes del agente.
      </p>

      <h3>Perdí cambios de un proyecto</h3>
      <p>
        La aplicación guarda sola mientras trabajas. Elige cada cuánto en Configuración, con el ajuste «Guardar solo». Los
        proyectos están en Documentos\Prime Cut Pro.
      </p>

      <h2>Cómo informar de un fallo</h2>
      <p>
        Lo más rápido: en la aplicación, abre Configuración → General y pulsa «Guardar informe». Se guarda un archivo con tu
        equipo, las versiones, FFmpeg, la tarjeta gráfica y los últimos errores (nunca tus proyectos ni los nombres de tus
        archivos), queda copiado y se abre su carpeta. Pégalo en tu mensaje o adjunta el archivo.
      </p>
      <p>
        Escríbenos a <a href={correo}>{sitio.correo}</a>. Para resolverlo antes, cuéntanos:
      </p>
      <ul>
        <li>La versión de {sitio.nombre} y de Windows que usas (el informe ya las lleva).</li>
        <li>Qué hiciste, qué esperabas que pasara y qué pasó.</li>
        <li>Una captura o un video corto de la pantalla, si puedes.</li>
        <li>Si el fallo es con un proyecto concreto y no te importa compartirlo, el archivo .primecut.</li>
      </ul>
      <p>
        El soporte es gratuito y lo atendemos por orden de llegada. Lo que nos envíes lo
        usamos solo para ayudarte, como explica la <Link href="/privacidad">política de privacidad</Link>.
      </p>

      <h2 id="denunciar-ia">Denunciar contenido creado por la IA</h2>
      <p>
        Si una función con IA de {sitio.nombre}, como la pantalla Agente, crea algo ofensivo, dañino, ilegal o inapropiado,
        avísanos en <a href={denuncia}>{sitio.correo}</a>. En la aplicación, el botón «Denunciar contenido», debajo de cada
        respuesta del agente, abre esta página. Cuéntanos:
      </p>
      <ul>
        <li>Qué le pediste y qué creó (una captura ayuda; no mandes datos privados).</li>
        <li>El proveedor y el modelo de IA que usabas.</li>
        <li>Por qué te parece inapropiado.</li>
      </ul>
      <p>
        Revisamos cada denuncia y, según el caso, cambiamos las instrucciones del agente, dejamos de ofrecer un modelo o
        avisamos a su proveedor. No se envía nada solo: la denuncia sale de tu correo.
      </p>

      <h2>Requisitos</h2>
      <ul>
        <li>{sitio.sistemas}.</li>
        <li>WebView2 (viene con Windows 11 y casi siempre con Windows 10).</li>
        <li>FFmpeg, que ya viene dentro del instalador.</li>
      </ul>
    </PaginaTexto>
  )
}
