using System.ComponentModel;
using System.IO;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Windows;
using System.Windows.Interop;
using PrimeCut.Engine;
using Microsoft.Web.WebView2.Core;
using Microsoft.Win32;

namespace PrimeCut.App;

/// <summary>Guardar, empaquetar, reunir y abrir proyectos.</summary>
public partial class MainWindow
{
    private string? SaveCopy(JsonElement request)
    {
        string path;
        if (Selftest) path = Path.GetFullPath(arguments[3] + ".primecut");
        else
        {
            var name = string.Concat((request.GetProperty("name").GetString() ?? "Proyecto").Split(Path.GetInvalidFileNameChars()));
            var dialog = new SaveFileDialog { Filter = ProjectFilter, FileName = name + ".primecut" };
            if (dialog.ShowDialog(this) != true) return null;
            path = dialog.FileName;
        }
        ProjectFiles.Export(path, request.GetProperty("project"));
        return Path.GetFileName(path);
    }

    /// <summary>Cuánto ocuparía un paquete del proyecto: archivos que hay, los que faltan y los bytes.</summary>
    private static object PackInfo(JsonElement request)
    {
        var paths = System.Text.Json.Nodes.JsonNode.Parse(request.GetProperty("project").GetRawText())!["media"]!.AsArray().Select(m => m!.GetValue<string>()).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        var missing = paths.Where(p => !File.Exists(p)).Select(Path.GetFileName).ToList();
        var bytes = paths.Where(File.Exists).Sum(p => new FileInfo(p).Length);
        return new { files = paths.Count - missing.Count, missing, bytes };
    }

    /// <summary>Todo el proyecto en UN archivo (.primecutpack, un .zip) para abrirlo en cualquier equipo.</summary>
    private async Task<object?> PackAsync(JsonElement request)
    {
        var name = string.Concat((request.GetProperty("name").GetString() ?? "Proyecto").Split(Path.GetInvalidFileNameChars())).Trim();
        if (name.Length == 0) name = "Proyecto";
        string path;
        if (Selftest) path = Path.GetFullPath(arguments[3] + ".primecutpack");
        else
        {
            var dialog = new SaveFileDialog { Filter = PackFilter, FileName = name + ".primecutpack", Title = Idioma.T("Guardar el proyecto empaquetado", "Save the packaged project") };
            if (dialog.ShowDialog(this) != true) return null;
            path = dialog.FileName;
        }
        var project = System.Text.Json.Nodes.JsonNode.Parse(request.GetProperty("project").GetRawText())!.AsObject();
        var paths = project["media"]!.AsArray().Select(m => m!.GetValue<string>()).ToList();
        var missing = new List<string>();
        var done = await Task.Run(() =>
        {
            Directory.CreateDirectory(Path.GetDirectoryName(path)!);
            // Se escribe aparte y se renombra: un fallo no deja un paquete a medias.
            var temporary = path + ".tmp";
            var taken = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var chosen = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            var media = new System.Text.Json.Nodes.JsonArray();
            var copied = 0;
            using (var stream = new FileStream(temporary, FileMode.Create, FileAccess.Write))
            using (var zip = new System.IO.Compression.ZipArchive(stream, System.IO.Compression.ZipArchiveMode.Create))
            {
                foreach (var source in paths)
                {
                    if (!File.Exists(source))
                    {
                        missing.Add(Path.GetFileName(source));
                        media.Add(source);
                        continue;
                    }
                    // El mismo archivo usado dos veces entra una sola.
                    if (!chosen.TryGetValue(source, out var file))
                    {
                        file = Path.GetFileName(source);
                        for (var n = 2; !taken.Add(file); n++) file = $"{Path.GetFileNameWithoutExtension(source)} ({n}){Path.GetExtension(source)}";
                        chosen[source] = file;
                        // Videos, fotos y sonidos ya vienen comprimidos: no se vuelven a comprimir.
                        System.IO.Compression.ZipFileExtensions.CreateEntryFromFile(zip, source, "Medios/" + file, System.IO.Compression.CompressionLevel.NoCompression);
                        copied++;
                    }
                    media.Add("Medios/" + file);
                }
                project["media"] = media;
                var entry = zip.CreateEntry("proyecto.primecut", System.IO.Compression.CompressionLevel.Optimal);
                using var writer = new StreamWriter(entry.Open(), new System.Text.UTF8Encoding(false));
                writer.Write(project.ToJsonString());
            }
            File.Move(temporary, path, overwrite: true);
            return copied;
        });
        return new { file = path, bytes = new FileInfo(path).Length, copied = done, missing };
    }

    /// <summary>Copia el proyecto y todos sus archivos a una carpeta, para llevarlo a otro equipo.</summary>
    private async Task<object?> CollectAsync(JsonElement request)
    {
        var name = string.Concat((request.GetProperty("name").GetString() ?? "Proyecto").Split(Path.GetInvalidFileNameChars())).Trim();
        if (name.Length == 0) name = "Proyecto";
        string parent;
        if (Selftest) parent = Path.GetDirectoryName(Path.GetFullPath(arguments[3]))!;
        else
        {
            var dialog = new OpenFolderDialog { Title = Idioma.T("Elige dónde reunir el proyecto", "Choose where to collect the project") };
            if (dialog.ShowDialog(this) != true) return null;
            parent = dialog.FolderName;
        }
        var project = System.Text.Json.Nodes.JsonNode.Parse(request.GetProperty("project").GetRawText())!.AsObject();
        // Nunca encima de otra: se numera.
        var folder = Path.Combine(parent, name + " - reunido");
        for (var n = 2; Directory.Exists(folder); n++) folder = Path.Combine(parent, $"{name} - reunido {n}");
        var files = Path.Combine(folder, "Medios");
        Directory.CreateDirectory(files);

        var paths = project["media"]!.AsArray().Select(m => m!.GetValue<string>()).ToList();
        var missing = new List<string>();
        var taken = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var media = new System.Text.Json.Nodes.JsonArray();
        foreach (var path in paths)
        {
            if (!File.Exists(path))
            {
                missing.Add(Path.GetFileName(path));
                media.Add(path);
                continue;
            }
            var file = Path.GetFileName(path);
            for (var n = 2; !taken.Add(file); n++) file = $"{Path.GetFileNameWithoutExtension(path)} ({n}){Path.GetExtension(path)}";
            await Task.Run(() => File.Copy(path, Path.Combine(files, file)));
            media.Add($"Medios/{file}");
        }
        project["media"] = media;
        await File.WriteAllTextAsync(Path.Combine(folder, name + ".primecut"), project.ToJsonString());
        return new { folder, copied = paths.Count - missing.Count, missing };
    }

    private object? ImportProject()
    {
        string path;
        if (Selftest)
        {
            path = Path.GetFullPath(arguments[3] + ".primecut");
            return new { id = (string?)null, project = ProjectFiles.Read(path) };
        }
        var dialog = new OpenFileDialog { Filter = OpenFilter };
        if (dialog.ShowDialog(this) != true) return null;
        var id = dialog.FileName.EndsWith(".primecutpack", StringComparison.OrdinalIgnoreCase) ? projects.ImportPackage(dialog.FileName) : projects.Import(dialog.FileName);
        return new { id, project = projects.Open(id) };
    }

    private static LayerEffect Effect(JsonElement e) => new(
        e.GetProperty("id").GetString()!,
        e.GetProperty("amount").GetDouble(),
        e.TryGetProperty("tune", out var tune) && tune.TryGetProperty("size", out var size) ? size.GetDouble() : 1,
        e.TryGetProperty("tint", out var tint) ? tint.GetString() : null);

    private bool startupTaken;

    /// <summary>Un .primecut pasado al arrancar se importa y se abre; solo la primera vez.</summary>
    private object? StartupProject()
    {
        if (startupTaken || Selftest || arguments.Length != 2) return null;
        startupTaken = true;
        var path = arguments[1];
        var pack = path.EndsWith(".primecutpack", StringComparison.OrdinalIgnoreCase);
        if (!(pack || path.EndsWith(".primecut", StringComparison.OrdinalIgnoreCase)) || !File.Exists(path)) return null;
        var id = pack ? projects.ImportPackage(Path.GetFullPath(path)) : projects.Import(Path.GetFullPath(path));
        return new { id, project = projects.Open(id) };
    }

    private bool startupPluginTaken;

    /// <summary>El .pcp con el que se abrió la aplicación (doble clic), para que la interfaz pregunte si instalarlo; solo la primera vez.</summary>
    private PluginFile? StartupPlugin()
    {
        if (startupPluginTaken || Selftest || arguments.Length != 2 || !PluginPackage.IsPackage(arguments[1])) return null;
        startupPluginTaken = true;
        return PluginPackage.Read(Path.GetFullPath(arguments[1]));
    }

    /// <summary>Un .pcp abierto con la ventana ya abierta: se pasa a la interfaz y la ventana se pone delante.</summary>
    private void PluginOpened(string path)
    {
        var read = PluginPackage.Read(path);
        Post(new { type = "plugin", file = read.File, text = read.Text, problem = read.Problem });
        if (WindowState == WindowState.Minimized) WindowState = WindowState.Normal;
        Activate();
        // Windows no deja que una ventana se ponga delante sola: con «siempre encima» un instante, sí.
        Topmost = true;
        Topmost = false;
        Focus();
    }

    private string? SaveText(string name, string text) => SaveFile(name, new System.Text.UTF8Encoding(false).GetBytes(text));

    /// <summary>Guarda unos bytes donde elija la persona (en la autoprueba, junto al informe); devuelve el nombre.</summary>
    private string? SaveFile(string name, byte[] bytes)
    {
        name = string.Concat(name.Split(Path.GetInvalidFileNameChars()));
        string path;
        if (Selftest) path = Path.GetFullPath(arguments[3] + Path.GetExtension(name));
        else
        {
            var extension = Path.GetExtension(name).TrimStart('.');
            var kind = extension.Equals("pcp", StringComparison.OrdinalIgnoreCase) ? "Plugin de Prime Cut Pro" : $"Archivo {extension.ToUpperInvariant()}";
            var dialog = new SaveFileDialog { Filter = $"{kind}|*.{extension}", FileName = name };
            if (dialog.ShowDialog(this) != true) return null;
            path = dialog.FileName;
        }
        File.WriteAllBytes(path, bytes);
        return Path.GetFileName(path);
    }
}
