# Desarrollo: trabajar en el código de Prime Cut Pro

**Interno: no viaja con la aplicación instalada.** Es para quien tiene el repositorio y modifica la interfaz, el motor, la aplicación de escritorio o el agente. Para hacer videos, la guía es `lecciones` (con la skill y los estándares). Para añadir efectos, transiciones, piezas o materiales: `ampliar`.

## Reglas de quien manda en el proyecto

- **No exportes, empaquetes ni subas a GitHub sin que lo pidan.** Exportar mientras se añaden recursos tampoco.
- **Remoto: solo `willksoft`** (repositorio privado). `origin` no se toca. No subas videos de referencia de otras personas (`videos-instagram/` está ignorado) ni exportaciones de prueba (`RealtorVideo/exportado/`).
- **No leas ni muestres `.env`.** No empaquetes instaladores salvo que lo pidan.
- Los textos de la interfaz y los comentarios van en **español**.
- **No cierres la aplicación abierta de la persona** para compilar: compila a otra carpeta (`dotnet build src/PrimeCut.App -c Release -o <carpeta>`) y úsala con `PRIMECUT_APP`.
- **Calidad del código** (`npm run check` en la raíz: tipos de `ui/` y de `agent/`, linter y pruebas; lo corre también `.github/workflows/ci.yml`): sin `any` (lo que llega de fuera es `unknown` y se estrecha con un lector o una interfaz: ver `str`/`num`/`optNum` en `agent/tools.ts` y `Probe` en `agent/video.ts`); sin `catch` vacío (hace algo o explica en un comentario por qué se ignora); sin código sin usar; un archivo que pasa de unas 800 líneas se parte por temas (así se hizo con `styles.css` en `ui/src/styles/`, `MainWindow` en archivos parciales y los subtítulos en `ui/src/subtitles.ts`, que `store.ts` vuelve a exportar). El agente se escribe en TypeScript que Node ejecuta sin comprobar tipos: `tsc -p agent` es quien los comprueba.
- Convenciones de la interfaz: la ventana tiene distribuciones (`ui/src/model/layouts.ts`, botón junto a «Agentes»): el orden de los paneles y la barra de módulos salen de ahí, no de CSS suelto; cada categoría y filtro abre en «Todas» y se elige en un desplegable (`ui/src/components/Dropdown.tsx`, no con fichas); cada diseño sale **una vez** y color, fondo y acabado van en los ajustes, no en fichas distintas; el control por IA va encendido de fábrica (pestaña «Agentes» en Configuración, el botón junto a Inicio, que trae también Proyecto y Mi biblioteca con exportar e importar); lo animado lleva desenfoque de movimiento y los cambios de pantalla, transición.
- **Todo lo de cada proyecto listo va a la biblioteca** (elementos, fondos, textos, materiales, animaciones y movimientos reutilizables): cada proyecto en capas sueltas con nombre «Grupo: parte» entra solo.
- Todo lo nuevo de la aplicación va también al agente (`agent/`), a la ayuda y a la skill, para que cualquier IA haga lo mismo que una persona. Las tres copias de la skill (`agent/skills`, `.claude/skills`, `.agents/skills`) tienen que ser idénticas (una prueba lo exige).
- Mac queda para después: primero Windows.
- El código se abrirá más adelante: solo modelos y librerías con licencia permisiva (Apache-2.0, MIT, BSD), nada GPL. Apunta origen y licencia de lo que añadas (`assets/modelos/NOTICE.md`).

## Comprobar un cambio

- `npm run build` y `npm test` en `ui/` (más `npx tsc -b`); `node --test agent/agent.test.ts agent/robustez.test.ts`; `dotnet build -c Release`.
- La app real: `"Prime Cut Pro.exe" --selftest <nombre> <informe.json> <video> <video>` con las pruebas de `ui/src/selftest.ts` (`home`, `edit`, `tools`, `panel`, `text`, `montage`, …).
- **Compara siempre con la versión anterior** (compila aparte la de antes, p. ej. con `git worktree add`) para saber qué falla **ahora** y qué ya fallaba.

## Git y fusiones (varias ramas a la vez)

- **`git checkout --theirs <archivo>` sustituye el archivo entero**, no solo el trozo en conflicto: se perdieron los cambios del otro lado. Resuelve **trozo a trozo** (quita el lado que no quieres entre las marcas `<<<<<<<` / `=======` / `>>>>>>>`) o con una fusión de tres vías (`git merge-file`). Después ejecuta pruebas.
- Dos agentes arreglaron lo mismo de dos maneras (aceptar fuentes `web:`): tras fusionar, deja **una sola** validación.
- Antes de borrar una copia de trabajo (`git worktree remove`) quita los **enlaces** (`rmdir` de la unión a `node_modules`): si no, puede llevarse el destino. Mira que `ui/node_modules` siga vivo.
- No hagas `git add -A` sobre una carpeta que puede tener gigas (los restos de una exportación cortada): primero mira qué hay. Si `git add` queda a medias, borra `.git/index.lock` (comprueba que no hay otro `git` en marcha).
- Los agentes en paralelo trabajan cada uno en su rama; **comprueba tú** lo que entregan (se les escaparon las tres copias de la skill, el esquema de una herramienta y rutas absolutas).
- Un proyecto con recorte (`quitar fondo`) analizado dentro de una copia de trabajo apunta a esa carpeta: no la borres antes de relativizar las rutas.

## Pruebas de la aplicación (`--selftest`)

- Las pruebas del home y de las plantillas **suponían** un timeline vacío sin clips; con el fondo por defecto hay un clip de fondo (`-1`). Usa `isBase`/`isBlank`.
- Para `edit` hacen falta **dos videos distintos** (si pasas el mismo dos veces, la biblioteca los junta). Con 20 s de material fallaban comprobaciones que esperaban 40 s. `tracks`, `extras`, `frame`, `montage`, `text` y `more` piden material que no siempre se tiene: antes de culpar a un cambio, ejecútalas en la versión anterior.
- Una ficha de la biblioteca que «tarda en salir» quizá no ha llegado (cargan al bajar): búscala. Lo cargado aparte va en `LoadGuard`.

## Windows y la consola

- Cada llamada de Bash empieza sin `DOTNET_ROOT`: expórtalo (`export DOTNET_ROOT="C:\\Program Files\\dotnet"`) en la misma orden que lance la aplicación.
- `PRIMECUT_APP` apunta al `.exe` compilado que se usa para ver cuadros y exportar; tras cambiar la interfaz o el motor, recompila **a otra carpeta**.
- Un script de Python pegado en un `<<'E'` largo se cortó a medias dos veces, y las barras invertidas dobles se colapsan: guarda el script en un archivo (herramienta de escribir) y ejecútalo; para un `\n` literal usa `chr(92)`.
- `sleep` suelto está bloqueado: espera con un bucle `until` o con una tarea en segundo plano.
- Python no ve `/tmp` de Git Bash: usa rutas de Windows o `cygpath -w`.
- Antes de borrar para liberar espacio: **solo lo tuyo** (carpeta de trabajo, cachés que se regeneran). Un `uv cache clean` que «borró» 10,9 GB **casi no liberó espacio** (≈ 1 GB) porque esos archivos están enlazados con los entornos de Python. No toques datos de la persona.

## Cómo se reparte el código (mapa corto)

- `ui/src/model`: el modelo puro (sin navegador, con pruebas al lado): capas, claves, composición (`compose.ts`), proyecto (`project.ts`), biblioteca (`library.ts`), proyectos listos (`ready.ts`, `instagram/`).
- `ui/src/media`: lo que dibuja (el visor `player.ts`, piezas, textos, cristal). El visor y la exportación rápida usan el **mismo** código de dibujo.
- `ui/src/store.ts` y `commands.ts`: el estado y las órdenes de la interfaz; `ia.ts`: lo que el agente puede hacer en la aplicación abierta.
- `src/PrimeCut.App` (WPF + WebView2) lleva los mensajes entre la interfaz y el motor; `src/PrimeCut.Engine`: FFmpeg, exportación (`Exporter`, `Renderer`, `Animate`), recorte de personas (`Matting`).
- `agent/`: la consola y el servidor MCP (`tools.ts`, `layers.ts`, `core.ts`), con sus pruebas; `tools/empaquetar-ia.mjs` arma la parte para IA que viaja con la aplicación (qué guías van se decide ahí). Harness: `agent/harness/`.
- **Exportación**: dos caminos. La ruta rápida (la interfaz compone cada cuadro con el código del visor, `Player.capture`) cuando hay tres o más capas de gráficos; si no, el motor capa a capa (≈ 4 cuadros por segundo por capa).
- Al aplazar cargas, mira agente y paneles; al optimizar el motor, prueba video sobre video (md5): ambos fallaron en verde.
