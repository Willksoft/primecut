/**
 * El logo de la casa de un modelo de IA o de un proveedor (de @lobehub/icons-static-svg, licencia MIT). Los de color
 * van tal cual; los de un solo color toman el de la letra (máscara), para leerse en el tema claro y en el oscuro.
 */
import type { CSSProperties } from 'react'
import type { Casa } from '../model/modelosIA'
import anthropic from '@lobehub/icons-static-svg/icons/anthropic.svg?url'
import claude from '@lobehub/icons-static-svg/icons/claude-color.svg?url'
import cohere from '@lobehub/icons-static-svg/icons/cohere-color.svg?url'
import deepseek from '@lobehub/icons-static-svg/icons/deepseek-color.svg?url'
import gemini from '@lobehub/icons-static-svg/icons/gemini-color.svg?url'
import gemma from '@lobehub/icons-static-svg/icons/gemma-color.svg?url'
import google from '@lobehub/icons-static-svg/icons/google-color.svg?url'
import grok from '@lobehub/icons-static-svg/icons/grok.svg?url'
import groq from '@lobehub/icons-static-svg/icons/groq.svg?url'
import hunyuan from '@lobehub/icons-static-svg/icons/hunyuan-color.svg?url'
import kimi from '@lobehub/icons-static-svg/icons/kimi-color.svg?url'
import longcat from '@lobehub/icons-static-svg/icons/longcat-color.svg?url'
import meta from '@lobehub/icons-static-svg/icons/meta-color.svg?url'
import microsoft from '@lobehub/icons-static-svg/icons/microsoft-color.svg?url'
import mimo from '@lobehub/icons-static-svg/icons/xiaomimimo.svg?url'
import minimax from '@lobehub/icons-static-svg/icons/minimax-color.svg?url'
import mistral from '@lobehub/icons-static-svg/icons/mistral-color.svg?url'
import nvidia from '@lobehub/icons-static-svg/icons/nvidia-color.svg?url'
import openai from '@lobehub/icons-static-svg/icons/openai.svg?url'
import opencode from '@lobehub/icons-static-svg/icons/opencode.svg?url'
import openrouter from '@lobehub/icons-static-svg/icons/openrouter.svg?url'
import perplexity from '@lobehub/icons-static-svg/icons/perplexity-color.svg?url'
import qwen from '@lobehub/icons-static-svg/icons/qwen-color.svg?url'
import stepfun from '@lobehub/icons-static-svg/icons/stepfun-color.svg?url'
import zhipu from '@lobehub/icons-static-svg/icons/zhipu-color.svg?url'

/** La dirección de cada logo y si es de un solo color (entonces toma el de la letra). */
const LOGOS: Record<Casa, [string, boolean]> = {
  anthropic: [anthropic, true],
  claude: [claude, false],
  cohere: [cohere, false],
  deepseek: [deepseek, false],
  gemini: [gemini, false],
  gemma: [gemma, false],
  google: [google, false],
  grok: [grok, true],
  groq: [groq, true],
  hunyuan: [hunyuan, false],
  kimi: [kimi, false],
  longcat: [longcat, false],
  meta: [meta, false],
  microsoft: [microsoft, false],
  mimo: [mimo, true],
  minimax: [minimax, false],
  mistral: [mistral, false],
  nvidia: [nvidia, false],
  openai: [openai, true],
  opencode: [opencode, true],
  openrouter: [openrouter, true],
  perplexity: [perplexity, false],
  qwen: [qwen, false],
  stepfun: [stepfun, false],
  zhipu: [zhipu, false],
}

export function LogoModelo({ casa, size = 16 }: { casa?: Casa; size?: number }) {
  const logo = casa ? LOGOS[casa] : undefined
  const caja: CSSProperties = { width: size, height: size }
  if (!logo) return <span className="logo-modelo logo-modelo-vacio" style={caja} aria-hidden />
  const [url, unColor] = logo
  if (unColor) return <span className="logo-modelo logo-modelo-tinta" style={{ ...caja, maskImage: `url("${url}")`, WebkitMaskImage: `url("${url}")` }} aria-hidden />
  return <img className="logo-modelo" src={url} alt="" style={caja} draggable={false} />
}
