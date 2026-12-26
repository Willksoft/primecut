import type { Metadata } from 'next'
import Link from 'next/link'
import { PaginaTexto } from '@/components/PaginaTexto'
import { ruta } from '@/lib/rutas'
import { sitio } from '@/lib/sitio'

export const metadatos: Metadata = {
  title: 'Terms of use',
  description: `The conditions for using ${sitio.nombre}: MIT open-source license, your videos are yours, use of the included pieces and templates, third-party AI services and liability.`,
}

const correo = `mailto:${sitio.correo}`

export default function Terms() {
  return (
    <PaginaTexto
      lang="en"
      titulo="Terms of use"
      miga="Terms"
      ruta="/terminos"
      entrada={`These terms apply when you download, install or use ${sitio.nombre}, from this website or from the Microsoft Store. If you don’t agree with them, don’t use the app.`}
      actualizado="December 8, 2026"
    >
      <h2>Who publishes it</h2>
      <p>
        {sitio.nombre} is an app by {sitio.titular}. You can write to us at <a href={correo}>{sitio.correo}</a>.
      </p>

      <h2>The license</h2>
      <p>
        {sitio.nombre} is free and open source, under the <strong>MIT license</strong>: you can use, copy, modify and
        distribute it, including for commercial purposes, as long as you keep the copyright and license notice. The code
        is on <a href={sitio.repositorio}>GitHub</a>.
      </p>
      <p>The following are not covered by that license:</p>
      <ul>
        <li>
          Third-party material that comes with the app (several sounds, the audio of some ready-made projects, and sample
          media): you can use it inside your videos, but not distribute it on its own. The list is in the{' '}
          <a href={sitio.avisosTerceros}>third-party notices</a>.
        </li>
        <li>
          The name “{sitio.nombre}”, its logo and its icon, which are our trademark: a modified copy must use a different
          name and logo, and can’t pass itself off as the official one.
        </li>
      </ul>
      <p>And in no case may you use it for anything illegal or to harm other people.</p>
      <p>
        If you get {sitio.nombre} from the Microsoft Store, the store’s terms also apply. Microsoft is not responsible for
        the app or its support: for that, write to us.
      </p>

      <h2>Your videos are yours</h2>
      <p>
        What you create with {sitio.nombre} belongs to you, and you can use it however you like, including for commercial
        purposes. Your files stay on your computer; we don’t receive them and we acquire no rights over them.
      </p>
      <p>
        You are responsible for having permission to use whatever you put in your videos: recordings, photos, music, logos
        and any people who appear. Don’t use the app to infringe copyright or trademark rights, or to impersonate someone
        else.
      </p>

      <h2>Included pieces, templates, sounds and fonts</h2>
      <p>
        You can use the pieces, templates, effects, sounds and fonts that come with the app inside the videos you make.
        The pieces, templates and effects are part of the open-source code (MIT), and the fonts have their own free
        license (OFL or Apache, depending on the font). Third-party sounds are not: don’t take them out of the app to sell
        or distribute them on their own, such as in asset packs or in another program.
      </p>
      <p>
        Some templates imitate the style of well-known ads and include sample text or logos from other brands. They are
        there for you to replace with your own: the brands belong to their owners, and you don’t get permission to use
        them just because they appear in a template.
      </p>

      <h2>Third-party software</h2>
      <p>
        {sitio.nombre} uses programs made by others, under their own licenses: FFmpeg to read and write video, Node.js for
        the agents, Microsoft WebView2 for the interface, and open-source models for subtitles and for removing
        backgrounds. Each component is governed by its own license.
      </p>

      <h2>AI services</h2>
      <p>
        The Agent screen (“Agente”) uses the AI provider you choose, with your own key. Your relationship with that
        provider (what it charges you, what it lets you generate and what it does with your data) is governed by its
        terms, not these. We are not responsible for what it charges, for whether its service is available, or for what
        the AI generates.
      </p>
      <p>
        What an agent builds may contain mistakes. Review the result before publishing it, just like any of your own work.
      </p>

      <h2>Updates</h2>
      <p>
        We may release new versions that add, change or remove features. From 1.10.0 on, the copy downloaded from this
        website downloads the new version by itself and installs it when you close the app; if you turn off “Update by
        itself” («Actualizar sola») in Settings → General, it only tells you and installs it when you click “Update”
        («Actualizar»), as earlier versions do. In the Microsoft Store, updates follow the store’s settings. The
        changes in each version are listed in <Link href={ruta('en', '/novedades')}>What’s new</Link>.
      </p>

      <h2>No warranty</h2>
      <p>
        {sitio.nombre} is provided free of charge and “as is,” without warranties of any kind, express or implied,
        including that it is fit for a particular purpose or that it will work without errors or interruptions. Keep
        backups of your projects and important files.
      </p>

      <h2>Limitation of liability</h2>
      <p>
        To the extent permitted by law, {sitio.titular} is not liable for indirect damages, for loss of data, work, profits
        or revenue, or for any other damage arising from use of the app or from being unable to use it, even if we had been
        warned it could happen. If any law doesn’t allow this limit, our liability will not exceed what you paid for the
        app, which is nothing.
      </p>

      <h2>Termination</h2>
      <p>
        You can stop using the app whenever you like by uninstalling it. What you have already created with it remains
        yours.
      </p>

      <h2>Governing law</h2>
      <p>
        These terms are governed by the laws of the United States of America. Nothing written here takes away the rights
        that the law of your country gives you as a consumer.
      </p>

      <h2>Changes to these terms</h2>
      <p>
        If we change these terms, we will publish the new version on this page with its date. Continuing to use the app
        after a change means you accept it. What we do with your data is described in the{' '}
        <Link href={ruta('en', '/privacidad')}>privacy policy</Link>.
      </p>
    </PaginaTexto>
  )
}
