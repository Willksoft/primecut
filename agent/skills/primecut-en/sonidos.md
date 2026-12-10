# On-demand sounds

The sound library can have a **remote catalog**: the list is visible without having the files, and each sound is downloaded only when requested. This way a template can offer a large pack without filling anyone's disk. What is already downloaded appears in the normal sound library.

## Where the catalog is looked for

1. The path in the environment variable `PRIMECUT_REMOTE_SOUNDS`, if it exists.
2. Otherwise, `sonidos-remotos.json` inside the user's sounds folder (`Documentos/Prime Cut Pro/Sonidos`, or `PRIMECUT_SOUNDS`).

No catalog is not an error: the list comes out empty and everything stays as before. The repository ships **no** real catalog and no remote sound.

## Format

UTF-8 JSON file, version 1:

```json
{
  "version": 1,
  "base": "https://ejemplo.com/sfx/",
  "sounds": [
    {
      "group": "Cinematic Booms",
      "name": "Boom 001",
      "file": "01 Cinematic Booms/Boom 001.mp3",
      "bytes": 71234,
      "sha256": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"
    }
  ]
}
```

- `base`: the folder the files hang from. `https://` only; `http://` is allowed if the host is `localhost` or `127.0.0.1` (tests). It is treated as a folder: if it does not end in `/`, one is added. It carries no user, password, `?consulta` or `#ancla` (query or anchor).
- `file`: relative path with `/`, no empty segments, `.` or `..`, and no `\` or `:`. Each segment is encoded when the URL is built. It must stay under `base`.
- `group` and `name`: valid Windows file names: no `/ \ : * ? " < > |` or control characters, no `.` or `..`, not ending in a dot or space, no reserved names (`CON`, `PRN`, `AUX`, `NUL`, `COM1`-`COM9`, `LPT1`-`LPT9`) and at most 120 characters.
- `bytes`: integer greater than 0 and at most 52 428 800 (50 MB).
- `sha256`: 64 lowercase hexadecimal characters.
- The extension of `file` must be `.mp3`, `.wav`, `.m4a`, `.ogg`, `.flac`, `.aac` or `.opus`.

An entry that does not comply is ignored and the others stay valid. An unreadable catalog or one with a `version` other than 1 gives an empty list and an error in Spanish.

## Download

It is downloaded to `<destino>.parte` and cut off if it exceeds the catalog's `bytes`; the size and `sha256` are checked and only then it is renamed to `<carpeta de sonidos>/<group>/<name><extensión>`. If anything fails, the `.parte` is deleted and the reason is explained in Spanish. A redirect to a host different from `base`'s is not followed unless it is `https`.

An already downloaded sound (`<group>/<name>` exists with any audio extension) does not appear in the remote list and requesting it does not download it again.

## From the agent

With the `primecut_biblioteca` tool:

- `listarSonidos {buscar?, categoria?, limite?}`: the missing sounds, with `id`, `group`, `name` and `bytes`, and the categories with `faltan` and their total size. `buscar` looks at the group and the name; `limite` is 60 by default (1 to 500).
- `descargarSonidos {ids?, categoria?}`: downloads the requested ids (the catalog's `file`) or a whole category. It returns `rutas` (files that ended up in the library) and `fallidos` (each id with its error). One failure does not stop the others.

In the console:

```bash
node agent/cli.ts biblioteca listarSonidos --buscar boom
node agent/cli.ts biblioteca descargarSonidos --ids "01 Cinematic Booms/Boom 001.mp3|01 Cinematic Booms/Boom 002.mp3"
node agent/cli.ts biblioteca descargarSonidos --categoria "Cinematic Booms"
```

(`sonidos` is a shortcut for the same command: `node agent/cli.ts sonidos listarSonidos`.)

The app offers the same commands through WebView2 (`soundRemote` and `soundDownload`, with at most 20 ids per request) and its interface shows them in the sound library.

## Import a folder from the computer

With `importarCarpetaSonidos {carpeta}` all the audio files of a folder and its subfolders (`.mp3`, `.wav`, `.m4a`, `.ogg`, `.flac`, `.aac`, `.opus`) are copied into the library. The source is never moved or touched.

- The **category** is the name of the folder that directly contains each file, also at several levels. Files loose in the chosen folder go to a category named after that folder. A leading number followed by a space, hyphen or dot is removed (“01 Cinematic Booms” → “Cinematic Booms”); if that leaves it empty, it is kept as it was. Two folders with the same category are merged.
- Nothing is overwritten: if the same name and size already exist in the category, it is skipped (repeating the import does not duplicate). If it exists with another size, it is copied as “name (2).ext”, (3)…
- Symbolic links and junctions are not followed. If the chosen folder is inside the sound library or contains it, it is rejected.
- A file that fails (permissions, full disk) does not stop the others. Total free space is checked before starting.

It returns `{ added, skipped, failed, categories }`.

```bash
node agent/cli.ts sonidos importarCarpetaSonidos --carpeta "C:/mis-sonidos"
```

In the app it is the “Import folder…” button of the sound library (message `soundAddFolder`).

## Generate a catalog

`tools/catalogo-sonidos.mjs` walks a folder with one subfolder per category and writes the catalog with `bytes` and `sha256`:

```bash
node tools/catalogo-sonidos.mjs "C:\mis-sonidos" "https://ejemplo.com/sfx/" sonidos-remotos.json
node tools/catalogo-sonidos.mjs "C:\mis-sonidos" "https://ejemplo.com/sfx/" sonidos-remotos.json --quitar-prefijo "Boom "
```

- `group` is the subfolder name without the leading number (“01 Cinematic Booms” → “Cinematic Booms”).
- `name` is the file name without extension and without the requested prefix.
- `file` is the relative path with `/`.
- Entries that do not comply with the rules are skipped and a warning goes to the error output.

## Rights

Publish **only sounds you have the right to distribute**. Do not upload other people's audio, commercial music or recordings without permission. If a sound comes from a third-party source, check its license and state it alongside the catalog. A remote catalog does not change who owns the sound.
