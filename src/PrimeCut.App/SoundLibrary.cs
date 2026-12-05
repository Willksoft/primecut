using System.IO;
using System.Text.RegularExpressions;

namespace PrimeCut.App;

/// <summary>La biblioteca de sonidos propia: los audios de la carpeta, uno por subcarpeta de categoría.</summary>
internal static class SoundLibrary
{
    public static readonly string[] Formats = [".mp3", ".wav", ".m4a", ".ogg", ".flac", ".aac", ".opus"];

    /// <summary>Solo las rutas de la biblioteca, en el mismo orden en que se muestran.</summary>
    public static IEnumerable<string> PathList(string folder) => Directory.Exists(folder)
        ? Directory.EnumerateFiles(folder, "*", SearchOption.AllDirectories)
            .Where(path => Formats.Contains(Path.GetExtension(path), StringComparer.OrdinalIgnoreCase))
            .OrderBy(path => path, StringComparer.CurrentCultureIgnoreCase)
        : [];

    public static IEnumerable<object> List(string folder) => PathList(folder).Select(path => new
    {
        path,
        name = Path.GetFileNameWithoutExtension(path),
        group = Path.GetFileName(Path.GetDirectoryName(path)!),
    });

    /// <summary>
    /// Pone en la biblioteca los efectos de la carpeta «audios», una categoría por subcarpeta y con el
    /// nombre limpio («button-1--origen-000840» queda como «Button 1»). Lo que ya está no se toca.
    /// </summary>
    public static void SeedEffects(string folder, string bundled)
    {
        if (!Directory.Exists(bundled)) return;
        try
        {
            foreach (var category in Directory.EnumerateDirectories(bundled))
            {
                var key = Path.GetFileName(category);
                var place = Path.Combine(folder, Categories.TryGetValue(key, out var shown) ? shown : Pretty(key));
                foreach (var file in Directory.EnumerateFiles(category))
                {
                    if (!Formats.Contains(Path.GetExtension(file), StringComparer.OrdinalIgnoreCase)) continue;
                    var name = Path.GetFileNameWithoutExtension(file);
                    var cut = name.IndexOf("--", StringComparison.Ordinal);
                    var target = Path.Combine(place, Pretty(cut > 0 ? name[..cut] : name) + Path.GetExtension(file));
                    if (File.Exists(target)) continue;
                    Directory.CreateDirectory(place);
                    File.Copy(file, target);
                }
            }
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            // Sin permiso o sin sitio: las piezas suenan con los efectos de repuesto.
        }
    }

    /// <summary>
    /// Pone en la biblioteca los sonidos que usan las plantillas y los proyectos listos (carpeta
    /// «sonidos-plantillas»: una subcarpeta por grupo, ya con su nombre). Lo que ya está no se toca.
    /// </summary>
    public static void SeedPack(string folder, string bundled)
    {
        if (!Directory.Exists(bundled)) return;
        try
        {
            foreach (var group in Directory.EnumerateDirectories(bundled))
            {
                var place = Path.Combine(folder, Path.GetFileName(group));
                foreach (var file in Directory.EnumerateFiles(group))
                {
                    if (!Formats.Contains(Path.GetExtension(file), StringComparer.OrdinalIgnoreCase)) continue;
                    var target = Path.Combine(place, Path.GetFileName(file));
                    // Vale cualquier formato con ese nombre: puede que ya tengas el tuyo.
                    if (Directory.Exists(place) && Directory.EnumerateFiles(place, Path.GetFileNameWithoutExtension(file) + ".*").Any()) continue;
                    Directory.CreateDirectory(place);
                    File.Copy(file, target);
                }
            }
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            // Sin permiso o sin sitio: las plantillas suenan con los efectos de repuesto.
        }
    }

    private static readonly Dictionary<string, string> Categories = new()
    {
        ["botones-e-interfaz"] = "Botones e interfaz",
        ["digital-y-glitch"] = "Digital y glitch",
        ["por-revisar"] = "Por revisar",
    };

    private static string Pretty(string name)
    {
        var words = name.Trim('-').Replace('-', ' ');
        if (words.StartsWith("ui ", StringComparison.Ordinal)) return "UI " + words[3..];
        return words.Length == 0 ? "Sonido" : char.ToUpperInvariant(words[0]) + words[1..];
    }

    /// <summary>Pone en la biblioteca el audio de las plantillas que falte; lo que ya está no se toca.</summary>
    public static void Seed(string folder, string bundled)
    {
        if (!Directory.Exists(bundled)) return;
        var place = Path.Combine(folder, "Audio original");
        try
        {
            foreach (var file in Directory.EnumerateFiles(bundled))
            {
                var name = Path.GetFileNameWithoutExtension(file);
                // Vale cualquier formato con ese nombre: puede que ya tengas el tuyo.
                if (Directory.Exists(place) && Directory.EnumerateFiles(place, name + ".*").Any()) continue;
                Directory.CreateDirectory(place);
                File.Copy(file, Path.Combine(place, Path.GetFileName(file)));
            }
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            // Sin permiso o sin sitio: las plantillas suenan con los efectos de repuesto.
        }
    }

    /// <summary>Copia audios elegidos por el usuario a una categoría, sin pisar los que ya estén.</summary>
    public static int Add(string folder, string group, IEnumerable<string> files)
    {
        var place = Directory.CreateDirectory(Path.Combine(folder, group)).FullName;
        var added = 0;
        foreach (var file in files)
        {
            var extension = Path.GetExtension(file);
            if (!Formats.Contains(extension, StringComparer.OrdinalIgnoreCase)) continue;
            var name = Path.GetFileNameWithoutExtension(file);
            var target = Path.Combine(place, name + extension);
            for (var n = 2; File.Exists(target); n++) target = Path.Combine(place, $"{name} ({n}){extension}");
            File.Copy(file, target);
            added++;
        }
        return added;
    }

    /// <summary>
    /// Copia a la biblioteca todos los audios de una carpeta y sus subcarpetas, conservando como
    /// categoría el nombre de la carpeta que contiene cada archivo (sin el número inicial).
    /// Nunca mueve ni toca el origen, no sigue enlaces y no pisa lo que ya está.
    /// </summary>
    public static FolderResult AddFolder(string folder, string source)
    {
        var library = Path.GetFullPath(folder);
        var root = Path.TrimEndingDirectorySeparator(Path.GetFullPath(source));
        if (!Directory.Exists(root)) throw new InvalidOperationException("Esa carpeta no existe.");
        if (Overlaps(library, root))
            throw new InvalidOperationException("La carpeta elegida está dentro de tu biblioteca de sonidos o la contiene: elige otra.");

        var found = new List<Candidate>();
        Walk(root, found);

        var categories = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        long needed = 0;
        foreach (var candidate in found)
        {
            categories.Add(candidate.Category);
            var target = Path.Combine(library, candidate.Category, candidate.Name);
            if (File.Exists(target) && new FileInfo(target).Length == candidate.Size) continue;
            needed += candidate.Size;
        }
        CheckSpace(library, needed);

        var added = 0;
        var skipped = 0;
        var failed = 0;
        foreach (var candidate in found) CopyOne(library, candidate, ref added, ref skipped, ref failed);
        return new FolderResult(added, skipped, failed, categories.Count);
    }

    /// <summary>Lo que se copió (o se saltó) al importar una carpeta de sonidos.</summary>
    internal readonly record struct FolderResult(int Added, int Skipped, int Failed, int Categories);

    private sealed record Candidate(string Source, string Category, string Name, long Size);

    /// <summary>El nombre de la carpeta sin el número inicial («01 Cinematic Booms» → «Cinematic Booms»).</summary>
    private static string CleanCategory(string name)
    {
        var stripped = Regex.Replace(name, @"^\d+[ .-]+", "").Trim();
        return stripped.Length == 0 ? name : stripped;
    }

    /// <summary>Recorre la carpeta sin seguir enlaces simbólicos ni uniones.</summary>
    private static void Walk(string dir, List<Candidate> found)
    {
        FileSystemInfo[] entries;
        try
        {
            entries = new DirectoryInfo(dir).GetFileSystemInfos();
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            // Una carpeta sin permiso no detiene las demás.
            return;
        }
        foreach (var entry in entries)
        {
            FileAttributes attributes;
            try
            {
                attributes = entry.Attributes;
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException)
            {
                continue;
            }
            if ((attributes & FileAttributes.ReparsePoint) != 0) continue;
            if (entry is DirectoryInfo sub)
            {
                Walk(sub.FullName, found);
                continue;
            }
            if (entry is not FileInfo file) continue;
            if (!Formats.Contains(file.Extension, StringComparer.OrdinalIgnoreCase)) continue;
            long size;
            try
            {
                size = file.Length;
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException)
            {
                continue;
            }
            var category = CleanCategory(Path.GetFileName(dir));
            if (category.Length == 0) category = "Sonidos";
            found.Add(new Candidate(file.FullName, category, file.Name, size));
        }
    }

    private static void CheckSpace(string library, long needed)
    {
        if (needed <= 0) return;
        var root = Path.GetPathRoot(Path.GetFullPath(library));
        if (string.IsNullOrEmpty(root)) return;
        try
        {
            var drive = new DriveInfo(root);
            if (!drive.IsReady) return;
            if (needed > drive.AvailableFreeSpace)
                throw new InvalidOperationException(
                    $"No hay sitio en el disco para copiar {Megabytes(needed)}: quedan {Megabytes(drive.AvailableFreeSpace)} libres.");
        }
        catch (Exception e) when (e is ArgumentException or IOException or UnauthorizedAccessException)
        {
            // Si no se puede leer el disco, se intenta copiar y se dirá el error real.
        }
    }

    private static string Megabytes(long bytes) => $"{bytes / 1024d / 1024d:0.#} MB";

    private static void CopyOne(string library, Candidate candidate, ref int added, ref int skipped, ref int failed)
    {
        try
        {
            var place = Path.Combine(library, candidate.Category);
            Directory.CreateDirectory(place);
            var target = Path.Combine(place, candidate.Name);
            if (File.Exists(target))
            {
                if (new FileInfo(target).Length == candidate.Size)
                {
                    skipped++;
                    return;
                }
                var extension = Path.GetExtension(candidate.Name);
                var stem = Path.GetFileNameWithoutExtension(candidate.Name);
                for (var n = 2; ; n++)
                {
                    target = Path.Combine(place, $"{stem} ({n}){extension}");
                    if (!File.Exists(target)) break;
                }
            }
            File.Copy(candidate.Source, target);
            added++;
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            failed++;
        }
    }

    /// <summary>Si una carpeta está dentro de la otra (o es la misma).</summary>
    private static bool Overlaps(string a, string b) => IsInside(a, b) || IsInside(b, a);

    private static bool IsInside(string parent, string child)
    {
        var one = Path.TrimEndingDirectorySeparator(Path.GetFullPath(parent));
        var other = Path.TrimEndingDirectorySeparator(Path.GetFullPath(child));
        if (one.Equals(other, StringComparison.OrdinalIgnoreCase)) return true;
        var prefix = one.EndsWith(Path.DirectorySeparatorChar) ? one : one + Path.DirectorySeparatorChar;
        return other.StartsWith(prefix, StringComparison.OrdinalIgnoreCase);
    }

    /// <summary>Solo se leen archivos de la propia biblioteca.</summary>
    public static string Inside(string folder, string path)
    {
        var full = Path.GetFullPath(path);
        if (!full.StartsWith(Path.GetFullPath(folder) + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase) || !File.Exists(full))
            throw new InvalidOperationException("Ese sonido no está en tu biblioteca.");
        return full;
    }
}
