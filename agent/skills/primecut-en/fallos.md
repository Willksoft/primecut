# If something fails

## If something fails

- **Call `primecut_diagnostico`:** it checks Node, FFmpeg, curl, the app, the connection to the window and the folders, and says how to fix whatever fails.
- **`primecut_guia` with `tema: "problemas"`** explains each error message and what to do; with **`tema: "herramientas"`** it gives all the commands with their data, always up to date.
- **Commands forgive what leaves no doubt:** the name without “primecut_”, different capitalization or accents (`Tamaño` works for `tamano`), numbers written as text (“2,5”), a single value where a list goes, JSON inside a text, empty data or `null`. What cannot be understood is rejected, saying what arrived, what was expected and “Did you mean…?”.
- **A data failure changes nothing:** fix and repeat. Projects are saved in one go at the end of each command, and what was there is copied first (`primecut_versiones`).
- **“falló por dentro”** (failed inside) is a code failure, not a problem with your data: retry once and, if it repeats, tell the person with the full message.
