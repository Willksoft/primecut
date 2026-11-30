/**
 * Piezas del video «arquitecto de agentes» (horizontal). Se dibujan en media/architect.ts.
 * Colores: acento, tarjeta y tinta. Las que enseñan personas usan tus fotos.
 */
import type { KitKind } from './kit.ts'

type Row = [kind: string, name: string, text: string, extra?: Partial<Omit<KitKind, 'kind' | 'name' | 'group' | 'text'>>]

const l = (...lines: string[]) => lines.join('\n')

const LIGHT = ['#6a6fd0', '#ffffff', '#141416']
const DARK = ['#6f8cff', '#19191c', '#f2f2f4']

const rows: Row[] = [
  ['ar-map', 'Etiquetas alrededor de un cuadro', 'Tus agentes', { colors: LIGHT, seconds: 4.2, second: l('Reembolsos', 'Verificar identidad', 'Cita agendada', 'Muchas llamadas', 'Aviso de seguridad', 'Escribir al cliente', 'Resolver dudas', 'Búsqueda', 'Pasar a una persona'), hint: 'Una etiqueta por línea' }],
  ['ar-mark', 'Icono que abre la marca', 'Tu Marca|Agentes|Arquitecto', { colors: LIGHT, seconds: 4 }],
  ['ar-chip', 'Caja grande con etiqueta', '¿Por qué piden hablar con una persona?', { colors: LIGHT, second: 'Agente de soporte', hint: 'Etiqueta de arriba', seconds: 3.4 }],
  ['ar-board', 'Tablero de paneles oscuros', 'Herramientas', { colors: DARK, seconds: 2.4, second: l('Pasar a un número', 'Pasar a otro agente', 'Terminar la llamada', 'Detectar idioma', 'Dejar un mensaje'), hint: 'Una herramienta por línea' }],
  ['ar-insight', 'Conclusión, propuesta y respuesta', 'El 62 % pide una persona justo después de no encontrar su cuenta.', { colors: LIGHT, seconds: 4, second: l('Propuesta: un nuevo procedimiento', 'Pedir correo y número de pedido cuando falle', '¡Genial! Usa el CRM para buscar y envía la confirmación'), hint: 'Título, detalle y respuesta' }],
  ['ar-icongrid', 'Icono en la cruz de guías', '', { colors: ['#8a4fd6', '#ffffff', '#141416'], seconds: 1.8, every: 0.45, second: l('message-circle', 'search', 'wrench', 'phone'), hint: 'Un icono por línea' }],
  ['ar-approve', 'Rechazar o aprobar con clic', 'Aprobar', { colors: LIGHT, second: 'Rechazar', hint: 'El otro botón', seconds: 1.6 }],
  ['ar-gallery', 'Fotos con llamadas que se alejan', '', { colors: LIGHT, photos: 'si', seconds: 4.4, second: l('Claro, te cuento los precios.', 'Consultando precios…', 'Quedó agendado.'), hint: 'Globos de conversación' }],
  ['ar-scan', 'Puntos que analizan', 'Analizando conversaciones…', { colors: DARK, seconds: 2.4 }],
  ['ar-doc', 'Ficha de un procedimiento', 'Verificación alternativa', { colors: ['#d6455f', '#ffffff', '#141416'], seconds: 2.6, second: l('Se usa cuando falla la búsqueda de la cuenta.', 'Herramientas|enviar_confirmacion|añadida', 'Modelo|rápido → preciso', 'Turnos|esperar más → normal', 'Límites|preguntas fuera de tema|activado'), hint: 'Resumen y luego apartado|cambio' }],
  ['ar-proposals', 'Tabla de propuestas', 'Propuestas', { colors: LIGHT, seconds: 2.4, second: l('Añadir verificación alternativa|Experimento|Pendiente', 'Actualizar la política de devoluciones|Experimento|Pendiente', 'Ajustar límites fuera de tema|Manual|Pendiente'), hint: 'qué|tipo|estado' }],
  ['ar-mosaic', 'Mosaico de cuadros y paneles', '', { colors: ['#8f2553', '#8ea6c4', '#f2f2f4'], seconds: 3, second: l('Evaluando respuestas', 'Pruebas en marcha', 'Revisando límites'), hint: 'Textos de los paneles' }],
  ['ar-pill', 'Píldora con esfera', 'Pregunta al Arquitecto', { colors: ['#a3285e', '#ffffff', '#141416'], seconds: 1.8 }],
  ['ar-attach', 'Dictar y soltar archivos', 'Necesito un agente que agende citas y responda dudas. Mira los documentos que te paso. Ah, y la mitad de quienes llaman prefieren español.', { colors: ['#e5322d', '#ffffff', '#141416'], seconds: 9.4, second: l('PDF', 'PDF', 'DOC'), hint: 'Un archivo por línea' }],
  ['ar-settings', 'Panel de idiomas', 'Idioma del agente', { colors: LIGHT, seconds: 2, second: l('Elige el idioma en el que hablará.', 'Español|Predeterminado', 'Inglés'), hint: 'Ayuda e idiomas (nombre|etiqueta)' }],
  ['ar-prompt', 'Instrucciones que se escriben', 'Agente', { colors: LIGHT, seconds: 2.6, second: 'Contestas las llamadas de una clínica veterinaria. Eres cálida, paciente y eficiente, y hablas como una persona. Tu trabajo es reservar, cambiar y cancelar citas.', hint: 'Las instrucciones' }],
  ['ar-standards', 'Frase sobre trama oscura', 'con el nivel que tú marcas', { colors: DARK, seconds: 2.2 }],
  ['ar-people', 'Tres fotos con palabras', '', { colors: DARK, photos: 'si', seconds: 2.4, second: l('Para', 'clientes', 'de verdad'), hint: 'Una palabra por foto' }],
  ['ar-wall', 'Muro de fotos', '', { colors: LIGHT, photos: 'si', seconds: 1.8 }],
  ['ar-connect', 'Conecta con… (cambia la palabra)', 'Conecta el Arquitecto con', { colors: ['#ffffff', '#ffffff', '#ffffff'], seconds: 4, every: 1, second: l('tu asistente', 'tu editor de código', 'tu CRM', 'tu bot', 'tu chat'), hint: 'Una opción por línea' }],
  ['ar-improve', 'Esfera entre dos palabras', 'Mejora|tus agentes', { colors: ['#2b4a8f', '#a9c4dc', '#141416'], seconds: 2.4 }],
  ['ar-dots', 'Frase sobre esfera de puntos', 'Lleva la atención al cliente más lejos', { colors: LIGHT, seconds: 2.4 }],
]

export const ARCHITECT_KIT: KitKind[] = rows.map(([kind, name, text, extra]) => ({ zoom: 0.9, seconds: 4, ...extra, kind, name, group: 'Nuevos', text }))

export const ARCHITECT_DARK = ['ar-board', 'ar-scan', 'ar-standards', 'ar-people', 'ar-connect', 'ar-mosaic']
