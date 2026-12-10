# Traducciones de la documentación

La documentación de la web (/documentacion y /en/docs) sale de los documentos del repositorio con
`scripts/documentacion.mjs`, que corre solo antes de `npm run dev` y `npm run build`.

- Las traducciones en Markdown viven junto a su original, con `.en.md`: `README.en.md`, `GUIA-PARA-IA.en.md`,
  `CONTRIBUTING.en.md`, `AVISOS-DE-TERCEROS.en.md`, `agent/README.en.md`, `docs/PROGRAMAR.en.md`,
  `docs/BIBLIOTECA.en.md`, `docs/QUITAR-FONDO.en.md`, `ui/public/agentes.en.md`, `mac/README.en.md` (de `mac/LEEME.md`) y `CHANGELOG.en.md` (lo escribe `npm run cambios`).
- La ayuda en inglés no se traduce aparte: sale de `ui/src/i18n/en.json`, con los mismos textos que la aplicación.
- Las skills en inglés viven en `agent/skills/primecut-en` y `agent/skills/promo-primecut-en`, con los mismos nombres; su huella
  se guarda en `huellas.json` (no admiten una primera línea de más).
- Cada traducción guarda en su primera línea la huella del original. Si el original cambia, la página en inglés lo avisa.
- Tras traducir o actualizar una traducción: `node scripts/documentacion.mjs --sellar-md` (en web/) guarda las huellas nuevas.
- Mantén la misma estructura que el original (mismos títulos en el mismo orden): así funcionan las anclas.
- Un documento nuevo con traducción: añádelo a `DOCUMENTOS` en `scripts/documentacion.mjs` con `traduccion`.
