import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // La demo web vive en primecutpro.vercel.app/demo/ (ver tools/demo-web.mjs); la aplicación, en la raíz.
  base: process.env.VITE_DEMO === '1' ? '/demo/' : '/',
  build: {
    // La interfaz solo corre en WebView2, que se actualiza solo. Con un objetivo más viejo
    // se reescribe light-dark() y deja de funcionar el color-scheme de cada elemento.
    cssTarget: 'chrome130',
  },
})
