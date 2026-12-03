# Fase 0 — resultados de la prueba técnica

Fecha: 27 de noviembre de 2026 · Equipo: i5-7300U, Intel HD 620, 16 GB

## Veredicto

Las dos ideas arriesgadas funcionan con material sintético: **exportar recodificando solo los bordes** y
**previsualizar cortes con WebCodecs**. Falta la condición de aprobación del PRD: probarlo con
**material real** (móvil, cámara o capturas de pantalla).

## Probar la aplicación

```powershell
.\run.cmd
```

Abre un MP4 o MOV (`Ctrl+O` o arrastrando). `Espacio` reproduce, `S` divide, `Supr` borra,
`Ctrl+Z` deshace, `←` `→` avanzan un cuadro, `Ctrl+E` exporta. Para esta fase, usa un video **H.264**.

## Exportación

Cada archivo exportado se comparó cuadro a cuadro con el original, y el audio con un pitido por segundo.
Los 9 casos pasan: ningún cuadro erróneo, audio sin desfase medible.

Casos: H.264 normal, codificado por Quick Sync, fps variable, 29,97 fps, GOP abierto, vertical por
rotación, cortes reordenados, divisiones contiguas y modo Instantáneo.

Video de 10 minutos a 1080p (sintético, 600 MB, 20 cortes):

| Modo | Tiempo | Meta del PRD |
|---|---|---|
| Inteligente | 43 s (más ~3 s de análisis) | < 60 s |
| Instantáneo | 21 s | < 30 s |

## Vista previa

Autoprueba dentro de la aplicación: lee el número de cada cuadro pintado y escucha el audio.

| Medida | Resultado |
|---|---|
| Cuadros equivocados o de trozos borrados | 0 en todos los casos |
| Cuadros saltados (tramos de 7 a 12 s) | 0–2 normalmente; hasta 8 en alguna corrida |
| Atascos | 0, salvo con GOP abierto |
| Abrir (leer el índice del archivo de 40 s) | 60–150 ms |
| Saltar a otro punto | 150–300 ms; ~1 s con keyframes cada 8 s |

Con el PC ocupado compilando se vieron hasta 34 cuadros saltados y algún pitido perdido.

## Lo que se aprendió

1. **Copiar exige buscar justo después del keyframe.** Antes de él, FFmpeg toma el GOP anterior.
2. **En H.264 solo se puede copiar desde un IDR.** Un keyframe de GOP abierto produce un archivo roto.
3. Los bordes recodificados llevan su propio identificador de parámetros (`sps-id=3`).
4. El audio se recodifica entero; así no hay chasquidos en las uniones y cuesta pocos segundos.
5. La ganancia depende de la distancia entre keyframes: con uno cada 8 s se recodificó el 73 % de los cuadros
   del caso de prueba; con uno cada 2 s, el 28 %.

## Límites actuales

- **HEVC (habitual en iPhone) no se puede exportar todavía.** Tampoco video de 10 bits.
- **GOP abierto o con un solo IDR:** la vista previa se atasca y la exportación recodifica todo. Necesita proxy.
- Un solo video por proyecto; solo MP4 y MOV; salida solo MP4.
- Sin guardar proyecto, sin cancelar exportación, sin miniaturas ni forma de onda.
- Cerrar la ventana mientras exporta puede dejar una carpeta temporal `.primecut-*` junto a la salida.

## Sin probar

- Material real.
- Los diálogos de abrir y guardar y arrastrar un archivo sobre la aplicación (la autoprueba los salta).
- Consumo de memoria, tiempo de arranque y archivos de más de 10 minutos.

## Entorno

- Se instaló el SDK de .NET 10 (10.0.404).
- La variable de usuario `DOTNET_ROOT` apunta a otra instalación que solo tiene .NET 8; por eso `run.cmd`
  usa el `dotnet` de Program Files y el `.exe` no arranca con doble clic. No se ha modificado.
- El disco C: tiene unos 7 GB libres.

## Repetir las pruebas

```bash
bash tests/make-media.sh <carpeta>
```

```bash
dotnet build -c Release && (cd ui && npm run build) && dotnet build -c Release
```

```bash
bash tests/verify.sh <carpeta>
```

```bash
bash tests/preview.sh <carpeta>
```
