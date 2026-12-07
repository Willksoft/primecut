---
name: promo-primecut
description: Crea la promo o el anuncio de un producto o una aplicación con Prime Cut Pro con la calidad de la promo de Prime Cut «Dale vida a tus ideas»: guion al ritmo de la música, interfaz real con zooms y cursor, piezas del catálogo con contenido de verdad, fondo claro y cierre con la marca. Úsala cuando pidan una promo, un anuncio de lanzamiento, un video de producto o «como la promo de Prime Cut».
---

# Promos al estilo de la de Prime Cut Pro

Sirve para anunciar un producto, una aplicación o un servicio. Se monta como un proyecto `.primecut` con el servidor MCP `primecut` o la consola (lee antes la skill `primecut` / `primecut_guia`). Lo que sigue es el método, no una plantilla fija.

## 1. Pedir el material antes de dibujar nada

- **La marca:** nombre, logo (SVG o PNG), lema, un color principal y a dónde lleva (web, tienda, «para Windows»).
- **El producto de verdad:** capturas o grabaciones de su pantalla, fotos del producto. Nunca inventes una interfaz «parecida»: se ve falsa. Si no hay capturas, pídelas.
- **El guion o la idea:** qué tiene que entender quien lo vea, en una frase. Y qué tres a seis cosas enseñar.
- **La música:** archivo del usuario. Si no hay, pregúntale; no pongas efectos de sonido por tu cuenta salvo que te dé una «dirección sonora», y entonces en capas aparte que se puedan borrar.
- **Duración y formato:** 30 a 60 s para redes; 16:9 para web y presentaciones, 9:16 para historias.

Comprueba lo que prometa el cierre: no escribas que funciona en un sistema o que hace algo que el producto no hace; avisa antes.

## 2. Escuchar la música

`primecut_analizar_video` sirve también para un video con la canción; con un audio suelto, usa sus golpes. Cada escena empieza en un golpe o en un compás. A 120 pulsos por minuto un compás son 2 s: las escenas duran 4, 6 u 8 s; las ráfagas, 2 s.

## 3. Estructura que funcionó

| Bloque | Qué pasa | Duración |
|---|---|---|
| Gancho | Una idea en letras grandes que se animan palabra a palabra | 4 a 8 s |
| La marca | El logo aparece con una animación sencilla, sin muchos colores, con el nombre **al lado** | 4 s |
| El producto | La interfaz real, entrando, con un zoom lento a lo que se usa y un cursor que hace la acción | 8 s |
| Tres a seis capacidades | Una por escena, con su título corto arriba y la prueba debajo | 6 a 8 s cada una |
| Ráfagas | Mucho catálogo o muchos resultados, un cambio cada golpe | 2 a 12 s |
| Antes y después | Si ayuda a entender el valor | 4 + 8 s |
| Cifras | Dos o tres números reales que suben contando | 4 a 8 s |
| Cierre | Fondo claro, logo y nombre en horizontal (nunca el logo encima del nombre), lema y a dónde ir; las piezas `pc-end` y `pn-end` ya lo hacen | 6 s |

## 4. Línea gráfica

- **Fondo blanco o papel** como norma. Nada de degradados chillones, figuras decorativas, confeti, rayos ni carteles de oferta.
- **Aire y poco texto:** un título de hasta cinco palabras por escena, grande, centrado o arriba; una frase pequeña debajo si hace falta.
- **Elementos reales, grandes y con sombra suave:** cristal, notificaciones sobre fotos serenas, tarjetas con su contenido. Ninguna tarjeta vacía, sin barras de relleno: nombres, fotos y textos que se leen.
- **Movimiento:** entradas con rebote corto o subida que frena (`curva: "frena"`), zooms lentos (de 1 a 1.08 en toda la escena), y cada escena sale antes de que entre la siguiente.
- **Marcas ajenas:** nada de logos ni nombres de otras empresas; apps y personas genéricas.

## 5. Montaje

1. `primecut_nuevo` con el formato y la duración; la música como capa `sonido`.
2. Una escena cada vez con `primecut_capas`: fondo, contenido y título. Pon `nombre` a cada capa («3 · Cortar: título»).
3. Capturas de la interfaz como capas `foto`, con `claves` de `x`, `y` y `escala` para el zoom; el cursor es una `forma` o la pieza de clic del catálogo (grupo «Clics»).
4. Para elementos con brillo y cristal usa los grupos «Luz y cristal» y «Cristal», o los materiales (`material`) en formas y textos.
5. Marcadores en los golpes (`primecut_ajustes` con `marcadores`).

## 6. Revisar cuadro a cuadro

- `primecut_ver_cuadros` en cada escena: al principio, en medio y al final. Busca texto cortado, cosas pegadas al borde, escenas vacías o ilegibles y dos cosas moviéndose a la vez sin motivo.
- Corrige y vuelve a mirar. Haz al menos dos vueltas.
- Cuenta lo que quedó distinto del guion y lo que no se pudo hacer. No has oído la música: pide que comprueben que va a tiempo.

La persona exporta en la aplicación (`primecut_abrir`).
