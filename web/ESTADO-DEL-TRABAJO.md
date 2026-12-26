# Estado del trabajo de la web

Última actualización: 26 de diciembre de 2026, con la web puesta al día con la 1.10.0. Lo empezó la sesión «web» (rama
`claude/web-primecut`, ya fusionada); desde ahí la web la sigue la sesión principal, sobre `main`, para que la web y la
aplicación no se contradigan. Sirve para que cualquiera que siga sepa qué está hecho, dónde vive cada cosa y qué falta.

## Dónde está todo

| Qué | Dónde |
|---|---|
| Sitio (Next.js 16, App Router, páginas estáticas) | `web/`; lo que se ve está en `web/vistas/`, y las direcciones en `web/app/(es)` y `web/app/(en)/en` (con sus palabras en inglés) |
| Producción | Cloudflare Pages, proyecto `primecutpro`; dirección pública **https://primecutpro.app**. En Vercel queda una copia (primecutpro.vercel.app) para las versiones anteriores a la 1.9.0. Cómo se publica: `web/README.md` |
| Textos | `web/lib/textos/*.ts` (portada, secciones, tutoriales…), `web/lib/contenido.ts` y `web/lib/en/contenido.ts` (las funciones) |
| Clip de cada función | `web/lib/medios.ts` (función → clip); se pinta con `components/MedioFuncion.tsx` y `components/ClipVisible.tsx` |
| Documentación y tutoriales generados | `npm run docs` (corre solo antes de `dev` y `build`); sale en `web/contenido/*/generado/` (no se sube) |
| Dirección del sitio | `web/lib/sitio.ts`: `NEXT_PUBLIC_SITE_URL` → `https://primecutpro.app` al publicar → localhost |

## Hecho

- **Lo que estrena la 1.10.0:** páginas `/funciones/clips-cortos` (con «Video al ritmo») y `/funciones/espacios`, con sus clips
  grabados en la aplicación; las dos funciones de crear de un toque abren «Míralo en acción»; seis tarjetas en «Lo nuevo», con
  enlace a su página (`enlace` en `lib/textos/portada.ts`); y las mascotas del agente (`components/Mascotas.tsx`): la que se
  pulsa es la que acompaña por la portada y en la demo.
- **Añadir una página de función:** su texto en `lib/contenido.ts` y `lib/en/contenido.ts` (y en `ORDEN`), su dirección en inglés en
  `lib/rutas.ts`, su icono en `lib/iconos.ts` y su clip en `lib/medios.ts`. Si enseña varios clips, también en
  `vistas/Funcion.tsx`.
- **Todo en movimiento.** Ninguna página enseña ya una captura quieta: funciones, portada, tarjetas de tutoriales y miniaturas
  del recorrido usan video en bucle que solo se reproduce mientras se ve (`ClipVisible`, respeta «reducir movimiento»).
  Las capturas sueltas de `web/capturas/` solo se usan para el mapa del sitio (`lib/capturas.ts`).
- **Agentes de IA.** `components/PantallasAgente.tsx`: un clip con tres capítulos (Pídelo, Míralo trabajar, Ábrelo en el editor)
  y pestañas que siguen al clip. Clip: `public/media/funciones/agente.mp4`.
- **Exportar.** `public/media/funciones/exportar.mp4`: la ventana «Exportar» de la aplicación pasando por sus preajustes.
- **Tutoriales en video.** 9 tutoriales (`tools/tutoriales/*.mjs`), con una versión corta para tarjetas (`<slug>.vista.mp4`).
  «Exportar» no tiene tutorial a propósito: la exportación de la demo es distinta a la de la aplicación.
- **Portada** (en este orden): portada, «Así se hace un video» (recorrido), módulos, animaciones, «Para lo que hagas»,
  **carrusel de plantillas en bucle** (`components/CarruselPlantillas.tsx`, `lib/plantillas.ts`), demo, funciones, avanzado,
  agentes (con **las seis formas de usar la IA**: `components/CaminosIA.tsx`), descargar, tutoriales, preguntas, banda final.
  Pie con la marca gigante.
- **Carrusel de plantillas**: 44 clips de 5 s en `public/media/plantillas/` indexados en `contenido/plantillas.json`.
  También sale en `/funciones/plantillas`.
- **Dominio** primecutpro.app conectado y puesto como dirección pública.
- **Bilingüe** es/en en todo lo anterior. La documentación en inglés sale de los `.en.md` que viven junto a cada original.
- **Descargas de Mac y Linux** (1.6.0, en pruebas) en `/descargar`: enlaces a los paquetes del release, que salen de
  `sitio.paquetes` (`lib/sitio.ts`, con la versión en un solo sitio). Al sacar otra versión, basta con cambiar `VERSION`.
- **Actualizar:** la página, las preguntas, los términos y la privacidad dicen que desde la 1.10.0 se baja sola y se instala al cerrarse.
- **Al día con la 1.6.0:** cifras de cada módulo (leídas de la demo), tarjeta y clip del módulo **Plugins**, VFX de recorte,
  «ElevenAgents Architect» en el carrusel, búsqueda en internet y MCP en inglés en la página de agentes, aviso de
  SmartScreen junto a los instaladores. La demo se rehízo.
- **Mac y Linux también en la portada:** `components/OtrosSistemas.tsx` va dentro de `Planes` (portada y `/descargar`), hay un
  enlace bajo los botones de arriba, y en un Mac o un Linux el botón grande (`BotonSistema.tsx`) lleva a sus paquetes.
- **Firma de código:** SignPath Foundation no aprobó la solicitud (diciembre de 2026), así que se quitó su bloque de la web y su
  paso del flujo. El instalador va sin firmar; el aviso de SmartScreen está en los textos de `/descargar`. El flujo
  `.github/workflows/windows.yml` (a mano desde Actions) arma el instalador en GitHub con el FFmpeg completo y se para si le
  falta whisper, AV1 u otra pieza.
- **Clips de módulo:** `node tools/tutoriales/modulo.mjs <id> <botón>` (por ahora usado solo para Plugins).
- **Movimiento en toda la web:** `components/Movimiento.tsx` (en el diseño común) y `movimiento.css`. Para animar algo
  nuevo, se añade su selector a `REGLAS`. Lo que ya se ve al cargar no se esconde, y sin JavaScript o con «reducir
  movimiento» todo queda quieto y visible. Va con Motion (MIT); GSAP no, porque su licencia no es de código abierto.
- **La demo en el teléfono:** si el lado corto de la pantalla baja de 600 puntos, `<html>` lleva la clase `phone`
  (`ui/src/demo.ts`) y manda `ui/src/styles/35-telefono.css`: visor, timeline, módulos abajo y paneles que suben.
  Las tabletas siguen viendo el editor de escritorio entero. Tras tocarlo, `npm run build:demo` en `ui/` y subir
  `web/public/demo`.

## Cómo volver a generar los clips

Todo está explicado en `tools/tutoriales/LEEME.md`. En resumen:

- Tutoriales y plantillas usan la **demo** (`/demo`, con `next start -p 3123`): `node tools/tutoriales/<tutorial>.mjs`,
  `node tools/tutoriales/plantillas.mjs` (y `… indice` para rehacer `contenido/plantillas.json`).
- Agente y exportar usan la **aplicación** (`npm run dev` en `ui/`, `http://localhost:5173/`), porque la demo no tiene
  agente ni exportación completa: `node tools/tutoriales/agente.mjs`, `node tools/tutoriales/exportar.mjs`.
- No ejecutes `next build` mientras un grabador usa el servidor del puerto 3123: reescribe `.next`.
- La conversación del agente es de ejemplo; no llama a ningún modelo.

## Verificar antes de subir

```
npx next typegen && npx tsc --noEmit && npx eslint . && npm run build
```

Luego `npx next start -p 3123` y probar escritorio y móvil, en español e inglés. Para verla como en Cloudflare: `CF_PAGES=1 npm run pages` (lo hace GitHub en cada subida, flujo «Web»).

## Pendiente

- **15 plantillas sin clip** (hay 44 de 59). La persona dijo que así está bien; si se quieren todas:
  `node tools/tutoriales/plantillas.mjs` (graba solo las que faltan; `PARTE=i/3` para hacerlo en paralelo).
  Algunos clips arrancan con cuadros casi vacíos; se pueden regrabar con `SOLO="nombre"`.
- **Seguridad:** revocar los tokens de Cloudflare que se pegaron en el chat. El guardado en el entorno no tiene efecto sobre el DNS;
  los registros ya están bien y no hace falta tocarlos.
- **Buscadores:** dar de alta primecutpro.app en Google Search Console y Bing Webmaster y enviar `sitemap.xml`.
- **Ideas sin hacer:** páginas de comparación con otros editores, cifras de GitHub (estrellas, descargas), página «Acerca de».
- **Al aprobarse la 1.10.0 en la Microsoft Store:** comprobar que «Descargar gratis» entrega esa versión.
- Pasar Lighthouse otra vez ahora que hay muchos más videos (peso de la portada y de `/tutoriales`).

## Reglas del repositorio que conviene recordar

Texto de la interfaz y comentarios en español; sin `any`; un `catch` nunca va vacío; archivos de más de ~800 líneas se parten;
sin secretos en los commits; no se ejecuta prettier; no se leen ni se muestran los `.env`; no se empaquetan instaladores sin que
lo pidan; los cambios en Cloudflare y en Vercel (acceso, protección, dominios) los decide la persona.
