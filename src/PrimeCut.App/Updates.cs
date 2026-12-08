using System.Diagnostics;
using System.Net.Http;

namespace PrimeCut.App;

/// <summary>
/// Buscar versiones nuevas. El repositorio es privado y GitHub no contesta sin clave, así que se lee
/// <c>version.json</c> de la web; la interfaz decide si lo que llega es más nuevo (ver ui/src/model/updates.ts).
/// La copia de la Microsoft Store no pregunta: la actualiza la propia Store.
/// </summary>
internal static class Updates
{
    private const string Feed = "https://primecutpro.vercel.app/version.json";

    /// <summary>Solo se abren enlaces https de estos sitios: los de descarga de Prime Cut Pro.</summary>
    private static readonly string[] Hosts = ["primecutpro.vercel.app", "github.com", "objects.githubusercontent.com"];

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
        var feed = Environment.GetEnvironmentVariable("PRIMECUT_UPDATES_URL") is { Length: > 0 } other ? other : Feed;
        try
        {
            var text = await Http.GetStringAsync($"{feed}?v={Uri.EscapeDataString(Current)}");
            return new { current = Current, store = false, text = (string?)text, problem = (string?)null };
        }
        catch (Exception e) when (e is HttpRequestException or TaskCanceledException or UriFormatException)
        {
            // Sin internet o la web caída: la interfaz solo lo dice si la búsqueda la pidió la persona.
            return new { current = Current, store = false, text = (string?)null, problem = (string?)e.Message };
        }
    }

    /// <summary>Abre en el navegador el enlace de descarga, si es https y de un sitio de Prime Cut Pro.</summary>
    public static void Open(string url)
    {
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps
            || !Hosts.Any(h => uri.Host.Equals(h, StringComparison.OrdinalIgnoreCase)))
            throw new InvalidOperationException("Ese enlace no es de Prime Cut Pro.");
        Process.Start(new ProcessStartInfo(uri.AbsoluteUri) { UseShellExecute = true });
    }
}
