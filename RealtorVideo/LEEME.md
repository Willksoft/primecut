# RealtorVideo: recreación de «video de ejemplo.mp4»

`Recreado.primecut` es el video de ejemplo (9:16, 40,84 s, 30 fps) rehecho en capas editables con otra toma: la mujer del clip
«Person_walking_showing_property…». El generador está en `generador/` (`node RealtorVideo/generador/generar.mjs` rehace el proyecto;
`node RealtorVideo/generador/lista.mjs` saca de él el proyecto listo «Agente inmobiliaria» de la biblioteca, `ui/src/model/instagram/rv-recreado.*`).

## Qué quedó distinto

- **La toma es otra persona y otro lugar**, y solo dura 10 s: se usa en 11 planos con recortes y zooms distintos, otros tramos del clip y cámara lenta
  (planos 8 y 9, velocidad 0,5 y 0,7). No hay espejo (la escala mínima de la aplicación es positiva). La toma va sin su audio.
- **La voz original** del ejemplo es la capa `sonido` («Documentos\Prime Cut Pro\Sonidos\Audio original\Agente inmobiliaria.m4a», fuera del repositorio).
  **Los labios no coinciden con esa voz.** El sonido no se puede oír desde aquí: no está comprobado que suene a tiempo.
- La toma es de cuerpo entero y se ve más grande que la del ejemplo en los planos generales (no se puede alejar sin bordes negros), y los planos de manos con el móvil
  usan la tablet.
- **Fotos de las tarjetas y paneles** (sustituidas por las de la biblioteca): «a growing family» → `muestra:amigos-cafeteria`, «a fresh start» → `muestra:sala-moderna`,
  NEGOTIATION → `muestra:agente-atencion-hombre`, RESEARCH → `muestra:usuario-portatil`, MARKET KNOWLEDGE → `muestra:calle-cafeterias`, visor → `muestra:sala-moderna`,
  `espacio-trabajo` y `calle-cafeterias`. El nombre y el número de la llamada son genéricos («Maya Cole», «(555) 010-0199»).
- **Letras:** Poppins (sans) y Playfair Display (didona). La cursiva de Playfair es la inclinada de la aplicación, no la cursiva dibujada del ejemplo.
- **Cristal rosa:** material de cristal de la aplicación, más opaco y más liso que el del ejemplo (que es casi transparente a la derecha).
  El bloque rosa con rayas detrás de «AGENTS» es un rectángulo rosa con brillo, sin las rayas.
- **Cambios de plano:** capas de ajuste con «Zoom de impacto», «Zoom borroso», «Ojo de pez», «Movido de lado» y «Remolino»; no repiten el espejo y las franjas del ejemplo.
- **Texto por detrás de la persona:** la aplicación todavía no recorta a la persona. Esos textos son capas normales llamadas «Detrás: …»:
  think, Luxury, Means, different, client gets, The, same (17,1 a 21,5), The, price, tag (21,85 a 22,92), Doesn't, but the, Clients, high, level, price (37,5 a 38,47).
- Los tiempos son del ejemplo (a 0,1 s y a cuadro en las entradas); `primecut_fidelidad` da un SSIM medio de 0,32 (otra persona y otro lugar).
- `primecut_revisar` da avisos de palabras que duran 0,12 a 0,27 s y de letra pequeña: son así en el ejemplo.
