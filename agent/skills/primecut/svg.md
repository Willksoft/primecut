# Importar SVG (Figma) e iconos

Un SVG entra como **capas editables**, no como una foto: rectángulos y círculos con su radio, trazados con todos sus comandos (arcos incluidos), textos con su letra, tamaño y color, grupos con sus transformaciones, relleno, trazo y grosor, opacidad, degradados lineales y radiales, sombras sencillas, recortes rectangulares redondeados e imágenes incrustadas en base64. Los nombres (`id`, `data-name`, `<title>`) se conservan como «Grupo: parte» y el orden de apilado también. Todo se escala para que quepa en el cuadro conservando la proporción (el lado largo ocupa el 90 %).

## En la aplicación

- **Medios → SVG**: elige el archivo y responde «Como capas editables» o «Como imagen».
- **Arrastrar** un `.svg` a la ventana hace lo mismo.
- **Ctrl+V** con un SVG copiado de Figma («Copiar como SVG») lo pega como capas.
- Entra todo en **un solo paso de deshacer**.

## Con el agente

```
primecut_svg {"proyecto":"…", "archivo":"C:/…/pantalla.svg", "en":0, "segundos":5}
primecut_svg {"proyecto":"…", "texto":"<svg …>…</svg>", "en":2, "segundos":4, "x":0.5, "y":0.5, "tamano":1, "grupo":false}
```

- `archivo` o `texto` (uno de los dos).
- `en` (0) y `segundos` (5): cuándo entra y cuánto dura.
- `x`, `y` (0,5) y `tamano` (1): centro y escala del SVG entero.
- `grupo` (false): junta las capas en un compuesto editable. Si hay más capas que pistas libres, se agrupan solas en compuestos; nunca se pierden.
- Devuelve `capas`, `nombres`, `compuestos` y `avisos`.

Después se retocan con `primecut_capas` o `primecut_cambiar` como cualquier capa: color, grosor, textos, posición, fotogramas clave.

## Iconos de interfaz

Los iconos de Lucide (ISC) están también como **formas**: en Formas → Iconos, o con el agente:

```
primecut_catalogo {"que":"formas", "buscar":"campana"}
primecut_capas {"proyecto":"…", "capas":[{"tipo":"forma","forma":"icon-bell","color":"#ffd60a","grosor":0.04,"ancho":0.2,"alto":0.2,"en":1,"hasta":3}]}
```

Se buscan en español e inglés (ajustes, usuario, enviar, micrófono, campana, corazón, casa, buscar…). Son vectores editables: color, grosor y tamaño como cualquier forma.

## Lo que no se puede convertir

Filtros raros, máscaras complejas, patrones, `foreignObject` y textos girados se omiten **con un aviso**; nunca en silencio. Las imágenes solo se aceptan incrustadas en el propio SVG (`data:image/...;base64`), nunca desde direcciones externas. El SVG es de fuera: no se ejecutan scripts ni entidades XML, y hay límites de tamaño, nodos y profundidad.

Si un SVG trae un recorte rectangular redondeado, se aplica como máscara a las capas que quepan dentro. Los degradados de más de tres colores toman el primero, el de en medio y el último.
