import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  build: {
    // La interfaz solo corre en WebView2, que se actualiza solo. Con un objetivo más viejo
    // se reescribe light-dark() y deja de funcionar el color-scheme de cada elemento.
    cssTarget: 'chrome130',
  },
})
