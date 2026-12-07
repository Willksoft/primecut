# Lecciones: prompt maestro y medir la referencia

# Lecciones: errores que ya se cometieron y cómo evitarlos

Aquí están los fallos reales de montar, recrear y exportar videos con Prime Cut Pro, cada uno con lo que lo causó y lo que funciona. Léelo **antes de empezar** un video de referencia, y vuelve a mirar la sección que toque cuando algo salga raro. Los números son medidas de verdad (portátil de 4 núcleos, sin GPU), no suposiciones.

## Prompt maestro (pégalo al empezar un trabajo)

> Vas a recrear o montar un video con Prime Cut Pro (`primecut_*` o la consola `primecut.mjs`). Antes de tocar nada lee **solo** `primecut_guia` con `tema: "recrear"` (el recorrido, las unidades, las trampas y lo prohibido). `estandares`, `lecciones` (esta lista), `piezas` y `formato` se consultan cuando hagan falta, no al empezar. Reglas:
>
> 1. **Mide, no supongas.** Cuadros a 10 por segundo como mínimo y, en cada entrada de texto, cambio de plano o transición, cada cuadro seguido (24 o 30 por segundo). Colores con píxeles reales, no a ojo; tipografías comparando medidas (grosor del trazo / altura) y formas, no por fama.
> 2. **Recrea lo que pidió la persona, entero**: sus textos, su audio (el de la toma si usa otra toma; el del ejemplo si recrea el ejemplo), con los efectos, transiciones y piezas del ejemplo. Si algo no se puede, dilo al principio.
> 3. **Mira dónde está la persona antes de colocar texto.** Mídelo con el recorte (`primecut_quitar_fondo`) y calcula alturas por plano. Palabras grandes **detrás** (`detras: true`) con la base en lo alto de la cabeza y los hombros; palabras pequeñas **delante**, bajo la barbilla, **nunca sobre la cara**; paneles y tarjetas pegados encima de la cabeza.
> 3 bis. **Al recrear un video, empieza con `primecut_borrador`** y trabaja sobre lo que deja: corrige, no vuelvas a montar ni lo sustituyas (rehacerlo a mano sale mucho peor). No des el trabajo por hecho hasta que `primecut_revisar` (con `referencia`) apruebe o lleves cuatro vueltas.
> 4. **Comprueba cada cambio con cuadros reales** (`primecut_ver_cuadros` / `comparar`) a un ancho que se lea (≥ 300 px) en los momentos justos y en mitad de cada gesto. Busca: algo sobre la cara, textos que se pisan, textos cortados, nada alineado.
> 5. **Exporta solo si te lo piden**, con rutas absolutas, con disco libre de sobra (≥ 3 veces el tamaño de un intermedio) y sin cortar la exportación a medias. Mira cuadros **del archivo exportado**, no solo del proyecto.
> 6. **Di la verdad**: qué quedó distinto, qué no pudiste comprobar (el sonido no se oye; que suene a tiempo solo se comprueba midiendo). No digas «verificado» de algo que no miraste.
> 7. **Replica siempre las tipografías del video**: cada texto lleva una fuente elegida con medidas (no la de por defecto). Usa `comparar-fuentes.py` y la sección «Tipografías» de `lecciones`; iguala letra, peso y espaciado con `primecut_comparar` y `tinta`; di cuáles son exactas y cuáles aproximadas.
> 8. **Prohibido usar recortes, capturas o fotogramas del video de referencia** como imágenes: ni logos, ni interfaces, ni texturas. Todo se reconstruye con textos, formas, piezas, materiales y fotos del catálogo, para que se pueda editar. Antes de fabricar una textura, busca la pieza con `primecut_muestrario`. Lo imposible se dice; si falta una pieza, créala con `primecut_crear_pieza` (guía «crear»); si falta una herramienta, o algo que ni así se puede, anótalo en el `LEEME` como `FALTA: …`.
> 9. Habla en el idioma de la persona (la aplicación está en español). Si pidió que no uses subagentes, no los uses.

## 1. Medir el video de referencia

| Error | Qué pasó | Qué hacer |
|---|---|---|
| Medir a 4 cuadros por segundo | Se perdieron entradas, cambios y gestos que duran 2 o 3 cuadros | 10 por segundo en todo el video y cuadro a cuadro en cada gesto (`primecut_cuadros_video` con `cada` = un cuadro). |
| Suponer que el color rosa «tiene un modo de fusión» | Se cambió el fondo y el rosa no cambió: era un degradado opaco | Para saber si es mezcla u opaco, mide el color de las letras sobre fondos muy distintos (cielo claro, árbol oscuro) **en el mismo cuadro**. Si no cambia, es opaco. Mide también arriba y abajo de la letra: el degradado real iba de rosa empolvado arriba (#ddb5bb) a casi blanco abajo (#f3e0e6); el agente lo había puesto **al revés** y más saturado. |
| Elegir la tipografía a ojo | «Cursiva» era un didone **recto inclinado**, no una cursiva dibujada | Recorta la palabra a tamaño real, compara con candidatas renderizadas, y mide el grosor del trazo respecto a la altura de la «I» (Playfair Display 700 = 0,225, igual que el ejemplo). Fíjate en los pies planos en «n», «p», «i» y en que las «f» no bajan de la línea: es señal de recto inclinado. Dilo si no puedes asegurar la tipografía exacta. |
| Fiarse de `primecut_fidelidad` (SSIM) | Con otra persona y otro lugar da 0,3: no dice nada de lo bueno del montaje | Úsalo para posiciones y tiempos; mide en RGB (en luminancia salía 0,88 donde RGB daba 0,63). Lo que manda es mirar y comparar. |

Medir dónde está la persona en una toma (con el recorte ya hecho; `generados/…fondo….mp4`):

```python
import subprocess, numpy as np, glob
m = glob.glob('generados/*fondo*.mp4')[0]; w, h = 72, 128
raw = subprocess.run(["ffmpeg","-v","error","-i",m,"-vf",f"scale={w}:{h},format=gray","-f","rawvideo","-"],capture_output=True).stdout
a = np.frombuffer(raw, dtype=np.uint8).reshape(-1, h, w)
for i in range(0, len(a), 12):
    ys, xs = np.where(a[i] > 128)
    print(i/24, ys.min()/h, ys.max()/h, xs.min()/w, xs.max()/w)   # arriba, abajo, izquierda, derecha
```

(En Windows con Git Bash, Python no ve `/tmp`: usa rutas de Windows o `cygpath -w`.)
- Pasa `primecut_revisar` con `referencia` y corrige lo que diga de los textos: se dieron por hechas escenas sin su texto y letras borrosas. Mira además cada escena a la mitad (fondos que no llenan el cuadro).
- Corregir no basta: **vuelve a pasar `primecut_revisar`**. Un `LEEME` dio por iguales cosas que la revisión seguía señalando.
- Montar a mano lo que se puede medir solo costó 15 minutos para un 0,837 de parecido; `primecut_borrador` da 0,88 en un minuto. Lo que no saca bien: aros de palabras, texto curvo, alfabetos que el OCR de Windows no lee y contadores cortos.
- Un SSIM alto no ve textos que faltan: manda `primecut_revisar`.
- Una pieza trae su llegada y despedida de fábrica: si su momento ya está medido, `entrada` y `salida` en `ninguna`.
- Logos de apps y fondos de puntos ya existen (`nv-appicon` con `fondoDeLaPieza: false`, `nv-dotfield`): una IA los dibujó a mano y salieron deformes.
- Antes de dibujar un icono, búscalo: hay 2.000 como forma `icon-…` (una IA puso un teléfono macizo donde iba `icon-phone-call`). El anillo de nombres de un globo va en el `segundoTexto` de `nv-globe`.
- Un fondo de manchas de colores que se mueven es la pieza `nv-mesh` (el borrador la pone sola, con los colores medidos): no lo imites con rectángulos redondeados.
- Widgets de iOS (tiempo, eventos, música, baterías y su pila): piezas `wg-…`, guía `interfaces`.
- Letra del catálogo: pide el id con `400-700`; con `100-900` solo se traían la finísima y la negra.
- `mascaraDeCapa` se mueve y escala con la capa recortada: un panel redondeado con degradado, con una pieza propia.
- En piezas propias la letra va con `fuente()`, no hay `Number('0x…')` y hay 400.000 pasos por cuadro.
- Un reel que filma un portátil: en el cuadro entero salían 2 cortes y dentro de la pantalla había 14. Una IA tapó todo con una tarjeta y no animó nada (SSIM 0,43). Usa `pantallaGrabada`: escena a escena dentro de la zona, y anima cada entrada.


El resto, por temas: «lecciones-medir» (ritmo, cuadros exactos y ajustes con números), «lecciones-tipografia» (letras), «lecciones-texto» (dónde va el texto, audio y unidades), «lecciones-exportar» (exportar, proyectos por script, motion graphics, la persona y reels).
