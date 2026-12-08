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
        if (OperatingSystem.IsMacOS()) return await MacVoicesAsync(ct);
        if (OperatingSystem.IsLinux()) return await LinuxVoicesAsync(ct);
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
            if (OperatingSystem.IsMacOS())
            {
                // «say» de macOS: unas 175 palabras por minuto en el término medio.
                var words = 175 + Math.Clamp(rate, -10, 10) * 15;
                await RunMacAsync(["-v", voice, "-r", words.ToString(), "-f", source, "-o", output, "--file-format=WAVE", "--data-format=LEI16@22050"], ct);
            }
            else if (OperatingSystem.IsLinux())
            {
                // espeak-ng: también unas 175 palabras por minuto en el término medio.
                var words = 175 + Math.Clamp(rate, -10, 10) * 15;
                await RunToolAsync("espeak-ng", ["-v", voice, "-s", words.ToString(), "-f", source, "-w", output], "la voz de Linux (instala espeak-ng)", ct);
            }
            else await RunAsync(Speak, new()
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
        if (!File.Exists(output)) throw new InvalidOperationException("El sistema no pudo crear la voz.");
    }

    /// <summary>Las voces de macOS («say -v ?»): «Mónica   es_ES    # Hola, me llamo Mónica.»</summary>
    private static async Task<List<Voice>> MacVoicesAsync(CancellationToken ct)
    {
        var text = await RunMacAsync(["-v", "?"], ct);
        return text.Split('\n', StringSplitOptions.RemoveEmptyEntries)
            .Select(line => System.Text.RegularExpressions.Regex.Match(line, @"^(.+?)\s+([a-z]{2,3}_[A-Za-z0-9]{2,4})\s+#"))
            .Where(m => m.Success)
            .Select(m => new Voice(m.Groups[1].Value.Trim(), m.Groups[2].Value.Replace('_', '-')))
            .ToList();
    }

    /// <summary>Las voces de Linux («espeak-ng --voices»: «Pty Language Age/Gender VoiceName File …»); se elige por el idioma.</summary>
    private static async Task<List<Voice>> LinuxVoicesAsync(CancellationToken ct)
    {
        var text = await RunToolAsync("espeak-ng", ["--voices"], "la voz de Linux (instala espeak-ng)", ct);
        return text.Split('\n', StringSplitOptions.RemoveEmptyEntries)
            .Skip(1)
            .Select(line => line.Split(' ', StringSplitOptions.RemoveEmptyEntries))
            .Where(parts => parts.Length >= 4)
            .Select(parts => new Voice(parts[1], parts[1]))
            .DistinctBy(v => v.Name)
            .ToList();
    }

    private static Task<string> RunMacAsync(string[] arguments, CancellationToken ct) => RunToolAsync("say", arguments, "la voz de macOS", ct);

    private static async Task<string> RunToolAsync(string program, string[] arguments, string what, CancellationToken ct)
    {
        var info = new ProcessStartInfo(program) { RedirectStandardOutput = true, RedirectStandardError = true, UseShellExecute = false, StandardOutputEncoding = Encoding.UTF8 };
        foreach (var argument in arguments) info.ArgumentList.Add(argument);
        using var process = Process.Start(info) ?? throw new InvalidOperationException($"No se pudo iniciar {what}.");
        var output = process.StandardOutput.ReadToEndAsync(ct);
        var errors = process.StandardError.ReadToEndAsync(ct);
        await process.WaitForExitAsync(ct);
        if (process.ExitCode != 0)
            throw new InvalidOperationException($"Falló {what}: {(await errors).Split('\n').FirstOrDefault()?.Trim()}");
        return await output;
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
