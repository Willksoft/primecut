import type { Metadata } from 'next'
import Link from 'next/link'
import { PaginaTexto } from '@/components/PaginaTexto'
import { sitio } from '@/lib/sitio'

export const metadatos: Metadata = {
  title: 'Términos de uso',
  description: `Las condiciones para usar ${sitio.nombre}: licencia MIT de código abierto, tus videos son tuyos, uso de las piezas y plantillas, servicios de IA de terceros y responsabilidad.`,
}

const correo = `mailto:${sitio.correo}`

export default function Terminos() {
  return (
    <PaginaTexto
      lang="es"
      titulo="Términos de uso"
      miga="Términos"
      ruta="/terminos"
      entrada={`Estas condiciones se aplican cuando descargas, instalas o usas ${sitio.nombre}, desde esta web o desde la Microsoft Store. Si no estás de acuerdo con ellas, no uses la aplicación.`}
      actualizado="8 de diciembre de 2026"
    >
      <h2>Quién la publica</h2>
      <p>
        {sitio.nombre} es una aplicación de {sitio.titular}. Puedes escribirnos a <a href={correo}>{sitio.correo}</a>.
      </p>

      <h2>La licencia</h2>
      <p>
        {sitio.nombre} es gratis y de código abierto, con <strong>licencia MIT</strong>: puedes usarla, copiarla, cambiarla y
        repartirla, también con fines comerciales, siempre que mantengas el aviso de derechos de autor y de licencia. El
        código está en <a href={sitio.repositorio}>GitHub</a>.
      </p>
      <p>Quedan fuera de esa licencia:</p>
      <ul>
        <li>
          El material de terceros que acompaña a la aplicación (varios sonidos, el audio de algunos proyectos listos y medios
          de ejemplo): lo puedes usar dentro de tus videos, pero no repartirlo suelto. La lista está en los{' '}
          <a href={sitio.avisosTerceros}>avisos de terceros</a>.
        </li>
        <li>
          El nombre «{sitio.nombre}», su logo y su isotipo, que son nuestra marca: una copia modificada tiene que llevar otro
          nombre y otro logo, y no puede hacerse pasar por la oficial.
        </li>
      </ul>
      <p>Y en ningún caso puedes usarla para algo ilegal o para hacer daño a otras personas.</p>
      <p>
        Si obtienes {sitio.nombre} en la Microsoft Store, también se aplican las condiciones de la tienda. Microsoft no es
        responsable de la aplicación ni de su soporte: para eso, escríbenos a nosotros.
      </p>

      <h2>Tus videos son tuyos</h2>
      <p>
        Lo que creas con {sitio.nombre} te pertenece, y puedes usarlo como quieras, también con fines comerciales. Tus
        archivos se quedan en tu equipo; no los recibimos ni adquirimos ningún derecho sobre ellos.
      </p>
      <p>
        Eres responsable de tener permiso para usar lo que pongas en tus videos: grabaciones, fotos, música, logotipos y
        personas que aparezcan. No uses la aplicación para infringir derechos de autor o de marca, ni para hacerte pasar por
        otra persona.
      </p>

      <h2>Piezas, plantillas, sonidos y letras incluidos</h2>
      <p>
        Puedes usar las piezas, plantillas, efectos, sonidos y letras que trae la aplicación dentro de los videos que hagas.
        Las piezas, plantillas y efectos son parte del código abierto (MIT) y las letras tienen su propia licencia libre
        (OFL o Apache, según la letra). Los sonidos de terceros, no: no los saques de la aplicación para venderlos o repartirlos sueltos, como
        paquetes de recursos o en otro programa.
      </p>
      <p>
        Algunas plantillas imitan el estilo de anuncios conocidos y traen textos o logotipos de ejemplo de otras marcas.
        Están ahí para que los cambies por los tuyos: las marcas son de sus dueños y no tienes permiso para usarlas por
        el hecho de que aparezcan en una plantilla.
      </p>

      <h2>Programas de terceros</h2>
      <p>
        {sitio.nombre} usa programas de otros, con sus propias licencias: FFmpeg para leer y escribir video, Node.js para los
        agentes, WebView2 de Microsoft para la interfaz y modelos de código abierto para los subtítulos y para quitar el
        fondo. Cada componente se rige por su propia licencia.
      </p>

      <h2>Servicios de IA</h2>
      <p>
        La pantalla Agente usa el proveedor de IA que elijas, con tu propia clave. Tu relación con ese proveedor (lo que te
        cobra, lo que permite generar y lo que hace con tus datos) se rige por sus condiciones, no por estas. No
        respondemos de lo que cobre, de que su servicio esté disponible ni de lo que la IA genere.
      </p>
      <p>
        Lo que monta un agente puede tener errores. Revisa el resultado antes de publicarlo, igual que cualquier trabajo
        tuyo.
      </p>

      <h2>Actualizaciones</h2>
      <p>
        Podemos publicar versiones nuevas que añadan, cambien o quiten funciones. Desde la 1.10.0, la copia descargada de
        esta web baja sola la versión nueva y la instala al cerrarse; si apagas «Actualizar sola» en Configuración →
        General, solo te avisa y la instala cuando pulsas «Actualizar», como hacen las versiones anteriores. En la Microsoft Store, las actualizaciones siguen los ajustes de la
        tienda. Los cambios de cada versión están en <Link href="/novedades">Novedades</Link>.
      </p>

      <h2>Sin garantía</h2>
      <p>
        {sitio.nombre} se ofrece gratis y «tal cual», sin garantías de ningún tipo, ni expresas ni implícitas, incluidas
        las de que sirva para un fin concreto, de que funcione sin errores o sin interrupciones. Guarda copias de tus
        proyectos y de tus archivos importantes.
      </p>

      <h2>Límite de responsabilidad</h2>
      <p>
        En la medida en que lo permita la ley, {sitio.titular} no responde de daños indirectos, de la pérdida de datos,
        trabajo, ganancias o ingresos, ni de ningún otro daño que venga del uso de la aplicación o de no poder usarla, aunque
        se nos hubiera avisado de que podía pasar. Si alguna ley no permite este límite, nuestra responsabilidad no pasará
        de lo que pagaste por la aplicación, que es nada.
      </p>

      <h2>Fin del permiso</h2>
      <p>
        Puedes dejar de usar la aplicación cuando quieras desinstalándola. Lo que ya hayas creado con ella sigue siendo
        tuyo.
      </p>

      <h2>Ley aplicable</h2>
      <p>
        Estas condiciones se rigen por las leyes de los Estados Unidos de América. Nada de lo aquí escrito te quita los
        derechos que te dé la ley de tu país como consumidor.
      </p>

      <h2>Cambios en estos términos</h2>
      <p>
        Si cambiamos estas condiciones, publicaremos la versión nueva en esta página con su fecha. Seguir usando la
        aplicación después de un cambio significa que lo aceptas. Lo que hacemos con tus datos está en la{' '}
        <Link href="/privacidad">política de privacidad</Link>.
      </p>
    </PaginaTexto>
  )
}
