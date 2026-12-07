# Lottie: importar y exportar

Lottie es el JSON de animación que usan las webs y las apps. **No es un video**: no lleva video, audio ni píxeles animados. Prime Cut Pro lo lee y lo escribe sin instalar nada.

## En la aplicación

- **Importar**: en Medios, botón «Lottie» (o arrastra un `.json` o `.lottie` a la ventana). Si eliges un JSON que no es Lottie, se avisa y no se toca nada.
- **Exportar**: en «Exportar», «Guardar como Lottie…», o clic derecho sobre las capas elegidas → «Guardar como Lottie…».
- Antes de guardar sale **la lista de lo que no viaja**. Si aceptas, se guarda igualmente; nada se pierde en silencio.
- La importación entra en el cursor y ocupa **un solo paso de Deshacer**. Si hay más capas que pistas, se agrupan en un compuesto editable.

## Qué viaja

- Formas: rectángulo con radio, elipse, polígonos, estrellas y trazados propios, con relleno, degradado lineal o radial, trazo, puntas y recorte (trim).
- Textos como capas de texto: letra, tamaño, color, alineación y varias líneas.
- Imágenes incrustadas en base64.
- Posición, escala, giro, opacidad y anclaje, con sus fotogramas clave y sus curvas.
- Precomposiciones y máscaras sencillas (rectángulo, elipse y libre).
- Los compuestos del proyecto salen como precomposiciones.

Las curvas suaves, constantes, de frenada y de arranque se escriben como bézier; «mantener», como claves quietas (`h: 1`). Los **muelles, rebotes y pasadas** no caben en una bézier: se muestrean a los fotogramas por segundo del Lottie (la prueba mide el error y lo deja por debajo de 0,02 del ancho del cuadro).

## Qué no viaja (se dice antes de guardar)

Video y audio, efectos y filtros, corrección de color, croma, quitar fondo, desenfoque de movimiento, cristal y materiales, piezas dibujadas por código, animaciones de letras, transiciones, repetidores, sombras, rellenos especiales, máscaras animadas o compuestas, fotos dentro de una forma y el emparentado (se aplana en las claves de cada capa).

## Con el agente

```json
{"orden": "importar", "proyecto": "C:/video.primecut", "archivo": "C:/animacion.json", "en": 0}
{"orden": "exportar", "proyecto": "C:/video.primecut", "archivo": "C:/salida.json", "fps": 30}
{"orden": "exportar", "proyecto": "C:/video.primecut", "capas": ["Título", "Tarjeta"]}
```

Exportar devuelve `archivo`, `capas`, `formas`, `textos`, `imagenes`, `compuestos`, `segundos`, `fps` y, si hay algo que no viaja, `noViaja` con la lista. Importar devuelve `capas`, `segundos`, `fps`, `imagenes` y `avisos`.

## Límites y seguridad

- Un `.json` de hasta 32 MB; un `.lottie` (zip) de hasta 64 MB. Hasta 2.000 capas y 120 imágenes (4 MB por imagen).
- Un archivo de fuera **no ejecuta nada**: se ignoran expresiones, efectos y direcciones externas. Las imágenes de fuera no se cargan; las incrustadas sí.
- Al importar se conservan nombres, orden de apilado, colores, tiempos y curvas. Lo que no se puede convertir sale en `avisos`.
