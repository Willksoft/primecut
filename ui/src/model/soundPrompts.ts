/**
 * Qué sonidos pedir a ElevenLabs para armar la biblioteca: nombre en español y la
 * descripción en inglés, que es como mejor la entiende. [nombre, descripción, segundos].
 */
type Row = [string, string, number]

const many = (base: string, prompt: string, seconds: number, kinds: [string, string][]): Row[] =>
  kinds.map(([name, extra]) => [`${base} ${name}`, `${prompt}, ${extra}`, seconds])

export const SOUND_PACKS: { group: string; rows: Row[] }[] = [
  {
    group: 'Transiciones',
    rows: [
      ...many('Whoosh', 'clean cinematic whoosh transition', 0.8, [['suave', 'soft airy'], ['rápido', 'very fast and sharp'], ['grave', 'deep low frequency'], ['agudo', 'bright high pitched'], ['largo', 'long sweeping'], ['metálico', 'metallic shimmer'], ['mágico', 'magical sparkle tail'], ['digital', 'digital synthetic'], ['de papel', 'paper flip'], ['de tela', 'cloth swipe']]),
      ...many('Swipe', 'short UI swipe', 0.5, [['izquierda', 'panning right to left'], ['derecha', 'panning left to right'], ['arriba', 'rising pitch'], ['abajo', 'falling pitch']]),
      ...many('Subida', 'tension riser building up', 3, [['sintética', 'synth'], ['orquestal', 'orchestral strings'], ['con ruido', 'white noise'], ['reversa', 'reversed cymbal']]),
      ...many('Caída', 'downlifter impact fall', 2, [['sintética', 'synth sweep down'], ['de bajo', 'sub bass drop'], ['de cinta', 'tape stop']]),
    ],
  },
  {
    group: 'Golpes',
    rows: [
      ...many('Impacto', 'cinematic impact hit', 2, [['profundo', 'deep sub boom'], ['de tráiler', 'huge trailer braam'], ['seco', 'dry punchy'], ['metálico', 'metal clang'], ['con eco', 'long reverb tail'], ['electrónico', 'electronic']]),
      ...many('Golpe', 'single hit sound', 0.8, [['de madera', 'wooden knock'], ['de puño', 'punch'], ['de puerta', 'door slam'], ['de cristal', 'glass tap'], ['de caja', 'cardboard box thud']]),
      ...many('Explosión', 'explosion', 2.5, [['pequeña', 'small'], ['grande', 'large distant']]),
    ],
  },
  {
    group: 'Interfaz',
    rows: [
      ...many('Clic', 'user interface click', 0.5, [['suave', 'soft'], ['de ratón', 'computer mouse'], ['mecánico', 'mechanical switch'], ['digital', 'digital blip'], ['de madera', 'wooden tick']]),
      ...many('Pop', 'bubble pop UI sound', 0.5, [['agudo', 'high pitched'], ['grave', 'low'], ['doble', 'double pop']]),
      ...many('Notificación', 'app notification chime', 1, [['alegre', 'cheerful'], ['suave', 'gentle marimba'], ['de mensaje', 'incoming message'], ['de pago', 'cash register payment success'], ['de error', 'error buzz'], ['de aviso', 'warning'], ['de logro', 'achievement unlocked fanfare']]),
      ...many('Teclado', 'typing on keyboard', 3, [['mecánico', 'mechanical clicky'], ['de portátil', 'quiet laptop'], ['rápido', 'very fast'], ['de máquina antigua', 'vintage typewriter with bell']]),
    ],
  },
  {
    group: 'Divertidos',
    rows: [
      ['Boing', 'cartoon boing spring', 1],
      ['Silbato que baja', 'cartoon slide whistle down', 1.2],
      ['Silbato que sube', 'cartoon slide whistle up', 1.2],
      ['Grillo incómodo', 'awkward crickets', 3],
      ['Redoble', 'drum roll with cymbal crash', 3],
      ['Aplausos', 'small audience applause', 4],
      ['Risas', 'audience laughing', 3],
      ['Trompeta triste', 'sad trombone fail', 2],
      ['Moneda', 'retro video game coin', 0.6],
      ['Salto de videojuego', 'retro video game jump', 0.6],
      ['Subir de nivel', 'retro video game level up', 1.5],
      ['Varita mágica', 'magic wand sparkle', 1.5],
    ],
  },
  {
    group: 'Ambientes',
    rows: [
      ['Lluvia', 'steady rain ambience', 10],
      ['Tormenta', 'thunderstorm with distant thunder', 10],
      ['Mar', 'ocean waves on a beach', 10],
      ['Río', 'mountain river flowing', 10],
      ['Bosque', 'forest birds ambience', 10],
      ['Noche', 'night crickets ambience', 10],
      ['Viento', 'strong wind', 8],
      ['Fuego', 'campfire crackling', 10],
      ['Ciudad', 'busy city street traffic', 10],
      ['Cafetería', 'coffee shop chatter and cups', 10],
      ['Oficina', 'quiet office ambience', 10],
      ['Tren', 'inside a moving train', 10],
      ['Estación', 'train station announcements and crowd, no intelligible words', 10],
      ['Multitud', 'large crowd murmur', 8],
    ],
  },
  {
    group: 'Cine y tecnología',
    rows: [
      ...many('Glitch', 'digital glitch', 1, [['corto', 'short stutter'], ['de datos', 'data transmission'], ['de señal', 'tv static signal loss']]),
      ['Obturador', 'camera shutter click', 0.6],
      ['Proyector', 'old film projector running', 6],
      ['Latido', 'slow human heartbeat', 4],
      ['Reloj', 'clock ticking', 5],
      ['Escaneo', 'sci-fi scanning beam', 2],
      ['Carga', 'futuristic charging up', 2],
      ['Holograma', 'hologram appearing', 1.5],
      ['Robot', 'robot servo movement', 1.5],
      ['Dron', 'drone flying past', 4],
      ['Ambiente tenso', 'dark tense drone', 10],
    ],
  },
]

/** Más sonidos en un grupo que ya existe, o en uno nuevo. */
function add(group: string, rows: Row[]): void {
  const found = SOUND_PACKS.find((p) => p.group === group)
  if (found) found.rows.push(...rows)
  else SOUND_PACKS.push({ group, rows })
}

add('Música', [
  ['Base anuncio', 'upbeat minimal electronic background music with soft synth chords and light beat, modern tech commercial, instrumental', 23],
  ['Base palabras', 'energetic punchy electronic drum beat with bass for kinetic typography, instrumental', 9],
  ['Aparece el logo', 'bright shimmering logo reveal sound with soft impact', 2],
])

/** La plantilla «Agente». */
add('Música', [
  ['Agente base', 'dark futuristic tech product music, 100 bpm, steady deep kick drum on every beat, sub bass pulse, soft airy synth pads, minimal, instrumental, no vocals', 30],
  ['Agente intro', 'soft mysterious ambient synth swell building up with subtle digital textures, instrumental, no vocals', 4.5],
])
add('Cine y tecnología', [['Reloj a toda velocidad', 'clock hands spinning very fast with rapid mechanical ticking that slows down, clean sound design', 1.5]])

/** Lo que suena en un anuncio animado de producto: movimiento, interfaz, brillos y música. */
add('Transiciones', [
  ['Texto que entra', 'soft airy whoosh as a title slides into view with motion blur, realistic, clean modern product video sound design', 0.8],
  ['Texto que sale', 'soft quick swoosh as a title flies out of frame, realistic, clean modern product video sound design', 0.8],
  ['Zoom a través del texto', 'fast deep whoosh zooming through giant letters toward the camera, realistic, clean modern product video sound design', 1.2],
  ['Zoom de acercamiento', 'smooth camera push in whoosh into a user interface, realistic, clean modern product video sound design', 1.5],
  ['Zoom de alejamiento', 'smooth camera pull out reverse whoosh, realistic, clean modern product video sound design', 1.5],
  ['Barrido de color', 'full screen color wipe transition, thick smooth whoosh, realistic, clean modern product video sound design', 1.2],
  ['Mancha líquida', 'liquid blob morph transition, fluid wet swoosh, realistic, clean modern product video sound design', 1.5],
  ['Latigazo de cámara', 'camera whip pan whoosh, realistic, clean modern product video sound design', 0.7],
  ['Órbita de fotos', 'circular spinning airy whoosh as pictures orbit around, realistic, clean modern product video sound design', 2],
  ['Tarjetas volando', 'many photo cards flying past one after another, quick paper flicks and swishes, realistic, clean modern product video sound design', 1.5],
  ['Abanico de fotos', 'stack of glossy photos fanning out, realistic, clean modern product video sound design', 1],
  ['Desenfoque suave', 'soft dreamy blur transition with airy tail, realistic, clean modern product video sound design', 1.2],
  ['Aire largo', 'long smooth elegant air swoosh, realistic, clean modern product video sound design', 2],
  ['Succión', 'reverse suction whoosh ending abruptly, realistic, clean modern product video sound design', 1.2],
  ['Doble pasada', 'two quick consecutive swooshes passing left then right, realistic, clean modern product video sound design', 1],
  ['Elástico', 'stretchy elastic snap transition, realistic, clean modern product video sound design', 0.8],
])

add('Interfaz', [
  ['Panel que aparece', 'app panel popping open, soft rounded UI sound, realistic, clean modern product video sound design', 0.6],
  ['Panel que se cierra', 'app panel closing, soft rounded UI sound, realistic, clean modern product video sound design', 0.6],
  ['Arrastrar archivo', 'mouse cursor dragging a file across the screen, soft sliding, realistic, clean modern product video sound design', 0.8],
  ['Soltar archivo', 'file dropped into an upload box, satisfying soft thunk with tiny chime, realistic, clean modern product video sound design', 0.7],
  ['Subida completa', 'upload complete, short positive two note confirmation, realistic, clean modern product video sound design', 1],
  ['Clic con brillo', 'mouse click on a glowing button followed by a tiny sparkle, realistic, clean modern product video sound design', 0.7],
  ['Botón generar', 'pressing a big generate button, deep tactile click with magical shimmer, realistic, clean modern product video sound design', 1.2],
  ['Escribir un texto', 'soft realistic typing on a laptop keyboard, short fast sentence, realistic, clean modern product video sound design', 1.8],
  ['Escribir despacio', 'slow careful typing on a quiet keyboard, realistic, clean modern product video sound design', 2],
  ['Una tecla', 'single keyboard key press, realistic, clean modern product video sound design', 0.5],
  ['Tecla enter', 'single enter key press, slightly heavier, realistic, clean modern product video sound design', 0.5],
  ['Pasar el cursor', 'very subtle hover tick, realistic, clean modern product video sound design', 0.5],
  ['Seleccionar', 'selecting a tile in a grid, soft crisp blip, realistic, clean modern product video sound design', 0.5],
  ['Confirmar selección', 'item chosen and enlarged, soft warm confirmation, realistic, clean modern product video sound design', 0.7],
  ['Cuadrícula que se llena', 'many small tiles popping into a grid in quick succession, realistic, clean modern product video sound design', 1.5],
  ['Lista que aparece', 'five list items appearing one by one with soft ticks, realistic, clean modern product video sound design', 2],
  ['Iconos que saltan', 'three app icons popping in, playful bubbly pops, realistic, clean modern product video sound design', 1.2],
  ['Interruptor', 'toggle switch flipping on, realistic, clean modern product video sound design', 0.5],
  ['Desplazar', 'smooth scrolling through a list with fine ticks, realistic, clean modern product video sound design', 0.8],
  ['Barra de progreso', 'progress bar filling up, soft rising ticks, realistic, clean modern product video sound design', 2],
  ['Mensaje enviado', 'message sent swoosh, realistic, clean modern product video sound design', 0.8],
])

add('Brillos', [
  ['Destello', 'bright short sparkle glint, realistic, clean modern product video sound design', 1],
  ['Brillo que sube', 'rising magical shimmer, realistic, clean modern product video sound design', 1.5],
  ['Resplandor', 'warm glowing synth swell, realistic, clean modern product video sound design', 2],
  ['Generando', 'artificial intelligence processing, pulsing soft digital shimmer, realistic, clean modern product video sound design', 4],
  ['Resultado listo', 'result revealed, uplifting chime with shimmer, realistic, clean modern product video sound design', 1.5],
  ['Logo que se dibuja', 'smooth airy swirl as a logo line draws itself, realistic, clean modern product video sound design', 1.5],
  ['Logo final', 'deep warm brand logo sting with shimmer tail, realistic, clean modern product video sound design', 2.5],
  ['Polvo mágico', 'magic fairy dust trail, realistic, clean modern product video sound design', 1.5],
  ['Campana de cristal', 'single clear glass bell ping, realistic, clean modern product video sound design', 1],
  ['Revelación con golpe', 'short riser into a soft cinematic reveal hit, realistic, clean modern product video sound design', 2.5],
  ['Pulso de energía', 'soft energy pulse expanding outward, realistic, clean modern product video sound design', 1.5],
  ['Escaneo de IA', 'futuristic light scan passing over a picture, realistic, clean modern product video sound design', 2],
])

add('Golpes', [
  ['Golpe de título', 'soft punchy hit when a big title lands, realistic, clean modern product video sound design', 0.8],
  ['Boom limpio', 'clean modern sub boom, realistic, clean modern product video sound design', 1.5],
  ['Bajo corto', 'short tight bass thump, realistic, clean modern product video sound design', 0.8],
  ['Caída antes del corte', 'quick downward pitch drop before a cut, realistic, clean modern product video sound design', 1.2],
  ['Redoble corto', 'short electronic snare build up, realistic, clean modern product video sound design', 1.5],
  ['Palmada seca', 'single dry hand clap, realistic, clean modern product video sound design', 0.6],
])

add('Reales', [
  ['Abrir una lata', 'opening a cold soda can with fizz, close up realistic foley recording', 1.5],
  ['Burbujas de refresco', 'carbonated drink fizzing in a glass, close up realistic foley recording', 3],
  ['Servir una bebida', 'pouring a drink into a glass with ice, close up realistic foley recording', 3],
  ['Brindis', 'two glasses clinking, close up realistic foley recording', 1],
  ['Hielo en el vaso', 'ice cubes dropping into a glass, close up realistic foley recording', 2],
  ['Salpicadura', 'water splash, close up realistic foley recording', 1.5],
  ['Pasar página', 'turning a paper page, close up realistic foley recording', 1],
  ['Escribir a lápiz', 'pencil writing on paper, close up realistic foley recording', 2],
  ['Rasgar papel', 'tearing a sheet of paper, close up realistic foley recording', 1.2],
  ['Cremallera', 'zipping a zipper, close up realistic foley recording', 1],
  ['Llaves', 'keys jingling, close up realistic foley recording', 1.5],
  ['Monedas', 'coins dropping on a table, close up realistic foley recording', 1.5],
  ['Pasos en madera', 'footsteps on a wooden floor, close up realistic foley recording', 3],
  ['Pasos en la calle', 'footsteps on pavement, close up realistic foley recording', 3],
  ['Puerta que abre', 'door handle and door opening, close up realistic foley recording', 2],
  ['Coche que pasa', 'car passing by fast, close up realistic foley recording', 3],
  ['Motor que arranca', 'car engine starting, close up realistic foley recording', 3],
  ['Teléfono vibrando', 'smartphone vibrating on a table, close up realistic foley recording', 2],
  ['Chasquido de dedos', 'single finger snap, close up realistic foley recording', 0.5],
  ['Respiración', 'one deep calm breath, close up realistic foley recording', 3],
  ['Encender mechero', 'lighter flick and flame, close up realistic foley recording', 1],
  ['Aerosol', 'spray can hiss, close up realistic foley recording', 1.5],
])

add('Música', [
  ['Anuncio enérgico', 'driving upbeat tech advertisement music, punchy kick drum, plucky synth and warm bass, instrumental, no vocals, high quality mix', 22],
  ['Presentación de producto', 'sleek confident product showcase music, tight electronic groove, airy pads, instrumental, no vocals, high quality mix', 22],
  ['Minimal de app', 'light minimal software demo music, soft marimba plucks and gentle beat, instrumental, no vocals, high quality mix', 22],
  ['Lo-fi tranquila', 'relaxed lo-fi hip hop beat with mellow electric piano, instrumental, no vocals, high quality mix', 22],
  ['Cinemática que crece', 'inspiring cinematic build with strings, piano and big drums, instrumental, no vocals, high quality mix', 22],
  ['Corporativa optimista', 'optimistic corporate music with acoustic guitar, claps and light synth, instrumental, no vocals, high quality mix', 22],
  ['Moda electrónica', 'stylish fashion runway house music with deep bass, instrumental, no vocals, high quality mix', 22],
  ['Redes con ritmo', 'catchy modern trap pop beat for short social videos, instrumental, no vocals, high quality mix', 22],
  ['Ambiental calmada', 'calm ambient background music with soft evolving pads, instrumental, no vocals, high quality mix', 22],
  ['Alegre acústica', 'happy acoustic ukulele and whistle tune, instrumental, no vocals, high quality mix', 22],
  ['Suspense', 'tense suspense underscore with pulsing low strings, instrumental, no vocals, high quality mix', 22],
  ['Funk con groove', 'groovy funk with slap bass and rhythm guitar, instrumental, no vocals, high quality mix', 22],
  ['Rock enérgico', 'energetic rock with electric guitars and live drums, instrumental, no vocals, high quality mix', 22],
])

add('Ambientes', [
  ['Estudio silencioso', 'quiet recording studio room tone', 10],
  ['Parque', 'city park with distant children and birds', 10],
  ['Restaurante', 'busy restaurant ambience without intelligible words', 10],
  ['Playa con gaviotas', 'beach with seagulls and gentle waves', 10],
  ['Sala de servidores', 'server room humming', 10],
  ['Lluvia en la ventana', 'rain tapping on a window from indoors', 10],
])

export const SOUND_COUNT = SOUND_PACKS.reduce((sum, p) => sum + p.rows.length, 0)
