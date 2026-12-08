using System.Buffers.Binary;
using System.Text;

namespace PrimeCut.App;

/// <summary>Una familia instalada, con los pesos y la cursiva que trae de verdad.</summary>
public sealed record InstalledFont(string Name, int[] Weights, bool Italic);

/// <summary>
/// Las letras instaladas en el Mac (en Windows las da WPF). Se leen las carpetas de letras del sistema y de la persona,
/// y de cada archivo OpenType su familia (tabla «name») y su peso y cursiva (tabla «OS/2»).
/// </summary>
public static class SystemFonts
{
    private static readonly string[] Extensions = [".ttf", ".otf", ".ttc", ".otc"];

    public static IReadOnlyList<InstalledFont> Families()
    {
        var home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        // También en Windows y Linux, para poder probar esta versión sin un Mac.
        string[] folders = OperatingSystem.IsMacOS()
            ? ["/System/Library/Fonts", "/Library/Fonts", Path.Combine(home, "Library", "Fonts")]
            : OperatingSystem.IsWindows()
            ? [Environment.GetFolderPath(Environment.SpecialFolder.Fonts)]
            : ["/usr/share/fonts", "/usr/local/share/fonts", Path.Combine(home, ".fonts"), Path.Combine(home, ".local", "share", "fonts")];
        var found = new Dictionary<string, (HashSet<int> Weights, bool Italic)>(StringComparer.CurrentCultureIgnoreCase);
        foreach (var folder in folders.Where(Directory.Exists))
        {
            IEnumerable<string> files;
            try
            {
                files = Directory.EnumerateFiles(folder, "*", SearchOption.AllDirectories)
                    .Where(f => Extensions.Contains(Path.GetExtension(f).ToLowerInvariant())).ToList();
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException)
            {
                // Una carpeta que no se puede leer no impide ver las demás.
                continue;
            }
            foreach (var file in files)
            {
                foreach (var (name, weight, italic) in ReadFaces(file))
                {
                    if (name.StartsWith('.')) continue; // las letras internas del sistema (.SF NS…)
                    if (!found.TryGetValue(name, out var entry)) entry = ([], false);
                    entry.Weights.Add(Math.Clamp(weight, 100, 900));
                    found[name] = (entry.Weights, entry.Italic || italic);
                }
            }
        }
        return found
            .Select(pair => new InstalledFont(pair.Key, [.. pair.Value.Weights.Order()], pair.Value.Italic))
            .OrderBy(f => f.Name, StringComparer.CurrentCultureIgnoreCase)
            .ToList();
    }

    /// <summary>Las caras de un archivo (una colección .ttc trae varias). Un archivo roto no da ninguna.</summary>
    private static List<(string Name, int Weight, bool Italic)> ReadFaces(string path)
    {
        var faces = new List<(string, int, bool)>();
        try
        {
            var data = File.ReadAllBytes(path);
            var offsets = new List<int>();
            if (data.Length >= 12 && Encoding.ASCII.GetString(data, 0, 4) == "ttcf")
            {
                var count = (int)BinaryPrimitives.ReadUInt32BigEndian(data.AsSpan(8));
                for (var i = 0; i < Math.Min(count, 64); i++) offsets.Add((int)BinaryPrimitives.ReadUInt32BigEndian(data.AsSpan(12 + i * 4)));
            }
            else offsets.Add(0);
            foreach (var offset in offsets)
            {
                if (ReadFace(data, offset) is { } face) faces.Add(face);
            }
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException or ArgumentException or IndexOutOfRangeException)
        {
            // Un archivo de letras roto o sin permiso se salta.
        }
        return faces;
    }

    private static (string Name, int Weight, bool Italic)? ReadFace(byte[] data, int start)
    {
        var tables = BinaryPrimitives.ReadUInt16BigEndian(data.AsSpan(start + 4));
        int name = -1, os2 = -1;
        for (var i = 0; i < tables; i++)
        {
            var record = start + 12 + i * 16;
            var tag = Encoding.ASCII.GetString(data, record, 4);
            var at = (int)BinaryPrimitives.ReadUInt32BigEndian(data.AsSpan(record + 8));
            if (tag == "name") name = at;
            else if (tag == "OS/2") os2 = at;
        }
        if (name < 0) return null;
        var family = ReadName(data, name, 16) ?? ReadName(data, name, 1);
        if (string.IsNullOrWhiteSpace(family)) return null;
        var weight = 400;
        var italic = false;
        if (os2 >= 0)
        {
            weight = BinaryPrimitives.ReadUInt16BigEndian(data.AsSpan(os2 + 4));
            var selection = BinaryPrimitives.ReadUInt16BigEndian(data.AsSpan(os2 + 62));
            italic = (selection & 1) != 0 || (selection & 0x200) != 0;
        }
        return (family.Trim(), weight, italic);
    }

    /// <summary>Un nombre de la tabla «name»: el de Windows en inglés si está, si no el de Mac.</summary>
    private static string? ReadName(byte[] data, int table, int id)
    {
        var count = BinaryPrimitives.ReadUInt16BigEndian(data.AsSpan(table + 2));
        var strings = table + BinaryPrimitives.ReadUInt16BigEndian(data.AsSpan(table + 4));
        string? mac = null;
        for (var i = 0; i < count; i++)
        {
            var record = table + 6 + i * 12;
            var platform = BinaryPrimitives.ReadUInt16BigEndian(data.AsSpan(record));
            var language = BinaryPrimitives.ReadUInt16BigEndian(data.AsSpan(record + 4));
            var nameId = BinaryPrimitives.ReadUInt16BigEndian(data.AsSpan(record + 6));
            var length = BinaryPrimitives.ReadUInt16BigEndian(data.AsSpan(record + 8));
            var offset = BinaryPrimitives.ReadUInt16BigEndian(data.AsSpan(record + 10));
            if (nameId != id) continue;
            if (platform is 0 or 3 && (platform == 0 || language == 0x409))
                return Encoding.BigEndianUnicode.GetString(data, strings + offset, length);
            if (platform == 1 && language == 0) mac ??= Encoding.Latin1.GetString(data, strings + offset, length);
        }
        return mac;
    }
}
