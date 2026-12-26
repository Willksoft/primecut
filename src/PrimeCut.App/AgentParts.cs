using System.IO;

namespace PrimeCut.App;

/// <summary>
/// La consola, el servidor MCP y el harness que viajan con la aplicación. Los programas de IA guardan su ruta: en la
/// instalada es la de siempre, pero la de la Microsoft Store cambia de carpeta con cada versión. Allí se usa una copia
/// en la carpeta del usuario, y <c>donde.txt</c> le dice dónde está ahora la aplicación (agent/core.ts, APP_FOLDER).
/// </summary>
internal static class AgentParts
{
    private static readonly Lazy<string> folder = new(Prepare);

    /// <summary>La carpeta con primecut.mjs y harness.mjs; puede no existir (al compilar desde el código).</summary>
    public static string Folder => folder.Value;

    /// <summary>La aplicación de la Store acaba de cambiar de carpeta: lo que apuntaba a la anterior ya no vale.</summary>
    public static bool Moved { get; private set; }

    private static string Prepare()
    {
        var own = Path.Combine(AppContext.BaseDirectory, "agent");
        if (!OpenWith.Packaged || !Directory.Exists(own)) return own;
        var fixedFolder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Prime Cut Pro", "agent");
        try
        {
            Moved = Copy(own, fixedFolder, AppContext.BaseDirectory);
            return fixedFolder;
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            Registro.Escribir("ia", $"No se pudo copiar la parte para IA: {e.Message}");
            return own;
        }
    }

    /// <summary>Copia la carpeta si no es ya la de esta aplicación; devuelve si hizo falta.</summary>
    internal static bool Copy(string from, string to, string app)
    {
        var place = Path.Combine(to, "donde.txt");
        if (File.Exists(place) && File.ReadAllText(place).Trim() == app) return false;
        foreach (var file in Directory.EnumerateFiles(from, "*", SearchOption.AllDirectories))
        {
            var target = Path.Combine(to, Path.GetRelativePath(from, file));
            Directory.CreateDirectory(Path.GetDirectoryName(target)!);
            File.Copy(file, target, overwrite: true);
        }
        // Lo último: si algo falla a mitad, la próxima vez se repite entero.
        File.WriteAllText(place, app);
        return true;
    }
}
