/** El logo (assets/logo.svg) en blanco sobre su ficha negra, como el icono de la aplicación. */
export function Logo({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 260 260" aria-hidden>
      <rect x="3" y="3" width="254" height="254" rx="56" fill="#000" stroke="#fff" strokeOpacity="0.16" strokeWidth="6" />
      {/* El dibujo, al 66 % y centrado. */}
      <g transform="translate(51.6 44.2) scale(0.66)" fill="#fff">
        <path d="M 107.00 89.01 L 107.00 34.00 A 13.00 13.00 0 0 1 126.50 22.74 L 200.64 65.55 A 31.00 31.00 0 0 1 216.14 92.39 L 216.14 178.00 A 13.00 13.00 0 0 1 196.64 189.26 L 49.86 104.52 L 49.86 167.61 A 5.00 5.00 0 0 0 52.36 171.94 L 107.00 203.48 L 107.00 155.98 L 133.00 170.99 L 133.00 226.00 A 13.00 13.00 0 0 1 113.50 237.26 L 39.36 194.45 A 31.00 31.00 0 0 1 23.86 167.61 L 23.86 82.00 A 13.00 13.00 0 0 1 43.36 70.74 L 190.14 155.48 L 190.14 92.39 A 5.00 5.00 0 0 0 187.64 88.06 L 133.00 56.52 L 133.00 104.02 Z" />
      </g>
    </svg>
  )
}
