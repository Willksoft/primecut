using System.IO;
using System.Text;
using System.Text.Json;
using Microsoft.Win32;

namespace PrimeCut.App;

/// <summary>
/// El módulo «Código» de la interfaz: abrir y guardar el .mjs de un video escrito en código y montarlo con la consola
/// para agentes (la misma orden que <c>cli codigo</c>). El proyecto que sale lo pone la interfaz en el visor.
/// </summary>
public partial class MainWindow
{
    private const string CodeFilter = "Video con código (*.mjs;*.js)|*.mjs;*.js";

    /// <summary>Un video en código cabe de sobra: lo que pase es otra cosa.</summary>
    private const int CodeLimit = 1_000_000;

    private static readonly UTF8Encoding Utf8 = new(false);

    /// <summary>Los .mjs que la persona abrió o guardó en esta ventana: solo en esos se escribe sin preguntar.</summary>
    private readonly HashSet<string> codeFiles = new(StringComparer.OrdinalIgnoreCase);

    private static string? CodePath(JsonElement root) =>
        root.TryGetProperty("ruta", out var path) && path.ValueKind == JsonValueKind.String ? path.GetString() : null;

    private static void CheckCode(string code)
    {
        if (code.Length > CodeLimit) throw new InvalidOperationException("Es demasiado largo para un video en código (más de un millón de caracteres).");
    }

    private object? CodeOpen()
    {
        var dialog = new OpenFileDialog { Filter = CodeFilter, Title = Idioma.T("Abrir un video en código", "Open a video in code") };
        if (dialog.ShowDialog(this) != true) return null;
        var file = new FileInfo(dialog.FileName);
        if (file.Length > CodeLimit) throw new InvalidOperationException("Ese archivo es demasiado grande para un video en código.");
        codeFiles.Add(file.FullName);
        return new { ruta = file.FullName, codigo = File.ReadAllText(file.FullName) };
    }

    /// <summary>En su archivo si es uno de los suyos; si no, donde elija la persona. Null si cancela.</summary>
    private string? CodeSave(string code, string? path, string name)
    {
        CheckCode(code);
        if (path is null || !codeFiles.Contains(path))
        {
            name = string.Concat(name.Split(Path.GetInvalidFileNameChars()));
            var dialog = new SaveFileDialog { Filter = CodeFilter, FileName = name.Length > 0 ? name : "video.mjs", DefaultExt = ".mjs" };
            if (dialog.ShowDialog(this) != true) return null;
            path = Path.GetFullPath(dialog.FileName);
            codeFiles.Add(path);
        }
        File.WriteAllText(path, code, Utf8);
        return path;
    }

    /// <summary>
    /// Lo monta con la consola: sin archivo, desde una copia en la carpeta temporal; con uno de los suyos, antes se guarda en
    /// él (así sus rutas y sus import se leen desde su carpeta). Devuelve el proyecto entero y su resumen.
    /// </summary>
    private async Task<object> CodeBuildAsync(string code, string? path)
    {
        CheckCode(code);
        var script = AgentScript() ?? throw new InvalidOperationException("Esta instalación no trae la consola para agentes, que es la que monta el código.");
        var node = await NodeRuntime.FindAsync() ?? throw new InvalidOperationException("Para montar el código hace falta Node: descárgalo en Configuración → Agentes (un clic).");
        var folder = Directory.CreateDirectory(Path.Combine(Path.GetTempPath(), "Prime Cut Pro", "codigo")).FullName;
        var module = path is not null && codeFiles.Contains(path) ? path : Path.Combine(folder, "video.mjs");
        await File.WriteAllTextAsync(module, code, Utf8);
        // Siempre el mismo proyecto de paso: así el registro de lo hecho desde código no crece con cada vista.
        var project = Path.Combine(folder, "vista.primecut");
        var (exit, output, errors) = await NodeRuntime.RunAsync(node.path, [script, "codigo", module, "--proyecto", project, "--sobrescribir"], EditorHome(), TimeSpan.FromMinutes(3));
        if (exit != 0) throw new InvalidOperationException(errors.Trim() is { Length: > 0 } why ? why : "No se pudo montar el video.");
        using var made = JsonDocument.Parse(output);
        var summary = made.RootElement;
        using var file = JsonDocument.Parse(await File.ReadAllTextAsync(project));
        return new
        {
            proyecto = file.RootElement.Clone(),
            nombre = summary.TryGetProperty("nombre", out var title) ? title.GetString() : null,
            segundos = summary.TryGetProperty("segundos", out var seconds) ? seconds.GetDouble() : 0,
            capas = summary.TryGetProperty("capas", out var layers) ? layers.GetInt32() : 0,
            aviso = summary.TryGetProperty("aviso", out var warning) ? warning.GetString() : null,
        };
    }
}
