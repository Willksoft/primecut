// Reglas de calidad del repositorio (npm run lint). Lo importante: nada de `any`, ningún `catch` vacío y nada sin usar.
import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', 'app/**', 'src/**', 'RealtorVideo/**', 'videos-instagram/**', 'tests/**', '**/*.mjs', '**/*.js'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['ui/src/**/*.{ts,tsx}', 'agent/**/*.ts', 'tools/**/*.ts'],
    rules: {
      // Siempre explícito: lo que llega de fuera es `unknown` y se estrecha; lo demás, con su tipo.
      '@typescript-eslint/no-explicit-any': 'error',
      // Un `catch` vacío esconde fallos: tiene que hacer algo o explicar con un comentario por qué se ignora.
      'no-empty': ['error', { allowEmptyCatch: false }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none', ignoreRestSiblings: true }],
      '@typescript-eslint/ban-ts-comment': ['error', { 'ts-expect-error': 'allow-with-description', 'ts-ignore': true, 'ts-nocheck': true }],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'prefer-const': ['error', { destructuring: 'all' }],
      'no-irregular-whitespace': ['error', { skipStrings: true, skipRegExps: true, skipTemplates: true, skipComments: true }],
      'no-var': 'error',
    },
  },
  {
    // Los hooks de React: sus reglas de orden y de dependencias.
    files: ['ui/src/**/*.tsx'],
    plugins: { 'react-hooks': reactHooks },
    rules: { 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'warn' },
  },
  {
    // Solo estas tres exploran el JSON que devuelven las herramientas con `any` (unas 160 veces); tiparlo llamada por llamada queda pendiente. Todo lo demás, incluidas las pruebas de la interfaz, va sin `any`.
    files: ['agent/agent.test.ts', 'agent/robustez.test.ts', 'agent/live.e2e.ts'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
)
