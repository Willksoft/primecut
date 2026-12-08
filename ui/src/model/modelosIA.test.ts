import assert from 'node:assert/strict'
import test from 'node:test'
import { casaDe, leerListaModelos, nombreBonito } from './modelosIA.ts'

test('el nombre se enseña sin guiones y con las marcas bien escritas', () => {
  assert.equal(nombreBonito('deepseek-v4.1-flash'), 'DeepSeek V4.1 Flash')
  assert.equal(nombreBonito('claude-haiku-5-5'), 'Claude Haiku 5.5')
  assert.equal(nombreBonito('qwen3.8-max'), 'Qwen3.8 Max')
  assert.equal(nombreBonito('gpt-oss-120b'), 'GPT OSS 120B')
  assert.equal(nombreBonito('kimi-k3.1-pro'), 'Kimi K3.1 Pro')
  assert.equal(nombreBonito('mimo-v2.6-flash'), 'MiMo V2.6 Flash')
  assert.equal(nombreBonito('~anthropic/claude-opus-latest'), 'Claude Opus Latest')
  // Con el nombre del catálogo, también sin guiones.
  assert.equal(nombreBonito('glm-5.3-flash', 'GLM-5.3-Flash'), 'GLM 5.3 Flash')
  assert.equal(nombreBonito('minimax-m3', 'MiniMax-M3'), 'MiniMax M3')
  assert.equal(nombreBonito('hy4-flash', 'Hy4 flash'), 'Hy4 Flash')
  assert.equal(nombreBonito('x', 'Anthropic: Claude Fable Latest'), 'Claude Fable Latest')
  assert.equal(nombreBonito('x', 'Gemini 2.5 Flash-Lite'), 'Gemini 2.5 Flash Lite')
  assert.equal(nombreBonito('x', 'Claude Haiku 4.5 (latest)'), 'Claude Haiku 4.5 (latest)')
})

test('cada modelo sabe de qué casa es (para su logo)', () => {
  assert.equal(casaDe('deepseek-v4.1-flash', 'opencode-go'), 'deepseek')
  assert.equal(casaDe('glm-5.4', 'opencode-go'), 'zhipu')
  assert.equal(casaDe('hy4-flash'), 'hunyuan')
  assert.equal(casaDe('openai/gpt-oss-120b', 'groq'), 'openai')
  assert.equal(casaDe('qwen/qwen3.8-27b', 'groq'), 'qwen')
  assert.equal(casaDe('gemma-4-27b'), 'gemma')
  assert.equal(casaDe('modelo-raro', 'opencode-go'), 'opencode')
  assert.equal(casaDe('modelo-raro'), undefined)
})

test('la lista del harness se lee con cuidado: lo que no se entiende se deja', () => {
  const lista = leerListaModelos({ modelos: [{ id: 'a-b', nombre: 'A B', imagenes: true }, { id: '' }, { nombre: 'sin id' }, 'texto'], enVivo: true, aviso: 'hola' })
  assert.deepEqual(lista, { modelos: [{ id: 'a-b', nombre: 'A B', imagenes: true }], enVivo: true, aviso: 'hola' })
  assert.deepEqual(leerListaModelos(null), { modelos: [], enVivo: false })
})
