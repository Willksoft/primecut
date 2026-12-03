using System.IO;
using System.IO.Pipes;
using System.Text;
using System.Text.Json;

namespace PrimeCut.App;

/// <summary>
/// Canal por el que una IA maneja la aplicación abierta: una tubería con nombre que solo puede abrir
/// el mismo usuario de Windows (nada de red). Cada conexión trae una orden en una línea de JSON y se
/// le contesta con otra. Apagado de fábrica: lo enciende la persona en los ajustes.
/// </summary>
public sealed class AiBridge(Func<JsonElement, Task<object?>> handle) : IDisposable
{
    public static string PipeName =>
        Environment.GetEnvironmentVariable("PRIMECUT_PIPE") is { Length: > 0 } own ? own : "PrimeCutPro.IA";

    private CancellationTokenSource? running;

    public void Set(bool on)
    {
        if (on == running is not null) return;
        if (!on)
        {
            running!.Cancel();
            running = null;
            return;
        }
        running = new CancellationTokenSource();
        _ = ListenAsync(running.Token);
    }

    /// <summary>Se llama desde la ventana: todo sigue en su hilo, una orden cada vez.</summary>
    private async Task ListenAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            try
            {
                await using var pipe = new NamedPipeServerStream(
                    PipeName, PipeDirection.InOut, 1, PipeTransmissionMode.Byte, PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
                await pipe.WaitForConnectionAsync(ct);
                using var reader = new StreamReader(pipe, new UTF8Encoding(false), false, 65536, leaveOpen: true);
                if (await reader.ReadLineAsync(ct) is not { Length: > 0 } line) continue;
                var answer = Encoding.UTF8.GetBytes(await AnswerAsync(line, ct) + "\n");
                await pipe.WriteAsync(answer, ct);
                await pipe.FlushAsync(ct);
                // Se espera a que el otro lado cierre: así no se corta la respuesta a medias.
                using var patience = CancellationTokenSource.CreateLinkedTokenSource(ct);
                patience.CancelAfter(TimeSpan.FromSeconds(10));
                try
                {
                    while (await pipe.ReadAsync(new byte[256], patience.Token) > 0) { }
                }
                catch (OperationCanceledException) when (!ct.IsCancellationRequested) { }
            }
            catch (OperationCanceledException)
            {
                return;
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException)
            {
                // Quien llamaba se fue, u otra ventana ya está escuchando: se vuelve a probar.
                try { await Task.Delay(1000, ct); }
                catch (OperationCanceledException) { return; }
            }
        }
    }

    private async Task<string> AnswerAsync(string line, CancellationToken ct)
    {
        try
        {
            using var order = JsonDocument.Parse(line);
            var data = await handle(order.RootElement.Clone());
            ct.ThrowIfCancellationRequested();
            return JsonSerializer.Serialize(new { ok = true, datos = data });
        }
        catch (Exception error) when (error is not OperationCanceledException)
        {
            return JsonSerializer.Serialize(new { ok = false, error = error.Message });
        }
    }

    public void Dispose() => Set(false);
}
