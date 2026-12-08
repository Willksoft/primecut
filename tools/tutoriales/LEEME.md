# Tutoriales de la web

Cada tutorial es un guion (`<slug>.mjs`) que abre la demo web (la interfaz real del editor), hace los pasos como una
persona con un cursor visible y monta el video en `web/public/media/tutoriales/<slug>.mp4`, con su portada (`.jpg`) y
sus capítulos (`.json`). Los textos de la web (título, descripción y un texto por capítulo, en español y en inglés)
están en `<slug>.textos.json`.

Para volver a grabarlos cuando cambie la interfaz:

```bash
cd web && npm run build && npx next start -p 3123 &   # la demo en http://localhost:3123/demo
cd tools/tutoriales && for g in *.mjs; do [ "$g" = grabador.mjs ] || node "$g"; done
```

Necesita Playwright (con su Chromium) y FFmpeg. Los videos y fotos que se importan están en `medios/` (hechos con las
fotos de `biblioteca-mocks`).

## Escribir uno

- `empezar(slug)` abre la demo y espera a que pase la intro; `terminar({ portada })` monta el video.
- `marca(id)` abre un capítulo: pon una al empezar cada paso. Cada `id` necesita su texto en `<slug>.textos.json`.
- `clic`, `mover`, `arrastrar`, `escribir`, `tecla`, `importar` y `pausa` hacen los gestos despacio, para que se sigan.
- Busca los controles por su nombre (`p.getByRole('button', { name: '…' })`): todos lo tienen.
- No uses `window.primecut`: la demo enseña el aviso «Una IA está usando el editor».
- Entre 20 y 45 segundos. Una idea por tutorial.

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
