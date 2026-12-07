# Si algo falla

## Si algo falla

- **Llama a `primecut_diagnostico`:** comprueba Node, FFmpeg, curl, la aplicación, la conexión con la ventana y las carpetas, y dice cómo arreglar lo que falla.
- **`primecut_guia` con `tema: "problemas"`** explica cada mensaje de error y qué hacer; con **`tema: "herramientas"`** da todas las órdenes con sus datos, siempre al día.
- **Las órdenes perdonan lo que no deja duda:** el nombre sin «primecut_», mayúsculas o acentos distintos (`Tamaño` vale por `tamano`), números escritos como texto («2,5»), un valor suelto donde va una lista, un JSON dentro de un texto, datos vacíos o `null`. Lo que no se puede entender se rechaza diciendo qué llegó, qué se esperaba y «¿Quisiste decir…?».
- **Un fallo de datos no cambia nada:** corrige y repite. Los proyectos se guardan de una vez al final de cada orden y antes se copia lo que había (`primecut_versiones`).
- **«falló por dentro»** es un fallo del código, no de tus datos: reintenta una vez y, si se repite, cuéntaselo a la persona con el mensaje completo.

