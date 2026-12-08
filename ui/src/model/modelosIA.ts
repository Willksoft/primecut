/**
 * Los modelos de IA como los ve la persona: el nombre sin guiones («deepseek-v4.1-flash» → «DeepSeek V4.1 Flash») y
 * de qué casa es, para su logo. Por dentro se sigue pidiendo con su id de siempre, con sus guiones. También lee la
 * lista que da el harness al pegar una clave (llega de fuera: se estrecha aquí).
 */

export interface ModeloIA {
  id: string
  nombre?: string
  imagenes?: boolean
}

export interface ListaModelosIA {
  modelos: ModeloIA[]
  enVivo: boolean
  aviso?: string
}

/** Cómo se escriben las marcas y las siglas. */
const MARCAS: Record<string, string> = {
  deepseek: 'DeepSeek',
  gpt: 'GPT',
  glm: 'GLM',
  oss: 'OSS',
  qwen: 'Qwen',
  qwq: 'QwQ',
  kimi: 'Kimi',
  minimax: 'MiniMax',
  mimo: 'MiMo',
  grok: 'Grok',
  claude: 'Claude',
  gemini: 'Gemini',
  gemma: 'Gemma',
  llama: 'Llama',
  longcat: 'LongCat',
  openai: 'OpenAI',
  xai: 'xAI',
  ai: 'AI',
  api: 'API',
  vl: 'VL',
  moe: 'MoE',
}

const conMayuscula = (palabra: string) => {
  const marca = MARCAS[palabra.toLowerCase()]
  if (marca) return marca
  // «qwen3.8» → «Qwen3.8»: la marca pegada a su versión.
  const pegada = /^([a-z]+)(\d[\w.]*)$/i.exec(palabra)
  if (pegada && MARCAS[pegada[1].toLowerCase()]) return MARCAS[pegada[1].toLowerCase()] + pegada[2]
  // «120b» → «120B», «v4.1» → «V4.1», «k3» → «K3».
  if (/^\d+(\.\d+)?[bkm]$/i.test(palabra)) return palabra.toUpperCase()
  if (/^[a-z]\d/i.test(palabra)) return palabra[0].toUpperCase() + palabra.slice(1)
  return /^[a-z]/.test(palabra) ? palabra[0].toUpperCase() + palabra.slice(1) : palabra
}

/** «anthropic/claude-x» y «~anthropic/…» (OpenRouter): lo de antes de la barra es la casa, no el nombre. */
export const sinCasa = (id: string) => id.replace(/^~/, '').split('/').pop() ?? id

/** El nombre para enseñar, sin guiones; del catálogo si lo hay y, si no, sacado del id. */
export function nombreBonito(id: string, nombre?: string | null): string {
  const dado = nombre?.trim()
  if (dado) {
    // «Anthropic: Claude Fable Latest» → «Claude Fable Latest» (OpenRouter pone la casa delante).
    const limpio = dado.replace(/^[^:]{2,24}:\s+/, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
    // Las palabras cortas («de», «of») se quedan como vienen.
    return limpio
      .split(' ')
      .map((p) => (p.length >= 3 ? conMayuscula(p) : p))
      .join(' ')
  }
  const trozos = sinCasa(id)
    .split(/[-_\s]+/)
    .filter(Boolean)
  // «claude-haiku-5-5» → «5.5»: dos números seguidos son una versión.
  const juntos: string[] = []
  for (const t of trozos) {
    const antes = juntos.at(-1)
    if (antes !== undefined && /^\d+$/.test(t) && /^\d+$/.test(antes) && t.length <= 2 && antes.length <= 2) juntos[juntos.length - 1] = `${antes}.${t}`
    else juntos.push(t)
  }
  return juntos.map(conMayuscula).join(' ')
}

/** Las casas con logo (los archivos de LogoModelo.tsx). */
export type Casa =
  | 'claude'
  | 'openai'
  | 'gemini'
  | 'gemma'
  | 'deepseek'
  | 'qwen'
  | 'kimi'
  | 'zhipu'
  | 'minimax'
  | 'grok'
  | 'mistral'
  | 'meta'
  | 'mimo'
  | 'hunyuan'
  | 'stepfun'
  | 'longcat'
  | 'nvidia'
  | 'microsoft'
  | 'cohere'
  | 'perplexity'
  | 'opencode'
  | 'openrouter'
  | 'groq'
  | 'google'
  | 'anthropic'

const POR_NOMBRE: [RegExp, Casa][] = [
  [/claude|anthropic/, 'claude'],
  [/gemma/, 'gemma'],
  [/gemini|deep-research/, 'gemini'],
  [/deepseek/, 'deepseek'],
  [/qwen|qwq/, 'qwen'],
  [/kimi|moonshot/, 'kimi'],
  [/glm|zhipu|z-ai/, 'zhipu'],
  [/minimax/, 'minimax'],
  [/grok|x-ai|xai/, 'grok'],
  [/mistral|codestral|magistral|devstral|ministral|pixtral|voxtral/, 'mistral'],
  [/llama|meta-|muse/, 'meta'],
  [/mimo|xiaomi/, 'mimo'],
  [/^hy\d|hunyuan|tencent/, 'hunyuan'],
  [/^step|stepfun/, 'stepfun'],
  [/longcat|meituan/, 'longcat'],
  [/nemotron|nvidia/, 'nvidia'],
  [/^phi|microsoft/, 'microsoft'],
  [/command|cohere/, 'cohere'],
  [/sonar|perplexity/, 'perplexity'],
  [/gpt|^o\d|chatgpt|openai|davinci|codex/, 'openai'],
]

const DEL_PROVEEDOR: Record<string, Casa> = {
  'opencode-go': 'opencode',
  opencode: 'opencode',
  openrouter: 'openrouter',
  groq: 'groq',
  xai: 'grok',
  deepseek: 'deepseek',
  mistral: 'mistral',
  google: 'google',
  anthropic: 'anthropic',
  openai: 'openai',
}

/** De qué casa es un modelo (por su id, con la casa de OpenRouter delante si la trae); si no se sabe, la del proveedor. */
export function casaDe(id: string, proveedor?: string): Casa | undefined {
  const texto = id.toLowerCase().replace(/^~/, '')
  for (const [patron, casa] of POR_NOMBRE) if (patron.test(texto) || patron.test(sinCasa(texto))) return casa
  return proveedor ? DEL_PROVEEDOR[proveedor] : undefined
}

/** La casa de un proveedor, para su logo en el desplegable. */
export const casaDelProveedor = (proveedor: string): Casa | undefined => DEL_PROVEEDOR[proveedor]

const registro = (v: unknown): Record<string, unknown> | undefined => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined)

/** La lista que da el harness (`--modelos`), estrechada; lo que no se entienda se deja fuera. */
export function leerListaModelos(datos: unknown): ListaModelosIA {
  const r = registro(datos)
  const lista = Array.isArray(r?.modelos) ? r.modelos : []
  const modelos = lista.flatMap((m): ModeloIA[] => {
    const o = registro(m)
    const id = typeof o?.id === 'string' ? o.id.trim() : ''
    if (!id || id.length > 200) return []
    return [{ id, ...(typeof o?.nombre === 'string' && o.nombre.trim() ? { nombre: o.nombre.trim().slice(0, 120) } : {}), ...(typeof o?.imagenes === 'boolean' ? { imagenes: o.imagenes } : {}) }]
  })
  return { modelos, enVivo: r?.enVivo === true, ...(typeof r?.aviso === 'string' && r.aviso ? { aviso: r.aviso } : {}) }
}
