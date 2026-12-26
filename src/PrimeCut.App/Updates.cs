using System.Diagnostics;
using System.IO;
using System.Net.Http;

namespace PrimeCut.App;

/// <summary>
/// Buscar versiones nuevas. Se lee <c>version.json</c> de la web; la interfaz decide si lo que llega es más nuevo (ver ui/src/model/updates.ts).
/// La copia de la Microsoft Store no pregunta: la actualiza la propia Store. Bajarla e instalarla está en UpdateInstall.cs.
/// </summary>
internal static partial class Updates
{
    /// <summary>La web y, por si el dominio falla, su otra dirección en Cloudflare.</summary>
    private static readonly string[] Feeds = ["https://primecutpro.app/version.json", "https://primecutpro.pages.dev/version.json"];

    /// <summary>Solo se abren enlaces https de estos sitios: los de descarga de Prime Cut Pro.</summary>
    private static readonly string[] Hosts = ["primecutpro.app", "primecutpro.pages.dev", "github.com", "objects.githubusercontent.com"];

    /// <summary>La otra web de prueba, si está puesta en este mismo equipo (tests/actualizacion.ps1).</summary>
    private static readonly Uri? TestFeed =
        Uri.TryCreate(Environment.GetEnvironmentVariable("PRIMECUT_UPDATES_URL"), UriKind.Absolute, out var feed) && feed.IsLoopback ? feed : null;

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
        (TestFeed is { } test && uri.IsLoopback && uri.Port == test.Port)
        || uri.Scheme == Uri.UriSchemeHttps
        && (Hosts.Any(h => uri.Host.Equals(h, StringComparison.OrdinalIgnoreCase))
            || uri.Host.Equals("release-assets.githubusercontent.com", StringComparison.OrdinalIgnoreCase));

    /// <summary>
    /// La carpeta donde la dejó el instalador, si esta copia es esa (la clave de «Aplicaciones instaladas» apunta aquí).
    /// Una copia compilada, de prueba o de la Store no se actualiza sola: para ellas sigue el enlace de descarga.
    /// </summary>
    public static string? InstalledFolder()
    {
        // La de la Store la actualiza la Store y la de Linux sigue el enlace de descarga.
        if (OperatingSystem.IsMacOS()) return MacBundle();
        if (OpenWith.Packaged || !OperatingSystem.IsWindows()) return null;
        static string Plain(string path) => Path.GetFullPath(path).TrimEnd('\\');
        // Con la web de prueba, solo la copia del instalador de pruebas. «_is1» es la de Inno Setup; la otra, la del instalador de las versiones 1.9.0 y anteriores.
        foreach (var name in TestFeed is null ? new[] { "PrimeCutPro_is1", "PrimeCutPro" } : ["PrimeCutProPrueba_is1"])
        {
            using var key = Microsoft.Win32.Registry.CurrentUser.OpenSubKey($@"Software\Microsoft\Windows\CurrentVersion\Uninstall\{name}");
            if (key?.GetValue("InstallLocation") is not string folder || folder.Length == 0) continue;
            if (Plain(folder).Equals(Plain(AppContext.BaseDirectory), StringComparison.OrdinalIgnoreCase)) return Plain(folder);
        }
        return null;
    }
}
