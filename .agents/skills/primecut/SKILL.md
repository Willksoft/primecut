---
name: primecut
description: Crea y edita proyectos de video de Prime Cut Pro (.primecut) y recrea videos de referencia en capas editables, con formas, textos, fotos, piezas animadas, fotogramas clave y sonido, mediante el servidor MCP `primecut` o la consola `node agent/cli.ts`. Úsala cuando pasen un video para recrearlo, o pidan un video, anuncio, promo, intro, reel, carrusel, notificaciones animadas o cambios en un proyecto de Prime Cut Pro.
---

# Prime Cut Pro para agentes

Editor de video para Windows. Tú montas el proyecto (`.primecut`), miras cómo queda, lo corriges y, si te lo piden, lo exportas; la persona lo retoca en la aplicación. Se trabaja sobre un **archivo** o sobre la **aplicación abierta**.

## Empieza por aquí

- **MCP**: usa las herramientas `primecut_*`. `tools/list` trae el **perfil compacto** (lo imprescindible y `primecut_mas`, la puerta que lista, detalla o ejecuta cualquier otra orden). Llamar a una orden por su nombre funciona aunque no salga en la lista. Con `--todas` (o `PRIMECUT_MCP_TODAS=1`) sale la lista completa.
- **Consola**: `node agent/cli.ts ayuda` (en la aplicación instalada, `node "%LOCALAPPDATA%\Programs\Prime Cut Pro\agent\primecut.mjs"`). Listas con `|`; `\n` es salto de línea.
- **Al empezar un video**: lee SOLO `primecut_guia` con `tema: "recrear"`. Para el detalle, `recrear-detalle`; para ir con menos pasos, `rapido`.
- **Si algo no responde**: `primecut_diagnostico` y `tema: "problemas"`.
- **En inglés**: `PRIMECUT_IDIOMA=en` (skill `primecut-en`).
- **El detalle de cualquier orden** (datos y tipos, siempre al día): `primecut_guia` con `tema: "herramientas"` y, si quieres una sola, `herramienta: "primecut_capas"`.

## Recrear un video: borrador → corregir → revisar

1. **Borrador** con `primecut_borrador {video, proyecto}` (1 a 4 minutos): deja montado lo que se puede medir solo (fondos, figuras y su movimiento, orbes, iconos, campos de puntos, textos con su segundo y audio) y dice en `porHacer` qué falta.
2. **Corrige** mirando con `primecut_comparar`: lo de `porHacer`, textos mal leídos, letra y piezas que falten (`primecut_catalogo`, `primecut_crear_pieza`). Antes de animar, `primecut_cadencia` dice qué cuadros traen imagen nueva (muchos videos de 60 van a 12, 16 o 24) y dónde están los cortes: mide y compara esos cuadros exactos (`cuadros`).
3. **Revisa** con `primecut_revisar {proyecto, referencia}` hasta que apruebe, cuatro vueltas como mucho; termina con `primecut_fidelidad`.

Con otros agentes: `primecut_estudiar` (el video entero en una llamada), `primecut_escenas` (un proyecto y un encargo por escena) y `primecut_unir`. El recorrido a mano (analizar → medir → muestrario → capas → seguir → comparar) está en `recrear`.

## Órdenes (todas siguen disponibles)

- **Guía y estado:** `primecut_guia`, `primecut_diagnostico`, `primecut_mas`.
- **Referencia:** `primecut_borrador`, `primecut_analizar_video`, `primecut_estudiar`, `primecut_cuadros_video`, `primecut_cadencia`, `primecut_ajustar`, `primecut_medir`, `primecut_seguir`, `primecut_color`, `primecut_audio_del_video`.
- **Proyecto y montaje:** `primecut_nuevo`, `primecut_plantillas`, `primecut_desde_plantilla`, `primecut_proyectos`, `primecut_abrir`, `primecut_ajustes`, `primecut_duracion`, `primecut_ver`, `primecut_capas`, `primecut_crear_pieza`, `primecut_agregar_pieza`, `primecut_agregar_texto`, `primecut_agregar_medio`, `primecut_cambiar`, `primecut_quitar`, `primecut_logo`, `primecut_logo_sin_fondo`, `primecut_intro_logo`, `primecut_en_vivo`.
- **Catálogo y biblioteca:** `primecut_catalogo`, `primecut_muestrario`, `primecut_pieza`, `primecut_referencia`, `primecut_biblioteca`, `primecut_marca`.
- **Internet:** `primecut_web` (buscar, leer páginas, letras libres), `primecut_traer`.
- **Lo que hace la aplicación:** `primecut_acciones`, `primecut_quitar_fondo`, `primecut_exportar`, `primecut_lote`, `primecut_estimar`, `primecut_variantes`, `primecut_paquete`, `primecut_versiones`, `primecut_intercambio` (XML/EDL), `primecut_servidor` (la app para un navegador).
- **Interfaces, SVG y Lottie:** `primecut_interfaz`, `primecut_svg`, `primecut_lottie`.
- **Organizar y animar:** `primecut_organizar`, `primecut_estados`.
- **Mirar y revisar:** `primecut_ver_cuadros`, `primecut_comparar`, `primecut_revisar`, `primecut_fidelidad`.
- **Escenas en paralelo:** `primecut_escenas`, `primecut_unir`.

## Temas de la guía

`primecut_guia` con `tema:` devuelve el tema corto. Todos menos `piezas` (se genera del catálogo) son un archivo de `agent/skills/primecut/`:

- `recrear` — recorrido corto y prohibiciones. **Empieza aquí.**
- `recrear-detalle` — fiel a la referencia, método paso a paso y qué mirar.
- `rapido` — menos pasos y menos contexto.
- `lecciones` — prompt maestro y medir la referencia; `lecciones-tipografia`, `lecciones-texto`, `lecciones-exportar`.
- `estandares` — tiempos, entradas y composición con números.
- `tecnicas` — recetario de plantillas (curvas, escalonado, títulos cinéticos, transiciones, rótulos, logos) con sus campos.
- `formato` — cómo es un archivo `.primecut`.
- `problemas` — cada error y su arreglo.
- `piezas` — catálogo de motion graphics por grupos (generado).
- `sonidos` — sonidos y música de la biblioteca.
- `capas` — tipos, propiedades, claves y animación; `capas-3d`, `capas-animadores`, `capas-avanzado` (materiales, máscaras, transiciones).
- `personas` — quitar el fondo y pasar capas por detrás.
- `biblioteca` — elementos, estilos y plantillas reutilizables.
- `plugins` — herramientas con ajustes (`primecut_plugins`): usarlas con `plugin`, crear y compartir `.pcp`.
- `grupos` — partículas, botones, luz y cristal.
- `montar` — un video desde cero.
- `acciones` — lo que hace la aplicación con `primecut_acciones`.
- `en-vivo` — manejar la aplicación abierta.
- `fallos` — qué hacer si algo falla.
- `revisar` — revisar, medir y volver atrás.
- `saber` — cosas que conviene saber.
- `limites` — lo que no se puede desde aquí.
- `crear` — pieza propia con código; `crear-ejemplos`.
- `interfaces` — componentes de interfaz, temas y gestos animados.
- `svg` — meter SVG (por ejemplo, de Figma) como capas, e iconos.
- `lottie` — importar y exportar Lottie (.json o .lottie).
- `internet` — documentarte en la web y elegir letras libres de hoy.
- `catalogo` — cómo pedir una variante de una familia.
- `animar` — alinear, repartir y escalonar, «Animar esto», transición entre estados y estela.
- `exportar-y-letras` — fondo transparente (ProRes 4444, WebM VP9, secuencia PNG) y letras propias o instaladas.
- Textos con brillo: `primecut_catalogo` «biblioteca», `estilosDeDosTextos` (id `brillo-…`).
- `ampliar` y `desarrollo` — solo con el código del repositorio.

## Unidades

- `en`, `hasta`: segundos del video. También el `en` de cada clave de `claves` y `animar`: no se cuentan desde la capa.
- `x`, `y`: **centro** de la capa, 0 a 1 del ancho y del alto (0.5, 0.5 es el medio).
- `ancho`, `alto` de una forma y `letra` de un texto: **fracción del ALTO del cuadro**. El ancho completo es 0.5625 en 9:16, 0.8 en 4:5, 1 en 1:1 y 1.778 en 16:9.
- De píxeles de un cuadro `W×H`: `x = px/W`, `y = py/H`, `ancho = anchoPx/H`, `alto = altoPx/H`, `letra ≈ mayúsculas × 1.35 / H`.

## Reglas que no se saltan

- **Nada de recortes ni fotogramas del video de referencia** como imágenes, logos ni texturas: todo se reconstruye con capas y piezas editables. Si falta una pieza, `primecut_crear_pieza`; `FALTA: …` solo para lo imposible.
- **Mide, no supongas**: cuadros de 10 por segundo como mínimo, colores con `primecut_color`/`primecut_medir`, tipografías con `agent/utilidades/comparar-fuentes.py`.
- **Mira de verdad**: `primecut_ver_cuadros` y `primecut_comparar` en mitad de cada gesto y cambio de escena.
- **Exporta solo si te lo piden.** Nunca sobrescribe.
- **No borres proyectos ni cambies ajustes de la persona** sin permiso. En la aplicación abierta, un encargo nuevo se crea con `primecut_en_vivo` orden `nuevo` y se trabaja sobre `"proyecto": "abierto"`.
