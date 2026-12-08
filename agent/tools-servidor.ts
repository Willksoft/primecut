/**
 * La orden del servidor para navegador (ver servidor.ts): la aplicación entera servida a una pestaña de este equipo,
 * para una IA que maneja un navegador. Es lo mismo que `node agent/cli.ts servidor` y que el botón «Servir» de
 * Configuración → Agentes.
 */
import { fail, number, optNum, optStr, type Tool } from './toolkit.ts'
import { estadoServidor, servidor } from './servidor.ts'

export const TOOLS_SERVIDOR: Tool[] = [
  {
    name: 'primecut_servidor',
    description:
      'La aplicación entera en una pestaña del navegador de este equipo (127.0.0.1, con clave), para cuando manejas un navegador (Claude en Chrome, Playwright, el navegador de tu programa). accion «arrancar» {puerto?}: abre otra copia de Prime Cut Pro servida al navegador (o reutiliza la que ya está) y devuelve su dirección con la clave; ábrela y usa await window.primecut.orden({ orden: "estado" }); su guía, en <dirección>/agentes.md. «estado»: si hay uno en marcha. «parar»: lo cierra. Si no manejas un navegador, no lo necesitas: el resto de órdenes trabaja sobre los archivos.',
    properties: {
      accion: { type: 'string', enum: ['arrancar', 'estado', 'parar'], description: 'Qué hacer (por defecto, arrancar)' },
      puerto: number('Con arrancar: el puerto (sin él, uno libre)'),
    },
    run: async (a) => {
      const accion = optStr(a.accion, 'accion') ?? 'arrancar'
      if (accion === 'estado') return estadoServidor()
      if (accion === 'parar') return servidor(['--parar'])
      if (accion !== 'arrancar') return fail('«accion» es arrancar, estado o parar.')
      const puerto = optNum(a.puerto, 'puerto')
      return servidor(puerto ? ['--puerto', String(puerto)] : [])
    },
  },
]
