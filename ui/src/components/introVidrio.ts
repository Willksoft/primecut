import { TRAZO_LOGO, VISTA_LOGO } from '../marca'
import { DEGRADADO, FIN_VIDRIO, GOTA, VIDRIO_FUERA } from './introLogo'

/**
 * Vidrio líquido de la intro, el mismo de la web (web/components/introVidrio.ts): con WebGL se dibuja el logo en una
 * textura del tamaño de la ventana y un sombreador lo enseña a través de una gota de cristal. La gota crece como una
 * burbuja redonda que agranda y refracta el logo, con un reflejo tenue en los colores de PRO, y sigue creciendo despacio
 * hasta salirse de la ventana dejando el logo.
 */

const VERTICES = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

const FRAGMENTOS = `
precision highp float;
uniform sampler2D uNit;
uniform vec2 uRes;
uniform vec2 uCentro;
uniform vec2 uMitad;
uniform float uT;
uniform float uDpr;

vec3 holo(float t) {
  vec3 c0 = vec3(0.788, 0.722, 1.0);
  vec3 c1 = vec3(0.624, 0.847, 1.0);
  vec3 c2 = vec3(0.722, 1.0, 0.894);
  vec3 c3 = vec3(1.0, 0.914, 0.690);
  vec3 c4 = vec3(1.0, 0.761, 0.918);
  vec3 c5 = vec3(0.725, 0.651, 1.0);
  float s = fract(t) * 6.0;
  float f = fract(s);
  if (s < 1.0) return mix(c0, c1, f);
  if (s < 2.0) return mix(c1, c2, f);
  if (s < 3.0) return mix(c2, c3, f);
  if (s < 4.0) return mix(c3, c4, f);
  if (s < 5.0) return mix(c4, c5, f);
  return mix(c5, c0, f);
}

vec3 capa(vec2 q) {
  return texture2D(uNit, clamp(q / uRes, 0.0, 1.0)).rgb;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 q = p - uCentro;
  float px = uDpr;
  float a = uT - ${GOTA.toFixed(2)};

  // La gota crece hasta ser una burbuja del alto del logo y luego sigue creciendo despacio hasta salirse de la ventana.
  float alto = uMitad.y * 1.55;
  float g = clamp(a / 0.8, 0.0, 1.0) - 1.0;
  float crece = 1.0 + 2.2 * g * g * g + 1.2 * g * g;
  float mo = 1.0 - clamp((a - 0.6) / 2.6, 0.0, 1.0);
  float m = 1.0 - pow(mo, 2.2);
  float R = mix(alto * 1.08 * crece, length(uRes) * 0.5 + 0.2 * min(uRes.x, uRes.y), m) * step(0.0, a);
  float dist = length(q);
  float sd = dist - R;
  vec2 n = dist > 0.001 ? q / dist : vec2(0.0);

  // Cuánto vidrio queda: cuando la burbuja ya pasó los bordes de la ventana se apaga y solo queda el logo.
  float vf = (1.0 - smoothstep(1.9, 2.5, a)) * (1.0 - smoothstep(${VIDRIO_FUERA.toFixed(2)}, ${FIN_VIDRIO.toFixed(2)}, uT));

  // Refracción: la burbuja agranda el logo y su borde lo curva, con dispersión de color, sin filo marcado.
  float lado = max(R, 1.0);
  float bisel = lado * 0.7;
  float borde = 1.0 - clamp(-sd / bisel, 0.0, 1.0);
  float k = mix(1.0, 0.5, smoothstep(0.3, 1.6, a)) * vf;
  float zoom = mix(mix(0.32, 1.0, smoothstep(0.05, 1.5, a)), 1.0, 1.0 - vf);
  vec2 base = uCentro + q * zoom - n * pow(borde, 2.2) * bisel * 0.5 * k;
  vec2 ca = n * pow(borde, 1.5) * (1.5 * px + bisel * 0.03) * k;
  vec3 dentro = vec3(capa(base + ca).r, capa(base).g, capa(base - ca).b);
  // Borde difuso: la burbuja se funde con el negro en vez de cortarse con una línea.
  float suave = max(2.0 * px, lado * 0.06);
  float mascara = 1.0 - smoothstep(-suave, suave * 0.3, sd);

  // Reflejo iridiscente muy tenue dentro del borde, con los colores de PRO.
  float ang = atan(q.y, q.x);
  float th = 2.3 + uT * 0.7;
  float luz = pow(abs(dot(n, vec2(cos(th), sin(th)))), 4.0);
  vec3 h = clamp(holo(ang / 6.2831 + uT * 0.12) * 1.35 - 0.25, 0.0, 1.0);
  float halo = exp(-abs(sd + suave) / (0.08 * lado + 2.0 * px));
  vec3 brillo = h * halo * (0.05 + 0.22 * luz) * smoothstep(0.0, 0.1, a);

  vec3 vidrio = dentro * mascara + brillo * vf;
  gl_FragColor = vec4(mix(capa(p), vidrio, vf), 1.0);
}
`

/** Lienzo negro del tamaño de la ventana. */
function lienzoBase(ancho: number, alto: number) {
  const lienzo = document.createElement('canvas')
  lienzo.width = ancho
  lienzo.height = alto
  const ctx = lienzo.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, ancho, alto)
  }
  return { lienzo, ctx }
}

/** Escribe un texto con la letra y el espaciado de un elemento, agrandados como el logo; `arriba` es la parte alta de su línea. */
function escribir(ctx: CanvasRenderingContext2D, texto: string, estilo: CSSStyleDeclaration, escala: number, x: number, arriba: number, alturaLinea?: number) {
  const tamano = parseFloat(estilo.fontSize) * escala
  ctx.font = `${estilo.fontWeight} ${tamano}px ${estilo.fontFamily}`
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${(parseFloat(estilo.letterSpacing) || 0) * escala}px`
  const m = ctx.measureText(texto)
  const contenido = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent
  // Con un alto de línea fijo, el texto queda centrado en él (como hace el navegador con el interlineado).
  const margen = alturaLinea === undefined ? 0 : (alturaLinea - contenido) / 2
  ctx.fillText(texto, x, arriba + margen + m.fontBoundingBoxAscent)
}

/**
 * Dibuja en una capa del tamaño de la ventana el logo tal como se ve en la intro: se mide la copia de la marca de la
 * portada (agrandada) y se dibuja cada pieza en el mismo sitio, para que al quitar el vidrio no se note el cambio.
 */
export function dibujarCapas(clon: HTMLElement, ancho: number, alto: number, dpr: number) {
  const caja = clon.getBoundingClientRect()
  const escala = caja.width / clon.offsetWidth
  const { lienzo, ctx } = lienzoBase(ancho, alto)
  if (ctx) {
    ctx.scale(dpr, dpr)
    ctx.shadowColor = 'rgb(190 170 255 / 0.55)'
    ctx.shadowBlur = 14 * dpr
    ctx.fillStyle = '#fff'
    ctx.textAlign = 'left'

    const icono = clon.querySelector('svg')?.getBoundingClientRect()
    if (icono) {
      ctx.save()
      ctx.translate(icono.left, icono.top)
      ctx.scale(icono.width / VISTA_LOGO.ancho, icono.height / VISTA_LOGO.alto)
      ctx.fill(new Path2D(TRAZO_LOGO))
      ctx.restore()
    }

    const nodo = clon.querySelector('.marca-texto')?.firstChild
    if (nodo?.nodeType === Node.TEXT_NODE) {
      const rango = document.createRange()
      rango.setStart(nodo, 0)
      const nombre = (nodo.textContent ?? '').trim()
      rango.setEnd(nodo, nombre.length)
      const r = rango.getBoundingClientRect()
      escribir(ctx, nombre, getComputedStyle(clon), escala, r.left, r.top)
    }

    const etiqueta = clon.querySelector('.etiqueta-pro')
    const letrero = clon.querySelector('.etiqueta-pro-texto')
    if (etiqueta && letrero) {
      const e = etiqueta.getBoundingClientRect()
      const degradado = ctx.createLinearGradient(e.left, e.top, e.right, e.bottom)
      for (const [parada, color] of DEGRADADO) degradado.addColorStop(parada, color)
      ctx.fillStyle = degradado
      ctx.beginPath()
      ctx.roundRect(e.left, e.top, e.width, e.height, (parseFloat(getComputedStyle(etiqueta).borderTopLeftRadius) || 0) * escala)
      ctx.fill()
      ctx.shadowBlur = 0
      const estilo = getComputedStyle(letrero)
      const l = letrero.getBoundingClientRect()
      ctx.fillStyle = estilo.color
      escribir(ctx, 'PRO', estilo, escala, l.left, l.top, l.height)
    }
  }
  return {
    nitido: lienzo,
    centro: [(caja.left + caja.width / 2) * dpr, (caja.top + caja.height / 2) * dpr] as const,
    mitad: [(caja.width / 2) * dpr, (caja.height / 2) * dpr] as const,
  }
}

function compilar(gl: WebGLRenderingContext, tipo: number, fuente: string) {
  const sombreador = gl.createShader(tipo)
  if (!sombreador) throw new Error('No se pudo crear el sombreador')
  gl.shaderSource(sombreador, fuente)
  gl.compileShader(sombreador)
  if (!gl.getShaderParameter(sombreador, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sombreador) ?? 'Sombreador sin compilar')
  return sombreador
}

function textura(gl: WebGLRenderingContext, unidad: number, imagen: HTMLCanvasElement) {
  const t = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + unidad)
  gl.bindTexture(gl.TEXTURE_2D, t)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, imagen)
}

/**
 * Prepara el vidrio en el lienzo. Devuelve una función que dibuja el instante `t` (segundos desde que empezó la intro)
 * o null si no hay WebGL; entonces se queda el revelado sencillo de la marca.
 */
export function prepararVidrio(lienzo: HTMLCanvasElement, capas: ReturnType<typeof dibujarCapas>, dpr: number) {
  const gl = lienzo.getContext('webgl', { antialias: false, premultipliedAlpha: false })
  if (!gl) return null
  const programa = gl.createProgram()
  if (!programa) return null
  gl.attachShader(programa, compilar(gl, gl.VERTEX_SHADER, VERTICES))
  gl.attachShader(programa, compilar(gl, gl.FRAGMENT_SHADER, FRAGMENTOS))
  gl.linkProgram(programa)
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(programa) ?? 'Programa sin enlazar')
  gl.useProgram(programa)

  const bufer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, bufer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW)
  const pos = gl.getAttribLocation(programa, 'aPos')
  gl.enableVertexAttribArray(pos)
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)

  textura(gl, 0, capas.nitido)
  gl.uniform1i(gl.getUniformLocation(programa, 'uNit'), 0)
  gl.uniform2f(gl.getUniformLocation(programa, 'uRes'), lienzo.width, lienzo.height)
  gl.uniform2f(gl.getUniformLocation(programa, 'uCentro'), capas.centro[0], capas.centro[1])
  gl.uniform2f(gl.getUniformLocation(programa, 'uMitad'), capas.mitad[0], capas.mitad[1])
  gl.uniform1f(gl.getUniformLocation(programa, 'uDpr'), dpr)
  const uT = gl.getUniformLocation(programa, 'uT')
  gl.viewport(0, 0, lienzo.width, lienzo.height)

  return (t: number) => {
    gl.uniform1f(uT, t)
    gl.drawArrays(gl.TRIANGLES, 0, 6)
  }
}
