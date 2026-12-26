/** Las mascotas del agente que enseña la portada (components/Mascotas.tsx): su id en el catálogo de la aplicación y su nombre. */
import type { Idioma } from '../i18n'

type Textos = { titulo: string; texto: string; grupo: string; lista: [id: string, nombre: string][] }

const es: Textos = {
  titulo: 'Y tiene cara. La que tú quieras',
  texto: '98 mascotas que miran, botan y celebran contigo. Ponle nombre, mezcla formas, colores y atuendos, y saldrá a saludarte. Pulsa una y te acompaña por aquí.',
  grupo: 'Elige una mascota',
  lista: [
    ['prime', 'Prime'],
    ['michi', 'Michi'],
    ['ajolote', 'Ajolote'],
    ['angelito', 'Angelito'],
    ['dj', 'DJ'],
    ['unicornio', 'Unicornio'],
    ['dino', 'Dino'],
    ['director', 'Director'],
    ['llama', 'Llamita'],
    ['astronauta', 'Astronauta'],
    ['pulpo', 'Pulpo'],
    ['rey', 'Rey'],
  ],
}

const en: Textos = {
  titulo: 'And it has a face. Any face you like',
  texto: '98 pets that look around, bounce and celebrate with you. Name yours, mix shapes, colors and outfits, and it will come out to say hi. Click one and it follows you around here.',
  grupo: 'Choose a pet',
  lista: [
    ['prime', 'Prime'],
    ['michi', 'Kitty'],
    ['ajolote', 'Axolotl'],
    ['angelito', 'Little angel'],
    ['dj', 'DJ'],
    ['unicornio', 'Unicorn'],
    ['dino', 'Dino'],
    ['director', 'Director'],
    ['llama', 'Little flame'],
    ['astronauta', 'Astronaut'],
    ['pulpo', 'Octopus'],
    ['rey', 'King'],
  ],
}

export const mascotasWeb: Record<Idioma, Textos> = { es, en }
