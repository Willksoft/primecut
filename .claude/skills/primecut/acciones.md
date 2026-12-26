# Lo que hace la aplicación (primecut_acciones)

## Lo que hace la aplicación (`primecut_acciones`)

La aplicación se abre fuera de la pantalla, hace las acciones en orden con las mismas funciones que sus botones y guarda el proyecto. Si una falla, no se guarda nada; la versión anterior queda en `<proyecto>.antes`. `capa` es un número de `primecut_ver` o su nombre; `principal`, el número de clip de la pista principal (la numeración vale para el momento de cada acción).

```json
[
  {"accion":"quitarSilencios","minimo":0.5},
  {"accion":"subtitulos","idioma":"es","estilo":"palabra:inmobiliaria"},
  {"accion":"estabilizar","principal":1,"suavizado":30},
  {"accion":"exportar","preajuste":"reels","nombre":"Final"}
]
```

| Para | Acciones |
|---|---|
| Saber qué se dice (tú no oyes) | `transcribir` |
| Subtítulos y captions | `subtitulos`, `ponerSubtitulos` (`lineas`, `srt` o `palabras` con el tiempo de cada una), `estiloSubtitulos`, `plantillasDeSubtitulos`, `leerSubtitulos`, `traducirSubtitulos` (`textos`: tu traducción de cada una de las `frases` de `leerSubtitulos`, en su orden), `guardarSubtitulos` |
| Montar varias tomas | `elegirTomas`: de cada frase repetida se queda la mejor. Primero con `aplicar: false` (lista frases y tomas), luego `elegir: [[frase, toma]]` si no te convence la propuesta. Con `guion` monta en ese orden y quita lo demás |
| Clips cortos de un video largo | `clipsCortos`: escucha, propone los mejores momentos y pone cada uno en su línea de tiempo, en vertical y con captions. Primero con `aplicar: false` (lista los `momentos` con su segundo y su título) y luego `momentos: [1, 3]`. `cuantos` (5), `segundos` (30), `vertical`, `captions`, `estilo`. Sobre un archivo, el cuadro pasa a 9:16 para todas las líneas: trabaja en una copia si el original va en horizontal |
| Video al ritmo | `videoAlRitmo`: cambia de plano en los golpes de una canción del proyecto (antes añádela con `primecut_agregar_medio`). `cancion`, `medios` [nombres], `ritmo` (tranquilo, normal, rapido), `segundos` (30: la mejor parte; 0: entera), `movimiento` |
| Cortar | `quitarSilencios`, `quitarPalabras` (muletillas, pausas), `cortar`, `recortarInicio`, `recortarFinal`, `borrarTramo`, `borrar`, `duplicar` |
| Voz y sonido | `voces`, `narrar`, `quitarRuido`, `igualarVolumen`, `sonido` (voz, ecualizador, compresor, `siseos`, `compuerta`, `retumbo` y `volumen`), `bajarMusica`, `separarAudio`, `marcarRitmo`, `marcarEscenas` (marcas en los cambios de plano; `sensibilidad`), `pluginsVst`, `vst` (efectos VST3 instalados, solo Windows) |
| Imagen | `camaraLenta` (`velocidad` 0,1 a 1; `modo`: movimiento calcula los cuadros intermedios, fundido es rápido), `estabilizar`, `limpiarVideo` (`ruido`, `parpadeo`, `lente`), `video360` (hacia dónde mira un video de 360), `invertir`, `congelar`, `seguirObjeto`, `taparZona` (desenfoca o pixela una cara o una matrícula y la sigue), `seguirMascara`, `seguirSuperficie` (una imagen pegada a una pantalla o un cartel que se mueve: antes colócala encima), `reencuadrarVertical`, `pantallaDividida`, `quitarFondo` (mejor con `primecut_quitar_fondo`), `fondoDetras` (`principal`, `medio`: otro fondo para ese clip), `capasEditables` (una pieza del catálogo pasa a capas sueltas) |
| Organizar | `deshacerClip` (solo lo último de ese clip, con la aplicación abierta), `compuesto`, `deshacerCompuesto`, `agrupar`, `lineaDeTiempo` (varias por proyecto: `nueva`, `duplicar`, `abrir`, `quitar`, `poner`; se exporta la abierta), `sincronizarAudio`, `sincronizarClips` (dos o más clips ya colocados, por el sonido), `camara`, `pista` (`muted`, `locked`, `hidden`, `solo`), `mezclar` (volumen, balance, graves y agudos de toda una pista; `altavoz` en 5.1; `maestro` es el volumen de todo el proyecto; `restablecer`), `pegarAtributos` (`de`, `que`: aspecto o sonido), `fundidoCruzado` |
| Repetir cambios | `macros` (los que hay, con lo que hace cada uno), `macro` (`nombre`; antes elige con `capas` o `principales`), `grabarMacro` y `terminarMacro` (`nombre`): guarda para la persona lo que hagas entre las dos |
| Sacar el video | `exportar` (o `primecut_exportar`; con `sonoridad` lleva el sonido a unos LUFS: -14 redes, -16 podcast, -23 televisión; con `canales: "5.1"`, sonido envolvente) |

- Los datos de cada una están en la descripción de `primecut_acciones`.
- Subtítulos y `transcribir` necesitan el modelo de voz: si falta, pide a la persona que lo descargue en Texto → Subtítulos.
- Tardan: transcribir, cerca del doble de lo que dura el video.
- **Exporta solo cuando te lo pidan.** Nunca sobrescribe: numera.
- Lo que crea la aplicación (voz, video al revés, fotos congeladas) queda en `generados`, junto al proyecto. No borres esa carpeta.

