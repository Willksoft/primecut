import assert from 'node:assert/strict'
import { test } from 'node:test'
import { batteriesOf, dayBar, skyIcon, stackOf, STACK_USUAL, upNextOf, weatherOf, WEATHER_USUAL, WIDGET_KIT } from './kit-widgets.ts'
import { kitKind } from './kit.ts'
import { GRAPHICS } from './graphics.ts'

test('los widgets de iOS están en «Nuevos», con su ficha y en «Aplicaciones»', () => {
  for (const piece of WIDGET_KIT) {
    assert.equal(kitKind(piece.kind)?.group, 'Nuevos')
    const graphic = GRAPHICS.find((g) => g.kind === piece.kind)
    assert.ok(graphic, piece.kind)
    assert.equal(graphic.useGroup, 'Aplicaciones', piece.kind)
    assert.equal(piece.colors?.length, 3, piece.kind)
  }
  assert.deepEqual(kitKind('wg-weather')?.styles?.map(([id]) => id), ['mediano', 'grande', 'crece', 'pequeno'])
  assert.equal(kitKind('wg-music')?.photos, 'si')
})

test('el tiempo distingue cielo, horas y días por cuántas cifras lleva cada línea', () => {
  const usual = weatherOf(WEATHER_USUAL)
  assert.equal(usual.sky, 'Soleado')
  assert.equal(usual.range, 'Máx. 32° Mín. 24°')
  assert.equal(usual.hours.length, 6)
  assert.equal(usual.days.length, 5)
  const own = weatherOf('Lluvioso|Máx. 28° Mín. 22°|lluvia\nAhora|26°|nube\n5 p. m.|−1\nSáb|30|22|tormenta\nDom|21,5|27')
  assert.deepEqual([own.sky, own.range, own.icon], ['Lluvioso', 'Máx. 28° Mín. 22°', 'cloud-rain'])
  assert.deepEqual(own.hours, [{ label: 'Ahora', temp: 26, icon: 'cloud' }, { label: '5 p. m.', temp: -1, icon: 'sol' }])
  // La mínima y la máxima se ordenan solas.
  assert.deepEqual(own.days[0], { label: 'Sáb', low: 22, high: 30, icon: 'cloud-lightning' })
  assert.equal(own.days[1].low, 21.5)
  assert.deepEqual(weatherOf(''), { sky: '', range: '', icon: 'sol', hours: [], days: [] })
  assert.equal(skyIcon('cloud-moon'), 'cloud-moon')
})

test('las barras de los días van de la mínima a la máxima de la semana con aire a los lados', () => {
  const days = weatherOf('Sat|56|79\nSun|55|77\nTue|53|73').days
  const [from, to] = dayBar(days[0], days)
  // Como en la referencia: la de 56 a 79 empieza a un quinto y acaba cerca del final.
  assert.ok(Math.abs(from - 0.19) < 0.02 && Math.abs(to - 0.9) < 0.02, `${from} ${to}`)
  const [low] = dayBar(days[2], days)
  assert.ok(low > 0 && low < from)
  assert.deepEqual(dayBar(days[0], [days[0]]).map((v) => Math.round(v * 100) / 100), [0.1, 0.9])
})

test('próximos eventos: tres como mucho, colores propios o de la rueda y un pie con «+»', () => {
  const { events, footer } = upNextOf('Diseño|10:00\nAlmuerzo|12:30|#ff0000\nGym\nOtro|19:00\n+2 eventos más')
  assert.equal(events.length, 3)
  assert.deepEqual(events[1], { title: 'Almuerzo', time: '12:30', color: '#ff0000' })
  assert.equal(events[2].time, '')
  assert.notEqual(events[0].color, events[2].color)
  assert.equal(footer, '2 eventos más')
  assert.deepEqual(upNextOf(undefined), { events: [], footer: '' })
})

test('la pila lee un widget por bloque, con lo de fábrica donde falta', () => {
  const cards = stackOf('eventos|FRIDAY|6\nDesign review|10:00\n---\nmúsica|Song|30|#ffffff|#222222|#eeeeee\n---\nnada\n  ---  \nwg-batteries\n---\ntiempo|Cupertino|72')
  assert.deepEqual(cards.map((c) => c.kind), ['wg-upnext', 'wg-music', 'wg-batteries', 'wg-weather'])
  assert.deepEqual([cards[0].text, cards[0].value, cards[0].second], ['FRIDAY', 6, 'Design review|10:00'])
  assert.deepEqual(cards[1].colors, ['#ffffff', '#222222', '#eeeeee'])
  assert.equal(cards[1].second, kitKind('wg-music')?.second)
  assert.equal(cards[2].text, '')
  assert.equal(cards[3].value, 72)
  assert.equal(stackOf(STACK_USUAL).length, 4)
  // Una pila no va dentro de otra.
  assert.deepEqual(stackOf('wg-stack'), [])
})

test('baterías: nombre y porcentaje (entre 0 y 100), cuatro como mucho', () => {
  assert.deepEqual(batteriesOf('iPhone|82\nAirPods|140|headphones\nWatch|n\nEstuche|47\nOtro|5'), [
    { name: 'iPhone', level: 82, icon: '' },
    { name: 'AirPods', level: 100, icon: 'headphones' },
    { name: 'Watch', level: 0, icon: '' },
    { name: 'Estuche', level: 47, icon: '' },
  ])
})
