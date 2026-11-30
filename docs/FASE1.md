# Fase 1 — núcleo de edición

Fecha: 27 de noviembre de 2026

Criterio del PRD: **se edita un video completo con el teclado**. La autoprueba lo hace con dos videos dentro de la
aplicación (importar, dividir, recortar, borrar, marcar, deshacer, copiar, pegar, silenciar, J/K/L, exportar) y el
archivo exportado se compara cuadro a cuadro con los originales.

## Abrir

```powershell
.\run.cmd
```

El botón con forma de teclado muestra todos los atajos.

## Qué hay

- **Importar** varios videos (MP4, MOV, MKV, WebM, AVI) con `Ctrl+O` o arrastrando. Entran al timeline en orden.
- **Biblioteca** con miniatura, duración, resolución y códec. Doble clic o arrastre para añadir.
- **Timeline** magnético con miniaturas y forma de onda: seleccionar (clic, `Ctrl`, `Mayús`), arrastrar para
  reordenar, recortar por los bordes, zoom con `Ctrl` + rueda.
- **Edición** completa por teclado, con marcas de entrada y salida y deshacer/rehacer sin límite.
- **Inspector** con volumen (0–200 %) y silenciar.
- **Proxy automático** cuando el original no se puede previsualizar bien (MKV, HEVC, audio PCM, keyframes muy
  separados). La exportación usa siempre el original.
- **Exportar** a MP4 timelines de varios videos, en modo Inteligente o Instantáneo.

## Límites

- **Mezclar videos de distinto tamaño u orientación no se puede exportar** (llega con el modo Completo, fase 2).
- **Solo se exporta video H.264.** HEVC (habitual en iPhone) se puede cortar, pero no exportar todavía.
- **No se guarda el proyecto.** Al cerrar con cortes, la aplicación pregunta. El autoguardado es de la fase 3.
- Sin imágenes ni archivos de solo audio: necesitan las pistas adicionales de la fase 3.
- `J` retrocede mostrando cuadros sueltos y sin sonido.
- No se puede quitar un video de la biblioteca ni cancelar una exportación.
- Un video cuyo inicio esté recortado por "lista de edición" (algunos recortes hechos en el móvil) puede
  rechazarse al exportar. No se ha probado con un caso real.

## Rendimiento de la vista previa

Depende de lo ocupado que esté el equipo. Con Firefox, Chrome o CapCut abiertos (CPU entre 76 y 100 %) la ventana
pintó solo 20–43 veces por segundo y se saltaron hasta un tercio de los cuadros en cortes muy cortos entre dos
videos. El sonido se mantiene sincronizado. Con el equipo libre, los tramos de un solo video saltan entre 0 y 3
cuadros. **No se pudo repetir la medida de cortes entre dos videos con el equipo libre.**

## Fallos encontrados y corregidos en esta fase

1. Desde MKV (y otros contenedores) la copia empezaba en el keyframe anterior. Ahora pasan antes a MOV sin
   recodificar el video.
2. En los bordes recodificados, dos cuadros con tiempos irregulares podían quedar en el mismo instante.
3. Al llegar un proxy, el reproductor habría seguido usando el archivo anterior.
4. Con el equipo ocupado, el audio llegaba tarde y se perdía. Ahora se prepara con 4 s de margen.

## Sin probar

- Material real en esta versión.
- Los diálogos de importar y guardar, y arrastrar archivos desde el Explorador.
- Proyectos largos (más de unos minutos) y consumo de memoria.

## Pruebas

```bash
bash tests/make-media.sh <carpeta>
```

```bash
cd ui && npm test && npm run build && cd .. && dotnet build -c Release
```

```bash
bash tests/edit.sh <carpeta>
```

```bash
bash tests/preview.sh <carpeta>
```

```bash
bash tests/verify.sh <carpeta>
```
