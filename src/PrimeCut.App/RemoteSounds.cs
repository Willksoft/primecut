using System.IO;
using System.Net;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text.Json;

namespace PrimeCut.App;

/// <summary>
/// Sonidos bajo demanda: el catálogo se puede ver sin tener los archivos y cada uno se descarga
/// solo cuando se pide. El catálogo y lo que se baja son datos de fuera: se valida todo.
/// </summary>
internal static class RemoteSounds
{
    private const int MaxBytes = 52_428_800;
    private const int MaxPerRequest = 20;
    private const int MaxParallel = 4;
    private const int MaxRedirects = 10;

    private static readonly HashSet<string> ReservedNames = new(StringComparer.OrdinalIgnoreCase)
    {
        "CON", "PRN", "AUX", "NUL",
        "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8", "COM9",
        "LPT1", "LPT2", "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9",
    };

    /// <summary>Los sonidos del catálogo que todavía no están en la biblioteca.</summary>
    internal static object List(string soundFolder)
    {
        var catalog = Load(soundFolder, out var error);
        if (error is not null) return new { sounds = Array.Empty<object>(), error };
        var sounds = new List<object>();
        foreach (var sound in catalog.Sounds)
        {
            if (Existing(soundFolder, sound) is not null) continue;
            sounds.Add(new { id = sound.Id, group = sound.Group, name = sound.Name, bytes = sound.Bytes });
        }
        return new { sounds, error = (string?)null };
    }

    /// <summary>Baja los sonidos pedidos (hasta 20) y devuelve los que quedaron en la biblioteca.</summary>
    internal static async Task<object> DownloadAsync(string soundFolder, JsonElement requested, CancellationToken ct)
    {
        var ids = ReadIds(requested);
        var extra = ids.Skip(MaxPerRequest)
            .Select(id => new { id, error = "Solo se pueden pedir 20 sonidos a la vez." })
            .ToList();
        var wanted = ids.Take(MaxPerRequest).ToList();
        var catalog = Load(soundFolder, out var error);
        // Sin catálogo legible no hay nada que bajar: cada id falla con el mismo motivo.
        if (error is not null)
            return new { paths = Array.Empty<string>(), failed = ids.Select(id => new { id, error }).ToList() };
        var byId = catalog.Sounds
            .GroupBy(sound => sound.Id, StringComparer.Ordinal)
            .ToDictionary(group => group.Key, group => group.First(), StringComparer.Ordinal);
        var outcomes = new Outcome[wanted.Count];
        await Parallel.ForEachAsync(
            Enumerable.Range(0, wanted.Count),
            new ParallelOptions { MaxDegreeOfParallelism = MaxParallel, CancellationToken = ct },
            async (index, token) =>
            {
                var id = wanted[index];
                if (!byId.TryGetValue(id, out var sound)) outcomes[index] = new Outcome(null, "Ese sonido no está en el catálogo.");
                else if (Existing(soundFolder, sound) is { } already) outcomes[index] = new Outcome(already, null);
                else outcomes[index] = await FetchAsync(soundFolder, sound, catalog.Base!, token);
            });
        var paths = new List<string>();
        var failed = new List<object>();
        for (var index = 0; index < wanted.Count; index++)
        {
            if (outcomes[index].Path is { } path) paths.Add(path);
            else failed.Add(new { id = wanted[index], error = outcomes[index].Error ?? "No se pudo descargar." });
        }
        failed.AddRange(extra);
        return new { paths, failed };
    }

    private static List<string> ReadIds(JsonElement requested)
    {
        if (requested.ValueKind != JsonValueKind.Array) throw new InvalidOperationException("No se indicaron sonidos que descargar.");
        var ids = new List<string>();
        foreach (var item in requested.EnumerateArray())
        {
            if (item.ValueKind != JsonValueKind.String) continue;
            var id = item.GetString();
            if (string.IsNullOrEmpty(id) || ids.Contains(id, StringComparer.Ordinal)) continue;
            ids.Add(id);
        }
        return ids;
    }

    private static Uri BuildUrl(Uri baseUri, string file)
    {
        var encoded = string.Join("/", file.Split('/').Select(Uri.EscapeDataString));
        var url = new Uri(baseUri, encoded);
        if (!url.AbsoluteUri.StartsWith(baseUri.AbsoluteUri, StringComparison.OrdinalIgnoreCase))
            throw new RemoteSoundException("La dirección del sonido se sale de la carpeta del catálogo.");
        return url;
    }

    private static async Task<HttpResponseMessage> FollowAsync(HttpClient client, Uri url, Uri baseUri, CancellationToken ct)
    {
        var current = url;
        for (var hop = 0; hop < MaxRedirects; hop++)
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, current);
            var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
            if (!IsRedirect(response.StatusCode)) return response;
            var location = response.Headers.Location;
            response.Dispose();
            if (location is null) throw new RemoteSoundException("El servidor no dijo a dónde redirigir.");
            var next = location.IsAbsoluteUri ? location : new Uri(current, location);
            if (!AllowedRedirect(baseUri, next)) throw new RemoteSoundException("El servidor redirigió a una dirección no permitida.");
            current = next;
        }
        throw new RemoteSoundException("El servidor redirigió demasiadas veces.");
    }

    private static bool IsRedirect(HttpStatusCode code) => code is
        HttpStatusCode.MovedPermanently or HttpStatusCode.Found or HttpStatusCode.SeeOther or
        HttpStatusCode.TemporaryRedirect or HttpStatusCode.PermanentRedirect;

    private static bool AllowedRedirect(Uri baseUri, Uri next)
    {
        if (next.Scheme.Equals(Uri.UriSchemeHttps, StringComparison.OrdinalIgnoreCase)) return true;
        if (!next.Scheme.Equals(Uri.UriSchemeHttp, StringComparison.OrdinalIgnoreCase)) return false;
        return next.Host.Equals(baseUri.Host, StringComparison.OrdinalIgnoreCase);
    }

    private static async Task<Outcome> FetchAsync(string soundFolder, Sound sound, Uri baseUri, CancellationToken ct)
    {
        var destination = Path.Combine(soundFolder, sound.Group, sound.Name + Path.GetExtension(sound.Id));
        var part = destination + ".parte";
        try
        {
            Directory.CreateDirectory(Path.GetDirectoryName(destination)!);
            using var handler = new HttpClientHandler { AllowAutoRedirect = false };
            using var client = new HttpClient(handler) { Timeout = Timeout.InfiniteTimeSpan };
            using var response = await FollowAsync(client, BuildUrl(baseUri, sound.Id), baseUri, ct);
            response.EnsureSuccessStatusCode();
            if (response.Content.Headers.ContentLength is { } announced && announced > sound.Bytes)
                throw new RemoteSoundException("El archivo pesa más de lo que dice el catálogo.");
            await using (var output = new FileStream(part, FileMode.Create, FileAccess.Write, FileShare.None))
            await using (var input = await response.Content.ReadAsStreamAsync(ct))
            {
                var buffer = new byte[81920];
                long total = 0;
                int read;
                while ((read = await input.ReadAsync(buffer, ct)) > 0)
                {
                    total += read;
                    if (total > sound.Bytes) throw new RemoteSoundException("El archivo pesa más de lo que dice el catálogo.");
                    await output.WriteAsync(buffer.AsMemory(0, read), ct);
                }
            }
            if (new FileInfo(part).Length != sound.Bytes)
                throw new RemoteSoundException("El archivo no tiene el tamaño que dice el catálogo.");
            if (!string.Equals(await Sha256Async(part, ct), sound.Sha256, StringComparison.Ordinal))
                throw new RemoteSoundException("El archivo no coincide con el catálogo.");
            File.Move(part, destination, overwrite: true);
            return new Outcome(Path.GetFullPath(destination), null);
        }
        catch (RemoteSoundException error)
        {
            return new Outcome(null, error.Message);
        }
        catch (HttpRequestException)
        {
            return new Outcome(null, "No se pudo descargar. Revisa la conexión.");
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            return new Outcome(null, "No se pudo guardar el sonido en la biblioteca.");
        }
        finally
        {
            try
            {
                if (File.Exists(part)) File.Delete(part);
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException)
            {
                // Si no se puede borrar, el .parte se sobrescribe en el siguiente intento.
            }
        }
    }

    private static async Task<string> Sha256Async(string path, CancellationToken ct)
    {
        await using var stream = File.OpenRead(path);
        var hash = await SHA256.HashDataAsync(stream, ct);
        return Convert.ToHexStringLower(hash);
    }

    /// <summary>El sonido ya está en la biblioteca si existe su grupo y su nombre con cualquier audio.</summary>
    private static string? Existing(string soundFolder, Sound sound)
    {
        var place = Path.Combine(soundFolder, sound.Group);
        if (!Directory.Exists(place)) return null;
        foreach (var file in Directory.EnumerateFiles(place))
        {
            if (!Path.GetFileNameWithoutExtension(file).Equals(sound.Name, StringComparison.OrdinalIgnoreCase)) continue;
            if (SoundLibrary.Formats.Contains(Path.GetExtension(file), StringComparer.OrdinalIgnoreCase))
                return Path.GetFullPath(file);
        }
        return null;
    }

    private static string? CatalogPath(string soundFolder)
    {
        var chosen = Environment.GetEnvironmentVariable("PRIMECUT_REMOTE_SOUNDS");
        if (!string.IsNullOrWhiteSpace(chosen)) return File.Exists(chosen) ? chosen : null;
        var user = Path.Combine(soundFolder, "sonidos-remotos.json");
        if (File.Exists(user)) return user;
        var beside = Path.Combine(AppContext.BaseDirectory, "sonidos-remotos.json");
        return File.Exists(beside) ? beside : null;
    }

    private static Catalog Load(string soundFolder, out string? error)
    {
        error = null;
        var path = CatalogPath(soundFolder);
        if (path is null) return new Catalog(null, []);
        string json;
        try
        {
            json = File.ReadAllText(path);
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            error = "No se pudo leer el catálogo de sonidos remotos.";
            return new Catalog(null, []);
        }
        try
        {
            using var document = JsonDocument.Parse(json);
            var root = document.RootElement;
            if (root.ValueKind != JsonValueKind.Object)
            {
                error = "El catálogo de sonidos remotos no es válido.";
                return new Catalog(null, []);
            }
            if (!root.TryGetProperty("version", out var version) || !version.TryGetInt32(out var number) || number != 1)
            {
                error = "El catálogo de sonidos remotos no tiene la versión 1.";
                return new Catalog(null, []);
            }
            var baseUri = root.TryGetProperty("base", out var baseValue) && baseValue.ValueKind == JsonValueKind.String
                ? ParseBase(baseValue.GetString())
                : null;
            if (baseUri is null)
            {
                error = "La dirección base del catálogo de sonidos remotos no es válida.";
                return new Catalog(null, []);
            }
            var sounds = new List<Sound>();
            if (root.TryGetProperty("sounds", out var list) && list.ValueKind == JsonValueKind.Array)
                foreach (var item in list.EnumerateArray())
                    if (ParseSound(item) is { } sound) sounds.Add(sound);
            return new Catalog(baseUri, sounds);
        }
        catch (JsonException)
        {
            error = "El catálogo de sonidos remotos no es un JSON válido.";
            return new Catalog(null, []);
        }
    }

    private static Uri? ParseBase(string? text)
    {
        if (string.IsNullOrWhiteSpace(text)) return null;
        if (!Uri.TryCreate(text.Trim(), UriKind.Absolute, out var uri)) return null;
        var secure = uri.Scheme.Equals(Uri.UriSchemeHttps, StringComparison.OrdinalIgnoreCase);
        var local = uri.Scheme.Equals(Uri.UriSchemeHttp, StringComparison.OrdinalIgnoreCase)
            && (uri.Host.Equals("localhost", StringComparison.OrdinalIgnoreCase) || uri.Host == "127.0.0.1");
        if (!secure && !local) return null;
        if (uri.UserInfo.Length > 0 || uri.Query.Length > 0 || uri.Fragment.Length > 0) return null;
        var absolute = uri.AbsoluteUri;
        if (!absolute.EndsWith('/')) absolute += "/";
        return new Uri(absolute);
    }

    private static Sound? ParseSound(JsonElement item)
    {
        if (item.ValueKind != JsonValueKind.Object) return null;
        if (!TryString(item, "group", out var group) || !ValidName(group)) return null;
        if (!TryString(item, "name", out var name) || !ValidName(name)) return null;
        if (!TryString(item, "file", out var file) || !ValidFile(file)) return null;
        if (!item.TryGetProperty("bytes", out var bytesValue) || !bytesValue.TryGetInt64(out var bytes) || bytes <= 0 || bytes > MaxBytes)
            return null;
        if (!TryString(item, "sha256", out var sha256) || !ValidSha256(sha256)) return null;
        return new Sound(file, group, name, bytes, sha256);
    }

    private static bool TryString(JsonElement item, string name, out string value)
    {
        value = "";
        if (!item.TryGetProperty(name, out var property) || property.ValueKind != JsonValueKind.String) return false;
        value = property.GetString() ?? "";
        return value.Length > 0;
    }

    /// <summary>Un nombre de archivo válido en Windows, sin extensión.</summary>
    private static bool ValidName(string value)
    {
        if (value.Length is 0 or > 120) return false;
        if (value is "." or "..") return false;
        if (value.EndsWith('.') || value.EndsWith(' ')) return false;
        foreach (var letter in value)
            if (char.IsControl(letter) || letter is '/' or '\\' or ':' or '*' or '?' or '"' or '<' or '>' or '|')
                return false;
        return !ReservedNames.Contains(value);
    }

    /// <summary>Ruta relativa con «/», sin segmentos peligrosos y con una extensión de audio.</summary>
    private static bool ValidFile(string file)
    {
        if (file.Length == 0 || file.Contains('\\') || file.Contains(':')) return false;
        var parts = file.Split('/');
        if (parts.Any(part => part.Length == 0 || part is "." or "..")) return false;
        var extension = Path.GetExtension(parts[^1]);
        return extension.Length > 0 && SoundLibrary.Formats.Contains(extension, StringComparer.OrdinalIgnoreCase);
    }

    private static bool ValidSha256(string value) =>
        value.Length == 64 && value.All(letter => letter is >= '0' and <= '9' or >= 'a' and <= 'f');

    private sealed record Sound(string Id, string Group, string Name, long Bytes, string Sha256);

    private sealed record Catalog(Uri? Base, IReadOnlyList<Sound> Sounds);

    private sealed record Outcome(string? Path, string? Error);

    private sealed class RemoteSoundException(string message) : Exception(message);
}
