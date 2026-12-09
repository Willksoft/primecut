# Prime Cut Pro en la Microsoft Store: datos para Partner Center

Todo lo que pide la ficha, listo para copiar. Las capturas están en `capturas/` (PNG de 1920×1080, en este orden).

## Datos generales

| Campo | Valor |
|---|---|
| Nombre | Prime Cut Pro |
| Editor (publisher) | Willksoft |
| Categoría | Foto y video (subcategoría: edición de video, si la ofrece) |
| Precio | Gratis |
| Idioma de la ficha | Español |
| Sistema | Windows 10 y 11 de 64 bits (x64) |
| Correo de soporte | willksoft@gmail.com |
| Web | https://primecutpro.vercel.app |
| Política de privacidad | https://primecutpro.vercel.app/privacidad |
| Soporte | https://primecutpro.vercel.app/soporte |
| Términos de uso | https://primecutpro.vercel.app/terminos |
| Copyright | © 2026 Willksoft |

## Descripción corta

Motion graphics y editor de video gratis para Windows: 940 piezas animadas y 59 plantillas en capas. Sin cuenta y sin nube.

## Descripción

Prime Cut Pro es una aplicación de motion graphics para Windows: crea anuncios, intros, texto animado y videos con piezas ya hechas.

Abre una de las 58 plantillas, cambia los textos, los colores, las fotos y el logo, y exporta. O parte de cero con 921 piezas animadas: notificaciones, mensajes, carruseles, mapas, datos, botones, rótulos y pantallas de aplicación, todas editables en capas.

Lo que incluye:
- 48 efectos «Pro» con controles con nombre (desenfoques, distorsiones, glitch, luz, partículas, transiciones con «Finalización»…) y un timeline de capas que no toca tus archivos originales.
- 289 textos animados, 751 estilos de texto y unas 2.100 letras libres.
- 1.534 animaciones de entrada, salida y recorrido; 94 transiciones y 360 efectos.
- Cámaras y capas en 3D, con lentes, movimientos y profundidad de campo.
- Subtítulos automáticos palabra por palabra, con 34 estilos. Funcionan sin conexión después de descargar el modelo de voz.
- Quitar el fondo de una persona y poner textos detrás de ella.
- Corrección de color, LUTs, croma y máscaras.
- Exportación a MP4, MOV, MKV, WebM, GIF y más, de 720p a 4K, con fondo transparente si lo necesitas.
- Pantalla Agente: describe el video que quieres y una IA lo monta en capas, lo revisa y te lo entrega para seguir en el editor. Usa tu propia clave de Anthropic, OpenAI, Google, DeepSeek, OpenRouter, Groq, Mistral, xAI u OpenCode.

Todo pasa en tu equipo: sin cuenta, sin nube y sin telemetría. Tus proyectos se guardan en Documentos\Prime Cut Pro.

## Características (una por línea)

1. 58 plantillas de video editables en capas
2. 921 piezas animadas listas para usar
3. 48 efectos con controles con nombre
4. 1.534 animaciones, 94 transiciones y 360 efectos
5. Textos animados y unas 2.100 letras
6. Cámaras y capas en 3D
7. Subtítulos automáticos palabra por palabra
8. Quitar el fondo de una persona
9. Corrección de color, LUTs y croma
10. Exportación hasta 4K y con fondo transparente
11. Agente de IA con tu propia clave
12. Sin cuenta, sin nube y sin telemetría

## Palabras clave de búsqueda

editor de video, motion graphics, plantillas de video, subtítulos automáticos, reels, quitar fondo, animación

## Novedades de esta versión (1.4.0)

Pantalla Agente para montar videos con IA, subtítulos y captions con muchos más estilos, catorce intros de logo nuevas, widgets al estilo de iOS y marca nueva en toda la aplicación.

## Requisitos que se declaran

- Mínimo: Windows 10 u 11 de 64 bits, con WebView2. La memoria y el procesador no se han medido: se dejan sin declarar.
- La pantalla Agente necesita conexión a internet y una clave de un proveedor de IA.
- Los subtítulos automáticos necesitan internet una sola vez, para descargar el modelo de voz (148 MB).

## Clasificación por edades (cuestionario IARC)

Respuestas que corresponden a la aplicación:
- Tipo: aplicación (no juego), utilidad / productividad creativa.
- Violencia, sexo, lenguaje, drogas, juego con dinero: no.
- Interacción entre usuarios o compartir contenido con otros dentro de la app: no.
- Comparte la ubicación: no.
- Compras dentro de la aplicación: no.
- Acceso libre a internet o a un navegador: no.
- Contenido generado por IA: sí, solo con la pantalla Agente y la clave de la persona; genera proyectos de video en capas a partir de lo que escribe.

## Notas para certificación

Prime Cut Pro no tiene cuentas ni inicio de sesión: se prueba entero sin credenciales.
La pantalla «Agente» es opcional y necesita una clave de API propia de un proveedor de IA; el resto del editor funciona sin ella.
Para leer y exportar video usa FFmpeg, que va dentro del instalador.

## Lo que falta para poder enviar

1. **El paquete.** La Store acepta un MSIX, o un instalador EXE/MSI alojado en una dirección HTTPS fija para cada versión y que se instale en silencio. El instalador actual es IExpress con PowerShell (`instalador/crear.ps1`) y no tiene dirección pública. Con MSIX, la propia Store firma el paquete; con EXE/MSI hace falta firmarlo con un certificado de firma de código. Hay que confirmar los requisitos vigentes en Partner Center.
2. **Sonidos con licencia que no permite redistribuirlos.** El instalador lleva los paquetes SND («no se pueden redistribuir ni vender tal cual») y audios sacados de videos de otras personas (`audios-plantillas/LEEME.md`). La Store pide declarar que tienes los derechos de todo lo que va en la aplicación.
3. **Avisos de licencia.** Las licencias de MODNet, Inter y Lucide no viajan con la aplicación y no hay pantalla de licencias.
4. **Control por IA encendido de fábrica** (`ui/src/model/preferences.ts`): mejor apagado antes de publicar.
5. **Versión.** La web anuncia 1.3.0; el código es 1.4.0. Al publicar, poner la fecha en `web/lib/novedades.ts` y la versión en `web/lib/sitio.ts`.
