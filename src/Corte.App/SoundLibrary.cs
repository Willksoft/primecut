using System.IO;

namespace Corte.App;

/// <summary>La biblioteca de sonidos propia: los audios de la carpeta, uno por subcarpeta de categoría.</summary>
internal static class SoundLibrary
{
    public static readonly string[] Formats = [".mp3", ".wav", ".m4a", ".ogg", ".flac", ".aac", ".opus"];

    public static IEnumerable<object> List(string folder) => Directory.Exists(folder)
        ? Directory.EnumerateFiles(folder, "*", SearchOption.AllDirectories)
            .Where(path => Formats.Contains(Path.GetExtension(path), StringComparer.OrdinalIgnoreCase))
            .OrderBy(path => path, StringComparer.CurrentCultureIgnoreCase)
            .Select(path => new
            {
                path,
                name = Path.GetFileNameWithoutExtension(path),
                group = Path.GetFileName(Path.GetDirectoryName(path)!),
            })
        : [];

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

    /// <summary>Solo se leen archivos de la propia biblioteca.</summary>
    public static string Inside(string folder, string path)
    {
        var full = Path.GetFullPath(path);
        if (!full.StartsWith(Path.GetFullPath(folder) + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase) || !File.Exists(full))
            throw new InvalidOperationException("Ese sonido no está en tu biblioteca.");
        return full;
    }
}
