using PrimeCut.Engine;

namespace PrimeCut.Cli;

/// <summary>Compara el archivo exportado con lo que el plan dice que debe contener.</summary>
public static class Verifier
{
    private const int Width = 160, Height = 90, FrameBytes = Width * Height;

    public static async Task<bool> RunAsync(
        ExportPlan plan, string output, bool beeps, AudioMix? mix = null, IReadOnlyList<MediaInfo>? sources = null)
    {
        var ok = true;

        // 1. Todo el archivo se decodifica sin errores.
        try
        {
            await FFmpeg.RunAsync(["-xerror", "-i", output, "-f", "null", "-"]);
            Console.WriteLine("decodificación: sin errores");
        }
        catch (FFmpegException e)
        {
            var message = e.Message.Length > 300 ? e.Message[..300] + "…" : e.Message;
            Console.WriteLine($"decodificación: FALLA {message}");
            ok = false;
        }

        // 2. Cada cuadro es el que toca.
        var originals = new Dictionary<string, List<byte[]>>();
        foreach (var source in plan.Video.Select(r => r.Source).Distinct())
            originals[source.Path] = await DecodeAsync(source.Path);
        var exported = await DecodeAsync(output);
        var expected = plan.Video
            .SelectMany(r => Enumerable.Range(r.First, r.End - r.First).Select(frame => (r.Source, Frame: frame)))
            .ToArray();

        var wrong = 0;
        double worst = 0;
        for (var i = 0; i < Math.Min(expected.Length, exported.Count); i++)
        {
            var (source, e) = expected[i];
            var original = originals[source.Path];
            var difference = Difference(exported[i], original[e]);
            worst = Math.Max(worst, difference);
            var previousIsCloser = e > 0 && Difference(exported[i], original[e - 1]) + 0.02 < difference;
            var nextIsCloser = e + 1 < original.Count && Difference(exported[i], original[e + 1]) + 0.02 < difference;
            if (previousIsCloser || nextIsCloser || difference > 6)
            {
                if (wrong < 5) Console.WriteLine($"  cuadro de salida {i}: no coincide con el original {e} (dif {difference:0.00})");
                wrong++;
            }
        }
        Console.WriteLine($"cuadros: esperados {expected.Length}, obtenidos {exported.Count}, erróneos {wrong}, peor diferencia {worst:0.00}/255");
        ok &= wrong == 0 && expected.Length == exported.Count;

        // 3. Los tiempos de la salida avanzan igual que los de los originales.
        var result = await MediaProbe.ProbeAsync(output);
        double clock = 0, drift = 0;
        for (var i = 0; i < Math.Min(expected.Length, result.Frames.Count); i++)
        {
            drift = Math.Max(drift, Math.Abs(result.Frames[i].Time - result.Frames[0].Time - clock));
            clock += expected[i].Source.Frames[expected[i].Frame].Duration;
        }
        Console.WriteLine($"tiempos de video: desviación máxima {drift * 1000:0.0} ms, rotación {result.Video.Rotation}");
        ok &= drift < 0.005 && result.Video.Rotation == plan.Video[0].Source.Video.Rotation;

        // Lo que debe sonar y cuándo: la pista principal seguida y, encima, lo conectado.
        var sounding = new List<(MediaInfo Source, double From, double Duration, double Volume, double At)>();
        if (mix is null)
        {
            double at = 0;
            foreach (var r in plan.Audio)
            {
                sounding.Add((r.Source, r.From, r.Duration, r.Volume, at));
                at += r.Duration;
            }
        }
        else
        {
            MediaInfo Of(AudioPiece piece) => sources!.First(s => s.Path == piece.Path);
            double at = 0;
            foreach (var p in mix.Main)
            {
                sounding.Add((Of(p), p.From, p.Duration, p.Volume, at));
                at += p.Duration;
            }
            foreach (var o in mix.Extra)
                sounding.Add((Of(o.Piece), o.Piece.From, o.Piece.Duration, o.Piece.Volume, o.At));
        }
        if (beeps) ok &= await CheckBeepsAsync(sounding, mix is { Extra.Count: > 0 }, output);

        Console.WriteLine(ok ? "RESULTADO: correcto" : "RESULTADO: FALLA");
        return ok;
    }

    private static async Task<List<byte[]>> DecodeAsync(string path)
    {
        var raw = Path.GetTempFileName();
        try
        {
            await FFmpeg.RunAsync(["-noautorotate", "-i", path, "-map", "0:v:0", "-fps_mode", "passthrough",
                "-vf", $"scale={Width}:{Height}:flags=area,format=gray", "-f", "rawvideo", raw]);
            await using var stream = File.OpenRead(raw);
            var frames = new List<byte[]>();
            while (true)
            {
                var frame = new byte[FrameBytes];
                if (await stream.ReadAtLeastAsync(frame, FrameBytes, throwOnEndOfStream: false) < FrameBytes) return frames;
                frames.Add(frame);
            }
        }
        finally
        {
            File.Delete(raw);
        }
    }

    private static double Difference(byte[] a, byte[] b)
    {
        long sum = 0;
        for (var i = 0; i < a.Length; i++) sum += Math.Abs(a[i] - b[i]);
        return (double)sum / a.Length;
    }

    /// <summary>El material de prueba tiene un pitido de amplitud 0,8 en cada segundo exacto.</summary>
    private static async Task<bool> CheckBeepsAsync(
        List<(MediaInfo Source, double From, double Duration, double Volume, double At)> sounding, bool mixed, string output)
    {
        const int Rate = 48000;
        var raw = Path.GetTempFileName();
        try
        {
            await FFmpeg.RunAsync(["-i", output, "-map", "0:a:0", "-ac", "1", "-ar", $"{Rate}", "-f", "s16le", raw]);
            var bytes = await File.ReadAllBytesAsync(raw);
            int Level(int i) => i < 0 || i >= bytes.Length / 2 ? 0 : Math.Abs((int)BitConverter.ToInt16(bytes, i * 2));

            var heard = new List<double>();
            var lastLoud = -Rate;
            for (var i = 0; i < bytes.Length / 2; i++)
            {
                if (Level(i) < 3000) continue;
                if (i - lastLoud > Rate / 4) heard.Add((double)i / Rate);
                lastLoud = i;
            }

            var expected = new List<(double Time, double Volume)>();
            var silent = new List<(double From, double To)>();
            foreach (var range in sounding)
            {
                // Los pitidos van en segundos exactos contados desde el primer cuadro.
                var origin = range.Source.Frames[0].Time;
                double from = range.From - origin, to = from + range.Duration;
                if (range.Source.Audio is null || range.Volume == 0)
                {
                    // Con pistas mezcladas otra puede sonar en ese hueco: no se comprueba.
                    if (!mixed) silent.Add((range.At + 0.05, range.At + range.Duration - 0.05));
                }
                else
                    // Se ignoran los pitidos pegados al borde, que el corte deja a medias.
                    for (var second = Math.Ceiling(from + 0.03); second < to - 0.03; second++)
                        expected.Add((range.At + second - from, range.Volume));
            }

            var errors = expected.Select(b => heard.Count == 0 ? 99 : heard.Min(h => Math.Abs(h - b.Time))).ToList();
            var missing = errors.Count(e => e > 0.05);
            var worst = errors.Where(e => e <= 0.05).DefaultIfEmpty(0).Max();
            var wrongVolume = expected.Count(b =>
            {
                var peak = Enumerable.Range((int)(b.Time * Rate), Rate / 50).Max(Level) / 32767.0;
                return Math.Abs(peak - Math.Min(1, 0.8 * b.Volume)) > 0.15 * b.Volume + 0.03;
            });
            var noisy = heard.Count(h => silent.Any(s => h > s.From && h < s.To));
            Console.WriteLine($"audio: {expected.Count} pitidos esperados, {missing} sin encontrar, peor desfase {worst * 1000:0.0} ms, " +
                $"volumen incorrecto {wrongVolume}, sonidos donde debe haber silencio {noisy}");
            return missing == 0 && worst < 0.02 && wrongVolume == 0 && noisy == 0;
        }
        finally
        {
            File.Delete(raw);
        }
    }
}
