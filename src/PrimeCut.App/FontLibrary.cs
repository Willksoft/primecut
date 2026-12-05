using System.IO;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace PrimeCut.App;

/// <summary>Una letra que la persona importó a su biblioteca.</summary>
public sealed record OwnFont(string Id, string Name, int Weight);

/// <summary>
/// Las letras propias (.ttf, .otf, .woff, .woff2): se guardan en la biblioteca del usuario y el
/// proyecto lleva una copia para que viaje. El archivo se valida antes de entrar.
/// </summary>
public sealed class FontLibrary(string folder)
{
    private const long MaxBytes = 20 * 1024 * 1024;

    private static readonly HashSet<string> Extensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".ttf", ".otf", ".woff", ".woff2",
    };

    public static string DefaultFolder =>
        Environment.GetEnvironmentVariable("PRIMECUT_FONTS")
        ?? Path.Combine(ProjectFiles.DefaultFolder, "Biblioteca propia", "Letras");

    private string IndexFile => Path.Combine(folder, "letras.json");

    /// <summary>Las que hay en la biblioteca (solo las que siguen teniendo archivo).</summary>
    public IReadOnlyList<OwnFont> List()
    {
        Directory.CreateDirectory(folder);
        var result = new List<OwnFont>();
        foreach (var node in ReadIndex())
        {
            var id = Text(node, "id");
            var name = Text(node, "name");
            var file = Text(node, "file");
            if (id is null || name is null || file is null) continue;
            if (!SafeId(id) || !SafeFile(file) || !File.Exists(Path.Combine(folder, file))) continue;
            result.Add(new OwnFont(id, name, Weight(node)));
        }
        return result;
    }

    /// <summary>El archivo de una letra, en base64, para que la interfaz lo pueda dibujar.</summary>
    public string? Data(string id)
    {
        if (!SafeId(id)) return null;
        foreach (var node in ReadIndex())
        {
            if (Text(node, "id") != id) continue;
            var file = Text(node, "file");
            if (file is null || !SafeFile(file)) continue;
            var path = Path.Combine(folder, file);
            return File.Exists(path) ? Convert.ToBase64String(File.ReadAllBytes(path)) : null;
        }
        return null;
    }

    /// <summary>Importa un archivo elegido: se valida el tipo y el tamaño, y se copia a la biblioteca.</summary>
    public OwnFont Import(string path)
    {
        var extension = Path.GetExtension(path);
        if (!Extensions.Contains(extension))
            throw new InvalidOperationException("Solo se pueden importar letras .ttf, .otf, .woff o .woff2.");
        var info = new FileInfo(path);
        if (info.Length <= 0 || info.Length > MaxBytes)
            throw new InvalidOperationException("La letra pesa demasiado: como mucho 20 MB.");
        return Save(Path.GetFileNameWithoutExtension(path), extension, File.ReadAllBytes(path));
    }

    /// <summary>Guarda una letra que llega de la interfaz (arrastrada hasta el selector).</summary>
    public OwnFont Save(string name, string extension, byte[] bytes)
    {
        if (!Extensions.Contains(extension))
            throw new InvalidOperationException("Solo se pueden importar letras .ttf, .otf, .woff o .woff2.");
        if (bytes.Length <= 0 || bytes.Length > MaxBytes)
            throw new InvalidOperationException("La letra pesa demasiado: como mucho 20 MB.");
        // La cabecera tiene que ser de una letra de verdad (no un archivo renombrado).
        if (!LooksLikeFont(bytes))
            throw new InvalidOperationException("Ese archivo no parece una letra válida.");

        Directory.CreateDirectory(folder);
        var id = Convert.ToHexString(SHA256.HashData(bytes))[..16].ToLowerInvariant();
        var clean = Name(name);
        var weight = GuessWeight(clean);
        var file = id + extension.ToLowerInvariant();
        var target = Path.Combine(folder, file);
        if (!File.Exists(target)) File.WriteAllBytes(target, bytes);

        var index = ReadIndex();
        for (var i = index.Count - 1; i >= 0; i--)
            if (Text(index[i], "id") == id) index.RemoveAt(i);
        index.Insert(0, new JsonObject { ["id"] = id, ["name"] = clean, ["weight"] = weight, ["file"] = file });
        WriteIndex(index);
        return new OwnFont(id, clean, weight);
    }

    private static bool LooksLikeFont(byte[] bytes)
    {
        if (bytes.Length < 4) return false;
        // TrueType/OpenType: 0x00010000, «OTTO», «true», «ttcf». WOFF: «wOFF». WOFF2: «wOF2».
        return bytes[0] == 0x00 && bytes[1] == 0x01 && bytes[2] == 0x00 && bytes[3] == 0x00
            || (bytes[0] == 'O' && bytes[1] == 'T' && bytes[2] == 'T' && bytes[3] == 'O')
            || (bytes[0] == 't' && bytes[1] == 'r' && bytes[2] == 'u' && bytes[3] == 'e')
            || (bytes[0] == 't' && bytes[1] == 't' && bytes[2] == 'c' && bytes[3] == 'f')
            || (bytes[0] == 'w' && bytes[1] == 'O' && bytes[2] == 'F' && bytes[3] == 'F')
            || (bytes[0] == 'w' && bytes[1] == 'O' && bytes[2] == 'F' && bytes[3] == '2');
    }

    private static string Name(string value)
    {
        var name = new string(value.Where(c => !Path.GetInvalidFileNameChars().Contains(c)).ToArray()).Trim();
        return name.Length == 0 ? "Letra" : name[..Math.Min(name.Length, 80)];
    }

    /// <summary>El peso que suele indicar el nombre del archivo (Bold, Light, Black…).</summary>
    private static int GuessWeight(string name)
    {
        var lower = name.ToLowerInvariant().Replace(" ", "").Replace("-", "").Replace("_", "");
        if (lower.Contains("thin")) return 100;
        if (lower.Contains("extralight") || lower.Contains("ultralight")) return 200;
        if (lower.Contains("light")) return 300;
        if (lower.Contains("medium")) return 500;
        if (lower.Contains("semibold") || lower.Contains("demibold")) return 600;
        if (lower.Contains("extrabold") || lower.Contains("ultrabold")) return 800;
        if (lower.Contains("black") || lower.Contains("heavy")) return 900;
        if (lower.Contains("bold")) return 700;
        return 400;
    }

    private List<JsonObject> ReadIndex()
    {
        try
        {
            if (!File.Exists(IndexFile)) return [];
            return JsonNode.Parse(File.ReadAllText(IndexFile)) is JsonArray array
                ? array.OfType<JsonObject>().ToList()
                : [];
        }
        catch (Exception e) when (e is JsonException or IOException)
        {
            // Un índice roto no impide usar las letras: se vuelve a escribir con lo que se importe.
            return [];
        }
    }

    private void WriteIndex(List<JsonObject> entries)
    {
        var array = new JsonArray();
        foreach (var entry in entries) array.Add(entry);
        var temporary = IndexFile + ".tmp";
        File.WriteAllText(temporary, array.ToJsonString(new JsonSerializerOptions { WriteIndented = true }));
        File.Move(temporary, IndexFile, overwrite: true);
    }

    private static string? Text(JsonObject node, string name) =>
        node[name] is JsonValue value && value.TryGetValue<string>(out var text) ? text : null;

    private static int Weight(JsonObject node) =>
        node["weight"] is JsonValue value && value.TryGetValue<int>(out var weight) ? Math.Clamp(weight, 100, 900) : 400;

    private static bool SafeId(string id) => id.Length > 0 && id.All(char.IsAsciiHexDigit);

    private static bool SafeFile(string file) =>
        file.Length > 0 && !file.Contains('/') && !file.Contains('\\') && !file.Contains("..")
        && Extensions.Contains(Path.GetExtension(file));
}
