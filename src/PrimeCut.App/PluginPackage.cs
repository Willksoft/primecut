using System.IO;
using System.IO.Compression;
using System.Text;

namespace PrimeCut.App;

/// <summary>
/// Un archivo de plugin: el texto de un .json o el de <c>plugin.json</c> dentro de un .pcp, o por qué no se pudo leer.
/// La interfaz lo revisa antes de instalarlo (ver ui/src/model/plugin-package.ts); aquí solo se lee, con límites.
/// </summary>
public sealed record PluginFile(string File, string Text, string? Problem = null);

public static class PluginPackage
{
    public const string Extension = ".pcp";
    private const string Manifest = "plugin.json";
    private const long MaxJson = 200 * 1024;
    private const long MaxPackage = 2 * 1024 * 1024;

    public static bool IsPackage(string path) => path.EndsWith(Extension, StringComparison.OrdinalIgnoreCase);

    /// <summary>Lee un .pcp o un .json de plugin. Nunca lanza: lo que falla va en <c>Problem</c>.</summary>
    public static PluginFile Read(string path)
    {
        var name = Path.GetFileName(path);
        try
        {
            var info = new FileInfo(path);
            if (!info.Exists) return new PluginFile(name, "", "no existe.");
            if (!IsPackage(path))
            {
                return info.Length > MaxJson
                    ? new PluginFile(name, "", "pesa demasiado para ser un plugin (como mucho 200 KB).")
                    : new PluginFile(name, File.ReadAllText(path));
            }
            if (info.Length > MaxPackage) return new PluginFile(name, "", "pesa demasiado para ser un plugin (como mucho 2 MB).");
            using var zip = ZipFile.OpenRead(path);
            // Quien lo rehace con el Explorador suele dejarlo dentro de una carpeta: vale también ahí.
            var entry = zip.GetEntry(Manifest) ?? zip.Entries.FirstOrDefault(e => e.FullName.EndsWith("/" + Manifest, StringComparison.Ordinal));
            if (entry is null) return new PluginFile(name, "", $"no trae «{Manifest}».");
            if (entry.Length > MaxPackage) return new PluginFile(name, "", $"su «{Manifest}» pesa demasiado.");
            using var reader = new StreamReader(entry.Open(), new UTF8Encoding(false), detectEncodingFromByteOrderMarks: true);
            return new PluginFile(name, reader.ReadToEnd());
        }
        catch (InvalidDataException)
        {
            return new PluginFile(name, "", "no es un archivo .pcp (está dañado o es de otro tipo).");
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            return new PluginFile(name, "", $"no se pudo leer: {e.Message}");
        }
    }
}
