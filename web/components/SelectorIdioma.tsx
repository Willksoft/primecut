'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { COOKIE_IDIOMA, type Idioma } from '@/lib/i18n'
import { internaDesdeIngles, ruta } from '@/lib/rutas'
import { comun } from '@/lib/textos/comun'

/** La misma página en el otro idioma. Al pulsarlo se recuerda la elección, que manda sobre el idioma del navegador. */
export function SelectorIdioma({ lang, className }: { lang: Idioma; className?: string }) {
  const camino = usePathname()
  const otro: Idioma = lang === 'es' ? 'en' : 'es'
  // Al generar la página en el servidor, la ruta llega con la carpeta del idioma (/es/descargar); en el navegador, sin ella.
  const sinIdioma = camino.replace(/^\/(es|en)(?=\/|$)/, '') || '/'
  const interna = lang === 'en' ? internaDesdeIngles(sinIdioma) : sinIdioma
  const destino = ruta(otro, interna)
  const t = comun[lang]
  return (
    <Link
      className={className ?? 'selector-idioma'}
      href={destino}
      hrefLang={otro}
      lang={otro}
      title={t.otroIdiomaTitulo}
      prefetch={false}
      onClick={() => {
        document.cookie = `${COOKIE_IDIOMA}=${otro}; path=/; max-age=31536000; samesite=lax`
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16">
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-9-9h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"
        />
      </svg>
      {t.otroIdioma}
    </Link>
  )
}
