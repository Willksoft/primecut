# Particles, buttons, light and glass

## Particles

The `fx-emitter` **emitter** (group “Motion”): `diseno` `chispas`, `fuente`, `nieve`, `burbujas` or `orbita`; `valor` is the number of motes (10 to 500) and `colores` [first, second]. It is transparent: put it over a background. So the motion does not stop, leave it the whole scene.

The `tx-swarm` piece (group “Text effects”) forms the `texto` out of motes: `diseno` `formar`, `deshacer` or `nube`; `colores` [first, second]; `velocidad`.

## Animated buttons

The **“Buttons”** group of the catalog: pill with halo (`btn-generate`), bar that opens (`btn-tabs`), blob that passes (`btn-blob`), gradient border (`btn-outline`), aurora (`btn-aurora`), rainbow border (`btn-rainbow`), soft lights (`btn-embers`), nebula (`btn-nebula`), neon (`btn-neon`), light in the center (`btn-core`), fill that rises (`btn-liquid`), with click (`btn-click`), download (`btn-download`), switch (`btn-switch`) and round (`btn-round`). They go as `pieza` layers:

- `texto`, `colores` [main, second, text].
- `icono` (Lucide name in English, `punto`, or `none` to remove it), `ladoDelIcono` (izquierda, derecha) and `movimientoDelIcono` (quieto, desliza, vuela, rebota, gira, late, sacude).
- In `btn-tabs` and `btn-round`, `segundoTexto` is one “icon|text” line per button and `cada` the seconds between changes.

## Glowing and glass elements

The **“Light and glass”** group of the catalog brings status labels (`ui-status`), buttons (`ui-button`, `ui-pill`, `ui-create`, `ui-pearl`), search box (`ui-search`), ask box (`ui-ask`), metric card (`ui-metric`), login (`ui-login`), player (`ui-music`) and liquid glass bar and controls (`ui-nav`, `ui-controls`). Their backgrounds: `bg-liquidblue`, `bg-tealglow`, `bg-beams`, `bg-horizon`, `bg-dotgrid`, `bg-navyglow`. Glass blurs and bends whatever is underneath: always put something behind it.

To make a product promo, also read the `promo-primecut` skill (`agent/skills/promo-primecut/SKILL.md`).
