import type { Metadata } from 'next'
import Link from 'next/link'
import { PaginaTexto } from '@/components/PaginaTexto'
import { ruta } from '@/lib/rutas'
import { sitio } from '@/lib/sitio'

export const metadatos: Metadata = {
  title: 'Support',
  description: `Help with ${sitio.nombre}: fixes for the most common problems (WebView2, FFmpeg, subtitles, AI agent) and how to report a bug.`,
}

const correo = `mailto:${sitio.correo}?subject=${encodeURIComponent(`${sitio.nombre} support`)}`
const denuncia = `mailto:${sitio.correo}?subject=${encodeURIComponent(`${sitio.nombre}: AI content report`)}`

export default function Support() {
  return (
    <PaginaTexto
      lang="en"
      titulo="Support"
      miga="Support"
      ruta="/soporte"
      entrada={
        <>
          Almost everything is answered in the app’s built-in help, which has step-by-step guides with search, and in the{' '}
          <Link href={ruta('en', '/preguntas')}>frequently asked questions</Link>. If you can’t find it, write to us.
        </>
      }
    >
      <h2>Common problems</h2>

      <h3>The app won’t open or the window stays blank</h3>
      <p>
        {sitio.nombre} needs Microsoft’s WebView2 component. It comes with Windows 11 and almost always with Windows 10. If
        it’s missing, install the “Evergreen Runtime” from the{' '}
        <a href="https://developer.microsoft.com/microsoft-edge/webview2/" rel="noopener">
          Microsoft WebView2 page
        </a>{' '}
        and open the app again.
      </p>

      <h3>I can’t import or export videos</h3>
      <p>
        FFmpeg is needed to read and write video, and the installer already includes it. If it is missing (for example,
        because you installed an earlier version without it), download the installer from{' '}
        <Link href={ruta('en', '/descargar')}>Download</Link> and run it over the one you have: your projects are not
        touched.
      </p>

      <h3>Automatic subtitles won’t start</h3>
      <p>
        The first time, the speech model (148 MB) has to be downloaded, so you need an internet connection. After that
        they work offline. If the download is interrupted, request it again.
      </p>

      <h3>The agent doesn’t respond or gives a key error</h3>
      <p>
        The Agent screen (“Agente”) uses your own AI provider key. Check that the key was copied correctly, that your
        account with that provider has credit, and that the model you chose is still available. You can delete the key
        (the “Borrar clave” button) and paste it again in the agent settings.
      </p>

      <h3>I lost changes to a project</h3>
      <p>
        The app saves automatically while you work. Choose how often in Settings («Configuración»), with the “Auto-save”
        setting («Guardar solo»). Projects are in Documents\Prime Cut Pro.
      </p>

      <h2>How to report a bug</h2>
      <p>
        The fastest way: in the app, open Settings → General and click “Save report”. It saves a file with your computer, the
        versions, FFmpeg, the graphics card and the latest errors (never your projects or your file names), copies it and
        opens its folder. Paste it into your message or attach the file.
      </p>
      <p>
        Write to us at <a href={correo}>{sitio.correo}</a>. To get it fixed sooner, tell us:
      </p>
      <ul>
        <li>The version of {sitio.nombre} and of Windows you use (the report already has them).</li>
        <li>What you did, what you expected to happen and what happened.</li>
        <li>A screenshot or a short video of the screen, if you can.</li>
        <li>If the bug is with a specific project and you don’t mind sharing it, the .primecut file.</li>
      </ul>
      <p>
        Support is free and we handle requests in the order they arrive. What you send us is used only to help you, as
        explained in the <Link href={ruta('en', '/privacidad')}>privacy policy</Link>.
      </p>

      <h2 id="denunciar-ia">Report content created by the AI</h2>
      <p>
        If an AI feature of {sitio.nombre}, such as the Agent screen, creates something offensive, harmful, illegal or
        inappropriate, let us know at <a href={denuncia}>{sitio.correo}</a>. In the app, the “Report content” button below
        each agent reply opens this page. Tell us:
      </p>
      <ul>
        <li>What you asked for and what it created (a screenshot helps; don’t send private data).</li>
        <li>The AI provider and model you were using.</li>
        <li>Why you find it inappropriate.</li>
      </ul>
      <p>
        We review every report and, depending on the case, change the agent’s instructions, stop offering a model or notify
        its provider. Nothing is sent by itself: the report goes out from your own email.
      </p>

      <h2>Requirements</h2>
      <ul>
        <li>Windows 10 and 11, 64-bit.</li>
        <li>WebView2 (comes with Windows 11 and almost always with Windows 10).</li>
        <li>FFmpeg, which is already included in the installer.</li>
      </ul>
    </PaginaTexto>
  )
}
