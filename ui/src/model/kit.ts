/**
 * Catálogo de carruseles, productos, cristal líquido, llamadas y motion. Se dibujan en
 * media/carousels.ts, products.ts, liquid.ts, calls.ts y motion-extra.ts.
 */

import { AGENT_KIT } from './kit-agents.ts'
import { ARCHITECT_KIT } from './kit-architect.ts'
import { NEW_KIT } from './kit-nuevos.ts'
import { LAUNCH_KIT } from './kit-launches.ts'
import { BUTTON_KIT, EMITTER_KIT, SWARM_KIT } from './kit-buttons.ts'
import { LIGHT_KIT } from './kit-light.ts'
import { PROMO_KIT, STORY_KIT } from './kit-promo.ts'
import { REEL_KIT } from './kit-reels.ts'
import { SPEECH_KIT } from './kit-speech.ts'
import { SWISS_KIT } from './kit-swiss.ts'
import { BATCH_KIT } from './kit-batch.ts'
import { EXTRA_KIT } from './kit-extra.ts'
import { MAP_KIT } from './kit-maps.ts'
import { NOTICE_KIT } from './kit-notices.ts'
import { MOTION_KIT } from './kit-motion.ts'
import { WIDGET_KIT } from './kit-widgets.ts'
import { LOGO_INTRO_KIT } from './kit-logointros.ts'
import { REEL_UI_KIT } from './kit-reelui.ts'

export type KitGroup =
  | 'Intros de logo' | 'Botones' | 'Luz y cristal' | 'Nuevos' | 'Pantallas' | 'Textos' | 'Clics' | 'Transforman' | 'Cortinas'
  | 'Carruseles' | 'Productos' | 'Cristal' | 'Notificaciones' | 'Mensajes' | 'Calendario' | 'Efectos de texto' | 'Tarjetas con brillo' | 'Mapas' | 'Redes' | 'Rótulos' | 'Datos' | 'Llamadas' | 'Motion'

/** «Intros de logo» va primero: es lo último que se hizo. */
export const KIT_GROUPS: KitGroup[] = ['Intros de logo', 'Botones', 'Luz y cristal', 'Nuevos', 'Pantallas', 'Textos', 'Efectos de texto', 'Clics', 'Transforman', 'Cortinas', 'Carruseles', 'Productos', 'Cristal', 'Tarjetas con brillo', 'Notificaciones', 'Mensajes', 'Calendario', 'Mapas', 'Redes', 'Rótulos', 'Datos', 'Llamadas', 'Motion']

export interface KitKind {
  kind: string
  name: string
  group: KitGroup
  text: string
  second?: string
  /** Cómo se llama el segundo texto en el panel. */
  hint?: string
  value?: number
  valueName?: string
  /** Segundos hasta quedarse quieto; sin él no para de moverse. */
  settle?: number
  zoom: number
  /** Cuánto dura al ponerlo. */
  seconds: number
  /** 'si': usa fotos y al ponerlo toma las de la biblioteca. 'caras': solo si se las eligen. */
  photos?: 'si' | 'caras'
  /** Va pasando cosas cada cierto tiempo (se ajusta con «Cada»). */
  every?: number
  /** Tiene cristal: se desenfoca lo que haya debajo. */
  glass?: boolean
  /** Deja elegir su icono. */
  icon?: string
  /** Sus colores propios (acento, panel y tinta). */
  colors?: string[]
  /** Aplicación de una notificación (ver apps.ts). */
  app?: string
  /** Pintura o acabado con el que entra. */
  style?: string
  /** Sus diseños propios, para elegir. */
  styles?: [id: string, name: string][]
  /** La letra con la que entra (como en un texto). */
  font?: string
  /** Tamaño con el que entra (1 = el de dibujo). */
  size?: number
  /** Dónde se pone; sin ellos, en el centro. */
  x?: number
  y?: number
}

type Extra = Partial<Omit<KitKind, 'kind' | 'name' | 'group' | 'text'>>

const group =
  (name: KitGroup, base: Extra) =>
  (rows: [kind: string, label: string, text: string, extra?: Extra][]): KitKind[] =>
    rows.map(([kind, label, text, extra]) => ({ zoom: 0.75, seconds: 5, ...base, ...extra, kind, name: label, group: name, text }))

const FOOTERS = { hint: 'Un pie por foto (una línea cada uno)', second: '' }

export const KIT: KitKind[] = [
  // Lo último, delante de lo anterior.
  ...REEL_UI_KIT,
  ...LOGO_INTRO_KIT,
  ...WIDGET_KIT,
  ...NEW_KIT,
  ...BUTTON_KIT,
  ...SWARM_KIT,
  ...EMITTER_KIT,
  ...LIGHT_KIT,
  ...STORY_KIT,
  ...REEL_KIT,
  ...SWISS_KIT,
  ...PROMO_KIT,
  ...LAUNCH_KIT,
  ...ARCHITECT_KIT,
  ...SPEECH_KIT,
  ...AGENT_KIT,
  // Delante de las de siempre de su grupo.
  ...BATCH_KIT,
  ...MOTION_KIT,
  ...MAP_KIT,
  ...NOTICE_KIT,
  ...EXTRA_KIT,
  ...group('Carruseles', { photos: 'si', seconds: 8 })([
    ['car-slot', 'Tragaperras de fotos', 'Descubre', { zoom: 0.7 }],
    ['car-zoomwall', 'Pared que se acerca', 'Nuestro trabajo', { every: 2.2, zoom: 0.65 }],
    ['car-feed', 'Publicaciones que suben', '', { every: 1.6, second: '', hint: 'Un pie por foto', zoom: 0.65 }],
    ['car-domino', 'Se levantan como fichas', 'Colección', { zoom: 0.6 }],
    ['car-explode', 'Estallan y se juntan', 'Todo junto', { zoom: 0.7 }],
    ['car-dial', 'Rueda que gira', 'Elige', { every: 1.5, second: '', hint: 'Un nombre por foto', zoom: 0.65 }],
    ['car-folder', 'Carpeta que se abre', 'Mis fotos', { zoom: 0.65 }],
    ['car-magnify', 'Lupa que recorre', 'Detalles', { every: 1, zoom: 0.65 }],
  ]),
  ...group('Productos', { photos: 'si', seconds: 5 })([
    ['prod-turntable', 'Sobre una peana que gira', 'Audífonos Aire', { second: '$79\nComprar', hint: 'Precio y botón', every: 1.1, zoom: 0.7 }],
    ['prod-hotspots', 'Puntos que explican', 'Por dentro', { second: 'Material premium\nBatería 20 h\nResiste agua', hint: 'Una característica por línea (hasta 4)', zoom: 0.6, seconds: 6 }],
    ['prod-countdown', 'Oferta con cuenta atrás', 'Sérum facial', { second: '$39\n$69\nLa oferta termina en', hint: 'Precio, precio anterior y aviso', value: 3600, valueName: 'Segundos que quedan', zoom: 0.65, seconds: 6 }],
    ['prod-gift', 'Sale de una caja de regalo', 'Ramo de flores', { second: '$25\n¡Es para ti!', hint: 'Precio y mensaje', zoom: 0.65 }],
    ['prod-rating', 'Estrellas y opinión', 'Auriculares Pro', { second: '«Superó lo que esperaba»\nCliente verificado', hint: 'Frase y quién', value: 5, valueName: 'Estrellas', zoom: 0.65 }],
    ['prod-lookbook', 'Catálogo de revista', 'Temporada', { second: 'Audífonos|$89\nSérum|$25\nEnsalada|$9', hint: 'nombre|precio por foto', every: 2, zoom: 0.6, seconds: 7 }],
    ['prod-banner', 'Banner de descuento', 'Fin de temporada', { second: '-40%\nVer ofertas', hint: 'Descuento y botón', zoom: 0.6 }],
    ['prod-slider', 'Antes y después con cursor', 'El resultado', { second: 'Antes\nDespués', hint: 'Los dos letreros', value: 5, valueName: 'Estrellas', zoom: 0.65, seconds: 6 }],
  ]),
  ...group('Carruseles', { photos: 'si', seconds: 8, ...FOOTERS })([
    ['car-slide', 'Deslizante con puntos', 'Mis fotos', { every: 1.6 }],
    ['car-coverflow', 'Portadas en 3D', 'Colección', { every: 1.6 }],
    ['car-stack', 'Baraja que vuela', 'Desliza', { every: 1.5 }],
    ['car-strip', 'Cinta continua', 'Novedades', { every: 1.8 }],
    ['car-doublestrip', 'Tres cintas cruzadas', '', { every: 2, zoom: 0.6 }],
    ['car-vertical', 'Videos cortos en vertical', '', { every: 1.4, zoom: 0.65 }],
    ['car-ring', 'Cilindro giratorio', 'Galería', { every: 1.6 }],
    ['car-polaroid', 'Polaroids que caen', 'Recuerdos', { every: 0.9 }],
    ['car-grid', 'Cuadrícula que destaca', 'Nuestro trabajo', { every: 1.3 }],
    ['car-full', 'Pantalla completa con fundido', 'Historias', { every: 2.4, zoom: 1 }],
    ['car-flip', 'Tarjeta que se voltea', 'Antes de irte', { every: 1.7 }],
    ['car-blinds', 'Persiana de fotos', 'Proyecto', { every: 1.9 }],
    ['car-thumbs', 'Con miniaturas', '', { every: 1.6 }],
    ['car-compare', 'Antes y después', 'El cambio', { every: 3, second: 'Antes\nDespués', hint: 'Los dos letreros' }],
    ['car-fan', 'Abanico de fotos', 'Elige uno', { every: 1.2 }],
    ['car-phone', 'En un teléfono', '@valeriarios', { every: 1.4, zoom: 0.7 }],
    ['car-stories', 'Historias con barras', '@valeriarios', { every: 2, zoom: 0.65 }],
    ['car-mosaic', 'Mosaico que se turna', 'Portafolio', { every: 1.8, zoom: 0.65 }],
    ['car-gallery3d', 'Vienen desde el fondo', 'Mira esto', { every: 1.5 }],
    ['car-hexa', 'Círculos en panal', 'El equipo', { every: 1.4 }],
    ['car-timeline', 'Línea de tiempo con fotos', 'Cómo empezó', { every: 1.8, second: '2023\n2024\n2025\n2026\nHoy', hint: 'Una fecha por foto' }],
  ]),
  ...group('Productos', { photos: 'si', seconds: 5 })([
    ['prod-card', 'Tarjeta de producto', 'Auriculares Pro', { second: '$49\nAñadir\nAñadido', hint: 'Precio, botón y texto al pulsar', value: 5, valueName: 'Estrellas', zoom: 0.8 }],
    ['prod-sale', 'Oferta con sello', 'Frutos rojos 500 g', { second: '$29\n$59\n-50%', hint: 'Precio, precio anterior y sello', zoom: 0.8 }],
    ['prod-row', 'Tres productos', 'Lo más vendido', { second: 'Audífonos|$59\nSérum|$39\nEnsalada|$9', hint: 'Una línea por producto: nombre|precio', every: 1.4, zoom: 0.65 }],
    ['prod-spec', 'Características señaladas', 'Audífonos X2', { second: 'Sonido envolvente\nBatería 30 h\nResiste agua\n180 gramos', hint: 'Una característica por línea', zoom: 0.65 }],
    ['prod-cart', 'Añadido al carrito', 'Sérum facial', { second: 'Añadido al carrito\n$19', hint: 'Aviso y precio', value: 2, valueName: 'Ya había', zoom: 1 }],
    ['prod-versus', 'Comparar dos', '', { second: 'Modelo A|$99\nModelo B|$149', hint: 'Dos líneas: nombre|precio', zoom: 0.65 }],
    ['prod-colors', 'Colores disponibles', 'Audífonos Nube', { second: '$89\nLima\nCoral\nAzul\nNegro', hint: 'Precio y un nombre de color por foto', every: 1.8, zoom: 0.75 }],
    ['prod-hero', 'Lanzamiento', 'El nuevo estándar', { second: 'Nuevo\n$199\nComprar', hint: 'Antetítulo, precio y botón', zoom: 0.65, seconds: 6 }],
    ['prod-deal', 'Cupón con reloj', 'Solo hoy', { second: '$15\nAHORRA20', hint: 'Precio y código', value: 3600, valueName: 'Segundos que quedan', zoom: 0.8 }],
  ]),
  ...group('Cristal', { glass: true, seconds: 5 })([
    ['lg-button', 'Botón de cristal', 'Empezar gratis', { icon: 'sparkles', zoom: 1.4 }],
    ['lg-buttons', 'Menú de botones', '', { second: 'Inicio\nExplorar\nFavoritos\nPerfil', hint: 'Un botón por línea', zoom: 1.1 }],
    ['lg-circles', 'Botones redondos de cristal', '', { second: 'heart\nmessage-circle\nsend\nbookmark', hint: 'Un icono por línea (en inglés)', zoom: 1.2 }],
    ['lg-fab', 'Botón que se abre', '', { second: 'camera\nimage\nmic\nfile-text', hint: 'Un icono por línea', zoom: 1.2 }],
    ['lg-toggle', 'Interruptor de cristal', 'Modo enfoque', { zoom: 1.3 }],
    ['lg-segmented', 'Selector que se desliza', '', { second: 'Día\nSemana\nMes', hint: 'Una opción por línea', every: 1.2, zoom: 1.2 }],
    ['lg-tabbar', 'Barra de pestañas', '', { second: 'house|Inicio\nsearch|Buscar\nplus|Crear\nbell|Avisos\nuser|Yo', hint: 'icono|nombre por línea', every: 1.1, zoom: 1 }],
    ['lg-dock', 'Dock con ola', '', { second: 'camera\nmessage-circle\nlist-music\nmap-pin\ncalendar\nsettings', hint: 'Un icono por línea', zoom: 0.85 }],
    ['lg-search', 'Buscador con resultados', 'ideas para videos', { second: 'ideas para videos cortos\nideas para videos de producto\nideas para videos virales', hint: 'Resultados (una línea cada uno)', zoom: 0.9 }],
    ['lg-searchpill', 'Buscador que sugiere', 'Buscar', { second: 'fotos\nvideos\nmúsica\nplantillas', hint: 'Sugerencias que van pasando', every: 1.3, zoom: 1.05 }],
    ['lg-login', 'Inicio de sesión', 'Bienvenido', { second: 'valeria@correo.com\n••••••••••\nEntrar', hint: 'Correo, clave y botón', photos: 'caras', zoom: 1 }],
    ['lg-notify', 'Notificación de cristal', 'Mensajes', { second: 'Ana te envió un video\nahora', hint: 'Mensaje y hora', icon: 'bell', zoom: 0.95 }],
    ['lg-stackednotes', 'Avisos apilados de cristal', '', { second: 'Ana|¿Nos vemos hoy?\nBanco|Pago recibido\nAgenda|Reunión a las 4', hint: 'quién|qué por línea', photos: 'caras', zoom: 0.95 }],
    ['lg-card', 'Tarjeta con texto', 'Ultrarrápido', { second: 'Edita, anima y exporta sin esperar. Todo en un solo lugar.', hint: 'El párrafo', icon: 'zap', zoom: 1 }],
    ['lg-features', 'Tres ventajas', 'Por qué elegirnos', { second: 'zap|Rápido\nshield|Seguro\nsparkles|Fácil', hint: 'icono|texto por línea', zoom: 0.75 }],
    ['lg-title', 'Título en cristal', 'Diseño líquido', { second: 'Presentamos', hint: 'Subtítulo', zoom: 1 }],
    ['lg-stat', 'Cifra destacada', 'Seguidores', { second: '+', hint: 'Delante del número', value: 12500, valueName: 'Número', zoom: 1.2 }],
    ['lg-profile', 'Perfil con seguir', 'Valeria Ríos', { second: 'Creador de contenido\nSeguir\nSiguiendo', hint: 'Cargo, botón y texto al pulsar', value: 12400, valueName: 'Seguidores', photos: 'caras', zoom: 0.95 }],
    ['lg-chat', 'Conversación', '', { second: '¿Viste el video nuevo?\n*¡Sí! Quedó brutal\n¿Cómo lo hiciste?\n*Con Prime Cut Pro', hint: 'Una línea por mensaje (* = tuyo)', zoom: 0.9, seconds: 6 }],
    ['lg-player', 'Reproductor de música de cristal', 'Noche de verano', { second: 'Los Faros', hint: 'Artista', value: 194, valueName: 'Duración (s)', photos: 'si', zoom: 0.95, seconds: 7 }],
    ['lg-control', 'Centro de control', 'Noche de verano', { second: 'Sonando ahora', hint: 'Bajo la canción', photos: 'caras', zoom: 0.95 }],
    ['lg-slider', 'Deslizador', 'Intensidad', { value: 70, valueName: 'Llega al %', zoom: 1.1 }],
    ['lg-menu', 'Menú que se abre', '', { second: 'copy|Copiar\nshare-2|Compartir\nstar|Favorito\ntrash|Eliminar', hint: 'icono|texto por línea', zoom: 1.05 }],
    ['lg-weather', 'El tiempo', '', { second: 'Santo Domingo\nSoleado', hint: 'Ciudad y cielo', value: 30, valueName: 'Grados', zoom: 1.2 }],
    ['lg-clock', 'Reloj', 'lunes, 30 de noviembre', { value: 941, valueName: 'Hora (941 = 9:41)', zoom: 1.1 }],
    ['lg-carousel', 'Carrusel de cristal', 'Destacado', { second: '', hint: 'Un nombre por foto', photos: 'si', every: 1.7, zoom: 0.75, seconds: 8 }],
    ['lg-lens', 'Lente que pasea', '', { zoom: 1 }],
    ['lg-blobs', 'Gotas flotando', 'Líquido', { zoom: 0.85 }],
  ]),
  ...group('Llamadas', { photos: 'caras', seconds: 6 })([
    ['call-incoming', 'Llamada entrante (pantalla)', 'Mamá', { second: 'Llamada entrante…', hint: 'Bajo la foto', zoom: 0.65 }],
    ['call-active', 'Llamada en curso', 'Carlos', { value: 0, valueName: 'Empieza en (s)', zoom: 0.65 }],
    ['call-video', 'Videollamada', 'Sofía', { photos: 'si', zoom: 0.6 }],
    ['call-group', 'Llamada en grupo', 'Reunión semanal', { second: 'Ana\nLuis\nMarta\nTú', hint: 'Un nombre por línea', zoom: 0.65 }],
    ['call-island', 'Isla que se expande', 'Laura', { second: 'móvil', hint: 'Tipo', zoom: 0.95 }],
    ['call-banner', 'Aviso de llamada (cristal)', 'Pedro', { second: 'te está llamando', hint: 'Bajo el nombre', glass: true, zoom: 0.95 }],
    ['call-glass', 'Llamada de cristal', 'Valentina', { second: 'Llamada de video…', hint: 'Bajo el nombre', glass: true, zoom: 0.85 }],
    ['call-ended', 'Llamada finalizada', 'Roberto', { second: 'Llamada finalizada · 04:32', hint: 'Bajo el nombre', settle: 1.8, zoom: 1.1 }],
    ['call-voice', 'Mensaje de voz', 'Julia', { value: 12, valueName: 'Duración (s)', zoom: 0.95 }],
    ['call-contacts', 'Lista de contactos', 'Favoritos', { second: 'Ana Pérez|móvil\nLuis García|casa\nMarta Díaz|trabajo\nPedro Ruiz|móvil', hint: 'nombre|tipo por línea', settle: 2.5, zoom: 0.9 }],
    ['call-chatphone', 'Chat en el teléfono', 'Grupo', { second: 'Hola 👋\n*¡Hola! ¿Todo bien?\nMira lo que hice\n*📷\n¡Qué pasada!', hint: 'Un mensaje por línea (* = tuyo, 📷 = foto)', zoom: 0.65 }],
  ]),
  ...group('Motion', { seconds: 4 })([
    ['mo-slam', 'Palabras de golpe', 'HAZLO MÁS GRANDE HOY', { every: 0.55, zoom: 0.55 }],
    ['mo-stackwords', 'Palabras apiladas', 'Crea edita publica', { zoom: 0.8, settle: 2.5 }],
    ['mo-bouncy', 'Letras que rebotan', '¡Rebote!', { zoom: 1 }],
    ['mo-elasticword', 'Título elástico', 'Increíble', { second: 'y muy fácil', hint: 'Debajo', zoom: 0.9 }],
    ['mo-wipe', 'Título con barrido', 'Capítulo uno', { second: 'El comienzo', hint: 'Debajo', zoom: 0.85, settle: 1.8 }],
    ['mo-rotator', 'Palabra que cambia', 'Edición', { second: 'rápida\nfácil\nbonita\nlibre', hint: 'Las palabras que se turnan', every: 1.2, zoom: 0.75 }],
    ['mo-karaoke', 'Subtítulo palabra por palabra', 'Esto se va iluminando palabra por palabra mientras hablas', { every: 0.38, zoom: 0.75 }],
    ['mo-glitch', 'Título con interferencia', 'GLITCH', { zoom: 0.9 }],
    ['mo-odometer', 'Contador de rodillos', 'descargas', { value: 125000, valueName: 'Hasta', settle: 2.8, zoom: 0.85 }],
    ['mo-countring', 'Cuenta atrás en anillo', '¡Ya!', { value: 3, valueName: 'Desde', zoom: 1.1 }],
    ['mo-activity', 'Anillos de progreso', 'Meta', { second: 'Ventas|82\nVisitas|64\nClientes|45', hint: 'nombre|porcentaje por línea', settle: 2.2, zoom: 0.9 }],
    ['mo-roadmap', 'Hoja de ruta de pasos', 'El plan', { second: 'Idea|Semana 1\nDiseño|Semana 2\nPrueba|Semana 3\nLanzamiento|Semana 4', hint: 'paso|cuándo por línea', settle: 3, zoom: 0.65 }],
    ['mo-checklist', 'Lista que se marca', 'Pendientes', { second: 'Grabar el video\nEditar en minutos\nAñadir música\nPublicar', hint: 'Una tarea por línea', settle: 4, zoom: 0.9 }],
    ['mo-pricing', 'Tres planes', 'Elige tu plan', { second: 'Básico|$0|3 videos|Con marca\nPro|$12|Sin límite|4K\nEquipo|$29|5 personas|Soporte', hint: 'nombre|precio|ventajas…', settle: 2.5, zoom: 0.65 }],
    ['mo-testimonial', 'Opiniones que pasan', 'Lo que dicen', { second: 'Me ahorra horas cada semana.|Laura M.\nFácil y muy rápido.|Pedro S.\nEl mejor cambio del año.|Inés R.', hint: 'frase|quién por línea', every: 2.4, photos: 'caras', seconds: 8, zoom: 0.85 }],
    ['mo-comments', 'Comentarios que llegan', '', { second: '@maria|¡Qué bueno quedó!\n@jose|Necesito el tutorial\n@caro|Me lo guardo 🔥\n@dani|¿Qué app usas?', hint: 'usuario|comentario por línea', photos: 'caras', zoom: 0.85, seconds: 5 }],
    ['mo-reactions', 'Lluvia de reacciones', '', { second: '❤️\n🔥\n👏\n😍\n🎉', hint: 'Un emoji por línea', zoom: 0.9 }],
    ['mo-subscribebell', 'Suscribirse y campana', 'Tu Canal', { second: 'Suscribirse\nSuscrito', hint: 'Botón y texto al pulsar', value: 12000, valueName: 'Suscriptores', photos: 'caras', zoom: 0.95 }],
    ['mo-swipeup', 'Desliza hacia arriba', 'Ver más', { zoom: 1.3 }],
    ['mo-browser', 'Página en un navegador', 'Nuestra tienda', { second: 'www.tumarca.com', hint: 'Dirección', photos: 'si', zoom: 0.65, seconds: 6 }],
    ['mo-phonescroll', 'Teléfono desplazándose', '@valeriarios', { second: '', hint: 'Un nombre por publicación', photos: 'si', zoom: 0.65, seconds: 5 }],
    ['mo-appgrid', 'Iconos que aparecen', 'Todo en uno', { second: 'camera\nlist-music\nmessage-circle\nmap-pin\ncalendar\nmail\nshopping-bag\nheart\nsettings', hint: 'Un icono por línea (en inglés)', zoom: 0.8 }],
    ['mo-codewindow', 'Ventana de código', 'editor.ts', { second: 'const video = crear()\nvideo.anadir(titulo)\nvideo.animar("rebote")\nawait video.exportar()', hint: 'El código', zoom: 0.8 }],
    ['mo-logoburst', 'Logo que estalla', 'Tu Marca', { second: 'tumarca.com', hint: 'Debajo', photos: 'caras', zoom: 0.85 }],
    ['mo-pin', 'Ubicación en el mapa', 'Nuestra tienda', { second: 'Calle Principal 12', hint: 'Dirección', zoom: 0.95 }],
    ['mo-photoframe', 'Foto enmarcada', 'Edición limitada', { photos: 'si', zoom: 0.8 }],
    ['mo-collage', 'Collage animado', 'Verano', { photos: 'si', zoom: 0.65, seconds: 5 }],
  ]),
  ...group('Carruseles', { photos: 'si', seconds: 8, ...FOOTERS })([
    ['car-cube', 'Cubo que gira', 'Colección', { every: 1.8, second: undefined, hint: undefined }],
    ['car-book', 'Libro que pasa hojas', 'Álbum', { every: 1.9, second: undefined, hint: undefined, zoom: 0.65 }],
    ['car-iris', 'Círculo que se abre', 'Galería', { every: 2, second: undefined, hint: undefined }],
    ['car-zoomthrough', 'Atravesando fotos', '', { every: 1.8, second: undefined, hint: undefined, zoom: 1 }],
    ['car-accordion', 'Franjas que se abren', 'Destinos', { every: 1.5, zoom: 0.65 }],
    ['car-parallax', 'Columnas en movimiento', 'Colección', { every: 2, second: undefined, hint: undefined, zoom: 0.65 }],
    ['car-tiles', 'Cambio por cuadritos', 'Antes y ahora', { every: 2, second: undefined, hint: undefined }],
    ['car-spin', 'Círculo de fotos', 'Nosotros', { every: 2, second: undefined, hint: undefined }],
    ['car-filmroll', 'Rollo de película', 'Recuerdos', { every: 1.8, second: undefined, hint: undefined }],
  ]),
  ...group('Productos', { photos: 'si', seconds: 5 })([
    ['prod-flashsale', 'Cinta de oferta relámpago', 'Oferta relámpago', { second: '2x1\nSolo este fin de semana', hint: 'La oferta y hasta cuándo', photos: undefined, zoom: 0.55 }],
    ['prod-pricetag', 'Etiqueta que cuelga', 'Oferta', { second: '$39\n$65', hint: 'Precio y precio anterior', photos: undefined, zoom: 0.8 }],
    ['prod-menu', 'Carta de comida', 'Nuestro menú', { second: 'Ensalada de la casa|$8\nBol de frutos rojos|$6\nJugo de naranja|$4\nLimonada natural|$3', hint: 'plato|precio por línea', zoom: 0.65, seconds: 6 }],
    ['prod-bundle', 'Lleva tres', 'Promoción', { second: 'Lleva 3, paga 2\n$30', hint: 'La promoción y el precio', zoom: 0.65 }],
    ['prod-reviewphoto', 'Reseña con foto', 'Compra verificada', { second: 'Llegó rápido y la calidad es mejor de lo que esperaba.\nPatricia G.', hint: 'Frase y quién', value: 5, valueName: 'Estrellas', zoom: 0.75 }],
    ['prod-size', 'Elegir talla', 'Ramo de flores', { second: 'S\nM\nL\nXL', hint: 'Una talla por línea', value: 3, valueName: 'Talla elegida (número)', zoom: 0.8 }],
  ]),
  ...group('Cristal', { glass: true, seconds: 5 })([
    ['lg-dialog', 'Ventana de aviso', '¿Eliminar el video?', { second: 'Esta acción no se puede deshacer.\nCancelar\nEliminar', hint: 'Mensaje y los dos botones', zoom: 1 }],
    ['lg-ring', 'Anillo de progreso', 'Subiendo', { value: 72, valueName: 'Llega al %', zoom: 1.2 }],
    ['lg-timer', 'Temporizador', 'Descanso', { value: 90, valueName: 'Segundos', zoom: 1.1 }],
    ['lg-calendar', 'Calendario', 'Diciembre', { second: 'Gran estreno el día marcado', hint: 'Debajo', value: 18, valueName: 'Día marcado', zoom: 0.95 }],
    ['lg-ticket', 'Boleto de viaje', 'Tarjeta de embarque', { second: 'SDQ\nMAD\n12 dic · 21:40\n14A', hint: 'Origen, destino, fecha y asiento', zoom: 0.85 }],
    ['lg-member', 'Tarjeta de miembro', 'Club Prime', { second: 'Valeria Ríos\nMiembro Oro\nDesde 2026', hint: 'Nombre, nivel y desde cuándo', zoom: 0.9 }],
    ['lg-otp', 'Código de verificación', 'Escribe tu código', { second: '482913', hint: 'El código (hasta 6 cifras)', zoom: 0.9 }],
    ['lg-orb', 'Asistente con orbe', 'Hazme un video corto de mi producto', { second: 'Pregunta lo que quieras', hint: 'Texto de la caja vacía', zoom: 0.8 }],
    ['lg-pill', 'Isla de música', 'Noche de verano', { second: 'Sonando ahora', hint: 'Debajo', photos: 'si', zoom: 1.05 }],
    ['lg-reactions', 'Barra de reacciones', '', { second: '👍\n❤️\n😂\n😮\n😢\n🔥', hint: 'Un emoji por línea', zoom: 1.1 }],
    ['lg-pricecard', 'Plan con precio', 'Plan Pro', { second: '$12\nal mes\nVideos sin límite\nExporta en 4K\nSin marca de agua', hint: 'Precio, periodo y ventajas', zoom: 0.8 }],
    ['lg-header', 'Barra superior', 'Tu Marca', { second: 'Inicio\nProductos\nPrecios\nContacto', hint: 'Un enlace por línea', zoom: 0.65, y: 0.12 }],
  ]),
  ...group('Redes', { seconds: 5 })([
    ['soc-post', 'Publicación con foto', 'valeriarios', { second: 'Así quedó el resultado ✨\nSanto Domingo', hint: 'Pie de foto y lugar', value: 2480, valueName: 'Me gusta', photos: 'si', zoom: 0.65 }],
    ['soc-reel', 'Video vertical con iconos', '@valeriarios', { second: 'Mira hasta el final 👀\nAudio original', hint: 'Descripción y canción', photos: 'si', zoom: 0.65 }],
    ['soc-videocard', 'Tarjeta de video', 'Cómo edito mis videos en 10 minutos', { second: 'Tu Canal\n124 mil vistas · hace 2 días', hint: 'Canal y vistas', value: 754, valueName: 'Duración (s)', photos: 'si', zoom: 0.85 }],
    ['soc-shortpost', 'Publicación de texto', 'Valeria Ríos', { second: 'Publiqué el video que más me costó editar. Y valió cada minuto. 🎬', hint: 'Lo que dice', value: 3200, valueName: 'Me gusta', photos: 'caras', zoom: 0.8 }],
    ['soc-poll', 'Encuesta', '¿Quieres la parte 2?', { second: 'Sí, claro\nNi loco', hint: 'Las dos opciones', value: 68, valueName: '% de la primera', zoom: 1.1 }],
    ['soc-question', 'Caja de preguntas', 'Hazme una pregunta', { second: '¿Cómo haces las transiciones?', hint: 'Lo que se escribe', zoom: 1.1 }],
    ['soc-countdown', 'Cuenta regresiva', 'Falta poco', { value: 186400, valueName: 'Segundos que faltan', zoom: 1.05 }],
    ['soc-milestone', 'Meta de seguidores', 'Tu Marca', { second: 'seguidores', hint: 'Qué se celebra', value: 10000, valueName: 'Cifra', photos: 'caras', zoom: 0.95 }],
    ['soc-newsub', 'Nuevos suscriptores', 'se acaba de suscribir', { second: 'Marcos R.\nLucía P.\nAndrés G.', hint: 'Un nombre por línea', photos: 'caras', zoom: 1.1 }],
    ['soc-donation', 'Aviso de apoyo', '$5', { second: 'Carolina\n¡Sigue así, me encanta tu contenido!', hint: 'Quién y mensaje', photos: 'caras', zoom: 0.95 }],
    ['soc-livechat', 'Chat en vivo', 'EN VIVO', { second: 'ana|¡Holaaa! 👋\njuan_m|Se ve increíble\ncarla|🔥🔥🔥\npedro|¿Qué cámara usas?\nsofi|Saludos desde Santiago', hint: 'usuario|mensaje por línea', every: 0.7, photos: 'caras', zoom: 1.1, seconds: 6, x: 0.26, y: 0.66 }],
    ['soc-linksticker', 'Pegatina de enlace', 'TUMARCA.COM', { zoom: 1.4 }],
    ['soc-hashtags', 'Nube de etiquetas', '', { second: '#edición\n#motion\n#tutorial\n#creadores\n#video\n#diseño\n#viral\n#parati', hint: 'Una etiqueta por línea', zoom: 0.75 }],
    ['soc-profilegrid', 'Perfil con cuadrícula', 'valeriarios', { second: 'Creo videos todos los días\n24,8 mil', hint: 'Descripción y seguidores', photos: 'si', zoom: 0.65 }],
    ['soc-lockscreen', 'Pantalla con avisos', 'lunes, 30 de noviembre', { second: 'Mensajes|Ana: ¿ya viste el video?\nCanal|Nuevo video publicado\nBanco|Pago recibido', hint: 'app|aviso por línea', photos: 'si', zoom: 0.65 }],
    ['soc-storybar', 'Barra de historias', '', { second: 'Tu historia\nana\nluis\nmarta\njose', hint: 'Un nombre por línea', photos: 'caras', every: 1.1, zoom: 0.9 }],
    ['soc-endscreen', 'Pantalla final', 'Gracias por ver', { second: 'Suscríbete\nSiguiente video', hint: 'Botón y rótulo', photos: 'si', zoom: 0.6, seconds: 6 }],
    ['soc-photodump', 'Montón de fotos', 'Mi semana', { photos: 'si', every: 0.5, zoom: 0.65 }],
  ]),
  ...group('Rótulos', { seconds: 5, y: 0.82, zoom: 1 })([
    ['low-bar', 'Barra lateral', 'Valeria Ríos', { second: 'Directora creativa', hint: 'Cargo', settle: 1.2 }],
    ['low-box', 'Dos cajas', 'Valeria Ríos', { second: 'Fotógrafo', hint: 'Cargo', settle: 1.4 }],
    ['low-line', 'Línea al centro', 'Valeria Ríos', { second: 'Productor', hint: 'Cargo', settle: 1.4 }],
    ['low-glass', 'Rótulo de cristal', 'Valeria Ríos', { second: 'Creadora de contenido', hint: 'Cargo', glass: true, photos: 'caras' }],
    ['low-tag', 'Píldora con etiqueta', 'Valeria Ríos', { second: 'INVITADO', hint: 'Etiqueta', settle: 1.6 }],
    ['low-split', 'Dos colores', 'EPISODIO 4', { second: 'La entrevista', hint: 'Segunda parte', settle: 1.4 }],
    ['low-neon', 'Marco de neón', 'EN DIRECTO', { second: 'desde Santo Domingo', hint: 'Debajo', settle: 1.6 }],
    ['low-ticker', 'Cintillo de noticias', 'AHORA', { second: 'Última hora\nEstreno hoy\nNo te lo pierdas', hint: 'Una noticia por línea', every: 1, y: 0.92, zoom: 0.8, seconds: 8 }],
    ['low-score', 'Marcador de partido', 'Final de temporada', { second: 'LICEY|2\nÁGUILAS|1\n67:12', hint: 'equipo|puntos (dos líneas) y el reloj', y: 0.14, zoom: 0.85 }],
    ['low-location', 'Ubicación', 'Zona Colonial', { second: 'Santo Domingo, RD', hint: 'Ciudad' }],
    ['low-corner', 'Cinta de esquina', 'NUEVO', { settle: 1.2, zoom: 0.7 }],
    ['low-breaking', 'Última hora', 'Última hora', { second: 'Anunciamos algo grande', hint: 'El titular', zoom: 0.65 }],
    ['low-interview', 'Entrevistado', 'Valeria Ríos', { second: 'Especialista invitado', hint: 'Cargo', photos: 'caras', zoom: 0.9 }],
    ['low-handles', 'Tus redes por turnos', 'Sígueme', { second: 'camera|@valeriarios\nvideo|Tu Canal\nglobe|tumarca.com', hint: 'icono|usuario por línea', every: 1.8, seconds: 7 }],
    ['low-chapter', 'Número de capítulo', 'El comienzo', { second: 'Capítulo uno', hint: 'Debajo', value: 1, valueName: 'Número', settle: 1.5 }],
    ['low-quote', 'Frase citada', 'Hecho es mejor que perfecto', { second: 'Frase del día', hint: 'Quién', settle: 1.6, y: 0.55, zoom: 0.75 }],
    ['low-timer', 'Cronómetro de esquina', 'Quedan', { value: 30, valueName: 'Segundos', x: 0.88, y: 0.2, zoom: 1.4 }],
  ]),
  ...group('Datos', { seconds: 5, zoom: 0.9 })([
    ['data-race', 'Carrera de barras', 'Lo más usado', { second: 'Videos|92\nFotos|74\nMúsica|58\nTextos|41\nEfectos|33', hint: 'nombre|valor por línea', settle: 2.8 }],
    ['data-columns', 'Columnas', 'Ventas por mes', { second: 'Ene|32\nFeb|45\nMar|38\nAbr|62\nMay|74\nJun|95', hint: 'nombre|valor por línea', settle: 2.5 }],
    ['data-lines', 'Líneas comparadas', 'Seguidores', { second: 'Este año|20,34,30,52,61,80\nAño pasado|15,22,27,31,36,44', hint: 'nombre|valores separados por comas', settle: 3 }],
    ['data-donutlegend', 'Dona con leyenda', 'De dónde vienen', { second: 'Videos|45\nFotos|28\nDirectos|17\nOtros|10', hint: 'nombre|valor por línea', settle: 2.5 }],
    ['data-people', 'Personas de cada cien', 'Lo prefieren', { second: 'de las personas', hint: 'Debajo', value: 73, valueName: 'Porcentaje', settle: 2.5 }],
    ['data-delta', 'Variación de cifra', 'Ingresos', { second: '+24,5 %\nfrente al mes pasado', hint: 'Cambio y frente a qué', value: 48250, valueName: 'Cifra', settle: 2.2, zoom: 1.15 }],
    ['data-goal', 'Meta de recaudo', 'Vamos por la meta', { second: '10000\nRD$', hint: 'Meta y moneda', value: 7400, valueName: 'Recaudado' }],
    ['data-funnel', 'Embudo', 'Del clic a la compra', { second: 'Visitas|12000\nInteresados|4800\nCarrito|1900\nCompras|760', hint: 'paso|cantidad por línea', settle: 2.5 }],
    ['data-table', 'Tabla comparativa', 'Compara', { second: 'Plan|Precio|Videos\nBásico|$0|3\nPro|$12|Sin límite\nEquipo|$29|Sin límite', hint: 'Columnas separadas por |', settle: 3 }],
    ['data-radar', 'Radar', 'Puntuación', { second: 'Calidad|90\nPrecio|65\nRapidez|85\nDiseño|95\nSoporte|70\nBatería|60', hint: 'nombre|0 a 100 por línea', settle: 2 }],
    ['data-stacked', 'Columnas apiladas', 'Por trimestre', { second: 'T1|40,30,20\nT2|45,35,25\nT3|38,48,30\nT4|60,52,34', hint: 'nombre|partes separadas por comas', settle: 2.5 }],
    ['data-ranking', 'Clasificación', 'Mejores del mes', { second: 'Camila|9820\nRafael|8740\nYesenia|7610\nMarcos|6400\nPaola|5210', hint: 'nombre|puntos por línea', settle: 3 }],
    ['data-bigstats', 'Tres cifras grandes', 'En números', { second: '98 %|clientes felices\n24 h|de soporte\n120|países', hint: 'cifra|qué es por línea', settle: 3 }],
    ['data-dotmap', 'Mapa de puntos', 'Dónde estamos', { second: 'Santo Domingo\nMadrid\nBogotá\nNueva York', hint: 'Un lugar por línea' }],
    ['data-steps', 'Pasos conectados', 'Así funciona', { second: '1|Sube tu video\n2|Elige un estilo\n3|Comparte', hint: 'marca|paso por línea', settle: 3.5 }],
    ['data-calendarmark', 'Fecha marcada', 'Diciembre', { second: 'Gran lanzamiento', hint: 'Debajo', value: 18, valueName: 'Día', settle: 2.5 }],
  ]),
  ...group('Motion', { seconds: 4 })([
    ['mo-bigcount', 'Tres, dos, uno', '¡YA!', { value: 3, valueName: 'Desde', zoom: 0.8 }],
    ['mo-bubble', 'Globo de diálogo', '¡No te lo vas a creer!', { zoom: 0.9, settle: 1.4 }],
    ['mo-marker', 'Subrayado con marcador', 'Esto es lo importante', { zoom: 0.65, settle: 2.2 }],
    ['mo-boxdraw', 'Título con marco', 'Presentamos', { second: 'La nueva colección', hint: 'Etiqueta', zoom: 0.75, settle: 1.8 }],
    ['mo-emojipop', 'Emoji gigante', '🤯', { zoom: 0.9 }],
    ['mo-starburst', 'Estallido de oferta', '-50%', { second: 'solo hoy', hint: 'Debajo', zoom: 0.85 }],
    ['mo-loading', 'Cargando hasta el final', 'Preparando…', { second: '¡Listo!', hint: 'Al terminar', value: 3, valueName: 'Tarda (s)', zoom: 0.85, seconds: 5 }],
    ['mo-confettititle', 'Título con confeti', '¡Felicidades!', { second: 'Lo lograste', hint: 'Debajo', zoom: 0.65 }],
    ['mo-splitreveal', 'Puertas que se abren', 'Capítulo final', { second: 'Todo cambia', hint: 'Debajo', zoom: 0.75 }],
    ['mo-callouts', 'Flechas con notas', '', { second: 'Aquí está la clave|-300|-180\nY este detalle|320|40\nNo lo olvides|-260|210', hint: 'nota|x|y por línea', zoom: 0.65, seconds: 5 }],
    ['mo-wavetext', 'Letras en ola', 'Buenas vibras', { zoom: 0.8 }],
    ['mo-typeterminal', 'Terminal que escribe', 'terminal', { second: '$ prime-cut crear video\n✓ clips cargados\n✓ música añadida\n✓ listo en 4K', hint: 'Líneas ($ = se escribe)', zoom: 0.75, seconds: 6 }],
  ]),
  ...group('Carruseles', { photos: 'si', seconds: 8, second: undefined })([
    ['car-wave', 'Ola de fotos', 'Momentos', { every: 1.4, zoom: 0.6 }],
    ['car-diagonal', 'Cinta en diagonal', '', { every: 2, zoom: 0.6 }],
    ['car-windmill', 'Rueda en abanico', 'Elige', { every: 1.4, zoom: 0.65 }],
    ['car-spotlight', 'Bajo el foco', 'Destacados', { every: 1.5, second: '', hint: 'Un pie por foto', zoom: 0.65 }],
    ['car-shuffle', 'Barajar cartas', 'Mezcla', { every: 1.5, zoom: 0.65 }],
    ['car-rise', 'Suben y se apilan', 'Novedades', { every: 1.2, zoom: 0.7 }],
    ['car-split', 'Mitades que se cruzan', 'Cambio', { every: 1.9 }],
    ['car-doors', 'Puertas que abren', 'Entra', { every: 2 }],
    ['car-flipgrid', 'Casillas que giran', 'Galería', { every: 2.2, zoom: 0.65 }],
    ['car-duo', 'Dos que se turnan', 'Dúo', { every: 1.8, zoom: 0.7 }],
    ['car-marquee', 'Letras gigantes detrás', 'COLECCIÓN', { every: 1.5, zoom: 0.6 }],
    ['car-vortex', 'Remolino', 'Giro', { every: 1.9 }],
    ['car-stairs', 'Escalera', 'Paso a paso', { every: 1.3, zoom: 0.65 }],
    ['car-bubblebar', 'Con burbujas abajo', 'Equipo', { every: 1.5, zoom: 0.65 }],
    ['car-glass-slide', 'Cristal: deslizante', 'Destacado', { every: 1.8, second: '', hint: 'Un pie por foto', glass: true, zoom: 0.65 }],
    ['car-glass-deck', 'Cristal: baraja', 'Colección', { every: 1.7, second: '', hint: 'Un pie por foto', glass: true, zoom: 0.65 }],
    ['car-glass-row', 'Cristal: tres en fila', 'Lo más visto', { every: 1.6, second: '', hint: 'Un pie por foto', glass: true, zoom: 0.65 }],
    ['car-glass-orbit', 'Cristal: órbita', 'Tu Marca', { every: 2, glass: true, zoom: 0.65 }],
    ['car-glass-list', 'Cristal: lista', 'Destinos', { every: 1.3, second: 'Punta Cana\nSamaná\nJarabacoa\nSanto Domingo', hint: 'Un nombre por foto', glass: true, zoom: 0.65 }],
    ['car-glass-viewer', 'Cristal: visor completo', 'Mi viaje', { every: 2, second: '', hint: 'Un pie por foto', glass: true, zoom: 1 }],
  ]),
  ...group('Cristal', { glass: true, seconds: 5 })([
    ['lg-chip', 'Etiqueta de cristal', 'Nuevo', { icon: 'sparkles', zoom: 2, size: 1.7 }],
    ['lg-icon', 'Icono de cristal', 'Inicio', { icon: 'house', zoom: 2.1, size: 1.5 }],
    ['lg-input', 'Campo que se escribe', 'Tu correo', { second: 'valeria@correo.com', hint: 'Lo que se escribe', icon: 'mail', zoom: 1.1 }],
    ['lg-toast', 'Aviso corto', 'Guardado', { icon: 'check', zoom: 1.5, size: 1.4 }],
    ['lg-cta', 'Llamada a la acción de cristal', 'Compra ahora', { second: 'Toca aquí', hint: 'Debajo', icon: 'shopping-bag', zoom: 1.2 }],
    ['lg-follow', 'Seguir con foto', 'Valeria Ríos', { second: '@valeriarios\nSeguir\nSiguiendo', hint: 'Usuario, botón y texto al pulsar', photos: 'caras', zoom: 1 }],
    ['lg-banner', 'Anuncio ancho', 'Gran lanzamiento', { second: 'Este viernes a las 8', hint: 'Debajo', icon: 'rocket', zoom: 0.7 }],
    ['lg-countdown', 'Cuenta regresiva de cristal', 'Faltan', { value: 93784, valueName: 'Segundos que faltan', zoom: 1.1 }],
  ]),
]

export const kitKind = (kind: string) => KIT.find((k) => k.kind === kind)

/** Acabados del cristal (media/kit.ts los dibuja). */
export const FINISHES: [id: string, name: string][] = [
  ['cristal', 'Cristal'], ['esmerilado', 'Esmerilado'], ['humo', 'Humo'], ['noche', 'Noche'], ['tinte', 'Teñido'],
  ['degradado', 'Degradado'], ['aurora', 'Aurora'], ['atardecer', 'Atardecer'], ['neon', 'Neón'], ['doble', 'Doble borde'],
  ['gota', 'Gota'], ['hielo', 'Hielo'], ['filo', 'Solo filo'], ['bisel', 'Biselado'],
  // Las versiones oscuras empiezan por «osc».
  ['liquido', 'Liquid glass'], ['oscliquido', 'Oscuro liquid glass'],
  // Solo el fondo desenfocado, sin borde ni brillos.
  ['velo', 'Desenfocado claro'], ['oscvelo', 'Desenfocado oscuro'],
  ['osc', 'Oscuro'], ['oscgrafito', 'Oscuro grafito'], ['oscnegro', 'Oscuro negro'], ['oscazul', 'Oscuro azul'],
  ['oscvino', 'Oscuro vino'], ['oscverde', 'Oscuro verde'], ['oscfilo', 'Oscuro con filo de color'],
]

/** Marcos para las fotos de los carruseles; '' es sin marco. */
export const FRAMES: [id: string, name: string][] = [
  ['', 'Sin marco'], ['blanco', 'Blanco'], ['negro', 'Negro'], ['color', 'De color'], ['cristal', 'De cristal'],
  ['neon', 'Neón'], ['doble', 'Doble línea'], ['capsula', 'Cápsula'], ['sombra', 'Sombra honda'],
]

/** Formas de aparecer, para elegir. */
export const APPEARS: [id: string, name: string][] = [
  ['rebote', 'Rebote'], ['elastico', 'Elástico'], ['resorte', 'Resorte'], ['subir', 'Subir'], ['bajar', 'Bajar'],
  ['izquierda', 'Desde la izquierda'], ['derecha', 'Desde la derecha'], ['zoom', 'Zoom'], ['giro', 'Giro'],
  ['voltear', 'Voltear'], ['desenfoque', 'Desenfoque'], ['fundido', 'Fundido'], ['ninguno', 'Sin animación'],
]

export const LOOPS: [id: string, name: string][] = [
  ['vivo', 'Vivo (flota y brilla)'], ['flotar', 'Flota'], ['latir', 'Late'], ['balanceo', 'Se balancea'], ['rebote', 'Rebota'],
  ['brillo', 'Solo brillo'], ['camara', 'Cámara que se acerca'], ['retira', 'Cámara que se aleja'], ['paneo', 'Cámara que recorre'], ['orbita', 'Cámara que rodea'],
  ['punto', 'Zoom a un detalle y vuelve'], ['mano', 'Cámara en mano'], ['latido', 'Golpes de zoom'], ['quieto', 'Quieto al terminar'],
]
/** Los que mueven la cámara entera: valen también para las piezas con su propia animación. */
export const CAMERA = ['camara', 'retira', 'paneo', 'orbita', 'punto', 'mano', 'latido']
export const BACKS: [id: string, name: string][] = [['', 'Sin fondo propio'], ['foto', 'Tu foto desenfocada'], ['luces', 'Luces desenfocadas'], ['color', 'Color con luces']]

/** Iconos habituales para los botones y tarjetas. */
export const KIT_ICONS = [
  'sparkles', 'zap', 'bell', 'heart', 'star', 'play', 'camera', 'list-music', 'mic', 'send', 'search', 'plus', 'check',
  'shopping-cart', 'shopping-bag', 'gift', 'flame', 'rocket', 'shield', 'lock', 'user', 'users', 'mail', 'phone',
  'video', 'image', 'download', 'share-2', 'map-pin', 'calendar', 'clock', 'settings', 'sun', 'moon', 'globe',
]

/** Más fondos animados (se dibujan en media/backgrounds.ts). */
export const BACKGROUND_NAMES: [kind: string, name: string][] = [
  ['bg-stripes', 'Franjas en diagonal'], ['bg-waves', 'Olas'], ['bg-starfield', 'Viaje entre estrellas'], ['bg-bokeh', 'Bokeh'],
  ['bg-hexagons', 'Panal de luz'], ['bg-synthwave', 'Atardecer retro'], ['bg-triangles', 'Triángulos'], ['bg-tunnel', 'Túnel'],
  ['bg-sunrays', 'Rayos de sol'], ['bg-constellation', 'Constelación'], ['bg-squares', 'Cuadros que suben'], ['bg-rain', 'Lluvia'],
  ['bg-snow', 'Nieve'], ['bg-confetti', 'Confeti'], ['bg-blobs', 'Formas líquidas'], ['bg-checker', 'Ajedrez en marcha'],
  ['bg-rings', 'Anillos que se abren'], ['bg-soundwave', 'Onda de sonido'],
  ['bg-liquid', 'Manchas líquidas claras'], ['bg-liquidnight', 'Resplandor sobre noche'], ['bg-matrix', 'Matriz de puntos'],
]
