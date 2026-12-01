/**
 * Aplicaciones de las notificaciones: nombre, colores y mensajes de ejemplo. Sus iconos se
 * dibujan en media/appicons.ts. No están las de bancos ni pagos con marca: un aviso así
 * serviría para falsear un comprobante.
 */
export interface App {
  id: string
  name: string
  /** Uno o varios colores del fondo del icono. */
  colors: string[]
  /** [quién o qué, mensaje] */
  samples: [string, string][]
}

const app = (id: string, name: string, colors: string, ...samples: string[]): App => ({
  id,
  name,
  colors: colors.split(' '),
  samples: samples.map((s) => s.split('|') as [string, string]),
})

export const APPS: App[] = [
  app('whatsapp', 'WhatsApp', '#25d366 #128c4a', 'Ana|¿Nos vemos hoy a las 5?', 'Mamá|No olvides llamarme 💛', 'Equipo|Carlos: ya está listo el video', 'Cliente|¡Me encantó! Quiero dos más'),
  app('instagram', 'Instagram', '#fdc468 #e1306c #833ab4', 'carla.design|le gustó tu publicación', 'juan_m|comenzó a seguirte', 'sofi|comentó: ¡qué belleza! 😍', 'tumarca|publicó una historia nueva'),
  app('tiktok', 'TikTok', '#101014 #101014', 'TikTok|Tu video llegó a 10 mil vistas', 'luis.art|empezó a seguirte', 'maria|comentó tu video', 'TikTok|Eres tendencia hoy 🔥'),
  app('youtube', 'YouTube', '#ff0033 #cc0000', 'Tu Canal|Video nuevo: no te lo pierdas', 'YouTube|¡Llegaste a 1000 suscriptores!', 'Pedro|respondió a tu comentario', 'Tu Canal|Está en directo ahora'),
  app('facebook', 'Facebook', '#1877f2 #0b5fcc', 'Laura|te etiquetó en una foto', 'Grupo del barrio|12 publicaciones nuevas', 'Marta|reaccionó a tu publicación', 'Eventos|Mañana: feria de emprendedores'),
  app('messenger', 'Messenger', '#00b2ff #006aff #a033ff', 'Diego|¿Ya viste esto?', 'Paola|Te mandé las fotos', 'Familia|Rosa: llego en 10', 'Andrés|👍'),
  app('telegram', 'Telegram', '#37bbfe #007dbb', 'Canal de ofertas|-50% solo por hoy', 'Marcos|Archivo recibido: guion.pdf', 'Noticias|Última hora', 'Grupo|Nueva reunión creada'),
  app('x', 'X', '#000000 #14171a', '@tumarca|publicó: ¡ya disponible!', 'Elena|reposteó tu publicación', 'X|Tendencia en tu zona', '@amigo|te mencionó'),
  app('snapchat', 'Snapchat', '#fffc00 #ffe600', 'Karla|te envió un snap', 'Tomás|está escribiendo…', 'Snapchat|Mantén tu racha 🔥', 'Nina|añadió a su historia'),
  app('spotify', 'Spotify', '#1ed760 #149c46', 'Spotify|Tu resumen de la semana', 'Lanzamiento|Canción nueva de tu artista', 'Playlist|Se añadieron 5 temas', 'Podcast|Episodio nuevo disponible'),
  app('gmail', 'Gmail', '#ffffff #f1f3f4', 'Recursos Humanos|Confirmación de entrevista', 'Soporte|Tu solicitud fue resuelta', 'Tienda|Tu pedido ha salido', 'Equipo|Resumen de la reunión'),
  app('discord', 'Discord', '#5865f2 #404eed', 'servidor|#general: nueva encuesta', 'Kai|te mencionó', 'Evento|Empieza en 15 minutos', 'Mod|Bienvenido al servidor'),
  app('twitch', 'Twitch', '#9146ff #772ce8', 'Streamer|está en directo', 'Twitch|Nuevo seguidor', 'Chat|¡Raid de 120 personas!', 'Clip|Tu clip se está viendo'),
  app('linkedin', 'LinkedIn', '#0a66c2 #004182', 'Reclutadora|quiere conectar contigo', 'LinkedIn|Apareciste en 12 búsquedas', 'Colega|celebra un nuevo empleo', 'Empresa|publicó una vacante'),
  app('pinterest', 'Pinterest', '#e60023 #b5001b', 'Pinterest|Ideas para tu cocina', 'Lía|guardó tu pin', 'Tableros|Pines nuevos para ti', 'Tendencia|Colores de la temporada'),
  app('threads', 'Threads', '#000000 #1c1c1e', 'amiga|respondió a tu hilo', 'Threads|Conversación popular', 'marca|publicó una novedad', 'lector|te citó'),
  app('reddit', 'Reddit', '#ff4500 #d93a00', 'r/diseño|Tu publicación subió a portada', 'u/ana|respondió tu comentario', 'Reddit|100 votos a favor', 'r/video|Hilo nuevo popular'),
  app('mensajes', 'Mensajes', '#34c759 #28a745', 'Jefe|¿Puedes revisar el informe?', '+1 809 555 0134|Tu código es 482913', 'Amigo|Voy en camino', 'Farmacia|Tu receta está lista'),
  app('telefono', 'Teléfono', '#34c759 #1f9d4a', 'Mamá|Llamada perdida', 'Oficina|Llamada entrante', 'Desconocido|Mensaje de voz nuevo', 'Papá|Llamada perdida (2)'),
  app('correo', 'Correo', '#3aa0ff #0a66e0', 'Boletín|Las novedades del mes', 'Contabilidad|Factura adjunta', 'Reservas|Tu cita quedó confirmada', 'Cliente|Re: presupuesto'),
  app('calendario', 'Calendario', '#ffffff #f2f2f4', 'Reunión|Hoy a las 4:00 p. m.', 'Cumpleaños|Mañana: Sofía 🎂', 'Entrega|Vence el viernes', 'Clase|Empieza en 10 minutos'),
  app('banco', 'Banco', '#14213d #0b1426', 'Banco|Recibiste una transferencia', 'Banco|Compra aprobada', 'Ahorro|¡Meta alcanzada!', 'Banco|Tu estado de cuenta está listo'),
  app('tienda', 'Tienda', '#ff7a45 #ff3d81', 'Tu Tienda|Nuevo pedido recibido', 'Tu Tienda|Alguien añadió al carrito', 'Oferta|Termina esta noche', 'Tu Tienda|Venta número 100 🎉'),
  app('entrega', 'Entregas', '#ffb020 #f08c00', 'Entregas|Tu pedido está cerca', 'Entregas|Repartidor en la puerta', 'Paquete|Entregado', 'Entregas|Califica tu pedido'),
  app('salud', 'Salud', '#ff375f #d6204a', 'Actividad|Cerraste tus anillos', 'Agua|Hora de hidratarte', 'Sueño|Dormiste 7 h 40 min', 'Pasos|10 000 pasos hoy'),
  app('clima', 'Tiempo', '#4aa8ff #1b6fd1', 'Tiempo|Lluvia en 20 minutos', 'Alerta|Calor fuerte hoy', 'Mañana|Soleado, 30°', 'Santo Domingo|29° y despejado'),
  app('fotos', 'Fotos', '#ffffff #f2f2f4', 'Fotos|Un recuerdo de hace un año', 'Álbum|Lía añadió 8 fotos', 'Fotos|Tu video está listo', 'Compartido|Álbum nuevo'),
  app('juego', 'Juegos', '#7b2cff #4b2cff', 'Juego|¡Tu energía está llena!', 'Reto|Te superaron en la tabla', 'Premio|Recompensa diaria', 'Amigo|te invita a jugar'),
]

export const appOf = (id: string | undefined): App | undefined => {
  if (!id) return undefined
  const wanted = id.trim().toLowerCase()
  return APPS.find((a) => a.id === wanted || a.name.toLowerCase() === wanted)
}

/** Cómo se pinta la tarjeta. */
export const SKINS: [id: string, name: string][] = [
  ['claro', 'Claro'], ['oscuro', 'Oscuro'], ['liquido', 'Liquid glass'], ['liquido-oscuro', 'Liquid glass oscuro'],
  ['velo', 'Desenfocado claro'], ['velo-oscuro', 'Desenfocado oscuro'],
  ['cristal', 'Cristal'], ['cristal-oscuro', 'Cristal oscuro'], ['color', 'Del color de la app'],
]
