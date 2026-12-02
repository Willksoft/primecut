/**
 * Recreación del video de referencia DeOxEFsItr5 (videos-instagram/DeOxEFsItr5.mp4): anuncio de una herramienta que
 * sigue qué contenido trae clientes: avisos verdes, dos clips, panel con ingresos y fuentes, flujo de datos, contactos,
 * recorrido de cada contacto, embudo de cifras, espacios de trabajo y cierre. Marca genérica («Beat») en lugar de la
 * original, contactos con nombres inventados y sin logotipos de redes. Su audio es el del original (aparte, en
 * Documentos\Prime Cut Pro\Sonidos\Audio original).
 */
import data from './DeOxEFsItr5.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-DeOxEFsItr5',
  name: 'Seguimiento de contenido',
  note: '16:9, 52 s: avisos de clientes, «But which video actually sent them?», panel de ingresos y fuentes, flujo de datos, contactos, recorrido de cada uno, embudo de cifras y cierre «Start your Free trial.»; marca genérica («Beat»), nombres inventados e iconos genéricos en lugar de los logotipos de redes; con su audio original',
  poster: 11.5,
  original: 'Seguimiento de contenido',
})
