# Harness de Prime Cut Pro

Un programa de consola (y lo que mueve la pantalla «Agente» de la aplicación) que recibe un encargo de video en lenguaje natural (español o inglés), pone a un modelo de IA a trabajar con las **mismas herramientas de agente** que ya usan Claude Code, Codex u OpenCode por MCP, y entrega un proyecto `.primecut` revisado. La aplicación no llama a ningún modelo dentro de su proceso: lanza el harness como un programa aparte, y el servidor MCP y la consola de siempre (`agent/mcp.ts`, `agent/cli.ts`) funcionan igual que antes.

La conexión con los modelos y el bucle de herramientas los pone [Pi](https://github.com/earendil-works/pi) (`@earendil-works/pi-ai` y `@earendil-works/pi-agent-core`, versión 1.8.0, licencia MIT). Lo propio del harness es la política: qué órdenes y rutas se permiten, los frenos, cuándo se puede dar por terminado, el recorte del contexto, los reintentos y el registro.

## Uso

La primera vez (descarga Pi y sus dependencias, unos 100 MB en `agent/node_modules`; la consola y el servidor MCP de siempre no los necesitan):

```powershell
npm --prefix agent ci
```

```powershell
$env:ANTHROPIC_API_KEY = "…"   # la clave solo por variable de entorno
node agent/harness/cli.ts "haz un anuncio de 15 s de esta app" --proveedor anthropic
```

```powershell
# Un proveedor que Pi conoce: se dice el nombre y el modelo
$env:DEEPSEEK_API_KEY = "…"
node agent/harness/cli.ts "recrea este anuncio" --proveedor deepseek --modelo deepseek-v4-pro --referencia C:\Videos\anuncio.mp4

# Cualquier otro servidor compatible con chat completions: «openai» con --url.
# Ollama o LM Studio en el propio equipo no piden clave.
node agent/harness/cli.ts "un reel de 10 s" --proveedor openai --url http://localhost:11434/v1 --modelo qwen2.5vl

# Comprobar la instalación sin red ni clave: un guion fijo
node agent/harness/cli.ts "Anuncio de prueba" --proveedor simulado
```

`node agent/harness/cli.ts --ayuda` lista todas las opciones: `--referencia`, `--archivo` (repetible), `--salida`, `--nombre`, `--pasos` (60; 100 con `--referencia`), `--minutos` (30), `--tokens` (2.000.000), `--max-salida`, `--contexto`, `--reintentos`, `--esfuerzo` (minimal a max), `--url`, `--clave-env`, `--param-tokens`, `--sin-imagenes`, `--exportar`, `--ventana`, `--todas`, `--json`, `--modelos` (solo escribe en JSON los modelos de `--proveedor`: los que da para la clave o los del catálogo), `--base` (seguir sobre un proyecto que ya existe: se trabaja en una copia), `--historial` (JSON con lo pedido antes en la conversación) y `--escuchar` (lee de la entrada estándar líneas JSON: `{"tipo":"correccion","texto":"…"}` o `{"tipo":"cancelar"}`; una línea que no es JSON cuenta como corrección). Ctrl+C cancela limpiamente (la orden que esté en marcha termina antes); dos veces, sale ya.

Sale con `0` si el encargo quedó terminado y revisado, `1` si quedó incompleto o hubo un error, `2` si la orden estaba mal escrita y `130` si se canceló.

## Qué hace

1. Crea una **carpeta de trabajo nueva** (la de `--salida` si está vacía; si no, una subcarpeta con fecha; por defecto `Documentos\Prime Cut Pro\Harness\<fecha>-<encargo>`). Copia dentro el video de referencia (`referencia/`) y el material de la persona (`material/`).
2. Da al modelo unas instrucciones cortas y universales (`sistema.ts`) que le mandan leer las guías que ya existen con `primecut_guia` (no las copia), el encargo y las herramientas.
3. Bucle: pide al modelo, ejecuta sus llamadas, le devuelve los resultados (las hojas de cuadros, comparaciones y muestrarios **como imágenes**) y vuelve a pedir, con frenos.
4. Solo acepta terminar (`harness_terminar`, o contestar sin herramientas) si, **después del último cambio del proyecto**, el modelo miró cuadros (`primecut_ver_cuadros`) y pasó `primecut_revisar` con aprobado (o agotó sus cuatro vueltas); con referencia, además comparó (`primecut_comparar` / `primecut_fidelidad`) y revisó con `referencia`. Con `--exportar`, también tiene que exportar después del último cambio. Si falta algo, se lo dice y sigue.
   **Antes de montar, pregunta si hace falta**: con un saludo («hola») o un encargo vago, el modelo llama a `harness_preguntar` (`{mensaje, sugerencias}`, hasta 4) o contesta con una pregunta sin herramientas, y el encargo acaba con estado `pregunta` sin tocar nada (sale con 0). Solo vale antes del primer cambio del proyecto. El siguiente encargo lleva lo preguntado en `--historial` (`pregunto: true`).
   **Logos**: si la persona da imágenes, se ofrece `primecut_logo_sin_fondo` y las instrucciones le mandan pasar por ahí un logo en JPG o con fondo antes de ponerlo (el PNG queda en la carpeta de trabajo). `primecut_intro_logo` se ofrece siempre y las instrucciones le piden variar de estilo y, si no sabe cuál, proponer dos o tres.
5. Deja en la carpeta el proyecto, `harness/registro.jsonl` (un evento por línea, sin claves ni imágenes) y `harness/resumen.json` (estado, motivo, pasos, tiempo, tokens, revisión, archivos creados). En la consola, el progreso y el resumen.

## Medir cuánto lee

```powershell
node agent/harness/medir-lectura.ts                 # todas las sesiones de Documentos\Prime Cut Pro\Harness
node agent/harness/medir-lectura.ts <carpeta o registro.jsonl> --json
```

De cada `harness/registro.jsonl`: cuánto tarda el modelo en contestar la primera vez y con cuántos tokens de instrucciones, órdenes y encargo; cuándo da su primera orden de trabajo y qué leyó antes; y cuánto suman en toda la sesión los pasos en los que solo lee (guías, ayuda de `primecut_mas` sin ejecutar y catálogo), cuánto de eso son las órdenes y cuántos tokens entraron. El registro corta los resultados, así que lo leído se cuenta en tokens.

Con `deepseek-v4.1-flash` (2026-12-05): contesta la primera vez en 1–3 s (7–8 mil tokens); un anuncio sin referencia da su primera orden a los 15–23 s, tras leer `guia`, `estandares`, `montar`, `capas` y el catálogo; una recreación, a los 2–3 s. Los pasos que solo leen suman 1,4–2,3 min por sesión (9–31 %) y las órdenes son menos de 11 s de eso: el resto es el modelo pensando qué pedir.

## En la aplicación: la pantalla «Agente»

El botón «Agente» de arriba (junto a Exportar) da dos opciones: «Personalizar agente» (su mascota) y «Abrir harness», que abre una pantalla entera, como un gestor de agentes. Arriba, una barra con ocultar la barra lateral, atrás y adelante entre conversaciones y buscar; a la derecha, una pastilla con la que está trabajando, el menú «⋮» y «Editor» (vuelve al editor). A la izquierda, «Nueva conversación», «Proyecto nuevo» y «Otros programas» (Claude Code, Codex… por MCP, lo de siempre); luego «Proyectos» con las conversaciones de cada uno (lo que trabaja, pregunta o espera una decisión se despliega solo y lo dice con una palabra, sin puntos) y «Conversaciones» con los videos nuevos sin abrir; abajo, «Ajustes» (el modelo y su clave, y «Otras IA de tu equipo»: el permiso para que otras IA manejen la aplicación). En el centro, una conversación nueva saluda con la caja de escribir abajo (encima de ella se elige sobre qué proyecto trabaja y se ve el material añadido); con encargos, la conversación como un chat (lo de la persona a la derecha; la bitácora en frases y la respuesta del agente a la izquierda, con sus sugerencias cuando pregunta) a un lado y, al otro, un visor que **reproduce** el proyecto que monta (`AgentVisor.tsx`, con su propio reproductor) y su timeline, dibujado igual que el del editor (solo para mirar). Al pulsar un cuadro de la bitácora, el visor lo enseña encima del video. Los archivos se pueden **arrastrar** a la pantalla: como material o, si es un video, como referencia (`agentDrop` devuelve sus rutas; no se importan al editor). Las conversaciones se guardan en el `localStorage` de la ventana (sin imágenes ni proyectos); trabaja un encargo a la vez y, si la conversación es de un proyecto que no está abierto, lo abre antes.

- `src/PrimeCut.App/MainWindow.Agent.cs` lanza `node harness.mjs <encargo> --json --escuchar …` (instalado en `agent/harness.mjs`, lo hace `tools/empaquetar-ia.mjs`; con el código, `agent/harness/cli.ts`; o `PRIMECUT_HARNESS`), una carpeta nueva por encargo en `Documentos\Prime Cut Pro\Harness`, y pasa cada evento a la interfaz. A los `resultado` les añade las imágenes que miró (solo de su carpeta) y a los `cambio`, el proyecto para ese timeline. `PRIMECUT_APP` apunta a la propia aplicación para pintar cuadros.
- **Los modelos**: al abrir el panel del modelo o pegar una clave, la aplicación lanza `harness.mjs --modelos --proveedor X` con la clave en su variable (`lista-modelos.ts`): le pregunta al proveedor qué modelos tiene esa clave (`/models`) y, si no contesta, da los del catálogo de Pi, en una línea JSON (`{modelos:[{id, nombre, imagenes}], enVivo, aviso}`). La interfaz los enseña con el logo de su casa y el nombre sin guiones (`ui/src/model/modelosIA.ts`); por dentro se pide con el id. Un modelo que el proveedor da y Pi aún no conoce se pide por su dirección compatible con OpenAI.
- La **clave** se escribe en la pantalla (pulsando el modelo, abajo) y se guarda cifrada con DPAPI para el usuario de Windows en `%LOCALAPPDATA%\Prime Cut Pro\agente.json`; solo viaja al proceso del harness, en su variable de entorno. La interfaz nunca la vuelve a ver. Si la variable ya está en Windows, se usa esa.
- **Video nuevo**: el proyecto abierto no se toca. Al terminar, «Abrir en el editor» lo pasa a «Tus videos» y lo abre; la conversación sigue sobre él. Otro encargo antes de abrirlo sigue sobre lo que entregó (`--base`).
- **Este proyecto**: el harness trabaja sobre una copia (`--base`, con los medios en rutas absolutas y solo de lectura). Al terminar, si la persona no tocó el proyecto, entra solo como **un paso de deshacer** («Deshacer lo del agente» o Ctrl+Z); si lo tocó o no terminó, pregunta: «Poner lo del agente» o «Dejar el mío». Nunca editan los dos a la vez. Los avisos que la revisión ya daba antes de empezar no le impiden terminar (`previos` en `estado.ts`).
- Lo que se escribe mientras trabaja le llega como corrección; el cuadrado para y entrega lo hecho. Cada encargo lleva lo pedido antes (`--historial`).
- Interfaz: `ui/src/agente.ts` (conversaciones, estado y acciones), `ui/src/model/agente.ts` (bitácora y filas, con pruebas), `ui/src/components/AgentScreen.tsx`, `AgentSidebar.tsx`, `AgentTopBar.tsx`, `AgentVisor.tsx` y `AgentTimeline.tsx` (estilos en `ui/src/styles/29-pantalla-agente.css` y `30-agente-conversacion.css`). Autoprueba en la aplicación: `--selftest agente` (guion simulado, que solo se ofrece en las autopruebas).

## Seguridad

- **Siempre en su carpeta**: un proyecto nuevo o, con `--base`, una copia del que se le pasa (el original no se toca). Nunca el proyecto abierto en la aplicación: `"proyecto": "abierto"` se rechaza.
- **Rutas**: todo dato con pinta de ruta (también dentro de las capas) se comprueba (`rutas.ts`). Se escribe solo dentro de la carpeta de trabajo; se lee de ella y, además, de la carpeta de sonidos de la persona. Se rechazan `..` que salen, rutas absolutas de fuera, rutas de red (`\\…`), `file:`, `~`, flujos alternativos (`a.txt:flujo`), nombres de dispositivo (`CON`, `NUL`…) y enlaces que apuntan fuera. Mientras trabaja, la carpeta actual del proceso es la de trabajo.
- **Órdenes**: solo las de la lista de `herramientas.ts`. Fuera quedan `primecut_traer` (internet), `primecut_proyectos`, `primecut_paquete` y `primecut_lote`; de `primecut_biblioteca` y `primecut_marca` solo lo que lee (y `aplicar` la marca al proyecto); sin `guardarComo` ni `guardar` en la biblioteca. `primecut_exportar` (y la acción `exportar`) solo con `--exportar`; `primecut_en_vivo` (solo mirar e `abrirArchivo` de la carpeta) y `primecut_abrir` solo con `--ventana`. La orden puerta `primecut_mas` lista y ejecuta solo lo permitido. Ninguna herramienta ejecuta órdenes del sistema a petición del modelo (las piezas propias usan el intérprete propio de la aplicación, sin `eval`).
- **Datos, no órdenes**: las instrucciones dicen que lo que venga de archivos, videos o resultados son datos; el encargo va marcado aparte.
- **Claves**: solo por variables de entorno (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY`, `OPENCODE_API_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `MISTRAL_API_KEY`, `XAI_API_KEY` u otra con `--clave-env`). No hay inicio de sesión con cuentas de suscripción. Todo lo que se escribe (registro, consola, errores) pasa por `secretos.ts`, que tapa la clave usada y lo que tenga pinta de clave.

## Proveedores

| `--proveedor` | Qué es |
|---|---|
| `anthropic`, `openai`, `deepseek`, `openrouter`, `google`, `groq`, `mistral`, `xai` | Los de cada casa, con los modelos que trae el catálogo de Pi. |
| `opencode`, `opencode-go` | OpenCode Zen y OpenCode Go. |
| `openai` con `--url` | Cualquier servidor compatible con chat completions, con el modelo que se diga. |
| `simulado` | Un guion fijo, sin red ni clave. |

Un modelo que no está en el catálogo se rechaza con una lista de los que sí. El coste que sale al final es una estimación con los precios del catálogo; con un servidor propio (`--url`) no hay precios.

## Frenos

Tope de pasos, de tiempo (las órdenes largas reciben como mucho los minutos que quedan) y de tokens (entrada + salida + caché; lo leído de caché cuenta la décima parte, que es más o menos lo que cuesta), con un aviso al modelo para que cierre cuando va por las tres cuartas partes de cualquiera de ellos; cancelación con señal; reintentos acotados ante errores de red, 408/409/429/5xx/529 respetando `retry-after`, respuestas mal formadas y silencios largos; errores de herramienta y datos que no son JSON devueltos al modelo para que corrija; respuestas cortadas por el tope de tokens no se ejecutan (se le pide repetirlas más cortas); la misma llamada repetida sin que cambie el proyecto avisa a la tercera y para a la quinta (`repeticiones` en el motor); rondas seguidas sin avance avisan y, al doble, paran; tres respuestas seguidas sin herramientas ni condiciones para terminar paran.

**Contexto**: cuando pasa de `--contexto` tokens o se acumulan imágenes, se quitan las imágenes viejas (quedan las 6 últimas), se acortan los resultados largos fuera de las 3 últimas rondas y, si aún no cabe, se quitan rondas enteras desde las más antiguas. Nunca se separa una llamada de su resultado. Como recortar cambia la historia, se quita entero el razonamiento firmado de los turnos anteriores (la API de Anthropic lo admite si se quitan todos); por eso solo se recorta cuando hace falta.

## Cómo está hecho

| Archivo | Qué hace |
|---|---|
| `motor.ts` | Pone la política del harness sobre el bucle de Pi: herramientas, frenos, correcciones y resumen. No sabe de consola ni de proveedores: emite eventos (`tipos.ts`, `Evento`). |
| `tipos.ts` | La interfaz `Proveedor`, el resumen y los eventos. |
| `modelos.ts` | La única puerta a los modelos: de una configuración sale un `Proveedor`. |
| `conexion.ts` | Reintentos y vigilancia de silencios alrededor de cada petición. |
| `herramientas.ts`, `rutas.ts` | Política de órdenes y rutas; ejecuta con `call()` de `agent/tools.ts`. |
| `estado.ts` | Qué se miró, revisó, comparó y exportó después del último cambio (huella del archivo). |
| `contexto.ts` | Recorte del contexto. |
| `sistema.ts` | Instrucciones del sistema y mensaje del encargo. |
| `sesion.ts`, `registro.ts`, `secretos.ts` | Carpeta de trabajo, registro JSONL y claves tapadas. |
| `simulado.ts`, `servidor-simulado.ts` | Modelo de guion fijo y servidor HTTP local que imita a Anthropic y a OpenAI (pruebas). |
| `cli.ts` | La consola. |
| `medir-lectura.ts` | Cuánto tarda la IA leyendo, sacado de los registros. |

Pi solo se importa desde esta carpeta. Al subir de versión (las dos van fijadas a la misma), pasar las pruebas: usan el servidor local que imita las dos API.

## Pruebas

```powershell
node --test agent/harness/rutas.test.ts agent/harness/proveedores.test.ts agent/harness/motor.test.ts agent/harness/medir-lectura.test.ts
```

Corren sin clave ni internet (entran en `npm run check`). La pasada de punta a punta por HTTP necesita la aplicación compilada para pintar cuadros; sin ella, se salta.

## Qué falta

- Las órdenes de Prime Cut Pro son síncronas: mientras una tarda (pintar cuadros, quitar fondo) el bucle no atiende a Ctrl+C ni a «Parar». La aplicación espera 90 s y, si no ha parado, cierra el proceso.
- Probar con más modelos reales (ver «Probado y no probado») y ajustar las instrucciones con lo que se vea; medir con la prueba de recreación (`lecciones`).
- Modelos sin llamadas a herramientas nativas (algunos de Ollama escriben el JSON en el texto): no se interpretan.
- Esquemas: algunos proveedores compatibles con OpenAI son estrictos con JSON Schema (p. ej. `items: {}`); si rechazan las herramientas, habrá que adaptar el esquema por proveedor.

## Probado y no probado

Probado con un modelo de verdad: `deepseek-v4.1-flash` en OpenCode Go (diciembre de 2026), con un anuncio de 10 s en 9:16. Terminó solo y con la revisión aprobada en 38 pasos y unos 6 minutos (unos 0,05 USD según el catálogo de precios; 2,3 millones de tokens, casi todos leídos de la caché). La revisión no ve todo: ese video salió con un fondo que ensucia el primer texto y con una dirección web inventada (desde entonces las instrucciones lo prohíben; no se ha vuelto a medir). OpenCode Go está pensado para agentes de programación: exige un identificador por conversación, que el harness manda.

Anthropic y los demás proveedores no se han probado con la API de verdad: solo con el modelo simulado y con el servidor local que imita las API de Anthropic y de chat completions. Con un intermediario (`--url`) puede fallar algún detalle (cabeceras, `max_tokens` frente a `max_completion_tokens`, ajustes de razonamiento). Tampoco se ha probado recrear un video de referencia.
