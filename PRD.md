# PRD — Prime Cut Pro

**Dale vida a tus ideas.** Editor de video para Windows para cortar rápido y crear videos animados sin saber de motion graphics.

| | |
|---|---|
| Versión del documento | 1.0 (sustituye al borrador 0.1 del 27 de noviembre de 2026) |
| Fecha | 8 de diciembre de 2026 |
| Versión publicada | 1.0.0 (lo marcado «sin publicar» está en el código, todavía sin instalador) |
| Plataforma | Windows 10/11 x64 |
| Tecnología | C# (.NET 10) + WPF + WebView2 · React + TypeScript · FFmpeg |

Cómo se usa cada función está en el [README](README.md). Este documento dice qué es el producto, para quién, qué incluye, qué no y qué falta.

## 1. Problema

- Final Cut Pro solo existe en Mac.
- Los editores sencillos obligan a cuenta y nube; los profesionales exigen saber mucho.
- Hacer un anuncio animado (interfaces, notificaciones, textos al ritmo) pide After Effects y horas de trabajo.
- Exportar suele recodificar todo el video aunque solo se hayan quitado unos segundos.

## 2. Producto

Un editor local que junta dos cosas:

1. **Corte rápido**: timeline magnético, teclado y exportación sin recodificar cuando el material lo permite.
2. **Motion graphics ya hechos**: un catálogo de piezas animadas y proyectos completos que se personalizan cambiando textos, colores, fotos y logo.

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
| Imagen | Formato 16:9, 9:16, 1:1 y 4:5; encuadre; velocidad y curvas; congelar e invertir |
| Efectos | Transiciones, efectos fijos y en movimiento, LUTs, color, fusión, croma, máscaras, perspectiva, estabilizar. Sobre un elemento es solo suyo; en un hueco, capa de ajuste. Glow y brillo quietos y ajustables *(sin publicar)* |
| Animación | Entradas, salidas, mientras dura, fotogramas clave, seguimiento, reencuadre automático. Capas que siguen a otra, recorte con otra capa y curvas por tramo. Cualquier propiedad con sus claves y su curva, anclaje, estirado, inclinación, recortar trazos y repetidor. Trayectorias curvas, orientación, desenfoque de movimiento en claves y cristal en formas y cajas. Pluma con transformación de figuras, deformadores, máscara animada en textos y formas y fuerza animada de efectos. Animadores de letras con selector y módulos Materiales y Animaciones *(sin publicar)*. Recorte con otra capa por luminosidad, unir y excluir (formas combinadas), expresiones por propiedad (`wiggle`, `loopOut`, `time`…) y máscara animada en videos y fotos *(sin publicar)* |
| Materiales *(sin publicar)* | Metal, cristal, cristal líquido, iridiscente, desenfocado, borde de luz y manchas de color en textos y formas, animables |
| Luz y cristal *(sin publicar)* | Doce elementos de interfaz con brillo y liquid glass, y seis fondos |
| Texto | 58 estilos, animaciones, miles de letras, subtítulos `.srt` y automáticos desde la voz |
| Audio | Biblioteca propia, fundidos, música que baja con la voz, voz en off, narrador, ruido, ecualizador |

### 3.2 Motion graphics

| Área | Incluye |
|---|---|
| Catálogo | 846 piezas: fondos, cristal, notificaciones, mensajes, llamadas, carruseles, productos, datos, mapas, cortinas, clics, textos y más |
| Formas | Formas, línea y figura libres, iconos y emojis. Se pueden rellenar con una foto *(sin publicar)* |
| Personalizar | Textos, colores, fotos con encuadre, logo propio, letra, partes de la pieza en capas. Fotos (también las de ejemplo) e iconos se cambian desde el panel *(sin publicar)* |
| Proyectos listos | 26, con sus capas en el timeline y su audio |
| Proyectos en capas sueltas *(sin publicar)* | Tres anuncios de sonidos y uno de una app de música: formas, textos y fotos con nombre y fotogramas clave, cada uno con su ficha en `docs/recetas` |
| Propiedades por capa *(sin publicar)* | Resplandor, sombra, desenfoque, brillo, contraste, saturación y tono en textos, formas y piezas; las cinco últimas también en videos y fotos. Todas animables, igual que los colores |
| Crear sin técnica | «A mi manera»: escenas, textos y ritmo; guardar proyectos base y elementos propios |

### 3.3 Proyecto, ajustes y ayuda

| Función | Detalle |
|---|---|
| Inicio | Proyecto nuevo, seguir el último, miniaturas, duplicar, renombrar, borrar a la papelera |
| Guardado *(preguntar: sin publicar)* | Automático, o preguntando al cerrar y al cambiar de proyecto; recuperación tras un cierre brusco |
| Configuración del proyecto *(sin publicar)* | Nombre, formato, resolución, fotogramas por segundo, logo, reunir en carpeta, copia |
| Ajustes *(sin publicar)* | General, apariencia, guardado, edición, exportación, atajos y ayuda |
| Ayuda *(sin publicar)* | Temas cortos con buscador, dentro de Ajustes |

### 3.4 Agentes y consola *(sin publicar)*

Consola, servidor MCP y skill para crear y editar proyectos sin abrir la interfaz, con configuración para Claude Code, Gemini CLI, Codex, OpenCode, Cursor y VS Code.

Un agente que vea imágenes puede **recrear un video de referencia**: analiza el original (cortes, golpes, cuadros, colores, audio), monta capas con todas sus propiedades y fotogramas clave, ve cuadros pintados por la propia aplicación y los compara con el original. No oye el audio y no hace lo que la aplicación no tiene. El instalador no lo incluye.

*(Sin publicar)* El agente usa además las funciones de la aplicación sobre un proyecto (transcribir, subtítulos, narrador, silencios, estabilizar, invertir, congelar, seguimiento, reencuadre, compuestos y exportar) sin abrir la ventana, y encuentra los proyectos de «Tus proyectos». Quedan fuera: grabar con el micrófono, crear sonidos con ElevenLabs, descargar el modelo de voz y las preferencias.

### 3.5 Fuera de alcance

| Qué | Estado |
|---|---|
| Quitar el fondo sin pantalla verde | Descartado |
| Grabar pantalla o cámara | Descartado |
| Versión para Mac | Aplazada (ver §10) |
| Código abierto para que otros creen elementos | Hecho: MIT desde el 8/12/2026 (ver `CONTRIBUTING.md`) |
| Móvil, nube, colaboración en línea | No |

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

**Idioma:** español.

**Timeline** *(sin publicar)*: barra horizontal para desplazarlo.

**Panel derecho** *(sin publicar)*: pestañas por intención. Piezas y textos: Contenido, Estilo, Animar y Más. Video: Básico, Color, Audio, Animar y Más.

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

**Internet:** solo para letras del catálogo, contornos de mapas (la primera vez) y bajar el modelo de subtítulos. El resto funciona sin conexión.

## 6. Exportación

| Modo | Qué hace | Precisión | Cuándo |
|---|---|---|---|
| Instantáneo | Copia sin recodificar | El corte salta al keyframe cercano | Borradores y recortes grandes |
| Sin recodificar | Recodifica solo los bordes de cada corte | Al cuadro | Un H.264 con el mismo tamaño |
| Recodificar | Todo, con GPU si responde | Al cuadro | Textos, piezas, efectos, mezcla de fuentes |

- **Video:** MP4 (H.264, HEVC, AV1), MOV (H.264, HEVC, ProRes, DNxHR), MKV, WebM (VP9, AV1), AVI, MXF y GIF.
- **Audio:** MP3, M4A, WAV, FLAC y Opus.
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

## 9. Distribución y derechos

- Instalador por usuario, sin permisos de administrador; variante con FFmpeg dentro (GPL: si se reparte, hay que cumplir su licencia). La aplicación avisa de versiones nuevas y, con «Actualizar», baja el instalador y la instala al cerrarse.
- Repositorio público en GitHub (Willksoft/primecut), código abierto con licencia MIT desde el 8/12/2026; el material de terceros y la marca quedan fuera (`AVISOS-DE-TERCEROS.md`).
- **Antes de vender o publicar:** el audio de `audios-plantillas`, parte de `ejemplo/` y varios paquetes de sonido vienen de terceros. No van en el instalador y no se deben repartir sin derechos.
- Marcas de ejemplo genéricas; los iconos de aplicaciones son dibujos simplificados de marcas ajenas.
- H.264 y HEVC tienen patentes: revisar si se vende.

## 10. Pendiente

| Prioridad | Qué |
|---|---|
| 1 | Simplificar la experiencia de uso: falta decidir qué sobra o le cuesta (pantallas, botones, flujos) |
| 2 | Publicar una versión con lo nuevo (instalador), cuando se pida |
| 3 | Firmar el instalador: el guion está (`instalador/firmar.ps1`); falta comprar un certificado de firma de código |
| 4 | Microsoft Store: el primer envío espera la certificación de Microsoft |
| 5 | Interfaz en inglés: unos 4.100 textos en 143 componentes y 921 nombres de piezas |
| 6 | Repetir la prueba de recreación con DeepSeek (gasta créditos de su API) |
| 7 | Motion que aún no hay: marionetas (puppet) y convertir una pieza del catálogo en capas sueltas editables |
| 8 | Rendimiento: arranque por debajo de 2 s y menos memoria con proyectos largos (ver §7) |
| 9 | Cambiar el cierre «Para Windows y Mac» de la promo mientras no exista la de Mac |
| Después | Mac: Electron con el motor en C#, empezando por separar la lógica de la ventana. Hace falta alguien con un Mac para probar |

Cerrado el 8/12/2026: licencia MIT, actualizaciones que se instalan solas, descarga completa (con FFmpeg) por defecto en la web, demo usable en el móvil, botón «Servir» para las IA con navegador (y `primecut_servidor`), recorte por luminosidad, unir/excluir, expresiones, máscara animada en videos y fotos, medición de rendimiento y la aplicación entera probada en cada subida. El rotoscopio se cubre con «Quitar fondo» y la máscara animada.

## 11. Riesgos

| Riesgo | Impacto | Respuesta |
|---|---|---|
| Derechos del material de terceros | Alto | No distribuirlo; sustituirlo por audio propio antes de vender |
| Equipos modestos: preview a saltos y exportación lenta con piezas | Medio | Medir de nuevo; la exportación sin videos ya la compone la interfaz |
| Demasiadas opciones para quien empieza | Medio | Simplificar la experiencia y apoyarse en proyectos listos |
| Videos de móvil con fps variable | Medio | Se usan los tiempos reales de cada cuadro; probar con más material |
| Depender de WebView2 y de FFmpeg instalado | Bajo | El instalador avisa; hay variante con FFmpeg |

## 12. Cómo sabremos que funciona

- Limpiar un video de 10 minutos y exportarlo lleva menos de 5 minutos en total.
- Una persona nueva hace un anuncio con su logo a partir de un proyecto listo sin ayuda.
- Cero pérdidas de trabajo tras un cierre inesperado.
