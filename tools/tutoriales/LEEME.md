# Tutoriales de la web

Cada tutorial es un guion (`<slug>.mjs`) que abre la demo web (la interfaz real del editor), hace los pasos como una
persona con un cursor visible y monta el video en `web/public/media/tutoriales/<slug>.mp4`, con su portada (`.jpg`) y
sus capítulos (`.json`). Los textos de la web (título, descripción y un texto por capítulo, en español y en inglés)
están en `<slug>.textos.json`.

Para volver a grabarlos cuando cambie la interfaz:

```bash
cd web && npm run build && npx next start -p 3123 &   # la demo en http://localhost:3123/demo
cd tools/tutoriales && for g in *.mjs; do case "$g" in grabador.mjs|avanzadas.mjs) continue;; esac; node "$g"; done
```

Necesita Playwright (con su Chromium, o `CANAL=chrome` para usar el Chrome instalado) y FFmpeg. El navegador se abre con
ventana, puesta fuera de la pantalla: sin ventana, Chrome pinta el visor a unos 14 cuadros por segundo y los videos se ven a
tirones (`OCULTO=1` graba sin ventana). El cursor que se ve se mueve en cada cuadro de la página, y el ratón de verdad sigue la
misma curva para el hover y los arrastres. Los videos que se importan
están en `medios/`: cortes de 6 s de videos hechos con IA (personas, animales, vehículos, comida), uno distinto en cada
tutorial y sin marcas a la vista.

## Escribir uno

- `empezar(slug)` abre la demo y espera a que pase la intro; `terminar({ portada })` monta el video.
- `marca(id)` abre un capítulo: pon una al empezar cada paso. Cada `id` necesita su texto en `<slug>.textos.json`.
- `clic`, `mover`, `arrastrar`, `escribir`, `tecla`, `importar` y `pausa` hacen los gestos despacio, para que se sigan.
- Busca los controles por su nombre (`p.getByRole('button', { name: '…' })`): todos lo tienen.
- No uses `window.primecut`: la demo enseña el aviso «Una IA está usando el editor».
- Una idea por tutorial, paso a paso: de 30 segundos a un minuto y medio. Sin prisa: que dé tiempo a ver cada clic.

## `<slug>.textos.json`

```json
{
  "en": "first-video",
  "titulo": { "es": "…", "en": "…" },
  "descripcion": { "es": "…", "en": "…" },
  "ayuda": "guia/primeros-pasos#hacer-mi-primer-video",
  "pasos": [{ "id": "importar", "es": "…", "en": "…" }]
}
```

`en` es la dirección en inglés (/en/tutorials/<en>); `ayuda`, la página de la documentación que lo explica más. En
inglés, cada botón lleva su nombre en español entre paréntesis: Import («Importar»).

## Clips de las funciones y de las plantillas

Además de los tutoriales, la web enseña la aplicación en movimiento (nada de capturas quietas):

- `plantillas.mjs`: un clip de 5 s por cada plantilla del panel, a `web/public/media/plantillas/`. Los cuadros se sacan uno a uno
  (flecha derecha = un cuadro) porque las plantillas pesadas no cabrían en tiempo real. `PARTE=0/3` graba en paralelo;
  `node plantillas.mjs indice` junta lo grabado en `web/contenido/plantillas.json`.
- `modulo.mjs <id> <botón>`: el clip del panel de un módulo para la portada, a `web/public/media/modulos/` (por ejemplo,
  `node tools/tutoriales/modulo.mjs plugins Plugins`). Usa la demo.
- `agente.mjs` y `exportar.mjs`: la pantalla «Agente» (con una conversación de ejemplo) y la ventana «Exportar» de la
  aplicación, a `web/public/media/funciones/`. Usan la aplicación con `npm run dev` en `ui/` (`APP_URL`, por defecto
  `http://localhost:5173/`), no la demo, porque la demo no tiene agente ni exportación completa. Si el navegador no llega a
  cdn.jsdelivr.net, `RUTAS` apunta a un módulo que sirve en local las letras que piden las plantillas.
- `espacios.mjs`: un espacio de equipo con sus proyectos, estados y videos, a `web/public/media/funciones/`. También usa
  `npm run dev` en `ui/`; el equipo es de ejemplo y no habla con Google.
- `avanzadas.mjs [clip,clip]`: los clips de «Míralo en acción» (tapar y seguir, pegar a una superficie, limpiar el video,
  360, líneas de tiempo, prerenderizar, 5.1, clips cortos y video al ritmo), a `web/public/media/avanzado/`. Usa la aplicación servida al navegador
  (`node agent/cli.ts servidor`, con su dirección en `APP_URL`), porque necesita FFmpeg. Las muestras que pide (videos
  variados, nunca la misma foto quieta) están en la cabecera del guion. Los GIF del README salen de ahí:
  `ffmpeg -i <clip>.mp4 -vf "setpts=PTS/2.4,fps=12,scale=640:-2,split[x][y];[x]palettegen=max_colors=128:stats_mode=diff[p];[y][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" web/public/media/gif/<clip>.gif`.
- `recortar.mjs`: deja un clip con solo el trozo de imagen que importa.
- Las tarjetas de los tutoriales usan `<slug>.vista.mp4` (el tutorial acelerado a ~12 s, 640 px):
  `ffmpeg -i <slug>.mp4 -vf "setpts=PTS*12/<duración>,fps=24,scale=640:-2,format=yuv420p" -c:v libx264 -crf 30 -an <slug>.vista.mp4`.
