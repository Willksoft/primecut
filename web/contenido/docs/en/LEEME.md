# Traducciones de la documentación

La documentación de la web (/documentacion y /en/docs) sale de los documentos del repositorio con
`scripts/documentacion.mjs`, que corre solo antes de `npm run dev` y `npm run build`.

- Las traducciones en Markdown viven junto a su original, con `.en.md`: `README.en.md`, `GUIA-PARA-IA.en.md`,
  `CONTRIBUTING.en.md`, `AVISOS-DE-TERCEROS.en.md`, `agent/README.en.md`, `docs/PROGRAMAR.en.md`,
  `docs/BIBLIOTECA.en.md`, `mac/README.en.md` (de `mac/LEEME.md`) y `CHANGELOG.en.md` (lo escribe `npm run cambios`).
  Aquí queda solo `guia.json` ← ui/src/model/help.ts (la ayuda de la aplicación).
- Cada traducción guarda en su primera línea la huella del original. Si el original cambia, la página en inglés lo avisa.
- Tras traducir o actualizar una traducción: `node scripts/documentacion.mjs --sellar-md` (en web/) guarda las huellas nuevas de los Markdown; `--sellar` además da por al día la ayuda (guia.json), así que úsalo solo tras traducirla.
- Mantén la misma estructura que el original (mismos títulos en el mismo orden): así funcionan las anclas.
- Un documento nuevo con traducción: añádelo a `DOCUMENTOS` en `scripts/documentacion.mjs` con `traduccion`.
