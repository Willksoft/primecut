# PRD — Prime Cut Pro

*Español · [English](PRD.en.md)*

**Dale vida a tus ideas.** Motion graphics y editor de video para Windows (y Mac y Linux, en beta) para crear anuncios, intros y videos animados sin saber de motion graphics, y montarlos en un timeline completo. Cortar es lo básico y no es lo que la distingue.

| | |
|---|---|
| Versión del documento | 1.2 (editor profesional e interfaz en inglés) |
| Fecha | 26 de diciembre de 2026 |
| Versión publicada | 1.10.0 (2026-12-26), con instaladores para Windows, Mac y Linux en GitHub Releases. Cada versión, en [CHANGELOG.md](CHANGELOG.md) |
| Plataforma | Windows 10/11 x64. Mac (Apple Silicon e Intel) y Linux (x64 y ARM64) en beta; se abren en un Mac y en un Linux de GitHub, faltan más equipos reales |
| Tecnología | C# (.NET 10) + WPF + WebView2 · React + TypeScript · FFmpeg · Electron en Mac y Linux |

Cómo se usa cada función está en el [README](README.md). Este documento dice qué es el producto, para quién, qué incluye, qué no y qué falta.

## 1. Problema

- Final Cut Pro solo existe en Mac.
- Los editores sencillos obligan a cuenta y nube; los profesionales exigen saber mucho.
- Hacer un anuncio animado (interfaces, notificaciones, textos al ritmo) pide After Effects y horas de trabajo.
- Exportar suele recodificar todo el video aunque solo se hayan quitado unos segundos.

## 2. Producto

Una aplicación local de motion graphics que junta dos cosas:

1. **Motion graphics ya hechos**: un catálogo de piezas animadas y proyectos completos que se personalizan cambiando textos, colores, fotos y logo.
2. **Un timeline para juntarlos**: capas, teclado y exportación sin recodificar cuando el material lo permite.

### Usuarios

| Quién | Qué quiere |
|---|---|
| Creador (reels, YouTube, cursos) | Limpiar y publicar el mismo día |
| Negocio o vendedor sin conocimientos técnicos | Un anuncio con su marca, partiendo de un proyecto listo |
| Quien trabaja con agentes (Claude, Gemini, Codex, OpenCode) | Pedir el video por escrito y retocarlo después |

### Principios

1. Fácil para quien no sabe de edición: lo común, a un clic y en español.
2. No destructivo: los originales nunca se modifican.
3. Local: sin cuenta, sin nube, sin telemetría.
4. Lo que se ve es lo que se exporta.
5. Cada diseño aparece una vez; color, fondo y acabado son ajustes, no copias en el catálogo.
6. Se puede construir desde cero y personalizar, y lo que no se puede se dice.

## 3. Alcance actual

### 3.1 Edición

| Área | Incluye |
|---|---|
| Importar | Video, audio y fotos (JPG, PNG, WebP, AVIF, HEIC, TIFF, BMP, SVG), reconocidos por su contenido |
| Timeline | Pista principal magnética, 64 pistas de video y 64 de audio, bloquear, silenciar y ocultar pista |
| Corte | Dividir, recortar, reemplazar, herramienta de ajuste, quitar silencios, cortar por el texto |
| Montaje | Marcadores, grupos, multicámara sincronizada por sonido, clips compuestos, pantalla dividida |
| Imagen | Formato 16:9, 9:16, 1:1 y 4:5; encuadre; velocidad y curvas; cámara lenta fluida; congelar e invertir |
| Color | Exposición, contraste, saturación, temperatura, tinte, tono, cuatro ruedas, curvas por canal; parada RGB, histograma y vectorscopio |
| Mezcla de audio | Mezclador con medidores, silenciar, solo, volumen (0 a 200 %), balance, graves y agudos por pista y volumen maestro, sonoridad al exportar (LUFS), balance por clip, sincronizar clips por el sonido, pegar atributos, fundido cruzado, marcas en los cambios de plano, quitar siseos y compuerta de ruido, y quitar o realzar la voz (aproximado) en «Voz y EQ» |
| Seguir y tapar | Zonas desenfocadas o pixeladas y máscaras que siguen lo que tienen dentro; imagen pegada a una superficie plana con su perspectiva. Sin reconocer caras |
| Estilo de capa | Sombra, resplandor y contorno en videos y fotos, siguiendo su silueta |
| Modelos 3D | GLB, glTF, OBJ y STL dentro del proyecto, con giro, luz, reflejos y acabado. Sin las animaciones del modelo ni compresión Draco |
| Clips cortos | De un video hablado largo propone los mejores momentos (cómo empiezan, si cierran la idea, con qué energía se dicen) y crea un clip por cada uno, en vertical y con captions, en un video aparte |
| Video al ritmo | Monta videos y fotos con los cambios en los golpes de una canción, más deprisa donde sube; usa su mejor parte si se pide más corto |
| Elegir la mejor toma | Encuentra las frases repetidas entre tomas, propone la mejor (completa, sin muletillas) y las ordena con un guion. No juzga el tono ni la imagen |
| Balance animado | Puntos de balance en cada clip: el sonido pasa de un lado al otro |
| Limpiar video | Quitar ruido y parpadeo, enderezar la curva del lente y elegir la vista de un video de 360, en una copia |
| Líneas de tiempo y prerender | Varias líneas de tiempo por proyecto, con pestañas; prerenderizar un tramo pesado (solo mientras la aplicación está abierta) |
| Sonido 5.1 | Al exportar, con el altavoz de cada pista en el mezclador; la vista previa suena en estéreo |
| Plugins VST3 | Efectos de sonido instalados, en cadena, con sus ajustes o su ventana; cada uno en un proceso aparte. Solo Windows, VST3 de 64 bits |
| Isla de la cabecera | Píldora negra en el centro exacto de la cabecera, solo con actividad (exportar, quitar el fondo, cámara lenta, plugins, abrir), siempre de la altura de los iconos y que solo cambia de ancho con un movimiento suave: un icono con anillo por tarea, avance, tiempo restante, cancelar la exportación y «Terminado»; se traga los iconos de la barra al salir y los suelta con un rebote al retirarse |
| Mascota del agente | El agente tiene cara y se personaliza: 98 mascotas listas o la propia mezclando 48 formas, 14 colores y 69 atuendos. Orejas, alas, colas y gorros flotan sueltos y reaccionan al movimiento, al ratón y al clic. Al exportar salta a la isla y, si tarda, pasea por la ventana. Se le pone nombre, saluda al volver a un video y se le puede contestar. Con «reducir movimiento», quieta. Se puede apagar |
| Plugin Cuadrícula | Rompe la escena en baldosas que crecen una tras otra: 2×2, 3×3, 4×4 y 5×3 con diez órdenes; transición entre clips, entrada y salida con espaciado y esquinas; igual en el visor y al exportar. Sin flash, sin sonido por baldosa ni cuadrícula de videos |
| Proxies | Copias ligeras para editar fluido: solas por encima de 1080p, siempre o nunca, y por archivo; la exportación usa el original |
| Otros editores | Sacar y traer XML de Final Cut 7 (Premiere, DaVinci) y EDL: cortes, pistas, velocidad, volumen y marcadores |
| Efectos | Transiciones, efectos fijos y en movimiento, LUTs, color, fusión, croma, máscaras, perspectiva, estabilizar. Sobre un elemento es solo suyo; en un hueco, capa de ajuste. Glow y brillo quietos y ajustables. En el inspector, «Efectos puestos» (añadir con buscador, ojo, orden) y 48 efectos «Pro · …» con 185 controles con nombre (desenfoques, distorsiones, glitch, color, luz, partículas, transiciones con «Finalización» y perspectiva), como en After Effects |
| Animación | Entradas, salidas, mientras dura, fotogramas clave, seguimiento, reencuadre automático. Capas que siguen a otra, recorte con otra capa y curvas por tramo. Cualquier propiedad con sus claves y su curva, anclaje, estirado, inclinación, recortar trazos y repetidor. Trayectorias curvas, orientación, desenfoque de movimiento en claves y cristal en formas y cajas. Pluma con transformación de figuras, deformadores, máscara animada en textos y formas y fuerza animada de efectos. Animadores de letras con selector y módulos Materiales y Animaciones. Recorte con otra capa por luminosidad, unir y excluir (formas combinadas), expresiones por propiedad (`wiggle`, `loopOut`, `time`…) y máscara animada en videos y fotos. Marioneta (puntos que doblan una capa) y piezas del catálogo convertidas en capas editables |
| Materiales | Metal, cristal, cristal líquido, iridiscente, desenfocado, borde de luz y manchas de color en textos y formas, animables |
| Luz y cristal | Doce elementos de interfaz con brillo y liquid glass, y seis fondos |
| Texto | 58 estilos, animaciones, miles de letras, subtítulos `.srt` y automáticos desde la voz, que se traducen con la IA conectada |
| Audio | Biblioteca propia, fundidos, música que baja con la voz, voz en off, narrador, ruido, ecualizador |

### 3.2 Motion graphics

| Área | Incluye |
|---|---|
| Catálogo | 940 piezas: fondos, cristal, notificaciones, mensajes, llamadas, carruseles, productos, datos, mapas, cortinas, clics, textos y más |
| Formas | Formas, línea y figura libres, iconos y emojis. Se pueden rellenar con una foto |
| Personalizar | Textos, colores, fotos con encuadre, logo propio, letra, partes de la pieza en capas. Fotos (también las de ejemplo) e iconos se cambian desde el panel |
| Proyectos listos | 26, con sus capas en el timeline y su audio |
| Proyectos en capas sueltas | Tres anuncios de sonidos y uno de una app de música: formas, textos y fotos con nombre y fotogramas clave, cada uno con su ficha en `docs/recetas` |
| Propiedades por capa | Resplandor, sombra, desenfoque, brillo, contraste, saturación y tono en textos, formas y piezas; las cinco últimas también en videos y fotos. Todas animables, igual que los colores |
| Crear sin técnica | «A mi manera»: escenas, textos y ritmo; guardar proyectos base y elementos propios |
| VFX de recorte | 24 entradas y salidas de reel: warps, brillos, rejillas de píxeles y tirones |
| Crear con código | Piezas propias con un guion de lienzo, efectos con fórmulas, plugins y todo lo de fábrica: [docs/PROGRAMAR.md](docs/PROGRAMAR.md) |
| Video con código | Sistema propio (sin Remotion, MIT): un `.mjs` con la composición se convierte en proyecto (`primecut_codigo`, `cli codigo`), un video por fila de una tabla, `--vigilar` para verlo en la ventana al guardar y el módulo «Código» para escribirlo en la aplicación y verlo en el visor; capa «HTML animado» con `@keyframes` y JavaScript (GSAP, anime.js, lienzos) con el reloj del video, aislado y pintado cuadro a cuadro |

### 3.3 Proyecto, ajustes y ayuda

| Función | Detalle |
|---|---|
| Inicio | Video nuevo, seguir el último, miniaturas y, en los tres puntos de cada uno, abrir, renombrar, duplicar, borrar a la papelera o añadir a un proyecto de los espacios |
| Guardado | Automático, o preguntando al cerrar y al cambiar de proyecto; recuperación tras un cierre brusco |
| Configuración del video | Nombre, formato, resolución, fotogramas por segundo, logo, reunir en carpeta, copia |
| Espacios y equipo | Un espacio tiene proyectos; un proyecto, carpetas; y en ellas van los videos, por portadas o en columnas por estado, con cliente, responsable, fecha e historial de cambios. «Mi espacio» sin cuenta; espacios de equipo (dueño, edita, solo mira), proyectos por turnos y videos para el cliente, con «Entrar con Google» y el Drive de cada persona, sin servidor propio |
| Macros | Grabar lo que se hace en un clip y repetirlo en otros de una vez (`Ctrl+Mayús+M`, `Alt+1` a `Alt+9`); ocho ya hechos |
| Ajustes | General, apariencia, guardado, edición, exportación, atajos y ayuda |
| Ayuda | Temas cortos con buscador, dentro de Ajustes |

### 3.4 Agentes y consola

Consola, servidor MCP y skill para crear y editar proyectos sin abrir la interfaz, con configuración para Claude Code, Gemini CLI, Codex, OpenCode, Cursor y VS Code. El MCP y la skill también en inglés (`PRIMECUT_IDIOMA=en`, skill `primecut-en`); los nombres de las órdenes siguen en español.

Un agente que vea imágenes puede **recrear un video de referencia**: analiza el original (cortes, golpes, cuadros, colores, audio), monta capas con todas sus propiedades y fotogramas clave, ve cuadros pintados por la propia aplicación y los compara con el original. No oye el audio y no hace lo que la aplicación no tiene. Los instaladores lo traen; Node se descarga solo la primera vez que hace falta, y quien ya lo tenía lo conserva.

En la web, «Conecta tu IA» (primecutpro.app/conectar) da un texto para pegar en Codex, Claude, OpenCode y otras: instala la aplicación si falta, añade el MCP y copia las skills. La orden automática es solo para Windows.

El agente usa además las funciones de la aplicación sobre un proyecto (transcribir, subtítulos, narrador, silencios, estabilizar, invertir, congelar, seguimiento, reencuadre, compuestos y exportar) sin abrir la ventana, y encuentra los proyectos de «Tus videos». Quedan fuera: grabar con el micrófono, crear sonidos con ElevenLabs, descargar el modelo de voz y las preferencias.

### 3.5 Fuera de alcance

| Qué | Estado |
|---|---|
| Grabar pantalla o cámara | Descartado |
| Versión para Mac | Hecha, en beta: se instala y se abre en un Mac de GitHub cada vez que se arma (ver §10 y `mac/LEEME.md`) |
| Versión para Linux | Hecha, en beta: AppImage y .deb; se instala y se usa en un Linux de GitHub cada vez que se arma (ver §10) |
| Código abierto para que otros creen elementos | Hecho: MIT desde el 8/12/2026 (ver `CONTRIBUTING.md`) |
| Móvil, nube propia | No |
| Editar varias personas a la vez el mismo proyecto | No: se edita por turnos |
| RAW de cine (BRAW, R3D) | No: piden los programas cerrados de cada marca. El ProRes RAW se abre con el FFmpeg incluido |
| Seguimiento de cámara 3D | No por ahora |

## 4. Experiencia de uso

**Flujo de corte:** abrir → arrastrar videos → cortar con el teclado → `Ctrl+E`.

**Flujo de anuncio:** proyecto listo → cambiar textos, colores y logo → exportar.

```
┌──────────────────────────────────────────────────────────────────┐
│ Inicio · Proyecto · Importar · Guardar · Añadir…  Ajustes Exportar│
├──────────────┬──────────────────────────────┬────────────────────┤
│  Biblioteca  │            Visor             │  Panel de ajustes  │
│  (según lo   │                              │  de lo elegido     │
│  que añades) │       00:01:24:12  ▶         │                    │
├──────────────┴──────────────────────────────┴────────────────────┤
│  Herramientas · Timeline: regla, pistas, miniaturas y ondas      │
└──────────────────────────────────────────────────────────────────┘
```

**Lenguaje visual:** oscuro por defecto (claro y según el sistema), un solo color de acento, Inter, números tabulares, iconos Lucide, tamaños de interfaz de 75, 85 y 100 %.

**Idioma:** español e inglés: sigue el del sistema y se elige en Ajustes. Los textos de los videos no se traducen.

**Timeline**: barra horizontal para desplazarlo.

**Panel derecho**: pestañas por intención. Piezas y textos: Contenido, Estilo, Animar y Más. Video: Básico, Color, Audio, Animar y Más.

**Pendiente:** seguir simplificando la experiencia de uso con lo que indique el usuario.

## 5. Arquitectura

```
┌──────────── Prime Cut Pro (C# / .NET 10, WPF) ────────────┐
│  WebView2                                                 │
│  ┌──────────── React + TypeScript ───────────────┐        │
│  │ Interfaz · timeline · visor (WebCodecs)       │        │
│  │ Dibujo de piezas · modelo del proyecto        │◄───────┼── agent/ (consola y MCP)
│  └───────────────▲───────────────────────────────┘        │      usa el mismo modelo
│                  │ mensajes JSON                          │
│  PrimeCut.App: archivos, proyectos, sonidos, voz             │
│  PrimeCut.Engine: análisis, plan y exportación               │
└──────────────────┼────────────────────────────────────────┘
                   ▼
          FFmpeg / FFprobe (procesos aparte)
```

| Capa | Elección | Motivo |
|---|---|---|
| Ventana | WPF + WebView2 | Ligera; WebView2 viene con Windows 11 |
| Interfaz | React, TypeScript, Vite, Zustand | Estado simple y rápido |
| Preview | WebCodecs, canvas, Web Audio | Precisión de cuadro |
| Piezas | Canvas 2D | La misma función dibuja la miniatura, el visor y la exportación |
| Motor | FFmpeg externo | Casi cualquier formato; si falla no tumba la aplicación |
| Proyecto | JSON `.primecut`, tiempos en segundos | Legible y fácil de generar |

**Datos del usuario:** proyectos, sonidos y archivos generados en `Documentos\Prime Cut Pro`; caché y modelo de voz en `%LOCALAPPDATA%\Prime Cut Pro`.

**Mac y Linux:** el mismo programa (`src/PrimeCut.Mac` compila los archivos de `PrimeCut.App` con sustitutos de lo que solo hay en Windows) corre en modo servidor y una ventana de Electron (`mac/`) abre la interfaz en su Chromium. Diálogos, portapapeles y voz usan los del sistema (`osascript`/`say` en Mac; `zenity`/`kdialog`, `wl-copy`/`xclip` y `espeak-ng` en Linux).

**Internet:** solo para letras del catálogo, contornos de mapas (la primera vez), avisar de versiones y las descargas bajo demanda que pide la persona: el modelo de subtítulos, Node para la IA (el oficial, comprobado por su huella, también en Mac y Linux) y los sonidos de un catálogo remoto si se configura uno. El resto funciona sin conexión.

## 6. Exportación

| Modo | Qué hace | Precisión | Cuándo |
|---|---|---|---|
| Instantáneo | Copia sin recodificar | El corte salta al keyframe cercano | Borradores y recortes grandes |
| Sin recodificar | Recodifica solo los bordes de cada corte | Al cuadro | Un H.264 con el mismo tamaño |
| Recodificar | Todo, con GPU si responde | Al cuadro | Textos, piezas, efectos, mezcla de fuentes |

- **Video:** MP4 (H.264, HEVC, AV1), MOV (H.264, HEVC, ProRes, DNxHR), MKV, WebM (VP9, AV1), AVI, MXF y GIF.
- **Audio:** MP3, M4A, WAV, FLAC y Opus.
- HDR: se conserva en HEVC de 10 bits, con textos, piezas y capas encima; los tramos con filtros, efectos, movimiento, fusiones o cristal sobre el video salen en color normal, y el visor enseña color normal.
- Preajustes, cola, exportar solo un tramo, capítulos desde marcadores. Nunca se sobrescribe un archivo.
- Codificadores de GPU (NVENC, Quick Sync, AMF) comprobados al arrancar; si fallan, CPU.

## 7. Rendimiento

Medido el 27 de noviembre de 2026 en un i5-7300U (2 núcleos), Intel HD 620 y 16 GB, con video sintético 1080p30.

| Operación | Velocidad | 10 min de video |
|---|---|---|
| Copia sin recodificar | 12,6x o más | menos de 1 min |
| H.264 Quick Sync | 3,0x | 3 min 20 s |
| H.264 CPU | 1,2x | 8 min |
| AV1 CPU | 0,7x | 15 min |
| ProRes CPU | 0,1x | 1 h 15 min |

### Metas, medidas el 8 de diciembre de 2026

Mismo portátil, versión en desarrollo (1.5.x), autoprueba `perf` con un video sintético de 10 minutos 1080p30 (veinte
cortes que dejan 6 min 40 s) y la memoria medida desde fuera (`tests/autoprueba.ps1` lanza la misma prueba).

| Métrica | Meta | Medido | |
|---|---|---|---|
| Abrir la aplicación | < 2 s | Ventana a los 2,6 s; la interfaz, 1,6 s después | No llega |
| Importar y poder cortar | < 2 s | 1,9 s (análisis completo: 10 s) | Sí |
| Respuesta a un corte | < 50 ms | 3 ms el más lento | Sí |
| Preview 1080p | 30 fps sin saltos | 163 cuadros en 6 s, 0 perdidos, 0 atascos | Casi (27 fps de media al arrancar la reproducción) |
| Memoria | < 800 MB con 1 hora | 1.413 MB de pico con 10 min, contando WebView2 y el FFmpeg de la exportación | No llega |

| Exportar los 6 min 40 s | Tiempo | Velocidad |
|---|---|---|
| Instantáneo (copia) | 62 s | 6,4x |
| Sin recodificar (bordes) | 72 s | 5,6x |
| Recodificar H.264 alta | 155 s | 2,6x |

Lo que queda por mejorar: el arranque (la ventana espera a WebView2) y la memoria de la interfaz con proyectos largos.

## 8. Calidad

| Qué | Cómo |
|---|---|
| Modelo (cortes, proyecto, piezas, preferencias) | `npm test` en `ui/` |
| Consola y MCP | `node --test agent/agent.test.ts` |
| Aplicación completa | Autopruebas dentro de la ventana (`--selftest`) y guiones de `tests/`; `tests/autoprueba.ps1` las lanza y falla si una comprobación no sale |
| En cada subida (GitHub Actions) | Tipos, linter, todas las pruebas, compilación y la aplicación entera abierta con la autoprueba `home` |
| Mac y Linux (a mano, Actions) | «Versión para Mac» y «Versión para Linux» arman los paquetes y los prueban: se instala el `.dmg` o el `.deb`, se abre la ventana y se usa de principio a fin (importar, montar, subtítulos, exportar en siete formatos); en Mac, también se actualiza sola. Quedan capturas |

## 9. Distribución y derechos

- Instalador por usuario, sin permisos de administrador, hecho con Inno Setup (bienvenida, carpeta, progreso y final); un solo instalador, con FFmpeg dentro (GPL: si se reparte, hay que cumplir su licencia). La aplicación baja sola las versiones nuevas y las instala al cerrarse (desde la 1.9.2; se puede apagar): sigue una descarga cortada, no gasta datos en conexiones de uso medido y, si el instalador falla, queda la versión que había.
- Repositorio público en GitHub (Willksoft/primecut), código abierto con licencia MIT desde el 8/12/2026; el material de terceros y la marca quedan fuera (`AVISOS-DE-TERCEROS.md`).
- **Antes de vender:** el audio de `audios`, `audios-plantillas`, `sonidos-plantillas`, parte de `ejemplo/` y varios paquetes de sonido vienen de terceros. Van en el repositorio y en los instaladores, marcados en `AVISOS-DE-TERCEROS.md`; sin derechos no se puede vender.
- Mac: `.dmg` y `.zip` con FFmpeg dentro y firma local (ad hoc), sin notarizar (hace falta una cuenta de Apple Developer): la primera vez hay que permitirla en Privacidad y seguridad. Linux: `.AppImage` y `.deb` (el `.deb` instala FFmpeg y zenity); se pueden publicar en GitHub Releases y, más adelante, en Flathub o la Snap Store. Ninguno se publica sin pedirlo.
- Marcas de ejemplo genéricas; los iconos de aplicaciones son dibujos simplificados de marcas ajenas.
- H.264 y HEVC tienen patentes: revisar si se vende.

## 10. Pendiente

| Prioridad | Qué |
|---|---|
| 1 | Simplificar la experiencia de uso: falta decidir qué sobra o le cuesta (pantallas, botones, flujos) |
| 2 | Firmar el instalador: el guion está (`instalador/firmar.ps1`); falta comprar un certificado de firma de código |
| 3 | Microsoft Store: publicada desde el 2026-12-23; la 1.10.0 va en el segundo envío; cada versión nueva necesita su paquete MSIX y otro envío |
| 4 | Probar los plugins VST3 con efectos comerciales (solo se han probado con uno propio de prueba); instrumentos y VST2 quedan fuera |
| 5 | Repetir la prueba de recreación con DeepSeek (gasta créditos de su API) |
| 6 | HDR real en el visor, y HDR al exportar en los tramos con filtros o efectos sobre el video |
| 7 | Rendimiento: arranque por debajo de 2 s y menos memoria con proyectos largos (ver §7) |
| 8 | Probar en más equipos reales los paquetes de Mac y Linux |
| 9 | Modelos 3D: reproducir las animaciones que traen y leer los comprimidos (Draco) |
| 10 | Sonidos bajo demanda: el sistema funciona pero no hay catálogo publicado; falta decidir dónde alojar los sonidos |
| 11 | Video con código: exportarlo sin tener la aplicación instalada (hoy usa su exportación sin ventana, que no enseña nada en pantalla) |
| Después | Notarizar la de Mac (cuenta de Apple Developer), para que abra sin pedir permiso, y cambiar el cierre «Para Windows y Mac» de la promo cuando se publique |

Cerrado el 8/12/2026: versiones para Mac y Linux (en pruebas), MCP y skill en inglés, 24 VFX de recorte, registro de cambios (`CHANGELOG.md` y `CHANGELOG.en.md`), guía de programación (`docs/PROGRAMAR.md`), documentos del repositorio en español e inglés, licencia MIT, actualizaciones que se instalan solas, descarga completa (con FFmpeg) por defecto en la web, demo usable en el móvil, botón «Servir» para las IA con navegador (y `primecut_servidor`), recorte por luminosidad, unir/excluir, expresiones, máscara animada en videos y fotos, medición de rendimiento y la aplicación entera probada en cada subida. El rotoscopio se cubre con «Quitar fondo» y la máscara animada.

## 11. Riesgos

| Riesgo | Impacto | Respuesta |
|---|---|---|
| Derechos del material de terceros | Alto | Está marcado; sustituirlo por audio propio antes de vender |
| Equipos modestos: preview a saltos y exportación lenta con piezas | Medio | Medir de nuevo; la exportación sin videos ya la compone la interfaz |
| Demasiadas opciones para quien empieza | Medio | Simplificar la experiencia y apoyarse en proyectos listos |
| Videos de móvil con fps variable | Medio | Se usan los tiempos reales de cada cuadro; probar con más material |
| Depender de WebView2 y de FFmpeg instalado | Bajo | El instalador ya lleva FFmpeg dentro |

## 12. Cómo sabremos que funciona

- Limpiar un video de 10 minutos y exportarlo lleva menos de 5 minutos en total.
- Una persona nueva hace un anuncio con su logo a partir de un proyecto listo sin ayuda.
- Cero pérdidas de trabajo tras un cierre inesperado.
