using System.Diagnostics;
using System.Globalization;
using System.Text;

namespace Corte.Engine;

/// <summary>Lanza ffmpeg/ffprobe como procesos externos.</summary>
public static class FFmpeg
{
    public static string Ffmpeg { get; set; } = "ffmpeg";
    public static string Ffprobe { get; set; } = "ffprobe";

    public static string Seconds(double value) => value.ToString("0.000000", CultureInfo.InvariantCulture);

    public static Task<string> RunAsync(IEnumerable<string> args, CancellationToken ct = default) =>
        ExecuteAsync(Ffmpeg, ["-hide_banner", "-nostdin", "-loglevel", "error", "-y", .. args], ct);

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
        if (process.ExitCode != 0)
            throw new FFmpegException($"{Path.GetFileName(exe)} terminó con código {process.ExitCode}: {errors.Trim()}");
        return await stdout;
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
