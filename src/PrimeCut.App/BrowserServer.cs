using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Net.WebSockets;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading.Channels;

namespace PrimeCut.App;

/// <summary>
/// «--servidor»: la aplicación entera (proyectos, FFmpeg, exportar…) para un navegador de este equipo.
/// La interfaz es la misma; lo que la ventana le pasa por WebView2 aquí va por un WebSocket en /canal.
/// Solo escucha en 127.0.0.1, y cada petición necesita la clave de la dirección (luego, su cookie): otra web
/// abierta en el navegador no puede usarla aunque adivine el puerto.
/// </summary>
public sealed class BrowserServer : IDisposable
{
    private const string Cookie = "primecut";

    private readonly HttpListener listener = new();
    private readonly MediaServer files;
    private readonly Action<string, string[]> handle;
    private readonly string uploads;
    private readonly Channel<string> outbox = Channel.CreateUnbounded<string>(new UnboundedChannelOptions { SingleReader = true });
    private readonly CancellationTokenSource stopping = new();
    private WebSocket? client;

    /// <summary>Lo que lleva la dirección: sin ella el servidor no contesta.</summary>
    public string Key { get; } = Convert.ToHexString(RandomNumberGenerator.GetBytes(16)).ToLowerInvariant();

    public int Port { get; }

    public string Address => $"http://127.0.0.1:{Port}/";

    /// <summary>La dirección que hay que abrir: con la clave.</summary>
    public string Link => $"{Address}?clave={Key}";

    /// <summary>Si hay una pestaña conectada.</summary>
    public bool Connected => client?.State == WebSocketState.Open;

    public event Action? ConnectionChanged;

    /// <param name="handle">Cada mensaje de la interfaz y las rutas de los archivos que trae; se llama desde los hilos del servidor.</param>
    public BrowserServer(MediaServer files, string uploads, int port, Action<string, string[]> handle)
    {
        this.files = files;
        this.uploads = uploads;
        this.handle = handle;
        Port = port > 0 ? port : FreePort();
        listener.Prefixes.Add($"http://127.0.0.1:{Port}/");
        listener.Prefixes.Add($"http://localhost:{Port}/");
        listener.Start();
        _ = AcceptAsync();
        _ = SendLoopAsync();
    }

    private static int FreePort()
    {
        var probe = new TcpListener(IPAddress.Loopback, 0);
        probe.Start();
        var port = ((IPEndPoint)probe.LocalEndpoint).Port;
        probe.Stop();
        return port;
    }

    /// <summary>Un mensaje para la interfaz, en orden. Sin pestaña conectada se pierde, como en una ventana cerrada.</summary>
    public void Send(string json) => outbox.Writer.TryWrite(json);

    private async Task SendLoopAsync()
    {
        await foreach (var json in outbox.Reader.ReadAllAsync(stopping.Token).ConfigureAwait(false))
        {
            if (client is not { State: WebSocketState.Open } open) continue;
            try
            {
                await open.SendAsync(Encoding.UTF8.GetBytes(json), WebSocketMessageType.Text, true, stopping.Token).ConfigureAwait(false);
            }
            catch (Exception e) when (e is WebSocketException or ObjectDisposedException or OperationCanceledException)
            {
                // La pestaña se cerró mientras se le hablaba: al volver a abrirla, se conecta otra vez.
            }
        }
    }

    private async Task AcceptAsync()
    {
        while (!stopping.IsCancellationRequested)
        {
            HttpListenerContext context;
            try
            {
                context = await listener.GetContextAsync().ConfigureAwait(false);
            }
            catch (Exception e) when (e is HttpListenerException or ObjectDisposedException or InvalidOperationException)
            {
                return; // El servidor se paró.
            }
            _ = Task.Run(() => ServeAsync(context));
        }
    }

    private bool LocalHost(string? host) => host == $"127.0.0.1:{Port}" || host == $"localhost:{Port}";

    private async Task ServeAsync(HttpListenerContext context)
    {
        var request = context.Request;
        var response = context.Response;
        try
        {
            // Otro nombre que apunte a este equipo (DNS rebinding) no entra: solo 127.0.0.1 o localhost.
            if (!LocalHost(request.Headers["Host"]))
            {
                await PlainAsync(response, 403, "Solo desde este equipo: http://127.0.0.1.");
                return;
            }
            var withKey = request.QueryString["clave"] == Key;
            var withCookie = request.Cookies[Cookie]?.Value == Key;
            if (!withKey && !withCookie)
            {
                await PlainAsync(response, 403, "Falta la clave. Abre la dirección completa que dio «primecut servidor» (…/?clave=…).", html: true);
                return;
            }
            // SameSite=Strict: ninguna otra web la manda, ni con un enlace o un formulario.
            if (withKey) response.Headers.Add("Set-Cookie", $"{Cookie}={Key}; Path=/; HttpOnly; SameSite=Strict");

            var path = request.Url?.AbsolutePath ?? "/";
            if (path == "/canal")
            {
                await ChannelAsync(context);
                return;
            }
            if (path == "/subir" && request.HttpMethod == "POST")
            {
                await UploadAsync(request, response);
                return;
            }
            if (request.HttpMethod is not ("GET" or "HEAD"))
            {
                await PlainAsync(response, 405, "No.");
                return;
            }
            await FileAsync(request, response, Uri.UnescapeDataString(path));
        }
        catch (Exception e) when (e is HttpListenerException or IOException or ObjectDisposedException)
        {
            // El navegador cortó (cambió de video, cerró la pestaña): no hay a quién contestar.
        }
        finally
        {
            try
            {
                response.Close();
            }
            catch (Exception e) when (e is HttpListenerException or ObjectDisposedException or InvalidOperationException)
            {
                // Ya cerrada (el WebSocket la toma para sí).
            }
        }
    }

    private async Task FileAsync(HttpListenerRequest request, HttpListenerResponse response, string path)
    {
        var found = files.Resolve(path);
        if (found is null)
        {
            await PlainAsync(response, 404, "No existe.");
            return;
        }
        response.Headers.Add("Cache-Control", "no-store");
        // La página dice que está servida: platform.ts habla entonces por /canal en vez de por WebView2.
        if (Path.GetFileName(found).Equals("index.html", StringComparison.OrdinalIgnoreCase))
        {
            var page = (await File.ReadAllTextAsync(found)).Replace("<head>", "<head><script>window.primecutServidor = true</script>");
            var bytes = Encoding.UTF8.GetBytes(page);
            response.ContentType = "text/html; charset=utf-8";
            response.ContentLength64 = bytes.Length;
            await response.OutputStream.WriteAsync(bytes);
            return;
        }
        var (body, status, headers) = await Task.Run(() => MediaServer.Read(found, request.Headers["Range"]));
        await using (body)
        {
            response.StatusCode = status;
            foreach (var line in headers.Split("\r\n"))
            {
                var colon = line.IndexOf(':');
                var name = line[..colon];
                var value = line[(colon + 1)..].Trim();
                if (name == "Content-Length") response.ContentLength64 = long.Parse(value);
                else if (name == "Content-Type") response.ContentType = value;
                else response.Headers.Add(name, value);
            }
            if (request.HttpMethod == "GET") await body.CopyToAsync(response.OutputStream);
        }
    }

    /// <summary>Lo soltado o elegido en el navegador se guarda en el equipo para que la aplicación tenga su ruta.</summary>
    private async Task UploadAsync(HttpListenerRequest request, HttpListenerResponse response)
    {
        var name = string.Concat((Path.GetFileName(request.QueryString["nombre"] ?? "") is { Length: > 0 } given ? given : "archivo")
            .Where(c => !Path.GetInvalidFileNameChars().Contains(c)));
        Directory.CreateDirectory(uploads);
        var target = Path.Combine(uploads, name);
        for (var n = 2; File.Exists(target); n++)
            target = Path.Combine(uploads, $"{Path.GetFileNameWithoutExtension(name)} ({n}){Path.GetExtension(name)}");
        await using (var file = File.Create(target))
            await request.InputStream.CopyToAsync(file, stopping.Token);
        var bytes = JsonSerializer.SerializeToUtf8Bytes(new { ruta = target });
        response.ContentType = "application/json";
        response.ContentLength64 = bytes.Length;
        await response.OutputStream.WriteAsync(bytes);
    }

    private async Task ChannelAsync(HttpListenerContext context)
    {
        // Una web de otro sitio no puede abrir el canal aunque el navegador mandara la cookie.
        var origin = context.Request.Headers["Origin"];
        if (!context.Request.IsWebSocketRequest || origin is null || !LocalHost(origin.Replace("http://", "")))
        {
            await PlainAsync(context.Response, 403, "Solo la interfaz servida aquí.");
            return;
        }
        var socket = (await context.AcceptWebSocketAsync(null)).WebSocket;
        // Una pestaña cada vez: la nueva (o la recargada) sustituye a la anterior.
        var before = Interlocked.Exchange(ref client, socket);
        if (before is not null) _ = CloseAsync(before, "Abriste Prime Cut Pro en otra pestaña.");
        ConnectionChanged?.Invoke();
        var buffer = new byte[64 * 1024];
        using var message = new MemoryStream();
        try
        {
            while (socket.State == WebSocketState.Open)
            {
                var part = await socket.ReceiveAsync(buffer, stopping.Token);
                if (part.MessageType == WebSocketMessageType.Close) break;
                message.Write(buffer, 0, part.Count);
                if (!part.EndOfMessage) continue;
                var json = Encoding.UTF8.GetString(message.GetBuffer(), 0, (int)message.Length);
                message.SetLength(0);
                handle(json, Uploaded(json));
            }
        }
        catch (Exception e) when (e is WebSocketException or OperationCanceledException or ObjectDisposedException)
        {
            // La pestaña se cerró o se recargó.
        }
        finally
        {
            Interlocked.CompareExchange(ref client, null, socket);
            ConnectionChanged?.Invoke();
            socket.Dispose();
        }
    }

    /// <summary>Las rutas que trae un mensaje con archivos («archivos»), las que devolvió /subir.</summary>
    private static string[] Uploaded(string json)
    {
        try
        {
            using var document = JsonDocument.Parse(json);
            return document.RootElement.ValueKind == JsonValueKind.Object && document.RootElement.TryGetProperty("archivos", out var list) && list.ValueKind == JsonValueKind.Array
                ? [.. list.EnumerateArray().Select(f => f.GetString()).OfType<string>().Where(File.Exists)]
                : [];
        }
        catch (JsonException)
        {
            return []; // Un mensaje mal formado lo rechaza después quien lo lee.
        }
    }

    private static async Task CloseAsync(WebSocket socket, string why)
    {
        try
        {
            await socket.CloseOutputAsync(WebSocketCloseStatus.PolicyViolation, why, CancellationToken.None);
        }
        catch (Exception e) when (e is WebSocketException or ObjectDisposedException or InvalidOperationException)
        {
            // Ya se había ido.
        }
    }

    private static async Task PlainAsync(HttpListenerResponse response, int status, string text, bool html = false)
    {
        var body = html ? $"<!doctype html><meta charset=utf-8><title>Prime Cut Pro</title><p style=\"font:16px system-ui;margin:40px\">{WebUtility.HtmlEncode(text)}</p>" : text;
        var bytes = Encoding.UTF8.GetBytes(body);
        response.StatusCode = status;
        response.ContentType = html ? "text/html; charset=utf-8" : "text/plain; charset=utf-8";
        response.ContentLength64 = bytes.Length;
        await response.OutputStream.WriteAsync(bytes);
    }

    public void Dispose()
    {
        stopping.Cancel();
        outbox.Writer.TryComplete();
        if (client is { } open) _ = CloseAsync(open, "Se cerró Prime Cut Pro.");
        try
        {
            listener.Stop();
            listener.Close();
        }
        catch (ObjectDisposedException)
        {
            // Ya parado.
        }
    }
}
