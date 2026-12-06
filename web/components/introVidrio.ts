import { TRAZO_LOGO } from '@/lib/logo'
import { ALTO, ANCHO, DEGRADADO, ETIQUETA, FIN_VIDRIO, GOTA, ICONO, TEXTO, VIDRIO_FUERA } from './introLogo'

/**
 * Vidrio líquido de la intro: con WebGL se dibuja el logo en una textura del tamaño de la pantalla y un sombreador lo
 * enseña a través de una gota de cristal. La gota crece como una burbuja que agranda y refracta el logo, se estira en una
 * placa con el borde iridiscente (los colores de PRO) y estelas a los lados, se asienta y al final el cristal desaparece.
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

// Distancia con signo a un rectángulo redondeado centrado (negativa dentro).
float caja(vec2 q, vec2 b, float r) {
  vec2 w = abs(q) - b + r;
  return length(max(w, 0.0)) + min(max(w.x, w.y), 0.0) - r;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 q = p - uCentro;
  float px = uDpr;
  float a = uT - ${GOTA.toFixed(2)};

  // Placa final: el logo con margen y esquinas muy redondas, como un icono de cristal.
  float alto = uMitad.y * 1.55;
  float ancho = min(uMitad.x + uMitad.y * 0.55, uRes.x * 0.5 - 6.0 * px);
  float radioFin = alto * 0.62;

  // La gota crece hasta ser una burbuja (con un pequeño rebote) y luego se estira con elasticidad.
  float g = clamp(a / 0.45, 0.0, 1.0) - 1.0;
  float crece = 1.0 + 2.2 * g * g * g + 1.2 * g * g;
  float R = alto * 1.08 * crece * step(0.0, a);
  float mo = clamp((a - 0.32) / 0.8, 0.0, 1.0);
  float m = 1.0 - exp(-5.5 * mo) * cos(8.5 * mo);
  vec2 b = max(vec2(mix(R, ancho, m), mix(R, alto, m)), vec2(0.0));
  float r = min(mix(R, radioFin, clamp(m, 0.0, 1.0)), min(b.x, b.y));

  float sd = caja(q, b, r);
  vec2 e = vec2(1.0, 0.0);
  vec2 n = vec2(caja(q + e.xy, b, r) - caja(q - e.xy, b, r), caja(q + e.yx, b, r) - caja(q - e.yx, b, r));
  n = n / max(length(n), 1e-4);

  // Cuánto vidrio queda: al final se desvanece y solo queda el logo.
  float vf = 1.0 - smoothstep(${VIDRIO_FUERA.toFixed(2)}, ${FIN_VIDRIO.toFixed(2)}, uT);
  float aparece = smoothstep(0.0, 0.06, a);

  // Refracción: la burbuja agranda el logo y el bisel lo curva hacia los bordes, con dispersión de color.
  float lado = max(min(b.x, b.y), 1.0);
  float bisel = lado * 0.7;
  float borde = 1.0 - clamp(-sd / bisel, 0.0, 1.0);
  float k = mix(1.0, 0.35, smoothstep(0.2, 1.5, a)) * vf;
  float zoom = mix(mix(0.32, 1.0, smoothstep(0.05, 0.95, a)), 1.0, 1.0 - vf);
  vec2 base = uCentro + q * zoom - n * pow(borde, 2.2) * bisel * 0.5 * k;
  vec2 ca = n * pow(borde, 1.5) * (1.5 * px + bisel * 0.03) * k;
  vec3 dentro = vec3(capa(base + ca).r, capa(base).g, capa(base - ca).b);
  dentro += vec3(0.75, 0.78, 0.95) * (0.045 + 0.05 * borde) * vf;
  float mascara = clamp(0.5 - sd, 0.0, 1.0);

  // Borde iridiscente: un filo fino y un brillo hacia dentro, más fuerte donde da la luz (que gira despacio).
  float ang = atan(q.y, q.x);
  float th = 2.3 + uT * 0.7;
  float luz = pow(abs(dot(n, vec2(cos(th), sin(th)))), 4.0);
  vec3 h = clamp(holo(ang / 6.2831 + uT * 0.12) * 1.35 - 0.25, 0.0, 1.0);
  float aro = exp(-pow(sd / max(1.3 * px, lado * 0.015), 2.0));
  float halo = exp(-max(-sd, 0.0) / (0.1 * lado + 2.0 * px)) * step(sd, 0.0);
  float fuera = exp(-max(sd, 0.0) / (0.18 * lado + 2.0 * px)) * step(0.0, sd);
  vec3 brillo = h * (aro * (0.4 + 1.6 * luz) + halo * (0.14 + 0.7 * luz) + fuera * 0.1 * (0.3 + luz));

  // Estelas a los lados mientras se estira, como en el video: ecos del borde que se quedan atrás.
  float estela = smoothstep(0.25, 0.45, a) * (1.0 - smoothstep(0.65, 1.15, a));
  if (estela > 0.0 && sd > 0.0) {
    float lat = 1.0 - smoothstep(b.y - r, b.y, abs(q.y));
    for (int i = 1; i <= 4; i++) {
      float fi = float(i);
      float sg = caja(vec2(q.x - sign(q.x) * fi * alto * 0.16, q.y), b, r);
      brillo += h * exp(-pow(sg / (alto * 0.035 + px), 2.0)) * lat * estela * 0.5 / fi;
    }
  }

  vec3 vidrio = dentro * mascara + brillo * aparece;
  gl_FragColor = vec4(mix(capa(p), vidrio, vf), 1.0);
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

export function dibujarCapas(caja: Caja, ancho: number, alto: number, dpr: number) {
  // El viewBox del SVG empieza en -10: una unidad mide caja.width / (ANCHO + 20) píxeles de pantalla.
  const u = (caja.width / (ANCHO + 20)) * dpr
  const ox = caja.left * dpr + 10 * u
  const oy = caja.top * dpr + 10 * u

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

  return {
    nitido: capaNitida.lienzo,
    centro: [ox + (ANCHO / 2) * u, oy + (ALTO / 2) * u] as const,
    mitad: [(ANCHO / 2) * u, (ALTO / 2) * u] as const,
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
 * o null si el navegador no tiene WebGL; entonces se queda el revelado sencillo del SVG.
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
