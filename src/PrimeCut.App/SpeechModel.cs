using System.IO;
using System.Net.Http;

namespace PrimeCut.App;

/// <summary>El modelo de voz de los subtítulos automáticos. Se descarga una vez, solo si el usuario lo pide.</summary>
internal static class SpeechModel
{
    public const string Name = "ggml-base";
    public const int Megabytes = 148;
    private const string Url = "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin";

    public static string FilePath =>
        Environment.GetEnvironmentVariable("PRIMECUT_MODEL") is { Length: > 0 } chosen
            ? chosen
            : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Prime Cut Pro", "Models", Name + ".bin");

    public static bool Ready => File.Exists(FilePath);

    /// <summary>Sin recibir nada en este tiempo, la conexión se da por atascada y se sigue con otra.</summary>
    private static readonly TimeSpan Stall = TimeSpan.FromSeconds(20);

    public static async Task DownloadAsync(CancellationToken ct)
    {
        var target = FilePath;
        Directory.CreateDirectory(Path.GetDirectoryName(target)!);
        var part = target + ".part";
        using var client = new HttpClient { Timeout = Timeout.InfiniteTimeSpan };
        try
        {
            File.Delete(part);
            for (var attempt = 1; ; attempt++)
            {
                try
                {
                    await ReceiveAsync(client, part, ct);
                    break;
                }
                catch (Exception e) when (attempt < 5 && !ct.IsCancellationRequested && e is (HttpRequestException or IOException or OperationCanceledException))
                {
                    // Lo ya bajado se queda: el intento siguiente sigue desde ahí.
                    Registro.Escribir("modelo de voz", $"intento {attempt}: {e.Message}");
                    await Task.Delay(TimeSpan.FromSeconds(attempt), ct);
                }
            }
            File.Move(part, target, overwrite: true);
        }
        catch (Exception e) when (!ct.IsCancellationRequested && e is (HttpRequestException or OperationCanceledException))
        {
            Registro.Escribir("modelo de voz", e.Message);
            throw new IOException("No se pudo descargar el modelo. Revisa la conexión.");
        }
        finally
        {
            if (File.Exists(part)) File.Delete(part);
        }
    }

    /// <summary>Baja lo que falte del archivo. Si la conexión se corta o se atasca, falla y deja lo que llegó.</summary>
    private static async Task ReceiveAsync(HttpClient client, string part, CancellationToken ct)
    {
        using var quiet = CancellationTokenSource.CreateLinkedTokenSource(ct);
        quiet.CancelAfter(Stall);
        var had = File.Exists(part) ? new FileInfo(part).Length : 0;
        using var request = new HttpRequestMessage(HttpMethod.Get, Url);
        if (had > 0) request.Headers.Range = new System.Net.Http.Headers.RangeHeaderValue(had, null);
        using var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, quiet.Token);
        response.EnsureSuccessStatusCode();
        // Un servidor que no sabe seguir lo manda entero otra vez.
        var follows = response.StatusCode == System.Net.HttpStatusCode.PartialContent;
        var expected = response.Content.Headers.ContentLength + (follows ? had : 0);
        await using (var output = new FileStream(part, follows ? FileMode.Append : FileMode.Create))
        await using (var input = await response.Content.ReadAsStreamAsync(quiet.Token))
        {
            var chunk = new byte[1 << 17];
            int got;
            while ((got = await input.ReadAsync(chunk, quiet.Token)) > 0)
            {
                await output.WriteAsync(chunk.AsMemory(0, got), ct);
                quiet.CancelAfter(Stall);
            }
        }
        // Una descarga cortada no debe quedarse como si fuera buena.
        if (expected is { } size && new FileInfo(part).Length != size)
            throw new IOException("La descarga se cortó. Vuelve a intentarlo.");
    }
}
