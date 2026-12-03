using System.Buffers;
using System.Diagnostics;
using System.Globalization;
using System.Threading.Channels;
using Microsoft.ML.OnnxRuntime;

namespace PrimeCut.Engine;

/// <param name="Detail">Lado corto de la imagen que ve el modelo: más es más fino y más lento (352 por defecto; 256 a 512).</param>
/// <param name="MaxSide">Lado largo del recorte que se escribe; si el video es mayor, se escribe más pequeño (se estira al usarlo).</param>
/// <param name="Reach">Cuadros a cada lado que se mezclan para que no parpadee (0 lo apaga).</param>
public sealed record MatteOptions(int Detail = 352, int MaxSide = 1280, int Reach = 2, int Threads = 0);

public sealed record MatteResult(int Frames, int Width, int Height, double Fps, TimeSpan Elapsed, int ModelWidth, int ModelHeight);

/// <summary>
/// Quitar el fondo de una persona: analiza el video UNA vez y escribe el recorte (matte) como un video en gris,
/// un cuadro por cada cuadro del original: blanco es persona, negro es fondo y los grises, bordes (pelo, manos,
/// telas finas). La vista previa y la exportación lo usan como transparencia del clip.
/// Modelo: MODNet (Apache-2.0) en onnxruntime, en la CPU y sin conexión. Cada cuadro pasa por el modelo, se mezcla
/// con los vecinos donde la imagen no cambió y se afina con el propio cuadro (filtro guiado).
/// </summary>
public static class Matting
{
    /// <summary>Sube si cambia el modelo o la forma de calcularlo: lo analizado antes deja de valer.</summary>
    public const int Version = 1;

    public const string ModelFile = "modnet.onnx";

    /// <summary>Dónde está el modelo: junto a la aplicación (carpeta «models»), o el que diga PRIMECUT_MODELOS.</summary>
    public static string? FindModel()
    {
        var folders = new List<string>();
        if (Environment.GetEnvironmentVariable("PRIMECUT_MODELOS") is { Length: > 0 } custom) folders.Add(custom);
        folders.Add(Path.Combine(AppContext.BaseDirectory, "models"));
        folders.Add(AppContext.BaseDirectory);
        return folders.Select(f => Path.Combine(f, ModelFile)).FirstOrDefault(File.Exists);
    }

    public static bool Available => FindModel() is not null;

    /// <summary>La medida del recorte que se escribe: la del video, o más pequeña si pasa de `maxSide`; pares.</summary>
    public static (int Width, int Height) OutputSize(int width, int height, int maxSide)
    {
        var scale = Math.Min(1.0, (double)maxSide / Math.Max(width, height));
        return (Even(width * scale), Even(height * scale));
    }

    /// <summary>La medida que ve el modelo: el lado corto a `detail`, el otro en proporción y múltiplo de 32.</summary>
    public static (int Width, int Height) ModelSize(int width, int height, int detail)
    {
        static int Round32(double v) => Math.Max(64, (int)Math.Round(v / 32) * 32);
        return width <= height
            ? (Round32(detail), Round32((double)height * detail / width))
            : (Round32((double)width * detail / height), Round32(detail));
    }

    private static int Even(double v) => Math.Max(2, (int)Math.Round(v / 2) * 2);

    /// <summary>Cadencias habituales (incluidas las de 1001), igual que al exportar.</summary>
    private static string RateText(double fps)
    {
        if (fps <= 0 || fps > 240) fps = 30;
        foreach (var (n, d) in new[] { (24000, 1001), (24, 1), (25, 1), (30000, 1001), (30, 1), (48, 1), (50, 1), (60000, 1001), (60, 1) })
            if (Math.Abs(fps - (double)n / d) < 0.012) return $"{n}/{d}";
        return Math.Max(1, Math.Round(fps)).ToString(CultureInfo.InvariantCulture);
    }

    private sealed record Frame(byte[] Rgb, byte[] Small, float[] Alpha);

    public static async Task<MatteResult> RunAsync(
        string source, MediaSummary media, string output, MatteOptions? options = null,
        IProgress<double>? progress = null, CancellationToken ct = default)
    {
        options ??= new MatteOptions();
        var model = FindModel() ?? throw new FFmpegException("Falta el modelo de recorte (models/modnet.onnx).");
        if (media.IsAudioOnly) throw new FFmpegException("Solo se quita el fondo de un video o una foto.");
        // Una foto: un solo cuadro, escrito como imagen en gris.
        var still = media.IsImage;
        var watch = Stopwatch.StartNew();
        var (w, h) = OutputSize(media.Width, media.Height, Math.Clamp(options.MaxSide, 256, 3840));
        var (tw, th) = ModelSize(w, h, Math.Clamp(options.Detail, 128, 768));
        var rate = RateText(media.Fps);
        var expected = Math.Max(1, (int)Math.Ceiling(media.Duration * (media.Fps > 0 ? media.Fps : 30)));

        var tone = media.IsHdr ? MediaSummary.ToneMap + "," : "";
        var pace = still ? "" : $"fps={rate}:start_time={FFmpeg.Seconds(media.VideoStart)},";
        var decoder = Start(["-hide_banner", "-loglevel", "error", "-nostdin", "-i", source, "-map", "0:v:0", "-an", "-sn", "-dn",
            "-vf", $"{tone}{pace}scale={w}:{h}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"],
            input: false);
        Process? encoder = null;
        var temp = output + ".part";
        try
        {
            Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(output))!);
            string[] write = still
                ? ["-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "gray", "-s", $"{w}x{h}", "-i", "pipe:0", "-frames:v", "1", "-c:v", "png", "-f", "image2", "-update", "1", temp]
                : ["-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "gray", "-s", $"{w}x{h}", "-framerate", rate, "-i", "pipe:0",
                    "-vf", "scale=in_range=full:out_range=limited,format=yuv420p", "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", "-g", "30",
                    "-color_range", "tv", "-metadata", $"comment=primecut-matte v{Version} modnet detail={options.Detail}", "-movflags", "+faststart", "-f", "mp4", temp];
            encoder = Start(write, input: true);
            using var stop = ct.Register(() =>
            {
                Kill(decoder);
                Kill(encoder);
            });
            var decoderErrors = decoder.StandardError.ReadToEndAsync(CancellationToken.None);
            var encoderErrors = encoder.StandardError.ReadToEndAsync(CancellationToken.None);

            var channel = Channel.CreateBounded<Frame>(new BoundedChannelOptions(4) { SingleReader = true, SingleWriter = true });
            var threads = options.Threads > 0 ? options.Threads : Math.Max(1, Environment.ProcessorCount - (Environment.ProcessorCount >= 4 ? 1 : 0));

            // Productor: decodifica, lleva cada cuadro a la medida del modelo y lo pasa por él.
            var produce = Task.Run(async () =>
            {
                try
                {
                    using var session = new InferenceSession(model, new SessionOptions
                    {
                        GraphOptimizationLevel = GraphOptimizationLevel.ORT_ENABLE_ALL,
                        IntraOpNumThreads = threads,
                        InterOpNumThreads = 1,
                    });
                    var inputName = session.InputNames[0];
                    var outputName = session.OutputNames[0];
                    var input = new float[3 * tw * th];
                    var frameBytes = w * h * 3;
                    var stream = decoder.StandardOutput.BaseStream;
                    using var run = new RunOptions();
                    while (true)
                    {
                        ct.ThrowIfCancellationRequested();
                        var rgb = ArrayPool<byte>.Shared.Rent(frameBytes);
                        var read = 0;
                        while (read < frameBytes)
                        {
                            var got = await stream.ReadAsync(rgb.AsMemory(read, frameBytes - read), ct);
                            if (got == 0) break;
                            read += got;
                        }
                        if (read < frameBytes)
                        {
                            ArrayPool<byte>.Shared.Return(rgb);
                            break;
                        }
                        var small = new byte[tw * th * 3];
                        MattePixels.ToModel(rgb, w, h, tw, th, input, small);
                        var alpha = new float[tw * th];
                        using (var value = OrtValue.CreateTensorValueFromMemory(input, [1, 3, th, tw]))
                        using (var results = session.Run(run, new Dictionary<string, OrtValue> { [inputName] = value }, [outputName]))
                            results[0].GetTensorDataAsSpan<float>().CopyTo(alpha);
                        await channel.Writer.WriteAsync(new Frame(rgb, small, alpha), ct);
                    }
                    channel.Writer.TryComplete();
                }
                catch (Exception e)
                {
                    channel.Writer.TryComplete(e);
                }
            }, CancellationToken.None);

            // Consumidor: mezcla con los vecinos, afina el borde con el cuadro y lo manda al codificador.
            var frames = 0;
            var window = new List<Frame>();
            var scratch = new MattePixels.Scratch(w, h);
            var mixed = new float[tw * th];
            var big = new float[w * h];
            var luma = new float[w * h];
            var refined = new float[w * h];
            var bytes = new byte[w * h];
            var radius = Math.Max(2, (int)Math.Round(Math.Max(w, h) / 160.0));
            var reach = still ? 0 : Math.Clamp(options.Reach, 0, 4);
            var writer = encoder.StandardInput.BaseStream;
            var center = 0;

            async Task Emit(int at)
            {
                var frame = window[at];
                var smalls = window.Select(f => f.Small).ToList();
                var alphas = window.Select(f => f.Alpha).ToList();
                MattePixels.Blend(smalls, alphas, at, reach, tw * th, mixed);
                MattePixels.Upscale(mixed, tw, th, big, w, h);
                MattePixels.Luma(frame.Rgb, w * h, luma);
                MattePixels.Guided(luma, big, w, h, radius, 1e-4f, scratch, refined);
                for (var i = 0; i < bytes.Length; i++) bytes[i] = (byte)(refined[i] * 255f + 0.5f);
                await writer.WriteAsync(bytes, ct);
                frames++;
                progress?.Report(Math.Min(0.99, (double)frames / expected));
            }

            await foreach (var frame in channel.Reader.ReadAllAsync(ct))
            {
                window.Add(frame);
                // El cuadro central se saca cuando ya tiene `reach` vecinos por delante.
                while (center < window.Count && window.Count - 1 - center >= reach)
                {
                    await Emit(center);
                    center++;
                    // Se olvidan los cuadros que ya no son vecinos de nadie.
                    while (center > reach)
                    {
                        ArrayPool<byte>.Shared.Return(window[0].Rgb);
                        window.RemoveAt(0);
                        center--;
                    }
                }
            }
            await produce;
            for (; center < window.Count; center++) await Emit(center);
            foreach (var frame in window) ArrayPool<byte>.Shared.Return(frame.Rgb);
            window.Clear();

            writer.Close();
            await Task.WhenAll(encoder.WaitForExitAsync(ct), decoder.WaitForExitAsync(ct));
            if (frames == 0) throw new FFmpegException($"No se pudo leer el video: {(await decoderErrors).Trim()}");
            if (encoder.ExitCode != 0) throw new FFmpegException($"No se pudo escribir el recorte: {(await encoderErrors).Trim()}");
            File.Move(temp, output, overwrite: true);
            progress?.Report(1);
            return new MatteResult(frames, w, h, media.Fps, watch.Elapsed, tw, th);
        }
        catch (OperationCanceledException)
        {
            throw;
        }
        catch (Exception e) when (ct.IsCancellationRequested)
        {
            throw new OperationCanceledException("Cancelado.", e, ct);
        }
        finally
        {
            Kill(decoder);
            if (encoder is not null) Kill(encoder);
            decoder.Dispose();
            encoder?.Dispose();
            try
            {
                File.Delete(temp);
            }
            catch (IOException)
            {
            }
        }
    }

    private static Process Start(string[] args, bool input)
    {
        var info = new ProcessStartInfo(FFmpeg.Ffmpeg)
        {
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardError = true,
            RedirectStandardInput = input,
            RedirectStandardOutput = !input,
        };
        foreach (var arg in args) info.ArgumentList.Add(arg);
        return Process.Start(info) ?? throw new FFmpegException("No se pudo abrir FFmpeg.");
    }

    private static void Kill(Process process)
    {
        try
        {
            if (!process.HasExited) process.Kill(entireProcessTree: true);
        }
        catch (Exception e) when (e is InvalidOperationException or System.ComponentModel.Win32Exception)
        {
            // Ya había terminado.
        }
    }
}
