using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace PrimeCut.App;

/// <summary>Hay que volver a entrar: la persona quitó el permiso o caducó.</summary>
public sealed class GoogleSignedOutException() : InvalidOperationException("Vuelve a entrar con Google.");

/// <summary>
/// «Entrar con Google». Se abre SIEMPRE el navegador de la persona (nunca uno dentro de la aplicación, que Google rechaza):
/// ella entra allí y el navegador vuelve a una dirección de este mismo equipo (127.0.0.1) con un código de un solo uso,
/// protegido con PKCE. Solo se pide <c>drive.file</c>: los archivos que crea la aplicación y los que la persona elija.
/// Lo que se guarda, cifrado para este usuario de Windows, es el permiso para renovar; nunca su contraseña.
/// </summary>
public sealed class GoogleAccount(string file, bool test)
{
    private const string Scope = "https://www.googleapis.com/auth/drive.file";

    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(30) };

    private readonly (string Id, string Secret)? client = ReadClient(test);

    /// <summary>En la autoprueba, el Google simulado de este mismo equipo (tests/google-simulado.mjs).</summary>
    public string? TestServer { get; } =
        test && Uri.TryCreate(Environment.GetEnvironmentVariable("PRIMECUT_GOOGLE_URL"), UriKind.Absolute, out var uri) && uri.IsLoopback ? uri.GetLeftPart(UriPartial.Authority) : null;

    private readonly SemaphoreSlim renewing = new(1, 1);
    private string? access;
    private DateTime until;
    private CancellationTokenSource? waiting;

    /// <summary>Si esta copia trae el acceso a Google (se mete al compilar; el código público no lo lleva).</summary>
    public bool Available => client is not null && (!test || TestServer is not null);

    private static (string, string)? ReadClient(bool test)
    {
        if (test) return ("prueba", "prueba");
        using var stream = typeof(GoogleAccount).Assembly.GetManifestResourceStream("google-cliente.json");
        if (stream is null) return null;
        var read = JsonNode.Parse(stream);
        return read?["id"]?.GetValue<string>() is { Length: > 0 } id && read["clave"]?.GetValue<string>() is { Length: > 0 } secret ? (id, secret) : null;
    }

    /// <summary>Quién entró: id, nombre, correo y foto; null si nadie.</summary>
    public JsonObject? Person => Stored()?["persona"]?.DeepClone() as JsonObject;

    private JsonObject? Stored()
    {
        try
        {
            return File.Exists(file) ? JsonNode.Parse(File.ReadAllText(file)) as JsonObject : null;
        }
        catch (Exception e) when (e is IOException or JsonException or UnauthorizedAccessException)
        {
            // Un archivo roto es como no haber entrado: se vuelve a entrar.
            return null;
        }
    }

    private void Store(string refresh, JsonObject? person)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(file)!);
        File.WriteAllText(file, new JsonObject
        {
            ["permiso"] = Convert.ToBase64String(ProtectedData.Protect(Encoding.UTF8.GetBytes(refresh), null, DataProtectionScope.CurrentUser)),
            ["persona"] = person,
        }.ToJsonString());
    }

    private string? Refresh()
    {
        if (Stored()?["permiso"]?.GetValue<string>() is not { Length: > 0 } stored) return null;
        try
        {
            return Encoding.UTF8.GetString(ProtectedData.Unprotect(Convert.FromBase64String(stored), null, DataProtectionScope.CurrentUser));
        }
        catch (Exception e) when (e is CryptographicException or FormatException)
        {
            // Cifrado por otro usuario u otro equipo: como si no estuviera.
            return null;
        }
    }

    /// <summary>Entra (o cambia de cuenta). Devuelve cuando la persona termina en su navegador.</summary>
    public async Task SignInAsync(Func<Task<JsonObject>> who, CancellationToken stop)
    {
        var (refresh, _) = await AuthorizeAsync([], stop);
        Store(refresh, null);
        Store(refresh, await who());
    }

    /// <summary>
    /// Abre el selector de Google en el navegador para dar acceso a esos archivos compartidos. Google da permiso archivo por
    /// archivo: sin este paso, lo que creó otra persona puede no verse aunque esté compartido.
    /// </summary>
    public async Task<string[]> PickAsync(IReadOnlyCollection<string> files, Func<Task<JsonObject>> who, CancellationToken stop)
    {
        var before = Person ?? throw new GoogleSignedOutException();
        var old = Refresh();
        var asked = new Dictionary<string, string> { ["trigger_onepick"] = "true", ["allow_multiple"] = "true", ["allow_folder_selection"] = "true", ["file_ids"] = string.Join(',', files) };
        if (before["correo"]?.GetValue<string>() is { Length: > 0 } mail) asked["login_hint"] = mail;
        var (refresh, picked) = await AuthorizeAsync(asked, stop);
        Store(refresh, before);
        var now = await who();
        if (now["id"]?.GetValue<string>() != before["id"]?.GetValue<string>())
        {
            // Eligió con otra cuenta: se queda la que había.
            access = null;
            if (old is not null) Store(old, before);
            throw new InvalidOperationException($"Elige los archivos con la cuenta {before["correo"]?.GetValue<string>()}.");
        }
        Store(refresh, now);
        return picked;
    }

    public void Cancel() => waiting?.Cancel();

    /// <summary>Sale y le dice a Google que olvide el permiso. Lo que hay en su Drive no se toca.</summary>
    public async Task SignOutAsync()
    {
        var refresh = Refresh();
        access = null;
        File.Delete(file);
        if (refresh is null) return;
        try
        {
            using var _ = await Http.PostAsync($"{TestServer ?? "https://oauth2.googleapis.com"}/revoke", new FormUrlEncodedContent([new("token", refresh)]));
        }
        catch (Exception e) when (e is HttpRequestException or TaskCanceledException)
        {
            // Sin internet: aquí ya se ha salido; el permiso se puede quitar desde la cuenta de Google.
        }
    }

    /// <summary>El pase de una hora para hablar con Drive; se renueva solo.</summary>
    public async Task<string> AccessAsync(bool again = false)
    {
        await renewing.WaitAsync();
        try
        {
            if (!again && access is not null && DateTime.UtcNow < until) return access;
            var refresh = Refresh() ?? throw new GoogleSignedOutException();
            await TokenAsync(new() { ["grant_type"] = "refresh_token", ["refresh_token"] = refresh });
            return access!;
        }
        finally
        {
            renewing.Release();
        }
    }

    private async Task<JsonElement> TokenAsync(Dictionary<string, string> form)
    {
        var (id, secret) = client ?? throw new InvalidOperationException("Esta copia no trae el acceso a Google.");
        form["client_id"] = id;
        form["client_secret"] = secret;
        using var answer = await Http.PostAsync($"{TestServer ?? "https://oauth2.googleapis.com"}/token", new FormUrlEncodedContent(form));
        using var read = JsonDocument.Parse(await answer.Content.ReadAsStringAsync());
        if (!answer.IsSuccessStatusCode)
        {
            var why = read.RootElement.TryGetProperty("error", out var error) && error.ValueKind == JsonValueKind.String ? error.GetString() : null;
            if (why == "invalid_grant") throw new GoogleSignedOutException();
            throw new InvalidOperationException($"Google no dejó entrar ({why ?? $"{(int)answer.StatusCode}"}).");
        }
        access = read.RootElement.GetProperty("access_token").GetString();
        until = DateTime.UtcNow.AddSeconds(read.RootElement.GetProperty("expires_in").GetInt32() - 120);
        return read.RootElement.Clone();
    }

    private static string Random(int bytes) => Plain(RandomNumberGenerator.GetBytes(bytes));

    private static string Plain(byte[] bytes) => Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    /// <summary>El viaje entero al navegador: abre Google, espera la vuelta y cambia el código por el permiso.</summary>
    private async Task<(string Refresh, string[] Picked)> AuthorizeAsync(Dictionary<string, string> extra, CancellationToken stop)
    {
        var (id, _) = client ?? throw new InvalidOperationException("Esta copia no trae el acceso a Google.");
        waiting?.Cancel(); // pulsar otra vez empieza de nuevo
        using var patience = CancellationTokenSource.CreateLinkedTokenSource(stop);
        patience.CancelAfter(TimeSpan.FromMinutes(5));
        waiting = patience;

        var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        try
        {
            var back = $"http://127.0.0.1:{((IPEndPoint)listener.LocalEndpoint).Port}/";
            var verifier = Random(48);
            var state = Random(24);
            var query = new Dictionary<string, string>(extra)
            {
                ["client_id"] = id,
                ["redirect_uri"] = back,
                ["response_type"] = "code",
                ["scope"] = Scope,
                ["access_type"] = "offline",
                ["prompt"] = extra.Count > 0 ? "consent" : "consent select_account",
                ["code_challenge"] = Plain(SHA256.HashData(Encoding.ASCII.GetBytes(verifier))),
                ["code_challenge_method"] = "S256",
                ["state"] = state,
            };
            var address = $"{(TestServer is null ? "https://accounts.google.com/o/oauth2/v2/auth" : $"{TestServer}/auth")}?{string.Join('&', query.Select(q => $"{q.Key}={Uri.EscapeDataString(q.Value)}"))}";
            // El navegador de la persona; en la autoprueba, el Google simulado contesta sin abrir nada.
            if (TestServer is not null) _ = Http.GetAsync(address, patience.Token);
            else Process.Start(new ProcessStartInfo(address) { UseShellExecute = true });

            var answer = await WaitAsync(listener, state, patience.Token);
            if (answer.TryGetValue("error", out var error))
                throw new InvalidOperationException(error == "access_denied" ? "No se dio permiso a Prime Cut Pro." : $"Google respondió: {error}.");
            var tokens = await TokenAsync(new() { ["grant_type"] = "authorization_code", ["code"] = answer["code"], ["code_verifier"] = verifier, ["redirect_uri"] = back });
            // Si la persona desmarca la casilla de Drive, no serviría de nada haber entrado.
            if (tokens.TryGetProperty("scope", out var granted) && !(granted.GetString() ?? "").Split(' ').Contains(Scope))
                throw new InvalidOperationException("Marca la casilla de Google Drive al entrar: sin ella no se puede compartir.");
            var refresh = tokens.TryGetProperty("refresh_token", out var given) ? given.GetString() : null;
            return (refresh ?? Refresh() ?? throw new GoogleSignedOutException(),
                answer.TryGetValue("picked_file_ids", out var picked) ? picked.Split(',', StringSplitOptions.RemoveEmptyEntries) : []);
        }
        catch (OperationCanceledException)
        {
            throw new InvalidOperationException("No se terminó de entrar en el navegador.");
        }
        finally
        {
            if (waiting == patience) waiting = null;
            listener.Stop();
        }
    }

    /// <summary>Atiende la vuelta del navegador. Lo que no traiga nuestro «state» se ignora: otra página no puede colarse.</summary>
    private static async Task<Dictionary<string, string>> WaitAsync(TcpListener listener, string state, CancellationToken stop)
    {
        while (true)
        {
            using var visitor = await listener.AcceptTcpClientAsync(stop);
            using var limit = CancellationTokenSource.CreateLinkedTokenSource(stop);
            limit.CancelAfter(TimeSpan.FromSeconds(10));
            try
            {
                await using var stream = visitor.GetStream();
                using var reader = new StreamReader(stream, Encoding.ASCII, false, 4096, leaveOpen: true);
                var first = await reader.ReadLineAsync(limit.Token) ?? "";
                while (await reader.ReadLineAsync(limit.Token) is { Length: > 0 })
                {
                    // El resto de la petición no hace falta, pero hay que leerlo para poder contestar.
                }
                var parts = first.Split(' ');
                var found = new Dictionary<string, string>();
                if (parts.Length > 1 && parts[0] == "GET" && parts[1].IndexOf('?') is >= 0 and var at)
                    foreach (var pair in parts[1][(at + 1)..].Split('&'))
                        if (pair.IndexOf('=') is > 0 and var cut) found[pair[..cut]] = Uri.UnescapeDataString(pair[(cut + 1)..].Replace('+', ' '));
                var good = found.TryGetValue("state", out var said) && said == state && (found.ContainsKey("code") || found.ContainsKey("error"));
                var page = Encoding.UTF8.GetBytes(good ? Page(!found.ContainsKey("error")) : "");
                var head = $"HTTP/1.1 {(good ? "200 OK" : "404 Not Found")}\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {page.Length}\r\nReferrer-Policy: no-referrer\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n";
                await stream.WriteAsync(Encoding.ASCII.GetBytes(head), limit.Token);
                await stream.WriteAsync(page, limit.Token);
                if (good) return found;
            }
            catch (Exception e) when (e is IOException || (e is OperationCanceledException && !stop.IsCancellationRequested))
            {
                // Una visita que se cortó o no dijo nada: se espera a la siguiente.
            }
        }
    }

    private static string Page(bool done)
    {
        var title = done ? Idioma.T("Listo", "All set") : Idioma.T("No se pudo entrar", "Couldn't sign in");
        var text = done ? Idioma.T("Ya puedes volver a Prime Cut Pro.", "You can go back to Prime Cut Pro.") : Idioma.T("Vuelve a Prime Cut Pro e inténtalo de nuevo.", "Go back to Prime Cut Pro and try again.");
        return $"<!doctype html><meta charset=utf-8><meta name=viewport content=\"width=device-width\"><title>Prime Cut Pro</title><style>body{{margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;font:17px/1.5 system-ui,sans-serif;color:#0e1c38;background:#fff}}h1{{font-size:34px;margin:0 0 6px}}p{{margin:0;color:#56617a}}</style><div><h1>{title}</h1><p>{text}</p></div>";
    }
}
