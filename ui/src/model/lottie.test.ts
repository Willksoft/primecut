import assert from 'node:assert/strict'
import { test } from 'node:test'
import { exportLottie } from './lottie-export.ts'
import { importLottie, looksLikeLottie } from './lottie-import.ts'
import { poseAt, type Keyframe } from './keyframes.ts'
import { newClip } from './timeline.ts'
import { shaped } from './shapes.ts'
import { TITLE, type Title } from './title.ts'
import type { Item } from './connected.ts'

const canvas = { width: 1920, height: 1080 }
const media = { size: () => undefined, image: () => undefined }

const item = (title: Title, extra: Partial<Item> = {}): Item => ({
  ...newClip(TITLE, 3600),
  from: 0,
  to: 2,
  muted: true,
  at: 0,
  lane: 1,
  title,
  ...extra,
})

test('ida y vuelta: posiciones, colores, tiempos y valores intermedios', () => {
  const shape = shaped('rect', 'degradado')
  const keys: Keyframe[] = [
    { at: 0, x: -0.2, y: -0.1, zoom: 1, rotate: 0, opacity: 1, curve: [0.42, 0, 0.58, 1] },
    { at: 2, x: 0.2, y: 0.12, zoom: 1.5, rotate: 30, opacity: 0.5 },
  ]
  const block = item({ ...shape, x: 0.3, y: 0.42 }, { keys })
  const text = item({ text: 'Hola\nmundo', size: 0.08, color: '#1188ff', box: false, bold: true, align: 'center', x: 0.6, y: 0.2 }, { at: 0.5, from: 0, to: 1.5 })
  const circle = item({ ...shaped('circle', 'relleno'), x: 0.8, y: 0.7, color: '#ff3355' }, { mask: { shape: 'rect', x: 0.5, y: 0.5, width: 0.5, height: 0.5, turn: 0, feather: 0, round: 0 } })
  const out = exportLottie({ clips: [], items: [block, text, circle], canvas, fps: 30, media })
  assert.deepEqual(out.problems, [])
  assert.equal(out.layers, 3)
  const back = importLottie(out.json, { aspect: 16 / 9, margin: 1 })
  assert.equal(back.items.length, 3)
  const importedText = back.items.find((entry) => entry.title?.text === 'Hola\nmundo')!
  assert.ok(Math.abs(importedText.title!.size - 0.08) < 0.002)
  assert.equal(importedText.title!.color.toLowerCase(), '#1188ff')
  assert.ok(Math.abs(importedText.at - 0.5) < 0.001)
  assert.ok(Math.abs(importedText.to - importedText.from - 1.5) < 0.01)
  const importedShape = back.items.find((entry) => entry.title?.shape?.color2)!
  assert.ok(importedShape)
  assert.equal(importedShape.title!.color.toLowerCase(), shape.color.toLowerCase())
  assert.equal(importedShape.title!.shape!.color2!.toLowerCase(), '#ff375f')
  const importedCircle = back.items.find((entry) => entry.title?.color === '#ff3355')!
  assert.ok(importedCircle.mask)
  assert.ok(importedCircle.mask!.width > 0.1 && importedCircle.mask!.points.length >= 4, JSON.stringify(importedCircle.mask))
  const original = poseAt(keys, 0.7)
  const restored = poseAt(importedShape.keys!, 0.7)
  for (const name of ['zoom', 'rotate', 'opacity'] as const)
    assert.ok(Math.abs(restored[name] - original[name]) < 0.01, `${name}: ${restored[name]} != ${original[name]}`)
  assert.ok(Math.abs(importedShape.title!.x + restored.x - (block.title!.x + original.x)) < 0.01)
  assert.ok(Math.abs(importedShape.title!.y + restored.y - (block.title!.y + original.y)) < 0.01)
})

test('las claves «mantener» salen como h = 1 y vuelven a quedarse quietas', () => {
  const keys: Keyframe[] = [0, 0.5, 1].map((at, i) => ({ at, x: [0, 0.2, -0.1][i], y: 0, zoom: 1, rotate: 0, opacity: 1 }))
  const block = item({ ...shaped('rect', 'relleno'), x: 0.5, y: 0.5 }, { keys, keyEase: 'hold' })
  const out = exportLottie({ clips: [], items: [block], canvas, fps: 30, media })
  assert.deepEqual(out.problems, [])
  const json = JSON.stringify(out.json)
  assert.ok(json.includes('"h":1'), 'las claves llevan h = 1')
  const [back] = importLottie(out.json, { aspect: 16 / 9, margin: 1 }).items
  assert.equal(back.keyEase, 'hold')
  // A mitad de un tramo sigue en el valor de la clave de antes.
  assert.ok(Math.abs(poseAt(back.keys!, 0.7, back.keyEase).x - poseAt(back.keys!, 0.5, back.keyEase).x) < 1e-6)
  assert.ok(Math.abs(poseAt(back.keys!, 0.4, back.keyEase).x - poseAt(back.keys!, 0, back.keyEase).x) < 1e-6)
})

test('lo que Lottie no lleva se enumera: video, pieza, efectos y sonido', () => {
  const piece = item({ ...shaped('rect'), graphic: { kind: 'nt-stack' } })
  const video = item({ ...shaped('rect') }, { title: undefined, mediaId: 'C:/v.mp4' })
  const sound = item({ ...shaped('rect') }, { title: undefined, mediaId: 'C:/a.mp3', lane: -1, at: 0 })
  const fx = item({ ...shaped('circle') }, { effects: [{ id: 'blur', amount: 1 }] })
  const out = exportLottie({ clips: [], items: [piece, video, sound, fx], canvas, fps: 30, media })
  assert.ok(out.problems.some((p) => /pieza/i.test(p)))
  assert.ok(out.problems.some((p) => /video|sonido/i.test(p)))
  assert.ok(out.problems.some((p) => /efectos/i.test(p)))
})

test('lee un Lottie escrito a mano como los de After Effects', () => {
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
  const json = {
    v: '5.7.4', fr: 30, ip: 0, op: 60, w: 400, h: 200, nm: 'Prueba',
    assets: [
      { id: 'comp_0', layers: [{ ty: 4, ind: 1, nm: 'Dentro', ip: 0, op: 60, ks: { p: { a: 0, k: [200, 100] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } }, shapes: [{ ty: 'gr', it: [{ ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [60, 60] } }, { ty: 'fl', c: { a: 0, k: [0, 1, 0, 1] }, o: { a: 0, k: 100 } }] }] }] },
      { id: 'image_0', w: 1, h: 1, p: `data:image/png;base64,${png}`, e: 1 },
    ],
    layers: [
      { ty: 4, ind: 1, nm: 'Rectángulo', ip: 0, op: 60, ks: { p: { a: 0, k: [200, 100] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } }, shapes: [{ ty: 'gr', it: [{ ty: 'rc', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [160, 80] }, r: { a: 0, k: 12 } }, { ty: 'fl', c: { a: 0, k: [1, 0, 0, 1] }, o: { a: 0, k: 100 } }] }] },
      { ty: 5, ind: 2, nm: 'Texto', ip: 0, op: 60, ks: { p: { a: 0, k: [200, 40] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } }, t: { d: { k: [{ s: { t: 'Hola', f: 'Inter', s: 24, fc: [0, 0, 1], j: 1, lh: 30 } }] }, a: [] } },
      { ty: 1, ind: 3, nm: 'Sólido', ip: 0, op: 60, sw: 40, sh: 20, sc: '#00ff00', ks: { p: { a: 0, k: [30, 30] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } } },
      { ty: 2, ind: 4, nm: 'Foto', ip: 0, op: 60, refId: 'image_0', ks: { p: { a: 0, k: [360, 160] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } } },
      { ty: 0, ind: 5, nm: 'Precomp', ip: 0, op: 60, refId: 'comp_0', ks: { p: { a: 0, k: [200, 100] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } } },
    ],
  }
  assert.equal(looksLikeLottie(json), true)
  const back = importLottie(json, { aspect: 16 / 9 })
  assert.ok(back.items.length >= 5)
  assert.equal(back.images.length, 1)
  assert.ok(back.items.some((entry) => entry.title?.text === 'Hola'))
  assert.ok(back.items.some((entry) => entry.title?.shape?.kind === 'free'))
  assert.ok(back.items.some((entry) => entry.inner))
  assert.ok(back.items.some((entry) => entry.title?.shape?.photo === 'lottie-img:0'))
  assert.ok(Math.abs(back.duration - 2) < 0.01)
})

test('los muelles y rebotes se muestrean dentro de una tolerancia medida', () => {
  const keys: Keyframe[] = [
    { at: 0, x: -0.3, y: 0, zoom: 1, rotate: 0, opacity: 1 },
    { at: 1, x: 0.3, y: 0.1, zoom: 1.2, rotate: 10, opacity: 1 },
  ]
  const block = item({ ...shaped('circle'), x: 0.5, y: 0.5 }, { keys, keyEase: 'bounce', to: 1 })
  const out = exportLottie({ clips: [], items: [block], canvas, fps: 30, media })
  const layer = out.json.layers[0]
  const p = layer.ks!.p as { k: { t: number; s: number[] }[] }
  let worst = 0
  for (let frame = 0; frame <= 30; frame++) {
    const time = frame / 30
    const original = poseAt(keys, time, 'bounce')
    const before = p.k.filter((key) => key.t <= frame)
    const after = p.k.find((key) => key.t >= frame)!
    const a = before.at(-1)!
    const t = before.length && after !== a ? (frame - a.t) / (after.t - a.t || 1) : 0
    const x = (a.s[0] + (after.s[0] - a.s[0]) * t) / canvas.width - 0.5
    worst = Math.max(worst, Math.abs(x - original.x))
  }
  assert.ok(worst < 0.02, `error ${worst}`)
  assert.ok(p.k.length > 10)
})

interface PathJson {
  c?: boolean
  v: number[][]
  i: number[][]
  o: number[][]
}

interface ShapeItemJson {
  ty: string
  ks?: { k: PathJson }
  s?: { k: number[] }
  e?: { k: number[] }
}

const groupItems = (layer: { shapes?: unknown[] }): ShapeItemJson[] => {
  const group = layer.shapes?.[0] as { it?: ShapeItemJson[] } | undefined
  return group?.it ?? []
}

const near = (a: number, b: number, tolerance = 1e-3) => Math.abs(a - b) < tolerance

test('el degradado conserva el ángulo: 0 va de izquierda a derecha, 45 en diagonal y radial aparte', () => {
  const base = shaped('rect', 'relleno')
  for (const [paint, angle] of [['angulo', 0], ['angulo', 45]] as const) {
    const title = { ...base, shape: { ...base.shape!, color2: '#22d3ee', paint, angle } }
    const out = exportLottie({ clips: [], items: [item(title)], canvas, fps: 30, media })
    const gradient = groupItems(out.json.layers[0]).find((entry) => entry.ty === 'gf')!
    const [sx, sy] = gradient.s!.k
    const [ex, ey] = gradient.e!.k
    const expected = (angle * Math.PI) / 180
    assert.ok(near(Math.atan2(ey - sy, ex - sx), expected, 0.01), `exportado a ${angle}°`)
    const back = importLottie(out.json, { aspect: 16 / 9, margin: 1 })
    const shape = back.items[0].title!.shape!
    assert.equal(shape.paint, 'angulo')
    assert.ok(near((shape.angle ?? 0) % 360, angle, 0.05), `importado a ${angle}°: ${shape.angle}`)
  }

  const radial = { ...base, shape: { ...base.shape!, color2: '#22d3ee', paint: 'radial' } }
  const out = exportLottie({ clips: [], items: [item(radial)], canvas, fps: 30, media })
  assert.equal(groupItems(out.json.layers[0]).find((entry) => entry.ty === 'gf')!.ty, 'gf')
  const json = out.json.layers[0].shapes![0] as { it: { ty: string; t?: number }[] }
  assert.equal(json.it.find((entry) => entry.ty === 'gf')!.t, 2)
  const back = importLottie(out.json, { aspect: 16 / 9, margin: 1 })
  assert.equal(back.items[0].title!.shape!.paint, 'radial')
})

test('las esquinas redondeadas son círculos iguales, también después de la vuelta', () => {
  const base = shaped('rect', 'relleno')
  const title = { ...base, shape: { ...base.shape!, width: 0.62, height: 0.34, corner: 0.2 } }
  const out = exportLottie({ clips: [], items: [item(title)], canvas, fps: 30, media })
  const path = groupItems(out.json.layers[0]).find((entry) => entry.ty === 'sh')!.ks!.k
  const radius = (0.2 * Math.min(0.62 * canvas.height, 0.34 * canvas.height)) / 2
  const check = (points: number[][]) => {
    const xs = points.map((p) => p[0])
    const ys = points.map((p) => p[1])
    const [left, right] = [Math.min(...xs), Math.max(...xs)]
    const [top, bottom] = [Math.min(...ys), Math.max(...ys)]
    const quad = [points[0], points[1], points[2], points[3]]
    assert.ok(near(quad[0][0] - left, radius, 0.6), 'radio de la esquina de arriba a la izquierda')
    assert.ok(near(right - quad[1][0], radius, 0.6), 'radio de la esquina de arriba a la derecha')
    assert.ok(near(quad[2][1] - top, radius, 0.6), 'radio vertical de la derecha')
    assert.ok(near(bottom - quad[3][1], radius, 0.6), 'radio de abajo a la derecha')
  }
  check(path.v)
  assert.equal(path.c, true)
  // Las cuatro esquinas llevan curva: con dos sin tiradores salían cortadas en diagonal.
  const curved = (out: number[][], into: number[][]) => {
    for (const from of [7, 1, 3, 5]) {
      const to = (from + 1) % 8
      assert.ok(Math.hypot(out[from][0], out[from][1]) > 1e-3, `sale curva del vértice ${from}`)
      assert.ok(Math.hypot(into[to][0], into[to][1]) > 1e-3, `entra curva en el vértice ${to}`)
    }
  }
  curved(path.o, path.i)
  const back = importLottie(out.json, { aspect: 16 / 9, margin: 1 })
  const imported = back.items[0].title!.shape!
  const boxW = imported.width! * canvas.height
  const boxH = imported.height! * canvas.height
  check(imported.points!.map(([x, y]) => [x * boxW, y * boxH]))
  curved(imported.handles!.map((h) => [h![2], h![3]]), imported.handles!.map((h) => [h![0], h![1]]))

  // Un rectángulo «rc» de otro programa: el redondeo también en las cuatro.
  const outside = { ...out.json, layers: [{ ...out.json.layers[0], shapes: [{ ty: 'gr', it: [{ ty: 'rc', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [400, 200] }, r: { a: 0, k: 40 } }, { ty: 'fl', c: { a: 0, k: [1, 0, 0, 1] }, o: { a: 0, k: 100 } }] }] }] }
  const rc = importLottie(outside, { aspect: 16 / 9, margin: 1 }).items[0].title!.shape!
  curved(rc.handles!.map((h) => [h![2], h![3]]), rc.handles!.map((h) => [h![0], h![1]]))
})

test('la estrella y el polígono van con lados rectos; la forma libre suavizada sigue suave', () => {
  const base = shaped('rect', 'relleno')
  const star = { ...base, shape: { kind: 'star', width: 0.2, height: 0.2 } }
  const out = exportLottie({ clips: [], items: [item(star)], canvas, fps: 30, media })
  const starPath = groupItems(out.json.layers[0]).find((entry) => entry.ty === 'sh')!.ks!.k
  for (const handle of [...starPath.i, ...starPath.o]) assert.ok(Math.hypot(handle[0], handle[1]) < 1e-6, 'la estrella no lleva curvas')
  const backStar = importLottie(out.json, { aspect: 16 / 9, margin: 1 })
  for (const handle of backStar.items[0].title!.shape!.handles!) assert.ok(handle?.every((value) => Math.abs(value) < 1e-6), 'la estrella importada tampoco')

  const free = shaped('free', 'relleno')
  const smooth = exportLottie({ clips: [], items: [item(free)], canvas, fps: 30, media })
  const freePath = groupItems(smooth.json.layers[0]).find((entry) => entry.ty === 'sh')!.ks!.k
  assert.ok([...freePath.i, ...freePath.o].some((handle) => Math.hypot(handle[0], handle[1]) > 0.01), 'la figura libre conserva sus curvas')
})

test('el texto conserva peso, cursiva, alineación y la fuente declarada en fonts.list', () => {
  const bold = item({ text: 'Negrita', size: 0.1, color: '#ffffff', box: false, bold: true, italic: true, align: 'left', x: 0.35, y: 0.3 }, { at: 0.5 })
  const center = item({ text: 'Centro', size: 0.08, color: '#ffffff', box: false, bold: false, align: 'center', x: 0.5, y: 0.7 })
  const out = exportLottie({ clips: [], items: [bold, center], canvas, fps: 30, media })
  assert.equal(out.json.fonts!.list!.length, 2)
  const font = out.json.fonts!.list!.find((entry) => /Bold/.test(entry.fStyle ?? ''))!
  assert.match(font.fStyle!, /Bold/)
  assert.match(font.fStyle!, /Italic/)
  const boldLayer = out.json.layers.find((layer) => layer.nm === 'Negrita')!
  const document = (boldLayer.t as { d: { k: { s: { f?: string } }[] } }).d.k[0].s
  assert.equal(document.f, font.fName)
  const back = importLottie(out.json, { aspect: 16 / 9, margin: 1 })
  const importedBold = back.items.find((entry) => entry.title?.text === 'Negrita')!.title!
  assert.equal(importedBold.bold, true)
  assert.equal(importedBold.italic, true)
  assert.equal(importedBold.align, 'left')
  const importedCenter = back.items.find((entry) => entry.title?.text === 'Centro')!.title!
  assert.equal(importedCenter.bold, false)
  assert.equal(importedCenter.align, 'center')
})

test('las claves de una capa que empieza tarde son relativas a la capa, no a la composición', () => {
  const keys: Keyframe[] = [
    { at: 0, x: 0, y: 0, zoom: 0.2, rotate: 0, opacity: 1, curve: [0.42, 0, 0.58, 1] },
    { at: 1, x: 0.1, y: -0.04, zoom: 1, rotate: 45, opacity: 1 },
  ]
  const late = item({ ...shaped('circle'), x: 0.75, y: 0.4 }, { at: 0.3, from: 0, to: 2.7, keys })
  const out = exportLottie({ clips: [], items: [late], canvas, fps: 30, media })
  const layer = out.json.layers[0]
  assert.ok(near(layer.ip!, 9, 1e-6))
  const position = layer.ks!.p as { k: { t: number }[] }
  assert.ok(near(position.k[0].t, 9, 1e-6))
  assert.ok(near(position.k[1].t, 39, 1e-6))
  const back = importLottie(out.json, { aspect: 16 / 9, margin: 1 })
  const restored = back.items[0]
  assert.ok(near(restored.at, 0.3, 1e-3))
  assert.ok(near(restored.keys![0].at, 0, 1e-3), `primera clave: ${restored.keys![0].at}`)
  assert.ok(near(restored.keys![1].at, 1, 1e-3), `segunda clave: ${restored.keys![1].at}`)
  const original = poseAt(keys, 0.5)
  const round = poseAt(restored.keys!, 0.5)
  for (const name of ['zoom', 'rotate', 'opacity'] as const) assert.ok(near(round[name], original[name], 0.01), `${name}: ${round[name]} != ${original[name]}`)
})

test('los avisos no inventan formas y el desenfoque solo avisa cuando se mueve algo', () => {
  const base = shaped('rect', 'relleno')
  const out = exportLottie({ clips: [], items: [item(base)], canvas, fps: 30, media })
  const back = importLottie(out.json, { aspect: 16 / 9, margin: 1 })
  assert.ok(!back.warnings.some((warning) => /«tr»/.test(warning)), JSON.stringify(back.warnings))

  const icon = shaped('rect', 'relleno')
  const still = item({ ...icon, shape: { kind: 'star', width: 0.2, height: 0.2 } }, { motionBlur: true })
  const quiet = exportLottie({ clips: [], items: [still], canvas, fps: 30, media })
  assert.ok(!quiet.problems.some((problem) => /desenfoque/i.test(problem)))

  const moving = item({ ...icon, shape: { kind: 'circle', width: 0.2, height: 0.2 } }, {
    motionBlur: true,
    keys: [{ at: 0, x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 }, { at: 1, x: 0.2, y: 0, zoom: 1, rotate: 0, opacity: 1 }],
  })
  const blurred = exportLottie({ clips: [], items: [moving], canvas, fps: 30, media })
  const warning = blurred.problems.find((problem) => /desenfoque/i.test(problem))
  assert.ok(warning)
  assert.match(warning!, /Círculo/)
  assert.ok(!/«Capa»/.test(warning!))
})
