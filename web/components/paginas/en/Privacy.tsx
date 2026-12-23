import type { Metadata } from 'next'
import Link from 'next/link'
import { PaginaTexto } from '@/components/PaginaTexto'
import { ruta } from '@/lib/rutas'
import { sitio } from '@/lib/sitio'

export const metadatos: Metadata = {
  title: 'Privacy policy',
  description: `What data ${sitio.nombre} uses: none of it leaves your computer unless you ask. No account, no cloud and no telemetry. What gets saved, when it connects to the internet and how to delete it.`,
}

const correo = `mailto:${sitio.correo}`

export default function Privacy() {
  return (
    <PaginaTexto
      lang="en"
      titulo="Privacy policy"
      miga="Privacy"
      ruta="/privacidad"
      entrada={`${sitio.nombre} is a motion graphics app that runs on your computer. It has no accounts, doesn't upload your files and doesn't send usage data. Here is exactly what it saves and when it connects to the internet.`}
      actualizado="December 8, 2026"
    >
      <h2>Who is responsible</h2>
      <p>
        {sitio.nombre} is published by {sitio.titular}. For any question about this policy or your data, write to{' '}
        <a href={correo}>{sitio.correo}</a>.
      </p>

      <h2>What we don’t collect</h2>
      <ul>
        <li>There are no accounts or sign-in: we don’t ask for your name, email or phone number to use the app.</li>
        <li>We don’t collect usage data, statistics or crash reports. The app has no analytics or telemetry.</li>
        <li>Your videos, photos, audio and projects are never uploaded to any server of ours. We have no servers to receive them.</li>
        <li>We don’t sell or share personal data, because we don’t receive any.</li>
      </ul>

      <h2>What is saved on your computer</h2>
      <p>Everything the app saves stays on your computer, under your Windows user account:</p>
      <div className="tabla">
        <table>
          <thead>
            <tr>
              <th scope="col">What</th>
              <th scope="col">Where</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Projects, sounds, your own fonts and the agent’s work</td>
              <td>Documents\Prime Cut Pro</td>
            </tr>
            <tr>
              <td>Exported videos (by default)</td>
              <td>Videos, or the folder you choose when exporting</td>
            </tr>
            <tr>
              <td>Previews and waveforms (2 GB at most), preferences, conversations with the agent and the subtitle model</td>
              <td>%LOCALAPPDATA%\Prime Cut Pro</td>
            </tr>
            <tr>
              <td>Provider, model and key of the AI you choose</td>
              <td>%LOCALAPPDATA%\Prime Cut Pro\agente.json, with the key encrypted by Windows for your user account</td>
            </tr>
            <tr>
              <td>Temporary files while exporting, recording or transcribing</td>
              <td>The Windows temporary folder</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>When it connects to the internet</h2>
      <p>
        The app connects only in these cases, and it never sends your files:
      </p>
      <ul>
        <li>
          <strong>New version notice.</strong> At most once a day, the copy downloaded from this website reads
          primecutpro.app/version.json to find out whether there is a new version. It only sends the number of the
          version you have installed. If there is one, it downloads it from GitHub (github.com), except on a metered
          connection, and installs it when you close the app. In Settings → General («Configuración → General»), “Update by
          itself” («Actualizar sola») turns off that download and “Notify me of new versions” («Avisar de versiones
          nuevas») turns off the check too; “Check now” («Buscar ahora») in the same place checks whenever you want. The Microsoft Store copy doesn’t check: the store updates it.
        </li>
        <li>
          <strong>Catalog fonts.</strong> When you open the font picker, or use or export a catalog font, the fonts are
          downloaded from Fontsource (api.fontsource.org and cdn.jsdelivr.net). Only the font name is requested.
        </li>
        <li>
          <strong>Maps.</strong> The first time a piece uses a map, the outline of the countries is downloaded from
          cdn.jsdelivr.net.
        </li>
        <li>
          <strong>Automatic subtitles.</strong> If you ask for them, the speech model (148 MB) is downloaded once from
          huggingface.co. Transcription then happens on your computer, offline.
        </li>
        <li>
          <strong>Agent component.</strong> If you ask to install Node.js for the agents in Settings («Configuración»), it
          is downloaded from nodejs.org.
        </li>
        <li>
          <strong>The Agent screen.</strong> Only if you use it, as explained in the next section.
        </li>
        <li>
          <strong>Searches by an AI.</strong> If a connected AI (the Agent screen or another one on your computer) needs to
          look something up, it can search the internet with DuckDuckGo and read pages or bring in photos and references.
          The search engine and those pages only receive the words the AI searches for and the address it reads, not your
          files.
        </li>
      </ul>
      <p>
        Each of those downloads is an ordinary internet request: the service that answers sees your IP address, as with any
        web page.
      </p>

      <h2>The Agent screen and AI providers</h2>
      <p>
        The Agent screen (“Agente”) is optional. To use it you choose an AI provider (Anthropic, OpenAI, Google, DeepSeek,
        OpenRouter, Groq, Mistral, xAI or OpenCode) and paste your own key. The app talks directly to that provider from
        your computer; we don’t see anything that passes between the two.
      </p>
      <p>While the agent works, the provider you chose receives:</p>
      <ul>
        <li>What you type in the conversation and what was said earlier in it.</li>
        <li>The frames of the video it builds, so the AI can look at them and check them.</li>
        <li>
          The names and paths of the files you give it. Windows paths often include your user name.
        </li>
      </ul>
      <p>
        What the provider does with that depends on its own privacy policy and the terms of your account with it. Your key
        is stored encrypted with Windows data protection, is sent only to that provider, and you can delete it from the
        agent settings.
      </p>

      <h2>Other AIs on your computer</h2>
      <p>
        Prime Cut Pro can let an AI you already have installed (Claude Code, Codex, Gemini or others) control the window.
        That connection is local, only between programs under your same Windows user account, and doesn’t go over the
        internet. If you turn it on, that AI can see the window, click and change the open project; what it does with that
        information depends on that AI and its provider. You can turn the permission off in Settings → Agents
        («Configuración → Agentes»), with the “Allow an AI to use this app” setting («Permitir que una IA use esta
        aplicación»).
      </p>

      <h2>Microphone</h2>
      <p>
        The app uses the microphone only when you record a voice-over. The recording is saved on your computer as just
        another file in the project and isn’t sent anywhere.
      </p>

      <h2>This website</h2>
      <p>
        The website is hosted on Vercel. To measure visits and page speed we use Vercel Web Analytics and Speed Insights,
        which count page views in aggregate, without cookies and without identifying you. Like any server, Vercel logs
        technical data about each visit, such as the IP address and browser, to serve the page and protect it from abuse.
      </p>
      <p>
        If you write to us, we use your email and whatever you tell us only to reply and help you. We delete it when you
        ask us to.
      </p>

      <h2>Children</h2>
      <p>
        {sitio.nombre} is not directed to children under 13 and we don’t knowingly collect data from them. Since the app
        doesn’t collect personal data, we have no one’s data to keep or delete.
      </p>

      <h2>How to delete your data</h2>
      <p>
        Since everything is on your computer, you decide. Uninstalling from Apps in Windows settings removes the program
        but keeps your projects and settings, so you don’t lose your work. To delete everything, also remove the
        Documents\Prime Cut Pro and %LOCALAPPDATA%\Prime Cut Pro folders.
      </p>
      <p>
        If you have ever written to us and want us to delete those emails, or you want to exercise any right over your data
        under the laws of your country, write to us at <a href={correo}>{sitio.correo}</a>.
      </p>

      <h2>Changes to this policy</h2>
      <p>
        If the app changes what it does with your data, we will update this page and the date above before releasing that
        version. The changes in each version are listed in <Link href={ruta('en', '/novedades')}>What’s new</Link>.
      </p>
    </PaginaTexto>
  )
}
