using System.Diagnostics;
using System.Globalization;
using System.Text;

namespace PrimeCut.Engine;

/// <summary>Lanza ffmpeg/ffprobe como procesos externos.</summary>
public static class FFmpeg
{
    public static string Ffmpeg { get; set; } = "ffmpeg";
    public static string Ffprobe { get; set; } = "ffprobe";

    /// <summary>
    /// El whisper-cli que acompaña a las versiones de Mac y Linux (tools/whisper-cli.sh), para los FFmpeg sin el filtro whisper;
    /// null si no está.
    /// </summary>
    public static string? WhisperCli { get; set; } =
        Path.Combine(AppContext.BaseDirectory, "whisper-cli") is var beside && File.Exists(beside) ? beside : null;

    /// <summary>Con la variable PRIMECUT_TRACE (una ruta), cada llamada a ffmpeg deja una línea: milisegundos y qué hizo. Para medir exportaciones lentas.</summary>
    public static void Trace(string what, long milliseconds)
    {
        if (Environment.GetEnvironmentVariable("PRIMECUT_TRACE") is not { Length: > 0 } file) return;
        try
        {
            lock (TraceLock) File.AppendAllText(file, $"{DateTime.Now:HH:mm:ss.fff}	{milliseconds}	{what}{Environment.NewLine}");
        }
        catch (IOException)
        {
            // El registro es opcional: nunca debe romper una exportación.
        }
    }

    private static readonly object TraceLock = new();

    public static string Seconds(double value) => value.ToString("0.000000", CultureInfo.InvariantCulture);

    public static Task<string> RunAsync(IEnumerable<string> args, CancellationToken ct = default) =>
        ExecuteAsync(Ffmpeg, ["-hide_banner", "-nostdin", "-loglevel", "error", "-y", .. args], ct);

    private static (string Exe, HashSet<string> Names)? filters;

    /// <summary>
    /// Si el FFmpeg que se usa trae ese filtro: el de Windows que viaja con la aplicación los trae todos; al de Mac y a los de
    /// Linux les falta alguno (whisper, vid.stab, rubberband) y se hace de otra manera.
    /// </summary>
    public static async Task<bool> HasFilterAsync(string name, CancellationToken ct = default)
    {
        if (filters is not { } known || known.Exe != Ffmpeg)
        {
            var exe = Ffmpeg;
            var list = await ExecuteAsync(exe, ["-hide_banner", "-filters"], ct);
            known = (exe, [.. list.Split('\n').Select(line => line.Split(' ', StringSplitOptions.RemoveEmptyEntries)).Where(line => line.Length > 1).Select(line => line[1])]);
            filters = known;
        }
        return known.Names.Contains(name);
    }

    private static (string Exe, string Option)? filterFile;

    /// <summary>
    /// La opción para leer los filtros de un archivo: cambió de nombre en FFmpeg 7 y la de antes ya no está en el 8. Windows y
    /// Mac llevan uno nuevo; en Linux se usa el del sistema, que puede ser anterior (Ubuntu 24.04 trae el 6.1).
    /// </summary>
    public static async Task<string> FilterFileAsync(CancellationToken ct = default)
    {
        if (filterFile is { } known && known.Exe == Ffmpeg) return known.Option;
        var exe = Ffmpeg;
        var version = await ExecuteAsync(exe, ["-version"], ct);
        // Los compilados desde su repositorio dicen «N-12345-g…»: son nuevos.
        var number = System.Text.RegularExpressions.Regex.Match(version, @"^ffmpeg version n?(\d+)\.");
        var option = number.Success && int.Parse(number.Groups[1].Value, CultureInfo.InvariantCulture) < 7 ? "-filter_complex_script" : "-/filter_complex";
        filterFile = (exe, option);
        return option;
    }

    /// <summary>
    /// Trabajo de fondo: prioridad baja para no frenar la interfaz y avance según el tiempo ya escrito.
    /// </summary>
    public static async Task RunBackgroundAsync(
        IEnumerable<string> args, double seconds = 0, IProgress<double>? progress = null, CancellationToken ct = default)
    {
        void Line(string line)
        {
            if (seconds > 0 && line.StartsWith("out_time_us=") && long.TryParse(line[12..], out var done))
                progress?.Report(Math.Clamp(done / 1e6 / seconds, 0, 1));
        }
        await ExecuteAsync(Ffmpeg, ["-hide_banner", "-nostdin", "-loglevel", "error", "-y", "-progress", "pipe:1", .. args], ct, Line, true);
    }

    /// <summary>Pasa la voz a texto con <see cref="WhisperCli"/>, de fondo como los demás trabajos largos.</summary>
    internal static Task WhisperAsync(IEnumerable<string> args, CancellationToken ct) =>
        ExecuteAsync(WhisperCli!, [.. args], ct, _ => { }, true);

    public static Task<string> ProbeAsync(IEnumerable<string> args, CancellationToken ct = default) =>
        ExecuteAsync(Ffprobe, ["-v", "error", .. args], ct);

    private static async Task<string> ExecuteAsync(
        string exe, string[] args, CancellationToken ct, Action<string>? onLine = null, bool background = false)
    {
        var info = new ProcessStartInfo(exe)
        {
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true,
            StandardOutputEncoding = Encoding.UTF8,
            StandardErrorEncoding = Encoding.UTF8,
        };
        foreach (var arg in args) info.ArgumentList.Add(arg);

        ct.ThrowIfCancellationRequested();
        var watch = Stopwatch.StartNew();
        using var process = Process.Start(info) ?? throw new InvalidOperationException($"No se pudo iniciar {exe}");
        using var killOnCancel = ct.Register(() =>
        {
            try
            {
                process.Kill(entireProcessTree: true);
            }
            catch (InvalidOperationException)
            {
                // Ya había terminado.
            }
        });
        if (background) TrySetBackground(process);
        var stdout = onLine is null ? process.StandardOutput.ReadToEndAsync(ct) : ReadLinesAsync(process.StandardOutput, onLine, ct);
        var stderr = process.StandardError.ReadToEndAsync(ct);
        try
        {
            await process.WaitForExitAsync(ct);
        }
        catch (OperationCanceledException)
        {
            process.Kill(entireProcessTree: true);
            process.WaitForExit(); // hasta que suelte los archivos temporales
            throw;
        }

        var errors = await stderr;
        Trace($"{Path.GetFileName(exe)} {Describe(args)}", watch.ElapsedMilliseconds);
        if (process.ExitCode != 0)
            throw new FFmpegException($"{Path.GetFileName(exe)} terminó con código {process.ExitCode}: {errors.Trim()}");
        return await stdout;
    }

    /// <summary>Lo esencial de una llamada: entradas, cuadros y salida.</summary>
    public static string Describe(IEnumerable<string> args)
    {
        var list = args.ToList();
        var inputs = list.Count(a => a == "-i");
        var frames = list.IndexOf("-frames:v") is var f and >= 0 && f + 1 < list.Count ? list[f + 1] : "-";
        return $"entradas={inputs} cuadros={frames} salida={Path.GetFileName(list[^1])}";
    }

    private static async Task<string> ReadLinesAsync(StreamReader reader, Action<string> onLine, CancellationToken ct)
    {
        while (await reader.ReadLineAsync(ct) is { } line) onLine(line);
        return "";
    }

    private static void TrySetBackground(Process process)
    {
        try
        {
            process.PriorityClass = ProcessPriorityClass.BelowNormal;
        }
        catch (InvalidOperationException)
        {
            // Ya terminó.
        }
    }
}

public sealed class FFmpegException(string message) : Exception(message);
