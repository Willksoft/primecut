/**
 * Efectos de texto, tarjetas con brillo, listas de avisos que se transforman, mensajes y
 * calendarios. Se dibujan en media/textfx.ts, glow.ts, lists.ts y agenda.ts.
 */
import type { KitGroup, KitKind } from './kit.ts'

type Row = [kind: string, name: string, text: string, extra?: Partial<KitKind>]

const group = (name: KitGroup, base: Partial<KitKind>, rows: Row[]): KitKind[] =>
  rows.map(([kind, label, text, extra]) => ({ zoom: 0.65, seconds: 5, ...base, ...extra, kind, name: label, group: name, text }))

const l = (...lines: string[]) => lines.join('\n')

/** Cómo se pinta la letra de los efectos de texto. */
export const TEXT_PAINTS: [id: string, name: string][] = [
  ['liso', 'Liso'], ['degradado', 'Degradado en marcha'], ['arcoiris', 'Arcoíris'], ['neon', 'Neón'], ['contorno', 'Contorno'], ['relieve', 'Relieve 3D'], ['dos', 'Dos colores'],
]

/** Colores de los efectos y las tarjetas: acento, segundo y letra. */
export const GLOW_THEMES: [id: string, name: string, colors: [string, string, string]][] = [
  ['lima', 'Lima y rosa', ['#c6f432', '#ff3d81', '#ffffff']],
  ['cian', 'Cian y violeta', ['#22e4ff', '#8b5cf6', '#ffffff']],
  ['fuego', 'Fuego', ['#ffb000', '#ff2d55', '#ffffff']],
  ['uva', 'Uva', ['#ff4fd8', '#4b6bff', '#ffffff']],
  ['menta', 'Menta', ['#4fffc2', '#1fa2ff', '#ffffff']],
  ['oro', 'Oro', ['#ffd76a', '#ff8a3d', '#fff6e0']],
  ['hielo', 'Hielo', ['#bfe9ff', '#7aa8ff', '#ffffff']],
  ['blanco', 'Blanco y gris', ['#ffffff', '#9aa0ad', '#ffffff']],
]
const COLORS = [...GLOW_THEMES[0][2]]

/** Chats: lo tuyo, la otra burbuja y la letra. */
export const CHAT_THEMES: [id: string, name: string, colors: [string, string, string]][] = [
  ['verde', 'Verde', ['#25d366', '#ffffff', '#111312']],
  ['azul', 'Azul', ['#0a84ff', '#e9e9eb', '#111312']],
  ['noche', 'Noche', ['#005c4b', '#202c33', '#e9edef']],
  ['violeta', 'Violeta', ['#7c3aed', '#f1ebff', '#1b1033']],
  ['rosa', 'Rosa', ['#ff2d77', '#fff0f5', '#2a0614']],
  ['negro', 'Negro', ['#ffffff', '#1c1c1e', '#f2f2f7']],
]

/** Calendarios: acento, hoja y letra. */
export const CALENDAR_THEMES: [id: string, name: string, colors: [string, string, string]][] = [
  ['rojo', 'Rojo', ['#ff3b30', '#ffffff', '#111312']],
  ['azul', 'Azul', ['#0a84ff', '#ffffff', '#0b1426']],
  ['verde', 'Verde', ['#22b573', '#f5fff9', '#0d2318']],
  ['noche', 'Noche', ['#ff9f0a', '#1c1d24', '#ffffff']],
  ['lima', 'Lima', ['#c6f432', '#14161c', '#ffffff']],
  ['rosa', 'Rosa', ['#ff4d9d', '#fff4f9', '#2a0618']],
]

const text = (kind: string, name: string, sample: string, paint = 'liso'): Row => [kind, name, sample, { style: paint }]

export const EXTRA_KIT: KitKind[] = [
  ...group('Efectos de texto', { zoom: 0.55, seconds: 4.5, colors: COLORS }, [
    text('tf-bounce-up', 'Rebote suave que sube', 'Rebote suave'),
    text('tf-bounce-drop', 'Caen y botan', 'Caen y botan'),
    text('tf-bounce-squash', 'Se aplastan al caer', 'Gelatina'),
    text('tf-bounce-wave', 'Ola continua', 'Siempre en ola', 'degradado'),
    text('tf-bounce-elastic', 'Elástico', 'Elástico'),
    text('tf-bounce-side', 'Palabras desde los lados', 'De un lado y de otro'),
    text('tf-bounce-spin', 'Efecto que entra girando', 'Gira y entra'),
    text('tf-bounce-words', 'Palabra a palabra', 'Una por una'),
    text('tf-bounce-jelly', 'Gelatina', 'Muy blando', 'relieve'),
    text('tf-grad-flow', 'Degradado que fluye', 'Color en marcha', 'degradado'),
    text('tf-grad-sweep', 'El color lo barre', 'Se llena de color', 'degradado'),
    text('tf-grad-rainbow', 'Arcoíris letra a letra', 'Arcoíris', 'arcoiris'),
    text('tf-grad-fill', 'Se llena desde abajo', 'LLENANDO', 'degradado'),
    text('tf-grad-stripes', 'Franjas que corren', 'FRANJAS', 'degradado'),
    text('tf-grad-pulse', 'Pulso desde el centro', 'Latido de color', 'degradado'),
    text('tf-grow-center', 'Crece sin parar', 'Cada vez más', 'degradado'),
    text('tf-grow-letters', 'Letras que crecen', 'Creciendo'),
    text('tf-grow-words', 'Palabras que se agrandan', 'Más grande cada vez'),
    text('tf-grow-giant', 'Crece hasta salirse', 'ENORME'),
    text('tf-grow-stack', 'Líneas cada vez mayores', l('pequeño', 'mediano', 'GRANDE')),
    text('tf-grow-tracking', 'Se abre y crece', 'E X P A N D E'),
    text('tf-grow-tall', 'Se estira hacia arriba', 'ARRIBA'),
    text('tf-grow-breathe', 'Respira', 'Respira conmigo', 'degradado'),
    text('tf-flick-neon', 'Neón que se enciende', 'ABIERTO', 'neon'),
    text('tf-flick-bulb', 'Parpadea entero', 'ATENCIÓN', 'neon'),
    text('tf-flick-glitch', 'Fallo de señal', 'GLITCH'),
    text('tf-flick-strobe', 'Estrobo de colores', 'FIESTA', 'dos'),
    text('tf-flick-broken', 'Una letra que falla', 'HOTEL', 'neon'),
    text('tf-flick-scan', 'Aparece por barrido', 'Conectando', 'degradado'),
    text('tf-reveal-up', 'Sale de una línea y rebota', 'Revelado'),
    text('tf-reveal-box', 'La caja descubre el texto', 'Con caja'),
    text('tf-reveal-split', 'Dos mitades de texto', 'MITADES'),
    text('tf-reveal-circle', 'Círculo que descubre', 'Sorpresa', 'degradado'),
    text('tf-reveal-slices', 'Rebanadas que encajan', 'CORTES'),
    text('tf-reveal-flip', 'Letras que se voltean', 'Volteo'),
    text('tf-reveal-door', 'Se abre desde el centro', 'Ábrete', 'relieve'),
  ]),
  ...group('Tarjetas con brillo', { zoom: 0.65, seconds: 6, colors: COLORS }, [
    ['gw-card', 'Tarjeta con borde de luz', l('Plan Pro', 'Todo lo que necesitas'), { second: 'Empezar ahora', hint: 'El botón' }],
    ['gw-stack', 'Tarjetas apiladas que pasan', 'Novedades', { second: l('Rápido|Edita en minutos', 'Bonito|Plantillas listas', 'Fácil|Sin ser experto'), hint: 'título|frase por línea', every: 1.6, seconds: 7 }],
    ['gw-carousel', 'Carrusel 3D con brillo', 'Colección', { every: 1.8, photos: 'si', seconds: 8 }],
    ['gw-ring', 'Anillo de tarjetas girando', '', { photos: 'si', seconds: 8 }],
    ['gw-fan', 'Abanico que se abre', 'Elige el tuyo', { photos: 'si' }],
    ['gw-flip', 'Tarjeta que se da la vuelta', l('Pasa a verlo', '-40 %'), { second: 'Solo este fin de semana', hint: 'Por detrás' }],
    ['gw-pricing', 'Tres planes, uno encendido', 'Precios', { second: l('Básico|$0', 'Pro|$12', 'Equipo|$29'), hint: 'plan|precio (tres)' }],
    ['gw-feature', 'Rejilla de ventajas', 'Por qué elegirnos', { second: l('zap|Rápido', 'shield|Seguro', 'heart|Fácil', 'star|Premium'), hint: 'icono|frase por línea' }],
    ['gw-profile', 'Perfil con halo', l('Valeria Ríos', 'Creador de contenido'), { second: l('Seguidores|24 k', 'Videos|182', 'Me gusta|1 M'), hint: 'dato|cifra (tres)', photos: 'caras' }],
    ['gw-marquee', 'Cinta sin fin de tarjetas', '', { photos: 'si', seconds: 8 }],
    ['gw-spotlight', 'El foco recorre las tarjetas', 'Destacados', { second: l('Diseño', 'Montaje', 'Sonido', 'Color'), hint: 'Una por línea', every: 1.2 }],
    ['gw-hologram', 'Tarjeta holográfica', l('ACCESO VIP', 'Valeria Ríos'), { second: '2026', hint: 'Dato pequeño' }],
  ]),
  ...group('Notificaciones', { zoom: 0.65, seconds: 6.5, app: 'whatsapp', glass: true }, [
    ['nt-morph', 'Icono que se vuelve lista', '', { second: l('whatsapp|Ana|¿Nos vemos?', 'instagram|carla|le gustó tu foto', 'youtube|Tu Canal|Video nuevo'), hint: 'app|quién|mensaje', seconds: 6.5 }],
    ['nt-pill', 'Píldora que se vuelve tarjeta', l('Ana', '¿Vienes a las 5?'), { second: l('Responder', 'Luego'), hint: 'Los dos botones' }],
    ['nt-depth', 'Pila en 3D que avanza', '', { second: l('whatsapp|Ana|Hola 👋', 'gmail|Tienda|Pedido enviado', 'tiktok|TikTok|10 mil vistas', 'discord|Kai|te mencionó', 'spotify|Spotify|Tu resumen'), hint: 'app|quién|mensaje', every: 1.2 }],
    ['nt-wheel', 'Rueda de avisos', '', { second: l('whatsapp|Ana|Hola', 'instagram|juan_m|te sigue', 'youtube|Pedro|comentó', 'telegram|Canal|Oferta', 'mensajes|Jefe|¿Listo?', 'correo|Cliente|Gracias'), hint: 'app|quién|mensaje', every: 0.9, seconds: 7 }],
    ['nt-shuffle', 'Cambian de orden', '', { second: l('instagram|carla|le gustó', 'whatsapp|Ana|Hola', 'tiktok|TikTok|Tendencia', 'youtube|Canal|En directo'), hint: 'app|quién|mensaje', every: 1.1 }],
    ['nt-swipe', 'Se deslizan y se van', '', { second: l('mensajes|Amigo|Voy en camino', 'correo|Boletín|Novedades', 'calendario|Reunión|A las 4', 'whatsapp|Mamá|Llámame'), hint: 'app|quién|mensaje', every: 1.1 }],
    ['nt-magnet', 'Vuelan y encajan', '', { second: l('whatsapp|Ana|Hola', 'instagram|sofi|😍', 'youtube|Canal|Nuevo', 'gmail|Equipo|Acta', 'twitch|Streamer|En vivo', 'linkedin|Colega|Felicidades'), hint: 'app|quién|mensaje' }],
    ['nt-flip', 'Se voltean una a una', '', { second: l('banco|Banco|Compra aprobada', 'entrega|Entregas|Va en camino', 'salud|Actividad|Meta cumplida'), hint: 'app|quién|mensaje', every: 0.8 }],
    ['nt-center', 'Centro de notificaciones', 'Notificaciones', { second: l('whatsapp|Ana|¿Nos vemos?', 'instagram|carla|le gustó tu foto', 'calendario|Reunión|Hoy a las 4', 'clima|Tiempo|Lluvia en 20 min'), hint: 'app|quién|mensaje' }],
  ]),
  ...group('Mensajes', { zoom: 0.8, seconds: 7, colors: ['#25d366', '#ffffff', '#111312'] }, [
    ['ms-chat', 'Conversación que va llegando', 'Ana', { second: l('<¿Estás ahí?', '>¡Sí! Cuéntame', '<Ya salió el video 🎉', '>¡Qué bien! Pásamelo', '<Mira el enlace'), hint: '< recibido · > enviado, uno por línea', every: 1.1, photos: 'caras' }],
    ['ms-phone', 'Chat dentro del teléfono', 'Soporte', { second: l('<Hola, ¿en qué te ayudo?', '>Quiero hacer un pedido', '<¡Claro! ¿Qué necesitas?', '>Dos de los grandes', '<Anotado ✅'), hint: '< recibido · > enviado', every: 1.1, zoom: 0.9 }],
    ['ms-bubbles', 'Burbujas sueltas', '', { second: l('<¿Viste esto?', '>No, ¿qué es?', '<Algo que te va a gustar'), hint: '< recibido · > enviado', every: 1.2 }],
    ['ms-typing', 'Escribe y envía', 'Escribe un mensaje', { second: 'Nos vemos mañana a las diez 👋', hint: 'Lo que se envía', seconds: 5 }],
    ['ms-reaction', 'Mensaje con reacciones', '¡Lanzamos el viernes! 🚀', { second: l('❤️', '🔥', '👏', '😍'), hint: 'Una reacción por línea', seconds: 5 }],
    ['ms-voice', 'Audios que van y vienen', '', { second: l('<0:08', '>0:15', '<0:04'), hint: '< recibido · > enviado, con su duración', every: 1.6 }],
    ['ms-group', 'Chat de grupo con nombres', 'Equipo creativo', { second: l('Luis|¿Listos?', 'Marta|Un minuto', 'Pedro|Yo ya estoy', 'Sofi|¡Vamos! 💪'), hint: 'nombre|mensaje', every: 1.1 }],
    ['ms-email', 'Correo que se abre', l('Tu pedido está en camino', 'Tienda <hola@tienda.com>'), { second: l('Hola,', 'Ya salió tu paquete.', 'Llega el viernes.'), hint: 'El cuerpo del correo' }],
    ['ms-comments', 'Comentarios que suben', 'Comentarios', { second: l('ana|Increíble 😍', 'juan_m|¿Dónde se compra?', 'carla|Lo necesito', 'pedro|🔥🔥🔥', 'sofi|Ya pedí el mío'), hint: 'quién|comentario', every: 0.8 }],
  ]),
  ...group('Calendario', { zoom: 0.8, seconds: 6, colors: ['#ff3b30', '#ffffff', '#111312'] }, [
    ['cal-month', 'Mes con el día señalado', 'Diciembre 2026', { value: 18, valueName: 'Día señalado', second: 'Gran inauguración', hint: 'Qué pasa ese día' }],
    ['cal-flip', 'Hojas que pasan hasta la fecha', 'DIC', { value: 18, valueName: 'Día', second: 'Reserva la fecha', hint: 'Frase' }],
    ['cal-week', 'La semana con sus citas', 'Esta semana', { second: l('Lun|9:00|Reunión', 'Mar|11:30|Grabación', 'Jue|15:00|Entrega', 'Vie|18:00|Lanzamiento'), hint: 'día|hora|qué' }],
    ['cal-agenda', 'Agenda del día', 'Hoy', { second: l('09:00|Café con el equipo', '11:00|Grabación', '14:00|Edición', '17:30|Publicar'), hint: 'hora|qué por línea', every: 0.7 }],
    ['cal-event', 'Invitación a un evento', l('Noche de estreno', 'Viernes 18 de diciembre'), { second: l('8:00 p. m.', 'Salón principal', 'Confirmar'), hint: 'hora, lugar y botón', seconds: 5 }],
    ['cal-countdown', 'Faltan días', 'Faltan', { value: 12, valueName: 'Días que faltan', second: 'para el gran día', hint: 'Debajo' }],
    ['cal-todo', 'Lista de tareas que se marca', 'Por hacer', { second: l('Escribir el guion', 'Grabar', 'Editar', 'Publicar'), hint: 'Una tarea por línea', every: 0.9 }],
    ['cal-timeline', 'Fechas importantes en línea', 'Hoja de ruta', { second: l('Ene|Idea', 'Mar|Prototipo', 'Jun|Pruebas', 'Dic|Lanzamiento'), hint: 'cuándo|qué', every: 0.8 }],
    ['cal-booking', 'Reservar una hora', 'Elige tu hora', { second: l('9:00', '10:30', '12:00', '15:00', '16:30', '18:00'), value: 3, valueName: 'Cuál se elige', hint: 'Una hora por línea' }],
  ]),
]
