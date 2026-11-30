/**
 * Geografía de los mapas: lee los contornos (TopoJSON de Natural Earth, dominio público),
 * encuentra países y ciudades por su nombre en español o en inglés y da sus coordenadas.
 */

export interface Land {
  /** Nombre en inglés, como viene en los datos. */
  name: string
  /** Cada contorno: longitud y latitud seguidas. */
  rings: Float32Array[]
  /** Oeste, sur, este y norte de su trozo más grande. */
  box: [number, number, number, number]
}

export interface Topology {
  transform: { scale: [number, number]; translate: [number, number] }
  arcs: [number, number][][]
  objects: { countries: { geometries: { type: string; arcs: unknown; properties: { name: string } }[] } }
}

/** Los arcos vienen como diferencias en números enteros y compartidos entre vecinos. */
export function decode(topology: Topology): Land[] {
  const { scale, translate } = topology.transform
  const arcs = topology.arcs.map((arc) => {
    let x = 0
    let y = 0
    return arc.map(([dx, dy]): [number, number] => [(x += dx) * scale[0] + translate[0], (y += dy) * scale[1] + translate[1]])
  })
  const ring = (indexes: number[]): Float32Array => {
    const points: number[] = []
    for (const index of indexes) {
      // Un índice negativo es el mismo arco recorrido al revés.
      const arc = index < 0 ? [...arcs[~index]].reverse() : arcs[index]
      for (let i = points.length ? 1 : 0; i < arc.length; i++) points.push(arc[i][0], arc[i][1])
    }
    return Float32Array.from(points)
  }
  return topology.objects.countries.geometries.map((shape) => {
    const polygons = shape.type === 'Polygon' ? [shape.arcs as number[][]] : shape.type === 'MultiPolygon' ? (shape.arcs as number[][][]) : []
    const rings = polygons.flatMap((polygon) => polygon.map(ring))
    return { name: shape.properties.name, rings, box: mainBox(rings) }
  })
}

/** El marco del contorno más grande: así Francia no se encuadra con sus islas lejanas. */
function mainBox(rings: Float32Array[]): [number, number, number, number] {
  let best: [number, number, number, number] = [-180, -90, 180, 90]
  let area = -1
  for (const points of rings) {
    const box: [number, number, number, number] = [180, 90, -180, -90]
    for (let i = 0; i < points.length; i += 2) {
      box[0] = Math.min(box[0], points[i])
      box[1] = Math.min(box[1], points[i + 1])
      box[2] = Math.max(box[2], points[i])
      box[3] = Math.max(box[3], points[i + 1])
    }
    const size = (box[2] - box[0]) * (box[3] - box[1])
    if (size > area) [best, area] = [box, size]
  }
  return best
}

export const plainName = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()

/** Los países, por su código de dos letras. */
export const COUNTRY_CODES = (
  'DO US MX ES CO AR PE CL VE EC GT CU BO HN PY SV NI CR PA UY PR BR HT JM TT BS BB CA ' +
  'AF AL DE AD AO AG SA DZ AM AU AT AZ BD BH BE BZ BJ BY MM BA BW BN BG BF BI BT CV KH CM QA TD CN CY VA KM KP KR CI HR DK DM EG AE ER SK SI ' +
  'EE SZ ET PH FI FJ FR GA GM GE GH GD GR GN GQ GW GY HU IN ID IQ IR IE IS MH SB IL IT JP JO KZ KE KG KI KW LA LS LV LB LR LY LI LT LU MK MG ' +
  'MY MW MV ML MT MA MU MR FM MD MC MN ME MZ NA NR NP NE NG NO NZ OM NL PK PW PG PL PT GB CF CZ CG CD RW RO RU WS KN SM VC LC ST SN RS SC SL ' +
  'SG SY SO LK ZA SD SS SE CH SR TH TZ TJ TL TG TO TN TM TR UA UG UZ VU VN YE DJ ZM ZW GL EH TW PS NC'
).split(' ')

/** Donde los datos usan otro nombre que el inglés habitual. */
const ATLAS: Record<string, string> = {
  US: 'United States of America', DO: 'Dominican Rep.', BA: 'Bosnia and Herz.', CF: 'Central African Rep.', CD: 'Dem. Rep. Congo',
  CG: 'Congo', GQ: 'Eq. Guinea', SS: 'S. Sudan', EH: 'W. Sahara', CI: "Côte d'Ivoire", SZ: 'eSwatini', MK: 'Macedonia', CZ: 'Czechia',
  TL: 'Timor-Leste', SB: 'Solomon Is.', MH: 'Marshall Is.', MM: 'Myanmar', KN: 'St. Kitts and Nevis', AG: 'Antigua and Barb.',
  VC: 'St. Vin. and Gren.', LC: 'Saint Lucia', ST: 'São Tomé and Principe', CV: 'Cabo Verde', VA: 'Vatican', TR: 'Turkey', PS: 'Palestine',
  TT: 'Trinidad and Tobago', FM: 'Micronesia', NC: 'New Caledonia', PR: 'Puerto Rico', GL: 'Greenland', TW: 'Taiwan', BS: 'Bahamas',
}

const named = (locale: string) => {
  const names = new Intl.DisplayNames([locale], { type: 'region' })
  return (code: string) => names.of(code) ?? code
}
let spanish: ((code: string) => string) | null = null
let english: ((code: string) => string) | null = null

export const countryName = (code: string) => (spanish ??= named('es'))(code)
export const atlasName = (code: string) => ATLAS[code] ?? (english ??= named('en'))(code)

/** Otras formas de escribir algunos. */
const ALIASES: Record<string, string> = {
  'estados unidos': 'US', eeuu: 'US', usa: 'US', 'rep dominicana': 'DO', 'rep. dominicana': 'DO', rd: 'DO', holanda: 'NL',
  inglaterra: 'GB', 'reino unido': 'GB', corea: 'KR', 'corea del sur': 'KR', 'corea del norte': 'KP', rusia: 'RU', chequia: 'CZ',
  birmania: 'MM', 'costa de marfil': 'CI', turquia: 'TR', 'puerto rico': 'PR', emiratos: 'AE',
}

let codes: Map<string, string> | null = null

/** El código de un país escrito como sea. */
export function countryCode(query: string): string | undefined {
  if (!codes) {
    codes = new Map()
    for (const code of COUNTRY_CODES) for (const name of [countryName(code), atlasName(code)]) codes.set(plainName(name), code)
    for (const [name, code] of Object.entries(ALIASES)) codes.set(name, code)
  }
  return codes.get(plainName(query))
}

export function findLand(lands: Land[], query: string): Land | undefined {
  const code = countryCode(query)
  const wanted = plainName(code ? atlasName(code) : query)
  return lands.find((l) => plainName(l.name) === wanted) ?? (query.trim().length > 3 ? lands.find((l) => plainName(l.name).startsWith(wanted)) : undefined)
}

/** Ciudades habituales: latitud y longitud. */
const CITIES: Record<string, [number, number]> = Object.fromEntries(
  (
    'Santo Domingo,18.47,-69.9;Santiago de los Caballeros,19.45,-70.69;Punta Cana,18.58,-68.4;La Romana,18.43,-68.97;Puerto Plata,19.79,-70.69;' +
    'Samana,19.2,-69.33;San Pedro de Macoris,18.46,-69.31;La Vega,19.22,-70.53;Jarabacoa,19.12,-70.64;Barahona,18.21,-71.1;Higuey,18.62,-68.71;' +
    'San Francisco de Macoris,19.3,-70.25;Nueva York,40.71,-74.01;Miami,25.76,-80.19;Orlando,28.54,-81.38;Los Angeles,34.05,-118.24;' +
    'San Francisco,37.77,-122.42;Chicago,41.88,-87.63;Boston,42.36,-71.06;Washington,38.91,-77.04;Houston,29.76,-95.37;Las Vegas,36.17,-115.14;' +
    'Toronto,43.65,-79.38;Montreal,45.5,-73.57;Vancouver,49.28,-123.12;Ciudad de Mexico,19.43,-99.13;Guadalajara,20.67,-103.35;' +
    'Monterrey,25.69,-100.32;Cancun,21.16,-86.85;La Habana,23.11,-82.37;San Juan,18.47,-66.11;Kingston,17.97,-76.79;Puerto Principe,18.54,-72.34;' +
    'Guatemala,14.63,-90.51;San Salvador,13.69,-89.22;Tegucigalpa,14.07,-87.19;Managua,12.11,-86.24;San Jose,9.93,-84.08;Panama,8.98,-79.52;' +
    'Bogota,4.71,-74.07;Medellin,6.25,-75.56;Cartagena,10.39,-75.51;Cali,3.45,-76.53;Caracas,10.48,-66.9;Quito,-0.18,-78.47;Guayaquil,-2.17,-79.92;' +
    'Lima,-12.05,-77.04;Cusco,-13.53,-71.97;La Paz,-16.49,-68.12;Santiago,-33.45,-70.67;Buenos Aires,-34.6,-58.38;Cordoba,-31.42,-64.19;' +
    'Montevideo,-34.9,-56.16;Asuncion,-25.26,-57.58;Sao Paulo,-23.55,-46.63;Rio de Janeiro,-22.91,-43.17;Brasilia,-15.79,-47.88;' +
    'Madrid,40.42,-3.7;Barcelona,41.39,2.17;Valencia,39.47,-0.38;Sevilla,37.39,-5.98;Bilbao,43.26,-2.93;Malaga,36.72,-4.42;Lisboa,38.72,-9.14;' +
    'Oporto,41.16,-8.63;Paris,48.86,2.35;Londres,51.51,-0.13;Dublin,53.35,-6.26;Amsterdam,52.37,4.9;Bruselas,50.85,4.35;Berlin,52.52,13.41;' +
    'Munich,48.14,11.58;Zurich,47.37,8.54;Ginebra,46.2,6.14;Roma,41.9,12.5;Milan,45.46,9.19;Venecia,45.44,12.32;Viena,48.21,16.37;' +
    'Praga,50.08,14.44;Varsovia,52.23,21.01;Atenas,37.98,23.73;Estambul,41.01,28.98;Moscu,55.76,37.62;Estocolmo,59.33,18.07;Oslo,59.91,10.75;' +
    'Copenhague,55.68,12.57;Helsinki,60.17,24.94;El Cairo,30.04,31.24;Marrakech,31.63,-7.98;Casablanca,33.57,-7.59;Lagos,6.52,3.38;' +
    'Nairobi,-1.29,36.82;Ciudad del Cabo,-33.92,18.42;Johannesburgo,-26.2,28.05;Dubai,25.2,55.27;Doha,25.29,51.53;Tel Aviv,32.08,34.78;' +
    'Mumbai,19.08,72.88;Delhi,28.61,77.21;Bangkok,13.76,100.5;Singapur,1.35,103.82;Yakarta,-6.21,106.85;Manila,14.6,120.98;Hong Kong,22.32,114.17;' +
    'Shanghai,31.23,121.47;Pekin,39.9,116.41;Seul,37.57,126.98;Tokio,35.68,139.69;Osaka,34.69,135.5;Sidney,-33.87,151.21;Melbourne,-37.81,144.96;' +
    'Auckland,-36.85,174.76;Honolulu,21.31,-157.86;Reikiavik,64.15,-21.94;Anchorage,61.22,-149.9'
  )
    .split(';')
    .map((row) => {
      const [name, lat, lon] = row.split(',')
      return [plainName(name), [Number(lat), Number(lon)] as [number, number]]
    }),
)

export interface Spot {
  name: string
  lon: number
  lat: number
}

/**
 * Dónde cae un lugar: unas coordenadas escritas («18.47, -69.9»), una ciudad de la lista o el
 * centro de un país. `at` es lo que va detrás de la barra, por si trae las coordenadas.
 */
export function spot(name: string, at: string, lands: Land[]): Spot | null {
  for (const text of [at, name]) {
    const pair = /^\s*(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)\s*$/.exec(text)
    if (pair) {
      const [lat, lon] = [Number(pair[1]), Number(pair[2])]
      if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return { name: text === name ? '' : name, lat, lon }
    }
  }
  const city = CITIES[plainName(name)]
  if (city) return { name, lat: city[0], lon: city[1] }
  const land = findLand(lands, name)
  return land ? { name, lat: (land.box[1] + land.box[3]) / 2, lon: (land.box[0] + land.box[2]) / 2 } : null
}
