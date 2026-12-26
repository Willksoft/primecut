/** English site copy. Same exports and types as lib/contenido.ts. */
import { ORDEN, type Funcion } from '../contenido'

const lista: Funcion[] = [
  {
    slug: 'editor-de-video',
    nombre: 'Timeline',
    titulo: 'A timeline to arrange your pieces',
    resumen:
      'Your animated pieces, text and clips live on a layered timeline with up to 64 video and 64 audio tracks and keyboard shortcuts.',
    seoTitulo: 'Layered timeline for your motion graphics on Windows',
    seoDescripcion:
      'A layered timeline to arrange your motion graphics: 64 video and 64 audio tracks, multicam, several timelines, pre-render, and 5.1 sound.',
    claves: ['layered timeline', 'magnetic timeline', 'video and audio tracks', 'multicam'],
    alt: 'Prime Cut Pro timeline with clips on several tracks and the playhead.',
    oscura: true,
    puntos: ['64 video and 64 audio tracks', 'Multicam synced by sound', 'Exports without re-encoding when the footage allows it'],
    apartados: [
      {
        titulo: 'Everything in layers',
        texto:
          'Animated pieces, text, shapes and clips are layers: you move them, animate them with keyframes and arrange them on the timeline. You can change every key in Settings.',
      },
      {
        titulo: 'Complete editing',
        texto:
          'Markers, groups, compound clips, split screen, and multicam that aligns itself by sound. With two or more cameras, the 1, 2… keys choose which one you see.',
      },
      {
        titulo: 'Several versions, one project',
        texto:
          'Several timelines in tabs: the long one and the short one, or each part on its own, and one inside another. The bolt pre-renders a heavy section so it plays smoothly.',
      },
      {
        titulo: 'Mixing and 5.1 sound',
        texto:
          'A mixer with volume, balance, bass and treble per track. When exporting in 5.1, each track plays in front, in the center, behind, all around or through the subwoofer.',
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
    claves: [
      'motion graphics',
      'free motion graphics software',
      'animated video templates',
      'animated ad',
      'video animations',
      'animated intros',
      'animated text',
      'no After Effects',
      'Lottie',
      'import SVG',
    ],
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
    puntos: ['32 cameras: types, lenses, moves, and focus', 'Depth, tilt, and 3D rotation on every layer', '1,620 animations and text animators'],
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
      'Prime Cut listens to the video and writes the subtitles. Add a narrator or import your .srt file.',
    seoTitulo: 'Automatic subtitles from your voice, no internet',
    seoDescripcion:
      'Generate automatic subtitles from speech on your computer, with no internet after the first download. 34 subtitle styles and 617 captions, .srt, and narrator.',
    claves: ['automatic subtitles', 'transcribe video', 'srt file', 'styled subtitles', 'narrator'],
    alt: 'Video of a woman on the phone with a subtitle that highlights the word being spoken.',
    puntos: ['34 subtitle styles and 617 animated captions', 'Music that lowers itself when someone speaks', 'Voiceover, noise reduction, and equalizer'],
    apartados: [
      {
        titulo: 'On your computer',
        texto:
          'The speech model downloads once (148 MB) and then works offline.',
      },
      {
        titulo: 'Styled text',
        texto: '34 subtitle styles, 617 word-by-word captions and thousands of fonts. Subtitles save and import as .srt.',
      },
      {
        titulo: 'In another language',
        texto: 'Translate them with the AI you connect: they keep their style and timing.',
      },
      {
        titulo: 'Clean sound',
        texto: 'Fades, music that ducks under the voice, voiceover, narrator, noise reduction, and equalizer.',
      },
    ],
  },
  {
    slug: 'editar-por-el-texto',
    nombre: 'Edit by the text',
    titulo: 'Record as many takes as you want',
    resumen:
      'The program listens to what you say, finds the sentences you repeated and keeps the best of each. It also removes words, fillers and silences, all on your computer.',
    seoTitulo: 'Edit videos by their text and pick the best take',
    seoDescripcion:
      'Edit talking videos: choose the best take of each sentence, cut by crossing out words, and remove fillers and silences. Free for Windows and offline.',
    claves: ['edit video by text', 'choose the best take', 'remove silences from video', 'remove filler words', 'cut video by transcript', 'edit several takes'],
    alt: 'Three takes of a woman talking; the program lists the repeated sentences, proposes the best one and assembles the video.',
    oscura: true,
    puntos: ['Finds the sentences you repeated', 'Cut by crossing out words', 'It listens on your computer, offline'],
    apartados: [
      {
        titulo: 'The best take of each sentence',
        texto: 'Put all the takes in a row. For each repeated sentence it proposes the most complete one, with no stumbles or fillers; you listen to the tries and change any you like.',
      },
      {
        titulo: 'With your script',
        texto: 'Paste the script and the video is assembled in that order. Whatever is not in the script is removed, and it tells you which sentences you did not say.',
      },
      {
        titulo: 'Cut by the text',
        texto: 'What you say appears written out. Cross out the words you do not need and they leave the video.',
      },
      {
        titulo: 'Fillers and silences',
        texto: 'Every “um” and long pause is marked in one go. Ctrl+Z undoes it all.',
      },
      {
        titulo: 'Or ask the agent',
        texto: '“Assemble these takes with this script, remove the silences and add subtitles.” The agent does it in your project, and you can retouch it.',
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
      'Color correction, LUTs, chroma key, masks, perspective, stabilization, and over a hundred transitions, free and for Windows.',
    claves: ['LUTs', 'green screen chroma key', 'video transitions', 'color correction', 'video masks'],
    alt: 'Mountain road with the black-and-white Noir look.',
    puntos: ['LUTs, curves, and blending', 'Chroma key, masks, and perspective', 'Stabilization and auto reframe'],
    apartados: [
      {
        titulo: 'Color',
        texto:
          'Exposure, contrast, saturation, and temperature in the right-hand panel. HDR videos show in standard colors and, if you want, export in HDR.',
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
        titulo: 'Another background behind',
        texto: 'Choose a photo or a video in “Put behind” and it takes the place of the background, with the same length.',
      },
    ],
  },
  {
    slug: 'tapar-y-seguir',
    nombre: 'Cover and track',
    titulo: 'Cover, track and clean up',
    resumen:
      'Pixelate a face, pin a video to a moving sign, remove the grain from a dark video or look around inside a 360. All on your computer, without touching the original.',
    seoTitulo: 'Blur faces and track objects in a video, for free',
    seoDescripcion:
      'Pixelate or blur a face or a license plate and make it follow, pin an image to a moving screen, remove video noise and edit 360 footage, free on Windows.',
    claves: ['blur face in video', 'pixelate face', 'hide license plate', 'planar tracking', 'screen replacement', 'video noise removal', 'remove flicker', 'fix fisheye', 'edit 360 video', 'tiny planet'],
    alt: 'A pixelated face in the Prime Cut Pro viewer: the box follows it while the person moves.',
    oscura: true,
    puntos: ['Pixelate or blur, and follow the motion', 'Pin a video to a sign, with perspective', 'Remove grain, flicker and fisheye'],
    apartados: [
      {
        titulo: 'Cover a face or area',
        texto:
          'Under “More”, “Blur” or “Pixelate” adds a box you place over the video, and “Follow” takes it along with whatever moves. It does not recognize anyone: it follows what you mark. Any mask can also follow what is inside it.',
      },
      {
        titulo: 'Pin to a surface',
        texto:
          'Place the four “Corners” of a photo or video on a screen or a sign and click “Follow the surface”. The whole plane is tracked, always against the first frame, so it does not drift.',
      },
      {
        titulo: 'Noise, flicker and lens',
        texto:
          'Cleans the grain of dark videos, removes light flicker and straightens the curve of a GoPro or a drone. A copy is made; the original is kept and you can go back to it anytime.',
      },
      {
        titulo: '360 video',
        texto:
          'For footage from a 360 camera: choose where to look, with a normal camera or “Tiny planet”, and make the view turn while the clip lasts.',
      },
      {
        titulo: 'With AI too',
        texto:
          'Agents have the same tools: ask them to cover a face, pin your ad to a screen or clean up a dark video.',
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
    claves: [
      'make video with AI',
      'edit video with AI',
      'AI agents',
      'AI agent for video',
      'MCP server',
      'MCP for video editing',
      'AI motion graphics',
      'recreate video',
      'Claude Code',
      'Cursor',
      'Codex',
      'Gemini CLI',
      'OpenAI',
      'Anthropic',
    ],
    alt: 'Prime Cut Pro Agent screen at work: the log of what it does, the frames it checks, the preview, and the timeline of the video it builds.',
    oscura: true,
    puntos: ['Agent screen with your own key', 'Recreate a reference video in layers', 'Video written in code, with one video per table row (version 1.10.0)', 'Works with Claude Code, Codex, Gemini, Cursor, VS Code, Windsurf, Antigravity, and OpenCode', 'Everything undoes with Ctrl+Z'],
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
        titulo: 'Video from code',
        texto:
          'Write the video in an .mjs file (format, length, and layers) and you get a project you can edit like any other. With a table, one video per row. And the “Animated HTML” layer puts HTML, CSS, and JavaScript inside the video, frame by frame. Coming with version 1.10.0.',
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
  {
    slug: 'alternativa-a-after-effects',
    nombre: 'After Effects alternative',
    titulo: 'After Effects-style motion graphics, free and on your computer',
    resumen:
      'Keyframes with curves, motion paths, text animators, 3D with cameras, masks, and motion blur, with no subscription, no account, and no cloud. Plus 940 ready-made pieces so you do not start from zero.',
    seoTitulo: 'Free After Effects alternative for Windows',
    seoDescripcion:
      'A free After Effects alternative for Windows: keyframes with curves, 3D, cameras, masks, text animators, Lottie, and 940 animated pieces.',
    claves: [
      'After Effects alternative',
      'free After Effects alternative',
      'After Effects free',
      'free motion graphics software',
      'animation software for video',
      'motion graphics for Windows',
      'keyframes',
      'Lottie',
    ],
    alt: 'Prime Cut Pro timeline with an animated piece and its keyframes.',
    oscura: true,
    tema: true,
    puntos: ['Keyframes with curves and motion paths', '3D, cameras, and text animators', 'No subscription, no account, no cloud'],
    apartados: [
      {
        titulo: 'Animate the same things',
        texto:
          'Position, scale, rotation, opacity, anchor, shape corners, and text spacing: any property has its keyframes and its curve, with curved paths and motion blur. When you do not want to touch keyframes, pick an entrance or an exit and you are done.',
      },
      {
        titulo: 'Ready-made pieces',
        texto:
          '940 animated pieces (buttons, notifications, maps, data, wipes…) and 59 layered templates. You change the text, colors, photos, and logo from a panel, or animate from scratch.',
      },
      {
        titulo: '3D and cameras',
        texto: 'Depth, tilt, and 3D rotation on every layer, plus 32 cameras with 24 to 135 mm lenses and dolly, orbit, and crane moves.',
      },
      {
        titulo: 'Text and shapes',
        texto:
          'Text animators by letter, word, or line; a pen tool with points and handles, strokes that draw themselves, repeaters, and deformers.',
      },
      {
        titulo: 'Lottie and SVG',
        texto: 'Import SVG (from Figma, for example) as editable layers, and import and export Lottie for the web or an app.',
      },
      {
        titulo: 'With a transparent background',
        texto: 'Export your graphics with alpha in ProRes 4444, WebM VP9, or a folder of PNGs, to use them in another editor.',
      },
      {
        titulo: 'What it is not',
        texto:
          'It does not open After Effects projects (.aep) or use its plugins: it is a different application, with its own format, made for the same kind of work. It does import Premiere, DaVinci, and Final Cut edits (.xml and .edl).',
      },
    ],
  },
  {
    slug: 'tipografia-cinetica',
    nombre: 'Animated text',
    titulo: 'Animated titles and text, letter by letter',
    resumen:
      'Entrances and exits by letter, word, or line, text animators, glowing styles, and thousands of fonts. For titles, lower thirds, and phrases that move to the beat of your video.',
    seoTitulo: 'Animated text and titles for video, free on Windows',
    seoDescripcion:
      'Make animated text and kinetic typography on Windows: animators by letter, word, or line, glowing styles, 34 subtitle styles, and about 2,100 free fonts.',
    claves: [
      'animated text',
      'animated titles',
      'kinetic typography',
      'text animation for video',
      'lower thirds',
      'TikTok-style subtitles',
      'animated text for Reels',
      'word by word captions',
    ],
    alt: 'Prime Cut Pro animating a text letter by letter in the viewer.',
    oscura: true,
    tema: true,
    puntos: ['Text animators by letter, word, or line', '34 subtitle styles and 617 captions', 'About 2,100 free fonts plus the ones on your Windows'],
    apartados: [
      {
        titulo: 'Text animators',
        texto: 'Move, rotate, stretch, space out, tint, or blur spread across letters, words, or lines, tied to the entrance, the exit, or running all the time.',
      },
      {
        titulo: 'Ready-made entrances and exits',
        texto: 'You choose how the text comes in and goes out, with no keyframes. When you want more control, any property has its curve.',
      },
      {
        titulo: 'Word by word',
        texto:
          'Captions mark each word to the beat of the voice, with 617 ready captions and 34 subtitle styles. Subtitles come from your voice, on your computer.',
      },
      {
        titulo: 'Glow and glass',
        texto: 'Text styles with glow and glass that blurs what is behind. Each design exists once, and color and finish are settings.',
      },
      {
        titulo: 'Your fonts',
        texto: 'The app\'s own, the ones on your Windows, and about 2,100 free ones. Import your .ttf or .otf and they travel inside the project.',
      },
      {
        titulo: 'Lower thirds and labels',
        texto: 'Labels and lower thirds, animated messages and alerts that fill in with your text, and that you can pin to something moving with tracking.',
      },
    ],
  },
  {
    slug: 'intros-y-logos-animados',
    nombre: 'Intros and animated logos',
    titulo: 'Animate your logo and make your intro',
    resumen:
      'Put your logo in an intro piece and it picks up your colors, with its entrance, exit, and sound. Export with a transparent background or leave it inside your video.',
    seoTitulo: 'Animated intros and logos, free, no After Effects',
    seoDescripcion:
      'Make logo intros and logo animations free on Windows: pick a piece, add your logo with its colors, and export with a transparent background in ProRes 4444, WebM, or PNG.',
    claves: [
      'animated logo intro',
      'animate logo free',
      'logo animation',
      'logo reveal',
      'YouTube intro',
      'logo intro without After Effects',
      'animated video intro',
    ],
    alt: 'An intro piece with an animated logo in the Prime Cut Pro viewer.',
    oscura: true,
    tema: true,
    puntos: ['Your logo in any piece, with its colors', 'Transparent background in ProRes, WebM, or PNG', 'Many pieces come with their sound'],
    apartados: [
      {
        titulo: 'Your logo in the piece',
        texto: 'You pick the intro piece, drop your logo in, and the piece takes its colors. You change text, photos, and speed from the panel.',
      },
      {
        titulo: 'Entrances and exits',
        texto: 'Each piece comes in and goes out with its animation. You change the duration, the curve, and the motion blur when you want more control.',
      },
      {
        titulo: 'With sound',
        texto: 'Many of the 940 pieces come with their sound, which you mix on the timeline like any audio.',
      },
      {
        titulo: 'For another program',
        texto: 'Check "Transparent background" and export the animated logo as ProRes 4444, WebM, or a folder of PNGs, or save it as Lottie.',
      },
      {
        titulo: 'At the start and at the end',
        texto: 'Put it at the opening of your video, as a closing with your brand, or between scenes, with a transition between clips.',
      },
    ],
  },
  {
    slug: 'anuncios-para-redes',
    nombre: 'Ads for social media',
    titulo: 'Animated ads for Reels, TikTok, and Shorts',
    resumen:
      'Offers, prices, app launches, and promos that come in with motion. Start with one of the 59 templates in 9:16, 4:5, or 16:9, change the text, colors, and logo, and export for each network.',
    seoTitulo: 'Make animated ads for Reels, TikTok, and Shorts',
    seoDescripcion:
      'Make animated ads and promos for Reels, TikTok, and Shorts on Windows: 59 templates in 9:16, 4:5, and 16:9, 940 animated pieces, and export for each network.',
    claves: [
      'animated ad',
      'make Instagram ads',
      'video for Reels',
      'video for TikTok',
      'ad for Shorts',
      'app promo video',
      'product video',
      'ad templates',
    ],
    alt: 'An ad template with an animated offer in the Prime Cut Pro viewer.',
    oscura: true,
    tema: true,
    puntos: ['59 templates in 9:16, 4:5, and 16:9', '940 animated pieces with your text and your logo', 'Export presets for each network'],
    apartados: [
      {
        titulo: 'Start from a template',
        texto: 'Landscape ads for apps and services, vertical reels with captions, real-estate tours, and promos with music.',
      },
      {
        titulo: 'Your brand on everything',
        texto: 'You change text, colors, photos with their framing, and your logo from the panel, without redoing the animation.',
      },
      {
        titulo: 'A piece for everything',
        texto: 'Offers, prices, buttons, polls, messages, notifications, maps, calendars, and data that draws itself.',
      },
      {
        titulo: 'From one format to another',
        texto: 'The project switches between 16:9, 9:16, 1:1, and 4:5 without redoing anything.',
      },
      {
        titulo: 'With AI, if you want',
        texto: 'Type the ad you want on the Agent screen and the AI builds it in layers that you then fine-tune by hand.',
      },
      {
        titulo: 'All on your computer',
        texto: 'No account, no cloud, and no subscription. Your originals are never touched.',
      },
    ],
  },
  {
    slug: 'transiciones-y-plugins',
    nombre: 'Transitions and plugins',
    titulo: 'Transitions, plugins, and effects you install',
    resumen:
      'More than a hundred transitions and plugins with settings, such as Grid, which breaks the scene into tiles in the order you choose. Install your own as a .pcp file or make one.',
    seoTitulo: 'Video transitions and plugins, free for Windows',
    seoDescripcion:
      'Video transitions, grid transitions, and plugins with settings for Windows: more than a hundred transitions and .pcp plugins that you install, make, and share.',
    claves: [
      'video transitions',
      'grid transition',
      'transition plugins',
      'free video editing plugins',
      'transitions for Reels',
      'transition effects',
    ],
    alt: 'The Prime Cut Pro transitions panel with its cards in motion.',
    oscura: true,
    tema: true,
    puntos: ['More than a hundred transitions', 'Plugins with settings, installable as .pcp', 'Grid: tiles in the order you choose'],
    apartados: [
      {
        titulo: 'Transitions between clips',
        texto: 'The Transitions module shows them, and you drop one on the cut between two clips with the duration you want.',
      },
      {
        titulo: 'Grid',
        texto:
          'Breaks the scene into tiles that appear one after another, in rows, in a spiral, like a chessboard, or at random. It works between clips and as an entrance or exit of a layer.',
      },
      {
        titulo: 'Plugins with settings',
        texto: 'Each plugin has its controls in the Plugins module: transitions, text, animations, and tools for making things.',
      },
      {
        titulo: 'Install and share',
        texto: 'A plugin is a .pcp file: you install it from Plugins, make your own, or hand it to someone else.',
      },
      {
        titulo: 'With the live preview',
        texto: 'The viewer shows what gets exported, so the transition looks the same when you save the video.',
      },
    ],
  },
  {
    slug: 'clips-cortos',
    nombre: 'Clips and beats',
    titulo: 'One long video, several ready to post',
    resumen:
      'Pick a podcast, a talk or a livestream and get its best moments, vertical and captioned. Or pick a song and your videos are arranged to its beat.',
    seoTitulo: 'Turn long videos into short clips, and sync videos to music',
    seoDescripcion:
      'Turn a long video into vertical, captioned clips for Reels, TikTok and Shorts, or arrange your videos and photos to the beat of a song. Free, on your PC.',
    claves: [
      'long video to short clips',
      'podcast clips for Reels',
      'turn long video into Shorts',
      'sync video to music',
      'beat sync video editor',
      'clips with automatic captions',
    ],
    alt: 'The Short clips window in Prime Cut Pro with the best moments of a podcast.',
    puntos: ['Vertical, following whoever is speaking', 'Animated captions on every clip', 'A new shot on every beat of the song'],
    apartados: [
      {
        titulo: 'The best moments',
        texto: 'It listens to your video and suggests the parts that stand on their own. Watch each one, keep the ones you want and create them all at once.',
      },
      {
        titulo: 'Ready for Reels, TikTok and Shorts',
        texto: 'Three, five or eight clips of about 15, 30 or 60 seconds, vertical, with words that move along with the voice.',
      },
      {
        titulo: 'Each clip in its own tab',
        texto: 'They open like any other video: change the caption style, add animated pieces and export. Your long video stays as it is.',
      },
      {
        titulo: 'Video to the beat',
        texto: 'Pick a song and your videos and photos. Prime Cut Pro finds the strongest part and changes shots on the beat: calm, normal or fast.',
      },
      {
        titulo: 'With a camera punch',
        texto: 'Every change can land with a camera punch. It runs 15, 30 or 60 seconds, or the whole song.',
      },
      {
        titulo: 'From your agent too',
        texto: 'Ask the Agent screen or the AI you connect: it makes the clips or the edit and leaves them ready for you to refine.',
      },
    ],
  },
  {
    slug: 'espacios',
    nombre: 'Spaces',
    titulo: 'Your videos in order, alone or as a team',
    resumen: 'Keep each client’s videos in projects and folders, work with your team through Google Drive and get the client’s approval from their browser.',
    seoTitulo: 'Team spaces to organize and approve your videos',
    seoDescripcion:
      'Organize your videos by client, project and folder, share them with your team through Google Drive and let clients comment and approve in their browser. Free.',
    claves: [
      'edit video as a team',
      'organize video projects',
      'client video approval',
      'free collaborative video editor',
      'video review in the browser',
      'video production board',
    ],
    alt: 'A team space in Prime Cut Pro with a client’s videos by folder and by status.',
    puntos: ['Projects, folders and a cover for every video', 'Your team, allowed to edit or just view', 'Clients comment and approve in their browser'],
    apartados: [
      {
        titulo: 'A place for every client',
        texto: 'A space holds projects, each project has its folders, and the videos go inside. One click opens the video in the editor.',
      },
      {
        titulo: 'Where each video stands',
        texto: 'By cover or in columns: ideas, editing, in review and delivered. Every video carries its client, its date and who is on it.',
      },
      {
        titulo: 'Invite once',
        texto: 'Your team signs in with Google and sees the same projects. You decide who edits and who just views.',
      },
      {
        titulo: 'In your Google Drive',
        texto: 'Shared projects live in your own Drive. People edit in turns and changes upload by themselves.',
      },
      {
        titulo: 'The client approves',
        texto: 'Send the video as a link: they watch and comment in their browser. Their comments and approval arrive on the video’s card.',
      },
      {
        titulo: 'Who changed what',
        texto: 'The history tells what happened in the project and who did it. Your personal space works without an account.',
      },
    ],
  },
]

export const funciones: Funcion[] = ORDEN.flatMap((slug) => lista.filter((f) => f.slug === slug))

export const porSlug = (slug: string) => funciones.find((f) => f.slug === slug)

export const pasos = [
  { titulo: 'Install', texto: 'Download Prime Cut Pro and open it.' },
  { titulo: 'Import or pick a template', texto: 'Drag in your videos, photos, and music, open one of the 59 templates and change the text, or ask the agent.' },
  { titulo: 'Export', texto: 'Press Ctrl+E, choose the network, and save the video to your computer.' },
]

export const preguntas = [
  { p: 'Is it really free?', r: 'Yes. Every feature, with no account or subscription.' },
  {
    p: 'Is it a free After Effects alternative?',
    r: 'It is made for the same kind of work: keyframes with curves, motion paths, 3D with cameras, masks, text animators, Lottie and SVG, and 940 ready-made pieces. It works with its own projects (.primecut) and its own plugins.',
  },
  {
    p: 'Can I make logo intros, animated text, and ads for Reels, TikTok, and Shorts?',
    r: 'Yes, that is what it is for. Pick a piece or one of the 59 templates, change the text, colors, and logo, and export in 9:16, 4:5, 1:1, or 16:9. If you need to lay it over another video, export with a transparent background.',
  },
  {
    p: 'Can I use it with Claude, Codex, Cursor, or another AI?',
    r: 'Yes. Claude Code, Codex, Gemini CLI, Cursor, VS Code, Windsurf, Antigravity, OpenCode, and Claude Desktop connect through the MCP server or the console that comes with Prime Cut Pro. And the Agent screen works with your own key from Anthropic, OpenAI, Google, DeepSeek, OpenRouter, Groq, Mistral, or xAI.',
  },
  {
    p: 'Is it open source?',
    r: 'Yes, under the MIT license. The code is at github.com/Willksoft/primecut; third-party material, such as some sounds, is marked in AVISOS-DE-TERCEROS.md.',
  },
  { p: 'Is the app in English?', r: 'Yes. The app and this website are in English and Spanish.' },
  {
    p: 'Are my videos uploaded anywhere?',
    r: 'Only if you share them, and then they go to your own Google Drive. Everything else happens on your computer, with no account and no telemetry. Projects are saved in Documents\\Prime Cut Pro.',
  },
  { p: 'Does it work on Mac or on a phone?', r: 'On Mac, yes, with Apple Silicon or Intel, and on Linux too: both in beta. Not on phones.' },
  {
    p: 'What is FFmpeg and do I have to install it?',
    r: 'FFmpeg is the program that reads and writes videos. You don\'t have to install it: Prime Cut Pro includes it.',
  },
  {
    p: 'Do I need to know editing or animation?',
    r: 'No. You can start from a template and change the text, colors, photos, and logo, or ask the agent for the video. The in-app help has step-by-step guides with search.',
  },
  {
    p: 'How do the AI agents work?',
    r: 'Click "Agent" at the top, choose "Open harness" and type the video you want: the AI builds it in layers, checks the frames, reviews it, and hands it over to open in the editor. On your project, its changes come in as a single step you can undo with Ctrl+Z. You can also connect Claude Code, Codex, Gemini, Cursor, VS Code, Windsurf, Antigravity, OpenCode, or Claude Desktop from the other programs button.',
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
    r: 'On Windows and Mac it updates by itself: it downloads the new version while you work and installs it when you close the app. On Linux, download the new package. Your projects are kept.',
  },
]
