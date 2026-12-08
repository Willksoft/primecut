import { NoEncontrada } from '@/components/NoEncontrada'

/** Dentro de app/[lang] no se sabe el idioma: la versión en español, con el enlace al inglés en la cabecera. */
export default function PaginaNoEncontrada() {
  return <NoEncontrada lang="es" />
}
