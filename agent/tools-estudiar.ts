/** Las órdenes para estudiar una referencia y repartir el trabajo en escenas. */
import { str, optStr, optNum, optBool, optStrings, string, number, boolean, list, project, type Tool } from './toolkit.ts'
import { draft } from './borrador.ts'
import { study } from './estudiar.ts'
import { splitScenes } from './scenes.ts'
import { mergeScenes } from './merge.ts'

const source = string('Ruta del video de referencia')
const crop = string('Zona del video que interesa: «x,y,ancho,alto» de 0 a 1 (p. ej. si el video va dentro de un marco)')
const ratio = { type: 'string', enum: ['16:9', '9:16', '1:1', '4:5'] }

export const TOOLS_ESTUDIAR: Tool[] = [
  {
    name: 'primecut_estudiar',
    description:
      'Estudia el video de referencia ENTERO en UNA llamada (cerca de un minuto para 40 s) y devuelve el guion para recrearlo: todas las escenas con desde/hasta, color de fondo, elementos con su caja y color, cómo se mueve el principal, los textos leídos con el OCR de Windows (si está) con su segundo y su caja, y hojas de cuadros. Trae el detalle de todas: NO la repitas escena por escena.',
    properties: {
      video: source,
      recorte: crop,
      escena: number('Solo esa escena (1, 2…), con cuadros más grandes; normalmente no hace falta'),
      maxElementos: number('Elementos por escena (10 por defecto; máximo 16)'),
      seguir: boolean('Seguir el elemento principal de cada escena (sí por defecto)'),
      ocr: boolean('Leer los textos con el OCR de Windows (sí por defecto)'),
    },
    required: ['video'],
    run: (a) =>
      study(str(a.video, 'video'), {
        recorte: optStr(a.recorte, 'recorte'),
        escena: optNum(a.escena, 'escena'),
        maxElementos: optNum(a.maxElementos, 'maxElementos'),
        seguir: optBool(a.seguir, 'seguir'),
        ocr: optBool(a.ocr, 'ocr'),
      }),
  },
  {
    name: 'primecut_borrador',
    description:
      'EMPIEZA POR AQUÍ al recrear un video: la aplicación crea sola el proyecto con lo medido (fondos, figuras con su movimiento, esferas, iconos, puntos, textos con su momento, letra ajustada y caja si la llevan, y el sonido), en capas editables. Si filma una pantalla, monta el decorado quieto y una «Pantalla N» por escena de dentro (ver «pantallaGrabada»). Tarda 2 a 4 minutos. Devuelve «porHacer»; después compara, corrige y revisa: es un borrador.',
    properties: {
      video: source,
      proyecto: string('Ruta del proyecto .primecut que se crea'),
      recorte: crop,
      sobrescribir: boolean('Reemplazar el proyecto si existe'),
      sonido: boolean('Ponerle el sonido del video (sí por defecto)'),
      ajustar: boolean('Dibujar y ajustar la letra de los textos (sí por defecto)'),
      formato: ratio,
    },
    required: ['video', 'proyecto'],
    run: (a) =>
      draft(str(a.video, 'video'), str(a.proyecto, 'proyecto'), {
        recorte: optStr(a.recorte, 'recorte'),
        sobrescribir: optBool(a.sobrescribir, 'sobrescribir'),
        sonido: optBool(a.sonido, 'sonido'),
        ajustar: optBool(a.ajustar, 'ajustar'),
        formato: optStr(a.formato, 'formato'),
      }),
  },
  {
    name: 'primecut_escenas',
    description:
      'Reparte el video de referencia en escenas y crea un proyecto .primecut vacío por escena, con su duración, formato y fotogramas, más un encargo de texto corto por escena listo para otro agente con contexto limpio. Devuelve la ruta de cada proyecto y su encargo. Después se unen con primecut_unir.',
    properties: {
      video: source,
      carpeta: string('Dónde dejar los proyectos (por defecto, «escenas» junto al video)'),
      prefijo: string('Nombre de los archivos (por defecto, el del video)'),
      formato: ratio,
      fps: number('24, 25, 30, 50 o 60; por defecto, el del video'),
      recorte: crop,
      maxEscenas: number('Cuántas escenas como mucho (24 por defecto)'),
      sobrescribir: boolean('Reemplazar proyectos que ya existan'),
    },
    required: ['video'],
    run: (a) =>
      splitScenes(str(a.video, 'video'), {
        carpeta: optStr(a.carpeta, 'carpeta'),
        prefijo: optStr(a.prefijo, 'prefijo'),
        formato: optStr(a.formato, 'formato'),
        fps: optNum(a.fps, 'fps'),
        recorte: optStr(a.recorte, 'recorte'),
        maxEscenas: optNum(a.maxEscenas, 'maxEscenas'),
        sobrescribir: optBool(a.sobrescribir, 'sobrescribir'),
      }),
  },
  {
    name: 'primecut_unir',
    description:
      'Une los proyectos de escena (los de primecut_escenas) en uno solo, cada escena en su segundo. Por defecto cada escena queda como un clip compuesto con nombre, editable con «dentro»; con «sueltas», sus capas quedan sueltas. Conserva medios, materiales, piezas propias, fotos y sonidos.',
    properties: {
      proyecto: project,
      escenas: list('Rutas de los proyectos de escena, en orden'),
      nombres: list('Nombre de cada grupo/compuesto (por defecto, «Escena N» o el del proyecto)'),
      sueltas: boolean('Poner las capas sueltas en vez de un compuesto por escena'),
      formato: ratio,
      sobrescribir: boolean('Reemplazar el proyecto destino si existe'),
    },
    required: ['proyecto', 'escenas'],
    run: (a) =>
      mergeScenes(str(a.proyecto, 'proyecto'), optStrings(a.escenas, 'escenas') ?? [], {
        nombres: optStrings(a.nombres, 'nombres'),
        sueltas: optBool(a.sueltas, 'sueltas'),
        formato: optStr(a.formato, 'formato'),
        sobrescribir: optBool(a.sobrescribir, 'sobrescribir'),
      }),
  },
]
