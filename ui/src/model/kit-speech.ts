/**
 * Piezas del video «motor de voz» (vertical, en blanco y negro). Se dibujan en media/speech.ts.
 * Colores: acento, tarjeta y tinta.
 */
import type { KitKind } from './kit.ts'

type Row = [kind: string, name: string, text: string, extra?: Partial<Omit<KitKind, 'kind' | 'name' | 'group' | 'text'>>]

const l = (...lines: string[]) => lines.join('\n')

const LIGHT = ['#2a2a2a', '#ffffff', '#111111']
const DARK = ['#9a9a9a', '#1c1c1c', '#f4f4f4']

const rows: Row[] = [
  ['se-brand', 'Barras grises que se vuelven marca', 'Tu Marca|Motor de voz', { colors: LIGHT, seconds: 4 }],
  ['se-ask', 'Mensaje con interruptor y llamada', 'Necesito cambiar la fecha de mi entrega, ¿puede ser el jueves?', { colors: DARK, second: 'Motor de voz', hint: 'Nombre del interruptor', seconds: 3 }],
  ['se-orb', 'Esfera que escucha', 'Necesito cambiar la fecha de mi entrega, ¿puede ser el jueves?', { colors: DARK, seconds: 5 }],
  ['se-reply', 'Esfera que contesta', 'Listo: lo pasé al jueves entre las 2 y las 4. Te llegará un mensaje de confirmación.', { colors: DARK, seconds: 5 }],
  ['se-pills', 'Funciones que caen en píldoras', '', { colors: DARK, seconds: 2.4, second: l('Voz a texto', 'Turnos al hablar', 'Detección de voz', 'Texto a voz', 'Detección de interrupciones'), hint: 'Una función por línea (hasta 6)' }],
  ['se-blocks', 'Píldoras que forman un tablero', '', { colors: DARK, seconds: 2, second: l('Voz a texto', 'Turnos al hablar', 'Detección de voz', 'Texto a voz', 'Detección de interrupciones'), hint: 'Cinco bloques, uno por línea' }],
  ['se-engine', 'Motor conectado a tu agente', 'Motor de voz', { colors: DARK, second: l('Tu agente', 'Escribe un mensaje…'), hint: 'Nombre del agente y texto de la caja', seconds: 4 }],
  ['se-stack', 'Arquitectura que se arma', 'Tu agente', { colors: LIGHT, seconds: 4, second: l('Instrucciones|Conocimiento|Búsqueda', 'Modelo de lenguaje', 'Flujos y rutas', 'Integraciones|CRM|Soporte|Facturación|Cualquier sistema o API'), hint: 'Tres celdas, dos franjas y la columna' }],
  ['se-bubble', 'Globo que se escribe grande', 'Gracias por escribirnos.', { colors: LIGHT, seconds: 2.4 }],
  ['se-languages', 'Nube de idiomas', 'Gracias por escribirnos.', { colors: LIGHT, seconds: 3, second: l('Grazie, sono felice', 'Un instant, s’il vous plaît.', '¿Tienes el número de pedido?', 'Posso ajudar em mais alguma coisa?', '이메일 주소가 어떻게 되세요?', '您的邮箱地址是什么？', 'आपका ईमेल क्या है?', 'Behöver du något?', 'Obrigado por entrar em contato.', 'Благодаря, че се свързахте.', 'Звісно, я допоможу.', 'Oczywiście, chętnie pomogę.'), hint: 'Un saludo por línea' }],
  ['se-waves', 'Frase entre ondas', 'Transcripción líder del sector', { colors: LIGHT, seconds: 2.6 }],
  ['se-orbit', 'Órbita con etiquetas', '', { colors: LIGHT, seconds: 5.5, second: l('Turnos|naturales', 'Detección|de voz', 'Manejo de|interrupciones'), hint: 'línea de arriba|línea de abajo (hasta 3)' }],
  ['se-secured', 'Esfera protegida', 'Protegido', { colors: LIGHT, seconds: 2.6 }],
  ['se-signoff', 'Cierre: esfera, marca y web', 'Tu Marca|API', { colors: LIGHT, seconds: 8.7, second: l('Tu Marca|Labs', 'tumarca.com/motor-de-voz'), hint: 'Marca final y dirección web' }],
]

export const SPEECH_KIT: KitKind[] = rows.map(([kind, name, text, extra]) => ({ zoom: 0.9, seconds: 4, ...extra, kind, name, group: 'Nuevos', text }))

/** El color para el que está hecha cada una. */
export const SPEECH_DARK = ['se-ask', 'se-orb', 'se-reply', 'se-pills', 'se-blocks', 'se-engine']
