# Partículas, botones, luz y cristal

## Partículas

El **emisor** `fx-emitter` (grupo «Motion»): `diseno` `chispas`, `fuente`, `nieve`, `burbujas` u `orbita`; `valor` es la cantidad de motas (10 a 500) y `colores` [primero, segundo]. Transparente: ponlo sobre un fondo. Para que el movimiento no pare, déjalo toda la escena.

La pieza `tx-swarm` (grupo «Efectos de texto») forma el `texto` con motas: `diseno` `formar`, `deshacer` o `nube`; `colores` [primero, segundo]; `velocidad`.

## Botones animados

El grupo **«Botones»** del catálogo: píldora con halo (`btn-generate`), barra que se abre (`btn-tabs`), mancha que pasa (`btn-blob`), borde degradado (`btn-outline`), aurora (`btn-aurora`), borde arcoíris (`btn-rainbow`), luces suaves (`btn-embers`), nebulosa (`btn-nebula`), neón (`btn-neon`), luz en el centro (`btn-core`), relleno que sube (`btn-liquid`), con clic (`btn-click`), descarga (`btn-download`), interruptor (`btn-switch`) y redondos (`btn-round`). Van como capas `pieza`:

- `texto`, `colores` [principal, segundo, texto].
- `icono` (nombre de Lucide en inglés, `punto`, o `none` para quitarlo), `ladoDelIcono` (izquierda, derecha) y `movimientoDelIcono` (quieto, desliza, vuela, rebota, gira, late, sacude).
- En `btn-tabs` y `btn-round`, `segundoTexto` es una línea «icono|texto» por botón y `cada` los segundos entre cambios.

## Elementos con brillo y cristal

El grupo **«Luz y cristal»** del catálogo trae etiquetas de estado (`ui-status`), botones (`ui-button`, `ui-pill`, `ui-create`, `ui-pearl`), buscador (`ui-search`), caja de preguntar (`ui-ask`), tarjeta de métrica (`ui-metric`), acceso (`ui-login`), reproductor (`ui-music`) y barra y controles liquid glass (`ui-nav`, `ui-controls`). Sus fondos: `bg-liquidblue`, `bg-tealglow`, `bg-beams`, `bg-horizon`, `bg-dotgrid`, `bg-navyglow`. El cristal desenfoca y tuerce lo que tenga debajo: pon siempre algo detrás.

Para hacer la promo de un producto lee además la skill `promo-primecut` (`agent/skills/promo-primecut/SKILL.md`).

