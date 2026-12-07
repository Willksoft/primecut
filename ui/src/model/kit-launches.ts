/**
 * Piezas de cuatro videos de lanzamiento (apaisados): una bandeja de mensajes (media/inbox.ts),
 * de la idea a la app (media/builder.ts), un flujo de trabajo (media/workflow.ts) y un
 * asistente de código (media/coder.ts). Colores: acento, tarjeta y tinta.
 */
import type { KitKind } from './kit.ts'

type Row = [kind: string, name: string, text: string, extra?: Partial<Omit<KitKind, 'kind' | 'name' | 'group' | 'text'>>]

const l = (...lines: string[]) => lines.join('\n')
const group = (rows: Row[]): KitKind[] => rows.map(([kind, name, text, extra]) => ({ zoom: 0.9, seconds: 3, ...extra, kind, name, group: 'Nuevos', text }))

const WARM = ['#ff5a1f', '#ffffff', '#16161a']
const NIGHT = ['#ff7a3d', '#ffffff', '#f4f4f6']

export const INBOX_KIT = group([
  ['ib-headline', 'Titular que se arma y crece', 'Tu próximo cliente|está en tu|bandeja', { colors: WARM, seconds: 1.9 }],
  ['ib-dock', 'Columna de apps con avisos', 'aquí|en algún sitio', { colors: WARM, seconds: 4.25, second: l('gmail', 'slack', 'whatsapp', 'instagram'), hint: 'Apps (una por línea, hasta 5)' }],
  ['ib-stretch', 'Tarjeta con palabra que se estira', 'Va|ya', { colors: ['#ff2a1f', '#ffffff', '#111111'], seconds: 2.4 }],
  ['ib-busy', 'Frase con bolita que rebota', 'Eres una persona muy ocupada', { colors: NIGHT, seconds: 2.4 }],
  ['ib-banner', 'Franja de color que barre', 'Primero resolvamos esto', { colors: ['#ff5a1f', '#6fb3ad', '#ffffff'], seconds: 1.8 }],
  ['ib-meet', 'Presentación de la marca', 'Conoce|TuApp', { colors: ['#ff5a1f', '#3f9a95', '#16161a'], seconds: 2.4 }],
  ['ib-big', 'Frase corta con eco de color', 'Una bandeja', { colors: WARM, seconds: 1.4 }],
  ['ib-pan', 'Frase gigante que se aleja', 'para cada conversación', { colors: WARM, seconds: 2.2 }],
  ['ib-inbox', 'Bandeja que aprende', 'Aprende|lo que|te|importa', { colors: WARM, seconds: 4, second: l('Elena Ruiz', 'Andrés Peña', 'Lucía Gómez', 'Mario Santos', 'Paula Ortiz', 'Iván Brito'), hint: 'Nombres de la bandeja' }],
  ['ib-rank', 'Bandeja que ordena', 'Y ordena|los mensajes|por|ti', { colors: WARM, seconds: 3 }],
  ['ib-phone', 'Pregunta junto al teléfono', '¿Enviaste un contrato|por WhatsApp?', { colors: ['#22b455', '#ffffff', '#16161a'], seconds: 4 }],
  ['ib-found', 'Orbe que encuentra el correo', 'Natalia Cordero', { colors: ['#ff6a2a', '#3f9a95', '#16161a'], seconds: 3.6, second: l('Pide por correo el contrato de venta.', 'Encontré el mensaje donde ya lo enviaste.', 'TuApp lo encuentra'), hint: 'Dos líneas del aviso y la frase de abajo' }],
  ['ib-draft', 'Caja que redacta por ti', 'Redacta respuestas que suenan como tú', { colors: WARM, seconds: 4.4, second: 'Gracias por enviar la propuesta actualizada. La revisé esta mañana y se ve muy sólida. El calendario nos funciona y el desglose de precios es mucho más claro. Una cosa: ¿podemos pasar la llamada de inicio al jueves? Me surgió algo. Quedo atento para empezar.', hint: 'La respuesta larga' }],
  ['ib-count', 'Contador de gente', 'Únete a|más', { colors: ['#ff9a6a', '#ffffff', '#f4f4f6'], seconds: 2.2, value: 27300, valueName: 'Cuántos' }],
  ['ib-waitlist', 'Frase gigante que se va por un círculo', 'en la lista de espera.', { colors: NIGHT, seconds: 2.8 }],
  ['ib-sign', 'Cierre con marca y web', 'tuapp.ai', { colors: ['#ff5a1f', '#3f9a95', '#16161a'], seconds: 3 }],
])

const BLOOM = ['#ff3d81', '#ffffff', '#121214']

export const BUILDER_KIT = group([
  ['bd-idea', 'Idea que florece', 'Tener una idea', { colors: ['#8f7bff', '#ff6a9a', '#121214'], seconds: 1.3 }],
  ['bd-easy', 'Palabras con flor en medio', 'es|fácil', { colors: ['#ff6a9a', '#8f7bff', '#121214'], seconds: 1 }],
  ['bd-question', 'Pregunta con signo gigante', '¿Ejecutarla?', { colors: ['#7c8cff', '#ff8ab0', '#121214'], seconds: 1.5 }],
  ['bd-quit', 'Frase que se escribe y señala', 'Ahí es donde todos abandonan', { colors: ['#ff3d9a', '#8f7bff', '#121214'], seconds: 1.6 }],
  ['bd-brand', 'Marca luminosa en la noche', 'Tu App', { colors: ['#4f7bff', '#ff4f8b', '#ff9a4a'], seconds: 2 }],
  ['bd-prompt', 'Caja gigante con envío', 'Hazme una app para seguir mis ejercicios', { colors: BLOOM, second: l('Tu App', 'Adjuntar', 'Temas'), hint: 'Marca de fondo y los dos botones', seconds: 3 }],
  ['bd-screens', 'Pantallas que vuelan', '', { colors: ['#c6f432', '#ffffff', '#6a6fd0'], photos: 'caras', seconds: 4.5 }],
  ['bd-ask', 'Caja oscura que escribe', 'Añade registro e inicio de sesión', { colors: ['#8f7bff', '#1a1a1e', '#ffffff'], seconds: 1.9 }],
  ['bd-signin', 'Formulario de inicio de sesión', 'Iniciar sesión', { colors: BLOOM, second: l('correo@ejemplo.com', 'Entrar'), hint: 'Correo y botón', seconds: 2.2 }],
  ['bd-toolbar', 'Barra de herramientas', '', { colors: ['#3b82f6', '#26262b', '#ffffff'], seconds: 2 }],
  ['bd-editsite', 'Editar una página en vivo', 'Inteligencia que|te impulsa', { colors: ['#4f6bff', '#ffffff', '#141416'], second: l('Movimiento', 'Combina inteligencia artificial y criterio humano', 'Explorar'), hint: 'Palabra nueva, subtítulo y botón', photos: 'caras', seconds: 6.2 }],
  ['bd-publish', 'Botón Publicar', 'Publicar', { colors: ['#2563eb', '#ff4f9a', '#ffffff'], seconds: 1.4 }],
  ['bd-sign', 'Firma de la marca', 'Tu App', { colors: ['#ff2d7a', '#ff6a9a', '#8f7bff'], seconds: 2.4 }],
])

export const WORKFLOW_KIT = group([
  ['wf-title', 'Título con ficha en medio', 'Con|Tu Inteligencia', { colors: ['#ff7a1a', '#ffffff', '#ffffff'], seconds: 2.3 }],
  ['wf-tray', 'Bandeja de cristal inclinada', '', { colors: ['#ff7a1a', '#ffffff', '#ffffff'], seconds: 1.8, glass: true }],
  ['wf-ask', 'Dos palabras con resplandor', 'Solo pide', { colors: ['#ff7a1a', '#ffffff', '#ffffff'], seconds: 1.2 }],
  ['wf-phones', 'Teléfonos alrededor', 'Mira la magia', { colors: ['#ff7a1a', '#ffffff', '#ffffff'], second: 'Solo pide', hint: 'Frase de antes', seconds: 3 }],
  ['wf-progress', 'Barra de cristal que llega a 100', '', { colors: ['#ffd23a', '#ffffff', '#ffffff'], seconds: 1.6, value: 100, valueName: 'Hasta dónde' }],
  ['wf-unleash', 'Frase que se desata', 'Flujo Pro Desatado', { colors: ['#ff7a1a', '#ffffff', '#ffffff'], seconds: 1.5 }],
  ['wf-logo', 'Marca sobre la llama', '', { colors: ['#ffffff', '#111111', '#ffffff'], seconds: 1.2 }],
])

const LILAC = ['#6c63ff', '#ffffff', '#141416']

export const CODER_KIT = group([
  ['cd-dock', 'Dock que deja solo tu app', '', { colors: LILAC, seconds: 3.5 }],
  ['cd-meet', 'Conoce a tu asistente', 'Conoce|Código', { colors: LILAC, seconds: 2 }],
  ['cd-home', 'Pantalla de inicio que crece', 'Vamos a construir', { colors: LILAC, second: 'Pregunta lo que quieras', hint: 'Texto de la caja', seconds: 4.2 }],
  ['cd-typing', 'Petición escrita de cerca', 'Quiero una app de ejercicio que ayude a descubrir clases, reservar sesiones y seguir activo.', { colors: LILAC, second: 'Crear apps de teléfono', hint: 'Etiqueta', seconds: 3.7 }],
  ['cd-phone', 'Teléfono que aparece', 'Mercado Activo', { colors: LILAC, photos: 'si', seconds: 1.9 }],
  ['cd-device', 'Barra del simulador', 'Mercado Activo', { colors: LILAC, second: 'Teléfono Pro', hint: 'Nombre del simulador', photos: 'si', seconds: 3 }],
  ['cd-prompts', 'Nube de imágenes con peticiones', 'Mujer meditando junto al mar', { colors: LILAC, photos: 'si', second: l('Grupo corriendo al amanecer', 'Ciclista en la ciudad', 'Nadadora en aguas claras', 'Estudio de yoga luminoso'), hint: 'Otras peticiones', seconds: 4.4 }],
  ['cd-generate', 'Imagen que se genera', 'Genera una joven haciendo yoga en una terraza de madera frente a montañas con niebla al amanecer', { colors: LILAC, photos: 'si', seconds: 2.4 }],
  ['cd-publish', 'Ficha que se publica', 'Yoga al amanecer', { colors: LILAC, second: l('Precio | $12', 'Publica la app'), hint: 'Precio y petición', photos: 'si', seconds: 4.4 }],
  ['cd-mascot', 'Mascota que cambia de gesto', '', { colors: ['#4c3bff', '#8fb0ff', '#ffffff'], seconds: 2.8 }],
  ['cd-sign', 'Nombre y marca final', 'Código', { colors: LILAC, seconds: 3.4 }],
])

export const LAUNCH_KIT: KitKind[] = [...CODER_KIT, ...WORKFLOW_KIT, ...BUILDER_KIT, ...INBOX_KIT]

/** Las que se enseñan sobre oscuro en su miniatura. */
export const LAUNCH_DARK = ['ib-busy', 'ib-banner', 'ib-count', 'ib-waitlist', 'wf-title', 'wf-tray', 'wf-ask', 'wf-phones', 'wf-progress', 'wf-unleash', 'wf-logo']
