/**
 * Efectos, filtros y transiciones de la vista previa, en la tarjeta gráfica. Cada uno
 * hace la misma cuenta que su filtro de FFmpeg al exportar (ver Effects.cs y xfade).
 * Las coordenadas van en píxeles, con la fila 0 arriba, como en FFmpeg.
 */
import { isOwn, sidesAt } from '../model/ktrans'
import { COUNT, isAnimated, paramsAt } from '../model/animfx'
import type { Keying } from '../model/chroma'
import { encendido } from './encendido.ts'
import { alVolverGrafica, falloDeDibujo, SinGrafica } from './grafica.ts'
import { HALO_RADIUS, type EdgeSteps } from '../model/cutout'
import { homography, invert3, type Corners } from '../model/mask'
import { LUT_SIZE, saturationMatrix, stages, type Color } from '../model/color'
import type { Applied, Grade } from '../model/fx.ts'

type Source = TexImageSource

const VERTEX = `#version 300 es
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`

const HEAD = `#version 300 es
precision highp float;
uniform sampler2D u_a;
uniform sampler2D u_b;
uniform vec2 u_size;
uniform float u_flip;
out vec4 color;
/** Píxel (x, y) de una imagen, recortado a sus bordes. */
vec4 at(sampler2D image, float x, float y) {
  vec2 p = clamp(vec2(floor(x), floor(y)), vec2(0.0), u_size - 1.0);
  return texelFetch(image, ivec2(p), 0);
}
vec2 pixel() {
  vec2 p = floor(gl_FragCoord.xy);
  if (u_flip > 0.5) p.y = u_size.y - 1.0 - p.y;
  return p;
}`

/** Cuerpo de cada paso: recibe `x`, `y` y devuelve el color en `color`. */
const PASSES: Record<string, string> = {
  copy: 'color = at(u_a, x, y);',
  // Esquinas movidas, como `perspective` al exportar: cada punto busca de dónde viene (u_inv)
  // y mezcla los cuatro de alrededor; fuera de la imagen es transparente.
  warp: `
    vec2 q = (vec2(x, y) + 0.5) / u_size * (1.0 + 2.0 * u_margin) - u_margin;
    vec3 h = u_inv * vec3(q, 1.0);
    vec2 s = h.xy / h.z * u_input - 0.5;
    ivec2 base = ivec2(floor(s));
    vec2 f = s - floor(s);
    vec4 sum = vec4(0.0);
    for (int j = 0; j < 2; j++)
      for (int i = 0; i < 2; i++) {
        ivec2 p = base + ivec2(i, j);
        float part = (i == 1 ? f.x : 1.0 - f.x) * (j == 1 ? f.y : 1.0 - f.y);
        if (p.x >= 0 && p.y >= 0 && p.x < int(u_input.x) && p.y < int(u_input.y)) {
          vec4 c = texelFetch(u_a, p, 0);
          sum += vec4(c.rgb * c.a, c.a) * part;
        }
      }
    color = sum.a > 0.0 ? vec4(sum.rgb / sum.a, sum.a) : vec4(0.0);`,
  // Croma, como Renderer.Cut al exportar: la transparencia se calcula por cada punto de color
  // (2×2 píxeles) y se suaviza con los 3×3 vecinos; después se limpia el reflejo.
  chroma: `
    float alpha = 0.0;
    for (int j = -1; j <= 1; j++)
      for (int i = -1; i <= 1; i++) {
        float bx = floor(x / 2.0) * 2.0 + float(i) * 2.0;
        float by = floor(y / 2.0) * 2.0 + float(j) * 2.0;
        vec3 c = (at(u_a, bx, by).rgb + at(u_a, bx + 1.0, by).rgb + at(u_a, bx, by + 1.0).rgb + at(u_a, bx + 1.0, by + 1.0).rgb) * 0.25 * 255.0;
        vec2 uv = floor(vec2(
          128.0 + dot(c, vec3(-0.148223, -0.290993, 0.439216)),
          128.0 + dot(c, vec3(0.439216, -0.367788, -0.071427))) + 0.5);
        float diff = length(uv - u_key) / 360.624;
        alpha += clamp((diff - u_similarity) / max(u_blend, 0.0005), 0.0, 1.0);
      }
    alpha /= 9.0;
    vec4 c = at(u_a, x, y);
    vec3 v = c.rgb;
    if (u_blue > 0.5) v.b -= max(v.b - (v.r + v.g) * 0.5, 0.0) * u_spill;
    else v.g -= max(v.g - (v.r + v.b) * 0.5, 0.0) * u_spill;
    color = vec4(v, c.a * alpha);`,
  // Quitar el fondo (ver cutout.ts): la rampa que lleva [low, high] del recorte a [0, 1]; con el color de dentro
  // ya difuminado (u_c, premultiplicado), el del borde se sustituye por el de dentro, como al exportar.
  level: `
    float m = at(u_a, x, y).r;
    float v = clamp((m - u_low) / max(u_high - u_low, 0.001), 0.0, 1.0);
    color = vec4(v, v, v, 1.0);`,
  premul: `
    vec4 c = at(u_a, x, y);
    float a = at(u_b, x, y).r;
    color = vec4(c.rgb * a, a);`,
  tone: `
    vec4 c = at(u_a, x, y);
    vec3 v = clamp(u_gain * c.rgb, 0.0, 1.0);
    v = clamp((v - 0.5) * u_contrast + 0.5, 0.0, 1.0);
    color = vec4(clamp(u_matrix * v, 0.0, 1.0), c.a);`,
  grade: `
    vec4 c = at(u_a, x, y);
    vec3 v = clamp(u_matrix * c.rgb, 0.0, 1.0);
    color = vec4(clamp((v - 0.5) * u_contrast + 0.5 + u_lift, 0.0, 1.0), c.a);`,
  gauss: `
    vec4 sum = vec4(0.0);
    float total = 0.0;
    float reach = ceil(u_sigma * 2.5);
    float jump = max(1.0, floor(reach / 24.0));
    for (float i = -reach; i <= reach; i += jump) {
      float w = exp(-0.5 * i * i / (u_sigma * u_sigma));
      sum += at(u_a, x + i * u_dir.x, y + i * u_dir.y) * w;
      total += w;
    }
    color = sum / total;`,
  sharpen: `
    vec4 c = at(u_a, x, y);
    vec3 sum = vec3(0.0);
    for (float i = -2.0; i <= 2.0; i++)
      for (float j = -2.0; j <= 2.0; j++)
        sum += at(u_a, x + i, y + j).rgb * (3.0 - abs(i)) * (3.0 - abs(j));
    color = vec4(clamp(c.rgb + (c.rgb - sum / 81.0) * u_amount * 2.5, 0.0, 1.0), c.a);`,
  screen: `
    vec4 c = at(u_a, x, y);
    vec3 soft = at(u_b, x, y).rgb * u_tint;
    vec3 lit = 1.0 - (1.0 - c.rgb) * (1.0 - soft);
    color = vec4(mix(c.rgb, lit, u_amount), c.a);`,
  pixelate: `
    float side = u_side;
    vec2 first = floor(vec2(x, y) / side) * side;
    vec4 sum = vec4(0.0);
    float n = 0.0;
    float jump = max(1.0, floor(side / 8.0));
    for (float i = 0.0; i < side; i += jump)
      for (float j = 0.0; j < side; j += jump)
        if (first.x + i < u_size.x && first.y + j < u_size.y) { sum += at(u_a, first.x + i, first.y + j); n++; }
    color = sum / n;`,
  mirror: 'float half_ = floor(u_size.x / 2.0); color = at(u_a, x < half_ ? x : 2.0 * half_ - 1.0 - x, y);',
  mirrorv: 'float half_ = floor(u_size.y / 2.0); color = at(u_a, x, y < half_ ? y : 2.0 * half_ - 1.0 - y);',
  kaleido: `
    vec2 half_ = floor(u_size / 2.0);
    color = at(u_a, x < half_.x ? x : 2.0 * half_.x - 1.0 - x, y < half_.y ? y : 2.0 * half_.y - 1.0 - y);`,
  fliph: 'color = at(u_a, u_size.x - 1.0 - x, y);',
  flipv: 'color = at(u_a, x, u_size.y - 1.0 - y);',
  shake: `
    vec2 big = floor(u_size * (1.0 + 0.1 * u_amount) / 2.0) * 2.0;
    vec2 spare = big - u_size;
    vec2 move = spare / 2.0 * vec2(1.0 + sin(u_time * 37.0), 1.0 + sin(u_time * 53.0));
    vec2 p = (vec2(x, y) + floor(move) + 0.5) / big;
    color = at(u_a, p.x * u_size.x, p.y * u_size.y);`,
  vignette: `
    vec4 c = at(u_a, x, y);
    vec2 d = vec2(x, y) - u_size / 2.0;
    float f = cos(u_angle * min(1.0, length(d) / length(u_size / 2.0)));
    color = vec4(c.rgb * f * f * f * f, c.a);`,
  grain: `
    vec4 c = at(u_a, x, y);
    float n = fract(sin(dot(vec2(x, y) + fract(u_time) * 100.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    color = vec4(clamp(c.rgb + n * u_amount * 0.24, 0.0, 1.0), c.a);`,
  bars: `
    vec4 c = at(u_a, x, y);
    color = (y < u_height || y >= u_size.y - u_height) ? vec4(0.0, 0.0, 0.0, c.a) : c;`,
  scanlines: `
    vec4 c = at(u_a, x, y);
    color = mod(y, u_step) < floor(u_step / 2.0) ? vec4(c.rgb * (1.0 - u_amount * 0.8), c.a) : c;`,
  rgbshift: `
    vec4 c = at(u_a, x, y);
    color = vec4(at(u_a, x - u_shift, y).r, c.g, at(u_a, x + u_shift, y).b, c.a);`,
  negative: `
    vec4 c = at(u_a, x, y);
    color = vec4(mix(c.rgb, 1.0 - c.rgb, u_amount), c.a);`,
  posterize: `
    vec4 c = at(u_a, x, y);
    vec3 v = floor(c.rgb * 255.0 + 0.5);
    color = vec4(min(floor(v / u_step) * u_step + floor(u_step / 2.0), 255.0) / 255.0, c.a);`,
  emboss: `
    vec4 c = at(u_a, x, y);
    vec3 sum = -2.0 * at(u_a, x - 1.0, y - 1.0).rgb - at(u_a, x, y - 1.0).rgb - at(u_a, x - 1.0, y).rgb + c.rgb
      + at(u_a, x + 1.0, y).rgb + at(u_a, x, y + 1.0).rgb + 2.0 * at(u_a, x + 1.0, y + 1.0).rgb;
    color = vec4(mix(c.rgb, clamp(sum, 0.0, 1.0), u_amount), c.a);`,
}

/** Las de `xfade`, con sus mismos nombres: P va de 1 (todo A) a 0 (todo B). */
const MIXES: Record<string, string> = {
  fade: 'color = mix_(A(x, y), B(x, y), P);',
  // FFmpeg mezcla en YUV con Y = 0 y 255, algo más negro y más blanco que los de la pantalla.
  fadeblack: 'color = through(vec4(vec3(-16.0 / 219.0), 1.0));',
  fadewhite: 'color = through(vec4(vec3(239.0 / 219.0), 1.0));',
  fadegrays: `
    vec4 a = A(x, y), b = B(x, y);
    vec3 luma = vec3(0.299, 0.587, 0.114);
    vec4 ga = vec4(vec3(dot(a.rgb, luma)), 1.0), gb = vec4(vec3(dot(b.rgb, luma)), 1.0);
    color = mix_(mix_(a, ga, smoothstep(0.8, 1.0, P)), mix_(gb, b, smoothstep(0.2, 1.0, P)), P);`,
  dissolve: `
    float n = fract(sin(x * 12.9898 + y * 78.233) * 43758.545);
    color = n * 2.0 + P * 2.0 - 1.5 >= 0.5 ? A(x, y) : B(x, y);`,
  pixelize: `
    float dist = ceil(min(P, 1.0 - P) * 50.0) / 50.0;
    float side = 2.0 * dist * min(w, h) / 20.0;
    float sx = side > 0.0 ? min((floor(x / side) + 0.5) * side, w - 1.0) : x;
    float sy = side > 0.0 ? min((floor(y / side) + 0.5) * side, h - 1.0) : y;
    color = mix_(A(sx, sy), B(sx, sy), P);`,
  zoomin: `
    float zf = smoothstep(0.5, 1.0, P);
    float zx = ((x / w - 0.5) * zf + 0.5) * (w - 1.0);
    float zy = ((y / h - 0.5) * zf + 0.5) * (h - 1.0);
    color = mix_(A(ceil(zx), ceil(zy)), B(x, y), smoothstep(0.0, 0.5, P));`,
  wipeleft: 'color = x > floor(w * P) ? B(x, y) : A(x, y);',
  wiperight: 'color = x > floor(w * (1.0 - P)) ? A(x, y) : B(x, y);',
  wipeup: 'color = y > floor(h * P) ? B(x, y) : A(x, y);',
  wipedown: 'color = y > floor(h * (1.0 - P)) ? A(x, y) : B(x, y);',
  smoothleft: 'color = soft(1.0 + x / w - P * 2.0);',
  smoothright: 'color = soft(1.0 + (w - 1.0 - x) / w - P * 2.0);',
  smoothup: 'color = soft(1.0 + y / h - P * 2.0);',
  smoothdown: 'color = soft(1.0 + (h - 1.0 - y) / h - P * 2.0);',
  wipetl: 'color = (y <= floor(h * P) && x <= floor(w * P)) ? A(x, y) : B(x, y);',
  wipetr: 'color = (y <= floor(h * P) && x > floor(w * (1.0 - P))) ? A(x, y) : B(x, y);',
  wipebl: 'color = (y > floor(h * (1.0 - P)) && x <= floor(w * P)) ? A(x, y) : B(x, y);',
  wipebr: 'color = (y > floor(h * (1.0 - P)) && x > floor(w * (1.0 - P))) ? A(x, y) : B(x, y);',
  diagtl: 'color = soft(1.0 + x / w * y / h - P * 2.0);',
  diagtr: 'color = soft(1.0 + (w - 1.0 - x) / w * y / h - P * 2.0);',
  diagbl: 'color = soft(1.0 + x / w * (h - 1.0 - y) / h - P * 2.0);',
  diagbr: 'color = soft(1.0 + (w - 1.0 - x) / w * (h - 1.0 - y) / h - P * 2.0);',
  slideleft: 'float zx = trunc(-P * w) + x; float zz = mod(zx, w); color = (zx >= 0.0 && zx < w) ? B(zz, y) : A(zz, y);',
  slideright: 'float zx = trunc(P * w) + x; float zz = mod(zx, w); color = (zx >= 0.0 && zx < w) ? B(zz, y) : A(zz, y);',
  slideup: 'float zy = trunc(-P * h) + y; float zz = mod(zy, h); color = (zy >= 0.0 && zy < h) ? B(x, zz) : A(x, zz);',
  slidedown: 'float zy = trunc(P * h) + y; float zz = mod(zy, h); color = (zy >= 0.0 && zy < h) ? B(x, zz) : A(x, zz);',
  coverleft: 'float z = floor(P * w); color = x >= z ? B(x - z, y) : A(x, y);',
  coverright: 'float z = floor((1.0 - P) * w); color = x < z ? B(x + (w - z), y) : A(x, y);',
  coverup: 'float z = floor(P * h); color = y >= z ? B(x, y - z) : A(x, y);',
  coverdown: 'float z = floor((1.0 - P) * h); color = y < z ? B(x, y + (h - z)) : A(x, y);',
  revealleft: 'float z = floor(P * w); color = x < z ? A(x + (w - z), y) : B(x, y);',
  revealright: 'float z = floor((1.0 - P) * w); color = x >= z ? A(x - z, y) : B(x, y);',
  revealup: 'float z = floor(P * h); color = y < z ? A(x, y + (h - z)) : B(x, y);',
  revealdown: 'float z = floor((1.0 - P) * h); color = y >= z ? A(x, y - z) : B(x, y);',
  circleopen: 'color = mix_(A(x, y), B(x, y), smoothstep(0.0, 1.0, distance(vec2(x, y), u_size / 2.0) / length(u_size / 2.0) + (P - 0.5) * 3.0));',
  circleclose: 'color = mix_(B(x, y), A(x, y), smoothstep(0.0, 1.0, distance(vec2(x, y), u_size / 2.0) / length(u_size / 2.0) + (1.0 - P - 0.5) * 3.0));',
  circlecrop: `
    float z = pow(2.0 * abs(P - 0.5), 3.0) * length(u_size / 2.0);
    vec4 value = P < 0.5 ? B(x, y) : A(x, y);
    color = z < distance(vec2(x, y), u_size / 2.0) ? vec4(0.0, 0.0, 0.0, 1.0) : value;`,
  rectcrop: `
    vec2 z = abs(P - 0.5) * u_size;
    bool inside = abs(x - w / 2.0) < z.x && abs(y - h / 2.0) < z.y;
    color = inside ? (P < 0.5 ? B(x, y) : A(x, y)) : vec4(0.0, 0.0, 0.0, 1.0);`,
  vertopen: 'color = soft(2.0 - abs((x - w / 2.0) / (w / 2.0)) - P * 2.0);',
  vertclose: 'color = soft(1.0 + abs((x - w / 2.0) / (w / 2.0)) - P * 2.0);',
  horzopen: 'color = soft(2.0 - abs((y - h / 2.0) / (h / 2.0)) - P * 2.0);',
  horzclose: 'color = soft(1.0 + abs((y - h / 2.0) / (h / 2.0)) - P * 2.0);',
  radial: 'color = soft(atan(x - w / 2.0, y - h / 2.0) - (P - 0.5) * (3.14159265 * 2.5));',
  hlslice: 'color = slices(x / w, 10.0 * x / w);',
  hrslice: 'float v = (w - 1.0 - x) / w; color = slices(v, 10.0 * v);',
  vuslice: 'color = slices(y / h, 10.0 * y / h);',
  vdslice: 'float v = (h - 1.0 - y) / h; color = slices(v, 10.0 * v);',
}

const MIX_HEAD = `
uniform float P;
vec4 A(float x, float y) { return at(u_a, x, y); }
vec4 B(float x, float y) { return at(u_b, x, y); }
/** Como en FFmpeg: con m = 1 queda a; con 0, b. */
vec4 mix_(vec4 a, vec4 b, float m) { return a * m + b * (1.0 - m); }
`

const MIX_TOOLS = `
vec4 soft(float s) { vec2 p = pixel(); return mix_(B(p.x, p.y), A(p.x, p.y), smoothstep(0.0, 1.0, s)); }
vec4 through(vec4 tone) {
  vec2 p = pixel();
  return mix_(mix_(A(p.x, p.y), tone, smoothstep(0.8, 1.0, P)), mix_(tone, B(p.x, p.y), smoothstep(0.2, 1.0, P)), P);
}
vec4 slices(float v, float stripes) {
  vec2 p = pixel();
  float s = smoothstep(-0.5, 0.0, v - P * 1.5);
  float keep = s <= fract(stripes) ? 0.0 : 1.0;
  return mix_(B(p.x, p.y), A(p.x, p.y), keep);
}
`

const UNIFORMS: Record<string, string> = {
  warp: 'uniform mat3 u_inv;\nuniform vec2 u_input;\nuniform vec2 u_margin;',
  chroma: 'uniform vec2 u_key;\nuniform float u_similarity;\nuniform float u_blend;\nuniform float u_spill;\nuniform float u_blue;',
  level: 'uniform float u_low; uniform float u_high;',
  tone: 'uniform vec3 u_gain; uniform float u_contrast; uniform mat3 u_matrix;',
  grade: 'uniform mat3 u_matrix; uniform float u_contrast; uniform vec3 u_lift;',
  gauss: 'uniform float u_sigma; uniform vec2 u_dir;',
  sharpen: 'uniform float u_amount;',
  screen: 'uniform float u_amount; uniform vec3 u_tint;',
  pixelate: 'uniform float u_side;',
  shake: 'uniform float u_amount; uniform float u_time;',
  vignette: 'uniform float u_angle;',
  grain: 'uniform float u_amount; uniform float u_time;',
  bars: 'uniform float u_height;',
  scanlines: 'uniform float u_step; uniform float u_amount;',
  rgbshift: 'uniform float u_shift;',
  negative: 'uniform float u_amount;',
  posterize: 'uniform float u_step;',
  emboss: 'uniform float u_amount;',
}

type Values = Record<string, number | number[]>

interface Target {
  texture: WebGLTexture
  buffer: WebGLFramebuffer | null
}

class Painter {
  readonly canvas = new OffscreenCanvas(2, 2)
  readonly gl: WebGL2RenderingContext
  private programs = new Map<string, WebGLProgram>()
  private targets: Target[] = []
  private width = 2
  private height = 2

  constructor() {
    const gl = this.canvas.getContext('webgl2', { premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: true })
    if (!gl) throw new SinGrafica()
    this.gl = gl
    // Cuatro lienzos de trabajo: dos entradas y dos para ir y volver entre pasos.
    for (let i = 0; i < 7; i++) {
      const texture = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, texture)
      for (const [key, value] of [
        [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
        [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ])
        gl.texParameteri(gl.TEXTURE_2D, key, value)
      this.targets.push({ texture, buffer: gl.createFramebuffer() })
    }
  }

  resize(width: number, height: number): void {
    if (width === this.width && height === this.height && this.canvas.width === width) return
    const gl = this.gl
    this.width = this.canvas.width = width
    this.height = this.canvas.height = height
    for (const { texture, buffer } of this.targets) {
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
    }
  }

  /** La próxima vez los lienzos de trabajo se piden de nuevo. */
  forget(): void {
    this.width = 0
  }

  upload(index: number, source: Source): void {
    const gl = this.gl
    gl.bindTexture(gl.TEXTURE_2D, this.targets[index].texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source)
  }

  private program(name: string, body: string, head: string): WebGLProgram {
    let program = this.programs.get(name)
    if (program) return program
    const gl = this.gl
    const compile = (type: number, code: string) => {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, code)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw falloDeDibujo(gl, `${name}: ${gl.getShaderInfoLog(shader)}`)
      return shader
    }
    program = gl.createProgram()!
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX))
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `${HEAD}\n${head}\nvoid main() {\n${body}\n}`))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw falloDeDibujo(gl, `${name}: ${gl.getProgramInfoLog(program)}`)
    this.programs.set(name, program)
    return program
  }

  /** Dibuja en `out` (null = el lienzo) leyendo de `a` y `b`. */
  private draw(program: WebGLProgram, a: number, b: number, out: number | null, values: Values): void {
    const gl = this.gl
    gl.useProgram(program)
    gl.bindFramebuffer(gl.FRAMEBUFFER, out === null ? null : this.targets[out].buffer)
    gl.viewport(0, 0, this.width, this.height)
    for (const [unit, index, name] of [
      [0, a, 'u_a'],
      [1, b, 'u_b'],
    ] as const) {
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_2D, this.targets[index].texture)
      gl.uniform1i(gl.getUniformLocation(program, name), unit)
    }
    gl.activeTexture(gl.TEXTURE0)
    gl.uniform2f(gl.getUniformLocation(program, 'u_size'), this.width, this.height)
    // En el lienzo la fila 0 queda abajo: se voltea al escribirlo.
    gl.uniform1f(gl.getUniformLocation(program, 'u_flip'), out === null ? 1 : 0)
    for (const [name, value] of Object.entries(values)) {
      const where = gl.getUniformLocation(program, name)
      if (typeof value === 'number') gl.uniform1f(where, value)
      else if (value.length === 2) gl.uniform2fv(where, value)
      else if (value.length === 3) gl.uniform3fv(where, value)
      // La matriz viene por filas y WebGL la quiere por columnas.
      else gl.uniformMatrix3fv(where, false, [0, 3, 6, 1, 4, 7, 2, 5, 8].map((i) => value[i]))
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  pass(name: string, a: number, out: number | null, values: Values = {}, b = a): void {
    const body = `vec2 p_ = pixel(); float x = p_.x, y = p_.y;\n${PASSES[name]}`
    this.draw(this.program(name, body, UNIFORMS[name] ?? ''), a, b, out, values)
  }

  private cube: WebGLTexture | null = null

  /** Sube la tabla de color: sus cortes de azul, uno al lado de otro. */
  table(bytes: Uint8Array): void {
    const gl = this.gl
    const n = LUT_SIZE
    const pixels = new Uint8Array(n * n * n * 4)
    for (let b = 0; b < n; b++)
      for (let g = 0; g < n; g++)
        for (let r = 0; r < n; r++) {
          const from = ((b * n + g) * n + r) * 3
          pixels.set(bytes.subarray(from, from + 3), (g * n * n + b * n + r) * 4)
        }
    this.cube ??= gl.createTexture()
    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_2D, this.cube)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n * n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    gl.activeTexture(gl.TEXTURE0)
  }

  /** Mira cada color en la tabla, mezclando los ocho vecinos como `lut3d` trilineal. */
  lookup(from: number, out: number): void {
    const head = `uniform sampler2D u_lut;
const int N = ${LUT_SIZE};
vec3 entry(ivec3 c) { return texelFetch(u_lut, ivec2(c.b * N + c.r, c.g), 0).rgb; }`
    const body = `vec2 p_ = pixel();
vec4 c = at(u_a, p_.x, p_.y);
vec3 v = c.rgb * float(N - 1);
ivec3 low = ivec3(floor(v + 0.0001)), high = min(low + 1, ivec3(N - 1));
vec3 d = v - vec3(low);
vec3 x00 = mix(entry(low), entry(ivec3(high.r, low.g, low.b)), d.r);
vec3 x10 = mix(entry(ivec3(low.r, high.g, low.b)), entry(ivec3(high.r, high.g, low.b)), d.r);
vec3 x01 = mix(entry(ivec3(low.r, low.g, high.b)), entry(ivec3(high.r, low.g, high.b)), d.r);
vec3 x11 = mix(entry(ivec3(low.r, high.g, high.b)), entry(high), d.r);
color = vec4(mix(mix(x00, x10, d.g), mix(x01, x11, d.g), d.b), c.a);`
    const program = this.program('lut', body, head)
    this.gl.useProgram(program)
    this.gl.uniform1i(this.gl.getUniformLocation(program, 'u_lut'), 2)
    this.draw(program, from, from, out, {})
  }

  /**
   * Quita el fondo: el color de `a`, con el recorte de `matte` (canal rojo) como transparencia. Con `halo`, el color
   * de los bordes se acerca al de dentro (`inner`: el color premultiplicado ya difuminado).
   */
  cut(a: number, matte: number, inner: number, halo: number, out: number): void {
    const gl = this.gl
    const body = `vec2 p_ = pixel(); float x = p_.x, y = p_.y;
      vec4 c = at(u_a, x, y);
      float a = at(u_b, x, y).r;
      vec3 rgb = c.rgb;
      if (u_halo > 0.0) {
        vec4 n = at(u_c, x, y);
        vec3 inside = n.a > 0.004 ? clamp(n.rgb / n.a, 0.0, 1.0) : c.rgb;
        rgb = mix(c.rgb, inside, clamp(u_halo * (1.0 - a) * 1.6, 0.0, 1.0));
      }
      color = vec4(rgb, c.a * a);`
    const program = this.program('cutout', body, 'uniform sampler2D u_c; uniform float u_halo;')
    gl.useProgram(program)
    gl.activeTexture(gl.TEXTURE3)
    gl.bindTexture(gl.TEXTURE_2D, this.targets[inner].texture)
    gl.uniform1i(gl.getUniformLocation(program, 'u_c'), 3)
    gl.activeTexture(gl.TEXTURE0)
    this.draw(program, a, matte, out, { u_halo: halo })
  }

  /** El paso de efectos con sus números. `mid` y `full`: las copias desenfocadas de la zona. */
  animate(from: number, out: number | null, values: number[], mid = from, full = from): void {
    const gl = this.gl
    const program = this.program('motion', MOTION_BODY, MOTION_HEAD)
    gl.useProgram(program)
    gl.uniform1fv(gl.getUniformLocation(program, 'p'), values)
    gl.activeTexture(gl.TEXTURE3)
    gl.bindTexture(gl.TEXTURE_2D, this.targets[full].texture)
    gl.uniform1i(gl.getUniformLocation(program, 'u_c'), 3)
    gl.activeTexture(gl.TEXTURE0)
    this.draw(program, from, mid, out, {})
  }

  /** Del lienzo `from` a `out` (null = pantalla) con los números y su desenfoque. */
  motion(from: number, out: number | null, values: number[], height: number): void {
    const sigma = values[35] * height
    if (sigma > 0.05) {
      this.pass('gauss', from, 2, { u_sigma: sigma, u_dir: [1, 0] })
      this.pass('gauss', 2, 3, { u_sigma: sigma, u_dir: [0, 1] })
      from = 3
    }
    const [mid, full] = this.soften(from, values, height)
    this.animate(from, out, values, mid, full)
  }

  /**
   * Las copias desenfocadas de la zona, una a un tercio y otra entera. Usan sus propios lienzos
   * (4 a 6), así no pisan lo que se esté montando. Sin zona, la misma imagen.
   */
  soften(from: number, values: number[], height: number): [number, number] {
    const wide = values[47] * height
    if (wide <= 0.05) return [from, from]
    for (const [sigma, to] of [[wide / 3, 4], [wide, 5]]) {
      this.pass('gauss', from, 6, { u_sigma: sigma, u_dir: [1, 0] })
      this.pass('gauss', 6, to, { u_sigma: sigma, u_dir: [0, 1] })
    }
    return [4, 5]
  }

  fuse(id: string, underFirst: boolean, opacity: number): void {
    const head = `uniform float u_opacity; uniform float u_under;
int f(int a, int b) { ${FORMULAS[id] ?? 'return b;'} }`
    const body = `vec2 p_ = pixel();
vec4 under = at(u_a, p_.x, p_.y), layer = at(u_b, p_.x, p_.y);
ivec3 u = ivec3(floor(under.rgb * 255.0 + 0.5)), l = ivec3(floor(layer.rgb * 255.0 + 0.5));
ivec3 a = u_under > 0.5 ? u : l, b = u_under > 0.5 ? l : u;
vec3 mixed = vec3(f(a.r, b.r), f(a.g, b.g), f(a.b, b.b)) / 255.0;
color = vec4(mix(under.rgb, mixed, layer.a * u_opacity), 1.0);`
    this.draw(this.program(`blend:${id}`, body, head), 0, 1, null, { u_opacity: opacity, u_under: underFirst ? 1 : 0 })
  }

  mixInto(id: string, progress: number): void {
    const body = `vec2 p_ = pixel(); float x = p_.x, y = p_.y, w = u_size.x, h = u_size.y;\n${MIXES[id] ?? MIXES.fade}`
    // soft() y compañía usan P, así que van después de su declaración.
    this.draw(this.program(`mix:${id}`, body, MIX_HEAD + MIX_TOOLS), 0, 1, null, { P: 1 - progress })
  }
}

const painters: Partial<Record<'large' | 'small', Painter>> = {}
/** Las miniaturas de los paneles usan otro: así no se rehacen los lienzos de la vista previa. */
const gl = (width: number) => {
  const cual = width <= 256 ? 'small' : 'large'
  return (painters[cual] = encendido(painters[cual], () => new Painter()))
}

/** Los mismos números que usa Effects.cs, relativos al tamaño de la imagen. */
function steps({ id, amount }: Applied, width: number, height: number, time: number): [string, Values][] {
  const side = Math.max(2, Math.round(amount * height * 0.08))
  switch (id) {
    case 'blur': {
      const sigma = Math.max(0.1, amount * height * 0.025)
      return [
        ['gauss', { u_sigma: sigma, u_dir: [1, 0] }],
        ['gauss', { u_sigma: sigma, u_dir: [0, 1] }],
      ]
    }
    case 'pixelate':
      return [['pixelate', { u_side: side }]]
    case 'vignette':
      return [['vignette', { u_angle: 0.25 + amount * 0.9 }]]
    case 'bars':
      return [['bars', { u_height: Math.round(height * 0.2 * amount) }]]
    case 'scanlines':
      return [['scanlines', { u_step: Math.max(2, Math.round(height / 180) * 2), u_amount: amount }]]
    case 'rgbshift':
      return [['rgbshift', { u_shift: Math.round(amount * width * 0.012) }]]
    case 'posterize':
      return [['posterize', { u_step: Math.round(16 + amount * 80) }]]
    case 'shake':
    case 'grain':
      return [[id, { u_amount: amount, u_time: time }]]
    case 'sharpen':
    case 'negative':
    case 'emboss':
      return [[id, { u_amount: amount }]]
    case 'mirror':
    case 'mirrorv':
    case 'kaleido':
    case 'fliph':
    case 'flipv':
      return [[id, {}]]
    default:
      return []
  }
}

/** La imagen con las esquinas movidas; `margin`: cuánto sobresale por cada lado, en fracción de ella. */
export function warpCorners(source: OffscreenCanvas, corners: Corners, margin: [number, number]): OffscreenCanvas {
  const width = Math.round(source.width * (1 + 2 * margin[0]))
  const height = Math.round(source.height * (1 + 2 * margin[1]))
  const p = gl(width)
  p.resize(width, height)
  // La imagen entra a su medida, que no es la del lienzo.
  p.upload(0, source)
  p.pass('warp', 0, 2, { u_inv: invert3(homography(corners)), u_input: [source.width, source.height], u_margin: margin })
  p.pass('copy', 2, null)
  p.forget()
  return p.canvas
}

/**
 * Quita el fondo con un recorte analizado: la imagen sale con su transparencia (ver cutout.ts). `matte` es el cuadro del
 * recorte puesto a la medida de la imagen. `edge`: ajuste del borde (null = tal cual) y `halo` (0 a 1): limpieza del color.
 */
export function cutOut(source: Source, matte: Source, width: number, height: number, edge: EdgeSteps | null, halo: number): OffscreenCanvas {
  const p = gl(width)
  p.resize(width, height)
  p.upload(0, source)
  p.upload(1, matte)
  let m = 1
  if (edge) {
    let from = 1
    const sigma = edge.sigma * height
    if (sigma > 0.05) {
      p.pass('gauss', 1, 2, { u_sigma: sigma, u_dir: [1, 0] })
      p.pass('gauss', 2, 3, { u_sigma: sigma, u_dir: [0, 1] })
      from = 3
    }
    p.pass('level', from, 2, { u_low: edge.low, u_high: edge.high })
    m = 2
  }
  if (halo > 0) {
    // El color de dentro, difuminado y repartido solo entre lo que sí es persona.
    p.pass('premul', 0, 4, {}, m)
    const radius = Math.max(0.6, HALO_RADIUS * height)
    p.pass('gauss', 4, 5, { u_sigma: radius, u_dir: [1, 0] })
    p.pass('gauss', 5, 4, { u_sigma: radius, u_dir: [0, 1] })
  }
  p.cut(0, m, halo > 0 ? 4 : 0, halo, 6)
  p.pass('copy', 6, null)
  return p.canvas
}

/** Quita el color de croma; lo que cae dentro queda transparente. */
export function keyOut(source: Source, width: number, height: number, key: Keying): OffscreenCanvas {
  const p = gl(width)
  p.resize(width, height)
  p.upload(0, source)
  p.pass('chroma', 0, 2, { u_key: [key.u, key.v], u_similarity: key.similarity, u_blend: key.blend, u_spill: key.spill, u_blue: key.blue ? 1 : 0 })
  p.pass('copy', 2, null)
  return p.canvas
}

/**
 * Aplica un filtro de color y efectos a una imagen. El lienzo que devuelve vale
 * hasta la siguiente llamada: hay que dibujarlo enseguida.
 */
/** El color de la luz del glow, de 0 a 1; sin elegirlo, blanco (la luz de la propia imagen). */
const tintOfGlow = (hex = '#ffffff') => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) || 0) / 255)

export function process(
  source: Source,
  width: number,
  height: number,
  grade: Grade | null,
  effects: Applied[],
  time: number,
  /** Tabla de color de los ajustes avanzados; va antes que filtro y efectos. */
  lut?: Uint8Array,
  /** Ajustes básicos (exposición, contraste, saturación, temperatura); lo primero. */
  basic?: Color,
): OffscreenCanvas {
  const p = gl(width)
  p.resize(width, height)
  p.upload(0, source)
  // 0 es lo último; 2 y 3 se turnan; 1 guarda una copia para el resplandor.
  let current = 0
  const next = () => (current === 2 ? 3 : 2)
  const run = (name: string, values: Values, b?: number) => {
    const out = next()
    p.pass(name, current, out, values, b ?? current)
    current = out
  }
  if (basic) {
    const { gain, contrast, saturation } = stages(basic)
    run('tone', { u_gain: gain, u_contrast: contrast, u_matrix: saturationMatrix(saturation) })
  }
  if (lut) {
    p.table(lut)
    const out = next()
    p.lookup(current, out)
    current = out
  }
  if (grade) run('grade', { u_matrix: grade.matrix, u_contrast: grade.contrast, u_lift: grade.lift })
  // Los animados van al final, como al exportar.
  for (const effect of [...effects].sort((a, b) => Number(isAnimated(a.id)) - Number(isAnimated(b.id)))) {
    if (isAnimated(effect.id)) {
      const values = paramsAt(effect.id, time, effect.amount, effect)
      const sigma = values[35] * height
      if (sigma > 0.05) {
        run('gauss', { u_sigma: sigma, u_dir: [1, 0] })
        run('gauss', { u_sigma: sigma, u_dir: [0, 1] })
      }
      const [mid, full] = p.soften(current, values, height)
      const out = next()
      p.animate(current, out, values, mid, full)
      current = out
    } else if (effect.id === 'glow') {
      const sigma = Math.max(0.5, height * 0.02 * (effect.tune?.size ?? 1))
      p.pass('copy', current, 1)
      run('gauss', { u_sigma: sigma, u_dir: [1, 0] })
      run('gauss', { u_sigma: sigma, u_dir: [0, 1] })
      const out = next()
      p.pass('screen', 1, out, { u_amount: effect.amount, u_tint: tintOfGlow(effect.tint) }, current)
      current = out
    } else for (const [name, values] of steps(effect, width, height, time)) run(name, values)
  }
  p.pass('copy', current, null)
  return p.canvas
}

/**
 * Aplica una lista de números (ver PARAMS) a una imagen: efectos animados, animaciones
 * de clip y transiciones propias. El desenfoque, si lo hay, va antes en dos pasadas.
 */
export function move(source: Source, width: number, height: number, values: number[]): OffscreenCanvas {
  const p = gl(width)
  p.resize(width, height)
  p.upload(0, source)
  p.motion(0, null, values, height)
  return p.canvas
}

let board: OffscreenCanvas | null = null
alVolverGrafica(() => (board = null))

/** Mezcla dos imágenes del mismo tamaño; `progress` va de 0 (solo A) a 1 (solo B). */
export function transition(a: Source, b: Source, width: number, height: number, id: string, progress: number): OffscreenCanvas {
  if (isOwn(id)) {
    const sides = sidesAt(id, progress)
    board ??= new OffscreenCanvas(width, height)
    if (board.width !== width || board.height !== height) [board.width, board.height] = [width, height]
    const g = board.getContext('2d')!
    g.fillStyle = '#000'
    g.fillRect(0, 0, width, height)
    // `move` reutiliza su lienzo: cada lado se pinta antes de calcular el siguiente.
    g.drawImage(move(a, width, height, sides.a), 0, 0)
    g.drawImage(move(b, width, height, sides.b), 0, 0)
    return board
  }
  const p = gl(width)
  p.resize(width, height)
  p.upload(0, a)
  p.upload(1, b)
  p.mixInto(id, Math.max(0, Math.min(1, progress)))
  return p.canvas
}

/**
 * Las fórmulas de `blend` de FFmpeg con enteros de 0 a 255; `a` es su primera entrada
 * y `b` la segunda. Salen idénticas en todas las parejas de valores.
 */
const FORMULAS: Record<string, string> = {
  darken: 'return min(a, b);',
  lighten: 'return max(a, b);',
  multiply: 'return a * b / 255;',
  screen: 'return 255 - (255 - a) * (255 - b) / 255;',
  burn: 'return a == 0 ? a : max(0, 255 - ((255 - b) * 256) / a);',
  dodge: 'return a == 255 ? a : min(255, (b * 256) / (255 - a));',
  addition: 'return min(255, a + b);',
  overlay: 'return a < 128 ? 2 * (a * b / 255) : 255 - 2 * ((255 - a) * (255 - b) / 255);',
  hardlight: 'return b < 128 ? 2 * (b * a / 255) : 255 - 2 * ((255 - b) * (255 - a) / 255);',
  softlight: 'return min(255, a * a / 255 + 2 * (b * (a * (255 - a) / 255) / 255));',
  vividlight: `
    if (a < 128) { int s = 2 * a; return s == 0 ? s : max(0, 255 - ((255 - b) * 256) / s); }
    int s = 2 * (a - 128);
    return s == 255 ? s : min(255, (b * 256) / (255 - s));`,
  linearlight: 'return clamp(b < 128 ? b + 2 * a - 255 : b + 2 * (a - 128), 0, 255);',
  pinlight: 'return b < 128 ? min(a, 2 * b) : max(a, 2 * (b - 128));',
  hardmix: 'return a < 255 - b ? 0 : 255;',
  difference: 'return abs(a - b);',
  exclusion: 'return a + b - 2 * a * b / 255;',
  subtract: 'return max(0, a - b);',
  divide: 'return b == 0 ? 255 : clamp(255 * a / b, 0, 255);',
  average: 'return (a + b) / 2;',
  negation: 'return 255 - abs(255 - a - b);',
  phoenix: 'return min(a, b) - max(a, b) + 255;',
  reflect: 'return b == 255 ? b : min(255, a * a / (255 - b));',
  glow: 'return a == 255 ? a : min(255, b * b / (255 - a));',
  grainextract: 'return clamp(128 + a - b, 0, 255);',
  grainmerge: 'return clamp(a + b - 128, 0, 255);',
}

/**
 * Mezcla una capa (con su transparencia) sobre lo que hay debajo, ambas del mismo
 * tamaño. Como en la exportación: debajo · (1 − α) + mezcla · α.
 */
export function blend(under: Source, layer: Source, width: number, height: number, id: string, underFirst: boolean, opacity: number): OffscreenCanvas {
  const p = gl(width)
  p.resize(width, height)
  p.upload(0, under)
  p.upload(1, layer)
  p.fuse(id, underFirst, opacity)
  return p.canvas
}

/**
 * Efectos animados: la misma cuenta, número a número, que Animate.cs. Los parámetros
 * llegan en p[0..30], en el orden de PARAMS.
 */
const MOTION_HEAD = `
uniform float p[${COUNT}];
uniform sampler2D u_c;
float hash(int a, int b);
/* Las baldosas de la zona: cuatro filas y tantas columnas como quepan casi cuadradas. */
vec2 tileSize() {
  float th = u_size.y * 0.25;
  return vec2(u_size.x / max(1.0, floor(u_size.x / th + 0.5)), th);
}
/* 1 sobre el borde de una baldosa (una línea de dos píxeles a 720), 0 lejos de él. */
float tileSeam(float x, float y) {
  if (int(floor(p[46] + 0.5)) != 4) return 0.0;
  vec2 tile = tileSize();
  float fx = mod(x + 0.5, tile.x), fy = mod(y + 0.5, tile.y);
  float d = min(min(fx, tile.x - fx), min(fy, tile.y - fy));
  float line = u_size.y / 720.0;
  return 1.0 - smoothstep(line * 0.5, line * 1.5, d);
}
/*
 * Barrido de píxeles: el estado del bloque de este píxel. x: 1 o más se ve entero, 0 o menos está tapado y entre
 * medias es la franja que avanza (pixelada); y: 1 si ese bloque va de color; z, w: el centro del bloque.
 */
vec4 pixelWipe(float x, float y) {
  if (p[95] <= 0.0) return vec4(2.0, 0.0, x, y);
  float cell = max(2.0, floor(p[96] * u_size.y + 0.5));
  float bx = floor(x / cell), by = floor(y / cell);
  float nx = (bx + 0.5) * cell / u_size.x, ny = (by + 0.5) * cell / u_size.y;
  if (p[107] > 0.0) { nx = (nx - p[105]) / p[107]; ny = (ny - p[106]) / max(0.0001, p[108]); }
  float ca = cos(p[97]), sa = sin(p[97]);
  float lo = min(0.0, ca) + min(0.0, sa), hi = max(0.0, ca) + max(0.0, sa);
  float rag = max(0.0, p[98]), band = max(0.0001, p[99]);
  float s = (nx * ca + ny * sa - lo) / max(0.0001, hi - lo) + rag * (hash(int(bx) + 3, int(by) + 11) - 0.5);
  float f = -rag * 0.5 + (1.0 - clamp(p[95], 0.0, 1.0)) * (1.0 + rag + band);
  float colored = hash(int(bx) + 5, int(by) + 9) < p[101] ? 1.0 : 0.0;
  return vec4((f - s) / band, colored, (bx + 0.5) * cell, (by + 0.5) * cell);
}
/* Cuadrícula: el turno de una baldosa, de 0 (la primera) a 1 (la última). Igual que gridRank de gridwipe.ts. */
float gridRank(int order, float c, float r, float cols, float rows) {
  float n = max(1.0, cols * rows - 1.0);
  if (order == 0) return (r * cols + c) / n;
  if (order == 1) return (c * rows + r) / n;
  if (order == 2) return (r * cols + (mod(r, 2.0) > 0.5 ? cols - 1.0 - c : c)) / n;
  float dd = max(1.0, cols + rows - 2.0);
  if (order == 3) return (c + r) / dd;
  if (order == 4) return (cols - 1.0 - c + r) / dd;
  if (order == 5) return hash(int(c) * 7 + 3, int(r) * 13 + 5);
  if (order == 6) {
    float k = min(min(c, r), min(cols - 1.0 - c, rows - 1.0 - r));
    float w = cols - 2.0 * k, h = rows - 2.0 * k;
    float pos;
    if (h < 1.5) pos = c - k;
    else if (w < 1.5) pos = r - k;
    else if (r < k + 0.5) pos = c - k;
    else if (c > cols - 1.5 - k) pos = w - 1.0 + (r - k);
    else if (r > rows - 1.5 - k) pos = w - 1.0 + (h - 1.0) + (cols - 1.0 - k - c);
    else pos = 2.0 * (w - 1.0) + (h - 1.0) + (rows - 1.0 - k - r);
    return (cols * rows - w * h + pos) / n;
  }
  if (order == 7) return mod(c + r, 2.0) * 0.5 + 0.5 * (r * cols + c) / n;
  float far = max(0.0001, length(vec2((cols - 1.0) * 0.5, (rows - 1.0) * 0.5)));
  float k = length(vec2(c - (cols - 1.0) * 0.5, r - (rows - 1.0) * 0.5)) / far;
  return order == 8 ? k : 1.0 - k;
}
/*
 * Cuadrícula: cuánto se ve este píxel (1 a la vista, 0 tapado). Cada baldosa crece desde su centro en su turno, con un
 * espacio y unas esquinas redondeadas que se cierran al terminar; la última pasada deja todo entero y sin costuras.
 */
float gridVisible(float x, float y) {
  if (p[109] <= 0.0) return 1.0;
  vec2 origin = vec2(0.0), span = u_size;
  if (p[107] > 0.0) { origin = vec2(p[105] * u_size.x, p[106] * u_size.y); span = vec2(p[107] * u_size.x, max(0.0001, p[108]) * u_size.y); }
  float cols = max(1.0, floor(p[110] + 0.5)), rows = max(1.0, floor(p[111] + 0.5));
  vec2 here = vec2(x + 0.5, y + 0.5);
  vec2 tile = clamp(floor((here - origin) / span * vec2(cols, rows)), vec2(0.0), vec2(cols - 1.0, rows - 1.0));
  int order = int(floor(abs(p[112]) + 0.5)) - 1;
  float rank = gridRank(order, tile.x, tile.y, cols, rows);
  if (p[112] < 0.0) rank = 1.0 - rank;
  float tp = clamp((1.0 - clamp(p[109], 0.0, 1.0) - rank * 0.5) / 0.5, 0.0, 1.0);
  if (tp <= 0.0) return 0.0;
  if (tp >= 1.0) return 1.0;
  float s = tp * tp * (3.0 - 2.0 * tp);
  vec2 cell = span / vec2(cols, rows);
  vec2 hf = cell * 0.5;
  vec2 grown = hf * s - vec2(clamp(p[113], 0.0, 1.0) * min(cell.x, cell.y) * 0.5 * (1.0 - s));
  if (grown.x <= 0.0 || grown.y <= 0.0) return 0.0;
  float rad = min(clamp(p[114], 0.0, 1.0) * min(hf.x, hf.y) * (1.0 - s), min(grown.x, grown.y));
  vec2 q = abs(here - (origin + (tile + 0.5) * cell)) - (grown - vec2(rad));
  float d = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - rad;
  return clamp(0.5 - d, 0.0, 1.0);
}
/* Cuánto actúa la zona en este píxel: 1 en todo si no hay zona. */
float zoneWeight(float x, float y) {
  int kind = int(floor(p[46] + 0.5));
  if (kind == 0) return 1.0;
  float px = x + 0.5, py = y + 0.5, jitter = 0.0;
  float zx = (px - p[49] * u_size.x) / u_size.y, zy = (py - p[50] * u_size.y) / u_size.y;
  if (kind == 4) {
    // Baldosas: la zona lineal, pero entera por baldosas (cuatro filas y las columnas que quepan, siete en 16:9),
    // cada una con un poco de azar. Se mide en fracciones del cuadro: va de 0 a 1 en cualquier formato.
    vec2 tile = tileSize();
    float bx = floor(px / tile.x), by = floor(py / tile.y);
    zx = (bx + 0.5) * tile.x / u_size.x - p[49];
    zy = (by + 0.5) * tile.y / u_size.y - p[50];
    jitter = (hash(int(bx) + 41, int(by) + 7) - 0.5) * tile.x / u_size.x;
  }
  float s = kind == 2 ? sqrt(zx * zx + zy * zy) : zx * cos(p[51]) + zy * sin(p[51]) + jitter;
  if (kind == 3) s = abs(s);
  float t = clamp((s - p[52]) / max(0.001, p[53]) + 0.5, 0.0, 1.0);
  t = t * t * (3.0 - 2.0 * t);
  return p[54] > 0.5 ? 1.0 - t : t;
}
/* La imagen, mezclada con sus copias desenfocadas según la zona (u_b a un tercio, u_c entera). */
vec4 soft(float x, float y, float k) {
  if (p[47] <= 0.0) return at(u_a, x, y);
  if (k < 0.5) return mix(at(u_a, x, y), at(u_b, x, y), k * 2.0);
  return mix(at(u_b, x, y), at(u_c, x, y), k * 2.0 - 1.0);
}
/* Con el cuadro en 3D (plano, cilindro o esfera) se marca al empezar: ver take. */
bool smooth3d = false;
/*
 * Un punto entre sus cuatro vecinos, con el alfa premultiplicado (sin halo oscuro): con el cuadro en 3D los bordes
 * inclinados salen suaves y no en escalera. Los centros de los píxeles caen en x + 0,5, así que sin girar es el mismo.
 */
vec4 atSmooth(sampler2D image, float u, float v) {
  float X = u - 0.5, Y = v - 0.5, i = floor(X), j = floor(Y), fx = X - i, fy = Y - j;
  vec4 a = at(image, i, j), b = at(image, i + 1.0, j), c = at(image, i, j + 1.0), d = at(image, i + 1.0, j + 1.0);
  a.rgb *= a.a;
  b.rgb *= b.a;
  c.rgb *= c.a;
  d.rgb *= d.a;
  vec4 m = mix(mix(a, b, fx), mix(c, d, fx), fy);
  return m.a > 0.0 ? vec4(m.rgb / m.a, m.a) : vec4(0.0);
}
/* Un punto con sus canales separados. */
vec4 take(float ax, float ay, float k, float zw) {
  // En 3D y sin zona desenfocada ni canales separados, entre sus vecinos (igual que el motor al exportar).
  if (smooth3d && p[47] <= 0.0 && p[45] == 0.0 && p[4] == 0.0) return atSmooth(u_a, ax, ay);
  float ox = p[32] * u_size.x, oy = p[33] * u_size.y, far = p[45] * zw, split = p[4] * u_size.x;
  vec4 middle = soft(ax, ay, k);
  float r = middle.r, b = middle.b;
  if (far != 0.0 || split != 0.0) {
    r = soft(ox + (ax - ox) * (1.0 + far) + split, oy + (ay - oy) * (1.0 + far), k).r;
    b = soft(ox + (ax - ox) * (1.0 - far) - split, oy + (ay - oy) * (1.0 - far), k).b;
  }
  return vec4(r, middle.g, b, middle.a);
}
float hash(int a, int b) {
  uint h = uint(a) * 374761393u + uint(b) * 668265263u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  h ^= h >> 16u;
  return float(h & 16777215u) / 16777216.0;
}
void particle(float x, float y, inout vec3 c) {
  int kind = int(floor(p[28] + 0.5));
  float cell = max(8.0, floor(u_size.y / 14.0));
  float cellW = kind == 2 ? max(4.0, floor(cell / 3.0)) : cell;
  float speed = kind == 1 ? 0.14 : kind == 2 ? 1.1 : kind == 4 ? 0.24 : 0.0;
  float yy = y - floor(p[30] * speed * u_size.y);
  float cx = floor(x / cellW), cy = floor(yy / cell);
  int ix = int(cx), iy = int(cy);
  float lx = x - cx * cellW, ly = yy - cy * cell;
  if (hash(ix, iy) >= p[29] * (kind == 3 ? 0.18 : 0.5)) return;
  float dx = lx - floor(cellW * (0.2 + 0.6 * hash(ix + 71, iy)));
  float dy = ly - floor(cell * (0.2 + 0.6 * hash(ix, iy + 71)));
  if (kind == 1) {
    float radius = cell * (0.05 + 0.09 * hash(ix + 5, iy + 9));
    if (dx * dx + dy * dy < radius * radius) c = mix(c, vec3(1.0), 0.9);
  } else if (kind == 2) {
    if (abs(dx) < 1.0 && dy > -cell * 0.3 && dy < cell * 0.3) c = mix(c, vec3(0.75, 0.82, 0.92), 0.55);
  } else if (kind == 3) {
    float w = max(0.0, sin(p[30] * 4.0 + hash(ix + 3, iy + 3) * 6.2831853));
    float bright = w * w * w * w;
    float arm = cell * 0.3;
    if ((abs(dx) < 1.0 && abs(dy) < arm) || (abs(dy) < 1.0 && abs(dx) < arm)) c = mix(c, vec3(1.0, 0.97, 0.85), bright);
  } else if (abs(dx) < cell * 0.09 && abs(dy) < cell * 0.15) {
    int tone = int(floor(hash(ix + 11, iy + 13) * 5.0));
    vec3 paint = tone == 0 ? vec3(1.0, 0.27, 0.23) : tone == 1 ? vec3(1.0, 0.84, 0.04) : tone == 2 ? vec3(0.2, 0.78, 0.35)
      : tone == 3 ? vec3(0.04, 0.52, 1.0) : vec3(0.75, 0.35, 0.95);
    c = mix(c, paint, 0.95);
  }
}`

const MOTION_BODY = `
vec2 px = pixel();
float x = px.x, y = px.y, w = u_size.x, h = u_size.y;
smooth3d = p[55] != 0.0 || p[56] != 0.0 || p[62] > 0.5 || p[58] > 0.0 || p[60] > 0.0;
float bar = floor(p[20] * h + 0.5);
if (bar > 0.0 && (y < bar || y >= h - bar)) { color = vec4(0.0, 0.0, 0.0, at(u_a, x, y).a); return; }
float u = x + 0.5, v = y + 0.5;
if (p[21] > 0.0) {
  float side = max(1.0, floor(p[21] * h + 0.5));
  u = (floor(x / side) + 0.5) * side;
  v = (floor(y / side) + 0.5) * side;
}
vec4 pw = pixelWipe(x, y);
if (pw.x <= 0.0) { color = vec4(0.0); return; }
float gridShown = gridVisible(x, y);
if (gridShown <= 0.0) { color = vec4(0.0); return; }
// En la franja, cada bloque toma el color de su centro.
if (pw.x < 1.0) { u = pw.z; v = pw.w; }
if (p[38] != 0.0 || p[39] != 0.0 || p[40] != 0.0) {
  // Las lentes: las esquinas se quedan quietas.
  float ox = p[32] * w, oy = p[33] * h, lx = u - ox, ly = v - oy;
  float rm = sqrt(w * w + h * h) / 2.0, r = sqrt(lx * lx + ly * ly);
  float scale = 1.0;
  if (p[38] != 0.0) scale *= (1.0 - p[38] + p[38] * (r * r) / (rm * rm)) / max(1.0, 1.0 - p[38]);
  if (p[39] != 0.0 && r < h * 0.45) { float t = 1.0 - r / (h * 0.45); scale *= 1.0 - p[39] * t * t; }
  lx *= scale; ly *= scale;
  if (p[40] != 0.0) {
    float t = max(0.0, 1.0 - r / (h * 0.5)), turn = p[40] * t * t;
    float nx = lx * cos(turn) - ly * sin(turn);
    ly = lx * sin(turn) + ly * cos(turn);
    lx = nx;
  }
  u = ox + lx; v = oy + ly;
}
if (p[55] != 0.0 || p[56] != 0.0 || p[62] > 0.5) {
  // En 3D: el cuadro es un plano que se inclina y gira; se mira desde la distancia D (en altos del cuadro).
  float ox = p[32] * w, oy = p[33] * h;
  float D = p[57] > 0.0 ? p[57] : 3.0;
  float X = (u - ox) / h, Y = (v - oy) / h;
  // La matriz R del plano: la de los números m0 a m8, o la de inclinar y dar la vuelta.
  float cx_ = cos(p[55]), sx_ = sin(p[55]), cy_ = cos(p[56]), sy_ = sin(p[56]);
  mat3 R = p[62] > 0.5
    ? mat3(p[63], p[66], p[69], p[64], p[67], p[70], p[65], p[68], p[71])
    : mat3(cy_, sx_ * sy_, -cx_ * sy_, 0.0, cx_, sx_, sy_, -sx_ * cy_, cx_ * cy_);
  vec3 n = R[2];
  float denom = n.x * X + n.y * Y + n.z * D;
  float t = abs(denom) < 0.0001 ? -1.0 : D * n.z / denom;
  // De frente o por detrás (el reverso se ve al revés); de canto, nada.
  if (t <= 0.0) { u = -1.0e6; } else {
    vec3 H = vec3(t * X, t * Y, D * (t - 1.0));
    vec3 local = H * R;
    u = ox + local.x * h;
    v = oy + local.y * h;
  }
}
if (p[58] > 0.0) {
  // En un cilindro vertical: toda la anchura da la vuelta, y se ve la mitad de delante.
  float xs = (u - p[32] * w) / h;
  if (abs(xs) > p[58]) { u = -1.0e6; } else {
    // Largo del arco: con un radio grande se ve casi plano; con uno pequeño, curvado.
    u = p[32] * w + p[58] * (asin(xs / p[58]) + p[59]) * h;
    u = u - w * floor(u / w);
  }
}
if (p[60] > 0.0) {
  // Sobre una esfera: el cuadro entero envuelve la bola.
  float xs = (u - p[32] * w) / h, ys = (v - p[33] * h) / h;
  float r2 = xs * xs + ys * ys;
  if (r2 > p[60] * p[60]) { u = -1.0e6; } else {
    float depth = sqrt(p[60] * p[60] - r2);
    u = p[32] * w + p[60] * (atan(xs, depth) + p[61]) * h;
    u = u - w * floor(u / w);
    v = p[33] * h + p[60] * asin(ys / p[60]) * h;
  }
}
if (p[72] != 0.0) {
  // Ondulación radial: las ondas salen del centro.
  float xs = (u - p[32] * w) / h, ys = (v - p[33] * h) / h;
  float r = sqrt(xs * xs + ys * ys);
  if (r > 0.0001) {
    float moved = (r + p[72] * sin(r * p[73] - p[74])) / r;
    u = p[32] * w + xs * moved * h;
    v = p[33] * h + ys * moved * h;
  }
}
if (p[75] != 0.0) {
  // Doblar: los lados suben o bajan según lo lejos que están del centro.
  float xs = (u - p[32] * w) / h;
  v = v - p[75] * xs * xs * h;
}
if (p[76] > 0.0) {
  // Caleidoscopio: el ángulo se pliega en un sector y se repite con espejo.
  float seg = 6.2831853 / (2.0 + floor(p[76] * 10.0 + 0.5));
  float ox = p[32] * w, oy = p[33] * h;
  float lx = u - ox, ly = v - oy;
  float ang = atan(ly, lx);
  ang = ang - seg * floor(ang / seg);
  if (ang > seg * 0.5) ang = seg - ang;
  float rad = sqrt(lx * lx + ly * ly);
  u = ox + cos(ang) * rad;
  v = oy + sin(ang) * rad;
}
if (p[77] > 0.0) {
  float ox = p[32] * w;
  u = mix(u, ox - abs(u - ox), clamp(p[77], 0.0, 1.0));
}
if (p[78] > 0.0) {
  float oy = p[33] * h;
  v = mix(v, oy - abs(v - oy), clamp(p[78], 0.0, 1.0));
}
if (p[79] > 0.0) {
  // Bloques: cada celda se corre un poco, siempre igual (hash determinista).
  float side = max(2.0, floor(h * (0.02 + 0.18 * p[79]) + 0.5));
  int bx = int(floor(u / side)), by = int(floor(v / side));
  float shift = side * min(1.0, p[79] * 2.0);
  u += (hash(bx, by) - 0.5) * shift;
  v += (hash(bx + 17, by + 31) - 0.5) * shift;
}
if (p[83] != 0.0) {
  // Túnel: el centro se estira y las orillas se comprimen.
  float ox = p[32] * w, oy = p[33] * h;
  float lx = u - ox, ly = v - oy;
  float r = sqrt(lx * lx + ly * ly) / h;
  float pull = 1.0 + p[83] * (1.0 / (r + 0.35) - 1.0) * 0.5;
  u = ox + lx * pull;
  v = oy + ly * pull;
}
if (p[84] != 0.0) {
  // Inclinar: cada fila se corre a los lados.
  u += p[84] * (v - p[33] * h);
}
if (p[86] > 0.0) {
  // Tiras verticales descolocadas (como las franjas horizontales de p[5]).
  int vb = int(max(1.0, floor(p[87] + 0.5)));
  int band = int(floor(u / w * float(vb)));
  int seed = int(floor(p[7] + 0.5));
  if (hash(band, seed) > 0.6) v += (hash(band, seed + 1) * 2.0 - 1.0) * p[86] * h;
}
if (p[88] > 0.0) {
  // Polares: el ángulo pasa a ser la horizontal y el radio la vertical.
  float ox = p[32] * w, oy = p[33] * h;
  float lx = (u - ox) / h, ly = (v - oy) / h;
  float pa = atan(ly, lx) / 6.2831853 + 0.5;
  float pr = sqrt(lx * lx + ly * ly);
  float k = clamp(p[88], 0.0, 1.0);
  u = mix(u, ox + pa * w, k);
  v = mix(v, oy + pr * h, k);
}
if (p[89] != 0.0) {
  // Cristal acanalado: cada estría es una lente que estira lo de detrás (o le da la vuelta, de 1 en adelante).
  bool cols = p[92] > 0.5;
  float len = cols ? w : h;
  float size = len / max(0.5, p[90]);
  float q = cols ? u : v;
  float mid = (floor(q / size - p[91]) + 0.5 + p[91]) * size;
  q = mid + (q - mid) * (1.0 - p[89]);
  // Lo que caería fuera del cuadro, ya apretado por el zoom y el estirado de abajo, se toma en espejo:
  // así no se repite una fila.
  float span = max(0.01, p[0]) * max(0.001, cols ? p[36] : p[37]);
  float lo = (cols ? p[32] + p[1] : p[33] + p[2]) * len - (cols ? p[32] : p[33]) * len * span;
  float room = len * span;
  q = abs(q - lo);
  q = room - abs(room - mod(q, 2.0 * room));
  if (cols) u = q + lo; else v = q + lo;
}
float zoom = max(0.01, p[0]);
float du = u - p[32] * w - p[1] * w, dv = v - p[33] * h - p[2] * h;
float co = cos(p[3]), si = sin(p[3]);
float su = (du * co + dv * si) / (zoom * max(0.001, p[36])) + p[32] * w;
float sv = (-du * si + dv * co) / (zoom * max(0.001, p[37])) + p[33] * h;
if (p[34] > 0.5 && (su < 0.0 || su >= w || sv < 0.0 || sv >= h)) { color = vec4(0.0); return; }
if (p[8] != 0.0) su += p[8] * w * sin(sv / h * p[9] * 6.2831853 + p[10]);
if (p[5] > 0.0) {
  int band = int(floor(v / h * p[6]));
  int seed = int(floor(p[7] + 0.5));
  if (hash(band, seed) > 0.6) su += (hash(band, seed + 1) * 2.0 - 1.0) * p[5] * w;
}
float zw = zoneWeight(x, y);
vec4 middle;
if (p[41] > 0.0 || p[42] != 0.0 || p[43] > 0.0) {
  // Zoom, giro o arrastre: la media de lo que recorre cada punto.
  float ox = p[32] * w, oy = p[33] * h, qx = su - ox, qy = sv - oy;
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 24; i++) {
    float f = float(i) / 23.0;
    float near = 1.0 - p[41] * zw * f, turn = p[42] * zw * (f - 0.5), drag = p[43] * zw * h * (f - 0.5);
    float ax = (qx * cos(turn) - qy * sin(turn)) * near + ox + cos(p[44]) * drag;
    float ay = (qx * sin(turn) + qy * cos(turn)) * near + oy + sin(p[44]) * drag;
    sum += take(ax, ay, zw, zw);
  }
  middle = sum / 24.0;
} else middle = take(su, sv, zw, zw);
vec3 c = middle.rgb;
if (p[13] != 1.0) c = vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))) + (c - vec3(dot(c, vec3(0.2126, 0.7152, 0.0722)))) * p[13];
if (p[14] != 1.0) c = (c - 0.5) * p[14] + 0.5;
if (p[15] != 0.0) {
  float yy = dot(c, vec3(0.299, 0.587, 0.114));
  float i = dot(c, vec3(0.596, -0.274, -0.322));
  float q = dot(c, vec3(0.211, -0.523, 0.312));
  float ii = i * cos(p[15]) - q * sin(p[15]);
  float qq = i * sin(p[15]) + q * cos(p[15]);
  c = vec3(yy + 0.956 * ii + 0.621 * qq, yy - 0.272 * ii - 0.647 * qq, yy - 1.106 * ii + 1.703 * qq);
}
if (p[16] != 0.0) c += (1.0 - 2.0 * c) * p[16];
if (p[80] > 0.0) {
  // Póster: los canales se cuantizan en pocos escalones.
  float levels = 2.0 + floor(p[80] * 22.0 + 0.5);
  c = clamp(floor(c * levels) / (levels - 1.0), 0.0, 1.0);
}
if (p[81] > 0.0) {
  // Semitono: puntos girados 45° cuyo tamaño sale de la luz del píxel.
  float cell = max(2.0, floor(h * (0.01 + 0.12 * p[81]) + 0.5));
  float gx = u * 0.70710678 + v * 0.70710678, gy = -u * 0.70710678 + v * 0.70710678;
  float fx = (gx - floor(gx / cell) * cell) / cell - 0.5;
  float fy = (gy - floor(gy / cell) * cell) / cell - 0.5;
  float d = sqrt(fx * fx + fy * fy);
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  float radius = 0.5 * sqrt(clamp(lum, 0.0, 1.0));
  float ink = 1.0 - smoothstep(radius, radius + 0.08, d);
  c = mix(c, vec3(ink), clamp(p[81] * 3.0, 0.0, 1.0));
}
if (p[82] > 0.0) {
  // Contorno: blancos donde la luz cambia de un píxel al de al lado.
  vec4 lf = take(su - 2.0, sv, zw, zw), rt = take(su + 2.0, sv, zw, zw);
  vec4 up = take(su, sv - 2.0, zw, zw), dn = take(su, sv + 2.0, zw, zw);
  float lm = dot(lf.rgb, vec3(0.299, 0.587, 0.114)), rm = dot(rt.rgb, vec3(0.299, 0.587, 0.114));
  float um = dot(up.rgb, vec3(0.299, 0.587, 0.114)), dm = dot(dn.rgb, vec3(0.299, 0.587, 0.114));
  float edge = clamp((abs(rm - lm) + abs(dm - um)) * 2.5, 0.0, 1.0) * clamp(p[82], 0.0, 1.0);
  c = mix(c, vec3(1.0), edge);
}
if (p[85] > 0.0) {
  // Tramado ordenado 4×4: el patrón decide si el píxel queda claro u oscuro.
  int bx = int(mod(x, 4.0)), by = int(mod(y, 4.0));
  float pattern = float((bx * 4 + by * 2 + bx * by) % 16) / 16.0;
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(c, vec3(step(pattern, lum)), clamp(p[85], 0.0, 1.0));
}
if (p[22] > 0.0) {
  float lx = (x + 0.5) / w - p[23];
  float ly = ((y + 0.5) / h - p[24]) * h / w;
  float fall = max(0.0, 1.0 - sqrt(lx * lx + ly * ly) / 0.8);
  c = 1.0 - (1.0 - c) * (1.0 - vec3(p[25], p[26], p[27]) * (p[22] * fall * fall));
}
if (p[19] > 0.0) {
  float vx = x + 0.5 - w / 2.0, vy = y + 0.5 - h / 2.0;
  c *= 1.0 - p[19] * (vx * vx + vy * vy) / (w * w / 4.0 + h * h / 4.0);
}
if (p[18] > 0.0) {
  float line = max(2.0, floor(h / 180.0 + 0.5) * 2.0);
  if (mod(y, line) < floor(line / 2.0)) c *= 1.0 - 0.6 * p[18];
}
if (p[17] > 0.0) c += (hash(int(x + y * w), int(floor(p[30] * 30.0))) - 0.5) * p[17] * 0.35;
if (p[28] > 0.0) particle(x, y, c);
if (p[93] > 0.0 || p[94] > 0.0) {
  // Velo y costuras: lo que tapa la zona se aclara y, en baldosas, sus bordes llevan una línea clara.
  c += (1.0 - c) * clamp((p[93] + p[94] * tileSeam(x, y)) * zw, 0.0, 1.0);
}
if (p[11] != 0.0) c += (1.0 - c) * p[11];
if (p[12] != 0.0) c *= 1.0 - p[12];
float shown = 1.0;
if (pw.x < 1.0) {
  if (pw.y > 0.5) c = vec3(p[102], p[103], p[104]);
  shown = mix(1.0, pw.x, clamp(p[100], 0.0, 1.0));
}
color = vec4(clamp(c, 0.0, 1.0), middle.a * clamp(p[31], 0.0, 1.0) * (1.0 - clamp(p[48], 0.0, 1.0) * zw) * shown * gridShown);`

export const knownBlends = () => Object.keys(FORMULAS)
export const knownTransitions = () => Object.keys(MIXES)
