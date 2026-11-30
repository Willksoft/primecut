---
name: primecut
description: Crea y edita proyectos de video de Prime Cut Pro (.primecut) con piezas animadas, textos, logos, fotos, sonido y plantillas, mediante el servidor MCP `primecut` o la consola `node agent/cli.ts`. Úsala cuando pidan un video, anuncio, promo, intro, reel, carrusel, notificaciones animadas o cambios en un proyecto de Prime Cut Pro.
---

# Prime Cut Pro para agentes

Prime Cut Pro es un editor de video para Windows. Tú preparas el proyecto (`.primecut`); la persona lo ve, lo retoca y lo exporta en la aplicación.

## Cómo se usa

Con el servidor MCP `primecut` conectado, usa sus herramientas `primecut_*`. Sin MCP, usa la consola desde la raíz del repositorio (`node agent/cli.ts ayuda`). Hace falta Node 24 o posterior.

| MCP | Consola |
|---|---|
| `primecut_catalogo` | `catalogo "texto" [--que grupos\|estilos\|apps\|filtros\|sonidos] [--grupo G]` |
| `primecut_pieza` | `pieza <tipo>` |
| `primecut_plantillas` / `primecut_desde_plantilla` | `plantillas` / `plantilla <id> <proyecto>` |
| `primecut_nuevo` | `nuevo <proyecto> --formato 9:16 --segundos 15` |
| `primecut_ver` | `ver <proyecto>` |
| `primecut_agregar_pieza` | `agregar <proyecto> <tipo> --en 2 --segundos 4` |
| `primecut_agregar_texto` | `texto <proyecto> "Hola" --en 0 --y 0.8` |
| `primecut_agregar_medio` | `medio <proyecto> <archivo> --donde principal\|encima\|audio` |
| `primecut_cambiar` / `primecut_quitar` | `cambiar <proyecto> <capa> …` / `quitar <proyecto> <capa>` |
| `primecut_logo` / `primecut_duracion` | `logo <proyecto> <logo.svg>` / `duracion <proyecto> 20` |
| `primecut_abrir` | `abrir <proyecto>` |

En la consola, las listas se separan con `|` (`--colores "#0a84ff|#ffffff"`) y `\n` es un salto de línea.

## Pasos

1. Aclara solo lo que cambie el resultado: formato (16:9, 9:16, 1:1, 4:5), duración, textos, logo y fotos. Lo demás decídelo tú.
2. Mira primero `primecut_plantillas`. Si una sirve, parte de ella y cambia textos y logo.
3. Si no, crea el proyecto y busca piezas en el catálogo. No inventes tipos, estilos ni filtros.
4. Antes de rellenar una pieza, pide `primecut_pieza`: dice qué es cada línea de `segundoTexto` y en qué orden van los colores.
5. Monta por escenas: un fondo (grupo «Fondos»), encima una o dos piezas, y el texto. Deja 2 a 4 segundos por escena para que se lea.
6. Revisa con `primecut_ver`: nada tapado por error, nada en `faltan`, y la duración pedida.
7. Ofrece abrirlo con `primecut_abrir`.

## Cosas que conviene saber

- **Capas:** se numeran por segundo de entrada. La numeración cambia al añadir, mover o quitar: vuelve a mirar antes de tocar otra.
- **Pistas:** un número mayor queda por encima. Los fondos van en la 1. Las negativas son de sonido.
- **Posición:** `x` e `y` son el centro, de 0 a 1. `tamano` en una pieza es su escala (1 = como viene).
- **Sonido:** al añadir una pieza entra su sonido si la persona lo tiene en `Documentos\Prime Cut Pro\Sonidos`. Con `sonido: false` no se pone.
- **Logo:** `primecut_logo` lo pone en las piezas que enseñan una marca. SVG, PNG, WebP o AVIF.
- **Rutas:** usa rutas completas para videos, fotos y logos, y guarda el `.primecut` en una carpeta de la persona, no en una temporal: junto a él queda la imagen de fondo.
- **Abrir:** cada vez que se abre, la aplicación copia el proyecto a «Tus proyectos». Los cambios hechos allí no vuelven a tu archivo; los tuyos posteriores se ven al abrirlo de nuevo.

## Lo que no se puede desde aquí

- Ver fotogramas ni exportar el video: eso se hace en la aplicación. No digas que has visto cómo queda.
- Crear diseños de pieza nuevos: se combinan y personalizan los del catálogo. Un diseño nuevo es código en `ui/src` (otra tarea).
- No sobrescribas un proyecto existente sin que lo pidan.
