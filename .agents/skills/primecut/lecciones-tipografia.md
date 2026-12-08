# Tipografías: replicarlas siempre

## Tipografías: replicarlas siempre

Cada texto del video de referencia tiene que salir con **su tipografía** (o la más parecida, dicho con claridad). Nunca dejes la de por defecto «porque no sé cuál es». Método que funciona:

1. **Saca el texto limpio**: un cuadro donde la palabra esté **entera, quieta y grande** (no a mitad de la entrada con desenfoque) y recórtalo ajustado (`ffmpeg -ss <s> -i video -frames:v 1 -vf "crop=ancho:alto:x:y" recorte.png`). Si el texto va sobre un fondo muy cargado, busca otro momento.
2. **Mide el color de las letras** (varios píxeles, sobre fondos distintos) y pásalo a la utilidad.
3. **Compara con candidatas**: `python comparar-fuentes.py recorte.png "Texto" --color "#e4babd" --fuentes playfair-display dm-serif-display bodoni-moda poppins` (está en la carpeta `utilidades` junto a la consola; hace falta Python con Pillow y numpy y, la primera vez, internet para bajar las letras de Google Fonts; sin Python, compara a ojo con `primecut_comparar` siguiendo los demás pasos). Da, por cada forma, el parecido, la inclinación probada y el **grosor del trazo** (grosor de la «I» ÷ su altura), y deja una hoja con tu recorte, la máscara que dedujo y las mejores. El parecido es **orientativo** (con ruido sobrestima el peso); **mira la hoja**.
4. **Decide el peso con el grosor**: mide lo mismo en el ejemplo (ancho de un tallo a media altura ÷ altura de la mayúscula) y elige el peso cuyo número coincida (Playfair Display: 400 = 0,13 · 700 = 0,225 · 900 = 0,29; el ejemplo daba 0,225 → 700).
5. **Mira si es cursiva de verdad o un recto inclinado**: pies planos en «n», «p», «i» y «f» que no bajan de la línea = recto inclinado. La aplicación solo **inclina** (`cursiva: true`); no tiene la cursiva dibujada: usa la familia recta y `cursiva`, y dilo si el original era una cursiva dibujada.
6. **Pon la fuente en el proyecto**: las de la aplicación salen de `primecut_catalogo` con `que: "fuentes"`; las de Google Fonts se pasan como `web:<familia>:latin:<pesos>:<Nombre>` (p. ej. `web:playfair-display:latin:400-700:Playfair Display`). No lo escribas de memoria: `primecut_web` con `accion: "fuentes"` busca entre ~2.000 libres y te da el id exacto y sus pesos (guía `internet`). `sys:<nombre>` solo existe en este equipo: no la uses en nada que se comparta.
7. **Comprueba en pantalla** con `primecut_comparar` en el mismo instante (anchura, remates, inclinación). Con `zona` ceñida al texto entero y `tinta: true` da con números la `letra`, cuánto moverlo, el peso («grosor») y el espaciado («anchoPx»).
8. **Déjalo escrito**: en el `LEEME` del proyecto, qué fuente se usó para qué y si es exacta o aproximada (y por qué), para que quien siga la repita sin medir otra vez.

Equivalencias habituales cuando el original usa una tipografía de pago o del sistema (aproximadas: confirma con la hoja):

| Si el original parece… | Prueba |
|---|---|
| SF Pro, Helvetica Neue, Segoe UI | Inter |
| Gilroy, Circular, Proxima Nova | Poppins, Montserrat, DM Sans |
| Futura | Jost |
| Avenir | Nunito Sans |
| Didot, Bodoni | Bodoni Moda, Playfair Display |
| Playfair y similares | Playfair Display (la aplicación solo inclina: `cursiva`) |
| Serif de titular con trazo muy marcado | DM Serif Display, Abril Fatface, Gloock |
| Serif editorial fino | Instrument Serif, Cormorant |
| Mono de código | JetBrains Mono, IBM Plex Mono |

## Variantes que el catálogo no tiene (Display, «l» con cola, grosores finos)

Si la familia es la buena pero el texto sale más ancho o más grueso, mira si es otra **variante**: tamaño óptico de titular (Inter Display = Inter con `opsz` 32: letras más estrechas y juntas), un grosor fino (ExtraLight 200, Thin 100) o un rasgo (la «l» con cola de Inter es `cv05`). La aplicación no fija ejes ni rasgos al pintar: **congélalos** en una letra nueva e impórtala.

1. `python congelar-fuente.py inter --ejes opsz=32,wght=200 --rasgos cv05 --nombre "Inter Display ExtraLight Cola" --salida letra.woff2` (en `utilidades`; baja la variable de Google Fonts).
2. `biblioteca importarLetra --archivo letra.woff2` da el `fuente` (`own:…`); el `peso` de la capa es el del nombre (ExtraLight = 200).
3. **Cómo decidir**: pinta una rejilla (tamaños ópticos × grosores, todos al mismo eme) con la aplicación y mide contra el original. La proporción entre los anchos de dos renglones no depende del espaciado: elige el tamaño óptico. La **altura de la x** da la escala (`letra`); los **bordes de cada palabra**, el espaciado (`espaciado`, en emes: el que deja los bordes a 1-2 px). La tinta da el grosor, pero la aplicación pinta un 12-15 % más de tinta que el original (pasó igual en dos textos del mismo video): no bajes del grosor con nombre por eso.
4. Un hueco que no cuadra con un espacio (raya y nombre de una firma): dos textos, cada uno en su sitio; el que va entre palabras, con `espaciadoPalabras` (en emes).

Candidatas habituales: didones (Playfair Display, DM Serif Display, Bodoni Moda, Abril Fatface, Gloock, Instrument Serif), geométricas (Poppins, Montserrat, DM Sans, Inter) y de pantalla (Inter, SF Pro → Inter). En la prueba con «Luxury» del ejemplo la utilidad dio Playfair Display con inclinación 0,2–0,3 (correcto) pero con peso 900: con un recorte ruidoso el parecido sobrestima el peso, y el grosor (0,29 frente a 0,225 medido) lo corrigió a 700.

