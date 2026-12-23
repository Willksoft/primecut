/**
 * Pinta los materiales con la tarjeta gráfica. De la silueta de la capa se saca un relieve (la
 * silueta desenfocada hace de altura), y de él, hacia dónde mira cada punto: con eso se calculan
 * reflejos, luz de borde y refracción.
 */
import { filled, type Material } from '../model/material'
import { gradientDesign, orbIndex } from '../model/gradients'
import { falloDeDibujo, SinGrafica } from './grafica.ts'
import { fieldOf } from './shapefield'
import { drop } from './tidy'

const VERTEX = `#version 300 es
in vec2 p; out vec2 uv;
void main() { uv = vec2((p.x + 1.0) * 0.5, (1.0 - p.y) * 0.5); gl_Position = vec4(p, 0.0, 1.0); }`

const HEAD = `#version 300 es
precision highp float;
in vec2 uv; out vec4 color;
uniform sampler2D u_mask, u_soft, u_wide, u_back, u_shape;
uniform float u_adapt;
uniform vec2 u_pixel, u_size;
uniform vec4 u_box;
uniform vec3 u_tint, u_tint2, u_tint3;
uniform float u_shine, u_angle, u_time, u_grain, u_brush, u_depth, u_strength, u_inside;
uniform int u_design;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
/* Hacia dónde mira la superficie: la pendiente del relieve. */
vec3 normalAt(vec2 at, float steep) {
  vec2 d = u_pixel * max(1.0, u_depth * 0.35);
  float x = texture(u_soft, at + vec2(d.x, 0)).a - texture(u_soft, at - vec2(d.x, 0)).a;
  float y = texture(u_soft, at + vec2(0, d.y)).a - texture(u_soft, at - vec2(0, d.y)).a;
  return normalize(vec3(-x * steep, -y * steep, 1.0));
}
/* El lugar dentro de la caja de la capa, de 0 a 1. */
vec2 inBox() { return (uv * u_size - u_box.xy) / max(u_box.zw, vec2(1.0)); }
/* El mismo lugar, pero siguiendo la forma: el centro de cada letra es el medio y su contorno, el borde. */
vec2 inShape() {
  vec2 box = inBox();
  if (u_adapt <= 0.0) return box;
  return mix(box, texture(u_shape, uv).rg * (255.0 / 254.0) - (1.0 / 254.0), u_adapt);
}
vec3 light() { return normalize(vec3(cos(u_angle), sin(u_angle), 0.55)); }
/* Cuánto se oscurece lo bajo de la forma inflada (esquinas y bordes), para que no se confunda con el fondo. */
float hollow() {
  if (u_adapt <= 0.0) return 1.0;
  return mix(1.0, mix(0.58, 1.0, smoothstep(0.04, 0.6, texture(u_shape, uv).b)), u_adapt);
}
/* 1 en el borde, 0 bien dentro. */
float edge() { return clamp((1.0 - texture(u_soft, uv).a) * 2.0, 0.0, 1.0); }
`

const SHADERS: Record<Material['kind'], string> = {
  // El reflejo de un estudio: cielo claro, horizonte oscuro y suelo que devuelve luz.
  metal: `
  float a = texture(u_mask, uv).a;
  if (a <= 0.002) { color = vec4(0); return; }
  vec3 n = normalAt(uv, 3.2);
  vec2 q = inBox();
  // La silueta muy desenfocada da una curva suave: así el horizonte no se quiebra en cada letra.
  float round_ = texture(u_wide, uv + vec2(0, u_pixel.y * u_depth)).a - texture(u_wide, uv - vec2(0, u_pixel.y * u_depth)).a;
  float t = q.y - n.y * 0.2 + round_ * 0.22 + sin(q.x * 2.4 + u_time) * 0.03;
  float k = clamp(u_inside, 0.0, 1.0);
  float v = mix(1.0, mix(0.9, 0.72, k), smoothstep(0.0, 0.42, t));
  v = mix(v, mix(0.87, 0.16, k), smoothstep(0.4, 0.54, t));
  v = mix(v, mix(0.98, 0.62, k), smoothstep(0.52, 0.68, t));
  v = mix(v, mix(1.06, 0.97, k), smoothstep(0.68, 0.86, t));
  v = mix(v, mix(0.86, 0.46, k), smoothstep(0.88, 1.05, t));
  float band = exp(-pow((q.x + q.y * 0.6 - fract(u_time * 0.18) * 2.6 + 0.5) * 5.0, 2.0));
  v += band * 0.45 * step(0.001, u_time);
  v += (noise(vec2(q.x * 5.0, q.y * u_box.w * 1.4)) - 0.5) * u_brush * 0.32;
  v += (hash(floor(uv * u_size)) - 0.5) * u_grain * 0.35;
  vec3 l = light();
  float diffuse = dot(n, l) - l.z;
  float spec = pow(max(dot(reflect(-l, n), vec3(0, 0, 1)), 0.0), 28.0) * edge();
  // En sombra el color se satura en vez de apagarse a gris.
  vec3 rich = pow(max(u_tint, vec3(0.001)), vec3(1.0 + clamp(1.0 - v, 0.0, 1.0) * (1.0 - k)));
  vec3 c = rich * (v + diffuse * mix(0.3, 0.55, k));
  c += vec3(1.0) * (spec * 1.1 + smoothstep(0.82, 1.1, v) * mix(0.28, 0.35, k)) * u_shine;
  color = vec4(clamp(c, 0.0, 1.0) * a, a);`,

  // Cristal teñido: dentro deja ver, en el canto se concentra el color y arriba brilla.
  glass: `
  float a = texture(u_mask, uv).a;
  if (a <= 0.002) { color = vec4(0); return; }
  vec3 n = normalAt(uv, 3.0);
  vec2 q = inBox();
  float e = edge();
  float wide = clamp((1.0 - texture(u_wide, uv).a) * 1.7, 0.0, 1.0);
  vec3 side = mix(u_tint, u_tint2, smoothstep(0.35, 0.95, q.y + q.x * 0.35 - 0.15 + sin(u_time + q.x * 3.0) * 0.08));
  vec3 c = mix(vec3(0.97, 0.97, 1.0), side, clamp(wide * 0.75 + q.y * 0.35, 0.0, 1.0));
  c = mix(c, u_tint2, smoothstep(0.55, 0.98, e) * 0.85);
  float alpha = 0.34 + wide * 0.34 + smoothstep(0.35, 1.0, e) * 0.4 + q.y * 0.12;
  vec3 l = light();
  float top = pow(max(dot(n, l), 0.0), 6.0) * smoothstep(0.05, 0.55, e) * (1.0 - smoothstep(0.7, 1.0, e));
  float line = pow(max(dot(reflect(-l, n), vec3(0, 0, 1)), 0.0), 18.0);
  c += vec3(1.0) * (top * 0.9 + line * 0.7) * u_shine;
  alpha += (top * 0.6 + line * 0.5) * u_shine;
  c += (hash(floor(uv * u_size)) - 0.5) * u_grain * 0.25;
  alpha = clamp(alpha, 0.0, 1.0) * a;
  color = vec4(clamp(c, 0.0, 1.0) * alpha, alpha);`,

  // Cristal líquido: casi transparente, con el canto grueso lleno de luz.
  liquid: `
  float a = texture(u_mask, uv).a;
  if (a <= 0.002) { color = vec4(0); return; }
  vec3 n = normalAt(uv, 4.0);
  float e = edge();
  vec3 l = light();
  float rim = smoothstep(0.55, 1.0, e);
  float facing = pow(max(dot(n.xy, l.xy), 0.0), 1.5);
  float back = pow(max(dot(n.xy, -l.xy), 0.0), 1.5);
  float glint = (facing + back * 0.6) * smoothstep(0.2, 0.75, e);
  vec3 c = mix(u_tint, u_tint2, clamp(inBox().y + sin(u_time + inBox().x * 4.0) * 0.15, 0.0, 1.0));
  float thin = smoothstep(0.84, 0.99, e);
  float corner = pow(abs(dot(normalize(inBox() - 0.5 + vec2(1e-4)), normalize(l.xy))), 3.0);
  c = mix(c, vec3(1.0), clamp(glint + rim * 0.4 + thin, 0.0, 1.0));
  float alpha = 0.05 + rim * 0.24 + glint * 0.8 * u_shine + thin * (0.22 + corner * 0.7) * u_shine;
  c += (hash(floor(uv * u_size)) - 0.5) * u_grain * 0.2;
  alpha = clamp(alpha, 0.0, 1.0) * a;
  color = vec4(clamp(c, 0.0, 1.0) * alpha, alpha);`,

  // Desenfocado: un velo liso, sin canto ni brillos; el desenfoque lo pone quien compone.
  frost: `
  float a = texture(u_mask, uv).a;
  if (a <= 0.002) { color = vec4(0); return; }
  vec2 q = inBox();
  vec3 c = u_tint + (hash(floor(uv * u_size)) - 0.5) * u_grain * 0.6;
  float alpha = clamp(u_inside * (1.15 - q.y * 0.4), 0.0, 1.0) * a;
  color = vec4(clamp(c, 0.0, 1.0) * alpha, alpha);`,

  // Borde de luz: oscuro por un lado, teñido hacia la luz, con un filo fino y un resplandor por dentro.
  edge: `
  float a = texture(u_mask, uv).a;
  if (a <= 0.002) { color = vec4(0); return; }
  vec2 q = inBox();
  vec2 way = vec2(cos(u_angle + u_time), sin(u_angle + u_time));
  float p = clamp(dot(q - 0.5, way) + 0.5, 0.0, 1.0);
  float e = edge();
  float wide = clamp((1.0 - texture(u_wide, uv).a) * 1.9, 0.0, 1.0);
  vec3 c = mix(u_tint3, u_tint * 0.62, smoothstep(0.08, 1.05, p) * u_inside);
  c += u_tint * wide * wide * (0.1 + p * 0.55) * u_shine;
  float thin = smoothstep(0.8, 0.98, e);
  vec3 line = mix(u_tint * 0.42, u_tint2, smoothstep(0.1, 0.95, p));
  c = mix(c, line, thin * clamp(0.35 + p * 0.8, 0.0, 1.0));
  c += (hash(floor(uv * u_size)) - 0.5) * u_grain * 0.2;
  color = vec4(clamp(c, 0.0, 1.0) * a, a);`,

  // Manchas de color: una malla suave que se mueve, con luz abajo y un filo claro.
  aura: `
  float a = texture(u_mask, uv).a;
  if (a <= 0.002) { color = vec4(0); return; }
  vec2 q = inShape();
  float ratio = u_box.z / max(u_box.w, 1.0);
  vec2 at = vec2(q.x * ratio, q.y);
  float t = u_time;
  #define BLOB(cx, cy, r) exp(-dot(at - vec2((cx) * ratio, cy), at - vec2((cx) * ratio, cy)) / ((r) * (r)))
  vec3 c = u_tint;
  c = mix(c, u_tint2, clamp(BLOB(0.1 + 0.08 * sin(t), 0.55, 0.75) * u_inside, 0.0, 1.0));
  c = mix(c, u_tint3, clamp(BLOB(0.9 + 0.07 * cos(t * 0.8), 0.45 + 0.2 * sin(t * 1.3), 0.6) * u_inside, 0.0, 1.0));
  c = mix(c, vec3(1.0), clamp(BLOB(0.5 + 0.14 * sin(t * 0.7), 1.12, 0.52) * u_shine, 0.0, 1.0));
  float e = edge();
  c = mix(c, vec3(1.0), smoothstep(0.86, 1.0, e) * 0.5 * u_shine);
  c += (hash(floor(uv * u_size)) - 0.5) * u_grain * 0.2;
  color = vec4(clamp(c, 0.0, 1.0) * a, a);`,

  // Orbes: cada número es una de las esferas de los proyectos (ver ORBS).
  orb: `
  float a = texture(u_mask, uv).a;
  if (a <= 0.002) { color = vec4(0); return; }
  vec2 q = inShape();
  vec2 p = (q - 0.5) * 2.0;
  float t = u_time;
  float r = length(p);
  vec3 A = u_tint, B = u_tint2, D = u_tint3;
  vec3 c;
  #define GLOW(cx, cy, rad, col, k) c = mix(c, col, (k) * (1.0 - smoothstep(0.0, 1.0, length(p - vec2(cx, cy)) / (rad))))
  if (u_design == 0) {
    c = mix(mix(mix(A, vec3(1.0), 0.4), B, smoothstep(0.1, 0.72, q.y)), D, smoothstep(0.66, 1.05, q.y));
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      float turn = hash(vec2(fi, 1.0)) * 6.283 + t * (0.35 + hash(vec2(fi, 4.0)) * 0.4) * (mod(fi, 2.0) < 0.5 ? -1.0 : 1.0);
      bool dark = mod(fi, 2.0) < 0.5;
      GLOW(cos(turn) * 0.6, sin(turn) * 0.45, 0.5 + hash(vec2(fi, 9.0)) * 0.35, dark ? mix(D, B, 0.25) : vec3(1.0), dark ? 0.6 : 0.85);
    }
    c *= 1.0 - smoothstep(0.55, 1.0, r) * 0.34;
  } else if (u_design == 1) {
    c = A;
    for (int i = 0; i < 9; i++) {
      float fi = float(i);
      float turn = hash(vec2(fi, 2.0)) * 6.283 + t * (0.18 + hash(vec2(fi, 3.0)) * 0.25) * (mod(fi, 2.0) < 0.5 ? -1.0 : 1.0);
      float far = 0.25 + 0.6 * hash(vec2(fi, 7.0));
      vec3 paint = mod(fi, 3.0) < 0.5 ? B : (mod(fi, 3.0) < 1.5 ? mix(A, vec3(0.75, 0.95, 1.0), 0.8) : D);
      GLOW(cos(turn) * far, sin(turn) * far * 0.8, 0.35 + 0.4 * hash(vec2(fi, 11.0)), paint, 0.92);
    }
    c = mix(c, vec3(1.0), (1.0 - smoothstep(0.0, 0.9, length(p - vec2(-0.3, -0.35)))) * 0.14);
    c *= 1.0 - smoothstep(0.72, 1.0, r) * 0.4;
  } else if (u_design == 2) {
    float d = length(p - vec2(-0.4 + sin(t * 0.8) * 0.1, -0.2)) / 1.35;
    float lit = d < 0.55 ? mix(1.0, 0.62, d / 0.55) : mix(0.62, 0.06, clamp((d - 0.55) / 0.45, 0.0, 1.0));
    c = mix(D, A, lit);
  } else if (u_design == 3) {
    c = B;
    GLOW(cos(t * 0.9) * 0.4, 0.35 + sin(t * 0.7) * 0.2, 1.2, A, 0.95);
    GLOW(-0.3, -0.4 + sin(t) * 0.1, 0.8, D, 0.75);
  } else {
    float turn = fract((atan(p.y, p.x) - t * 0.9) / 6.283);
    vec3 stops[11] = vec3[11](A, mix(A, B, 0.6), B, D, mix(B, vec3(1.0), 0.12), A, B * 0.75, D, mix(B, A, 0.2), mix(A, vec3(0.4, 1.0, 0.95), 0.4), A);
    float s = turn * 10.0;
    int i = int(floor(s));
    c = mix(stops[i], stops[min(i + 1, 10)], fract(s));
  }
  // El canto de luz.
  float e = edge();
  c *= hollow();
  c += vec3(1.0) * smoothstep(0.9, 1.0, e) * (u_design == 4 ? 0.5 * clamp(1.0 - abs(q.x + q.y - 1.0), 0.0, 1.0) : 0.16) * u_shine;
  c += (hash(floor(uv * u_size)) - 0.5) * u_grain * 0.3;
  color = vec4(clamp(c, 0.0, 1.0) * a, a);`,

  // Degradados de las referencias: cada número es un diseño (ver model/gradients.ts).
  gradient: `
  float a = texture(u_mask, uv).a;
  if (a <= 0.002) { color = vec4(0); return; }
  vec2 q = inShape();
  float t = u_time;
  float s = sin(t), o = cos(t * 0.8);
  vec3 A = u_tint, B = u_tint2, D = u_tint3;
  #define SPOT(cx, cy, rx, ry) exp(-dot((q - vec2(cx, cy)) / vec2(rx, ry), (q - vec2(cx, cy)) / vec2(rx, ry)))
  vec3 c = D;
  if (u_design == 0) {
    c = mix(A, B, smoothstep(0.45, 1.0, q.y + s * 0.03));
    c = mix(c, D, clamp(SPOT(0.5 + s * 0.05, 0.0, 0.42, 0.34) * 1.15, 0.0, 1.0));
  } else if (u_design == 1) {
    c = mix(A, D, SPOT(0.3, 0.02, 0.5, 0.4));
    vec2 p = q - vec2(0.68 + s * 0.03, 0.78 + o * 0.03);
    vec2 r = vec2(p.x * 0.78 + p.y * 0.62, -p.x * 0.62 + p.y * 0.78);
    float d = length(r / vec2(0.52, 0.24));
    c = mix(c, vec3(0.2, 0.18, 0.55), 1.0 - smoothstep(0.7, 1.35, d));
    c = mix(c, B, 1.0 - smoothstep(0.1, 1.0, d));
  } else if (u_design == 2) {
    float col = (1.0 - smoothstep(0.1, 0.46 + (q.y - 0.5) * 0.12, abs(q.x - 0.5 - s * 0.03))) * smoothstep(0.2, 0.62, q.y + o * 0.04);
    c = mix(D, B, smoothstep(0.35, 0.9, abs(q.x - 0.5) * 1.5) * 0.7 + smoothstep(0.7, 1.0, q.y) * 0.3);
    c = mix(c, A, col);
  } else if (u_design == 3) {
    float d1 = length(q - vec2(-0.05 + s * 0.03, -0.05));
    float d2 = length(q - vec2(1.05, 1.05 + o * 0.03));
    float d = min(d1, d2);
    c = mix(B, A, smoothstep(0.35, 0.68, length(q - (d1 < d2 ? vec2(0.36, 0.38) : vec2(0.64, 0.62))) + 0.1));
    c = mix(c, D, smoothstep(0.6, 0.78, d));
  } else if (u_design == 4) {
    float d = length((q - vec2(0.5, 0.58 + s * 0.03)) / vec2(0.9, 1.0));
    c = mix(D, B, smoothstep(0.06, 0.38, d));
    c = mix(c, A, smoothstep(0.34, 0.56 + o * 0.02, d));
  } else if (u_design == 5) {
    float stripe = sin((q.x + q.y) * 11.0 - t * 1.4);
    c = mix(D, A, smoothstep(0.1, 0.8, stripe));
    float d = length(q - 0.5);
    c = mix(c, mix(B, vec3(1.0, 0.55, 0.05), smoothstep(0.3, 0.0, d)), 1.0 - smoothstep(0.26, 0.4, d));
    float band = exp(-pow((q.x + q.y - 1.0) * 7.0, 2.0));
    c = mix(c, vec3(1.0, 0.8, 0.85), band * (1.0 - smoothstep(0.2, 0.55, d)));
  } else if (u_design == 6) {
    float bend = sin(q.x * 6.283 + t) * 0.07;
    float y = abs(q.y - 0.5 + bend * sign(0.5 - q.y));
    c = mix(D, B, smoothstep(0.14, 0.3, y));
    c = mix(c, A, smoothstep(0.28, 0.46, y));
  } else if (u_design == 7) {
    float mid = exp(-pow((q.y - 0.5 - s * 0.03) * 3.6, 2.0));
    vec3 line = mix(B, A, smoothstep(0.1, 0.5, abs(q.x - 0.5)));
    c = mix(D, line, mid);
  } else if (u_design == 8) {
    float d = length((q - vec2(0.5 + s * 0.04, 0.12)) / vec2(1.05, 1.0));
    c = mix(A, B, smoothstep(0.34, 0.68 + o * 0.02, d));
    c = mix(c, D, smoothstep(0.68, 0.9, d));
  } else if (u_design == 9) {
    c = mix(B * 0.55, D, smoothstep(0.35, 0.92, q.y));
    c = mix(c, B, 1.0 - smoothstep(0.05, 0.5, q.y));
    c = mix(c, A, clamp(SPOT(0.5 + s * 0.06, -0.02, 0.45, 0.22) * 1.3, 0.0, 1.0));
  } else if (u_design == 10) {
    vec2 p = q - vec2(0.5 + s * 0.02, 0.5);
    float d = length(vec2(max(abs(p.x) - 0.18, 0.0), p.y));
    c = mix(D, B, 1.0 - smoothstep(0.1, 0.4, d));
    c = mix(c, A, 1.0 - smoothstep(0.04, 0.19 + o * 0.01, d));
  } else if (u_design == 11) {
    vec2 p = abs(q - 0.5);
    float d = pow(pow(p.x, 0.9) + pow(p.y, 0.9), 1.1) + sin(t) * 0.015;
    c = mix(D, B, 1.0 - smoothstep(0.34, 0.5, d));
    c = mix(c, A, exp(-pow((d - 0.3) * 11.0, 2.0)));
    c = mix(c, vec3(0.12, 0.0, 0.05), 1.0 - smoothstep(0.05, 0.22, d));
  } else if (u_design == 12) {
    float hill = 0.86 - 0.34 * exp(-pow((q.x - 0.5 - s * 0.05) * 3.4, 2.0));
    c = mix(D, B, smoothstep(hill - 0.28, hill + 0.02, q.y));
    c = mix(c, A, smoothstep(hill + 0.02, hill + 0.24, q.y));
  } else if (u_design == 13) {
    float y = q.y + sin(q.x * 3.0 + t) * 0.015;
    c = mix(D, B * 0.42, smoothstep(0.15, 0.5, y));
    c = mix(c, B, smoothstep(0.45, 0.74, y));
    c = mix(c, A, smoothstep(0.74, 1.0, y));
  } else if (u_design == 14 || u_design == 15) {
    float streak = noise(vec2(q.x * 5.0 + s * 0.4, t * 0.25)) * 0.65 + noise(vec2(q.x * 11.0 - t * 0.2, 3.0)) * 0.35;
    float top = (u_design == 14 ? 0.12 : 0.46) - (streak - 0.5) * 0.5;
    float lit = smoothstep(top - 0.18, top + 0.22, q.y);
    if (u_design == 15) lit *= 1.0 - smoothstep(0.34, 0.55, abs(q.x - 0.5)) * 0.55;
    c = mix(D, B, lit);
    c = mix(c, A, clamp(lit * (SPOT(0.5 + o * 0.08, 0.98, 0.34, 0.4) + smoothstep(0.66, 0.9, streak) * 0.5), 0.0, 1.0));
  } else if (u_design == 17) {
    float d = length((q - vec2(0.5 + s * 0.05, 1.12)) / vec2(0.95, 0.62));
    c = mix(D, B, 1.0 - smoothstep(0.25, 1.0, d));
    c = mix(c, A, 1.0 - smoothstep(0.05, 0.5 + o * 0.03, d));
  } else if (u_design == 18) {
    float da = length((q - vec2(0.1 + s * 0.05, 0.95)) / vec2(0.65, 0.5));
    float db = length((q - vec2(0.95, 0.05 + o * 0.05)) / vec2(0.6, 0.55));
    c = mix(D, B, (1.0 - smoothstep(0.0, 1.0, db)) * 0.95);
    c = mix(c, A, (1.0 - smoothstep(0.0, 1.0, da)) * 0.95);
  } else if (u_design == 19) {
    float y = q.y - 0.6 - sin(q.x * 5.0 + t) * 0.09;
    c = mix(D, B, exp(-y * y * 26.0) * 0.9);
    c = mix(c, A, exp(-y * y * 150.0));
  } else if (u_design == 20) {
    float d = length(q - vec2(1.02 + s * 0.03, 1.02));
    c = mix(D, B, 1.0 - smoothstep(0.1, 1.15, d));
    c = mix(c, A, 1.0 - smoothstep(0.0, 0.52 + o * 0.03, d));
  } else if (u_design == 21) {
    float d = length((q - vec2(0.5 + s * 0.08, 0.55 + o * 0.06)) / vec2(0.75, 0.5));
    c = mix(D, B, 1.0 - smoothstep(0.15, 1.0, d));
    c = mix(c, A, 1.0 - smoothstep(0.0, 0.62, length((q - vec2(0.4 - s * 0.06, 0.62)) / vec2(0.5, 0.38))));
  } else if (u_design == 22) {
    c = D;
    c = mix(c, A, exp(-pow(q.y * 2.3, 2.0)) * 0.95);
    c = mix(c, B, exp(-pow((1.0 - q.y) * 2.3, 2.0)) * 0.95);
  } else if (u_design == 23) {
    float k = clamp(q.y + s * 0.02, 0.0, 1.0);
    c = k < 0.5 ? mix(A, D, smoothstep(0.0, 0.5, k)) : mix(D, B, smoothstep(0.5, 1.0, k));
  } else {
    float d = length((q - vec2(0.45 + s * 0.04, 1.35)) / vec2(1.15, 1.0));
    c = mix(D, B, 1.0 - smoothstep(0.6, 0.88, d));
    c = mix(c, A, 1.0 - smoothstep(0.28, 0.66 + o * 0.02, d));
  }
  // La trama de puntos de las tarjetas.
  if (u_brush > 0.001) {
    vec2 cell = fract((uv * u_size - u_box.xy) / max(u_box.z * 0.028, 2.0)) - 0.5;
    c += vec3(1.0) * (1.0 - smoothstep(0.09, 0.2, length(cell))) * u_brush * 0.22 * (1.0 - smoothstep(0.55, 1.0, q.y));
  }
  // El canto encendido, más claro arriba y abajo, como un vidrio.
  float e = edge();
  float rim = smoothstep(0.45, 1.0, e) * u_shine;
  c = mix(c, c * 1.3 + 0.1, rim * 0.6);
  c += mix(vec3(1.0), A, 0.35) * smoothstep(0.9, 1.0, e) * (0.07 + 0.25 * abs(q.y - 0.5) * 2.0) * u_shine;
  c += (hash(floor(uv * u_size)) - 0.5) * u_grain * 0.3;
  color = vec4(clamp(c, 0.0, 1.0) * a, a);`,

  // Iridiscente: fondo oscuro, colores que fluyen por dentro y un canto encendido.
  iridescent: `
  float a = texture(u_mask, uv).a;
  if (a <= 0.002) { color = vec4(0); return; }
  vec3 n = normalAt(uv, 3.0);
  vec2 q = inShape();
  float e = edge();
  float wide = clamp((1.0 - texture(u_wide, uv).a) * 1.8, 0.0, 1.0);
  vec2 flow = vec2(noise(q * 2.2 + u_time * 0.5), noise(q * 2.2 - u_time * 0.4 + 9.0)) - 0.5;
  float k = clamp(q.x + flow.x * 0.55 + (q.y - 0.5) * 0.18, 0.0, 1.0);
  vec3 hue = k < 0.5 ? mix(u_tint, u_tint2, smoothstep(0.1, 0.5, k)) : mix(u_tint2, u_tint3, smoothstep(0.5, 0.95, k));
  float lit = smoothstep(0.12, 0.62, k + flow.y * 0.5) * u_inside;
  vec3 dark = vec3(0.035, 0.04, 0.085) + u_tint * wide * 0.22;
  vec3 c = mix(dark, hue, lit);
  c = mix(c, hue * 1.18 + 0.06, smoothstep(0.45, 0.85, e));
  c = mix(c, mix(hue, u_tint3, 0.55) + 0.12, smoothstep(0.86, 1.0, e) * 0.75);
  vec3 l = light();
  float spec = pow(max(dot(reflect(-l, n), vec3(0, 0, 1)), 0.0), 24.0) * smoothstep(0.1, 0.6, e);
  c += vec3(1.0) * spec * 0.55 * u_shine;
  c += (hash(floor(uv * u_size)) - 0.5) * u_grain * 0.3;
  color = vec4(clamp(c, 0.0, 1.0) * a, a);`,
}

/** Lo de debajo, visto a través: el canto lo tuerce y separa un poco los colores. */
const REFRACT = `
  float a = texture(u_mask, uv).a;
  if (a <= 0.002) { color = vec4(0); return; }
  vec3 n = normalAt(uv, 4.0);
  float e = edge();
  vec2 bend = n.xy * u_strength * smoothstep(0.0, 0.9, e) * vec2(u_size.y / u_size.x, 1.0);
  vec2 middle = (u_box.xy + u_box.zw * 0.5) / u_size;
  vec2 at = middle + (uv - middle) * 0.96 + bend;
  vec3 c = vec3(texture(u_back, at + bend * 0.12).r, texture(u_back, at).g, texture(u_back, at - bend * 0.12).b);
  c = c * 1.06 + 0.015;
  color = vec4(clamp(c, 0.0, 1.0) * a, a);`

let engine: { canvas: OffscreenCanvas; gl: WebGL2RenderingContext; programs: Map<string, WebGLProgram>; textures: WebGLTexture[] } | null = null

function start() {
  if (engine && !engine.gl.isContextLost()) return engine
  const canvas = new OffscreenCanvas(2, 2)
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true })
  if (!gl) throw new SinGrafica()
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const textures = [0, 1, 2, 3, 4].map(() => {
    const texture = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, texture)
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, key, value)
    return texture
  })
  engine = { canvas, gl, programs: new Map(), textures }
  return engine
}

function program(name: string, body: string): WebGLProgram {
  const { gl, programs } = start()
  let made = programs.get(name)
  if (made) return made
  const compile = (type: number, code: string) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, code)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw falloDeDibujo(gl, `Material ${name}: ${gl.getShaderInfoLog(shader)}`)
    return shader
  }
  made = gl.createProgram()!
  gl.attachShader(made, compile(gl.VERTEX_SHADER, VERTEX))
  gl.attachShader(made, compile(gl.FRAGMENT_SHADER, `${HEAD}\nvoid main() {${body}\n}`))
  gl.bindAttribLocation(made, 0, 'p')
  gl.linkProgram(made)
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw falloDeDibujo(gl, `Material ${name}: ${gl.getProgramInfoLog(made)}`)
  programs.set(name, made)
  return made
}

const rgb = (hex = '#ffffff') => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) || 0) / 255)

function blurred(source: OffscreenCanvas, radius: number): OffscreenCanvas {
  const out = new OffscreenCanvas(source.width, source.height)
  const g = out.getContext('2d')!
  g.filter = `blur(${Math.max(0.5, radius).toFixed(2)}px)`
  g.drawImage(source, 0, 0)
  return out
}

/** La caja que ocupa la silueta, mirada en pequeño. */
function boxOf(mask: OffscreenCanvas): [number, number, number, number] | null {
  const wide = 128
  const tall = Math.max(2, Math.round((mask.height * wide) / mask.width))
  const small = new OffscreenCanvas(wide, tall)
  const g = small.getContext('2d', { willReadFrequently: true })!
  g.drawImage(mask, 0, 0, wide, tall)
  const data = g.getImageData(0, 0, wide, tall).data
  let [left, top, right, bottom] = [wide, tall, -1, -1]
  for (let y = 0; y < tall; y++)
    for (let x = 0; x < wide; x++)
      if (data[(y * wide + x) * 4 + 3] > 24) {
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      }
  if (right < 0) return null
  const sx = mask.width / wide
  const sy = mask.height / tall
  return [left * sx, top * sy, (right - left + 1) * sx, (bottom - top + 1) * sy]
}

function run(name: string, body: string, mask: OffscreenCanvas, material: Material, time: number, back?: OffscreenCanvas | HTMLCanvasElement): OffscreenCanvas {
  const m = filled(material)
  const out = new OffscreenCanvas(mask.width, mask.height)
  // El contexto se pide aunque no haya nada que pintar: sin él, el lienzo vacío no se puede guardar al exportar.
  const target = out.getContext('2d')!
  const box = boxOf(mask)
  if (!box) return out
  const e = start()
  const { gl, canvas, textures } = e
  if (canvas.width !== mask.width || canvas.height !== mask.height) {
    canvas.width = mask.width
    canvas.height = mask.height
  }
  const depth = Math.max(1, (m.depth ?? 0.012) * mask.height)
  // Un degradado a pantalla completa no tiene canto: no hace falta desenfocar la silueta.
  const flat = m.kind === 'gradient' && !m.shine
  const images = [mask, flat ? mask : blurred(mask, depth), flat ? mask : blurred(mask, depth * 3.2), back ?? mask]
  const used = program(name, body)
  gl.useProgram(used)
  images.forEach((image, i) => {
    gl.activeTexture(gl.TEXTURE0 + i)
    gl.bindTexture(gl.TEXTURE_2D, textures[i])
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
  })
  if (!flat) for (const soft of [images[1], images[2]] as OffscreenCanvas[]) drop(soft)
  const at = (uniform: string) => gl.getUniformLocation(used, uniform)
  // La forma inflada, solo para los materiales que la siguen.
  const adapt = m.kind === 'gradient' || m.kind === 'orb' || m.kind === 'iridescent' || m.kind === 'aura' ? (m.adapt ?? 0) : 0
  if (adapt > 0) {
    gl.activeTexture(gl.TEXTURE4)
    gl.bindTexture(gl.TEXTURE_2D, textures[4])
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fieldOf(mask))
  }
  ;['u_mask', 'u_soft', 'u_wide', 'u_back', 'u_shape'].forEach((uniform, i) => gl.uniform1i(at(uniform), i))
  gl.uniform1f(at('u_adapt'), adapt)
  gl.uniform2f(at('u_pixel'), 1 / mask.width, 1 / mask.height)
  gl.uniform2f(at('u_size'), mask.width, mask.height)
  gl.uniform4f(at('u_box'), ...box)
  gl.uniform3fv(at('u_tint'), rgb(m.tint))
  gl.uniform3fv(at('u_tint2'), rgb(m.tint2 ?? m.tint))
  gl.uniform3fv(at('u_tint3'), rgb(m.tint3 ?? m.tint2 ?? m.tint))
  gl.uniform1f(at('u_shine'), m.shine ?? 1)
  gl.uniform1f(at('u_angle'), ((m.angle ?? -70) * Math.PI) / 180)
  gl.uniform1f(at('u_time'), (m.speed ?? 0) > 0 ? time * m.speed! + 0.001 : 0)
  gl.uniform1f(at('u_grain'), m.grain ?? 0)
  gl.uniform1f(at('u_brush'), m.brush ?? 0)
  gl.uniform1f(at('u_depth'), depth)
  gl.uniform1f(at('u_strength'), m.refraction ?? 0.03)
  gl.uniform1f(at('u_inside'), m.inside ?? 1)
  gl.uniform1i(at('u_design'), m.kind === 'orb' ? orbIndex(m.design) : gradientDesign(m.design))
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.viewport(0, 0, mask.width, mask.height)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  target.drawImage(canvas, 0, 0)
  return out
}

/** La capa vestida con su material. `mask` es su silueta; el color con que venga da igual. */
export const applyMaterial = (mask: OffscreenCanvas, material: Material, time = 0): OffscreenCanvas =>
  run(material.kind, SHADERS[material.kind], mask, material, time)

/** Lo que se ve a través de un cristal: `behind` es el cuadro ya pintado, del tamaño de la silueta. */
export const refracted = (mask: OffscreenCanvas, behind: OffscreenCanvas, material: Material, time = 0): OffscreenCanvas =>
  run('refract', REFRACT, mask, material, time, behind)
