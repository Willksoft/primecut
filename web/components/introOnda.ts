import { TRAZO_LOGO } from '@/lib/logo'
import { ANCHO, CELDA, DEGRADADO, DURACION_ONDA, ETIQUETA, ICONO, TEXTO, type Pixel } from './introLogo'

/**
 * Onda de la intro: con WebGL se dibuja la pantalla en dos capas (logo en píxeles y logo nítido) y un sombreador
 * la deforma como una onda gravitacional: primero el centro se hunde como un agujero negro y luego salen anillos
 * como en el agua, que curvan el fondo (una malla tenue) y las letras. Al pasar el frente, los píxeles quedan nítidos.
 */

const VERTICES = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

const FRAGMENTOS = `
precision highp float;
uniform sampler2D uPix;
uniform sampler2D uNit;
uniform vec2 uRes;
uniform vec2 uCentro;
uniform float uT;
uniform float uDur;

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

vec3 capa(vec2 q, float nitido) {
  vec2 uv = clamp(q / uRes, 0.0, 1.0);
  return mix(texture2D(uPix, uv).rgb, texture2D(uNit, uv).rgb, nitido);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float diag = length(uRes);
  vec2 d = p - uCentro;
  float r = length(d);
  vec2 dir = r > 0.001 ? d / r : vec2(0.0);
  float prog = clamp(uT / uDur, 0.0, 1.0);
  float apaga = 1.0 - smoothstep(0.35, 1.0, prog);

  // Agujero negro: el centro se hunde y arrastra el espacio hacia dentro antes de soltar la onda.
  float hueco = smoothstep(0.0, 0.22, uT) * (1.0 - smoothstep(0.22, 0.6, uT));
  float r0 = 0.17 * diag;
  float lente = hueco * 0.65 * r0 * r0 / (r + r0 * 0.4);

  // Anillos como en el agua: tres frentes que salen del centro y se van calmando.
  float vel = 0.5 * diag;
  float frente = max(uT - 0.38, 0.0) * vel;
  float lambda = 0.07 * diag;
  float desp = 0.0;
  float cresta = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float ri = frente - fi * lambda * 1.4;
    float x = r - ri;
    float env = exp(-(x * x) / (lambda * lambda * 0.6)) * step(0.0, ri);
    float amp = (1.0 - fi * 0.3) * apaga;
    float w = sin(x / lambda * 6.2831);
    desp += env * w * amp;
    cresta += env * max(w, 0.0) * amp;
  }
  vec2 off = dir * (desp * 0.05 * diag + lente);
  vec2 q = p + off;

  // Donde ya pasó el frente, el logo queda nítido.
  float nitido = clamp((frente - r) / (0.12 * diag), 0.0, 1.0);

  // Aberración cromática en las crestas, como una lente holográfica.
  vec2 ca = dir * (abs(desp) * 0.006 * diag + hueco * 3.0);
  vec3 col;
  col.r = capa(q + ca, nitido).r;
  col.g = capa(q, nitido).g;
  col.b = capa(q - ca, nitido).b;

  // Malla del espacio: casi invisible en reposo, se curva y brilla con la onda.
  float tono = atan(d.y, d.x) / 6.2831 + 0.5;
  vec3 h = holo(tono + uT * 0.15);
  vec2 g = q / (0.05 * diag);
  vec2 gf = abs(fract(g) - 0.5);
  float linea = smoothstep(0.46, 0.5, max(gf.x, gf.y));
  float malla = (0.07 + 0.9 * abs(desp) + 0.7 * hueco) * apaga * smoothstep(0.0, 0.15, uT);
  col += linea * malla * h * 0.3;

  // Luz en las crestas y un halo en el borde del agujero.
  col += h * cresta * 0.22;
  col += h * hueco * 0.25 * exp(-pow((r - r0 * 0.55) / (r0 * 0.25), 2.0));

  gl_FragColor = vec4(col, 1.0);
}
`

type Caja = { left: number; top: number; width: number }

/** Dibuja una capa del tamaño de la pantalla con el logo en el mismo sitio que ocupa el SVG. */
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

export function dibujarCapas(pixeles: Pixel[], caja: Caja, ancho: number, alto: number, dpr: number) {
  // El viewBox del SVG empieza en -10: una unidad mide caja.width / (ANCHO + 20) píxeles de pantalla.
  const u = (caja.width / (ANCHO + 20)) * dpr
  const ox = caja.left * dpr + 10 * u
  const oy = caja.top * dpr + 10 * u

  const capaPixeles = lienzoBase(ancho, alto)
  const cp = capaPixeles.ctx
  if (cp) {
    for (const pasada of [9, 3]) {
      cp.shadowBlur = pasada * u
      for (const p of pixeles) {
        cp.fillStyle = p.color
        cp.shadowColor = p.color
        cp.beginPath()
        cp.roundRect(ox + (p.x + 0.6) * u, oy + (p.y + 0.6) * u, (CELDA - 1.2) * u, (CELDA - 1.2) * u, 1.2 * u)
        cp.fill()
      }
    }
  }

  const capaNitida = lienzoBase(ancho, alto)
  const cn = capaNitida.ctx
  if (cn) {
    cn.shadowColor = 'rgb(190 170 255 / 0.55)'
    cn.shadowBlur = 14 * dpr
    cn.fillStyle = '#fff'

    cn.save()
    cn.translate(ox, oy + ICONO.y * u)
    cn.scale((ICONO.alto / 260) * u, (ICONO.alto / 260) * u)
    cn.fill(new Path2D(TRAZO_LOGO))
    cn.restore()

    cn.font = `700 ${100 * u}px ${getComputedStyle(document.body).fontFamily}`
    const natural = cn.measureText('Prime Cut').width
    cn.save()
    cn.translate(ox + TEXTO.x * u, oy + TEXTO.base * u)
    cn.scale((TEXTO.ancho * u) / natural, 1)
    cn.fillText('Prime Cut', 0, 0)
    cn.restore()

    const bx = ox + ETIQUETA.x * u
    const by = oy + ETIQUETA.y * u
    const bw = ETIQUETA.ancho * u
    const bh = ETIQUETA.alto * u
    const degradado = cn.createLinearGradient(bx, by, bx + bw, by + bh * 0.6)
    for (const [parada, color] of DEGRADADO) degradado.addColorStop(parada, color)
    cn.fillStyle = degradado
    cn.beginPath()
    cn.roundRect(bx, by, bw, bh, ETIQUETA.radio * u)
    cn.fill()

    cn.shadowBlur = 0
    cn.fillStyle = '#1a1236'
    cn.font = `800 ${50 * u}px ${getComputedStyle(document.body).fontFamily}`
    cn.textAlign = 'center'
    if ('letterSpacing' in cn) cn.letterSpacing = `${4 * u}px`
    cn.fillText('PRO', bx + bw / 2, by + 52 * u)
  }

  return { pixeles: capaPixeles.lienzo, nitido: capaNitida.lienzo, centro: [ox + (ANCHO / 2) * u, oy + 60 * u] as const }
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
 * Prepara la onda en el lienzo. Devuelve una función que dibuja el instante `t` (segundos desde el pulso)
 * o null si el navegador no tiene WebGL; entonces se queda la deformación sencilla del SVG.
 */
export function prepararOnda(lienzo: HTMLCanvasElement, capas: ReturnType<typeof dibujarCapas>) {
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

  textura(gl, 0, capas.pixeles)
  textura(gl, 1, capas.nitido)
  gl.uniform1i(gl.getUniformLocation(programa, 'uPix'), 0)
  gl.uniform1i(gl.getUniformLocation(programa, 'uNit'), 1)
  gl.uniform2f(gl.getUniformLocation(programa, 'uRes'), lienzo.width, lienzo.height)
  gl.uniform2f(gl.getUniformLocation(programa, 'uCentro'), capas.centro[0], capas.centro[1])
  gl.uniform1f(gl.getUniformLocation(programa, 'uDur'), DURACION_ONDA)
  const uT = gl.getUniformLocation(programa, 'uT')
  gl.viewport(0, 0, lienzo.width, lienzo.height)

  return (t: number) => {
    gl.uniform1f(uT, t)
    gl.drawArrays(gl.TRIANGLES, 0, 6)
  }
}
