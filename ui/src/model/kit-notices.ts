/** Notificaciones animadas (se dibujan en media/notifications.ts). */
import type { KitKind } from './kit.ts'

const SEVERAL = 'Una por línea: app|quién|mensaje'
const l = (...lines: string[]) => lines.join('\n')

type Row = [kind: string, name: string, app: string, text: string, extra?: Partial<KitKind>]
const rows: Row[] = [
  ['nt-banner', 'Aviso que baja', 'whatsapp', l('Ana', '¿Nos vemos hoy a las 5?'), { y: 0.18 }],
  ['nt-stack', 'Avisos apilados (notificaciones)', 'whatsapp', '', { second: l('whatsapp|Ana|¿Nos vemos hoy?', 'instagram|carla.design|le gustó tu publicación', 'youtube|Tu Canal|Video nuevo', 'gmail|Tienda|Tu pedido ha salido'), hint: SEVERAL, every: 0.8, seconds: 6 }],
  ['nt-lock', 'Pantalla bloqueada', 'whatsapp', l('9:41', 'Hoy'), { second: l('whatsapp|Ana|¿Nos vemos hoy?', 'instagram|carla|le gustó tu foto', 'tiktok|TikTok|10 mil vistas', 'calendario|Reunión|Hoy a las 4'), hint: SEVERAL, every: 0.7, seconds: 6, photos: 'caras' }],
  ['nt-island', 'Isla que se estira', 'spotify', l('Luz de noche', 'Tu Banda'), { y: 0.14 }],
  ['nt-chat', 'Mensaje y respuesta', 'whatsapp', l('Ana', '¿Vienes mañana?'), { second: '¡Claro que sí!', hint: 'La respuesta', photos: 'caras', seconds: 5.5 }],
  ['nt-call', 'Llamada entrante (aviso)', 'whatsapp', 'Mamá', { photos: 'caras', y: 0.18 }],
  ['nt-group', 'Grupo que se abre', 'whatsapp', '', { second: l('Ana|¿Vienes?', 'Luis|Ya llegué', 'Marta|Mira estas fotos', 'Equipo|Reunión movida'), hint: 'quién|mensaje, o app|quién|mensaje', seconds: 5 }],
  ['nt-toast', 'Píldora corta', 'instagram', l('juan_m', 'comenzó a seguirte'), { y: 0.16, seconds: 4 }],
  ['nt-badge', 'Globo que sube', 'instagram', 'Tus mensajes', { value: 99, valueName: 'Hasta cuántos cuenta' }],
  ['nt-like', 'Me gusta con corazones', 'instagram', l('carla.design', 'le gustó tu publicación'), {}],
  ['nt-follow', 'Nuevo seguidor y botón', 'instagram', l('juan_m', 'comenzó a seguirte'), { second: l('Seguir', 'Siguiendo'), hint: 'Botón y texto al pulsar', photos: 'caras' }],
  ['nt-live', 'Está en directo', 'youtube', l('Tu Canal', 'Entra ya, estamos empezando'), { value: 1240, valueName: 'Personas viendo', photos: 'caras' }],
  ['nt-reminder', 'Recordatorio con botones', 'calendario', l('Reunión de equipo', 'Hoy a las 4:00 p. m.'), { second: l('Posponer', 'Aceptar'), hint: 'Los dos botones' }],
  ['nt-progress', 'Subida con barra', 'youtube', l('Subiendo tu video', 'No cierres la aplicación'), { second: '¡Publicado!', hint: 'Al terminar', seconds: 5.5 }],
  ['nt-rain', 'Lluvia de avisos', 'whatsapp', '', { second: l('whatsapp|Ana|¿Viste esto?', 'instagram|sofi|¡qué belleza!', 'tiktok|TikTok|Eres tendencia', 'gmail|Tienda|Nuevo pedido', 'youtube|Pedro|respondió'), hint: SEVERAL, seconds: 6, zoom: 1 }],
  ['nt-desktop', 'Avisos de computadora', 'correo', '', { second: l('correo|Cliente|Re: presupuesto', 'discord|Kai|te mencionó', 'calendario|Reunión|En 10 minutos'), hint: SEVERAL, every: 1, x: 0.8, y: 0.68, seconds: 6 }],
  ['nt-typing', 'Escribiendo… y llega', 'messenger', l('Diego', '¿Ya viste esto?'), {}],
  ['nt-voice', 'Nota de voz', 'whatsapp', l('Paola', '0:14'), { photos: 'caras', seconds: 6 }],
  ['nt-photo', 'Aviso con foto', 'instagram', l('tumarca', 'publicó una foto nueva'), { photos: 'si' }],
  ['nt-music', 'Sonando ahora', 'spotify', l('Luz de noche', 'Tu Banda'), { photos: 'si', seconds: 6 }],
]

export const NOTICE_KIT: KitKind[] = rows.map(([kind, name, app, text, extra]) => ({
  zoom: 0.7,
  seconds: 4.5,
  glass: true,
  app,
  ...extra,
  kind,
  name,
  group: 'Notificaciones',
  text,
}))
