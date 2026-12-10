# Montar un video desde cero

## Montar un video desde cero

1. Aclara solo lo que cambie el resultado: formato, duración, textos, logo y fotos. Lo demás decídelo tú.
2. Mira primero `primecut_plantillas`. Si una sirve, parte de ella y cambia textos y logo. `tpl-lanzamiento` (vertical), `tpl-botones` (4:5) y `tpl-producto` (apaisado) vienen en capas con degradados y botones.
3. Si no, busca piezas en el catálogo o monta capas propias. No inventes tipos, estilos, formas ni filtros.
4. Antes de rellenar una pieza, pide `primecut_pieza`: dice qué es cada línea de `segundoTexto` y en qué orden van los colores.
5. Deja 2 a 4 segundos por escena para que se lea.
6. Mira el resultado con `primecut_ver_cuadros` y corrige.

## Editar varias tomas con instrucciones

1. Pon las tomas en la principal, en orden: `primecut_agregar_medio` con `donde: "principal"`.
2. `primecut_acciones` con `{"accion":"elegirTomas","aplicar":false}`: dice cada frase y sus tomas, con sus pegas y la propuesta. No oyes el tono: si dos están limpias, dilo en el resumen.
3. Aplica con `elegir` si cambias algo. Si la persona dio un guion, pásalo en `guion`.
4. Después `quitarSilencios`, `subtitulos` y, si lo piden, `reencuadrarVertical`, música o títulos.
5. `primecut_ver`: quita los trozos de menos de 0,4 s que hayan quedado sueltos.

