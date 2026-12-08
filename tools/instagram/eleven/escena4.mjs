/**
 * Escenas 4 y 5 (10,633 → 15,5): los paneles oscuros de la interfaz (el grafo de pasos, las herramientas y la llamada)
 * alrededor de «Gathering data», que se marca paso a paso; un fogonazo blanco y la respuesta del arquitecto («Thought
 * for 1s», la propuesta) con el mensaje de la persona que menciona dos herramientas. Medidas en un cuadro de 960×540.
 */
import { x9, y9, a9, r4, INTER, escribe } from './comun.mjs'

const BLANCO = '#f2f2f4'
const GRIS_OSC = '#9a9aa0'
const LILA = '#6e6f9e'

/** Un texto de una línea sujeto por la izquierda (medidas de 960×540). */
function linea(g, parte, texto, izq, y, letra, color, extra = {}) {
  g.texto(parte, texto, {
    izquierda: x9(izq),
    y: y9(y),
    letra: a9(letra),
    color,
    fuente: INTER,
    peso: 400,
    ...extra,
  })
}

/** Una cajita con su texto centrado (pastillas de los nodos, «PROD»…). */
function pastilla(g, parte, texto, cx, cy, ancho, { alto = 12, letra = 6.5, color = '#c9c9cf', fondo = '#26262a', borde = '#3a3a40', peso = 500 } = {}) {
  g.forma(parte, {
    x: x9(cx),
    y: y9(cy),
    ancho: a9(ancho),
    alto: a9(alto),
    esquinas: 0.35,
    color: fondo,
    borde,
    grosor: a9(0.7),
  })
  g.texto(`${parte}: texto`, texto, {
    x: x9(cx),
    y: y9(cy),
    letra: a9(letra),
    color,
    fuente: INTER,
    peso,
  })
}

/** Un nodo del grafo: título con su llave inglesa, tres pastillas y las conversaciones. */
function nodo(g, parte, titulo, cx, cy, ancho, valores, conversaciones) {
  const izq = cx - ancho / 2
  g.forma(parte, {
    x: x9(cx),
    y: y9(cy),
    ancho: a9(ancho),
    alto: a9(56),
    esquinas: 0.12,
    color: '#1e1e21',
    borde: '#2e2e33',
    grosor: a9(0.8),
  })
  g.icono(`${parte}: llave`, 'icon-wrench', {
    x: x9(izq + 11),
    y: y9(cy - 18),
    lado: a9(8),
    color: '#d8d8dc',
  })
  linea(g, `${parte}: título`, titulo, izq + 20, cy - 18, 9.5, '#ececef', {
    peso: 500,
  })
  const anchos = [32, 19, 31]
  let x = izq + 6
  valores.forEach((v, i) => {
    pastilla(g, `${parte}: dato ${i + 1}`, v, x + anchos[i] / 2, cy, anchos[i])
    x += anchos[i] + 5
  })
  g.forma(`${parte}: raya`, {
    x: x9(cx),
    y: y9(cy + 13),
    ancho: a9(ancho),
    alto: a9(0.7),
    color: '#2e2e33',
  })
  linea(g, `${parte}: conversaciones`, conversaciones, izq + 7, cy + 21, 6, '#8a8a90')
}

/** Un panel oscuro que llega como un cuadro lila, se vuelve panel y se va igual al final. */
function panel(ui, nombre, { en, hasta, cx, cy, ancho, alto, cam, desde = [0, 0], hacia = [0, 0] }) {
  const g = ui.grupo(nombre, {
    en,
    hasta,
    cam,
    ancla: [x9(cx), y9(cy)],
    mov: [
      [en, { escala: 0.82, dx: x9(desde[0]), dy: y9(desde[1]), opacidad: 0 }, 'frena'],
      [r4(en + 0.06), { opacidad: 1 }],
      [r4(en + 0.4), { escala: 1, dx: 0, dy: 0 }],
      [12.33, { escala: 1, dx: 0, dy: 0 }, 'arranca'],
      [hasta, { escala: 0.7, dx: x9(hacia[0]), dy: y9(hacia[1]) }],
    ],
  })
  g.forma('fondo', {
    x: x9(cx),
    y: y9(cy),
    ancho: a9(ancho),
    alto: a9(alto),
    esquinas: 0.03,
    color: '#151517',
    borde: '#2a2a2e',
    grosor: a9(0.8),
  })
  return {
    g,
    /** El velo lila de encima: tapa el panel al llegar y al irse (va al final, encima de todo lo del panel). */
    velo: () =>
      g.forma('velo lila', {
        x: x9(cx),
        y: y9(cy),
        ancho: a9(ancho),
        alto: a9(alto),
        esquinas: 0.03,
        color: LILA,
        propio: [[en, { opacidad: 1 }], [r4(en + 0.12), { opacidad: 1 }, 'suave'], [r4(en + 0.3), { opacidad: 0 }], [12.3, { opacidad: 0 }, 'suave'], [12.42, { opacidad: 1 }]],
      }),
  }
}

export function escena4(R, ui) {
  const T0 = 10.633
  const T1 = 12.633
  const fondo = R.capa({
    tipo: 'forma',
    nombre: 'Escena 4: fondo lila',
    forma: 'rect',
    x: 0.5,
    y: 0.5,
    ancho: 1.9,
    alto: 1.1,
    color: '#d3d4de',
    color2: '#8c8cb6',
    relleno: 'degradado',
    angulo: 25,
    en: T0,
    hasta: T1,
    pista: 1,
  })
  void fondo
  // La cámara se aleja del panel blanco al llegar y sigue alejándose muy despacio.
  const cam = ui.camara([
    [T0, 0.5, 0.5, 1.37, 'frena'],
    [10.9, 0.5, 0.5, 1.02, 'lineal'],
    [12.6, 0.5, 0.5, 0.96],
  ])

  // El grafo de pasos (arriba a la izquierda).
  R.compuesto('Grafo', () => {
    const grafo = panel(ui, 'Grafo', {
      en: 10.85,
      hasta: 12.6,
      cx: 190,
      cy: 92,
      ancho: 470,
      alto: 272,
      cam,
      desde: [-60, -40],
      hacia: [-160, -120],
    })
    const G = grafo.g
    G.forma('nodo de arriba', {
      x: x9(256),
      y: y9(2),
      ancho: a9(112),
      alto: a9(48),
      esquinas: 0.12,
      color: '#2a2a30',
      borde: '#3a3a40',
      grosor: a9(0.8),
    })
    pastilla(G, 'Identity intent', '13% Identity intent', 120, 12, 64)
    nodo(G, 'Verify Identity', 'Verify Identity', 87.5, 74, 125, ['81.0% →', '1s', '62.0 %'], '124 conversations')
    nodo(G, 'Check order status', 'Check order status', 87.5, 172.5, 125, ['97.2% →', '1s', '48.0 %'], '96 conversations')
    nodo(G, 'Transfer to number', 'Transfer to number', 333.5, 133.5, 119, ['99.0% →', '1s', '18.3 %'], '36 conversations')
    // Las uniones: tramos finos de un nodo a su pastilla y de ahí al siguiente.
    for (const [parte, x1, y1, x2, y2] of [
      ['unión 1', 150, 80, 180, 100],
      ['unión 2', 246, 104, 274, 126],
      ['unión 3', 150, 168, 180, 161],
      ['unión 4', 230, 158, 274, 140],
      ['unión 5', 87, 46, 87, 18],
    ]) {
      const largo = Math.hypot(x2 - x1, y2 - y1)
      G.forma(parte, {
        x: x9((x1 + x2) / 2),
        y: y9((y1 + y2) / 2),
        ancho: a9(largo),
        alto: a9(0.8),
        color: '#4a4a50',
        giro: r4((Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI),
      })
    }
    pastilla(G, 'Lookup failed', '19.0%  Lookup failed', 213, 102, 66, {
      fondo: '#2a2a2e',
    })
    pastilla(G, 'Escalate', '2.8%  Escalate', 205, 160, 50, {
      fondo: '#2a2a2e',
    })
    grafo.velo()
  })

  // Las herramientas del sistema (abajo a la izquierda): la primera se enciende.
  R.compuesto('System tools', () => {
    const herr = panel(ui, 'System tools', {
      en: 10.95,
      hasta: 12.6,
      cx: 235.5,
      cy: 430,
      ancho: 337,
      alto: 275,
      cam,
      desde: [-50, 60],
      hacia: [-150, 140],
    })
    const H = herr.g
    linea(H, 'título', 'System tools', 75, 310, 16, BLANCO, { peso: 500 })
    H.icono('libreta', 'icon-notebook', {
      x: x9(184),
      y: y9(311),
      lado: a9(9),
      color: '#8a8a90',
    })
    H.forma('lista', {
      x: x9(235.5),
      y: y9(452),
      ancho: a9(321),
      alto: a9(238),
      esquinas: 0.03,
      color: '#1c1c1f',
      borde: '#2b2b2f',
      grosor: a9(0.8),
    })
    linea(H, 'activas', '2 active tools', 83, 346, 9.5, BLANCO, { peso: 600 })
    const filas = ['Transfer to number', 'Transfer to agent', 'Transfer to Genesys (voice)', 'Detect Language', 'Detect voicemail']
    filas.forEach((nombre, i) => {
      const y = 378 + i * 35
      if (i)
        H.forma(`raya ${i}`, {
          x: x9(235.5),
          y: y9(y - 17.5),
          ancho: a9(321),
          alto: a9(0.7),
          color: '#2a2a2e',
        })
      const enciende = i === 0
      H.forma(`${nombre}: interruptor`, {
        x: x9(97),
        y: y9(y),
        ancho: a9(26),
        alto: a9(13),
        esquinas: 1,
        color: '#3a3a3e',
        ...(enciende
          ? {
              colorClaves: {
                color: [
                  [11.9, '#3a3a3e'],
                  [12.0, '#e8e8ec'],
                ],
              },
            }
          : {}),
      })
      H.forma(`${nombre}: bola`, {
        forma: 'circle',
        x: x9(91),
        y: y9(y),
        ancho: a9(9),
        alto: a9(9),
        color: '#a4a4aa',
        ...(enciende
          ? {
              propio: [
                [11.9, { dx: 0 }, 'frena'],
                [12.0, { dx: x9(12) }],
              ],
            }
          : {}),
      })
      linea(H, nombre, nombre, i === 3 ? 121 : 119, y, 10.5, '#e2e2e6')
      if (i < 2)
        H.icono(`${nombre}: ajustes`, 'icon-settings', {
          x: x9(378),
          y: y9(y),
          lado: a9(10),
          color: '#7a7a80',
        })
    })
    herr.velo()
  })

  // La llamada (a la derecha): los mensajes se escriben según llegan.
  R.compuesto('Llamada', () => {
    const charla = panel(ui, 'Llamada', {
      en: 10.75,
      hasta: 12.6,
      cx: 800,
      cy: 239,
      ancho: 426,
      alto: 306,
      cam,
      desde: [60, -20],
      hacia: [170, 0],
    })
    const L = charla.g
    const agente = (n, y, mensaje, meta, desde) => {
      L.forma(`agente ${n}: cara`, {
        forma: 'circle',
        x: x9(621),
        y: y9(y + 5),
        ancho: a9(20),
        alto: a9(20),
        color: '#e6ecf6',
        color2: '#7f93c4',
        relleno: 'radial',
      })
      pastilla(L, `agente ${n}: PROD`, 'PROD', 656, y, 26, {
        fondo: '#1f1f22',
        borde: '#4a4a50',
      })
      // Así, con la errata, en el original.
      linea(L, `agente ${n}: nombre`, 'Costumer Support Agent', 676, y, 9.5, '#e6e6ea', { peso: 500 })
      linea(L, `agente ${n}: mensaje`, mensaje, 642, y + 26, 9.8, BLANCO, {
        entrelineado: 1.45,
        ...escribe(mensaje, desde, 165, 0.05),
      })
      linea(L, `agente ${n}: datos`, meta, 642, y + 53, 7.5, GRIS_OSC, {
        espaciadoPalabras: 0.6,
      })
    }
    agente(
      1,
      124,
      'Thanks, Maria. To pull up your refund I just need to verify the account. Could you\nconfirm the phone number you signed up with?',
      '0:42     LLM 204 ms ⌄     TTS 191 ms ⌄     RAG 166 ms ⌄     Version ⌄',
      10.85,
    )
    L.forma('persona: cara', {
      forma: 'circle',
      x: x9(621),
      y: y9(220),
      ancho: a9(20),
      alto: a9(20),
      color: '#3a3a3e',
    })
    L.icono('persona: icono', 'icon-user', {
      x: x9(621),
      y: y9(220),
      lado: a9(10),
      color: '#b4b4ba',
    })
    linea(L, 'persona: nombre', 'Caller', 642, 214, 9.5, '#e6e6ea', {
      peso: 500,
    })
    const dice = "I'm calling from my work phone and I don't remember which number is on the\naccount. Can I just talk to a person?"
    linea(L, 'persona: mensaje', dice, 642, 239, 9.8, BLANCO, {
      entrelineado: 1.45,
      ...escribe(dice, 11.15, 165, 0.05),
    })
    linea(L, 'persona: datos', '0:55     ASR 44 ms     •  +0.00', 642, 265, 7.5, GRIS_OSC)
    agente(2, 302, 'Of course. One moment while I connect you with a member of our team who can\nhelp with the refund.', '1:02     LLM 184 ms ⌄     TTS 152 ms ⌄     Tool transfer_to_number', 11.42)
    charla.velo()
  })

  // «Gathering data», en el centro y encima de todo: los tres pasos se marcan uno tras otro.
  R.compuesto('Gathering data', () => {
    const reunir = ui.grupo('Gathering data', {
      en: T0,
      hasta: 12.62,
      cam,
      ancla: [0.5, 0.5],
      mov: [
        [T0, { opacidad: 0 }, 'suave'],
        [10.75, { opacidad: 1 }],
        [12.35, { escala: 1, opacidad: 1 }, 'arranca'],
        [12.6, { escala: 0.9, opacidad: 0.6 }],
      ],
    })
    reunir.forma('caja', {
      x: x9(480),
      y: y9(269.5),
      ancho: a9(246),
      alto: a9(163),
      esquinas: 0.1,
      color: '#ffffff',
      propiedades: { sombra: { color: '#1a1a3a33', suavidad: 0.03, y: 0.01 } },
    })
    reunir.icono('cerebro', 'icon-brain', {
      x: x9(379),
      y: y9(210),
      lado: a9(15),
      color: '#4a4a50',
    })
    linea(reunir, 'título', 'Gathering data', 398, 210, 15.5, '#2a2a2e')
    reunir.forma('raya', {
      x: x9(480),
      y: y9(233),
      ancho: a9(246),
      alto: a9(0.8),
      color: '#ececef',
    })
    ;[
      ['Reading transcripts', 255, 11.0],
      ['Finding transfer patterns', 292, 11.3],
      ['Checking escalation rules', 328, 11.58],
    ].forEach(([texto, y, t]) => {
      reunir.forma(`${texto}: círculo`, {
        forma: 'circle',
        x: x9(379),
        y: y9(y),
        ancho: a9(14),
        alto: a9(14),
        color: '#ececef',
        colorClaves: {
          color: [
            [r4(t - 0.06), '#ececef'],
            [t, '#3d3d42'],
          ],
        },
      })
      reunir.icono(`${texto}: marca`, 'icon-check', {
        x: x9(379),
        y: y9(y),
        lado: a9(8),
        color: '#ffffff',
        en: t,
        entrada: 'fade|all|forward',
        tiempoAnim: 0.08,
      })
      linea(reunir, texto, texto, 398, y, 12.5, '#8b8b92', {
        colorClaves: {
          color: [
            [r4(t - 0.1), '#dcdce0'],
            [t, '#8b8b92'],
          ],
        },
      })
    })
  }, { encima: true })

  // El fogonazo blanco que borra la escena (12,45 → 12,63) y se aclara ya en la siguiente.
  R.capa({
    tipo: 'forma',
    nombre: 'Paso a la escena 5: blanco',
    forma: 'rect',
    x: 0.5,
    y: 0.5,
    ancho: 1.9,
    alto: 1.1,
    color: '#fbfbfa',
    en: 12.4,
    hasta: 12.95,
    claves: [
      { en: 12.4, opacidad: 0 },
      { en: T1, opacidad: 1 },
      { en: 12.95, opacidad: 0 },
    ],
    curva: 'suave',
  })
}

/** Escena 5 (12,633 → 15,5): la respuesta del arquitecto y el mensaje de la persona. */
export function escena5(R, ui) {
  const T0 = 12.633
  const T1 = 15.5
  R.capa({
    tipo: 'forma',
    nombre: 'Escena 5: fondo',
    forma: 'rect',
    x: 0.5,
    y: 0.5,
    ancho: 1.9,
    alto: 1.1,
    color: '#e9e6e0',
    color2: '#fbfbfa',
    relleno: 'degradado',
    angulo: 90,
    en: T0,
    hasta: T1,
    pista: 1,
  })
  const cam = ui.camara([
    [T0, 0.5, 0.5, 1, 'suave'],
    [T1, x9(492), y9(266), 1.03],
  ])
  R.compuesto('Respuesta', () => {
    const g = ui.grupo('Respuesta', { en: T0, hasta: T1, cam, mov: [[12.7, { dy: y9(56) }, 'frena'], [13.5, { dy: y9(9) }, 'suave'], [14.9, { dy: 0 }]] })
    g.icono('cerebro', 'icon-brain', {
      x: x9(159),
      y: y9(101),
      lado: a9(12),
      color: '#77777d',
      en: 12.7,
      entrada: 'fade|all|forward',
      tiempoAnim: 0.25,
    })
    linea(g, 'Thought for 1s', 'Thought for 1s', 172, 100, 13.5, '#6e6e74', {
      en: 12.7,
      entrada: 'fade|all|forward',
      tiempoAnim: 0.25,
    })
    const l1 = '62% of transfer requests come right'
    const l2 = 'after a failed account lookup.'
    linea(g, 'frase 1', l1, 151, 130, 17, '#1a1a1c', escribe(l1, 12.8, 120, 0.12))
    linea(g, 'frase 2', l2, 151, 154, 17, '#1a1a1c', escribe(l2, 13.03, 120, 0.12))
    const tarjeta = { en: 13.05, entrada: 'fade|all|forward', tiempoAnim: 0.2 }
    g.forma('propuesta', {
      x: x9(345.5),
      y: y9(218),
      ancho: a9(391),
      alto: a9(78),
      esquinas: 0.2,
      color: '#f0eeea',
      borde: '#e0ddd8',
      grosor: a9(1),
      ...tarjeta,
    })
    linea(g, 'propuesta: título', 'Proposed fix: New procedure', 168, 206, 16, '#1a1a1c', { peso: 500, ...escribe('Proposed fix: New procedure', 13.1, 140, 0.1) })
    const detalle = 'Offer email + order number when account lookup fails'
    linea(g, 'propuesta: detalle', detalle, 168, 230, 13.5, '#6e6e74', escribe(detalle, 13.15, 160, 0.1))
  })
  // El mensaje de la persona: llega como una caja azul clara que sube y se vuelve blanca; luego se escribe.
  R.compuesto('Mensaje', () => {
    const msg = ui.grupo('Mensaje', {
      en: 13.45,
      hasta: T1,
      cam,
      ancla: [x9(584), y9(365)],
      mov: [
        [13.45, { dy: y9(28), opacidad: 0 }, 'frena'],
        [13.6, { opacidad: 1 }],
        [13.95, { dy: 0 }],
      ],
    })
    msg.forma('caja', {
      x: x9(584),
      y: y9(365),
      ancho: a9(450),
      alto: a9(134),
      esquinas: 0.22,
      color: '#ffffff',
      borde: '#e4e2de',
      grosor: a9(1),
      colorClaves: {
        color: [
          [13.7, '#d6e8f6'],
          [13.95, '#ffffff'],
        ],
      },
      propiedades: { sombra: { color: '#00000010', suavidad: 0.02, y: 0.006 } },
    })
    // Una frase en trozos para pintar las menciones de azul con su fondo.
    const trozos = [
      ['Sounds great! Use ', 374, 325, '#1a1a1c'],
      ['@salesforce', 530, 325, '#2f7fb8', [528, 634]],
      [' for the order', 634, 325, '#1a1a1c'],
      ['lookup and send the confirmation over ', 374, 349, '#1a1a1c'],
      ['@whatsapp', 697, 349, '#2f7fb8', [694, 797]],
    ]
    let t = 13.78
    for (const [texto, izq, y, color, marca] of trozos) {
      const n = [...texto].filter((c) => c.trim()).length
      if (marca)
        msg.forma(`mención ${texto}`, {
          x: x9((marca[0] + marca[1]) / 2),
          y: y9(y),
          ancho: a9(marca[1] - marca[0]),
          alto: a9(22),
          esquinas: 0.2,
          color: '#d8eaf6',
          en: t,
          entrada: 'fade|all|forward',
          tiempoAnim: 0.1,
        })
      linea(msg, `frase: ${texto.trim()}`, texto.trimEnd(), izq, y, 17, color, escribe(texto.trimEnd(), t, 82, 0.1))
      t += n / 82
    }
    msg.forma('raya', {
      x: x9(584.5),
      y: y9(375),
      ancho: a9(421),
      alto: a9(0.8),
      color: '#e8e6e2',
    })
    for (const [nombre, cx, ancho] of [
      ['Whatsapp', 426, 106],
      ['Salesforce', 538.5, 107],
    ]) {
      msg.forma(`${nombre}: botón`, {
        x: x9(cx),
        y: y9(401.5),
        ancho: a9(ancho),
        alto: a9(31),
        esquinas: 0.3,
        color: '#ffffff',
        borde: '#dcdad6',
        grosor: a9(1),
      })
      // Iconos genéricos en vez de los logotipos de las marcas.
      msg.icono(`${nombre}: icono`, 'icon-layout-grid', {
        x: x9(cx - ancho / 2 + 16),
        y: y9(401.5),
        lado: a9(13),
        color: '#2a2a2e',
      })
      linea(msg, `${nombre}: nombre`, nombre, cx - ancho / 2 + 31, 401.5, 13.5, '#1a1a1c', { peso: 500 })
    }
  })
}
