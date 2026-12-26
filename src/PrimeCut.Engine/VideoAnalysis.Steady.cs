using System.Globalization;

namespace PrimeCut.Engine;

/// <summary>
/// El estabilizador propio, para los FFmpeg sin vid.stab (el que va dentro de la versión de Mac): mide cuánto se mueve y
/// gira la cámara en cada cuadro, suaviza ese recorrido y devuelve cada cuadro a su sitio, con el zoom justo para que no
/// asomen los bordes.
/// </summary>
public static partial class VideoAnalysis
{
    /// <summary>Lo que se mueve (en píxeles) y gira (en radianes) lo que se ve.</summary>
    private readonly record struct Move(double X, double Y, double Angle)
    {
        public static Move operator +(Move a, Move b) => new(a.X + b.X, a.Y + b.Y, a.Angle + b.Angle);
        public static Move operator -(Move a, Move b) => new(a.X - b.X, a.Y - b.Y, a.Angle - b.Angle);
        public static Move operator *(Move a, double by) => new(a.X * by, a.Y * by, a.Angle * by);
    }

    /// <summary>Más zoom que este ablanda la imagen: si el temblor pide más, se corrige menos.</summary>
    private const double MostZoom = 1.25;

    public static async Task SteadyAsync(string source, MediaSummary media, int smoothing, string output, CancellationToken ct = default)
    {
        var (w, h) = (media.Width / 2 * 2, media.Height / 2 * 2);
        var rate = media.Fps > 0 ? media.Fps : 30;
        var (sw, sh) = (480, Math.Max(64, (int)Math.Round(480.0 * h / w / 2) * 2));

        // 1. Por dónde va la cámara, en píxeles del cuadro entero.
        List<Move> path = [];
        byte[]? before = null;
        await foreach (var frame in FramesAsync(source, media, 0, media.Duration + 1, rate, sw, sh, "gray", ct))
        {
            path.Add(before is null ? default : path[^1] + CameraMove(before, frame, sw, sh, (double)w / sw));
            before = [.. frame];
        }
        if (path.Count == 0) throw new FFmpegException("No se pudo leer el video.");

        // 2. Cuánto hay que devolver cada cuadro y el zoom que lo tapa.
        var fixes = Smooth(path, smoothing);
        var zoom = Math.Min(MostZoom, fixes.Max(fix => Cover(fix, w, h)));
        for (var i = 0; i < fixes.Length; i++)
            while (Cover(fixes[i], w, h) > zoom + 1e-6) fixes[i] *= 0.95;

        // 3. Cada cuadro, a su sitio.
        var size = string.Create(CultureInfo.InvariantCulture, $"{w}x{h}");
        using var writer = Open(
            ["-f", "rawvideo", "-pix_fmt", "yuv420p", "-s", size, "-r", FFmpeg.Seconds(rate), "-i", "pipe:0", "-i", source,
             "-map", "0:v:0", "-map", "1:a:0?", "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-pix_fmt", "yuv420p", "-g", "30", "-c:a", "copy", output],
            write: true);
        var errors = writer.StandardError.ReadToEndAsync(ct);
        using var stop = ct.Register(() => Kill(writer));
        var placed = new byte[w * h * 3 / 2];
        var at = 0;
        await foreach (var frame in FramesAsync(source, media, 0, media.Duration + 1, rate, w, h, "yuv420p", ct))
        {
            var fix = fixes[Math.Min(at++, fixes.Length - 1)];
            var half = fix with { X = fix.X / 2, Y = fix.Y / 2 };
            Place(frame, placed, 0, w, h, fix, zoom);
            Place(frame, placed, w * h, w / 2, h / 2, half, zoom);
            Place(frame, placed, w * h + w * h / 4, w / 2, h / 2, half, zoom);
            await writer.StandardInput.BaseStream.WriteAsync(placed, ct);
        }
        writer.StandardInput.Close();
        await writer.WaitForExitAsync(ct);
        if (writer.ExitCode != 0) throw new FFmpegException($"No se pudo estabilizar: {(await errors).Trim()}");
    }

    /// <summary>Lo que se movió la cámara entre dos cuadros pequeños: lo que hace la mayoría de los trozos, no lo que pasa por delante.</summary>
    private static Move CameraMove(byte[] before, byte[] after, int w, int h, double scale)
    {
        long change = 0;
        for (var i = 0; i < before.Length; i += 7) change += Math.Abs(before[i] - after[i]);
        // Un cambio de plano no es un movimiento.
        if (change / (before.Length / 7.0) > 48) return default;

        var blocks = Blocks(before, after, w, h);
        if (blocks.Count < 6) return default;
        var x = Middle(blocks.Select(b => b.Dx));
        var y = Middle(blocks.Select(b => b.Dy));
        // Girar mueve más cuanto más lejos del centro.
        var turns = blocks.Select(b => (Rx: b.X - w / 2.0, Ry: b.Y - h / 2.0, b.Dx, b.Dy)).Where(b => b.Rx * b.Rx + b.Ry * b.Ry > w * w / 36.0)
            .Select(b => (b.Rx * (b.Dy - y) - b.Ry * (b.Dx - x)) / (b.Rx * b.Rx + b.Ry * b.Ry)).ToList();
        return new Move(x * scale, y * scale, turns.Count < 4 ? 0 : Middle(turns));
    }

    private static double Middle(IEnumerable<double> values)
    {
        var sorted = values.Order().ToArray();
        return (sorted[(sorted.Length - 1) / 2] + sorted[sorted.Length / 2]) / 2;
    }

    /// <summary>De cada cuadro, lo que falta para que vaya por el recorrido suavizado (campana de `smoothing` cuadros a cada lado).</summary>
    private static Move[] Smooth(List<Move> path, int smoothing)
    {
        var bell = new double[smoothing + 1];
        for (var i = 0; i <= smoothing; i++) bell[i] = Math.Exp(-0.5 * Math.Pow(i / (smoothing / 2.0), 2));
        var fixes = new Move[path.Count];
        for (var i = 0; i < path.Count; i++)
        {
            var (sum, weight) = (default(Move), 0.0);
            // Por parejas: así en los extremos del video no tira hacia dentro.
            for (var j = 0; j <= smoothing && i - j >= 0 && i + j < path.Count; j++)
            {
                sum += (path[i - j] + path[i + j]) * (bell[j] / 2);
                weight += bell[j];
            }
            fixes[i] = sum * (1 / weight) - path[i];
        }
        return fixes;
    }

    /// <summary>El zoom con el que un cuadro movido y girado sigue llenando la pantalla.</summary>
    private static double Cover(Move fix, int w, int h)
    {
        var (a, b) = (w / 2.0, h / 2.0);
        var (cos, sin) = (Math.Abs(Math.Cos(fix.Angle)), Math.Abs(Math.Sin(fix.Angle)));
        var x = Math.Abs(fix.X) * cos + Math.Abs(fix.Y) * sin;
        var y = Math.Abs(fix.Y) * cos + Math.Abs(fix.X) * sin;
        if (x >= a * 0.9 || y >= b * 0.9) return double.MaxValue;
        return Math.Max(1, Math.Max((a * cos + b * sin) / (a - x), (b * cos + a * sin) / (b - y)));
    }

    /// <summary>Pesos de los cuatro píxeles vecinos (Catmull-Rom) para 256 posiciones entre uno y otro.</summary>
    private static readonly float[] Cubic = Enumerable.Range(0, 257).SelectMany(i =>
    {
        var t = i / 256f;
        return new[] { ((2 - t) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((4 - 3 * t) * t + 1) * t / 2, (t - 1) * t * t / 2 };
    }).ToArray();

    /// <summary>Pinta un plano de `from` en `to`, movido, girado y ampliado desde el centro.</summary>
    private static void Place(byte[] from, byte[] to, int offset, int w, int h, Move fix, double zoom)
    {
        var (cos, sin) = (Math.Cos(fix.Angle), Math.Sin(fix.Angle));
        var (cx, cy) = ((w - 1) / 2.0, (h - 1) / 2.0);
        Parallel.For(0, h, y =>
        {
            var oy = (y - cy) / zoom - fix.Y;
            for (var x = 0; x < w; x++)
            {
                var ox = (x - cx) / zoom - fix.X;
                var sx = cos * ox + sin * oy + cx;
                var sy = cos * oy - sin * ox + cy;
                var (left, top) = ((int)Math.Floor(sx), (int)Math.Floor(sy));
                var (px, py) = ((int)((sx - left) * 256) * 4, (int)((sy - top) * 256) * 4);
                var sum = 0f;
                for (var j = 0; j < 4; j++)
                {
                    var row = offset + Math.Clamp(top - 1 + j, 0, h - 1) * w;
                    float across;
                    if (left >= 1 && left < w - 2)
                        across = from[row + left - 1] * Cubic[px] + from[row + left] * Cubic[px + 1] + from[row + left + 1] * Cubic[px + 2] + from[row + left + 2] * Cubic[px + 3];
                    else
                    {
                        across = 0;
                        for (var i = 0; i < 4; i++) across += from[row + Math.Clamp(left - 1 + i, 0, w - 1)] * Cubic[px + i];
                    }
                    sum += across * Cubic[py + j];
                }
                to[offset + y * w + x] = (byte)Math.Clamp(sum + 0.5f, 0, 255);
            }
        });
    }
}
