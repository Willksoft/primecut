# Quitar fondo: cómo funciona y qué se midió

La aplicación separa a una persona del fondo en videos y fotos, sin internet, sin GPU y sin Python. Sirve para ver
a la persona sola (para cambiar el fondo) y, sobre todo, para que textos, formas, piezas o fotos pasen **por detrás
de ella** («detrás de la persona»).

## Cómo trabaja

1. **Se analiza una vez.** `PrimeCut.Engine/Matting.cs` decodifica el video con FFmpeg, pasa cada cuadro por MODNet
   (ONNX Runtime en la CPU) y mezcla cada cuadro con sus vecinos (`Reach`, 2 por defecto) para que no parpadee.
2. **Se afina con el cuadro real.** Un filtro guiado (`MattePixels.cs`, idea de He, Sun y Tang) lleva el recorte, que
   sale a la medida del modelo, a la resolución del video y lo ajusta a los bordes de la imagen (pelo, dedos, tela).
3. **Se guarda como un video en gris** (un cuadro por cada cuadro del original; blanco = persona, negro = fondo,
   grises = bordes suaves) junto al proyecto. El clip guarda qué recorte usa y los ajustes de borde.
4. **Visor y exportación hacen la misma cuenta** (`ui/src/model/cutout.ts`, `media/gl.ts`, `Renderer.cs`).
5. **Un mismo video se analiza una sola vez**: los demás clips que lo usan reutilizan el recorte.

Desde un agente: `primecut_quitar_fondo` (acciones `estado`, `quitar`, `analizar`, `ponerFondo`, `ajustar`,
`descartar`) y, en `primecut_capas`, `detras: true` en la capa que debe pasar por detrás de la persona.

## Lo que pesa

| Pieza | Tamaño | Licencia |
|---|---|---|
| `assets/modelos/modnet.onnx` (MODNet, pesos en fp16) | 12,4 MB | Apache-2.0 |
| ONNX Runtime (`onnxruntime.dll`, win-x64) | 12,4 MB | MIT |

Origen, cambios y licencias, en `assets/modelos/NOTICE.md`. No se usa ningún modelo con licencia GPL (por ejemplo,
los pesos de Robust Video Matting son GPL-3.0).

## Lo que se midió (portátil de 4 núcleos, sin GPU)

Toma de prueba: `RealtorVideo/Person_walking_showing_property_….mp4` (720×1280, 24 fps, 10 s, 240 cuadros).

| Detalle del modelo | Tiempo por cuadro | Un video de 40 s a 30 cuadros (1.200) |
|---|---|---|
| 192 (rápido) | 169 ms | unos 3,5 minutos |
| 256 | 276 ms | unos 5,5 minutos |
| **352 (por defecto)** | **401 ms** | **unos 8 minutos** |

Medido sobre 2 s (48 cuadros) con el equipo en reposo. Con el equipo ocupado, el mismo análisis tardó más del doble
(996 ms por cuadro): conviene no trabajar a la vez en algo pesado. La aplicación lo hace en segundo plano, con barra
de progreso y se puede cancelar.

**Estabilidad.** Diferencia entre dos cuadros seguidos del recorte de la toma: 1,74 de 255 de media y 3,67 de pico
(incluye el movimiento real de la persona). Sin saltos aislados, que serían parpadeo.

**Vista.** Compuesto sobre verde liso y sobre azul oscuro, con cuadros cada 20 y de cerca: el pelo rubio sale suave y
sin recortes duros, las manos y la tablet limpias. Defectos que quedan: un resplandor claro fino alrededor de la
cabeza cuando el cielo es muy brillante (el ajuste «halo» está para reducirlo) y algo de ruido fino en el borde de
los pantalones y en los pies.

## Lo que no hace

- Es un modelo de **retrato**: está pensado para personas. No se ha probado con objetos, animales ni grupos.
- Solo se ha probado con dos clips verticales de una persona sola; con otras tomas el resultado puede variar.
- No sustituye a un croma bien hecho con fondo verde.

## Para quien cambie el modelo

Solo licencias permisivas (Apache-2.0, MIT, BSD). Sube `Matting.Version`, apunta origen y licencia en
`assets/modelos/NOTICE.md`, y compáralo con cuadros reales y con la medida de estabilidad de arriba.
