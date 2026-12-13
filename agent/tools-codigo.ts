/** La orden de los videos escritos en código (ver codigo.ts). */
import { unVideo, variosVideos } from './codigo.ts'
import { boolean, fail, objects, optBool, optStr, str, string, type Tool } from './toolkit.ts'

export const TOOLS_CODIGO = (exportar: (proyecto: string) => unknown): Tool[] => [
  {
    name: 'primecut_codigo',
    description:
      'VIDEO CON CÓDIGO: un .mjs se convierte en un proyecto editable. Es el sistema propio de Prime Cut Pro (sin Remotion): el módulo exporta la composición —export default { nombre, formato, segundos, capas: [...] }, o una función ({ datos, indice, total }) que la devuelve—. Las capas son las de primecut_capas: textos, formas, piezas, fotos, videos, sonido y capas HTML ({ html, css }: HTML, CSS y JavaScript —@keyframes, GSAP, anime.js— con el reloj del video, cuadro a cuadro). Con «tabla» (.csv o .json) o «filas», un video por fila. Con «exportar», además el video. No pisa un proyecto que se cambió después de hacerlo desde el código (salvo «sobrescribir»). Para verlo en vivo mientras se escribe: node agent/cli.ts codigo <archivo> --vigilar. Guía: primecut_guia tema «codigo».',
    properties: {
      archivo: string('El módulo .mjs con la composición'),
      proyecto: string('Dónde guardar el proyecto (por defecto, junto al módulo y con su nombre)'),
      tabla: string('Un .csv (primera fila: nombres de columna) o .json: un video por fila'),
      filas: objects('O las filas tal cual: [{"titular": "Hola"}, …]; la columna «archivo» da el nombre de cada video'),
      carpeta: string('Con tabla: dónde dejar los proyectos (por defecto, una carpeta con el nombre del módulo)'),
      exportar: boolean('Exportar también el video de cada proyecto (solo si la persona lo pide)'),
      sobrescribir: boolean('Rehacerlo aunque se haya cambiado después'),
      vigilar: boolean('Solo en la consola: rehacerlo y enseñarlo en la aplicación cada vez que se guarda'),
    },
    required: ['archivo'],
    // Sin «async»: los datos que no valen fallan al momento (ver unVideo); solo cargar el módulo espera.
    run: (a) => {
      if (optBool(a.vigilar, 'vigilar')) fail('Vigilar es para la consola: node agent/cli.ts codigo <archivo> --vigilar (se queda esperando cambios).')
      const opciones = {
        archivo: str(a.archivo, 'archivo'),
        proyecto: optStr(a.proyecto, 'proyecto'),
        tabla: optStr(a.tabla, 'tabla'),
        filas: a.filas,
        carpeta: optStr(a.carpeta, 'carpeta'),
        sobrescribir: optBool(a.sobrescribir, 'sobrescribir'),
      }
      const exporta = optBool(a.exportar, 'exportar')
      const siguiente = 'Míralo con primecut_ver_cuadros; ábrelo con primecut_abrir. El código manda: los cambios, en el .mjs.'
      if (opciones.tabla !== undefined || opciones.filas !== undefined)
        return variosVideos(opciones).then((hechos) => (exporta ? { ...hechos, exportados: hechos.proyectos.map((p) => exportar(p.proyecto)) } : { ...hechos, siguiente }))
      return unVideo(opciones).then((hecho) => (exporta ? { ...hecho, exportado: exportar(hecho.proyecto) } : { ...hecho, siguiente }))
    },
  },
]
