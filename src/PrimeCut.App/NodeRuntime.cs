using System.Diagnostics;
using System.IO;
using System.Net.Http;
using System.Security.Cryptography;

namespace PrimeCut.App;

/// <summary>
/// Node es lo que mueve la conexión con la IA. Si el equipo ya tiene uno que valga, se usa ese; si
/// no, la persona puede pedir que se descargue el oficial: queda dentro de Prime Cut Pro, sin
/// instalar nada en el sistema, y solo se acepta si su huella es la publicada por Node.
/// </summary>
internal static class NodeRuntime
{
    public const string Version = "v24.17.0";
    public const int Megabytes = 92;
    private const int Needed = 24;
    private const string Url = "https://nodejs.org/dist/v24.17.0/win-x64/node.exe";
    /// <summary>De https://nodejs.org/dist/v24.17.0/SHASUMS256.txt (win-x64/node.exe).</summary>
    private const string Sha256 = "c6335d08331c23d68b9f2b18adb102002d76ef150b47248e954c507e0d033664";

    /// <summary>La autoprueba usa su propia carpeta y copia de un archivo en vez de descargar.</summary>
    public static string? TestFolder { get; set; }

    public static string? TestSource { get; set; }

    private static string Folder => TestFolder
        ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Prime Cut Pro", "node");

    private static string Own => Path.Combine(Folder, "node.exe");

    /// <summary>El que viaja con la aplicación instalada: nadie tiene que descargar ni actualizar nada.</summary>
    private static string Included => Path.Combine(AppContext.BaseDirectory, "node", "node.exe");

    public sealed record Found(string path, string version, bool included);

    /// <summary>El incluido y, si no, el descargado y, si no, el del PATH; null si ninguno es lo bastante nuevo.</summary>
    public static async Task<Found?> FindAsync()
    {
        var candidates = new List<string> { Included, Own };
        // En la autoprueba el equipo cuenta como si no tuviera Node: así se prueba la descarga.
        if (TestFolder is null)
            candidates.AddRange((Environment.GetEnvironmentVariable("PATH") ?? "")
                .Split(Path.PathSeparator, StringSplitOptions.RemoveEmptyEntries)
                .Select(folder => Path.Combine(folder.Trim('"'), "node.exe")));
        foreach (var path in candidates.Where(File.Exists))
        {
            var (code, output, _) = await RunAsync(path, ["--version"], null, TimeSpan.FromSeconds(15));
            var version = output.Trim();
            if (code == 0 && version.StartsWith('v') && int.TryParse(version[1..].Split('.')[0], out var major) && major >= Needed)
                return new Found(path, version, path == Included);
        }
        return null;
    }

    public static async Task DownloadAsync(CancellationToken ct)
    {
        Directory.CreateDirectory(Folder);
        var part = Own + ".part";
        try
        {
            // Una prueba nunca descarga de verdad: o le dan el archivo o falla.
            if (TestFolder is not null && TestSource is null) throw new IOException("La prueba no descarga de internet.");
            if (TestSource is { } local) File.Copy(local, part, overwrite: true);
            else
            {
                using var client = new HttpClient { Timeout = Timeout.InfiniteTimeSpan };
                using var response = await client.GetAsync(Url, HttpCompletionOption.ResponseHeadersRead, ct);
                response.EnsureSuccessStatusCode();
                await using var output = File.Create(part);
                await response.Content.CopyToAsync(output, ct);
            }
            await using (var downloaded = File.OpenRead(part))
            {
                var hash = Convert.ToHexString(await SHA256.HashDataAsync(downloaded, ct));
                if (!hash.Equals(Sha256, StringComparison.OrdinalIgnoreCase))
                    throw new IOException("Lo descargado no es el Node oficial (la huella no coincide). No se ha guardado.");
            }
            File.Move(part, Own, overwrite: true);
        }
        catch (HttpRequestException)
        {
            throw new IOException("No se pudo descargar Node. Revisa la conexión.");
        }
        finally
        {
            if (File.Exists(part)) File.Delete(part);
        }
    }

    /// <summary>Un programa sin ventana, con sus argumentos tal cual (sin pasar por la consola).</summary>
    public static async Task<(int Code, string Output, string Errors)> RunAsync(
        string program, IEnumerable<string> arguments, IReadOnlyDictionary<string, string>? environment, TimeSpan limit)
    {
        var start = new ProcessStartInfo(program)
        {
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            StandardOutputEncoding = System.Text.Encoding.UTF8,
            StandardErrorEncoding = System.Text.Encoding.UTF8,
        };
        foreach (var argument in arguments) start.ArgumentList.Add(argument);
        foreach (var (name, value) in environment ?? new Dictionary<string, string>()) start.Environment[name] = value;
        try
        {
            using var process = Process.Start(start)!;
            var output = process.StandardOutput.ReadToEndAsync();
            var errors = process.StandardError.ReadToEndAsync();
            using var patience = new CancellationTokenSource(limit);
            try
            {
                await process.WaitForExitAsync(patience.Token);
            }
            catch (OperationCanceledException)
            {
                process.Kill(entireProcessTree: true);
                return (-1, "", "Tardó demasiado.");
            }
            return (process.ExitCode, await output, await errors);
        }
        catch (System.ComponentModel.Win32Exception error)
        {
            return (-1, "", error.Message);
        }
    }
}
