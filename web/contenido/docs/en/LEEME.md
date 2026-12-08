# Traducciones de la documentación

La documentación de la web (/documentacion y /en/docs) sale de los documentos del repositorio con
`scripts/documentacion.mjs`, que corre solo antes de `npm run dev` y `npm run build`.

- `manual.md` ← README.md · `guia-ia.md` ← GUIA-PARA-IA.md · `contribuir.md` ← CONTRIBUTING.md ·
  `avisos.md` ← AVISOS-DE-TERCEROS.md · `guia.json` ← ui/src/model/help.ts (la ayuda de la aplicación).
- Cada traducción guarda la huella del original. Si el original cambia, la página en inglés lo avisa.
- Tras traducir o actualizar una traducción: `node scripts/documentacion.mjs --sellar` (en web/) guarda las huellas nuevas.
- Mantén la misma estructura que el original (mismos títulos en el mismo orden): así funcionan las anclas.
