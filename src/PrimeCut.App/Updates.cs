using System.Diagnostics;
using System.IO;
using System.Net.Http;

namespace PrimeCut.App;

/// <summary>
/// Buscar versiones nuevas. Se lee <c>version.json</c> de la web; la interfaz decide si lo que llega es más nuevo (ver ui/src/model/updates.ts).
/// La copia de la Microsoft Store no pregunta: la actualiza la propia Store.
/// </summary>
internal static class Updates
{
    /// <summary>La web y, por si el dominio falla, su dirección de Vercel.</summary>
    private static readonly string[] Feeds = ["https://primecutpro.app/version.json", "https://primecutpro.vercel.app/version.json"];

    /// <summary>Solo se abren enlaces https de estos sitios: los de descarga de Prime Cut Pro.</summary>
    private static readonly string[] Hosts = ["primecutpro.app", "primecutpro.vercel.app", "github.com", "objects.githubusercontent.com"];

    private static readonly HttpClient Http = CreateClient();

    private static HttpClient CreateClient()
    {
        var client = new HttpClient { Timeout = TimeSpan.FromSeconds(12) };
        client.DefaultRequestHeaders.UserAgent.ParseAdd($"PrimeCutPro/{Current}");
        return client;
    }

    /// <summary>La versión instalada, como «1.5.0».</summary>
    public static string Current
    {
        get
        {
            var v = typeof(Updates).Assembly.GetName().Version ?? new Version(0, 0, 0);
            return $"{v.Major}.{v.Minor}.{Math.Max(v.Build, 0)}";
        }
    }

    /// <summary>
    /// Lo instalado y el texto de la web (o por qué no se pudo leer). <c>PRIMECUT_UPDATES_URL</c> cambia la dirección
    /// para probar con otra web.
    /// </summary>
    public static async Task<object> CheckAsync()
    {
        if (OpenWith.Packaged) return new { current = Current, store = true, text = (string?)null, problem = (string?)null };
        string[] feeds = Environment.GetEnvironmentVariable("PRIMECUT_UPDATES_URL") is { Length: > 0 } other ? [other] : Feeds;
        string? problem = null;
        foreach (var feed in feeds)
        {
            try
            {
                var text = await Http.GetStringAsync($"{feed}?v={Uri.EscapeDataString(Current)}");
                return new { current = Current, store = false, text = (string?)text, problem = (string?)null };
            }
            catch (Exception e) when (e is HttpRequestException or TaskCanceledException or UriFormatException)
            {
                // Sin internet o la web caída: la interfaz solo lo dice si la búsqueda la pidió la persona.
                problem ??= e.Message;
            }
        }
        return new { current = Current, store = false, text = (string?)null, problem };
    }

    /// <summary>Abre en el navegador el enlace de descarga, si es https y de un sitio de Prime Cut Pro.</summary>
    public static void Open(string url) => Process.Start(new ProcessStartInfo(Checked(url).AbsoluteUri) { UseShellExecute = true });

    private static Uri Checked(string url)
    {
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || !Trusted(uri)) throw new InvalidOperationException("Ese enlace no es de Prime Cut Pro.");
        return uri;
    }

    /// <summary>GitHub entrega los instaladores desde otro sitio suyo: también vale al final de las redirecciones.</summary>
    private static bool Trusted(Uri uri) =>
        uri.Scheme == Uri.UriSchemeHttps
        && (Hosts.Any(h => uri.Host.Equals(h, StringComparison.OrdinalIgnoreCase))
            || uri.Host.Equals("release-assets.githubusercontent.com", StringComparison.OrdinalIgnoreCase));

    /// <summary>
    /// La carpeta donde la dejó el instalador, si esta copia es esa (la clave de «Aplicaciones instaladas» apunta aquí).
    /// Una copia compilada, de prueba o de la Store no se actualiza sola: para ellas sigue el enlace de descarga.
    /// </summary>
    public static string? InstalledFolder()
    {
        // La de la Store y la de Mac no se instalan solas: siguen el enlace de descarga.
        if (OpenWith.Packaged || !OperatingSystem.IsWindows()) return null;
        static string Plain(string path) => Path.GetFullPath(path).TrimEnd('\\');
        // «_is1» es la de Inno Setup; la otra, la del instalador de las versiones 1.9.0 y anteriores.
        foreach (var name in new[] { "PrimeCutPro_is1", "PrimeCutPro" })
        {
            using var key = Microsoft.Win32.Registry.CurrentUser.OpenSubKey($@"Software\Microsoft\Windows\CurrentVersion\Uninstall\{name}");
            if (key?.GetValue("InstallLocation") is not string folder || folder.Length == 0) continue;
            if (Plain(folder).Equals(Plain(AppContext.BaseDirectory), StringComparison.OrdinalIgnoreCase)) return Plain(folder);
        }
        return null;
    }

    private static string UpdateFolder => Path.Combine(Path.GetTempPath(), "PrimeCutPro-actualizacion");

    /// <summary>Si existe, al terminar de instalar se vuelve a abrir la aplicación (lo pidió la persona con «Reiniciar»).</summary>
    private static string ReopenMark => Path.Combine(UpdateFolder, "reabrir");

    /// <summary>
    /// Baja el instalador de la versión nueva y deja un ayudante esperando a que la aplicación se cierre para
    /// instalarla en silencio, en la misma carpeta (los proyectos no se tocan).
    /// Devuelve false si esta copia no salió del instalador: entonces hay que descargarla a mano.
    /// </summary>
    public static async Task<bool> PrepareAsync(string url, CancellationToken cancel)
    {
        var target = InstalledFolder();
        if (target is null) return false;
        var uri = Checked(url);
        var folder = UpdateFolder;
        if (Directory.Exists(folder)) Directory.Delete(folder, true);
        Directory.CreateDirectory(folder);
        var setup = Path.Combine(folder, "PrimeCutPro-Setup.exe");

        using (var client = new HttpClient { Timeout = Timeout.InfiniteTimeSpan })
        {
            client.DefaultRequestHeaders.UserAgent.ParseAdd($"PrimeCutPro/{Current}");
            using var response = await client.GetAsync(uri, HttpCompletionOption.ResponseHeadersRead, cancel);
            response.EnsureSuccessStatusCode();
            if (response.RequestMessage?.RequestUri is { } final && !Trusted(final))
                throw new InvalidOperationException("La descarga terminó en un sitio que no es de Prime Cut Pro.");
            await using var source = await response.Content.ReadAsStreamAsync(cancel);
            await using var file = File.Create(setup + ".part");
            await source.CopyToAsync(file, cancel);
        }
        File.Move(setup + ".part", setup, true);
        using (var head = File.OpenRead(setup))
        {
            if (head.Length < 1_000_000 || head.ReadByte() != 'M' || head.ReadByte() != 'Z')
                throw new InvalidOperationException("Lo descargado no es el instalador de Prime Cut Pro.");
        }

        // El ayudante espera a que se cierre esta ventana, instala y, si se pidió, la vuelve a abrir.
        static string Quote(string text) => "'" + text.Replace("'", "''") + "'";
        var where = $"/DIR=\"{target}\"";
        var helper = Path.Combine(folder, "actualizar.ps1");
        File.WriteAllText(helper, $$"""
            # Lo escribió Prime Cut Pro {{Current}}: instala la versión nueva cuando la aplicación se cierra.
            $ErrorActionPreference = 'Stop'
            try { Wait-Process -Id {{Environment.ProcessId}} -ErrorAction Stop } catch { <# ya estaba cerrada #> }
            $log = Join-Path {{Quote(folder)}} 'instalacion.txt'
            $run = Start-Process -FilePath {{Quote(setup)}} -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', {{Quote(where)}}, "/LOG=`"$log`"" -Wait -PassThru
            if ($run.ExitCode -ne 0) {
                # Si algo falla, el instalador deja la versión que había.
                Add-Type -AssemblyName System.Windows.Forms
                [System.Windows.Forms.MessageBox]::Show("No se pudo actualizar Prime Cut Pro (código $($run.ExitCode)). Sigues con la versión que tenías.`n`nDetalles: $log", 'Prime Cut Pro', 'OK', 'Error') | Out-Null
            }
            if (Test-Path -LiteralPath {{Quote(ReopenMark)}}) { Start-Process -FilePath (Join-Path {{Quote(target)}} 'Prime Cut Pro.exe') }
            """, new System.Text.UTF8Encoding(true));
        Process.Start(new ProcessStartInfo("powershell.exe")
        {
            UseShellExecute = false,
            CreateNoWindow = true,
            ArgumentList = { "-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-File", helper },
        });
        return true;
    }

    /// <summary>Al cerrar para actualizar, el ayudante vuelve a abrir la aplicación cuando termina.</summary>
    public static void ReopenAfterInstall()
    {
        if (Directory.Exists(UpdateFolder)) File.WriteAllText(ReopenMark, "");
    }
}
