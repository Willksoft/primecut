/** English release history of Prime Cut Pro, newest first. */
import type { Version } from '../novedades'

export const versiones: Version[] = [
  {
    numero: '1.9.2',
    cambios: [
      'The app updates itself: it downloads the new version while you work and installs it when you close it, with nothing to click. A notice tells you when it is ready and “Restart” installs it right away. If the download is cut off, it carries on where it was; on a metered connection it only notifies you; if you shut down the computer, it waits for next time, and if something fails you keep the version you had. Turn it off in Settings → General, “Update by itself”.',
      'Video with code, with its own free system (no Remotion): write the video in a .mjs file —format, length and layers— and it becomes a project you open and adjust like any other. With a table you get one video per row, and with “--vigilar” it is rebuilt and shown in the window every time you save. If you change the project in the app, the code does not overwrite it.',
      '“Code” module in the top bar: write the video in code inside the app, press “View” (Ctrl+Enter) and it is built in the viewer right away. The first time it creates a new project and after that it rebuilds that same one, so it never overwrites another open project and Ctrl+Z goes back. It opens and saves .mjs files, and if the code has an error it says so without changing anything. It needs Node (Settings → Agents).',
      '“Animated HTML” layer (Elements): HTML, CSS and JavaScript inside the video, frame by frame, with the catalog fonts: @keyframes, transitions, GSAP, anime.js or canvases. Scripts run isolated (they cannot see the app or the internet) and on the video’s clock —time, timers and randomness follow the layer’s second—, so the same second always comes out the same, in the viewer and on export. Libraries load with <script src> from jsDelivr, unpkg or cdnjs: they are downloaded once and go inside.',
      '“Animated HTML” layers now show when an AI looks at the project frames (primecut_ver_cuadros): they came out black before, because the picture was taken without waiting for the layer to finish painting.',
      'Animating a layer you already placed keeps it in place: if you shrink a video and move it to a corner, an entrance such as “Spins in” animates it from there and no longer sends it back to the center at full size.',
      'Agent screen: “Report content”, below each reply, opens the page to let us know if the AI creates something inappropriate.',
      'Website: eight new, longer step-by-step video tutorials (effects, slow motion and speed, one video on top of another, shapes and glass, camera moves, a counter with a plugin, animated notifications and volume with fades), and the earlier ones recorded again with varied AI-made videos.',
      'Prime Cut Pro is now on the Microsoft Store, free: Microsoft signs that copy and it updates itself. The website links to it on the home and download pages.',
      'Website: the «Code signing policy» block was removed from the home and download pages, because SignPath did not approve the free signing. The installer is still unsigned, and the download page explains how to get past the Windows warning.',
      'Website: the tutorials play smoothly. They were recorded at about 12 frames per second with pauses (the cursor jumped and the viewer skipped frames); now they run at 30, with a smooth cursor and videos at their real speed.',
    ],
  },
  {
    numero: '1.9.1',
    fecha: '2026-12-10',
    cambios: [
      'New Windows installer: a wizard with a welcome, a choice of folder, a progress bar and “Launch Prime Cut Pro” at the end, in English or Spanish and in light or dark to match your Windows. It installs over the version you have, leaves the old one if anything fails, and is removed from “Apps” like any other program.',
      'All notices appear in the island at the top and nowhere else: what is running, results, errors and those with a button. No more notices in the corner. On the home screen, in the agent or with a dialog open, the island floats at the top. It stretches sideways, on a single line, without getting taller or covering the buttons.',
    ],
  },
  {
    numero: '1.9.0',
    fecha: '2026-12-10',
    cambios: [
      'Choose the best take (“Audio” → “Actions”): put several takes in a row and it finds the sentences you repeated, proposes the best of each (complete, with no stumbles or fillers) and assembles the video. Paste your script and it orders them and tells you which are missing. It listens on your computer, offline.',
      '3D models: import a .glb, .gltf, .obj or .stl from “Media” → “3D” (or drag it) and turn, tilt and light an object with real volume, with its textures, reflections and a matte, glossy, metal or chrome finish. It travels inside the project.',
      'Shadow, glow and outline on videos and photos (“More” → “Shadow and outline”): they follow the silhouette, so with the background removed they go around the person, like a sticker.',
      'Animated balance: with “Balance point” the sound moves from one side to the other while it plays.',
      'Keep HDR on export with texts, pieces and layers on top too. Only the sections with filters, effects, motion, blending or glass over the video turn to normal color.',
      'Automatic subtitles on Linux: they no longer depend on each distribution’s FFmpeg.',
      'Word times are more exact in projects with many clips: subtitles, captions and “Cut by the text” no longer drift.',
      'Website: the “Edit by the text” page, seven new videos recorded in the app and the list of every feature by topic.',
      'Website: the “Connect your AI” page, with a text to paste into Codex, Claude, OpenCode, Cursor and others: it installs the program, connects it through MCP and copies the skills. Also the skills as ZIP files and an extension for the Claude chat.',
      'The app looks for new versions at primecutpro.app, and the packs and plugins guide in “My library” opens again.',
      'Updating can no longer break the app. If an AI was using Prime Cut Pro’s Node, the installer failed halfway and left it without an interface; now it moves it aside, and if anything fails it keeps the version you had.',
      'It opens straight away: the logo animation at startup is gone.',
      'Exporting no longer leaves the window on “This page is having a problem”. Exporting uses much less memory (40% less in 4K) and, if the window does crash, it comes back by itself with your project open and tells you what happened. If the engine was already writing the video, it carries on to the end and lets you know.',
      'A clearer “Add effect” in the properties: the search box and the group each on their own line, the whole list with the name of each group, the ones already applied marked, and arrow keys and Enter to pick. In English it also searches by the English name, and every dropdown in the properties shows which option you are pointing at.',
      'A full pass over the interface: the selected tab in the properties (Entrance, Fit, 1×…) is readable again, the sliders for mask, corners, chroma key and sound look like the rest, color swatches and checkboxes look the same everywhere, dialogs no longer squeeze text against buttons, the “Narrate a text” box takes the full width, each module’s floating bar no longer covers two rows in small windows and, in the light theme, the selection frame shows over the video. In English, no shortcuts or measurements are left in Spanish.',
      'For agents: the `elegirTomas` action, and `modelo3d`, `estiloDeCapa` and `balanceClaves` on layers. In English, every guide, tool and error message.',
    ],
  },
  {
    numero: '1.8.0',
    fecha: '2026-12-10',
    cambios: [
      'Cover a face, a license plate or anything you like: under “More” → “Cover face or area”, “Blur” or “Pixelate” adds a box you place over the video, and “Follow” takes it along with whatever moves. It does not recognize anyone: it follows what you mark. Any mask on a video can also follow what is inside it.',
      'Pin a picture or a video to a moving screen or sign: place the four “Corners” and “Follow the surface” keeps it stuck, with its turn and perspective. The whole plane is tracked, always against the first frame, so it does not drift.',
      '“Noise, flicker and lens”: cleans the grain of dark videos, removes light flicker and straightens the curve of a GoPro or a drone. A copy is made and the original is kept.',
      '360-degree video: choose where to look, with a normal camera or “Tiny planet”, and make the view turn while the clip lasts.',
      'Several timelines in one project, with tabs: the long version and the short one, or each part on its own. One can be placed inside another as a compound clip.',
      'Pre-render: the bolt on the timeline bar computes the marked section or the selected clips and makes them smooth (green line on the ruler) until you change them. It lasts while the app is open.',
      '5.1 sound on export (“Channels”): in the mixer, each track plays in front, in the center, behind, all around or through the subwoofer.',
      'For agents: actions `taparZona`, `seguirMascara`, `seguirSuperficie`, `limpiarVideo`, `video360` and `lineaDeTiempo`; `exportar` accepts `canales: "5.1"` and `mezclar`, `altavoz`. The whole list of actions is also in English.',
      'Website: “See it in action”, with a video of each new function made in the app, and the “Cover and track” page. The English help on the website now comes from the same texts as the app, so it is always up to date.',
    ],
  },
  {
    numero: '1.7.1',
    fecha: '2026-12-10',
    cambios: [
      'Only one Prime Cut Pro open at a time: if you launch it while it is already open, the open one comes to the front (even if minimized) instead of a second window opening and clashing over the project and autosave. A single installer: there is no longer a «standard» and a «full» one; the only one includes FFmpeg, so it works on a computer with nothing installed.',
      'More audio mixing and editing tools. The “Mixer” adds level meters, bass and treble per track (±12 dB), a “Master” with the volume of the whole project (above 100 % a limiter holds back the peaks) and “Reset”. On export, “Loudness” brings all the sound to -14 LUFS (social media), -16 (podcast) or -23 (television). Right click: “Paste look” and “Paste volume and sound” pass the color, effects and motion (or the volume, fades and balance) of a copied clip to others; “Sound crossfade” blends two sounds that overlap. “Video scene changes” (Audio menu) marks every cut of a video on the ruler, and “Voice & EQ” adds “Remove the voice” and “Boost the voice”, approximate (they work on the stereo center; they are not an AI separation). The agent gets `mezclar` with bass, treble and master, `pegarAtributos`, `fundidoCruzado`, `marcarEscenas` and `sonoridad` on export.',
      'Audio mixing and sync by sound. A new button on the timeline bar opens the “Mixer”: one row per track with mute, “S” (solo), the volume of the whole track (0 to 200 %) and balance from left to right. Each clip also has its own “Balance” in Sound. A track’s volume and balance add to the clip’s, sound the same in the preview and come out the same on export. And “Sync by sound” (right panel and right click) aligns clips already placed, like Premiere: a video with its recorder, several cameras, or one camera with several recorders; the one on the main track stays put and the upper ones move until they play at once, an audio mutes the camera’s sound, and one that does not match is not moved. If the match is doubtful, it says so. Agents have it in the actions `sincronizarClips`, `mezclar` and `pista` with `solo`, and with `balance` on layers.',
      '“Voice & EQ” adds “De-ess” (lowers the “s” sounds of a voice), “Noise gate” (silences the hiss between sentences), “Cut rumble” (wind, table knocks) and “More volume without clipping” (up to 12 dB with a limiter), applied in the same copy as the equalizer and compressor; in the actions, `siseos`, `compuerta`, `retumbo` and `volumen` of `sonido`.',
      'Properties like After Effects: “Applied effects” in the inspector now has an “Add effect” button with search and groups (no need to go to the Effects panel), and each effect has an eye to turn it off without losing its settings and arrows to move it up or down the list. It works on videos, photos, texts, shapes, pieces and effect layers, and anything turned off is not exported either.',
      '48 new “Pro · …” effects with named controls, like the ones in After Effects (185 in total): Gaussian, directional, zoom and spin blur, tilt-shift, center focus, focus pull, mosaic, waves, radial ripple, lens, twirl, kaleidoscope, mirror, polar coordinates, tunnel, 3D plane, poster, halftone, edges, glitch slices and blocks, chromatic aberration, grain, analog signal, shake, strobe, color correction, light leak and sweep, particles and more. Each one has its own length, direction, center, speed… and a “Mix with the original”. They come first in the Effects panel, are drawn the same in the preview and on export, and agents ask for them with `valores` (the skill and `primecut_catalogo` explain them).',
      'Two new groups of “Pro” effects taken from the After Effects documentation. “Pro · Transition” (linear, iris, tile, pixel and grid wipes) has a “Completion” from 0 to 100 like After Effects transitions (at 0 everything shows and at 100 everything is gone) and a “Sweep duration” so it runs by itself, outward or inward, as an exit or entrance transition; it also has its angle, edge feather, block size, columns, rows and order. “Pro · Perspective” (cylinder and sphere) wraps the image with its curvature, turn, continuous spin and perspective. And “Focus pull” raises and lowers the blur like a breathing focus.',
      'Website and app home screen: Prime Cut Pro now presents itself as what it is, motion graphics (ads, intros, animated text, 3D, transitions, and plugins), with editing as one more section rather than the headline. Five new pages to find it by what you want to do (After Effects alternative, animated text, animated logo intros, ads for social media, transitions and plugins), more FAQs, and many more search keywords, in Spanish and English.',
      'A cleaner website focused on motion graphics: the home page drops the tabs section (it repeated templates, 3D and export), the “How a video gets made” walkthrough swaps “Tighten the pacing” for “Animate your text”, and the titles, descriptions and keywords no longer talk about a “video editor” or cutting. The editing page is now called “Timeline” and comes last, without cutting shortcuts or silence removal; “Cut by text” is no longer promoted under subtitles, the cutting tutorial is not shown on the site, and the Microsoft Store listing and the app home stop mentioning cutting. The 48 “Pro” effects with controls are highlighted instead. The tutorials move to the end of the home page and of the menu, and no longer appear twice: the “How a video gets made” walkthrough at the top is gone.',
      'Web: a comparison on the home page, before the download. Prime Cut Pro (US$0) against After Effects and Premiere Pro (US$22.99 a month), Final Cut Pro (US$299.99, one payment) and DaVinci Resolve (free; Studio, US$295), with what you pay over three years, the systems and twelve features (layer-based motion graphics, keyframes, 3D and cameras, text animators, subtitles on your computer, background removal, AI control…). It also says what Prime Cut Pro does not do yet and that prices are US list prices from December 2026.',
      'Settings → General → “Save report”: saves a file with your computer, the versions, FFmpeg, the graphics card and the latest errors (no projects or file names), copies it and opens its folder, to send from Support. The app keeps an error log that holds only the latest ones.',
      'On first launch the home screen offers three paths: “Use a template” (scrolls to the gallery), “Blank project” and “See how it works” (opens the help at Getting started).',
      'Web: better ranking in search engines. Every page now has a social sharing image, titles and descriptions sized the way Google shows them, and documentation not yet translated is no longer offered as an English version. The vercel.app domain is no longer indexed and the site has its favicon.ico.',
    ],
  },
  {
    numero: '1.7.0',
    fecha: '2026-12-09',
    cambios: [
      'The app is now also in English: it follows the system language and can be changed in Settings → General → Language. The texts in your videos are left alone.',
      'Send edits to Premiere, DaVinci and Final Cut as XML or EDL, and bring theirs in. Cuts, tracks and sound travel; text, pieces, effects and color do not, and the app says what was left out.',
      'Color: curves (master, red, green and blue), histogram and vectorscope, next to the wheels and the RGB parade.',
      'Smooth slow motion: "Suavizar" (Smooth) creates the in-between frames so slow footage does not stutter. It takes a while and the original is kept.',
      'Light copies (proxies) for smooth editing with large videos: automatic over 1080p, always or never, and per file. Export uses the original.',
      'Export keeping HDR (HEVC) when the edit only has cuts, speed and sound. The viewer cannot show real HDR.',
      'A catalog piece can be turned into "editable layers" (separate texts and shapes, as seen at the playhead); what cannot be separated stays as a piece.',
      'Puppet animation: pin points on a video or photo, move them and the image bends, with keyframes.',
      'VST3 audio plugins (Windows): up to eight installed effects in a chain, with their settings or their own window. Each plugin runs on its own and the original sound is kept.',
      'The header island: a plain black pill in the exact centre of the bar, only while something is going on (exporting, background removal, slow motion, plugins, opening a project). It is always as tall as the icons and only its width changes, with a smooth motion: one icon with a progress ring per task; it widens for a moment when a task starts, a tap shows all of them with their time left, it lets you cancel an export and says «Done». When it appears it swallows the toolbar icons and, when it withdraws, releases them with a bounce.',
      '"Grid" plugin: breaks the scene into tiles (2×2, 3×3, 4×4 or 5×3) that appear one after another in the order you choose: row, column, snake, diagonals, random, spiral, checkerboard, from the center or from the edges. It works as a transition between clips, or as an entrance and exit with spacing between tiles and rounded corners. It looks the same in the viewer and in the export. Its card shows real photos, and the inspector (the transition of a cut, or the entrance or exit of a layer) lets you change the grid, the order, the spacing and the corners.',
    ],
  },
  {
    numero: '1.6.1',
    fecha: '2026-12-08',
    cambios: [
      'The play button always sits in the center: in the viewer (on phones too, with the total time underneath), when reviewing a media file, in the agent view and in the text player.',
      'When the library is full, saving now says so instead of answering "saved" and losing it.',
      'Placing a library element with an end time no longer brings in layers that start after it.',
      'The AI now places keyframes correctly on slow-motion or sped-up videos: before, they shifted in time with the speed.',
      'The web demo looks right on a phone: the video on top, the timeline below, the modules in a bar at the bottom and the settings in a panel that slides up; in landscape too.',
      'The AI now gets the answer when it starts the browser server (over MCP and the console it arrived empty).',
      'In "ElevenAgents Architect", and in custom pieces, colors with transparency (#rrggbbaa) now work: before, a red warning showed over the video.',
    ],
  },
  {
    numero: '1.6.0',
    fecha: '2026-12-08',
    cambios: [
      'Prime Cut Pro for Mac and Linux (in testing): the same app in its own window. On Linux, as an AppImage and a .deb package for x64 and ARM64.',
      '24 new "Cutout VFX" animations: warps, glows, pixel grids and jolts so a layer comes in or goes out like in reels.',
      'The MCP server and the AI guide are now also in English (PRIMECUT_IDIOMA=en).',
      'New ready-made project: "ElevenAgents Architect", 24 scenes in editable layers with fluid ink, a grid and a dot sphere.',
      'On Mac and Linux, Node for the AI downloads by itself (the official one, verified) if the computer does not have it.',
      'If the computer\'s FFmpeg cannot make automatic subtitles, the app explains why instead of failing.',
      'New guide "How everything is built with code": videos, text, effects, transitions, pieces, materials and plugins, with examples.',
      'The repository in Spanish and English: the manual, AI guide, contributing guide, PRD, changelog, packs, console and Mac/Linux docs each have an .en.md version next to them.',
    ],
  },
  {
    numero: '1.5.0',
    fecha: '2026-12-08',
    cambios: [
      'The app tells you when a new version is out, with a button to download it. You can turn this off or check by hand in Settings → General.',
      'Plugins module: other people\'s pieces, effects and templates in a single .pcp file that installs with a double-click.',
      'Connected AIs can search the internet and bring in sources, photos and references for your videos.',
      'Prime Cut Pro arrives on the Microsoft Store.',
      'New pieces: pixel transitions and reel interfaces.',
    ],
  },
  {
    numero: '1.4.0',
    fecha: '2026-12-08',
    cambios: [
      'Agent screen: describe the video you want and the AI builds it in layers, checks the frames, reviews it, and hands it over to open in the editor. Includes chat, a question before it builds, a player, and drag-and-drop files.',
      'When you paste your AI provider key, the model list shows each provider\'s logo.',
      'Subtitles and captions are now separate, with many more styles, plus "By word" captions.',
      'Fourteen new 2D logo intros, and you can replace a piece\'s logo while keeping its colors.',
      'iOS-style widgets: weather, upcoming events, music, and batteries.',
      'New brand across the whole app and a new font in the interface.',
      'On the timeline, the entrance duration no longer covers the clip name.',
    ],
  },
  {
    numero: '1.3.0',
    fecha: '2026-12-03',
    cambios: [
      'Subtitles module with 34 word-by-word templates. Switch templates without transcribing the audio again.',
      'Remove Background: cut out a person once, then put text and layers behind them, in the viewer and on export.',
      'Cameras module: 3D layers, lenses, camera moves, and depth of field.',
      'Many more animated effects and transitions, plus four speed curves for reels: Whip and brake, Valley, Double hit, and Takeoff.',
      'My library: export and import your videos, sounds, photos, templates, and styles in a single file.',
      'Projects packed into a single file (.primecutpack) and autosave at the interval you choose.',
      'Window layouts: classic, modules on the left or right, Reels, mirror, and large viewer.',
      'Redesigned Media panel, and "Import folder…" in Audio.',
      'A simple text editor with preview, alongside the Advanced mode with keyframes.',
      '"Agents" window to connect Claude Code, Codex, Gemini, and other AI tools on your computer.',
      'Much faster frame-by-frame export, now with videos too.',
    ],
  },
  {
    numero: '1.2.0',
    fecha: '2026-12-01',
    cambios: [
      'Every sound in the library now ships with the installer.',
      'AI tools on your computer can control the app.',
      'Camera effects and motion blur.',
      'Materials, light and glass elements, and links between layers.',
      'Gradients, masks, and animated buttons.',
    ],
  },
  {
    numero: '1.1.0',
    fecha: '2026-11-30',
    cambios: [
      'Agents that recreate videos, photos, and icons in layers.',
      'MCP server and console so other AI agents can work with Prime Cut Pro.',
      'Layered videos with animatable properties, settings, saving, and help.',
    ],
  },
  {
    numero: '1.0.0',
    fecha: '2026-11-30',
    cambios: ['First release: the editor, animated pieces, templates, and ready-to-edit projects.'],
  },
]

const meses = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "2026-12-03" → "December 3, 2026". */
export function fechaLegible(fecha: string): string {
  const [a, m, d] = fecha.split('-').map(Number)
  return `${meses[m - 1]} ${d}, ${a}`
}
