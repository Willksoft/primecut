import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // El JSX pasa por src/i18n, que traduce la interfaz al dibujarla.
  plugins: [
    react({ jsxImportSource: '@idioma' }),
    {
      // Sin preempaquetar src/i18n: en desarrollo, Vite guardaría una copia del traductor que no ve los cambios.
      name: 'idioma-sin-preempaquetar',
      configResolved(config) {
        for (const deps of [config.optimizeDeps, config.environments.client.optimizeDeps])
          deps.include = deps.include?.filter((name) => !name.startsWith('@idioma'))
      },
    },
  ],
  resolve: { alias: { '@idioma': fileURLToPath(new URL('./src/i18n', import.meta.url)) } },
  // La demo web vive en primecutpro.vercel.app/demo/ (ver tools/demo-web.mjs); la aplicación, en la raíz.
  base: process.env.VITE_DEMO === '1' ? '/demo/' : '/',
  build: {
    // La interfaz solo corre en WebView2, que se actualiza solo. Con un objetivo más viejo
    // se reescribe light-dark() y deja de funcionar el color-scheme de cada elemento.
    cssTarget: 'chrome130',
  },
})
