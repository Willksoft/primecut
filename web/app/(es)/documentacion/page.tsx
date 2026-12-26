import Vista, { metadatos } from '@/vistas/Documentacion'

export const metadata = metadatos('es')

export default function Pagina() {
  return <Vista lang="es" />
}
