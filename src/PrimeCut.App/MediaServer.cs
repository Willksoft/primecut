using System.IO;
using Microsoft.Web.WebView2.Core;

namespace PrimeCut.App;

/// <summary>
/// Sirve la interfaz y los videos abiertos en https://primecut.app/ sin abrir ningún puerto.
/// Solo se entregan los archivos que el usuario ha abierto. Con «--servidor», BrowserServer entrega lo mismo
/// a un navegador del equipo.
/// </summary>
public sealed class MediaServer(string uiFolder)
{
    public const string Origin = "https://primecut.app";

    // Servida al navegador, se lee desde los hilos del servidor mientras la ventana añade.
    private readonly System.Collections.Concurrent.ConcurrentDictionary<string, string> media = [];
    private int count;

    /// <summary>Delante de cada dirección de un video: el origen de la ventana o, servida al navegador, nada (relativa).</summary>
    public string Prefix { get; set; } = Origin;

    public string Add(string path)
    {
        var id = (Interlocked.Increment(ref count) - 1).ToString();
        media[id] = path;
        return $"{Prefix}/media/{id}";
    }

    public void Attach(CoreWebView2 web)
    {
        web.AddWebResourceRequestedFilter($"{Origin}/*", CoreWebView2WebResourceContext.All);
        web.WebResourceRequested += async (_, e) =>
        {
            using var deferral = e.GetDeferral();
            var url = new Uri(e.Request.Uri);
            var range = e.Request.Headers.Contains("Range") ? e.Request.Headers.GetHeader("Range") : null;
            try
            {
                var path = Resolve(Uri.UnescapeDataString(url.AbsolutePath));
                if (path is null)
                {
                    e.Response = web.Environment.CreateWebResourceResponse(null, 404, "Not Found", "");
                    return;
                }
                var (body, status, headers) = await Task.Run(() => Read(path, range));
                e.Response = web.Environment.CreateWebResourceResponse(body, status, status == 206 ? "Partial Content" : "OK", headers);
            }
            catch (IOException)
            {
                e.Response = web.Environment.CreateWebResourceResponse(null, 500, "Read Error", "");
            }
        };
    }

    /// <summary>El archivo de esa dirección (la interfaz o un video abierto); null si no es de los que se entregan.</summary>
    internal string? Resolve(string requested)
    {
        if (requested.StartsWith("/media/"))
            return media.GetValueOrDefault(requested["/media/".Length..]);

        var relative = requested == "/" ? "index.html" : requested.TrimStart('/');
        var root = Path.GetFullPath(uiFolder) + Path.DirectorySeparatorChar;
        var full = Path.GetFullPath(Path.Combine(root, relative));
        return full.StartsWith(root, StringComparison.OrdinalIgnoreCase) && File.Exists(full) ? full : null;
    }

    internal static (Stream Body, int Status, string Headers) Read(string path, string? range)
    {
        var type = Path.GetExtension(path).ToLowerInvariant() switch
        {
            ".html" => "text/html; charset=utf-8",
            ".js" => "text/javascript",
            ".css" => "text/css",
            ".svg" => "image/svg+xml",
            ".woff2" => "font/woff2",
            ".jpg" => "image/jpeg",
            ".webp" => "image/webp",
            ".png" => "image/png",
            ".json" => "application/json",
            ".md" => "text/markdown; charset=utf-8",
            ".mp4" => "video/mp4",
            _ => "application/octet-stream",
        };
        var file = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read | FileShare.Delete);
        if (range is null || !range.StartsWith("bytes="))
        {
            // Lo pequeño se lee entero y se cierra: si el archivo quedara abierto (miniaturas),
            // Windows no dejaría borrarlo ni sustituirlo.
            if (file.Length > 32 * 1024 * 1024)
                return (file, 200, $"Content-Type: {type}\r\nContent-Length: {file.Length}");
            using (file)
            {
                var all = new byte[file.Length];
                file.ReadExactly(all);
                return (new MemoryStream(all), 200, $"Content-Type: {type}\r\nContent-Length: {all.Length}");
            }
        }

        using (file)
        {
            var parts = range["bytes=".Length..].Split('-');
            var from = long.Parse(parts[0]);
            var to = parts.Length > 1 && parts[1].Length > 0 ? long.Parse(parts[1]) : file.Length - 1;
            // La interfaz pide bloques pequeños; el tope evita cargar un video entero en memoria.
            to = Math.Min(Math.Min(to, file.Length - 1), from + 8 * 1024 * 1024 - 1);
            var buffer = new byte[Math.Max(0, to - from + 1)];
            file.Position = from;
            file.ReadExactly(buffer);
            return (new MemoryStream(buffer), 206,
                $"Content-Type: {type}\r\nContent-Length: {buffer.Length}\r\nContent-Range: bytes {from}-{to}/{file.Length}\r\nAccept-Ranges: bytes");
        }
    }
}
