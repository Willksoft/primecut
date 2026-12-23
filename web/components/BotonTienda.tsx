import type { Idioma } from '@/lib/i18n'
import { sitio } from '@/lib/sitio'
import { portada } from '@/lib/textos/portada'

/** La bolsa de la tienda: un asa y las cuatro ventanas. */
const Bolsa = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" d="M8.4 7V5.6A2.6 2.6 0 0 1 11 3h2a2.6 2.6 0 0 1 2.6 2.6V7" />
    <path fill="currentColor" d="M4.6 7h14.8A1.6 1.6 0 0 1 21 8.6v8.9a3.5 3.5 0 0 1-3.5 3.5h-11A3.5 3.5 0 0 1 3 17.5V8.6A1.6 1.6 0 0 1 4.6 7Z" />
    <path fill="#f35325" d="M7.9 9.7h3.7v3.7H7.9z" />
    <path fill="#81bc06" d="M12.4 9.7h3.7v3.7h-3.7z" />
    <path fill="#05a6f0" d="M7.9 14.2h3.7v3.7H7.9z" />
    <path fill="#ffba08" d="M12.4 14.2h3.7v3.7h-3.7z" />
  </svg>
)

/** Botón a la ficha de la Microsoft Store: va al lado de «Descargar», igual de grande. */
export function BotonTienda({ lang, ancho = false }: { lang: Idioma; ancho?: boolean }) {
  const x = portada[lang].botonDescarga
  return (
    <a className={ancho ? 'boton boton--blanco boton-tienda boton--ancho' : 'boton boton--blanco boton-tienda'} href={sitio.tienda} target="_blank" rel="noopener">
      <Bolsa />
      <span>
        <small>{x.tiendaAntes}</small> {x.tienda}
      </span>
    </a>
  )
}
