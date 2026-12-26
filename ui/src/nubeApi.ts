/** Lo que la aplicación hace con Google Drive y con los tableros guardados (MainWindow.Cloud.cs). Aquí solo se pide; decidir es de nube.ts y compartido.ts. */
import type { Documento, Persona } from './model/nube'
import type { ProjectFile } from './model/project'
import type { Dicho } from './model/tablero'
import { call, hosted } from './platform'

export interface EstadoCuenta {
  /** Si esta copia puede entrar con Google. */
  disponible: boolean
  cuenta: Persona | null
}

export interface ArchivoNube {
  id: string
  nombre: string
  huella: string | null
  edita: boolean
  comparte: boolean
}

export type Papel = 'dueño' | 'edita' | 'mira'

export interface PersonaConPapel extends Persona {
  papel: Papel
}

/** Cómo se llega a un documento compartido y qué hay de él en este equipo. */
export interface Enlace {
  carpeta: string
  archivo: string
  edita: boolean
  comparte: boolean
  /** La huella del archivo la última vez que se leyó o escribió: si no cambia, no se vuelve a bajar. */
  huella: string | null
  /** Hay cambios de este equipo que aún no están en Drive. */
  pendiente: boolean
  /** El espacio de trabajo en el que va. */
  espacio?: string
}

export interface TableroGuardado {
  doc: unknown
  enlace: Enlace | null
}

/** Un proyecto de este equipo que va con una carpeta de Drive. */
export interface Vinculo {
  enlace: Enlace
  doc: Documento
  /** El archivo del proyecto en Drive. */
  proyecto: string
  /** La versión de la que sale lo que hay en este equipo. */
  base: string | null
  /** Lo de este equipo tiene cambios sin subir. */
  pendiente: boolean
  /** Ruta en este equipo → nombre en la carpeta. */
  medios: Record<string, string>
}

export const nubeApi = {
  estado: () => (hosted ? call<EstadoCuenta>('nubeEstado') : Promise.resolve<EstadoCuenta>({ disponible: false, cuenta: null })),
  entrar: () => call<EstadoCuenta>('nubeEntrar'),
  cancelar: () => call<null>('nubeCancelar'),
  salir: () => call<EstadoCuenta>('nubeSalir'),
  /** El selector de Google, en el navegador: da acceso a esos archivos compartidos. */
  elegir: (archivos: string[]) => call<string[]>('nubeElegir', { archivos }),
  ver: (carpeta: string) => call<null>('nubeVer', { carpeta }),
  /** Con `dentro`, una carpeta de esa: la ve quien ya vea la de fuera. */
  carpeta: (nombre: string, dentro?: string) => call<string>('nubeCarpeta', { nombre, dentro }),
  meta: (archivos: string[]) => call<{ ahora: number; archivos: (ArchivoNube | null)[] }>('nubeMeta', { archivos }),
  leer: (archivo: string) => call<{ ahora: number; texto: string | null }>('nubeLeer', { archivo }),
  escribir: (donde: { archivo: string } | { carpeta: string }, nombre: string, texto: string) =>
    call<{ id: string; huella: string | null; ahora: number }>('nubeEscribir', { ...donde, nombre, texto }),
  subir: (ruta: string, nombre: string, donde: { carpeta: string } | { encima: string }) => call<string>('nubeSubir', { ruta, nombre, ...donde }),
  /** Quien tenga el enlace lo ve y lo comenta. */
  publicar: (archivo: string) => call<null>('nubePublicar', { archivo }),
  comentarios: (archivo: string) => call<Dicho[]>('nubeComentarios', { archivo }),
  elegirVideo: () => call<string | null>('nubeElegirVideo'),
  verVideo: (video: string) => call<null>('nubeVer', { video }),
  /** La ruta en este equipo; null si la persona aún no tiene acceso a ese archivo. */
  bajar: (archivo: string, nombre: string, carpeta: string) => call<string | null>('nubeBajar', { archivo, nombre, carpeta }),
  personas: (carpeta: string) => call<PersonaConPapel[]>('nubePersonas', { carpeta }),
  invitar: (carpeta: string, correo: string, papel: Papel, mensaje: string) => call<PersonaConPapel[]>('nubeInvitar', { carpeta, correo, papel, mensaje }),
  papel: (carpeta: string, persona: string, papel: Papel) => call<PersonaConPapel[]>('nubePapel', { carpeta, persona, papel }),
  quitar: (carpeta: string, persona: string) => call<PersonaConPapel[]>('nubeQuitar', { carpeta, persona }),

  vinculos: () => (hosted ? call<Record<string, Vinculo>>('nubeVinculos') : Promise.resolve({})),
  vincular: (project: string, vinculo: Vinculo | null) => call<null>('nubeVincular', { project, vinculo }),
  proyecto: (nombre: string, project: ProjectFile) => call<string>('nubeProyecto', { nombre, project }),

  tableros: () => (hosted ? call<TableroGuardado[]>('tableros') : Promise.resolve([])),
  guardarTablero: (tablero: string, datos: TableroGuardado | null) => (hosted ? call<null>('tableroGuardar', { tablero, datos }) : Promise.resolve(null)),
}
