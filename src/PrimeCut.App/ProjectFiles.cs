using System.IO;
using System.IO.Compression;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.VisualBasic.FileIO;

namespace PrimeCut.App;

/// <summary>Un proyecto de la pantalla de inicio.</summary>
public sealed record ProjectSummary(string Id, string Name, long Modified, double Duration, string? Thumbnail);

/// <summary>
/// Los proyectos viven en Documentos\Prime Cut Pro: un archivo .primecut y su miniatura.
/// Mientras se edita se guardan solos.
/// </summary>
public sealed class ProjectFiles(string folder)
{
    private const string Extension = ".primecut";

    /// <summary>Autoguardado de versiones anteriores: se convierte en un proyecto.</summary>
    private static readonly string OldAutosave = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Prime Cut Pro", "autosave.json");

    public static string DefaultFolder => Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "Prime Cut Pro");

    public string Folder => folder;

    /// <summary>Proyecto abierto; null en la pantalla de inicio.</summary>
    public string? Current { get; private set; }

    public IEnumerable<ProjectSummary> List(Func<string, string> url)
    {
        Directory.CreateDirectory(folder);
        foreach (var file in Directory.GetFiles(folder, "*" + Extension))
        {
            JsonNode? project;
            try
            {
                project = JsonNode.Parse(File.ReadAllText(file));
            }
            catch (Exception e) when (e is JsonException or IOException)
            {
                continue; // un archivo dañado no impide ver los demás
            }
            var id = Path.GetFileNameWithoutExtension(file);
            var thumbnail = Path.Combine(folder, id + ".jpg");
            yield return new ProjectSummary(
                id,
                project?["name"]?.GetValue<string>() ?? id,
                new DateTimeOffset(File.GetLastWriteTimeUtc(file)).ToUnixTimeMilliseconds(),
                project?["duration"]?.GetValue<double>() ?? 0,
                File.Exists(thumbnail) ? url(thumbnail) : null);
        }
    }

    public string Create(string name)
    {
        var id = NewId();
        Write(PathOf(id), new JsonObject
        {
            ["version"] = 1,
            ["name"] = name,
            ["media"] = new JsonArray(),
            ["clips"] = new JsonArray(),
        }.ToJsonString());
        Current = id;
        return id;
    }

    public JsonNode Open(string id)
    {
        var project = Read(PathOf(id));
        Current = id;
        return project;
    }

    public void Close() => Current = null;

    /// <summary>Guarda lo que hay en el editor en el proyecto abierto.</summary>
    public void Save(JsonElement project, double duration, string? thumbnail)
    {
        if (Current is null || !File.Exists(PathOf(Current))) return;
        var data = JsonNode.Parse(project.GetRawText())!.AsObject();
        data["name"] = Read(PathOf(Current))["name"]?.DeepClone();
        data["duration"] = duration;
        Write(PathOf(Current), data.ToJsonString());

        const string prefix = "data:image/jpeg;base64,";
        if (thumbnail?.StartsWith(prefix) == true)
            File.WriteAllBytes(Path.Combine(folder, Current + ".jpg"), Convert.FromBase64String(thumbnail[prefix.Length..]));
    }

    public void Rename(string id, string name)
    {
        var data = Read(PathOf(id)).AsObject();
        data["name"] = name;
        Write(PathOf(id), data.ToJsonString());
    }

    /// <summary>Lo copia al lado y devuelve el identificador de la copia.</summary>
    public string Duplicate(string id)
    {
        var data = Read(PathOf(id)).AsObject();
        data["name"] = $"{data["name"]?.GetValue<string>()} (copia)";
        var copy = NewId();
        Write(PathOf(copy), data.ToJsonString());
        var thumbnail = Path.Combine(folder, id + ".jpg");
        if (File.Exists(thumbnail)) File.Copy(thumbnail, Path.Combine(folder, copy + ".jpg"));
        return copy;
    }

    /// <summary>A la papelera: se puede recuperar. Los videos originales no se tocan.</summary>
    public void Delete(string id)
    {
        if (Current == id) Current = null;
        var project = PathOf(id);
        if (File.Exists(project))
        {
            if (OperatingSystem.IsWindows()) FileSystem.DeleteFile(project, UIOption.OnlyErrorDialogs, RecycleOption.SendToRecycleBin);
            else
            {
                // En Mac, a la Papelera de la persona (se puede sacar de ahí como en Windows).
                var trash = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".Trash");
                Directory.CreateDirectory(trash);
                var target = Path.Combine(trash, Path.GetFileName(project));
                if (File.Exists(target)) target = Path.Combine(trash, $"{Path.GetFileNameWithoutExtension(project)} {DateTime.Now:HHmmss}{Path.GetExtension(project)}");
                File.Move(project, target);
            }
        }

        // La miniatura se puede rehacer: si está ocupada, no se molesta al usuario.
        try
        {
            File.Delete(LinkOf(id));
            File.Delete(Path.Combine(folder, id + ".jpg"));
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
        }
    }

    /// <summary>Copia a la biblioteca de proyectos un archivo .primecut de otro sitio.</summary>
    public string Import(string path)
    {
        var data = Read(path).AsObject();
        data["name"] ??= Path.GetFileNameWithoutExtension(path);
        // Un proyecto reunido nombra sus archivos desde su carpeta.
        if (data["media"] is JsonArray media)
        {
            var near = Path.GetDirectoryName(Path.GetFullPath(path))!;
            for (var i = 0; i < media.Count; i++)
                if (media[i]?.GetValue<string>() is { Length: > 0 } file && !Path.IsPathFullyQualified(file))
                    media[i] = Path.GetFullPath(Path.Combine(near, file));
        }
        var id = NewId();
        Write(PathOf(id), data.ToJsonString());
        Current = id;
        return id;
    }

    /// <summary>Añade a «Tus videos» uno que llega de fuera (compartido, o la otra versión de un choque) sin abrirlo.</summary>
    public string Add(string name, JsonElement project)
    {
        var data = JsonNode.Parse(project.GetRawText())!.AsObject();
        data["name"] = name;
        var id = NewId();
        Write(PathOf(id), data.ToJsonString());
        return id;
    }

    private string LinkOf(string id) => Path.ChangeExtension(PathOf(id), ".nube.json");

    /// <summary>Con qué carpeta de Google Drive va un proyecto compartido; null si es solo de este equipo.</summary>
    public JsonNode? Link(string id) => ReadSafe(LinkOf(id));

    public void SetLink(string id, string? link)
    {
        if (link is null) File.Delete(LinkOf(id));
        else if (File.Exists(PathOf(id))) Write(LinkOf(id), link);
    }

    /// <summary>Los proyectos compartidos: su id y su vínculo.</summary>
    public JsonObject Linked()
    {
        var all = new JsonObject();
        if (!Directory.Exists(folder)) return all;
        foreach (var file in Directory.GetFiles(folder, "*.nube.json"))
            if (ReadSafe(file) is { } link) all[Path.GetFileName(file)[..^".nube.json".Length]] = link;
        return all;
    }

    private string BoardOf(string id) => id.Length is > 0 and < 60 && id.All(char.IsAsciiLetterOrDigit)
        ? Path.Combine(folder, "Tableros", id + ".json")
        : throw new ArgumentException("Tablero no válido.", nameof(id));

    public JsonArray Boards()
    {
        var home = Path.Combine(folder, "Tableros");
        return Directory.Exists(home) ? new JsonArray([.. Directory.GetFiles(home, "*.json").Select(ReadSafe).Where(b => b is not null)]) : [];
    }

    /// <summary>Guarda un tablero; sin datos, lo manda a la papelera.</summary>
    public void SaveBoard(string id, string? data)
    {
        var file = BoardOf(id);
        if (data is not null) Write(file, data);
        else if (File.Exists(file)) FileSystem.DeleteFile(file, UIOption.OnlyErrorDialogs, RecycleOption.SendToRecycleBin);
    }

    private static JsonNode? ReadSafe(string file)
    {
        try
        {
            return File.Exists(file) ? JsonNode.Parse(File.ReadAllText(file)) : null;
        }
        catch (Exception e) when (e is JsonException or IOException)
        {
            return null; // uno dañado no impide usar los demás
        }
    }

    /// <summary>El nombre de un medio que llega de otra persona: sin carpetas, sin signos raros y nada que se pueda ejecutar.</summary>
    public static string SafeName(string name)
    {
        var plain = string.Concat(Path.GetFileName(name.Replace('\\', '/')).Split(Path.GetInvalidFileNameChars())).Trim().TrimEnd('.');
        if (plain.Length is 0 or > 180 || Blocked.Contains(Path.GetExtension(plain))) throw new ArgumentException($"«{name}» no se puede compartir.");
        return plain;
    }

    /// <summary>Lo que no se saca de un paquete aunque venga dentro: nada que se pueda ejecutar.</summary>
    private static readonly HashSet<string> Blocked = new(StringComparer.OrdinalIgnoreCase)
    {
        ".exe", ".dll", ".bat", ".cmd", ".ps1", ".vbs", ".js", ".msi", ".lnk", ".scr", ".com", ".jar", ".reg", ".hta", ".cpl", ".wsf",
    };

    /// <summary>
    /// Abre un paquete (.primecutpack): un .zip con «proyecto.primecut» y la carpeta «Medios». Los archivos se sacan
    /// a Documentos\Prime Cut Pro\Paquetes y el proyecto entra en la biblioteca como cualquier otro.
    /// </summary>
    public string ImportPackage(string path)
    {
        var name = string.Concat(Path.GetFileNameWithoutExtension(path).Split(Path.GetInvalidFileNameChars())).Trim();
        if (name.Length == 0) name = "Paquete";
        var target = Path.GetFullPath(Path.Combine(folder, "Paquetes", $"{name}-{NewId()[..6]}"));
        Directory.CreateDirectory(target);
        try
        {
            using var zip = ZipFile.OpenRead(path);
            foreach (var entry in zip.Entries)
            {
                var entryName = entry.FullName.Replace('\\', '/');
                var project = entryName == "proyecto.primecut";
                // Solo el proyecto y archivos sueltos de «Medios»: nada fuera de la carpeta y nada ejecutable.
                var media = entryName.StartsWith("Medios/", StringComparison.Ordinal) && entryName.Length > 7 && entryName.IndexOf('/', 7) < 0
                    && !entryName.Contains("..") && !Blocked.Contains(Path.GetExtension(entryName));
                if (!project && !media) continue;
                var destination = Path.GetFullPath(Path.Combine(target, entryName));
                if (!destination.StartsWith(target + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase)) continue;
                Directory.CreateDirectory(Path.GetDirectoryName(destination)!);
                entry.ExtractToFile(destination, overwrite: true);
            }
        }
        catch (InvalidDataException)
        {
            throw new InvalidDataException("Ese archivo no es un paquete de Prime Cut Pro (o está dañado).");
        }
        var file = Path.Combine(target, "proyecto.primecut");
        if (!File.Exists(file)) throw new InvalidDataException("Ese paquete no trae «proyecto.primecut»: no es de Prime Cut Pro.");
        return Import(file);
    }

    /// <summary>Guarda una copia donde elija el usuario.</summary>
    public static void Export(string path, JsonElement project) => Write(path, project.GetRawText());

    public void MigrateAutosave()
    {
        if (!File.Exists(OldAutosave)) return;
        try
        {
            if (JsonNode.Parse(File.ReadAllText(OldAutosave))?["project"] is JsonObject project
                && project["media"] is JsonArray { Count: > 0 })
            {
                var data = project.DeepClone().AsObject();
                data["name"] = "Sesión recuperada";
                Write(PathOf(NewId()), data.ToJsonString());
            }
            File.Move(OldAutosave, OldAutosave + ".migrado", overwrite: true);
        }
        catch (Exception e) when (e is JsonException or IOException)
        {
            // Se deja donde está para no perder nada.
        }
    }

    private static string NewId() => Guid.NewGuid().ToString("N")[..12];

    /// <summary>El identificador viene de la interfaz: solo letras y números, sin rutas.</summary>
    private string PathOf(string id) => id.All(char.IsAsciiLetterOrDigit)
        ? Path.Combine(folder, id + Extension)
        : throw new ArgumentException("Ese video no se puede leer.", nameof(id));

    public static JsonNode Read(string path) =>
        JsonNode.Parse(File.ReadAllText(path)) ?? throw new InvalidDataException("El video está vacío.");

    /// <summary>Se escribe aparte y se cambia de nombre: un corte de luz no deja el archivo a medias.</summary>
    private static void Write(string path, string text)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        var temporary = path + ".tmp";
        File.WriteAllText(temporary, text);
        File.Move(temporary, path, overwrite: true);
    }
}
