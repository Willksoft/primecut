using System.IO;

namespace PrimeCut.App;

/// <summary>
/// La carpeta «Plugins» (Documentos\Prime Cut Pro\Plugins): cada .pcp o .json que se copie ahí se instala solo al abrir
/// el módulo «Plugins». Aquí solo se leen archivos sueltos y pequeños de esa carpeta; qué vale lo decide la interfaz.
/// </summary>
public static class PluginFolder
{
    private const int MaxFiles = 300;

    public static string DefaultFolder =>
        Environment.GetEnvironmentVariable("PRIMECUT_PLUGINS")
        ?? Path.Combine(ProjectFiles.DefaultFolder, "Plugins");

    /// <summary>La carpeta (se crea si no existe) y sus .pcp y .json, del más nuevo al más viejo.</summary>
    public static object List()
    {
        var folder = DefaultFolder;
        Directory.CreateDirectory(folder);
        var files = new DirectoryInfo(folder).EnumerateFiles("*", SearchOption.TopDirectoryOnly)
            .Where(f => f.Length > 0 && (PluginPackage.IsPackage(f.Name) || f.Extension.Equals(".json", StringComparison.OrdinalIgnoreCase)))
            .OrderByDescending(f => f.LastWriteTimeUtc)
            .Take(MaxFiles)
            .Select(f => PluginPackage.Read(f.FullName))
            // Un archivo que se está copiando o bloqueado se lee la próxima vez que se abra el módulo.
            .Where(f => f.Problem is null || !f.Problem.StartsWith("no se pudo leer", StringComparison.Ordinal))
            .ToList();
        return new { folder, files };
    }

    /// <summary>Abre la carpeta en el Explorador.</summary>
    public static void Open()
    {
        var folder = DefaultFolder;
        Directory.CreateDirectory(folder);
        System.Diagnostics.Process.Start("explorer.exe", $"\"{folder}\"");
    }
}
