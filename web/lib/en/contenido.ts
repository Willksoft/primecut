/** English site copy. Same exports and types as lib/contenido.ts. */
import type { Funcion } from '../contenido'

export const funciones: Funcion[] = [
  {
    slug: 'editor-de-video',
    nombre: 'Fast cutting',
    titulo: 'Cut in seconds',
    resumen:
      'Magnetic timeline: delete a clip and the gap closes itself. Split, trim to the cursor, and remove silences in one go, all from the keyboard.',
    seoTitulo: 'Video editor for Windows with a magnetic timeline',
    seoDescripcion:
      'Cut videos fast on Windows: magnetic timeline, 64 video and 64 audio tracks, silence removal, multicam, and export without re-encoding.',
    claves: ['video editor for Windows', 'cut video', 'remove silences', 'magnetic timeline', 'multicam'],
    alt: 'Prime Cut Pro timeline with clips on several tracks and the playhead.',
    oscura: true,
    puntos: ['64 video and 64 audio tracks', 'Multicam synced by sound', 'Exports without re-encoding when the footage allows it'],
    apartados: [
      {
        titulo: 'Shortcuts to keep your hands on the keyboard',
        texto:
          'S splits at the cursor, Q and W trim to the cursor, Del deletes and closes the gap, X removes silences. You can change every key in Settings.',
      },
      {
        titulo: 'Track magnet',
        texto:
          'With the magnet on, deleting closes the gap. With it off, the space stays empty and you place clips wherever you like. Snap pulls what you drag to the cuts.',
      },
      {
        titulo: 'Real editing',
        texto:
          'Markers, groups, compound clips, split screen, and multicam that aligns itself by sound. With two or more cameras, the 1, 2… keys choose which one you see.',
      },
      {
        titulo: 'Your originals stay untouched',
        texto:
          'Editing is non-destructive: your videos are never modified. Previews and waveforms are cached, so reopening a project is instant.',
      },
    ],
  },
  {
    slug: 'motion-graphics',
    nombre: 'Motion graphics',
    titulo: 'Motion graphics without knowing animation',
    resumen:
      'Buttons, notifications, messages, carousels, maps, data, and wipes. Pick a piece, change the text, colors, photos, and your logo, and it\'s in the video.',
    seoTitulo: 'Motion graphics ready for your videos, no After Effects',
    seoDescripcion:
      '940 animated pieces and 59 templates to customize with your text, colors, photos, and logo. Import and export Lottie and SVG. Make animated ads on Windows without knowing animation.',
    claves: ['motion graphics', 'animated video templates', 'animated ad', 'video animations', 'no After Effects', 'Lottie', 'import SVG'],
    alt: 'Graphics catalog with animated buttons: glowing pill, gradient border, nebula, and more.',
    oscura: true,
    puntos: ['940 pieces, many with their own sound', 'Import and export Lottie, and import SVG', 'Select several layers and align them'],
    apartados: [
      {
        titulo: 'Each design, once',
        texto:
          'The catalog has no copies: color, background, and finish are settings of the piece. You change the text, colors, photos with their framing, your logo, and the font from the panel.',
      },
      {
        titulo: 'Animate without keyframes',
        texto:
          'Ins, outs, and motion while it lasts. When you want more control, any property has its keyframes and curve, with curved paths and motion blur.',
      },
      {
        titulo: 'Materials and light',
        texto:
          'Metal, glass, liquid glass, iridescent, and light edge on text and shapes, all animatable. Glow, shadow, and blur per layer.',
      },
      {
        titulo: 'Lottie and SVG',
        texto:
          'Drag in a .json, .lottie, or .svg and it arrives as layers you can change. Your layers also save as Lottie, and you\'re warned first about anything Lottie can\'t carry.',
      },
      {
        titulo: 'App screens',
        texto:
          'With "Theme and interface" you build an app screen from components and six themes, then add click, tap, type, or scroll gestures, with keyframes you can tweak.',
      },
      {
        titulo: 'Several layers at once',
        texto:
          'Select several with Shift or a selection box and move them together. "Align and distribute" aligns them by an edge or the center, spaces them evenly, or arranges them in a row, column, or grid.',
      },
      {
        titulo: 'Fonts for everything',
        texto:
          'The app\'s fonts, your Windows fonts, and about 2,100 free ones, with search and favorites. Import your .ttf or .otf files and they travel inside the project. The ones templates use come first.',
      },
    ],
  },
  {
    slug: 'plantillas',
    nombre: 'Templates',
    titulo: '59 templates you open and change',
    resumen:
      'Ads, reels, app launches, real estate, and promos in 16:9, 9:16, and 4:5. Open one and all its pieces land on the timeline, ready for new text, colors, photos, and duration.',
    seoTitulo: 'Editable layered video templates, free for Windows',
    seoDescripcion:
      '59 video templates in Prime Cut Pro: ads, reels, launches, and promos in 16:9, 9:16, and 4:5. They open in layers on the timeline so you can change text, colors, photos, and duration.',
    claves: ['video templates', 'editable templates', 'reel templates', 'ad template', 'layered templates', 'social media video'],
    alt: 'Prime Cut Pro templates panel with cards such as "Attention", "Let the work flow", and "Real estate reel", showing their format, duration, and pieces.',
    oscura: true,
    puntos: ['59 templates in 16:9, 9:16, and 4:5', 'Each one opens in layers on the timeline', 'Save your edit as your own template'],
    apartados: [
      {
        titulo: 'See them in motion',
        texto:
          'In the Templates module and on the home screen, each card moves when you hover over it and shows its format, its duration, and how many pieces it has.',
      },
      {
        titulo: 'Everything in layers',
        texto:
          'Open one and all its pieces land on the timeline: text, shapes, photos, animated pieces, and sound, each with its own name and keyframes.',
      },
      {
        titulo: 'It won\'t overwrite your work',
        texto: 'If what you have open already has content, the template opens in a new project.',
      },
      {
        titulo: 'For every network',
        texto:
          'Vertical reels with keyword subtitles, widescreen ads for apps and services, real estate tours, and promos with music, in 16:9, 9:16, and 4:5.',
      },
      {
        titulo: 'Your own template',
        texto: 'When you like an edit, "Save this edit" adds it to your templates so you can start the next one from there.',
      },
      {
        titulo: 'Individual pieces',
        texto: 'The backgrounds, interface parts, text, finishes, and motions from each template are also available on their own under "From templates", to use in your videos.',
      },
    ],
  },
  {
    slug: 'animacion-3d',
    nombre: '3D and cameras',
    titulo: '3D, cameras, and keyframes',
    resumen:
      'Every layer has depth and 3D rotation. Add a camera with its lens, move it with a ready-made motion, and animate any property with its curve, like in After Effects.',
    seoTitulo: '3D animation, cameras, and keyframes in a free editor',
    seoDescripcion:
      'Prime Cut Pro animates in 3D: depth on every layer, 32 cameras with 24 to 135 mm lenses, dolly, orbit, and crane moves, depth of field, keyframes with curves, and text animators.',
    claves: ['3D animation', '3D camera', 'keyframes', 'text animators', 'After Effects alternative', 'depth of field'],
    alt: 'Prime Cut Pro Cameras module with cards for camera types and lenses, next to the viewer showing a sphere in a bright scene.',
    oscura: true,
    puntos: ['32 cameras: types, lenses, moves, and focus', 'Depth, tilt, and 3D rotation on every layer', '1,610 animations and text animators'],
    apartados: [
      {
        titulo: 'Real 3D',
        texto:
          'Every layer has depth (Z axis), tilt, and 3D rotation, with their keyframes and curves. It looks the same in the viewer as on export.',
      },
      {
        titulo: 'Cameras',
        texto:
          'One-node cameras, which look wherever you point them, or two-node cameras, which always look at a point. Lenses from 24 to 135 mm change perspective and depth of field: portrait, soft background, macro, or everything sharp.',
      },
      {
        titulo: 'Ready-made moves',
        texto:
          'Dolly, tracking, orbit, crane, vertigo, handheld, rack focus, and pan, with keyframes you can tweak. Drag them to the timeline or apply them with a click.',
      },
      {
        titulo: 'Camera views',
        texto:
          'See the scene through the active camera or from the front, back, sides, or top, or rotate it with the mouse, with a diagram of the 3D layers. It only changes how you see it.',
      },
      {
        titulo: 'Any property, with its curve',
        texto:
          'Position, scale, rotation, opacity, anchor, and tilt; corners and edges of shapes; size and spacing of text. Curved paths with handles on the viewer and motion blur.',
      },
      {
        titulo: 'Text animators',
        texto:
          'Move, rotate, stretch, space, tint, or blur by letter, word, or line, tied to the entrance, the exit, or looping, like in After Effects.',
      },
      {
        titulo: 'Pen and shapes',
        texto:
          'Draw with points and handles on the viewer and morph one shape into another. Strokes that draw themselves, repeaters in a row, fan, or spiral, and distortions.',
      },
      {
        titulo: 'Linked layers',
        texto:
          'One layer follows another (it moves, scales, and rotates with it) or is cropped by a shape or text. Animated masks and glass that blurs what\'s behind it.',
      },
    ],
  },
  {
    slug: 'subtitulos-automaticos',
    nombre: 'Subtitles',
    titulo: 'Subtitles that come from your voice',
    resumen:
      'Prime Cut listens to the video and writes the subtitles. Cut the video by deleting sentences from the text, add a narrator, or import your .srt file.',
    seoTitulo: 'Automatic subtitles from your voice, no internet',
    seoDescripcion:
      'Generate automatic subtitles from speech on your computer, with no internet after the first download. 34 subtitle styles and 617 captions, .srt, narrator, and cutting by text.',
    claves: ['automatic subtitles', 'transcribe video', 'srt file', 'cut by text', 'narrator'],
    alt: 'Video of a woman on the phone with a subtitle that highlights the word being spoken.',
    puntos: ['34 subtitle styles and 617 animated captions', 'Music that lowers itself when someone speaks', 'Voiceover, noise reduction, and equalizer'],
    apartados: [
      {
        titulo: 'On your computer',
        texto:
          'The speech model downloads once (148 MB) and then works offline. Always check the result, especially with noise or background music.',
      },
      {
        titulo: 'Cut by text',
        texto: 'Delete a sentence from the transcript and it disappears from the video. That\'s how you clean up an interview or a course in minutes.',
      },
      {
        titulo: 'Styled text',
        texto: '34 subtitle styles, 617 word-by-word captions and thousands of fonts. Subtitles save and import as .srt.',
      },
      {
        titulo: 'Clean sound',
        texto: 'Fades, music that ducks under the voice, voiceover, narrator, noise reduction, and equalizer.',
      },
    ],
  },
  {
    slug: 'color-y-efectos',
    nombre: 'Color and effects',
    titulo: 'Color, effects, and transitions',
    resumen:
      'Apply a LUT or a look in one click, remove the green background with chroma key, and animate masks. On a clip, the effect is only for that clip; in a gap, it affects everything below.',
    seoTitulo: 'LUTs, chroma key, masks, and transitions for your videos',
    seoDescripcion:
      'Color correction, LUTs, chroma key, masks, perspective, stabilization, and over a hundred transitions in a free video editor for Windows.',
    claves: ['LUTs', 'green screen chroma key', 'video transitions', 'color correction', 'video masks'],
    alt: 'Mountain road with the black-and-white Noir look.',
    puntos: ['LUTs, curves, and blending', 'Chroma key, masks, and perspective', 'Stabilization and auto reframe'],
    apartados: [
      {
        titulo: 'Color',
        texto:
          'Exposure, contrast, saturation, and temperature in the right-hand panel. HDR videos are converted to standard colors automatically.',
      },
      {
        titulo: 'Effects and transitions',
        texto:
          'Still and moving effects, transitions, and adjustment layers. An effect in a gap acts on everything below it.',
      },
      {
        titulo: 'Chroma key and masks',
        texto: 'Remove a green screen, crop with an animated mask, or put one clip in perspective over another.',
      },
      {
        titulo: 'Tracking and reframe',
        texto: 'Layers that follow another, auto reframe to go from horizontal to vertical, and stabilization.',
      },
    ],
  },
  {
    slug: 'quitar-fondo',
    nombre: 'Remove background',
    titulo: 'Remove the background without a green screen',
    resumen:
      'Separate a person from the background on your computer, with no internet or GPU, and put text behind them. With tracking, a label sticks to whatever moves.',
    seoTitulo: 'Remove a video background without a green screen, on Windows',
    seoDescripcion:
      'Remove a video background without chroma key, internet, or a GPU, with smooth hair and hands. Put text behind the person and make a label follow whatever moves.',
    claves: ['remove video background', 'delete video background', 'text behind a person', 'motion tracking', 'chroma key'],
    alt: 'Three frames of the same shot: the original, the person with the background removed and the word "Hogar" behind them, and a label that follows them.',
    oscura: true,
    puntos: ['No green screen, no internet, no GPU', 'Text, shapes, and photos behind the person', 'Tracking: a label stuck to whatever moves'],
    apartados: [
      {
        titulo: 'No green screen',
        texto:
          'It separates a person from the background, keeping hair, hands, and fine fabrics with soft transparency that stays stable from frame to frame. It analyzes once, in the background (a few minutes for a 40 s video), and then you remove and restore the background instantly.',
      },
      {
        titulo: 'Behind the person',
        texto:
          'Text, a shape, a piece, a photo, or a video can go "Behind" the person: the word passes behind them, even with several layers and with the video\'s motion and keyframes.',
      },
      {
        titulo: 'Edges, your way',
        texto: 'Shrink or expand the edge, soften it, feather it, and remove color fringing. What you see in the viewer is what gets exported.',
      },
      {
        titulo: 'Tracking',
        texto:
          'In the Animate tab of a text, sticker, or image, put the box over something in the video and it follows it frame by frame, even as it gets closer. It works best when the target has its own detail and isn\'t covered.',
      },
      {
        titulo: 'Chroma key, if you have one',
        texto: 'With a green or blue background, the color is detected automatically and you adjust tolerance, edge, and spill.',
      },
      {
        titulo: 'What it doesn\'t do',
        texto:
          'It\'s a portrait model, built for people: it hasn\'t been tested with objects, animals, or groups, and it doesn\'t replace a well-shot chroma key.',
      },
    ],
  },
  {
    slug: 'agentes-de-ia',
    nombre: 'AI agents',
    titulo: 'Just ask for it',
    resumen:
      'Open the Agent screen, type the video you want, and the AI builds it with layers, text, and sound while you watch it progress. It also works with Claude Code, Codex, Gemini, Cursor, and other agents.',
    seoTitulo: 'Make videos with AI: type what you want and it builds itself',
    seoDescripcion:
      'Agent screen in Prime Cut Pro: describe the video and the AI builds it in layers, reviews it, and hands it over. Use your Anthropic, OpenAI, Google, and other keys, or a model on your computer. Everything undoes with Ctrl+Z.',
    claves: ['make video with AI', 'AI agents', 'MCP', 'AI video editor', 'recreate video', 'Claude Code', 'Cursor', 'Codex', 'Gemini CLI'],
    alt: 'Prime Cut Pro Agent screen at work: the log of what it does, the frames it checks, the preview, and the timeline of the video it builds.',
    oscura: true,
    puntos: ['Agent screen with your own key', 'Recreate a reference video in layers', 'Works with Claude Code, Codex, Gemini, Cursor, VS Code, Windsurf, Antigravity, and OpenCode', 'Everything undoes with Ctrl+Z'],
    apartados: [
      {
        titulo: 'Your model, your key',
        texto:
          'Choose Anthropic, OpenAI, Google, DeepSeek, OpenRouter, Groq, Mistral, xAI, or OpenCode and paste your key: it\'s stored encrypted on your computer. From the console, a model running on your own computer also works, such as Ollama or LM Studio.',
      },
      {
        titulo: 'Recreate a video',
        texto:
          'Add a reference video and your logo, photos, or music. The agent rebuilds it in layers you can change, then checks the frames and compares them with the original before calling it done.',
      },
      {
        titulo: 'It looks and reviews',
        texto:
          'It only calls the job done if, after the last change, it checked the frames and passed the project review. If you write to it while it works, it arrives as a correction; if you stop it, it hands over what it has so far.',
      },
      {
        titulo: 'Only what\'s allowed',
        texto:
          'It works in its own folder, downloads nothing from the internet, runs no system commands, and only uses Prime Cut Pro\'s tools. Your key is stored encrypted and only used to talk to the model you choose.',
      },
      {
        titulo: 'Layered projects',
        texto: 'The agent creates named shapes, text, photos, and keyframes, just as if you had done it yourself. Then you tweak it by hand in the editor.',
      },
      {
        titulo: 'Your project stays safe',
        texto:
          'A new video never touches the one you have open. On your project, the agent works on a copy and its changes come in as a single step when it finishes: "Undo agent changes" or Ctrl+Z.',
      },
      {
        titulo: 'Other programs',
        texto:
          'Claude Code, Codex, Gemini, Cursor, and the rest connect through the MCP server or the console that comes with Prime Cut Pro. Turn them on and off from the other programs button. They can search the internet for fonts, photos, and references, and the MCP server and its guide are also in English (PRIMECUT_IDIOMA=en).',
      },
    ],
  },
  {
    slug: 'exportar-video',
    nombre: 'Export',
    titulo: 'Export for every network',
    resumen:
      'Choose YouTube, Reels and TikTok, square, or audio only. The project format switches between 16:9, 9:16, 1:1, and 4:5 without redoing anything.',
    seoTitulo: 'Export video for YouTube, Reels, and TikTok up to 4K',
    seoDescripcion:
      'Export to MP4, MOV, MKV, WebM, or GIF with H.264, HEVC, AV1, or ProRes, up to 4K at 60 fps. Presets for YouTube, Reels, and TikTok, transparent background, and Lottie.',
    claves: ['export 4K video', 'video for Reels', 'video for TikTok', 'export without re-encoding', 'transparent background video', 'export Lottie'],
    alt: 'Export window with presets for YouTube 1080p, Reels and TikTok, square, audio only, ProRes, WebM, and PNG with alpha.',
    oscura: true,
    puntos: ['From 720p to 4K and 24 to 60 frames per second', 'Transparent background in ProRes, WebM, or PNG', 'Export queue that keeps going after you close'],
    apartados: [
      {
        titulo: 'Three ways',
        texto:
          'Without re-encoding copies the video and only re-encodes the edges of each cut. Instant doesn\'t re-encode anything. Re-encode supports any format and mix.',
      },
      {
        titulo: 'Every format',
        texto: 'MP4 (H.264, HEVC, AV1), MOV (H.264, HEVC, ProRes, DNxHR), MKV, WebM, AVI, MXF, and GIF. Audio in MP3, M4A, WAV, FLAC, and Opus.',
      },
      {
        titulo: 'Chapters and ranges',
        texto:
          'Export just the range marked with I and O. Markers save as chapters and the list is copied for your YouTube description. If the name already exists, the new file is numbered.',
      },
      {
        titulo: 'Transparent background',
        texto:
          'Check "Transparent background" and every text, shape, and piece keeps its alpha, with soft edges and no black halo. It comes out as ProRes 4444, WebM, or a folder of PNGs. "Save as Lottie…" exports your layers for the web or an app.',
      },
    ],
  },
]

export const porSlug = (slug: string) => funciones.find((f) => f.slug === slug)

export const pasos = [
  { titulo: 'Install', texto: 'Download the installer and open it. It doesn\'t ask for administrator permissions and creates shortcuts in Start and on the desktop.' },
  { titulo: 'Import or pick a template', texto: 'Drag in your videos, photos, and music, open one of the 59 templates and change the text, or ask the agent.' },
  { titulo: 'Export', texto: 'Press Ctrl+E, choose the network, and save the video to your computer.' },
]

export const preguntas = [
  { p: 'Is it really free?', r: 'Yes. Download the installer and use every feature, with no account or subscription.' },
  { p: 'Is the app in English?', r: 'Not yet. Prime Cut Pro’s interface is in Spanish for now. This website is in English and Spanish.' },
  {
    p: 'Are my videos uploaded anywhere?',
    r: 'No. Everything happens on your computer: no account, no cloud, and no telemetry. Projects are saved in Documents\\Prime Cut Pro.',
  },
  { p: 'Does it work on Mac or on a phone?', r: 'On Mac and Linux, yes, in testing: they are on the download page (Mac with Apple Silicon or Intel; Linux as an AppImage or .deb). Where it is tested is 64-bit Windows 10 and 11. Not on phones.' },
  {
    p: 'What is FFmpeg and which installer should I choose?',
    r: 'FFmpeg is the program that reads and writes videos. If you don\'t know whether you have it, choose the installer with FFmpeg: it\'s built in and you don\'t have to install anything else.',
  },
  {
    p: 'Do I need to know editing or animation?',
    r: 'No. You can start from a template and change the text, colors, photos, and logo, or ask the agent for the video. The in-app help has step-by-step guides with search.',
  },
  {
    p: 'How do the AI agents work?',
    r: 'Click "Agent" at the top and type the video you want: the AI builds it in layers, checks the frames, reviews it, and hands it over to open in the editor. On your project, its changes come in as a single step you can undo with Ctrl+Z. You can also connect Claude Code, Codex, Gemini, Cursor, VS Code, Windsurf, Antigravity, OpenCode, or Claude Desktop from the other programs button.',
  },
  {
    p: 'Do I need to pay for an AI to use the Agent screen?',
    r: 'It uses your own key from Anthropic, OpenAI, Google, DeepSeek, OpenRouter, Groq, Mistral, xAI, or OpenCode, and each provider charges according to its pricing. If you\'d rather not pay, the console that comes with Prime Cut Pro works with a model on your computer, such as Ollama or LM Studio. The key is stored encrypted on your computer. The rest of the editor works without AI.',
  },
  {
    p: 'Do automatic subtitles need internet?',
    r: 'Only the first time, to download the speech model (148 MB). After that they work offline.',
  },
  {
    p: 'What formats can I export?',
    r: 'MP4, MOV, MKV, WebM, AVI, MXF, and GIF, with H.264, HEVC, AV1, ProRes, or DNxHR, from 720p to 4K and 24 to 60 frames per second. With a transparent background, in ProRes 4444, WebM, or PNG. Also audio only in MP3, M4A, WAV, FLAC, and Opus, and your layers as Lottie.',
  },
  {
    p: 'How do I update?',
    r: 'Once a day the app checks for a new version and tells you with an "Update" button: it downloads it and installs it when you close the app. Your projects stay in Documents\\Prime Cut Pro. The Microsoft Store copy is updated by the Store; on Mac and Linux you download the new package.',
  },
]
