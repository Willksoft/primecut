/**
 * Recreación del video de referencia DeY9wycoUPA (videos-instagram/DeY9wycoUPA.mp4): el video de presentación de una
 * plataforma que conecta a la gente de una institución para investigar. Marca (el original es «researchly») cambiada
 * por «scholarly» y nombres de personas genéricos.
 */
import data from './DeY9wycoUPA.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, { id: 'ig-DeY9wycoUPA', name: 'Investigar juntos (en capas)', note: '16:9, 123 s: frases que aparecen, pastillas que se alejan, árbol de roles, tarjetas del panel, teléfono con la aplicación, panel de administración, interruptor y cierre de marca, con su audio original', poster: 98, original: 'Scholarly' })
