import type { Viewport } from 'next'
import { Marco, metadatosSitio } from '@/vistas/Marco'

export const metadata = metadatosSitio('es')
export const viewport: Viewport = { themeColor: '#000000', colorScheme: 'dark' }

export default function Diseno({ children }: { children: React.ReactNode }) {
  return <Marco lang="es">{children}</Marco>
}
