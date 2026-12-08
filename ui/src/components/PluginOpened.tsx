/**
 * Los .pcp que se abren con doble clic: el de arranque (la aplicación estaba cerrada) y los que llegan con ella ya
 * abierta. Aquí solo se guardan en cola; la pregunta («¿Instalar este plugin?») se carga cuando hace falta.
 */
import { lazy, Suspense, useEffect, useState } from 'react'
import { platform, type PluginFileText } from '../platform'

const PluginOffer = lazy(() => import('./PluginOffer'))

let counter = 0

export function PluginOpened() {
  const [queue, setQueue] = useState<{ id: number; opened: PluginFileText }[]>([])
  useEffect(() => {
    const add = (opened: PluginFileText) => setQueue((q) => [...q, { id: ++counter, opened }].slice(-10))
    platform.onPlugin(add)
    platform
      .startupPlugin()
      .then((opened) => opened && add(opened))
      .catch((error: unknown) => console.warn('No se pudo leer el plugin con el que se abrió la aplicación', error))
  }, [])
  const first = queue[0]
  if (!first) return null
  return (
    <Suspense fallback={null}>
      <PluginOffer key={first.id} opened={first.opened} onDone={() => setQueue((q) => q.slice(1))} />
    </Suspense>
  )
}
