# Estado del trabajo de la web

Última actualización: 8 de diciembre de 2026, con la web puesta al día con la 1.6.0. Lo empezó la sesión «web» (rama
`claude/web-primecut`, ya fusionada); desde ahí la web la sigue la sesión principal, sobre `main`, para que la web y la
aplicación no se contradigan. Sirve para que cualquiera que siga sepa qué está hecho, dónde vive cada cosa y qué falta.

## Dónde está todo

| Qué | Dónde |
|---|---|
| Sitio (Next.js 16, App Router, `cacheComponents`) | `web/`; páginas en `web/app/[lang]` (es/en), `proxy.ts` reescribe las direcciones en inglés a las carpetas en español |
| Producción | Vercel, proyecto `primecutpro`; dirección pública **https://primecutpro.app** (también primecutpro.vercel.app) |
| Textos | `web/lib/textos/*.ts` (portada, secciones, tutoriales…), `web/lib/contenido.ts` y `web/lib/en/contenido.ts` (las funciones) |
| Clip de cada función | `web/lib/medios.ts` (función → clip); se pinta con `components/MedioFuncion.tsx` y `components/ClipVisible.tsx` |
| Documentación y tutoriales generados | `npm run docs` (corre solo antes de `dev` y `build`); sale en `web/contenido/*/generado/` (no se sube) |
| Dirección del sitio | `web/lib/sitio.ts`: `NEXT_PUBLIC_SITE_URL` → `https://primecutpro.app` en producción → `VERCEL_PROJECT_PRODUCTION_URL` → localhost |

## Hecho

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
- **Actualizar:** la página y las preguntas dicen que la aplicación avisa y, al pulsar «Actualizar», se instala al cerrarse.
- **Al día con la 1.6.0:** cifras de cada módulo (leídas de la demo), tarjeta y clip del módulo **Plugins**, VFX de recorte,
  «ElevenAgents Architect» en el carrusel, búsqueda en internet y MCP en inglés en la página de agentes, aviso de
  SmartScreen junto a los instaladores. La demo se rehízo.
- **Mac y Linux también en la portada:** `components/OtrosSistemas.tsx` va dentro de `Planes` (portada y `/descargar`), hay un
  enlace bajo los botones de arriba, y en un Mac o un Linux el botón grande (`BotonSistema.tsx`) lleva a sus paquetes.
- **Política de firma de código** (`components/PoliticaFirma.tsx`, textos en `lib/textos/firma.ts`): sale en la portada y en `/descargar`,
  como pide SignPath Foundation. Autor, revisor y aprobador: Manuel Cabrera. Mientras la solicitud no esté aprobada dice que el
  instalador no va firmado; al aprobarla, pon `APROBADA = true` en `lib/textos/firma.ts`. El formulario de SignPath (signpath.org/apply)
  **aún no se ha enviado**: falta material propietario por sustituir, probar el flujo `.github/workflows/windows.yml` (ya escrito, a mano desde Actions, **sin probar**: no hay Windows en el entorno
  de la web; la firma SignPath se activa sola al crear sus secretos/variables), y que Manuel marque el captcha y los consentimientos.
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

Luego `npx next start -p 3123` y probar escritorio y móvil, en español e inglés. Los errores de `/_vercel/insights` en local son normales.

## Pendiente

- **15 plantillas sin clip** (hay 44 de 59). La persona dijo que así está bien; si se quieren todas:
  `node tools/tutoriales/plantillas.mjs` (graba solo las que faltan; `PARTE=i/3` para hacerlo en paralelo).
  Algunos clips arrancan con cuadros casi vacíos; se pueden regrabar con `SOLO="nombre"`.
- **Seguridad:** revocar los tokens de Cloudflare que se pegaron en el chat. El guardado en el entorno no tiene efecto sobre el DNS;
  los registros ya están bien y no hace falta tocarlos.
- **Buscadores:** dar de alta primecutpro.app en Google Search Console y Bing Webmaster y enviar `sitemap.xml`.
- **Ideas sin hacer:** páginas de comparación con otros editores, cifras de GitHub (estrellas, descargas), página «Acerca de».
- **Decisiones de la persona sobre el instalador:** certificado de firma frente a MSIX, cómo empaquetar FFmpeg, y el flujo de
  actualizaciones con Velopack.
- Pasar Lighthouse otra vez ahora que hay muchos más videos (peso de la portada y de `/tutoriales`).

## Reglas del repositorio que conviene recordar

Texto de la interfaz y comentarios en español; sin `any`; un `catch` nunca va vacío; archivos de más de ~800 líneas se parten;
sin secretos en los commits; no se ejecuta prettier; no se leen ni se muestran los `.env`; no se empaquetan instaladores sin que
lo pidan; los cambios en Vercel (acceso, protección, hooks) los decide la persona.
