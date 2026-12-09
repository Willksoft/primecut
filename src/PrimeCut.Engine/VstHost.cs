using System.Diagnostics;
using System.Globalization;
using System.Text;
using System.Text.Json;

namespace PrimeCut.Engine;

/// <summary>Un efecto de sonido que trae un archivo .vst3.</summary>
public sealed record VstEffect(string Path, string Id, string Name, string Vendor, string Category);

/// <summary>Un eslabón de la cadena: qué plugin y cómo está puesto (estado propio y ajustes sueltos, de 0 a 1).</summary>
public sealed record VstSlot(string Path, string Id, string? State, IReadOnlyDictionary<uint, double> Params);

/// <summary>Lo que quedó al cerrar la ventana de un plugin.</summary>
public sealed record VstEdited(bool Window, IReadOnlyDictionary<string, double> Changed, string? State);

/// <summary>Algo que el anfitrión no pudo hacer: <see cref="Code"/> dice qué (load, class, effect, format…).</summary>
public sealed class VstException(string code) : Exception("VST: " + code)
{
    public string Code { get; } = code;
}

/// <summary>
/// Plugins VST3, a través de un programa aparte (primecut-vst.exe, ver src/PrimeCut.Vst): un plugin que se
/// cuelga o revienta se lleva por delante ese proceso, no el editor.
/// </summary>
public static class VstHost
{
    private const int Rate = 48000;

    public static string? Exe
    {
        get
        {
            if (!OperatingSystem.IsWindows()) return null;
            var path = Environment.GetEnvironmentVariable("PRIMECUT_VST_HOST") is { Length: > 0 } given
                ? given
                : Path.Combine(AppContext.BaseDirectory, "vst", "primecut-vst.exe");
            return File.Exists(path) ? path : null;
        }
    }

    /// <summary>Donde los instaladores dejan los plugins en Windows.</summary>
    public static IReadOnlyList<string> StandardFolders { get; } =
    [
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonProgramFiles), "VST3"),
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Common", "VST3"),
    ];

    /// <summary>Los .vst3 de una carpeta: archivos sueltos o carpetas con ese nombre (no se entra en ellas).</summary>
    public static IEnumerable<string> Files(string folder, int depth = 0)
    {
        if (depth > 4 || !Directory.Exists(folder)) yield break;
        string[] entries;
        try
        {
            entries = Directory.GetFileSystemEntries(folder);
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            yield break; // una carpeta que no se puede leer no impide ver las demás
        }
        foreach (var entry in entries)
        {
            if (entry.EndsWith(".vst3", StringComparison.OrdinalIgnoreCase)) yield return entry;
            else if (Directory.Exists(entry))
                foreach (var inner in Files(entry, depth + 1)) yield return inner;
        }
    }

    public static async Task<List<VstEffect>> ScanAsync(string file, CancellationToken ct = default)
    {
        var json = await RunAsync(["scan", file], TimeSpan.FromSeconds(30), ct);
        var found = new List<VstEffect>();
        foreach (var effect in json.EnumerateArray())
        {
            found.Add(new VstEffect(file, effect.GetProperty("id").GetString()!, effect.GetProperty("name").GetString()!,
                effect.GetProperty("vendor").GetString()!, effect.GetProperty("category").GetString()!));
        }
        return found;
    }

    /// <summary>Los ajustes que ofrece el plugin, con lo que valen ahora.</summary>
    public static Task<JsonElement> ParamsAsync(VstSlot slot, CancellationToken ct = default) =>
        InFolderAsync(folder => RunAsync(["params", WriteJob(folder, [slot])], TimeSpan.FromSeconds(60), ct));

    /// <summary>Abre la ventana del propio plugin y espera a que se cierre.</summary>
    public static Task<VstEdited> EditAsync(VstSlot slot, CancellationToken ct = default) =>
        InFolderAsync(async folder =>
        {
            var state = Path.Combine(folder, "nuevo.estado");
            var json = await RunAsync(["edit", WriteJob(folder, [slot]), state], Timeout.InfiniteTimeSpan, ct);
            var window = json.GetProperty("window").GetBoolean();
            var changed = new Dictionary<string, double>();
            if (window)
                foreach (var param in json.GetProperty("changed").EnumerateObject()) changed[param.Name] = param.Value.GetDouble();
            return new VstEdited(window, changed, window && File.Exists(state) ? Convert.ToBase64String(File.ReadAllBytes(state)) : null);
        });

    /// <summary>
    /// Copia del video o del audio con la cadena de plugins puesta en el sonido. La imagen no se toca.
    /// </summary>
    public static Task ProcessAsync(IReadOnlyList<VstSlot> chain, string source, string output, bool video, CancellationToken ct = default) =>
        InFolderAsync(async folder =>
        {
            var dry = Path.Combine(folder, "entrada.f32");
            var wet = Path.Combine(folder, "salida.f32");
            string[] raw = ["-f", "f32le", "-ar", Rate.ToString(CultureInfo.InvariantCulture), "-ac", "2"];
            // Si el sonido del archivo empieza tarde, se rellena: así sigue cuadrando con la imagen.
            var filter = "aresample=async=1:first_pts=0";
            // Un sonido mono se copia igual a los dos lados: al pasarlo a estéreo, FFmpeg por su cuenta le quita 3 dB.
            var channels = await FFmpeg.ProbeAsync(
                ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=channels", "-of", "csv=p=0", source], ct);
            if (channels.Trim() == "1") filter += ",pan=stereo|c0=c0|c1=c0";
            await FFmpeg.RunBackgroundAsync(["-i", source, "-map", "0:a:0", "-vn", "-af", filter, .. raw, dry], ct: ct);
            await RunAsync(["process", WriteJob(folder, chain), dry, wet, Rate.ToString(CultureInfo.InvariantCulture)], TimeSpan.FromHours(2), ct);
            string[] picture = video ? ["-map", "0:v:0", "-c:v", "copy"] : [];
            await FFmpeg.RunBackgroundAsync(
                ["-i", source, .. raw, "-i", wet, .. picture, "-map", "1:a:0", "-c:a", "aac", "-b:a", "256k", output], ct: ct);
            return true;
        });

    private static async Task<T> InFolderAsync<T>(Func<string, Task<T>> work)
    {
        var folder = Path.Combine(Path.GetTempPath(), "primecut-vst-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(folder);
        try
        {
            return await work(folder);
        }
        finally
        {
            try
            {
                Directory.Delete(folder, recursive: true);
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException)
            {
                // Se queda en la carpeta temporal de Windows; no estorba a nada.
            }
        }
    }

    private static string WriteJob(string folder, IReadOnlyList<VstSlot> chain)
    {
        var job = new StringBuilder();
        for (var i = 0; i < chain.Count; i++)
        {
            var slot = chain[i];
            job.Append("plugin ").Append(slot.Path).Append('\n').Append("class ").Append(slot.Id).Append('\n');
            if (slot.State is { Length: > 0 })
            {
                var state = Path.Combine(folder, $"{i}.estado");
                File.WriteAllBytes(state, Convert.FromBase64String(slot.State));
                job.Append("state ").Append(state).Append('\n');
            }
            foreach (var (id, value) in slot.Params)
                job.Append("param ").Append(id).Append(' ').Append(value.ToString("R", CultureInfo.InvariantCulture)).Append('\n');
        }
        var path = Path.Combine(folder, "trabajo.txt");
        File.WriteAllText(path, job.ToString(), new UTF8Encoding(false));
        return path;
    }

    /// <summary>Ejecuta el anfitrión y devuelve lo que contesta tras «@@OK».</summary>
    private static async Task<JsonElement> RunAsync(string[] arguments, TimeSpan limit, CancellationToken ct)
    {
        var start = new ProcessStartInfo(Exe ?? throw new VstException("missing"))
        {
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            StandardOutputEncoding = Encoding.UTF8,
        };
        foreach (var argument in arguments) start.ArgumentList.Add(argument);
        using var process = Process.Start(start) ?? throw new VstException("missing");
        using var timer = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timer.CancelAfter(limit);
        var output = process.StandardOutput.ReadToEndAsync(timer.Token);
        var errors = process.StandardError.ReadToEndAsync(timer.Token);
        try
        {
            await process.WaitForExitAsync(timer.Token);
            var text = await output;
            await errors;
            foreach (var line in text.Split('\n').Reverse())
            {
                if (line.StartsWith("@@OK ", StringComparison.Ordinal))
                {
                    using var document = JsonDocument.Parse(line[5..]);
                    return document.RootElement.Clone();
                }
                if (line.StartsWith("@@ERR ", StringComparison.Ordinal)) throw new VstException(line[6..].Trim());
            }
            // Se cerró sin contestar: el plugin lo tumbó.
            throw new VstException("crash");
        }
        catch (OperationCanceledException)
        {
            try
            {
                process.Kill(entireProcessTree: true);
            }
            catch (InvalidOperationException)
            {
                // Ya había terminado.
            }
            ct.ThrowIfCancellationRequested();
            throw new VstException("timeout");
        }
    }
}
