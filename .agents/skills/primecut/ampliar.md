# Crear en la aplicación lo que no existe

Para agentes **con acceso al código** (este repositorio). Cuando un video pide un efecto, una transición, una pieza, un material o un movimiento que la aplicación no tiene, se añade **como algo reutilizable** que cualquiera pueda poner y personalizar, nunca pegado a ese video. Si solo tienes las herramientas `primecut_*`, dilo y propón lo más cercano.

Textos de la interfaz y comentarios, en español. El modelo puro está en `ui/src/model` (sin navegador, con pruebas al lado); lo que dibuja, en `ui/src/media`; la exportación, en `src/PrimeCut.Engine`.

## Sin tocar el código: la biblioteca propia

Un material, degradado o acabado con otros colores, un estilo de texto (con su fusión) o de varios textos, un **elemento o una transición** (capas de texto, forma, pieza y ajuste), un movimiento, un efecto (también uno **nuevo**, con fórmulas sobre los números del motor: `guardarEfectoNuevo`, ver el catálogo `numerosDeEfecto`), un preajuste, una curva de velocidad, una foto propia (`mi-img:…`), un video o sonido (carpeta `medios/`) o una **plantilla** (un proyecto entero con sus fotos, videos y sonidos) **no necesitan código**: `primecut_referencia` lee una imagen de referencia y propone paleta y degradado; `primecut_biblioteca` lo guarda (`guardar…`) en `Documentos/Prime Cut Pro/Biblioteca propia/biblioteca.json` (formato versión 2, `ui/src/model/mylibrary.ts`: `materiales`, `packs`, `estilos`, `elementos`, `movimientos`, `acabados`, `efectos`, `efectosNuevos`, `preajustes`, `curvas`, `imagenes`, `medios`, `proyectos`, `plugins`; la versión 1 se sigue leyendo), con `exportar` e `importar` para pasarla a otra persona (un `.zip` lleva también `medios/`; formato en `ui/src/model/zip.ts`), y sale en los catálogos y, con la aplicación abierta, en sus paneles (Texto, Materiales, Animaciones, Plantillas y Gráficos → «De plantillas»; clic derecho sobre capas del timeline → «Guardar como mi elemento / transición»). Cada cosa se revisa al entrar (sin fotos, videos ni rutas del equipo). El código (`ui/src/model/textpacks.ts`, `gradients.ts`, `material-presets.ts`) solo hace falta para lo que va **en la aplicación de fábrica** o para un dibujo nuevo (un patrón de degradado más, una pieza) o para un efecto que necesite un dibujo nuevo en el sombreador (no basta con mover los números que ya hay: `ui/src/media/gl.ts` y `src/PrimeCut.Engine/Effects.cs`).

## Antes de escribir

Busca si ya existe (`primecut_catalogo` y el código). Un diseño que solo cambia de color, fondo o texto no es nuevo: va como ajuste o variante (`styles`) del que hay.

## Qué tocar según lo que falte

| Falta | Dónde | Ojo |
|---|---|---|
| **Efecto animado o de cámara** | `model/animfx.ts` (`fx(grupo, id, nombre, (t, fuerza) => números)`); los de cámara y zonas, `model/animfx-camera.ts` | Con los números que ya hay (`PARAMS`) no hay que tocar nada más |
| **Un número nuevo por punto de imagen** | `PARAMS` (al final) en `animfx.ts`, el sombreador en `media/gl.ts` **y** `src/PrimeCut.Engine/Animate.cs` | Mismo índice y misma cuenta en los dos, y `Count` en el motor; si no, el video exportado no se parece al visor o la exportación falla |
| **Transición propia** | `model/ktrans.ts`, `own(grupo, id, nombre, p => ({ a, b }))` | En `p=0` el que sale está quieto; en `p=1` el que entra está en reposo |
| **Entrada, salida o movimiento de clip** | `model/motion.ts` (`ENTRANCES`, `COMBOS`) | En `k=0` la imagen queda en su sitio |
| **Pieza animada** | La ficha en un `model/kit-*.ts` (`KitKind`) y su dibujo en `media/`, `DRAW['tipo'] = (b) => …` (ver `media/particles.ts`); impórtalo en `media/graphics.ts` y suma la ficha a `KIT` en `model/kit.ts` | Nada al azar de verdad (usa `hash`): visor y exportación tienen que dar lo mismo. Envuelve en `unit()` lo que se pinta con varias pinceladas, para poder separarlo en partes |
| **Material o degradado** | `model/material-presets.ts`, `model/gradients.ts`; si es un material nuevo, su sombreador en `media/material.ts` | El cristal desenfoca lo de debajo: compruébalo sobre una foto, no sobre negro |
| **Cámara: lente, movimiento o profundidad de campo** | Una receta más en `CAMERA_PRESETS` de `model/camera-presets.ts` (`lens`, `move`, `field`); su prueba en `model/cameras.test.ts` | Las claves son de la cámara (en orden, dentro de lo que dura y dentro de lo permitido por `CAMERA_PROPS`); el catálogo del agente (`que: "camaras"`) y la ficha del módulo salen solos de la lista |
| **Cambiar cómo se ajusta el borde de «Quitar fondo»** | `model/cutout.ts` (`edgeSteps`: desenfoque y rampa), el paso `cutOut` de `media/gl.ts` **y** `Matted` en `src/PrimeCut.Engine/Renderer.cs` | Visor y exportación tienen que hacer la misma cuenta; compruébalo sobre un fondo de color liso, no sobre negro |
| **Cambiar el modelo de recorte de personas** | El `.onnx` en `assets/modelos/`, `src/PrimeCut.Engine/Matting.cs` (entrada y normalización) y `MattePixels.cs`; sube `Matting.Version` y apunta origen y licencia en `assets/modelos/NOTICE.md` | Solo licencias permisivas (Apache-2.0, MIT, BSD); nada con GPL. Compáralo con cuadros reales y mide la estabilidad como en `docs/QUITAR-FONDO.md` |
| **Proyecto listo (una recreación)** | Un `MotionPlan` como los de `model/templates.ts` o `model/prism.ts`, y su ficha **al principio** de `PROJECTS` en `model/ready.ts` | Capas nombradas «Grupo: parte»: así cada grupo entra solo en la biblioteca (`model/library.ts`) |
| **Plugin de serie** (ajustes con vista previa y «Aplicar») | Un `PluginDef` más en `PLUGINS` de `model/plugins.ts` (formato en la guía `plugins`); si necesita una pieza, primero la pieza | Solo pide animaciones, piezas y transiciones que existen (la prueba `agent/plugins.test.ts` lo revisa opción por opción). Uno propio no necesita código: `primecut_plugins crear` |
| **Una letra propia que usa un proyecto listo** | `node tools/letras/incluir-letra.mjs letra.woff2 --peso 200 --origen "…"` (la copia a `ui/public/letras/` y la apunta en `model/letras-incluidas.json`) | Sin ella el proyecto depende de la biblioteca de quien lo hizo; la prueba `bundled-fonts.test.ts` lo exige. Solo licencias libres (OFL), con su aviso dentro del archivo |

## Después de añadirlo

1. Que la IA también lo alcance: `agent/layers.ts` o `agent/tools.ts` si hace falta, y la skill (`SKILL.md` y sus copias en `.claude/skills` y `.agents/skills`, iguales).
2. Ayuda (`ui/src/model/help.ts`) y `README.md`.
3. Comprobar, en este orden:

```
cd ui && npx tsc -b && npm test && npm run build
node --test agent/agent.test.ts
dotnet build -c Release
```

4. Mirarlo: `node agent/cli.ts mirar <proyecto> --segundos "0.2|1|2.5"`, también en mitad del gesto.
5. Si tocaste el motor, comparar un video exportado corto con el visor (exporta solo con permiso de la persona).

No leas `.env`, no empaquetes instaladores ni hagas commit sin que te lo pidan.
