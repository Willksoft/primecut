using System.Diagnostics;
using System.IO;
using System.Net.Http;
using System.Security.Cryptography;

namespace PrimeCut.App;

/// <summary>
/// Node es lo que mueve la conexión con la IA. Si el equipo ya tiene uno que valga, se usa ese; si
/// no, se descarga el oficial la primera vez que algo lo necesita: queda dentro de Prime Cut Pro, sin
/// instalar nada en el sistema, y solo se acepta si su huella es la publicada por Node.
/// </summary>
internal static class NodeRuntime
{
    public const string Version = "v24.17.0";
    public const int Megabytes = 92;
    private const int Needed = 24;
    private const string Dist = "https://nodejs.org/dist/v24.17.0/";

    /// <summary>
    /// El Node oficial de este sistema y su huella, de https://nodejs.org/dist/v24.17.0/SHASUMS256.txt. En Windows es
    /// el node.exe suelto; en Mac y Linux, el paquete .tar.gz, del que solo se saca bin/node.
    /// </summary>
    private static (string Url, string Sha256, bool Packed) Official()
    {
        var arm = System.Runtime.InteropServices.RuntimeInformation.OSArchitecture == System.Runtime.InteropServices.Architecture.Arm64;
        if (OperatingSystem.IsWindows())
            return (Dist + "win-x64/node.exe", "c6335d08331c23d68b9f2b18adb102002d76ef150b47248e954c507e0d033664", false);
        if (OperatingSystem.IsMacOS())
            return arm
                ? (Dist + "node-v24.17.0-darwin-arm64.tar.gz", "4fc3266a3702eebc39cc37661cf4eeceeade307e242ab64e4d7ce7949197e11f", true)
                : (Dist + "node-v24.17.0-darwin-x64.tar.gz", "80da552fe037290cb130e9dea590f5eeeb7aa450636f0c89ab41415511c1ec27", true);
        if (OperatingSystem.IsLinux())
            return arm
                ? (Dist + "node-v24.17.0-linux-arm64.tar.gz", "faa0d59ba7fe7045c950ed09b190578fb8eee73e4358686d38fcc99ca58c1480", true)
                : (Dist + "node-v24.17.0-linux-x64.tar.gz", "e0472427aa791ad80bdc426ff7cc73cdd28ed0f616d1ff9689a23a7f47f1265f", true);
        throw new IOException("En este sistema no se puede descargar Node: instala Node 24 y vuelve a intentarlo.");
    }

    /// <summary>La autoprueba usa su propia carpeta y copia de un archivo en vez de descargar.</summary>
    public static string? TestFolder { get; set; }

    public static string? TestSource { get; set; }

    private static string Own => Path.Combine(
        TestFolder ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Prime Cut Pro", "node"),
        SystemShell.Program("node"));

    /// <summary>
    /// El de la carpeta de la aplicación instalada: lo traían las versiones hasta la 1.9 y ahí se descarga ahora, porque es
    /// donde lo buscan los programas de IA ya conectados y la extensión de Claude.
    /// </summary>
    private static string Included => Path.Combine(AppContext.BaseDirectory, "node", SystemShell.Program("node"));

    /// <summary>Donde se guarda lo descargado: con la aplicación si la puso el instalador; si no (Store, Mac, código), en la del usuario.</summary>
    private static string Destination =>
        TestFolder is null && File.Exists(Path.Combine(AppContext.BaseDirectory, "unins000.exe")) ? Included : Own;

    /// <summary>Por dónde va la descarga, de 0 a 1.</summary>
    public static event Action<double>? Preparing;

    private static readonly SemaphoreSlim turn = new(1, 1);

    public sealed record Found(string path, string version, bool included);

    /// <summary>El de la carpeta de la aplicación y, si no, el descargado y, si no, el del PATH; null si ninguno es lo bastante nuevo.</summary>
    public static async Task<Found?> FindAsync()
    {
        var candidates = new List<string> { Included, Own };
        // En la autoprueba el equipo cuenta como si no tuviera Node: así se prueba la descarga.
        if (TestFolder is null)
            candidates.AddRange((Environment.GetEnvironmentVariable("PATH") ?? "")
                .Split(Path.PathSeparator, StringSplitOptions.RemoveEmptyEntries)
                .Select(folder => Path.Combine(folder.Trim('"'), SystemShell.Program("node"))));
        // En Mac, el de Homebrew aunque la aplicación no herede el PATH de la terminal.
        if (OperatingSystem.IsMacOS()) candidates.AddRange(["/opt/homebrew/bin/node", "/usr/local/bin/node"]);
        // En Linux, el del sistema o el de nvm/fnm si la aplicación no hereda el PATH.
        if (OperatingSystem.IsLinux()) candidates.AddRange(["/usr/bin/node", "/usr/local/bin/node"]);
        foreach (var path in candidates.Where(File.Exists))
        {
            // Recién instalado, el antivirus lo revisa entero la primera vez: en un equipo lento son muchos segundos.
            var (code, output, _) = await RunAsync(path, ["--version"], null, TimeSpan.FromSeconds(45));
            var version = output.Trim();
            if (code == 0 && version.StartsWith('v') && int.TryParse(version[1..].Split('.')[0], out var major) && major >= Needed)
                return new Found(path, version, path == Included);
        }
        return null;
    }

    /// <summary>El Node que haya o, si falta, el oficial recién descargado. Dos a la vez lo descargan una sola vez.</summary>
    public static async Task<Found> EnsureAsync(CancellationToken ct = default)
    {
        if (await FindAsync() is { } ready) return ready;
        await turn.WaitAsync(ct);
        try
        {
            if (await FindAsync() is { } meanwhile) return meanwhile;
            Preparing?.Invoke(0);
            try
            {
                await DownloadAsync(ct);
            }
            finally
            {
                Preparing?.Invoke(1);
            }
            return await FindAsync() ?? throw new IOException("No se pudo preparar Node en este equipo.");
        }
        finally
        {
            turn.Release();
        }
    }

    /// <summary>Para quien lo busca en la carpeta de la aplicación, sin mirar el del equipo. Devuelve el código de salida.</summary>
    public static async Task<int> PrepareAsync()
    {
        if (File.Exists(Destination)) return 0;
        try
        {
            await DownloadAsync(CancellationToken.None);
            return 0;
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            Registro.Escribir("ia", e.Message);
            return 1;
        }
    }

    /// <summary>Tres intentos si se corta la conexión, y la carpeta de la persona si en la del programa no se puede escribir.</summary>
    private static async Task DownloadAsync(CancellationToken ct)
    {
        var target = Destination;
        for (var attempt = 1; ; attempt++)
        {
            try
            {
                await DownloadToAsync(target, ct);
                return;
            }
            catch (UnauthorizedAccessException) when (target != Own)
            {
                target = Own;
            }
            catch (ConnectionLostException) when (attempt < 3)
            {
                await Task.Delay(TimeSpan.FromSeconds(2 * attempt), ct);
            }
        }
    }

    private sealed class ConnectionLostException() : IOException("No se pudo descargar Node. Revisa la conexión y vuelve a intentarlo.");

    private static async Task DownloadToAsync(string target, CancellationToken ct)
    {
        var (url, sha256, packed) = Official();
        Directory.CreateDirectory(Path.GetDirectoryName(target)!);
        var part = target + ".part";
        var unpacked = target + ".nuevo";
        try
        {
            // Una prueba nunca descarga de verdad: o le dan el archivo o falla.
            if (TestFolder is not null && TestSource is null) throw new IOException("La prueba no descarga de internet.");
            if (TestSource is { } local) File.Copy(local, part, overwrite: true);
            else
            {
                using var client = new HttpClient { Timeout = Timeout.InfiniteTimeSpan };
                using var response = await client.GetAsync(url, HttpCompletionOption.ResponseHeadersRead, ct);
                response.EnsureSuccessStatusCode();
                await using var output = File.Create(part);
                await using var input = await response.Content.ReadAsStreamAsync(ct);
                await ReceiveAsync(input, output, response.Content.Headers.ContentLength ?? Megabytes * 1024L * 1024, ct);
            }
            await using (var downloaded = File.OpenRead(part))
            {
                var hash = Convert.ToHexString(await SHA256.HashDataAsync(downloaded, ct));
                if (!hash.Equals(sha256, StringComparison.OrdinalIgnoreCase))
                    throw new IOException("Lo descargado no es el Node oficial (la huella no coincide). No se ha guardado.");
            }
            if (packed)
            {
                await ExtractNodeAsync(part, unpacked, ct);
                File.Move(unpacked, target, overwrite: true);
            }
            else File.Move(part, target, overwrite: true);
        }
        catch (Exception e) when (e is HttpRequestException or TimeoutException or HttpIOException)
        {
            throw new ConnectionLostException();
        }
        finally
        {
            if (File.Exists(part)) File.Delete(part);
            if (File.Exists(unpacked)) File.Delete(unpacked);
        }
    }

    /// <summary>Guarda lo que va llegando y dice por dónde va. Un minuto sin recibir nada es que la conexión se perdió.</summary>
    private static async Task ReceiveAsync(Stream input, Stream output, long total, CancellationToken ct)
    {
        var buffer = new byte[128 * 1024];
        long received = 0;
        var said = 0;
        while (true)
        {
            using var patience = CancellationTokenSource.CreateLinkedTokenSource(ct);
            patience.CancelAfter(TimeSpan.FromMinutes(1));
            int read;
            try
            {
                read = await input.ReadAsync(buffer, patience.Token);
            }
            catch (IOException)
            {
                // Se cortó a mitad: el mensaje del sistema no le dice nada a nadie.
                throw new ConnectionLostException();
            }
            catch (OperationCanceledException) when (!ct.IsCancellationRequested)
            {
                throw new TimeoutException();
            }
            if (read == 0) return;
            await output.WriteAsync(buffer.AsMemory(0, read), ct);
            received += read;
            var percent = (int)Math.Min(99, received * 100 / total);
            if (percent < said + 5) continue;
            said = percent;
            Preparing?.Invoke(percent / 100.0);
        }
    }

    /// <summary>Saca bin/node del paquete .tar.gz oficial y lo deja ejecutable.</summary>
    private static async Task ExtractNodeAsync(string package, string destination, CancellationToken ct)
    {
        await using var file = File.OpenRead(package);
        await using var gzip = new System.IO.Compression.GZipStream(file, System.IO.Compression.CompressionMode.Decompress);
        await using var tar = new System.Formats.Tar.TarReader(gzip);
        while (await tar.GetNextEntryAsync(cancellationToken: ct) is { } entry)
        {
            var parts = entry.Name.Split('/', StringSplitOptions.RemoveEmptyEntries);
            if (entry.EntryType is not (System.Formats.Tar.TarEntryType.RegularFile or System.Formats.Tar.TarEntryType.V7RegularFile)
                || parts.Length != 3 || parts[1] != "bin" || parts[2] != "node")
                continue;
            await entry.ExtractToFileAsync(destination, overwrite: true, ct);
            if (!OperatingSystem.IsWindows())
                File.SetUnixFileMode(destination,
                    UnixFileMode.UserRead | UnixFileMode.UserWrite | UnixFileMode.UserExecute |
                    UnixFileMode.GroupRead | UnixFileMode.GroupExecute | UnixFileMode.OtherRead | UnixFileMode.OtherExecute);
            return;
        }
        throw new IOException("El paquete de Node no trae bin/node. No se ha guardado.");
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
