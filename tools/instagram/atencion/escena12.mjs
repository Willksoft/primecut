/**
 * Escena 12 de «Atención» (cuadros 776 a 930): la cita final.
 * Sobre un fondo casi negro con una luz gris que sube despacio desde abajo, «Your life, in a real sense, / is what you
 * pay attention to.» (Inter Display ExtraLight con la «l» de cola, blanca: una letra congelada que trae la
 * aplicación) sube 38 px frenando mucho: el primer renglón desde el corte, el segundo
 * aparece de golpe 3 cuadros después y hace lo mismo. Luego la firma «— Winifred Gallagher» (Kalam fina) se escribe
 * letra a letra, cada una de golpe en su cuadro, como a mano.
 *
 * Lo medido está en cita.json (en píxeles del video de 1920×1080): las bandas del degradado en el cuadro 930 y su
 * movimiento en línea recta; el centro de cada renglón al salir y al llegar y la curva del tramo; el cuadro de cada
 * letra de la firma.
 */
import { readFileSync } from 'node:fs'
import { cuadro, sigue } from './comun.mjs'

const DATOS = JSON.parse(readFileSync(new URL('./cita.json', import.meta.url), 'utf8'))
const W = 1920
const H = 1080
const r5 = (n) => Math.round(n * 1e5) / 1e5
/** Las capas empiezan a mitad de cuadro: así el cuadro entero cae dentro. */
const borde = (n) => cuadro(n - 0.5)
/** Un instante con decimales de cuadro (las claves ajustadas no caen en cuadros enteros). */
const enCuadro = (n) => Math.round((n / 60) * 1e4) / 1e4

const KALAM = 'web:kalam:latin:400-700:Kalam'

// ─────────────── El fondo ───────────────
/**
 * Un negro azulado quieto y, encima, las bandas del degradado tal como se ven en el cuadro 930. Toda la luz sube en
 * línea recta y se aprieta un poco: cada banda lleva dos claves, en el 776 y en el 930, con curva constante. La última
 * banda se alarga por abajo para que no asome el negro en la última fila.
 *
 * Dos trampas de la aplicación: una capa se pinta en un lienzo del tamaño del cuadro en su sitio de partida y las claves
 * mueven ese dibujo, así que el sitio de la capa es uno donde la banda cabe entera (lo que se sale no existe al moverla);
 * y con escala menor que 1 asomarían los lados, así que cada banda mide lo que mide en su escala más pequeña y sus
 * claves solo la agrandan.
 */
const ALARGA = 20

function fondo(R, vida) {
  const F = DATOS.fondo
  const menor = Math.min(...F.escala)
  R.compuesto('Cita: fondo', () => {
    R.capa({ tipo: 'forma', nombre: 'Cita: negro', forma: 'rect', ancho: 2, alto: 1.2, x: 0.5, y: 0.5, color: F.base, ...vida(DATOS.inicio) })
    F.bandas.forEach(([y0, y1, a, b], i) => {
      const ultima = i === F.bandas.length - 1
      const fin = ultima ? y1 + ALARGA : y1
      const centro = (y0 + fin) / 2 / H
      const alto = ((fin - y0) / H) * menor
      const clave = (k) => ({ en: cuadro(F.cuadros[k]), y: r5(centro * F.escala[k] + F.desplaza[k]), escala: r5(F.escala[k] / menor) })
      const quieta = F.escala.indexOf(menor)
      R.capa({
        tipo: 'forma', nombre: `Cita: luz ${i + 1}`, forma: 'rect', ancho: r5(W / H), alto: r5(alto), x: 0.5, y: r5(Math.min(Math.max(clave(quieta).y, alto / 2), 1 - alto / 2)),
        relleno: 'degradado', angulo: 90, color: a, color2: ultima ? sigue(a, b, (fin - y0) / (y1 - y0)) : b, ...vida(DATOS.inicio),
        claves: F.cuadros.map((_, k) => clave(k)), curva: 'constante', desenfoqueDeClaves: false,
      })
    })
  })
}

// ─────────────── La cita ───────────────
/**
 * Dos textos sujetos por la izquierda (x: borde de la letra; y: centro del em). Cada uno con dos claves: la de salida
 * lleva la curva medida («bezier»: arranca casi de golpe y frena muy largo) y la de llegada lo deja quieto. El segundo
 * renglón va los mismos cuadros detrás que tarda en aparecer.
 */
function cita(R, vida) {
  const C = DATOS.cita
  const { desde, hasta, bezier } = C.curva
  C.renglones.forEach(({ texto, desde: aparece, y: [y0, y1] }, i) => {
    const retraso = aparece - DATOS.inicio
    R.capa({
      tipo: 'texto', nombre: `Cita: renglón ${i + 1}`, texto, fuente: C.fuente, peso: C.peso, letra: r5(C.tamano / H), espaciado: C.espaciado, color: C.color,
      alineacion: 'izquierda', izquierda: r5(C.izquierda / W), y: r5(y0 / H), ...vida(aparece),
      claves: [
        { en: enCuadro(desde + retraso), y: r5(y0 / H), bezier },
        { en: enCuadro(hasta + retraso), y: r5(y1 / H) },
      ],
      // El original sale nítido aunque el primer cuadro corre más de 10 px: sin desenfoque de movimiento.
      desenfoqueDeClaves: false,
    })
  })
}

// ─────────────── La firma ───────────────
/**
 * La raya sale sola en su cuadro y el nombre es un texto aparte (en el original el hueco tras la raya es más corto que
 * un espacio de Kalam; así cada uno cae en su sitio y el nombre se cambia sin tocar la raya). El nombre lleva un
 * animador por letras (sin contar los espacios) que las tiene ocultas: su «inicio» salta en el cuadro de cada letra a la
 * fracción de letras ya escritas (curva «mantener»), y las que quedan antes del inicio se ven.
 */
function firma(R, vida) {
  const F = DATOS.firma
  const [raya, ...letras] = F.cuadros
  const comun = { tipo: 'texto', fuente: KALAM, peso: 300, letra: r5(F.tamano / H), espaciado: F.espaciado, color: F.color, alineacion: 'izquierda', y: r5(F.y / H) }
  R.capa({ ...comun, nombre: 'Cita: raya de la firma', texto: F.raya.texto, izquierda: r5(F.raya.izquierda / W), ...vida(raya) })
  R.capa({
    ...comun, nombre: 'Cita: firma', texto: F.nombre.texto, izquierda: r5(F.nombre.izquierda / W), espaciadoPalabras: F.nombre.espaciadoPalabras, ...vida(letras[0]),
    animadores: [{ por: 'letra', forma: 'tramo', inicio: 0, fin: 1, suavizado: 0, opacidad: 0 }],
    animar: { inicio1: { curva: 'mantener', claves: letras.map((c, k) => [borde(c), r5((k + 1) / letras.length)]) } },
  })
}

export function cita12(R) {
  const final = Math.round(R.total * 1e4) / 1e4
  const vida = (desde) => ({ en: borde(desde), hasta: final })
  fondo(R, vida)
  cita(R, vida)
  firma(R, vida)
}
