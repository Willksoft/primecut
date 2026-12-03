import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Pruebas de componentes: jsdom y un lienzo de mentira (no hay GPU ni WebView2 aquí). Las del modelo siguen en `npm test`.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/components/**/*.test.tsx'],
    setupFiles: ['src/test-setup.ts'],
    css: false,
  },
})
