// Lo único que la interfaz le pide a la ventana de Mac y Linux (ver ui/src/servedChannel.ts): el tamaño de todo, como el
// de la ventana de Windows, y la ruta de lo que se suelta o se elige, para usarlo desde donde está sin copiarlo.
'use strict'

const { contextBridge, webFrame, webUtils } = require('electron')

contextBridge.exposeInMainWorld('primecutVentana', {
  zoom: (factor) => webFrame.setZoomFactor(Math.min(1.5, Math.max(0.6, Number(factor) || 1))),
  path: (file) => webUtils.getPathForFile(file),
})
