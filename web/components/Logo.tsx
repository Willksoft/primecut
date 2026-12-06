import { TRAZO_LOGO, VISTA_LOGO } from '@/lib/logo'

export function Logo(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox={`0 0 ${VISTA_LOGO.ancho} ${VISTA_LOGO.alto}`} aria-hidden="true" {...props}>
      <path
        fill="currentColor"
        d={TRAZO_LOGO}
      />
    </svg>
  )
}

export function Windows(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path fill="currentColor" d="M3 5.1 10.4 4v7.3H3V5.1Zm8.4-1.2L21 2.5v8.8h-9.6V3.9ZM3 12.7h7.4V20L3 18.9v-6.2Zm8.4 0H21v8.8l-9.6-1.4v-7.4Z" />
    </svg>
  )
}
