import type { Metadata } from 'next'
import Link from 'next/link'
import { PaginaTexto } from '@/components/PaginaTexto'
import { sitio } from '@/lib/sitio'

export const metadatos: Metadata = {
  title: 'Política de privacidad',
  description: `Qué datos usa ${sitio.nombre}: ninguno sale de tu equipo sin que lo pidas. Sin cuenta obligatoria y sin telemetría. Qué se guarda, cuándo se conecta a internet y cómo borrarlo.`,
}

const correo = `mailto:${sitio.correo}`

export default function Privacidad() {
  return (
    <PaginaTexto
      lang="es"
      titulo="Política de privacidad"
      miga="Privacidad"
      ruta="/privacidad"
      entrada={`${sitio.nombre} es una aplicación de motion graphics que funciona en tu equipo. No necesita cuenta, no envía datos de uso y solo sube lo que tú decides compartir, a tu propio Google Drive. Aquí está, con detalle, qué guarda y cuándo se conecta a internet.`}
      actualizado="26 de diciembre de 2026"
    >
      <h2>Quién es el responsable</h2>
      <p>
        {sitio.nombre} lo publica {sitio.titular}. Para cualquier pregunta sobre esta política o sobre tus datos, escribe a{' '}
        <a href={correo}>{sitio.correo}</a>.
      </p>

      <h2>Lo que no recogemos</h2>
      <ul>
        <li>No hace falta cuenta: no te pedimos nombre, correo ni teléfono para usar la aplicación. Entrar con Google es opcional y solo sirve para compartir.</li>
        <li>No recogemos datos de uso, estadísticas ni informes de fallos. La aplicación no lleva analítica ni telemetría.</li>
        <li>Tus videos, fotos, audios y proyectos no se suben a ningún servidor nuestro. No tenemos servidores que los reciban.</li>
        <li>No vendemos ni compartimos datos personales, porque no los recibimos.</li>
      </ul>

      <h2>Lo que se guarda en tu equipo</h2>
      <p>Todo lo que la aplicación guarda se queda en tu equipo, en tu usuario de Windows:</p>
      <div className="tabla">
        <table>
          <thead>
            <tr>
              <th scope="col">Qué</th>
              <th scope="col">Dónde</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Proyectos, sonidos, letras propias y el trabajo del agente</td>
              <td>Documentos\Prime Cut Pro</td>
            </tr>
            <tr>
              <td>Videos exportados (por defecto)</td>
              <td>Vídeos, o la carpeta que elijas al exportar</td>
            </tr>
            <tr>
              <td>Vistas previas y formas de onda (como mucho 2 GB), preferencias, conversaciones con el agente y modelo de subtítulos</td>
              <td>%LOCALAPPDATA%\Prime Cut Pro</td>
            </tr>
            <tr>
              <td>Proveedor, modelo y clave de la IA que elijas</td>
              <td>%LOCALAPPDATA%\Prime Cut Pro\agente.json, con la clave cifrada por Windows para tu usuario</td>
            </tr>
            <tr>
              <td>Espacios y sus proyectos</td>
              <td>Documentos\Prime Cut Pro\Tableros</td>
            </tr>
            <tr>
              <td>Tu cuenta de Google, si entras: nombre, correo, foto y el permiso para tu Drive</td>
              <td>%LOCALAPPDATA%\Prime Cut Pro\google.json, con el permiso cifrado por Windows para tu usuario</td>
            </tr>
            <tr>
              <td>Archivos temporales al exportar, grabar o transcribir</td>
              <td>La carpeta temporal de Windows</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>Cuándo se conecta a internet</h2>
      <p>
        La aplicación solo se conecta en estos casos. Tus archivos solo salen del equipo si los compartes tú:
      </p>
      <ul>
        <li>
          <strong>Aviso de versiones nuevas.</strong> Una vez al día como mucho, la copia descargada de esta web lee
          primecutpro.app/version.json para saber si hay una versión nueva. Solo envía el número de la versión que
          tienes instalada. Si la hay, la baja de GitHub (github.com), salvo con una conexión de uso medido, y la instala al
          cerrarse. En Configuración → General, «Actualizar sola» apaga esa descarga y «Avisar de versiones nuevas» apaga
          también la consulta; ahí mismo «Buscar ahora» mira cuando tú quieras. La copia de la Microsoft Store no pregunta: la actualiza la tienda.
        </li>
        <li>
          <strong>Letras del catálogo.</strong> Al abrir el selector de letras, o al usar o exportar una letra del catálogo,
          se descargan de Fontsource (api.fontsource.org y cdn.jsdelivr.net). Solo se pide el nombre de la letra.
        </li>
        <li>
          <strong>Mapas.</strong> La primera vez que una pieza usa un mapa, se descarga el contorno de los países de
          cdn.jsdelivr.net.
        </li>
        <li>
          <strong>Subtítulos automáticos.</strong> Si lo pides, se descarga una vez el modelo de voz (148 MB) de
          huggingface.co. La transcripción se hace después en tu equipo, sin conexión.
        </li>
        <li>
          <strong>Componente de los agentes.</strong> Si en Configuración pides instalar Node.js para los agentes, se descarga
          de nodejs.org.
        </li>
        <li>
          <strong>La pantalla Agente.</strong> Solo si la usas, como se explica en el apartado siguiente.
        </li>
        <li>
          <strong>Google Drive.</strong> Solo si entras con Google para compartir, como se explica en «Compartir por Google
          Drive».
        </li>
        <li>
          <strong>Búsquedas de una IA.</strong> Si una IA conectada (la pantalla Agente u otra de tu equipo) necesita
          documentarse, puede buscar en internet con DuckDuckGo y leer páginas o traer fotos y referencias. La búsqueda y
          las páginas solo reciben las palabras que la IA busca y la dirección que lee, no tus archivos.
        </li>
      </ul>
      <p>
        Cada una de esas descargas es una petición normal de internet: el servicio que responde ve tu dirección IP, como con
        cualquier página web.
      </p>

      <h2>La pantalla Agente y los proveedores de IA</h2>
      <p>
        La pantalla Agente es opcional. Para usarla eliges un proveedor de IA (Anthropic, OpenAI, Google, DeepSeek,
        OpenRouter, Groq, Mistral, xAI u OpenCode) y pegas tu propia clave. La aplicación habla directamente con ese
        proveedor desde tu equipo; nosotros no vemos nada de lo que pasa entre los dos.
      </p>
      <p>Mientras el agente trabaja, el proveedor que elegiste recibe:</p>
      <ul>
        <li>Lo que escribes en la conversación y lo que se dijo antes en ella.</li>
        <li>Los cuadros del video que monta, para que la IA pueda mirarlos y revisarlos.</li>
        <li>
          Los nombres y rutas de los archivos que le pasas. Las rutas de Windows suelen llevar el nombre de tu usuario.
        </li>
      </ul>
      <p>
        Lo que el proveedor haga con eso depende de su propia política de privacidad y de los términos de tu cuenta con él.
        Tu clave se guarda cifrada con la protección de datos de Windows, solo se envía a ese proveedor y la puedes borrar
        desde los ajustes del agente.
      </p>

      <h2>Compartir por Google Drive</h2>
      <p>
        Compartir es opcional. Si quieres trabajar con otras personas o enviar un video a un cliente, entras con tu cuenta
        de Google en tu navegador. La aplicación habla directamente con Google desde tu equipo; nosotros no recibimos ni tus
        archivos ni los datos de tu cuenta.
      </p>
      <ul>
        <li>
          <strong>Qué pide.</strong> El permiso para los archivos de Google Drive que la propia aplicación crea o que tú
          eliges. No puede ver el resto de tu Drive.
        </li>
        <li>
          <strong>Qué usa.</strong> Tu nombre, tu correo y tu foto, para que tu equipo sepa quién es quién; los archivos que
          compartes, y los comentarios que dejan en ellos.
        </li>
        <li>
          <strong>Qué se sube.</strong> Los espacios, los proyectos con sus videos, fotos y sonidos, y los videos que envías a
          un cliente: solo los que compartes, a una carpeta de tu Google Drive.
        </li>
        <li>
          <strong>Quién lo ve.</strong> Las personas a las que invitas, que también ven tu nombre, tu correo y tus cambios. Un
          video enviado a un cliente lo puede ver y comentar cualquiera que tenga su enlace.
        </li>
        <li>
          <strong>Cómo quitarlo.</strong> «Salir de la cuenta» borra el permiso de tu equipo y lo retira en Google. También puedes
          quitarlo en <a href="https://myaccount.google.com/connections">tu cuenta de Google</a>. Lo que subiste sigue en tu Drive
          hasta que lo borres.
        </li>
      </ul>
      <p>
        El uso que hace {sitio.nombre} de la información recibida de las API de Google cumple la{' '}
        <a href="https://developers.google.com/terms/api-services-user-data-policy">Política de Datos de Usuario de los Servicios de API de Google</a>, incluidos los requisitos de Uso
        Limitado. No se usa para publicidad, no se vende y no se usa para entrenar modelos de IA.
      </p>

      <h2>Otras IA de tu equipo</h2>
      <p>
        Prime Cut Pro puede dejar que una IA que ya tengas instalada (Claude Code, Codex, Gemini u otras) maneje la ventana.
        Esa conexión es local, solo entre programas de tu mismo usuario de Windows, y no pasa por internet. Si la activas,
        esa IA puede ver la ventana, hacer clic y cambiar el proyecto abierto; lo que haga con esa información depende de
        esa IA y de su proveedor. El permiso se apaga en Configuración → Agentes, con el ajuste «Permitir que una IA use
        esta aplicación».
      </p>

      <h2>Micrófono</h2>
      <p>
        La aplicación solo usa el micrófono cuando grabas una voz en off. La grabación se guarda en tu equipo como un
        archivo más del proyecto y no se envía a ningún sitio.
      </p>

      <h2>Esta web</h2>
      <p>
        La web está alojada en Cloudflare. Como cualquier servidor, registra datos técnicos de cada visita, como la dirección
        IP y el navegador, para servir la página y protegerla de abusos.
      </p>
      <p>
        Para saber qué páginas se ven, desde dónde se llega y cuánto tardan en cargar usamos Cloudflare Web Analytics, sin
        cookies, y Google Analytics. Google Analytics recibe la página que ves, el tipo de dispositivo y tu zona aproximada, y
        guarda cookies en tu navegador (las que empiezan por _ga) para distinguir una visita de otra. No las usamos para
        anuncios. En el Espacio Económico Europeo, Reino Unido y Suiza no se guardan. Puedes borrarlas o bloquearlas en tu
        navegador, o instalar el{' '}
        <a href="https://tools.google.com/dlpage/gaoptout?hl=es">complemento de Google para no participar</a>.
      </p>
      <p>
        Si nos escribes, usamos tu correo y lo que nos cuentes solo para responderte y ayudarte. Lo borramos cuando nos lo
        pidas.
      </p>

      <h2>Niños</h2>
      <p>
        {sitio.nombre} no está dirigido a menores de 13 años y no recogemos a sabiendas datos de ellos. Como no
        recibimos datos personales de la aplicación, no tenemos datos de nadie que guardar ni borrar.
      </p>

      <h2>Cómo borrar tus datos</h2>
      <p>
        Como todo está en tu equipo y, si compartes, en tu Google Drive, tú decides. Al desinstalar desde Aplicaciones, en la configuración de Windows, se
        quita el programa pero se conservan tus proyectos y ajustes, para que no pierdas tu trabajo. Para borrarlo todo,
        elimina también las carpetas Documentos\Prime Cut Pro y %LOCALAPPDATA%\Prime Cut Pro.
      </p>
      <p>
        Si en algún momento nos escribiste y quieres que borremos esos correos, o quieres ejercer cualquier derecho sobre tus
        datos según las leyes de tu país, escríbenos a <a href={correo}>{sitio.correo}</a>.
      </p>

      <h2>Cambios en esta política</h2>
      <p>
        Si la aplicación cambia lo que hace con tus datos, actualizaremos esta página y la fecha de arriba antes de publicar
        esa versión. Los cambios de cada versión están en <Link href="/novedades">Novedades</Link>.
      </p>
    </PaginaTexto>
  )
}
