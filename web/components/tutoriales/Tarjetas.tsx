import Image from 'next/image'
import Link from 'next/link'
import type { Idioma } from '@/lib/i18n'
import { ruta } from '@/lib/rutas'
import { minutos, type Tutorial } from '@/lib/tutoriales'

/** La lista de tutoriales: portada, duración, título y para qué sirve. */
export function TarjetasTutoriales({ lang, lista }: { lang: Idioma; lista: Tutorial[] }) {
  return (
    <ul className="tutoriales">
      {lista.map((t) => (
        <li key={t.slug}>
          <Link href={ruta(lang, `/tutoriales/${t.slug}`)} className="tutoriales__tarjeta">
            <span className="tutoriales__portada">
              <Image src={t.portada} alt="" width={1600} height={900} sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 380px" />
              <span className="tutoriales__duracion">{minutos(t.duracion)}</span>
            </span>
            <span className="tutoriales__titulo">{t.titulo[lang]}</span>
            <span className="tutoriales__texto">{t.descripcion[lang]}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
