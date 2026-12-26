# Avisos de terceros

*Español · [English](AVISOS-DE-TERCEROS.en.md)*

La licencia de Prime Cut Pro (ver [`LICENSE`](LICENSE)) cubre el código y el material propio del proyecto. **No cubre**
lo que se lista aquí: cada cosa sigue con la licencia de sus autores. Si vas a repartir, vender o reutilizar algo de
esta lista, comprueba antes sus derechos; ante la duda, no lo uses y sustitúyelo por material propio.

## Sin derechos para repartirlo (no está bajo la licencia del proyecto)

Están en el repositorio y en los instaladores porque los usan los proyectos listos y las plantillas, para que suenen
igual en cualquier equipo. Se irán sustituyendo por material propio o con licencia libre.

| Carpeta | Qué es | Por qué no |
|---|---|---|
| `audios/` | Efectos de sonido (botones, golpes, transiciones…) | Recortados de videos de otras personas (el código del nombre de cada archivo es el del video) |
| `audios-plantillas/` | El audio original de cada proyecto listo | Sale de videos de referencia de otras personas (ver su `LEEME.md`) |
| `sonidos-plantillas/SND Industrial`, `SND Piano`, `SND Sine` | Sonidos de interfaz de [SND](https://snd.dev) | Su licencia permite usarlos, también en comercial, pero **no** redistribuirlos ni venderlos tal cual (ver `LICENCIA.txt` en cada carpeta) |
| El resto de `sonidos-plantillas/` | Música, ambientes y efectos de las plantillas | Origen sin documentar: trátalos como de terceros hasta que se aclare |
| `RealtorVideo/video de ejemplo.mp4` | Video de referencia que se recrea | De otra persona |
| `RealtorVideo/Person_walking…mp4` y `RealtorVideo/generados/` | La toma usada en la recreación y su recorte | Origen sin documentar |
| `ejemplo/` | Videos y medios de ejemplo | Parte sale de terceros; origen sin documentar archivo por archivo |
| `ui/public/muestras/` | Caras y fotos de ejemplo de las fichas | Origen sin documentar |

## Con licencia libre (se pueden repartir cumpliendo su licencia)

| Qué | Dónde | Licencia |
|---|---|---|
| MODNet (modelo de «Quitar fondo») | `assets/modelos/` | Apache-2.0 ([`NOTICE.md`](assets/modelos/NOTICE.md)) |
| Inter | `web/fuentes/`, la interfaz | SIL Open Font License 1.1 ([`tools/licencias`](tools/licencias/Inter-OFL-LICENSE.txt)) |
| DM Sans y Google Sans Flex | La interfaz y la web | SIL Open Font License 1.1 |
| Lucide (iconos de partida) | La interfaz | ISC ([`tools/licencias`](tools/licencias/Lucide-ISC-LICENSE.txt)) |
| SDK de VST 3, de Steinberg (la pieza `vst\primecut-vst.exe`) | Se descarga al compilar (`src/PrimeCut.Vst`); su aviso viaja junto al programa | MIT |
| Node.js (se descarga cuando hace falta, de nodejs.org) | No viaja con la aplicación | MIT y otras ([`tools/licencias`](tools/licencias/Node-LICENSE.txt)) |
| FFmpeg (solo en los instaladores de Windows y Mac, no en este repositorio) | Instaladores | GPL: quien reparta ese instalador tiene que cumplirla (ofrecer su código fuente) |
| whisper.cpp (`whisper-cli`, para los subtítulos automáticos en Mac y Linux) | Se compila al empaquetar | MIT |
| Paquetes de npm y NuGet | `package.json` de cada parte, `*.csproj` | Las de cada paquete (MIT, Apache-2.0, BSD…) |
| Las letras que se descargan al usarlas | No están en el repositorio | Las de Google Fonts (OFL o Apache-2.0) |

`biblioteca-mocks/` son escenas originales generadas con IA para este proyecto (ver su `LEEME.md`) y van con la
licencia del proyecto.

## Marcas

«Prime Cut Pro», su logo y su isotipo son la marca del proyecto: la licencia del código no da permiso para usarlos en
otro producto ni en una copia modificada (ponle otro nombre y otro logo). Los iconos de aplicaciones de otras empresas
que salen en las piezas (WhatsApp, Instagram, Spotify…) son dibujos simplificados de marcas ajenas, de sus dueños; se
incluyen solo para ilustrar notificaciones y pantallas. VST es una marca registrada de
Steinberg Media Technologies GmbH. H.264 y HEVC tienen patentes: revísalo si vendes un producto
basado en esto.
