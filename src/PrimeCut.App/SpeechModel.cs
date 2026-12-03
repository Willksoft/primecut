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

    public static async Task DownloadAsync(CancellationToken ct)
    {
        var target = FilePath;
        Directory.CreateDirectory(Path.GetDirectoryName(target)!);
        var part = target + ".part";
        using var client = new HttpClient { Timeout = Timeout.InfiniteTimeSpan };
        try
        {
            using var response = await client.GetAsync(Url, HttpCompletionOption.ResponseHeadersRead, ct);
            response.EnsureSuccessStatusCode();
            var expected = response.Content.Headers.ContentLength;
            await using (var output = File.Create(part))
                await response.Content.CopyToAsync(output, ct);
            // Una descarga cortada no debe quedarse como si fuera buena.
            if (expected is { } size && new FileInfo(part).Length != size)
                throw new IOException("La descarga se cortó. Vuelve a intentarlo.");
            File.Move(part, target, overwrite: true);
        }
        catch (HttpRequestException)
        {
            throw new IOException("No se pudo descargar el modelo. Revisa la conexión.");
        }
        finally
        {
            if (File.Exists(part)) File.Delete(part);
        }
    }
}
