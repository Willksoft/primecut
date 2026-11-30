/**
 * Miles de piezas de cristal y carruseles listos: cada una es una pieza animada con sus textos,
 * su icono y un acabado (cristal) o un marco (carruseles). Se retocan como cualquier gráfico.
 */
import { FINISHES, FRAMES, KIT } from './kit.ts'
import type { Preset } from './presets.ts'

type Content = { name: string; text: string; second?: string; value?: number; icon?: string }

/** Cada contenido en cada acabado. */
function finished(family: string, kind: string, contents: Content[], finishes = FINISHES): Preset[] {
  return contents.flatMap((c, i) =>
    finishes.map(([design, finish]): Preset => ({
      id: `${kind}-${family}-${i}-${design || 'liso'}`,
      name: `${c.name} · ${finish}`,
      family,
      kind,
      design,
      text: c.text,
      ...(c.second !== undefined ? { second: c.second } : {}),
      ...(c.value !== undefined ? { value: c.value } : {}),
      ...(c.icon ? { icon: c.icon } : {}),
    })),
  )
}

/** «texto|icono; texto|icono» → contenidos. */
const pairs = (list: string): [string, string][] => list.split(';').map((p) => p.trim().split('|') as [string, string])
const rows = (list: string): string[][] => list.split(';').map((p) => p.trim().split('|'))
const lines = (list: string) => list.split('/').join('\n')

const ACTIONS = pairs(`Suscribirse|bell; Seguir|user-plus; Comprar|shopping-bag; Al carrito|shopping-cart; Descargar|download; Ver más|arrow-right;
Compartir|share-2; Me gusta|heart; Comentar|message-circle; Guardar|bookmark; Reproducir|play; Reservar|calendar; Registrarse|user-round; Unirse|users;
Enviar|send; Llamar|phone; Escribir|pencil; Visitar|globe; Empezar|rocket; Probar gratis|gift; Pagar|credit-card; Cómo llegar|map-pin; Ver video|video;
Escuchar|headphones; Abrir|external-link; Copiar enlace|link; Activar|zap; Votar|thumbs-up; Pedir ahora|package; Ver precios|tag; Contactar|mail;
Aprender|graduation-cap; Jugar|gamepad-2; Buscar|search; Subir|upload; Confirmar|check; Siguiente|chevron-right; Ofertas|percent; Mi perfil|circle-user-round;
Ayuda|circle-question-mark; Inscribirme|clipboard-check; Ver catálogo|book-open; Agendar cita|calendar-check; Donar|hand-heart; Entrar|log-in; Salir|log-out;
Editar|pen-line; Publicar|megaphone; En vivo|radio; Notificarme|bell-ring; Canjear|ticket; Rastrear pedido|truck; Chatear|messages-square; Ver menú|utensils;
Ordenar comida|chef-hat; Encender|power; Grabar|mic; Tomar foto|camera; Crear|plus; Explorar|compass; Favoritos|star; Ajustes|settings; Filtrar|funnel;
Actualizar|refresh-cw; Imprimir|printer; Adjuntar|paperclip; Escanear|scan; Pedir taxi|car; Ver vuelos|plane; Reservar hotel|hotel; Entrenar|dumbbell;
Meditar|leaf; Leer|book; Invertir|trending-up; Cotizar|calculator; Verificar|shield-check; Desbloquear|lock-open; Premium|crown; Novedades|sparkles;
Tendencias|flame; Premios|trophy; Regalar|gift; Música|list-music; Podcast|mic-vocal; Galería|images; Mapa|map; Horarios|clock; Equipo|users-round;
Soporte|life-buoy; Opiniones|message-square-quote; Responder|reply; Repetir|repeat; Aleatorio|shuffle; Silenciar|volume-x; Volumen|volume-2;
Modo noche|moon; Modo día|sun; Wifi|wifi; Bluetooth|bluetooth; Batería|battery-charging; Nube|cloud; Idioma|languages; Accesibilidad|accessibility`)

const ICONS = pairs(`Inicio|house; Buscar|search; Perfil|user; Ajustes|settings; Avisos|bell; Mensajes|message-circle; Correo|mail; Llamar|phone; Video|video;
Cámara|camera; Fotos|images; Música|list-music; Micrófono|mic; Audífonos|headphones; Play|play; Pausa|pause; Siguiente|skip-forward; Anterior|skip-back;
Me gusta|heart; Favorito|star; Guardar|bookmark; Compartir|share-2; Enviar|send; Descargar|download; Subir|upload; Enlace|link; Mapa|map; Ubicación|map-pin;
Brújula|compass; Calendario|calendar; Reloj|clock; Alarma|alarm-clock; Carrito|shopping-cart; Bolsa|shopping-bag; Tienda|store; Regalo|gift; Etiqueta|tag;
Tarjeta|credit-card; Billetera|wallet; Dinero|banknote; Gráfica|chart-column; Tendencia|trending-up; Cohete|rocket; Rayo|zap; Fuego|flame; Brillos|sparkles;
Corona|crown; Trofeo|trophy; Medalla|medal; Diana|target; Bombilla|lightbulb; Escudo|shield-check; Candado|lock; Llave|key; Ojo|eye; Idea|brain; Chispa|wand-sparkles;
Sol|sun; Luna|moon; Nube|cloud; Lluvia|cloud-rain; Nieve|snowflake; Hoja|leaf; Árbol|trees; Flor|flower-2; Gota|droplet; Ola|waves-horizontal; Montaña|mountain; Café|coffee;
Comida|utensils; Pizza|pizza; Helado|ice-cream-cone; Fruta|apple; Copa|wine; Pastel|cake; Avión|plane; Auto|car; Bici|bike; Barco|ship; Tren|train-front;
Maleta|luggage; Cama|bed; Salud|heart-pulse; Pesas|dumbbell; Médico|stethoscope; Libro|book-open; Escuela|graduation-cap; Pincel|paintbrush; Paleta|palette;
Tijeras|scissors; Código|code; Terminal|terminal; Portátil|laptop; Móvil|smartphone; Reloj inteligente|watch; Pantalla|monitor; Impresora|printer;
Wifi|wifi; Bluetooth|bluetooth; Batería|battery-full; Energía|power; Juego|gamepad-2; Dado|dices; Rompecabezas|puzzle; Mascota|paw-print; Perro|dog; Gato|cat;
Equipo|users; Apretón|handshake; Aplauso|thumbs-up; Risa|party-popper; Fiesta|party-popper; Entrada|ticket; Película|clapperboard; Televisión|tv; Radio|radio;
Periódico|newspaper; Megáfono|megaphone; Bandera|flag; Marcador|map-pinned; Carpeta|folder; Archivo|file-text; Papelera|trash; Más|plus; Listo|check; Cerrar|x`)

const TAGS = pairs(`Nuevo|sparkles; Oferta|percent; Gratis|gift; Top|trophy; Viral|flame; En vivo|radio; Premium|crown; Exclusivo|gem; Últimas|clock; Verificado|badge-check;
Recomendado|thumbs-up; Tendencia|trending-up; Envío gratis|truck; Garantía|shield-check; Hecho a mano|hand; Ecológico|leaf; Edición limitada|star; Preventa|calendar-clock;
Agotado|ban; Disponible|check; Pro|zap; Beta|flask-conical; Tutorial|graduation-cap; Parte 1|list-ordered; Parte 2|list-ordered; Consejo|lightbulb; Importante|triangle-exclamation-point;
Secreto|eye-off; Antes|rotate-ccw; Después|forward; Santo Domingo|map-pin; Santiago|map-pin; Punta Cana|tree-palm; Madrid|map-pin; Nueva York|building; Lunes|calendar;
Viernes|party-popper; Fin de semana|sun; Hoy|calendar-days; Mañana|sunrise; 4K|monitor; HD|tv; Podcast|mic; Entrevista|messages-square; Receta|chef-hat; Moda|shirt;
Deporte|dumbbell; Viajes|plane; Tecnología|cpu; Música|list-music; Cine|clapperboard; Arte|palette; Negocios|briefcase; Finanzas|wallet; Salud|heart-pulse;
Mascotas|paw-print; Cocina|utensils; Gaming|gamepad-2; Educación|book-open; Hogar|house; Belleza|flower-2; Autos|car; Humor|party-popper; Noticias|newspaper`)

const TOASTS = pairs(`Guardado|check; Enviado|send; Copiado|copy; Publicado|megaphone; Descarga lista|download; Pago recibido|banknote; Pedido confirmado|package-check;
Suscripción activa|bell-ring; Añadido al carrito|shopping-cart; Reserva hecha|calendar-check; Foto subida|image-up; Video exportado|clapperboard; Cambios guardados|save;
Conectado|wifi; Batería llena|battery-full; Nuevo seguidor|user-plus; Te dieron me gusta|heart; Mensaje nuevo|message-circle; Meta cumplida|trophy; Nivel superado|medal;
Cupón aplicado|ticket-percent; Envío en camino|truck; Entregado|house; Verificado|badge-check; Contraseña cambiada|key; Archivo eliminado|trash; Sin conexión|wifi-off;
Actualización lista|refresh-cw; Recordatorio creado|alarm-clock; Invitación enviada|mail`)

const CARDS = rows(`Ultrarrápido|zap|Edita, anima y exporta sin esperas.; Todo en uno|layers|Video, audio y gráficos en un solo lugar.; Sin marca de agua|droplet|Tu video, solo con tu marca.;
Seguro|shield-check|Tus archivos nunca salen de tu equipo.; Calidad 4K|monitor|Cada detalle se ve nítido.; Plantillas|layout-template|Empieza con un diseño ya hecho.;
Subtítulos|captions|Se escriben solos a partir de tu voz.; Colaboración|users|Trabaja con tu equipo.; Gratis|gift|Empieza hoy sin pagar nada.; Soporte|life-buoy|Estamos para ayudarte.;
Envío rápido|truck|Recibe tu pedido en 24 horas.; Garantía|badge-check|Doce meses de cobertura.; Pago fácil|credit-card|Paga como prefieras.; Devoluciones|rotate-ccw|Treinta días para cambiar.;
Hecho local|map-pin|Producido en República Dominicana.; Ecológico|leaf|Materiales que cuidan el planeta.; Personalizable|palette|A tu gusto, color por color.; Ligero|feather|Pesa menos de lo que imaginas.;
Resistente|mountain|Pensado para durar.; Silencioso|volume-x|No lo vas a oír.; Inteligente|brain|Aprende cómo trabajas.; Conectado|wifi|Sincroniza todos tus equipos.;
Batería larga|battery-full|Dos días sin cargar.; Pantalla viva|sun|Se ve bien incluso a pleno sol.; Sonido claro|headphones|Escucha cada detalle.; Cámara pro|camera|Fotos que parecen de estudio.;
Cursos|graduation-cap|Aprende a tu ritmo.; Comunidad|messages-square|Miles de creadores como tú.; Recompensas|trophy|Gana puntos con cada compra.; Reservas|calendar-check|Elige día y hora en segundos.;
Menú del día|utensils|Fresco, casero y a buen precio.; Entrenamientos|dumbbell|Rutinas para cada nivel.; Bienestar|heart-pulse|Cuida tu salud cada día.; Viajes|plane|Los mejores destinos, sin enredos.;
Finanzas|wallet|Controla tus gastos de un vistazo.; Inversión|trending-up|Haz crecer tus ahorros.; Mascotas|paw-print|Todo para tu mejor amigo.; Hogar|house|Convierte tu casa en un refugio.;
Eventos|party-popper|Organiza sin estrés.; Lanzamiento|rocket|Lo nuevo ya está aquí.`)

const TITLES = rows(`Presentamos|La nueva colección; Muy pronto|Prepárate; Capítulo uno|El comienzo; Episodio final|Todo cambia; Cómo se hace|Paso a paso; Antes y después|Mira el cambio;
Los 5 mejores|Del año; Tutorial|En menos de 10 minutos; Detrás de cámaras|Así lo grabamos; Preguntas y respuestas|Tú preguntas; Un día conmigo|De la mañana a la noche;
Reseña honesta|Sin filtros; Unboxing|Lo abrimos juntos; Receta fácil|Cinco ingredientes; Rutina|Para empezar bien; Consejo del día|Anota esto; Error común|Que debes evitar;
El secreto|Que nadie te cuenta; Gran estreno|Este viernes; Oferta especial|Solo hoy; Bienvenidos|Qué bueno tenerte; Gracias por ver|Nos vemos pronto;
Nuevo video|Ya disponible; En directo|Únete ahora; Resumen|De la semana; Entrevista|Con alguien especial; Viaje|Rumbo a lo desconocido; Santo Domingo|Zona Colonial;
Punta Cana|El paraíso; Mi historia|Cómo empezó todo; Lección aprendida|Para siempre; Reto aceptado|30 días; Resultado|Increíble; Comparativa|¿Cuál gana?; Top ventas|Lo más pedido;
Última llamada|Se acaba hoy; Feliz cumpleaños|Que cumplas muchos más; Felices fiestas|Con mucho cariño; Año nuevo|Metas nuevas; Se vende|Pregunta sin compromiso`)

const SEARCHES = rows(`cómo editar videos|rápido; recetas fáciles|con pollo; ofertas de hoy|en tecnología; hoteles en Punta Cana|todo incluido; zapatillas deportivas|para correr; ideas para videos|cortos;
tutorial de maquillaje|natural; ejercicios en casa|sin equipo; vuelos baratos|a Madrid; plantas de interior|fáciles de cuidar; música para estudiar|sin letra; decoración de salón|moderna;
cámaras para creadores|económicas; peinados fáciles|en 5 minutos; cómo ahorrar|cada mes; restaurantes cerca|abiertos ahora; películas nuevas|para este fin de semana; regalos originales|para ella;
trabajos remotos|sin experiencia; cursos de inglés|en línea; fondos de pantalla|en 4K; teléfonos nuevos|con buena cámara; rutas de senderismo|cerca de mí; postres sin horno|rápidos;
cómo hacer un logo|gratis; juegos para dos|cooperativos; autos usados|económicos; apartamentos en alquiler|en Santiago; ideas de negocio|con poco dinero; libros recomendados|este año`)

const TOGGLES = pairs(`Modo oscuro|moon; Notificaciones|bell; Modo enfoque|target; Wifi|wifi; Bluetooth|bluetooth; Modo avión|plane; Ubicación|map-pin; Sonido|volume-2; Vibración|vibrate;
Ahorro de batería|battery-low; Actualizar solo|refresh-cw; Subtítulos|captions; Alta calidad|sparkles; Sin anuncios|ban; Modo privado|eye-off; Copia de seguridad|cloud-upload;
Sincronizar|repeat; Reproducción automática|play; Modo niños|baby; Luz nocturna|lightbulb; Micrófono|mic; Cámara|camera; Rastreo|activity; Recordatorios|alarm-clock;
Modo viaje|luggage; Cancelar ruido|headphones; Pago rápido|zap; Doble verificación|shield-check; Mostrar precios|tag; Modo presentación|presentation`)

const STATS = rows(`Seguidores|+|12500; Suscriptores|+|48200; Descargas|+|125000; Ventas del mes|$|8400; Clientes felices|+|3200; Países|+|42; Videos creados|+|960; Horas ahorradas|+|1500;
Pedidos|+|7800; Vistas|+|250000; Ingresos|$|42000; Reseñas|+|1840; Proyectos|+|315; Estudiantes|+|5600; Descuento|-|50; Años de experiencia||12; Tiendas||8; Productos||240;
Me gusta|+|98000; Comentarios|+|4300; Compartidos|+|2100; Kilómetros|+|1200; Calorías||520; Pasos hoy||8400; Ahorro|$|1250; Meta|%|85; Satisfacción|%|98; Tiempo de entrega|h|24;
Miembros|+|17000; Eventos|+|65`)

const PROGRESS = rows(`Subiendo|upload|72; Descargando|download|45; Exportando|clapperboard|88; Instalando|package|63; Cargando|loader|30; Meta del mes|target|74; Batería|battery-charging|91;
Almacenamiento|hard-drive|58; Curso completado|graduation-cap|66; Proyecto|folder|40; Recaudado|hand-heart|82; Entrenamiento|dumbbell|55; Lectura|book-open|37; Ahorro|wallet|69;
Perfil completo|user|90; Actualización|refresh-cw|48; Sincronizando|cloud|25; Procesando|cpu|77; Envío|truck|60; Votos|thumbs-up|84`)

const MENUS: Content[] = [
  ['Pestañas principales', 'lg-tabbar', 'house|Inicio/search|Buscar/plus|Crear/bell|Avisos/user|Yo'],
  ['Pestañas de tienda', 'lg-tabbar', 'store|Tienda/search|Buscar/heart|Deseos/shopping-cart|Carrito/user|Cuenta'],
  ['Pestañas de música', 'lg-tabbar', 'house|Inicio/search|Buscar/list-music|Listas/radio|Radio/user|Yo'],
  ['Pestañas de viajes', 'lg-tabbar', 'map|Mapa/plane|Vuelos/hotel|Hoteles/ticket|Reservas/user|Yo'],
  ['Pestañas de salud', 'lg-tabbar', 'activity|Hoy/dumbbell|Rutinas/utensils|Comidas/chart-column|Avance/user|Yo'],
  ['Pestañas de comida', 'lg-tabbar', 'utensils|Menú/search|Buscar/shopping-bag|Pedido/truck|Envío/user|Yo'],
  ['Dock creativo', 'lg-dock', 'camera/images/list-music/palette/scissors/clapperboard'],
  ['Dock de trabajo', 'lg-dock', 'mail/calendar/folder/file-text/chart-column/settings'],
  ['Dock social', 'lg-dock', 'message-circle/heart/camera/video/users/bell'],
  ['Dock de viaje', 'lg-dock', 'map/plane/hotel/car/utensils/camera'],
  ['Botones sociales', 'lg-circles', 'heart/message-circle/send/bookmark'],
  ['Botones de llamada', 'lg-circles', 'mic/video/volume-2/phone'],
  ['Botones de música', 'lg-circles', 'skip-back/play/skip-forward/heart'],
  ['Botones de edición', 'lg-circles', 'scissors/palette/type/list-music'],
  ['Crear contenido', 'lg-fab', 'camera/image/mic/file-text'],
  ['Compartir', 'lg-fab', 'mail/message-circle/link/download'],
  ['Menú del sitio', 'lg-buttons', 'Inicio/Explorar/Favoritos/Perfil'],
  ['Menú de tienda', 'lg-buttons', 'Novedades/Ofertas/Colecciones/Contacto'],
  ['Menú de curso', 'lg-buttons', 'Lección 1/Lección 2/Lección 3/Examen'],
  ['Opciones', 'lg-buttons', 'Opción A/Opción B/Opción C'],
  ['Vista por tiempo', 'lg-segmented', 'Día/Semana/Mes'],
  ['Tipo de contenido', 'lg-segmented', 'Fotos/Videos/Música'],
  ['Planes', 'lg-segmented', 'Mensual/Anual'],
  ['Tallas', 'lg-segmented', 'S/M/L/XL'],
  ['Acciones de archivo', 'lg-menu', 'copy|Copiar/share-2|Compartir/star|Favorito/trash|Eliminar'],
  ['Acciones de publicación', 'lg-menu', 'pen-line|Editar/bookmark|Guardar/link|Copiar enlace/flag|Reportar'],
  ['Acciones de cuenta', 'lg-menu', 'user|Perfil/settings|Ajustes/life-buoy|Ayuda/log-out|Salir'],
  ['Ventajas de la app', 'lg-features', 'zap|Rápido/shield|Seguro/sparkles|Fácil'],
  ['Ventajas de tienda', 'lg-features', 'truck|Envío gratis/rotate-ccw|Devoluciones/credit-card|Pago seguro'],
  ['Ventajas de curso', 'lg-features', 'video|Clases/users|Comunidad/badge-check|Certificado'],
  ['Barra superior de marca', 'lg-header', 'Inicio/Productos/Precios/Contacto'],
  ['Barra superior de portafolio', 'lg-header', 'Trabajos/Sobre mí/Blog/Hablemos'],
  ['Reacciones', 'lg-reactions', '👍/❤️/😂/😮/😢/🔥'],
  ['Reacciones de fiesta', 'lg-reactions', '🎉/🥳/👏/💯/🙌/✨'],
  ['Reacciones de comida', 'lg-reactions', '😋/🍕/🍔/🌮/🍰/☕'],
].map(([name, kind, second]) => ({ name, text: kind === 'lg-header' ? 'Tu Marca' : '', second: lines(second), icon: kind }))

const PEOPLE = rows(`Ana Pérez|@anaperez; Luis García|@luisg; Marta Díaz|@martadiaz; Pedro Ruiz|@pedror; Camila Santos|@camis; Rafael Núñez|@rafa; Yesenia Mejía|@yese; Marcos Rosario|@marcosr;
Paola Jiménez|@paoj; Andrés Guzmán|@andresg; Laura Medina|@lauram; Carlos Peralta|@cperalta; Sofía Castillo|@sofic; José Almonte|@josea; Carolina Féliz|@caro; Daniel Reyes|@danir;
Valeria Ríos|@valeriarios; Tu Marca|@tumarca; Estudio Creativo|@estudio; Canal Oficial|@oficial`)

const SHORT = FINISHES.filter(([id]) => ['cristal', 'esmerilado', 'humo', 'tinte', 'degradado', 'aurora', 'neon', 'doble', 'gota', 'bisel'].includes(id) || id.startsWith('osc'))

export const GLASS_PRESETS: Preset[] = [
  ...finished('Botones', 'lg-button', ACTIONS.map(([text, icon]) => ({ name: text, text, icon }))),
  ...finished('Iconos', 'lg-icon', ICONS.map(([text, icon]) => ({ name: text, text, icon }))),
  ...finished('Etiquetas', 'lg-chip', TAGS.map(([text, icon]) => ({ name: text, text, icon }))),
  ...finished('Avisos', 'lg-toast', TOASTS.map(([text, icon]) => ({ name: text, text, icon }))),
  ...finished('Notificaciones', 'lg-notify', TOASTS.map(([text, icon]) => ({ name: text, text, icon, second: 'Toca para ver los detalles\nahora' })), SHORT),
  ...finished('Llamadas a la acción', 'lg-cta', ACTIONS.slice(0, 50).map(([text, icon]) => ({ name: text, text, icon, second: 'Toca aquí' }))),
  ...finished('Tarjetas', 'lg-card', CARDS.map(([text, icon, second]) => ({ name: text, text, icon, second }))),
  ...finished('Anuncios anchos', 'lg-banner', CARDS.map(([text, icon, second]) => ({ name: text, text, icon, second })), SHORT),
  ...finished('Títulos', 'lg-title', TITLES.map(([text, second]) => ({ name: text, text, second })), SHORT),
  ...finished('Rótulos', 'low-glass', PEOPLE.map(([text, second]) => ({ name: text, text, second }))),
  ...finished('Seguir', 'lg-follow', PEOPLE.map(([text, handle]) => ({ name: text, text, second: `${handle}\nSeguir\nSiguiendo` }))),
  ...finished('Buscadores', 'lg-search', SEARCHES.map(([text, more]) => ({ name: text, text, second: `${text} ${more}\n${text} paso a paso\n${text} para principiantes` })), SHORT),
  ...finished('Campos de texto', 'lg-input', SEARCHES.map(([text, more]) => ({ name: text, text: 'Escribe aquí', second: `${text} ${more}`, icon: 'pen-line' })), SHORT),
  ...finished('Interruptores', 'lg-toggle', TOGGLES.map(([text]) => ({ name: text, text }))),
  ...finished('Cifras', 'lg-stat', STATS.map(([text, second, value]) => ({ name: text, text, second, value: Number(value) }))),
  ...finished('Progreso', 'lg-ring', PROGRESS.map(([text, , value]) => ({ name: text, text, value: Number(value) }))),
  ...finished('Deslizadores', 'lg-slider', PROGRESS.map(([text, , value]) => ({ name: text, text, value: Number(value) })), SHORT),
  ...MENUS.flatMap((m, i) =>
    finished('Menús y barras', m.icon!, [{ name: m.name, text: m.text, second: m.second }]).map((p) => ({ ...p, id: `${p.id}-${i}` })),
  ),
]

/** Carruseles listos: cada tipo con cada marco (los de cristal, con cada acabado). */
export const CAROUSEL_PRESETS: Preset[] = KIT.filter((k) => k.group === 'Carruseles').flatMap((k) =>
  (k.glass ? FINISHES : FRAMES).map(([design, label]): Preset => ({
    id: `${k.kind}-${design || 'liso'}`,
    name: `${k.name} · ${label}`,
    family: k.glass ? 'De cristal' : label,
    kind: k.kind,
    design,
    text: k.text,
    ...(k.second ? { second: k.second } : {}),
  })),
)

export const familiesOf = (presets: Preset[]) => [...new Set(presets.map((p) => p.family))]

const CURSORS: [string, string][] = [['flecha', 'Flecha oscura'], ['blanca', 'Flecha blanca'], ['acento', 'Flecha de color'], ['mano', 'Mano que señala'], ['abierta', 'Mano abierta'], ['puno', 'Mano que agarra'], ['toque', 'Toque']]
const EFFECTS: [string, string][] = [['ondas', 'Ondas'], ['anillos', 'Anillos'], ['cuadros', 'Cuadros'], ['chispas', 'Chispas'], ['choque', 'Onda de choque'], ['brillo', 'Destello']]
const FROM: [string, string][] = [['br', 'desde abajo derecha'], ['bl', 'desde abajo izquierda'], ['tr', 'desde arriba derecha'], ['tl', 'desde arriba izquierda']]

export const CLICK_PRESETS: Preset[] = CURSORS.flatMap(([cursor, family]) =>
  EFFECTS.flatMap(([effect, name]) =>
    FROM.map(([from, where]): Preset => ({ id: `cl-${cursor}-${effect}-${from}`, name: `${name} ${where}`, family, kind: 'cl-click', design: `${cursor}|${effect}|${from}`, text: '' })),
  ),
)
