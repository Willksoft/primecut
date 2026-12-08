/**
 * Historial de versiones de Prime Cut Pro, de la más nueva a la más vieja. Sale de las etiquetas y los commits del
 * repositorio; al publicar un instalador nuevo, se pone su fecha y pasa a ser la primera publicada.
 */
export interface Version {
  numero: string
  /** Fecha de publicación (AAAA-MM-DD); sin fecha, la versión aún está en preparación. */
  fecha?: string
  cambios: string[]
}

export const versiones: Version[] = [
  {
    numero: '1.6.1',
    fecha: '2026-12-08',
    cambios: [
      'El botón de reproducir queda siempre en el centro: en el visor (también en el teléfono, con el tiempo total debajo), al revisar un medio, en la vista del agente y en el reproductor de un texto.',
      'Con la biblioteca llena, guardar lo dice en vez de contestar «guardado» y perderlo.',
      'Al poner un elemento de la biblioteca con «hasta», las capas que empezaban después ya no se cuelan.',
      'La IA ya coloca bien los fotogramas clave en videos a cámara lenta o rápida: antes se movían de segundo según la velocidad.',
      'La demo de la web se ve bien en el teléfono: el video arriba, el timeline debajo, los módulos en una barra abajo y los ajustes en un panel que sube; también en horizontal.',
      'La IA ya recibe la respuesta al encender el servidor para el navegador (por MCP y por la consola llegaba vacía).',
      'En «ElevenAgents Architect», y en las piezas propias, los colores con transparencia (#rrggbbaa) ya valen: antes salía un aviso en rojo sobre el video.',
    ],
  },
  {
    numero: '1.6.0',
    fecha: '2026-12-08',
    cambios: [
      'Prime Cut Pro para Mac y para Linux (en pruebas): la misma aplicación en su propia ventana. En Linux, como AppImage y paquete .deb para x64 y ARM64.',
      '24 animaciones nuevas «VFX de recorte»: warps, brillos, rejillas de píxeles y tirones para que una capa entre o salga como en los reels.',
      'El servidor MCP y la guía para IA también en inglés (PRIMECUT_IDIOMA=en).',
      'Proyecto listo nuevo: «ElevenAgents Architect», 24 escenas en capas editables con tinta fluida, rejilla y esfera de puntos.',
      'En Mac y Linux, Node para la IA se descarga solo (el oficial, comprobado) si el equipo no lo tiene.',
      'Si el FFmpeg del equipo no puede hacer subtítulos automáticos, la aplicación lo explica en vez de fallar.',
      'Guía nueva «Cómo se crea todo con código»: videos, textos, efectos, transiciones, piezas, materiales y plugins con ejemplos.',
      'El repositorio, en español y en inglés: manual, guía para IA, contribuir, PRD, registro de cambios, packs, consola y Mac/Linux tienen su versión .en.md al lado.',
    ],
  },
  {
    numero: '1.5.0',
    fecha: '2026-12-08',
    cambios: [
      'La aplicación avisa cuando hay una versión nueva, con un botón para descargarla. Se puede apagar o buscar a mano en Configuración → General.',
      'Módulo Plugins: piezas, efectos y plantillas de otras personas en un solo archivo .pcp que se instala con doble clic.',
      'Las IA conectadas pueden buscar en internet y traer fuentes, fotos y referencias para tus videos.',
      'Prime Cut Pro llega a la Microsoft Store.',
      'Piezas nuevas: transiciones de píxeles e interfaces de reel.',
    ],
  },
  {
    numero: '1.4.0',
    fecha: '2026-12-08',
    cambios: [
      'Pantalla «Agente»: describes el video que quieres y la IA lo monta en capas, mira los cuadros, lo revisa y te lo entrega para abrirlo en el editor. Chat, pregunta antes de montar, visor que reproduce y archivos que se arrastran.',
      'Al pegar la clave del proveedor de IA, la lista de modelos sale con el logo de cada uno.',
      'Subtítulos y captions por separado, con muchos más estilos, y captions «Por palabras».',
      'Catorce intros de logo nuevas en 2D, y reemplazar el logo de una pieza con sus colores.',
      'Widgets al estilo de iOS: el tiempo, próximos eventos, música y baterías.',
      'Marca nueva en toda la aplicación y letra nueva en la interfaz.',
      'En el timeline, lo que dura la entrada ya no tapa el nombre del clip.',
    ],
  },
  {
    numero: '1.3.0',
    fecha: '2026-12-03',
    cambios: [
      'Módulo Subtítulos con 34 plantillas palabra por palabra; se cambia de plantilla sin volver a escuchar el audio.',
      'Quitar fondo: la persona se recorta una vez y los textos y capas pueden ir detrás de ella, en el visor y al exportar.',
      'Módulo Cámaras: capas en 3D, lentes, movimientos y profundidad de campo.',
      'Muchos más efectos animados y transiciones, y cuatro curvas de velocidad para reels: Latigazo y frenazo, Valle, Doble golpe y Despegue.',
      'Mi biblioteca: tus videos, sonidos, fotos, plantillas y estilos se exportan e importan en un solo archivo.',
      'Proyecto empaquetado en un solo archivo (.primecutpack) y guardado automático cada cuánto elijas.',
      'Distribuciones de la ventana: clásica, módulos a la izquierda o a la derecha, Reels, espejo y visor grande.',
      'Panel de Medios rehecho, e «Importar carpeta…» en Audio.',
      'Editor de texto sencillo con vista previa, junto al modo Avanzado con fotogramas clave.',
      'Ventana «Agentes» para conectar Claude Code, Codex, Gemini y otras IA de tu equipo.',
      'Exportación por cuadros mucho más rápida también con videos.',
    ],
  },
  {
    numero: '1.2.0',
    fecha: '2026-12-01',
    cambios: [
      'Todos los sonidos de la biblioteca en el instalador.',
      'Las IA de tu equipo pueden manejar la aplicación.',
      'Efectos de cámara y desenfoque de movimiento.',
      'Materiales, elementos de luz y cristal, y enlaces entre capas.',
      'Degradados, máscaras y botones animados.',
    ],
  },
  {
    numero: '1.1.0',
    fecha: '2026-11-30',
    cambios: [
      'Agentes que recrean videos, fotos e iconos en capas.',
      'Servidor MCP y consola para que otros agentes de IA trabajen con Prime Cut Pro.',
      'Videos en capas con propiedades animables, ajustes, guardado y ayuda.',
    ],
  },
  {
    numero: '1.0.0',
    fecha: '2026-11-30',
    cambios: ['Primera versión: el editor, las piezas animadas, las plantillas y los proyectos listos para editar.'],
  },
]

const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** «2026-12-03» → «3 de diciembre de 2026». */
export function fechaLegible(fecha: string): string {
  const [a, m, d] = fecha.split('-').map(Number)
  return `${d} de ${meses[m - 1]} de ${a}`
}
