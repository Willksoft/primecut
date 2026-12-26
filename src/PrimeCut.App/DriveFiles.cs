using System.IO;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace PrimeCut.App;

/// <summary>
/// Lo poco que se le pide a Google Drive: carpetas, archivos y con quién se comparten. No decide nada (turnos, versiones y
/// tableros son de ui/src/model/nube.ts y equipo.ts). Si Google pide calma (403 o 429) o falla, espera y reintenta.
/// </summary>
public sealed class DriveFiles(GoogleAccount account)
{
    // Un video pesado puede tardar: el límite lo pone cada trozo, no el archivo entero.
    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromMinutes(10) };

    private const int Chunk = 8 * 1024 * 1024;

    private string Api => $"{account.TestServer ?? "https://www.googleapis.com"}/drive/v3";
    private string Uploads => $"{account.TestServer ?? "https://www.googleapis.com"}/upload/drive/v3";

    /// <summary>La hora de Google en la última respuesta (ms): los relojes de dos equipos no tienen por qué ir iguales.</summary>
    public long Now { get; private set; } = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();

    /// <summary>Los identificadores llegan de la interfaz o de una invitación: solo lo que puede llevar uno de Drive.</summary>
    public static string Id(string? id) => id is { Length: > 5 and < 200 } && id.All(c => char.IsAsciiLetterOrDigit(c) || c is '-' or '_') ? id : throw new ArgumentException("Ese archivo de Drive no es válido.");

    private async Task<HttpResponseMessage> SendAsync(Func<HttpRequestMessage> make, CancellationToken stop, bool missing = false, params HttpStatusCode[] fine)
    {
        var refused = false;
        for (var attempt = 0; ; attempt++)
        {
            HttpResponseMessage? answer;
            try
            {
                using var request = make();
                request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", await account.AccessAsync(refused));
                answer = await Http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, stop);
            }
            catch (HttpRequestException) when (attempt < 2)
            {
                await Task.Delay(700 << attempt, stop);
                continue;
            }
            catch (HttpRequestException)
            {
                throw new InvalidOperationException("No hay conexión con Google Drive.");
            }
            refused = false;
            if (answer.Headers.Date is { } date) Now = date.ToUnixTimeMilliseconds();
            if (answer.IsSuccessStatusCode || fine.Contains(answer.StatusCode)) return answer;
            var body = await answer.Content.ReadAsStringAsync(stop);
            var status = answer.StatusCode;
            answer.Dispose();
            if (status == HttpStatusCode.Unauthorized && attempt == 0)
            {
                refused = true;
                continue;
            }
            if (missing && status == HttpStatusCode.NotFound) return new HttpResponseMessage(HttpStatusCode.NotFound);
            var busy = status == HttpStatusCode.TooManyRequests || (int)status >= 500 || (status == HttpStatusCode.Forbidden && body.Contains("ateLimitExceeded"));
            if (busy && attempt < 4)
            {
                await Task.Delay((800 << attempt) + System.Random.Shared.Next(400), stop);
                continue;
            }
            throw new InvalidOperationException(Why(status, body));
        }
    }

    private static string Why(HttpStatusCode status, string body)
    {
        if (body.Contains("storageQuotaExceeded")) return "No queda espacio en ese Google Drive.";
        if (body.Contains("invalidSharingRequest")) return "Google no pudo mandar la invitación a ese correo.";
        return status switch
        {
            HttpStatusCode.NotFound => "Ese archivo ya no está en Google Drive o no tienes acceso.",
            HttpStatusCode.Forbidden => "No tienes permiso para cambiar eso en Google Drive.",
            _ => $"Google Drive respondió {(int)status}.",
        };
    }

    private async Task<JsonObject> JsonAsync(HttpMethod method, string url, JsonNode? body, CancellationToken stop)
    {
        using var answer = await SendAsync(() => new HttpRequestMessage(method, url) { Content = body is null ? null : new StringContent(body.ToJsonString(), Encoding.UTF8, "application/json") }, stop);
        var text = await answer.Content.ReadAsStringAsync(stop);
        return text.Length == 0 ? [] : JsonNode.Parse(text)!.AsObject();
    }

    /// <summary>Quién es la persona que entró.</summary>
    public async Task<JsonObject> WhoAsync(CancellationToken stop)
    {
        var user = (await JsonAsync(HttpMethod.Get, $"{Api}/about?fields=user(displayName,emailAddress,photoLink,permissionId)", null, stop))["user"]!;
        return new JsonObject
        {
            ["id"] = user["permissionId"]?.GetValue<string>() ?? user["emailAddress"]?.GetValue<string>(),
            ["nombre"] = user["displayName"]?.GetValue<string>() ?? user["emailAddress"]?.GetValue<string>(),
            ["correo"] = user["emailAddress"]?.GetValue<string>(),
            ["foto"] = user["photoLink"]?.GetValue<string>(),
        };
    }

    /// <summary>Una carpeta nueva; dentro de <paramref name="parent"/> la ve quien vea esa (así basta con invitar una vez al espacio).</summary>
    public async Task<string> FolderAsync(string name, string? parent, CancellationToken stop)
    {
        var folder = new JsonObject { ["name"] = name, ["mimeType"] = "application/vnd.google-apps.folder" };
        if (parent is not null) folder["parents"] = new JsonArray(Id(parent));
        return (await JsonAsync(HttpMethod.Post, $"{Api}/files?fields=id", folder, stop))["id"]!.GetValue<string>();
    }

    /// <summary>Cómo está cada archivo; null en los que no se ven (borrados o sin acceso todavía).</summary>
    public async Task<JsonArray> MetaAsync(IEnumerable<string> files, CancellationToken stop)
    {
        var all = new JsonArray();
        foreach (var id in files)
        {
            using var answer = await SendAsync(() => new HttpRequestMessage(HttpMethod.Get, $"{Api}/files/{Id(id)}?fields=id,name,md5Checksum,size,trashed,capabilities(canEdit,canShare)"), stop, missing: true);
            if (answer.StatusCode == HttpStatusCode.NotFound)
            {
                all.Add(null);
                continue;
            }
            var read = JsonNode.Parse(await answer.Content.ReadAsStringAsync(stop))!;
            all.Add(read["trashed"]?.GetValue<bool>() == true ? null : new JsonObject
            {
                ["id"] = id,
                ["nombre"] = read["name"]?.GetValue<string>(),
                ["huella"] = read["md5Checksum"]?.GetValue<string>(),
                ["edita"] = read["capabilities"]?["canEdit"]?.GetValue<bool>() ?? false,
                ["comparte"] = read["capabilities"]?["canShare"]?.GetValue<bool>() ?? false,
            });
        }
        return all;
    }

    /// <summary>El texto de un archivo; null si no se ve.</summary>
    public async Task<string?> ReadAsync(string file, CancellationToken stop)
    {
        using var answer = await SendAsync(() => new HttpRequestMessage(HttpMethod.Get, $"{Api}/files/{Id(file)}?alt=media"), stop, missing: true);
        return answer.StatusCode == HttpStatusCode.NotFound ? null : await answer.Content.ReadAsStringAsync(stop);
    }

    /// <summary>Escribe un archivo de texto: uno nuevo en <paramref name="folder"/> o encima de <paramref name="file"/>. Devuelve su id y su huella.</summary>
    public async Task<(string Id, string? Hash)> WriteAsync(string? file, string? folder, string name, string text, CancellationToken stop)
    {
        var meta = file is null ? new JsonObject { ["name"] = name, ["parents"] = new JsonArray(Id(folder)) } : [];
        using var answer = await SendAsync(() =>
        {
            var parts = new MultipartContent("related")
            {
                new StringContent(meta.ToJsonString(), Encoding.UTF8, "application/json"),
                new StringContent(text, Encoding.UTF8, "application/octet-stream"),
            };
            return file is null
                ? new HttpRequestMessage(HttpMethod.Post, $"{Uploads}/files?uploadType=multipart&fields=id,md5Checksum") { Content = parts }
                : new HttpRequestMessage(HttpMethod.Patch, $"{Uploads}/files/{Id(file)}?uploadType=multipart&fields=id,md5Checksum") { Content = parts };
        }, stop);
        var read = JsonNode.Parse(await answer.Content.ReadAsStringAsync(stop))!;
        return (read["id"]!.GetValue<string>(), read["md5Checksum"]?.GetValue<string>());
    }

    /// <summary>
    /// Deja que cualquiera con el enlace vea ese archivo y lo comente: es como lo recibe un cliente, que lo abre en su navegador
    /// sin instalar nada.
    /// </summary>
    public Task PublishAsync(string file, CancellationToken stop) =>
        JsonAsync(HttpMethod.Post, $"{Api}/files/{Id(file)}/permissions?fields=id", new JsonObject { ["type"] = "anyone", ["role"] = "commenter" }, stop);

    /// <summary>Lo que se ha comentado en ese archivo en Drive.</summary>
    public async Task<JsonArray> CommentsAsync(string file, CancellationToken stop)
    {
        var all = new JsonArray();
        var page = "";
        do
        {
            var read = await JsonAsync(HttpMethod.Get, $"{Api}/files/{Id(file)}/comments?pageSize=100&fields=nextPageToken,comments(id,content,createdTime,author(displayName)){(page.Length == 0 ? "" : $"&pageToken={Uri.EscapeDataString(page)}")}", null, stop);
            foreach (var c in read["comments"] as JsonArray ?? [])
                all.Add(new JsonObject
                {
                    ["id"] = c!["id"]?.GetValue<string>() ?? "",
                    ["texto"] = c["content"]?.GetValue<string>() ?? "",
                    ["nombre"] = c["author"]?["displayName"]?.GetValue<string>() ?? "",
                    ["en"] = DateTimeOffset.TryParse(c["createdTime"]?.GetValue<string>(), out var when) ? when.ToUnixTimeMilliseconds() : Now,
                });
            page = read["nextPageToken"]?.GetValue<string>() ?? "";
        }
        while (page.Length > 0 && all.Count < 1000);
        return all;
    }

    /// <summary>Sube un archivo del equipo a trozos, contando cuánto va (0 a 1): uno nuevo en <paramref name="folder"/> o encima de <paramref name="file"/>, que conserva su enlace.</summary>
    public async Task<string> UploadAsync(string path, string name, string? folder, string? file, IProgress<double> progress, CancellationToken stop)
    {
        await using var source = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
        var total = source.Length;
        if (total == 0) throw new InvalidOperationException($"«{name}» está vacío.");
        string session;
        using (var opened = await SendAsync(() =>
        {
            var request = new HttpRequestMessage(file is null ? HttpMethod.Post : HttpMethod.Patch, $"{Uploads}/files{(file is null ? "" : $"/{Id(file)}")}?uploadType=resumable&fields=id")
            {
                Content = new StringContent((file is null ? new JsonObject { ["name"] = name, ["parents"] = new JsonArray(Id(folder)) } : new JsonObject { ["name"] = name }).ToJsonString(), Encoding.UTF8, "application/json"),
            };
            request.Headers.Add("X-Upload-Content-Length", $"{total}");
            return request;
        }, stop)) session = opened.Headers.Location?.ToString() ?? throw new InvalidOperationException("Google Drive no abrió la subida.");

        var buffer = new byte[Chunk];
        long at = 0;
        while (true)
        {
            source.Position = at;
            var read = await source.ReadAtLeastAsync(buffer, (int)Math.Min(Chunk, total - at), throwOnEndOfStream: false, stop);
            if (read == 0) throw new InvalidOperationException($"«{name}» cambió mientras se subía.");
            var from = at;
            using var answer = await SendAsync(() =>
            {
                var content = new ByteArrayContent(buffer, 0, read);
                content.Headers.ContentRange = new ContentRangeHeaderValue(from, from + read - 1, total);
                return new HttpRequestMessage(HttpMethod.Put, session) { Content = content };
            }, stop, fine: HttpStatusCode.PermanentRedirect);
            if (answer.StatusCode != HttpStatusCode.PermanentRedirect)
            {
                progress.Report(1);
                return JsonNode.Parse(await answer.Content.ReadAsStringAsync(stop))!["id"]!.GetValue<string>();
            }
            // Drive dice hasta dónde le llegó; puede ser menos de lo mandado.
            at = answer.Headers.TryGetValues("Range", out var got) && long.TryParse(got.First().Split('-')[^1], out var last) ? last + 1 : 0;
            progress.Report((double)at / total);
        }
    }

    /// <summary>Baja un archivo al equipo; falso si no se ve. Se escribe aparte y se renombra: nunca queda uno a medias.</summary>
    public async Task<bool> DownloadAsync(string file, string path, IProgress<double> progress, CancellationToken stop)
    {
        using var answer = await SendAsync(() => new HttpRequestMessage(HttpMethod.Get, $"{Api}/files/{Id(file)}?alt=media"), stop, missing: true);
        if (answer.StatusCode == HttpStatusCode.NotFound) return false;
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        var temporary = $"{path}.bajando";
        await using (var source = await answer.Content.ReadAsStreamAsync(stop))
        await using (var target = new FileStream(temporary, FileMode.Create, FileAccess.Write))
        {
            var total = answer.Content.Headers.ContentLength ?? 0;
            var buffer = new byte[256 * 1024];
            long done = 0;
            for (int read; (read = await source.ReadAsync(buffer, stop)) > 0;)
            {
                await target.WriteAsync(buffer.AsMemory(0, read), stop);
                done += read;
                if (total > 0) progress.Report((double)done / total);
            }
        }
        File.Move(temporary, path, overwrite: true);
        return true;
    }

    /// <summary>Con quién está compartida la carpeta.</summary>
    public async Task<JsonArray> PeopleAsync(string folder, CancellationToken stop)
    {
        var read = await JsonAsync(HttpMethod.Get, $"{Api}/files/{Id(folder)}/permissions?pageSize=100&fields=permissions(id,displayName,emailAddress,photoLink,role,type)", null, stop);
        return new JsonArray([.. (read["permissions"] as JsonArray ?? []).Where(p => p?["type"]?.GetValue<string>() == "user").Select(p => (JsonNode)new JsonObject
        {
            ["id"] = p!["id"]!.GetValue<string>(),
            ["nombre"] = p["displayName"]?.GetValue<string>() ?? p["emailAddress"]?.GetValue<string>() ?? "",
            ["correo"] = p["emailAddress"]?.GetValue<string>() ?? "",
            ["foto"] = p["photoLink"]?.GetValue<string>(),
            ["papel"] = p["role"]!.GetValue<string>() switch { "owner" => "dueño", "writer" or "organizer" or "fileOrganizer" => "edita", _ => "mira" },
        })]);
    }

    private static string Role(string role) => role switch { "edita" => "writer", "mira" => "reader", _ => throw new ArgumentException("Permiso no válido.") };

    /// <summary>Comparte la carpeta con un correo; Google le manda el aviso con el texto.</summary>
    public Task InviteAsync(string folder, string mail, string role, string message, CancellationToken stop) =>
        JsonAsync(HttpMethod.Post, $"{Api}/files/{Id(folder)}/permissions?sendNotificationEmail=true&emailMessage={Uri.EscapeDataString(message)}",
            new JsonObject { ["type"] = "user", ["role"] = Role(role), ["emailAddress"] = mail }, stop);

    public Task ChangeAsync(string folder, string person, string role, CancellationToken stop) =>
        JsonAsync(HttpMethod.Patch, $"{Api}/files/{Id(folder)}/permissions/{Id(person)}", new JsonObject { ["role"] = Role(role) }, stop);

    public Task RemoveAsync(string folder, string person, CancellationToken stop) =>
        JsonAsync(HttpMethod.Delete, $"{Api}/files/{Id(folder)}/permissions/{Id(person)}", null, stop);
}
