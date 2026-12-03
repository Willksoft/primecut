using System.Diagnostics;
using System.IO;
using System.Text;

namespace PrimeCut.App;

/// <summary>
/// Texto a voz con las voces de Windows (System.Speech), a través del PowerShell que trae el
/// sistema. El texto, la voz y el destino viajan en variables de entorno: nunca en la orden.
/// </summary>
internal static class Narrator
{
    public sealed record Voice(string Name, string Language);

    private const string List =
        "Add-Type -AssemblyName System.Speech; [Console]::OutputEncoding=[Text.Encoding]::UTF8; " +
        "(New-Object System.Speech.Synthesis.SpeechSynthesizer).GetInstalledVoices() | Where-Object Enabled | " +
        "ForEach-Object { $_.VoiceInfo.Name + '|' + $_.VoiceInfo.Culture.Name }";

    private const string Speak =
        "Add-Type -AssemblyName System.Speech; $ErrorActionPreference='Stop'; " +
        "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.SelectVoice($env:PC_VOICE); $s.Rate = [int]$env:PC_RATE; " +
        "$s.SetOutputToWaveFile($env:PC_OUT); $s.Speak([IO.File]::ReadAllText($env:PC_TEXT, [Text.Encoding]::UTF8)); $s.Dispose()";

    public static async Task<List<Voice>> VoicesAsync(CancellationToken ct)
    {
        var text = await RunAsync(List, [], ct);
        return text.Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(line => line.Split('|'))
            .Where(parts => parts.Length == 2)
            .Select(parts => new Voice(parts[0], parts[1]))
            .ToList();
    }

    public static async Task SpeakAsync(string text, string voice, int rate, string output, CancellationToken ct)
    {
        var source = Path.GetTempFileName();
        try
        {
            await File.WriteAllTextAsync(source, text, new UTF8Encoding(false), ct);
            await RunAsync(Speak, new()
            {
                ["PC_VOICE"] = voice,
                ["PC_RATE"] = Math.Clamp(rate, -10, 10).ToString(),
                ["PC_OUT"] = output,
                ["PC_TEXT"] = source,
            }, ct);
        }
        finally
        {
            File.Delete(source);
        }
        if (!File.Exists(output)) throw new InvalidOperationException("Windows no pudo crear la voz.");
    }

    private static async Task<string> RunAsync(string script, Dictionary<string, string> values, CancellationToken ct)
    {
        var info = new ProcessStartInfo(Path.Combine(Environment.SystemDirectory, "WindowsPowerShell", "v1.0", "powershell.exe"))
        {
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true,
            StandardOutputEncoding = Encoding.UTF8,
        };
        foreach (var arg in (string[])["-NoProfile", "-NonInteractive", "-Command", script]) info.ArgumentList.Add(arg);
        foreach (var (key, value) in values) info.Environment[key] = value;
        using var process = Process.Start(info) ?? throw new InvalidOperationException("No se pudo iniciar la voz de Windows.");
        using var stop = ct.Register(() =>
        {
            try
            {
                process.Kill(entireProcessTree: true);
            }
            catch (InvalidOperationException)
            {
            }
        });
        var output = process.StandardOutput.ReadToEndAsync(ct);
        var errors = process.StandardError.ReadToEndAsync(ct);
        await process.WaitForExitAsync(ct);
        if (process.ExitCode != 0)
            throw new InvalidOperationException($"La voz de Windows falló: {(await errors).Split('\n').FirstOrDefault()?.Trim()}");
        return await output;
    }
}
