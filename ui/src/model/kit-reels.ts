/**
 * Las piezas de cuatro videos de referencia: «Buenos días» y «Preguntas sin fin» (media/glowads.ts),
 * «Sin dar vueltas» (media/formia.ts) y «Un solo escritorio» (media/desk.ts). Marcas genéricas.
 * Colores: acento, panel y fondo.
 */
import type { KitKind } from './kit.ts'

type Row = [kind: string, name: string, text: string, seconds: number, extra?: Partial<KitKind>]

const l = (...lines: string[]) => lines.join('\n')
const group = (colors: string[], rows: Row[]): KitKind[] =>
  rows.map(([kind, name, text, seconds, extra]) => ({ colors, ...extra, kind, name, group: 'Nuevos', text, seconds, zoom: 0.9 }))

const CODE = l(
  'struct User {', ' var sec[40],  char name[50];', '   int score;', '};', 'int generateScore() {', '   return rand() % 100 + 1;', ' users[currentIndex]Processed += 1;',
  '      printf("Transaction Completed For User:', '}', 'void displayUsers(struct User users[], int count) {', '   printf("\\n=== USER LIST ===\\n");', '   for (int i = 0; i < count; i++) {',
  '            void searchUser(struct User users[], int count) {', '                  printf("%d. Name: %s | Score: %d\\n",', '       i + 1, users[i].name, users[i].score);', '   }', '}',
  'void findTopUser(struct User users[], int count) {', '   int maxIndex = 0;', '   for (int i = 1; i < count; void processMoney', '}',
)

const GLOW = ['#e8825a', '#ffffff', '#0a0609']

export const MORNING_KIT = group(GLOW, [
  ['gl-logo', 'Cometa que deja la marca', 'Nova', 1.7],
  ['gl-swirl', 'Remolino de estelas de luz', '', 0.3],
  ['gl-greet', 'Saludo que se junta con brillo', 'Buenos días, Valeria', 0.7],
  ['gl-input', 'Caja de petición que la cámara sigue', 'Ayúdame a crear una app que imprima dinero', 2.95, { second: l('Buenos días, Valeria', 'Modelo Pro 4', 'Automático'), hint: 'Saludo, modelo y modo', value: 0, valueName: 'Empezar en (décimas)' }],
  ['gl-send', 'Botón de enviar con destello', '', 1.35],
  ['gl-code', 'Código que brilla y se aleja', '', 2.2, { second: CODE, hint: 'El código' }],
  ['gl-words', 'Dos palabras grandes con halo', '', 1.3, { second: l('Programa', 'más rápido'), hint: 'Una por línea' }],
  ['gl-mark', 'Marca final girando', '', 1],
])

export const QUESTIONS_KIT = group(GLOW, [
  ['gl-terms', 'Términos sueltos que se descifran', 'Programar', 0.5, { second: l('$_', 'sql', '{data}', '[ml]'), hint: 'Los términos (cuatro)' }],
  ['gl-whatif', 'Puntos amarillos y pregunta rota', '', 0.8, { second: l('¿Y', 'si'), hint: 'Dos partes' }],
  ['gl-money', 'Tarjeta verde de mover dinero', '', 0.7, { second: l('Mueve', '48', 'hoy', 'Evitas el cargo por sobregiro', 'Mover dinero'), hint: 'Etiqueta, cifra, cuándo, aviso y botón' }],
  ['gl-blue', 'Caja azul con micrófono', 'Entiende mi historia y crea un resumen corto', 1.9, { second: 'Rápido', hint: 'Botón de modo' }],
  ['gl-sleep', 'Interruptor de dormir con luna', 'Dormir', 0.8],
  ['gl-sell', 'Dos palabras, la segunda en rojo', '', 0.5, { second: l('sigue', 'vendiendo'), hint: 'Una por línea' }],
  ['gl-questions', 'Preguntas que llegan en globos', 'Preguntas sin fin', 1.25, { second: l('¿Qué color estás pensando?', '¿Con techo o sin cromados?', '¿Brillante, mate o metalizado?'), hint: 'Tres globos' }],
  ['gl-endmark', 'Cierre de anillo que pasa a claro', '', 5.13],
])

const RAIN = l(
  'const batch = await db.collection("products").where("active")', 'console.log(`Found ${batch.size} products`)', 'for (const doc of batch.docs) {', '    const item = doc.data()',
  '    const restocked = item.lastRestock.toDate()', '    const days = Math.floor((now - restocked) / 86400000)', '    if (days > staleThreshold) {', '        console.warn(item.sku, "not restocked in", days)',
  '        await queue.push({ sku: item.sku })', '    } else {', '        const variants = item.variants', '        for (const v of variants) {', '            if (v.stock < lowStock)', '                await alerts.add({ sku: v.sku })',
)

export const FORMIA_KIT = group(['#2fe08a', '#ffffff', '#000000'], [
  ['fm-rain', 'Lluvia de código verde', '', 1, { second: RAIN, hint: 'El código' }],
  ['fm-tired', 'Pregunta escrita en colores', l('¿tú también te cansaste de', 'estar pidiendo', 'ida y vuelta'), 1.65, { second: l('const proyectoNuevo();', 'alert.add("versión final 002" (007));', 'console.log(`iniciado ${proyecto}`);', '-- return;'), hint: 'Cuatro trozos de código' }],
  ['fm-nomore', 'Píxeles y «ya no más» gigante', 'YA NO MÁS', 1.5],
  ['fm-brand', 'Marca en el cielo con páginas flotando', 'Formia', 1.3, { photos: 'si' }],
  ['fm-typing', 'Petición escrita en grande', 'crea una web para mi perro que vende premios', 1.25, { second: 'Plan', hint: 'Botón de modo' }],
  ['fm-home', 'Página con la caja de pedir', 'Formia', 1.35, { photos: 'si', second: l('Plan', 'dibuja tu propia web, sin código', '¿Qué quieres *crear* hoy?', 'crea una web para mi perro que vende sus premios', 'Escribir', 'Aprender', 'Código', 'Elige por mí'), hint: 'Modo, lema, pregunta, petición y etiquetas' }],
  ['fm-plan', 'Acercamiento al botón de enviar', '', 1.2, { photos: 'si', second: l('Plan', 'dibuja tu propia web, sin código', '¿Qué quieres *crear* hoy?', 'crea una web para mi perro que vende sus premios'), hint: 'Los mismos textos de la página' }],
  ['fm-end', 'Flecha sobre negro', '', 0.69],
])

const DESK = ['#fa5a00', '#f6f4f8', '#000000']
const SIDES = l('para freelancers', 'por Mesaya')

export const DESK_KIT = group(DESK, [
  ['dk-run', 'Palabras de píxeles que forman un icono', 'Lleva tu', 2.25, { second: SIDES, hint: 'Frase de arriba y de abajo' }],
  ['dk-icon', 'Icono que abre la frase y se hace cubo', 'negocio freelance', 2.15, { second: SIDES, hint: 'Frase de arriba y de abajo' }],
  ['dk-boxes', 'Dos conceptos entre cuadrículas', '', 1.8, { second: l('Tus clientes', 'Tus facturas'), hint: 'Dos conceptos' }],
  ['dk-orbit', 'Órbitas con etiquetas y cortina de cuadros', 'Todo, en una pestaña', 2.15, { second: l('Clientes', 'Proyectos', 'Gastos', 'Propuestas', 'Contratos', 'Facturas', 'Horas'), hint: 'Etiquetas (hasta 7)' }],
  ['dk-desk', 'Frase gigante que avanza palabra a palabra', 'Todo en un solo escritorio', 2.3],
  ['dk-flow', 'Conector de la primera a la última', '', 3.5, { second: l('Desde el primer correo', 'hasta la última', 'factura'), hint: 'Caja, frase y última palabra' }],
  ['dk-built', 'Frase que se enmarca sobre cuadrícula', 'Hecho para tu trabajo', 1.55],
  ['dk-orange', 'Pantalla naranja con dos líneas', '', 1.5, { second: l('Te ayudamos', 'a cobrar a tiempo'), hint: 'Dos líneas' }],
  ['dk-sign', 'Nombre sobre crema', 'Mesaya', 1.25],
])

const SHOW = ['#8b6cff', '#ffffff', '#0b0b0b']

export const SHOWREEL_KIT = group(SHOW, [
  ['mu-title', 'Título que se ordena letra a letra', 'Muestrario', 2.7],
  ['mu-wall', 'Muro de trabajos en perspectiva', '', 4, { photos: 'si', second: l('Reserva tu lugar', 'Club de creadores', 'Videografía', 'Sesión de producto', 'Valeria'), hint: 'Aviso, club, bloque azul, pie de la foto y quién mira' }],
  ['mu-words', 'Palabras gigantes en fila', '', 2, { second: l('Movimiento', 'Diseño', 'Animación', 'Flujo'), hint: 'Una por línea' }],
  ['mu-info', 'Frase que se abre sobre franjas', l('De la idea al', 'movimiento'), 2.5, { photos: 'si', second: l('Clase maestra', 'Videografía', 'Club de creadores', 'Apoyo Entorno Resultados Sistema'), hint: 'Cabecera y contenido de las franjas' }],
  ['mu-laptop', 'Portátil con ondas y letras', '', 2.5, { second: l('Apoyo', 'Entorno', 'Resultados', 'Sistema', 'Movimiento', 'Transiciones', 'Diseño'), hint: 'Cuatro píldoras y tres palabras' }],
  ['mu-stack', 'Palabras apiladas que van pasando', '', 4.3, { second: l('Ocupados en', 'Pensando', 'Creando', 'Construyendo', 'Buscando'), hint: 'Una por línea' }],
  ['mu-sign', 'Firma pequeña al final', 'tu estudio motion', 1.48],
])

export const ONDA_KIT = group(['#1ed760', '#eef4f0', '#050807'], [
  ['on-tabs', 'Filtros de música que se acercan', '', 1.3, { second: l('Todo', 'Amigos', 'Pódcast', 'Me gusta', 'Tus episodios'), hint: 'Tres filtros y dos accesos' }],
  ['on-friends', 'Amigos escuchando ahora', '', 2.1, { second: l('Todo', 'Amigos', 'Pódcast', 'AMIGOS EN DIRECTO', '4 en línea', 'Escuchando ahora', 'Hace poco', 'Mateo|Lluvia lenta|Costa Norte · Marea', 'Julia|Cielo abierto|Nadia Sol · Verano', 'Bruno|Humo azul|Los Faros · Puerto', 'Sara|Cuerpo y ritmo|Dani Vega · Octava'), hint: 'Filtros, avisos y amigos (nombre|canción|artista)' }],
  ['on-react', 'Reacciones y comentarios', '', 1.1, { second: l('Sara|Cuerpo y ritmo|Dani Vega · Octava', 'Reacciones', 'Comentarios', 'Julia|Es la canción perfecta, sin peros', 'Mateo|¿Dani Vega en serio? Muy bien'), hint: 'Amiga, títulos y comentarios (nombre|texto)' }],
  ['on-send', 'Comentario escrito y botón de enviar', '¡Una obra maestra absoluta!', 1.1],
  ['on-say', 'Frase con caras y palabra en verde', 'Mira lo que tus @ están *escuchando*', 2, { hint: '' }],
  ['on-sign', 'Cierre con marca y versión', 'Onda', 2.86, { second: '2.0', hint: 'Versión' }],
])

export const REEL_KIT: KitKind[] = [...ONDA_KIT, ...SHOWREEL_KIT, ...DESK_KIT, ...FORMIA_KIT, ...QUESTIONS_KIT, ...MORNING_KIT]
