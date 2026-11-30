/**
 * «Nuevos»: las piezas del último video de referencia (un anuncio vertical de agentes de voz).
 * Se dibujan en media/agents.ts. Colores: acento, tarjeta y tinta.
 */
import type { KitKind } from './kit.ts'

type Row = [kind: string, name: string, text: string, extra?: Partial<Omit<KitKind, 'kind' | 'name' | 'group' | 'text'>>]

const l = (...lines: string[]) => lines.join('\n')

/** Sobre fondo oscuro y sobre papel. */
const NIGHT = ['#3ea6ff', '#ffffff', '#ffffff']
const PAPER = ['#2f9c95', '#ffffff', '#101113']
const MARBLE = ['#1a86ea', '#c9cf3c', '#ffffff']

const rows: Row[] = [
  ['ag-planet', 'Planeta que se ilumina', '', { colors: MARBLE, seconds: 2.4 }],
  ['ag-target', 'Punto con anillos y satélites', '', { colors: MARBLE, seconds: 2.4 }],
  ['ag-portal', 'Punto que se abre en pantalla', '', { colors: ['#2f6f5e', '#ffffff', '#ffffff'], seconds: 1.4 }],
  ['ag-code', 'Ventana de código que se escribe', '', {
    colors: ['#1fa8a0', '#fdfdfc', '#2b3036'], seconds: 3,
    second: l(
      "import { Cliente } from '@tumarca/sdk';",
      '',
      'async function main() {',
      '  const cliente = new Cliente({',
      "    entorno: 'https://api.tumarca.com',",
      '  });',
      "  await cliente.voz.convertir('es-ES', {",
      "    formato: 'mp3_44100_128',",
      "    texto: 'El primer paso lo pone todo en marcha.',",
      "    modelo: 'multilingue_v2',",
      '  });',
      '}',
      'main();',
    ),
    hint: 'El código (una línea por línea)',
  }],
  ['ag-nodes', 'Tres nodos conectados', '', { colors: ['#2c7f9c', '#a9ad4e', '#ffffff'], seconds: 3 }],
  ['ag-link', 'Dos esferas unidas que giran', '', { colors: ['#2c7f9c', '#a9ad4e', '#ffffff'], seconds: 2.2 }],
  ['ag-wordmark', 'Marca que se arma letra a letra', 'Tu Marca|Agentes', { colors: NIGHT, seconds: 3.4 }],
  ['ag-prompt', 'Frase grande que acaba en la caja', 'Ayuda a los clientes con cambios y reembolsos', { colors: PAPER, seconds: 3.2 }],
  ['ag-steps', 'Pasos con etiquetas de color', '', {
    colors: PAPER, seconds: 3.2,
    second: l(
      'Preguntar|por su número de pedido',
      'Herramienta|buscar_pedido',
      '>usando el número que dio el cliente',
      'Preguntar|por el motivo de la devolución',
      'Si|el pedido llegó hace más de 30 días',
      '>Decir|que está fuera de plazo y ofrecer ayuda',
      'Si no|el producto llegó dañado o equivocado',
      '>Preguntar|si quiere el correcto o el dinero',
    ),
    hint: 'Etiqueta|texto por línea (con > va sangrada)',
  }],
  ['ag-flow', 'Árbol de flujo que se abre', 'Inicio', {
    colors: PAPER, seconds: 4,
    second: l('Ventas', 'Pedidos', 'Preguntas', '¿Me devuelven el dinero de mi pedido?'),
    hint: 'Tres ramas y la pregunta (una por línea)',
  }],
  ['ag-actions', 'Acciones en cadena', '', {
    colors: ['#000000', '#ffffff', '#ffffff'], seconds: 3, every: 1,
    second: l('wrench|Verificar requisitos', 'credit-card|Procesar reembolso'),
    hint: 'icono|acción por línea (hasta 4)',
  }],
  ['ag-stream', 'Respuesta que llega palabra a palabra', 'Ya procesé tu reembolso. El dinero llegará en 3 a 5 días hábiles.', { colors: PAPER, seconds: 4.6, glass: true }],
  ['ag-channels', 'Canales que se abren en abanico', '', {
    colors: ['#000000', '#ffffff', '#101113'], seconds: 3,
    second: l('phone', 'mail', 'message-circle', 'app-window', 'message-square-more'),
    hint: 'Un icono por línea (hasta 6)',
  }],
  ['ag-pill', 'Aviso en píldora', 'Te envié la confirmación por WhatsApp', { colors: PAPER, seconds: 2.4 }],
  ['ag-phone', 'Teléfono de cristal con mensaje', 'El reembolso del pedido #1331 está completo.', { colors: PAPER, seconds: 3, glass: true }],
  ['ag-abtest', 'Prueba A/B con ramas', '', {
    colors: PAPER, seconds: 3.4,
    second: l('Variante A|73', 'Variante B|86'),
    hint: 'nombre|porcentaje (dos líneas)',
  }],
  ['ag-path', 'Esfera que sigue un camino', '', { colors: MARBLE, seconds: 2.4 }],
  ['ag-toggles', 'Reglas con interruptor que rotan', '', {
    colors: PAPER, seconds: 3.4, every: 1,
    second: l(
      'Límite financiero|No dar consejos de inversión ni financieros',
      'Límite de reembolsos|Solo aprobar reembolsos, créditos o abonos',
      'Límite médico|No dar diagnósticos ni consejos médicos',
    ),
    hint: 'título|descripción por línea',
  }],
  ['ag-badges', 'Cuadrícula de sellos', '', {
    colors: PAPER, seconds: 3.2,
    second: l(
      'shield-check|Datos cifrados', 'badge-check|Auditoría anual', 'stars|Privacidad', 'globe|Alcance global',
      'box|Sin retención', 'earth|Varias regiones', 'stethoscope|Datos de salud', 'key-round|Control de acceso',
    ),
    hint: 'símbolo|nombre por línea, hasta 8 («stars» son las estrellas)',
  }],
  ['ag-lock', 'Candado en la nube con circuito', '', { colors: ['#000000', '#ffffff', '#101113'], seconds: 2.4 }],
  ['ag-globe', 'Globo de alambre con satélites', '', { colors: ['#ffffff', '#ffffff', '#ffffff'], seconds: 3.6 }],
  ['ag-belt', 'Dos círculos unidos que giran', '', { colors: ['#2c7f9c', '#a9ad4e', '#55585d'], seconds: 2.4 }],
  ['ag-strategy', 'Frase entre dos esferas', 'Pon en marcha tu estrategia', { colors: ['#4f9bd8', '#a9ad4e', '#101113'], seconds: 2 }],
  ['ag-lens', 'Círculos que se cruzan', '', { colors: MARBLE.map((c, i) => (i === 2 ? '#55585d' : c)), seconds: 2 }],
  ['ag-field', 'Planeta con campo de órbitas', '', { colors: MARBLE.map((c, i) => (i === 2 ? '#55585d' : c)), seconds: 3 }],
  ['ag-closing', 'Cierre: barras, marca y botón', 'Tu Marca|Agentes', {
    colors: ['#000000', '#ffffff', '#0b0b0c'], seconds: 5,
    second: l('Experiencias de cliente inteligentes y cercanas', 'Habla con el equipo'),
    hint: 'Lema y texto del botón (una línea cada uno)',
  }],
]

/** El color para el que está hecha cada pieza: papel claro, noche o la nube verde. */
export const AGENT_BACKDROP: Record<string, 'papel' | 'noche' | 'nube'> = {
  'ag-planet': 'noche', 'ag-target': 'noche', 'ag-portal': 'noche', 'ag-code': 'noche', 'ag-nodes': 'noche', 'ag-link': 'noche',
  'ag-wordmark': 'nube', 'ag-globe': 'nube', 'ag-stream': 'nube', 'ag-phone': 'nube',
}

export const AGENT_KIT: KitKind[] = rows.map(([kind, name, text, extra]) => ({ zoom: 0.9, seconds: 4, ...extra, kind, name, group: 'Nuevos', text }))
