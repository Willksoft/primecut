import Vista, { metadatos } from '@/vistas/Documentacion'

export const metadata = metadatos('en')

export default function Pagina() {
  return <Vista lang="en" />
}
