/** Las descargas de Mac y Linux (en pruebas), con un botón por paquete. Van debajo de los instaladores de Windows. */
import { Download, Monitor } from '@/components/glifos'
import type { Idioma } from '@/lib/i18n'
import { sitio } from '@/lib/sitio'
import { paginas } from '@/lib/textos/paginas'

export function OtrosSistemas({ lang }: { lang: Idioma }) {
  const x = paginas[lang].descargar
  return (
    <div id="mac-y-linux" className="otros-sistemas">
      <div className="seccion__cabeza">
        <h3 className="titulo-seccion titulo-seccion--centro">{x.otros}</h3>
        <p className="entrada entrada--centro">{x.otrosEntrada}</p>
      </div>
      <div className="planes">
        <Paquetes
          icono={<Monitor aria-hidden="true" />}
          titulo={x.mac}
          texto={x.macTexto}
          letra={x.macLetra}
          enlaces={[
            [x.macArm, sitio.paquetes.macArm],
            [x.macIntel, sitio.paquetes.macIntel],
          ]}
        />
        <Paquetes
          icono={<Download aria-hidden="true" />}
          titulo={x.linux}
          texto={x.linuxTexto}
          letra={x.linuxLetra}
          enlaces={[
            [x.appImage, sitio.paquetes.appImage],
            [x.appImageArm, sitio.paquetes.appImageArm],
            [x.deb, sitio.paquetes.deb],
            [x.debArm, sitio.paquetes.debArm],
          ]}
        />
      </div>
    </div>
  )
}

/** Una tarjeta de Mac o de Linux: qué es, un botón por paquete y la letra pequeña. */
function Paquetes({ icono, titulo, texto, letra, enlaces }: { icono: React.ReactNode; titulo: string; texto: string; letra: string; enlaces: [string, string][] }) {
  return (
    <div className="tarjeta plan">
      <h4 className="plan__titulo">
        {icono} {titulo}
      </h4>
      <p className="plan__descripcion">{texto}</p>
      <div className="plan__paquetes">
        {enlaces.map(([nombre, url]) => (
          <a key={url} className="boton boton--fantasma boton--chico boton--ancho" href={url} download>
            {nombre}
          </a>
        ))}
      </div>
      <p className="plan__letra">{letra}</p>
    </div>
  )
}
