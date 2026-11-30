# PRD — Prime Cut Pro

Editor de video para Windows: **cortar, ordenar y exportar, lo más rápido posible.**

| | |
|---|---|
| Versión | 0.1 (borrador para aprobar) |
| Fecha | 27 de noviembre de 2026 |
| Plataforma | Windows 10/11 x64 |
| Stack | C# (.NET 10) + WebView2 + React + TypeScript + FFmpeg |

## 1. Problema

- Final Cut Pro solo existe en Mac.
- CapCut y similares cargan efectos, plantillas, nube y cuentas que estorban a quien solo quiere cortar.
- Exportar suele recodificar todo el video, aunque solo se hayan quitado unos segundos.

## 2. Producto

Un editor local que abre al instante, se maneja casi todo con el teclado y, cuando el material lo permite, exporta **sin recodificar**.

**Usuario principal:** quien graba (YouTube, reels, cursos, entrevistas, reuniones, gameplay) y necesita limpiar y publicar el mismo día.

**Principios**

1. Velocidad antes que funciones. Si algo hace lenta la edición, no entra.
2. Nada bloquea la interfaz: importar, miniaturas, proxies y exportar van en segundo plano.
3. No destructivo: los archivos originales nunca se modifican.
4. Local: sin cuenta, sin nube, sin telemetría.
5. Interfaz limpia y silenciosa: el video es el protagonista.

## 3. Alcance

### Dentro de la v1

**P0: sin esto no hay producto**

| Área | Función |
|---|---|
| Importar | Arrastrar y soltar; MP4, MOV, MKV, WebM, AVI, MP3, WAV, M4A, PNG, JPG |
| Medios | Biblioteca del proyecto con miniatura, duración, resolución y códec |
| Preview | Reproducir, pausar, avanzar cuadro a cuadro, J/K/L, scrubbing |
| Timeline | Pista principal magnética (sin huecos, como Final Cut) |
| Corte | Dividir en el cursor, recortar bordes, borrar con cierre de hueco, marcar entrada/salida |
| Orden | Arrastrar para reordenar, copiar, pegar, duplicar |
| Historial | Deshacer y rehacer ilimitado |
| Audio | Forma de onda, volumen por clip, silenciar |
| Proyecto | Autoguardado, abrir recientes, reenlazar archivos movidos |
| Exportar | Modos Instantáneo, Inteligente y Completo (sección 6) |

**P1: completa la v1**

- Pistas de audio adicionales (música, voz en off) y separar audio de un clip.
- Segunda pista de video para insertos (B-roll) a pantalla completa, sin composición.
- Formato del lienzo: 16:9, 9:16, 1:1, 4:5, con encajar o rellenar.
- Cola de exportación con progreso, tiempo restante y cancelar.
- Presets: YouTube, Reels/TikTok, Original, Solo audio.
- Atajos configurables.

### Después de la v1

- Quitar silencios automáticamente (gran ahorro de tiempo; primer candidato).
- Cambio de velocidad.
- Normalizar volumen.
- Marcadores y exportar capítulos.

### Fuera de alcance

Efectos, transiciones, filtros, corrección de color, textos y títulos, stickers, keyframes, plantillas, IA generativa, nube, colaboración, móvil y Mac.

## 4. Experiencia de uso

**Flujo principal:** abrir → arrastrar videos → cortar con el teclado → `Ctrl+E` → listo.

### Distribución de la ventana

```
┌────────────────────────────────────────────────────────────┐
│  ● Proyecto sin título                          [Exportar] │
├──────────────┬──────────────────────────────┬──────────────┤
│              │                              │              │
│   Medios     │           Preview            │  Inspector   │
│              │                              │  (oculto si  │
│              │      00:01:24:12  ▶          │  no hay      │
│              │                              │  selección)  │
├──────────────┴──────────────────────────────┴──────────────┤
│  Timeline: regla · clips con miniaturas · forma de onda    │
└────────────────────────────────────────────────────────────┘
```

### Lenguaje visual

Sobrio, estilo premium de Apple, sin copiar su marca.

- Tema oscuro por defecto (claro en P1). Fondo casi negro, superficies en gris neutro.
- Un solo color de acento para selección, cursor de reproducción y botón principal.
- Tipografía Inter o Segoe UI Variable; números tabulares en los tiempos.
- Rejilla de 4/8 px, radios de 8 a 12 px, bordes de 1 px muy sutiles, material Mica en la barra de título.
- Animaciones de 120 a 200 ms, solo para explicar cambios; respetan "reducir movimiento".
- Iconos Lucide. SF Symbols no se usa: su licencia lo limita a plataformas de Apple.
- Estados vacíos que enseñan el siguiente paso.

### Atajos

| Acción | Tecla |
|---|---|
| Reproducir / pausar | `Espacio` |
| Retroceder / parar / avanzar | `J` `K` `L` |
| Un cuadro | `←` `→` |
| Corte anterior / siguiente | `↑` `↓` |
| Dividir | `S` o `Ctrl+B` |
| Entrada / salida | `I` `O` |
| Borrar y cerrar hueco | `Supr` |
| Recortar inicio / final hasta el cursor | `Q` `W` |
| Zoom del timeline | `Ctrl` + rueda |
| Ajustar timeline a la ventana | `Shift+Z` |
| Deshacer / rehacer | `Ctrl+Z` / `Ctrl+Shift+Z` |
| Exportar | `Ctrl+E` |

## 5. Arquitectura

```
┌──────────────── Corte.exe (C# / .NET 10) ────────────────┐
│  Ventana nativa + WebView2                               │
│  ┌────────────── React + TypeScript ──────────────┐      │
│  │ UI · timeline (canvas) · preview (WebCodecs)   │      │
│  └───────────────▲────────────────────────────────┘      │
│                  │ mensajes JSON tipados                 │
│  Núcleo C#: proyecto · análisis · miniaturas · ondas     │
│             proxies · planificador de exportación        │
└──────────────────┼───────────────────────────────────────┘
                   ▼
          FFmpeg / FFprobe (procesos aparte)
```

| Capa | Elección | Motivo |
|---|---|---|
| Contenedor | WPF + WebView2 | C# nativo, ligero; WebView2 ya viene en Windows 11 |
| UI | React, TypeScript, Vite, Zustand | Estado simple y rápido |
| Timeline | Canvas propio | El DOM no escala con cientos de clips |
| Preview | WebCodecs + canvas + Web Audio | Precisión de cuadro y decodificación por GPU |
| Motor | FFmpeg como proceso externo | Cubre casi cualquier formato; si falla no tumba la app |
| Proyecto | JSON (`.corte`) con tiempos en fracciones enteras | Legible y sin errores de redondeo |

**Proxies:** solo cuando el original no se pueda reproducir con fluidez (4K, HEVC 10 bits, ProRes, GOP muy largo). 540p H.264, en segundo plano. La exportación usa siempre el original.

> Nota: .NET 8 dejó de tener soporte el 10 de noviembre de 2026, por eso se usa .NET 10 (LTS).

## 6. Exportación

### Tres modos

| Modo | Qué hace | Precisión | Cuándo |
|---|---|---|---|
| **Instantáneo** | Copia el video sin recodificar | El corte salta al keyframe cercano | Borradores y recortes grandes |
| **Inteligente** (por defecto si aplica) | Copia casi todo y recodifica solo los bordes de cada corte | Al cuadro | Misma resolución, fps y códec que el original |
| **Completo** | Recodifica todo con GPU (o CPU) | Al cuadro | Cambiar formato, códec, tamaño o mezclar fuentes distintas |

La app elige el modo más rápido posible y dice por qué cuando no puede usar uno.

### Formatos

"Todos los formatos" significa en la v1 esta lista:

| Contenedor | Video | Audio | Velocidad esperada en este PC |
|---|---|---|---|
| MP4 | H.264, HEVC | AAC | Rápida (GPU) |
| MP4 / WebM | AV1 | AAC / Opus | Muy lenta (CPU) |
| MOV | H.264, HEVC | AAC, PCM | Rápida (GPU) |
| MOV | ProRes | PCM | Muy lenta (CPU) |
| MOV / MXF | DNxHR | PCM | Lenta (CPU) |
| MKV | H.264, HEVC, AV1 | AAC, Opus, FLAC | Según el códec |
| WebM | VP9 | Opus | Lenta (CPU) |
| AVI | MPEG-4 | MP3 | Media (CPU) |
| GIF | GIF | — | Solo clips cortos |
| Solo audio | — | MP3, M4A, WAV, FLAC, Opus | Rápida |

**Opciones:** resolución (original, 4K, 1080p, 720p), fps, calidad (Alta, Media, Ligera o bitrate manual) y tamaño estimado antes de exportar.

**Codificadores:** se detectan al arrancar con una prueba real (NVENC, Quick Sync, AMF) y se cae a CPU si fallan.

## 7. Rendimiento

### Medido en este equipo

i5-7300U (2 núcleos), Intel HD 620, 16 GB, FFmpeg 8.1.1. Video sintético 1080p30 de 20 s; con material real los números pueden variar.

| Operación | Velocidad | 10 min de video tardan aprox. |
|---|---|---|
| Copia sin recodificar | 12,6x o más | menos de 1 min |
| H.264 Quick Sync | 3,0x | 3 min 20 s |
| Generar proxy 540p | 3,1x | 3 min 15 s |
| HEVC Quick Sync | 1,9x | 5 min |
| H.264 CPU (x264 veryfast) | 1,2x | 8 min |
| AV1 CPU | 0,7x | 15 min |
| ProRes CPU | 0,1x | 1 h 15 min |

La cifra de copia está limitada por el arranque del proceso en un archivo tan corto. VP9 por Quick Sync falló en la prueba, así que VP9 va por CPU.

**Consecuencia de diseño:** en este hardware la velocidad se gana **evitando recodificar**. Por eso el modo Inteligente es el corazón del producto.

### Metas de la v1 (en este equipo)

| Métrica | Meta |
|---|---|
| Abrir la app | < 2 s |
| Importar un video y poder cortarlo | < 2 s (miniaturas y onda llegan después) |
| Respuesta a un corte | < 50 ms |
| Preview 1080p | 30 fps sin saltos, también al cruzar cortes |
| Memoria con proyecto de 1 hora | < 800 MB |
| Exportar 10 min en modo Instantáneo | < 30 s |
| Exportar 10 min en modo Inteligente (20 cortes) | < 60 s |
| Exportar 10 min en modo Completo H.264 1080p | < 4 min |

## 8. Plan de entregas

| Fase | Entrega | Se aprueba cuando |
|---|---|---|
| **0. Prueba técnica** | Preview con cortes en WebCodecs y exportación Inteligente de un H.264 | Sin saltos visibles y audio sincronizado con material real |
| **1. Núcleo** | Shell C# + React, importar, preview, timeline, cortes, deshacer | Se edita un video completo con el teclado |
| **2. Exportación** | Tres modos, formatos principales, progreso y cola | Los archivos abren en VLC, navegador y YouTube |
| **3. Pulido** | Audio extra, B-roll, lienzos, autoguardado, diseño final | Se cumplen las metas de rendimiento |
| **4. Distribución** | Todos los formatos, instalador, atajos configurables | Instala y funciona en un PC limpio |

**Requisito previo:** instalar el SDK de .NET 10 (este PC solo tiene el runtime de .NET 8). Node 24 y FFmpeg 8.1.1 ya están.

## 9. Riesgos

| Riesgo | Impacto | Respuesta |
|---|---|---|
| El modo Inteligente produce saltos o archivos que algunos reproductores no leen | Alto | Probarlo en la fase 0; si falla, usar modo Completo en ese caso |
| Videos de móvil con fps variable desincronizan el audio | Alto | Detectarlo al importar y tratar los tiempos reales por cuadro |
| WebCodecs no decodifica un códec | Medio | Proxy automático |
| CPU de 2 núcleos saturada por tareas de fondo | Medio | Una tarea pesada a la vez, con prioridad baja y pausa al reproducir |
| Licencias de FFmpeg (GPL) y patentes H.264/HEVC si se vende | Medio | Decidir la distribución antes de la fase 4 |
| "Final Cut" y "CapCut" son marcas ajenas | Bajo | Nombre propio y diseño original |

## 10. Cómo sabremos que funciona

- Limpiar un video de 10 minutos y exportarlo lleva menos de 5 minutos en total.
- Una persona nueva hace su primer corte y exporta sin ayuda.
- Cero pérdidas de trabajo tras un cierre inesperado.

## 11. Decisiones pendientes

Si no se indica otra cosa, se aplica la propuesta.

| Pregunta | Propuesta |
|---|---|
| ¿Nombre? | Prime Cut Pro (elegido) |
| ¿Uso personal o para vender? | Personal primero |
| ¿B-roll en la v1? | Sí, como P1 |
| ¿Textos o subtítulos? | No en la v1 |
| ¿Idioma de la interfaz? | Español, preparado para inglés |
