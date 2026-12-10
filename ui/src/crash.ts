/** La ventana que se cae y vuelve a abrirse sola: la aplicación la carga con «?recuperado» (MainWindow.Recovery.cs). */

/** Si esta carga viene de una caída. Solo cuenta una vez: se quita de la dirección. */
export function fallen(): boolean {
  const url = new URL(location.href)
  if (!url.searchParams.has('recuperado')) return false
  url.searchParams.delete('recuperado')
  history.replaceState(null, '', url)
  return true
}

/** Vuelve a cargar la ventana y abre el proyecto que había, como tras una caída. */
export function comeBack(): void {
  const url = new URL(location.href)
  url.searchParams.set('recuperado', '')
  location.href = url.href
}

const KEY = 'exportando'

/** Deja anotado que se está exportando: si la ventana se cae a mitad, al volver se sabe por qué. */
export const exportMark = {
  set: () => localStorage.setItem(KEY, '1'),
  clear: () => localStorage.removeItem(KEY),
  take(): boolean {
    const was = localStorage.getItem(KEY) !== null
    localStorage.removeItem(KEY)
    return was
  },
}