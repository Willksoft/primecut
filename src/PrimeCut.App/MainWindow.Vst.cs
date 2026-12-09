using System.Globalization;
using System.IO;
using System.Text.Json;
using Microsoft.Win32;
using PrimeCut.Engine;

namespace PrimeCut.App;

/// <summary>Plugins VST3: qué hay en el equipo, sus ajustes, su ventana y aplicarlos al sonido de un medio.</summary>
public partial class MainWindow
{
    private sealed class VstSettings
    {
        public List<string> Folders { get; set; } = [];
    }

    /// <summary>Lo ya mirado en esta sesión, por archivo (con su fecha: si se actualiza el plugin se vuelve a mirar).</summary>
    private readonly Dictionary<string, (DateTime Stamp, List<VstEffect> Effects)> vstSeen = new(StringComparer.OrdinalIgnoreCase);

    private static string VstSettingsFile => Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Prime Cut Pro", "vst.json");

    /// <summary>Carpeta de plugins para las pruebas.</summary>
    private static string? VstTestFolder => Environment.GetEnvironmentVariable("PRIMECUT_VST_DIR") is { Length: > 0 } folder ? folder : null;

    private static List<string> VstOwnFolders()
    {
        try
        {
            return File.Exists(VstSettingsFile)
                ? JsonSerializer.Deserialize<VstSettings>(File.ReadAllText(VstSettingsFile))?.Folders ?? []
                : [];
        }
        catch (Exception e) when (e is IOException or JsonException or UnauthorizedAccessException)
        {
            return []; // sin ajustes legibles quedan las carpetas de siempre
        }
    }

    private static void SaveVstFolders(List<string> folders)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(VstSettingsFile)!);
        File.WriteAllText(VstSettingsFile, JsonSerializer.Serialize(new VstSettings { Folders = folders }));
    }

    private static IEnumerable<string> VstFolders() =>
        VstTestFolder is { } test ? [test] : VstHost.StandardFolders.Concat(VstOwnFolders());

    /// <summary>
    /// Solo se cargan plugins que estén en las carpetas de plugins del equipo: un proyecto de otra persona no
    /// puede hacer que se ejecute un archivo cualquiera.
    /// </summary>
    private static bool VstAllowed(string path)
    {
        if (!path.EndsWith(".vst3", StringComparison.OrdinalIgnoreCase)) return false;
        var full = Path.GetFullPath(path);
        return VstFolders().Any(folder =>
            full.StartsWith(Path.GetFullPath(folder).TrimEnd('\\', '/') + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase));
    }

    private async Task<(List<VstEffect> Effects, List<string> Failed)> VstScanAsync(bool again)
    {
        if (again) vstSeen.Clear();
        var files = VstFolders().SelectMany(folder => VstHost.Files(folder)).Distinct(StringComparer.OrdinalIgnoreCase).Take(600).ToList();
        var failed = new List<string>();
        using var few = new SemaphoreSlim(4);
        var looked = await Task.WhenAll(files.Select(async file =>
        {
            var stamp = File.GetLastWriteTimeUtc(file);
            if (vstSeen.TryGetValue(file, out var known) && known.Stamp == stamp) return (File: file, Stamp: stamp, Effects: known.Effects);
            await few.WaitAsync(closing.Token);
            try
            {
                return (File: file, Stamp: stamp, Effects: await VstHost.ScanAsync(file, closing.Token));
            }
            catch (VstException)
            {
                return (File: file, Stamp: stamp, Effects: (List<VstEffect>?)null);
            }
            finally
            {
                few.Release();
            }
        }));
        var effects = new List<VstEffect>();
        foreach (var (file, stamp, found) in looked)
        {
            if (found is null) failed.Add(Path.GetFileNameWithoutExtension(file));
            else
            {
                vstSeen[file] = (stamp, found);
                // Los instrumentos no procesan sonido: aquí no sirven.
                effects.AddRange(found.Where(e => !e.Category.Contains("Instrument", StringComparison.OrdinalIgnoreCase)));
            }
        }
        effects.Sort((a, b) => string.Compare(a.Name, b.Name, StringComparison.CurrentCultureIgnoreCase));
        return (effects, failed);
    }

    private async Task<object> VstListAsync(bool again)
    {
        if (VstHost.Exe is null) return new { available = false, plugins = Array.Empty<object>(), failed = Array.Empty<string>(), folders = Array.Empty<string>() };
        var (effects, failed) = await VstScanAsync(again);
        return new
        {
            available = true,
            plugins = effects.Select(e => new { path = e.Path, id = e.Id, name = e.Name, vendor = e.Vendor, category = e.Category }).ToList(),
            failed,
            folders = VstOwnFolders(),
        };
    }

    /// <summary>Añade (con el selector de carpetas) o quita una carpeta de plugins.</summary>
    private async Task<object> VstFolderAsync(JsonElement request)
    {
        var folders = VstOwnFolders();
        if (request.TryGetProperty("remove", out var remove) && remove.ValueKind == JsonValueKind.String)
        {
            folders.RemoveAll(f => string.Equals(f, remove.GetString(), StringComparison.OrdinalIgnoreCase));
            SaveVstFolders(folders);
        }
        else
        {
            var dialog = new OpenFolderDialog { Title = Idioma.T("Carpeta con plugins VST3", "Folder with VST3 plugins") };
            if (dialog.ShowDialog(this) == true && !folders.Contains(dialog.FolderName, StringComparer.OrdinalIgnoreCase))
            {
                folders.Add(dialog.FolderName);
                SaveVstFolders(folders);
            }
        }
        return await VstListAsync(false);
    }

    /// <summary>Lee un eslabón y busca su plugin: en su sitio o, si el proyecto viene de otro equipo, por su identificador.</summary>
    private async Task<VstSlot> VstSlotAsync(JsonElement slot)
    {
        var path = slot.GetProperty("path").GetString() ?? "";
        var id = slot.GetProperty("id").GetString() ?? "";
        var name = slot.TryGetProperty("name", out var given) ? given.GetString() ?? "" : "";
        if (!VstAllowed(path) || !(File.Exists(path) || Directory.Exists(path)))
        {
            var (effects, _) = await VstScanAsync(false);
            path = effects.FirstOrDefault(e => e.Id == id)?.Path
                ?? throw new InvalidOperationException(Idioma.T($"Falta el plugin «{name}» en este equipo.", $"The plugin \"{name}\" is not on this computer."));
        }
        var values = new Dictionary<uint, double>();
        if (slot.TryGetProperty("params", out var list) && list.ValueKind == JsonValueKind.Object)
        {
            foreach (var param in list.EnumerateObject())
                if (uint.TryParse(param.Name, NumberStyles.Integer, CultureInfo.InvariantCulture, out var key) && param.Value.ValueKind == JsonValueKind.Number)
                    values[key] = Math.Clamp(param.Value.GetDouble(), 0, 1);
        }
        var state = slot.TryGetProperty("state", out var saved) && saved.ValueKind == JsonValueKind.String ? saved.GetString() : null;
        return new VstSlot(path, id, state, values);
    }

    private static InvalidOperationException VstProblem(VstException error) => new(error.Code switch
    {
        "missing" => Idioma.T("Esta copia de Prime Cut Pro no trae la pieza de plugins VST.", "This copy of Prime Cut Pro does not include the VST plugin component."),
        "load" or "class" => Idioma.T("No se pudo abrir ese plugin.", "That plugin could not be opened."),
        "effect" => Idioma.T("Ese plugin no es un efecto de sonido (puede que sea un instrumento).", "That plugin is not an audio effect (it may be an instrument)."),
        "format" => Idioma.T("Ese plugin no admite este formato de sonido.", "That plugin does not support this audio format."),
        "window" => Idioma.T("No se pudo mostrar la ventana del plugin.", "The plugin window could not be shown."),
        "timeout" => Idioma.T("El plugin tardó demasiado y se canceló.", "The plugin took too long and was cancelled."),
        _ => Idioma.T("El plugin falló. El editor y tus videos están bien.", "The plugin failed. The editor and your videos are fine."),
    }, error);

    private async Task<object> VstParamsAsync(JsonElement request)
    {
        var slot = await VstSlotAsync(request.GetProperty("slot"));
        try
        {
            return await VstHost.ParamsAsync(slot, closing.Token);
        }
        catch (VstException e)
        {
            throw VstProblem(e);
        }
    }

    private async Task<object> VstEditAsync(JsonElement request)
    {
        var slot = await VstSlotAsync(request.GetProperty("slot"));
        try
        {
            var edited = await VstHost.EditAsync(slot, closing.Token);
            return new { window = edited.Window, changed = edited.Changed, state = edited.State };
        }
        catch (VstException e)
        {
            throw VstProblem(e);
        }
    }

    private async Task<object> VstApplyAsync(JsonElement request)
    {
        var item = library[request.GetProperty("media").GetString()!];
        var chain = new List<VstSlot>();
        foreach (var slot in request.GetProperty("chain").EnumerateArray().Take(8)) chain.Add(await VstSlotAsync(slot));
        if (chain.Count == 0) throw new InvalidOperationException(Idioma.T("Añade primero un plugin.", "Add a plugin first."));
        var video = !item.Summary.IsAudioOnly;
        var extension = !video ? ".m4a" : item.Summary.IsMp4 ? Path.GetExtension(item.Path).ToLowerInvariant() : ".mkv";
        var path = Generated(item.Path, "vst", extension);
        try
        {
            await Task.Run(() => VstHost.ProcessAsync(chain, item.Path, path, video, closing.Token));
        }
        catch (VstException e)
        {
            throw VstProblem(e);
        }
        return (await library.ImportAsync(path)).ToMessage();
    }
}
