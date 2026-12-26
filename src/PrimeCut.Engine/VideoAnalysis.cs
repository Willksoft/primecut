using System.Diagnostics;
using System.Globalization;

namespace PrimeCut.Engine;

/// <summary>
/// Lo que hay que mirar cuadro a cuadro: cuánto se mueve la cámara (obturador), por dónde va
/// algo que se quiere seguir y dónde está lo importante (reencuadre).
/// </summary>
public static partial class VideoAnalysis
{
    /// <summary>
    /// Posición en un instante, en fracciones del cuadro original. `At`: segundos desde el inicio; `Size`: cuánto ha crecido
    /// lo seguido desde que se empezó (1 = igual).
    /// </summary>
    public readonly record struct Point(double At, double X, double Y, double Score, double Size = 1);

    /// <summary>
    /// Sigue lo que hay dentro de un rectángulo (centro y tamaño en fracciones) desde `from` hasta `to`.
    /// </summary>
    public static async Task<List<Point>> TrackAsync(string source, MediaSummary media, double from, double to,
        double x, double y, double width, double height, CancellationToken ct = default)
    {
        const double Rate = 15;
        var (w, h) = Size(media, 480);
        var points = new List<Point>();
        var box = (W: Math.Clamp((int)Math.Round(width * w), 12, w / 2), H: Math.Clamp((int)Math.Round(height * h), 12, h / 2));
        // Cuadros muy grandes se comparan a saltos: basta y es mucho más rápido.
        var skip = Math.Max(1, (int)Math.Round(Math.Sqrt(box.W * box.H) / 40));
        var (cx, cy) = (x * w, y * h);
        var (vx, vy) = (0.0, 0.0);
        var size = 1.0;
        float[]? first = null, current = null;
        var n = 0;
        await foreach (var frame in FramesAsync(source, media, from, to, Rate, w, h, "gray", ct))
        {
            var score = 1.0;
            if (first is null)
            {
                first = Patch(frame, w, h, (int)Math.Round(cx), (int)Math.Round(cy), box.W, box.H, skip);
                current = [.. first];
            }
            else
            {
                // Se busca alrededor de donde debería estar según venía moviéndose.
                var (px, py) = ((int)Math.Round(cx + vx), (int)Math.Round(cy + vy));
                var (bx, by, best) = (px, py, double.MinValue);
                const int Reach = 36;
                foreach (var (step, radius) in new[] { (3, Reach), (1, 2) })
                {
                    var (ox, oy) = (bx, by);
                    for (var dy = -radius; dy <= radius; dy += step)
                        for (var dx = -radius; dx <= radius; dx += step)
                        {
                            var patch = Patch(frame, w, h, ox + dx, oy + dy, box.W, box.H, skip, size);
                            // Se compara con cómo se ve ahora y con cómo era al principio, para no irse a otra cosa.
                            var match = 0.7 * Correlate(patch, current!) + 0.3 * Correlate(patch, first);
                            // Entre dos parecidos, el más cercano a lo esperado.
                            match -= Math.Sqrt(dx * dx + dy * dy) * 0.0004;
                            if (match > best) (bx, by, best) = (ox + dx, oy + dy, match);
                        }
                }
                score = best;
                // Un salto grande solo se cree si se parece mucho: si no, es otra cosa que ha pasado por delante.
                var leap = Math.Sqrt((bx - px) * (bx - px) + (by - py) * (by - py));
                if (leap > 14 && best < 0.65) score = best = Math.Min(best, 0.3);
                if (best > 0.35)
                {
                    (vx, vy) = (0.5 * vx + 0.5 * (bx - cx), 0.5 * vy + 0.5 * (by - cy));
                    (cx, cy) = (bx, by);
                    // Si se acerca o se aleja: se prueba un poco mayor y un poco menor, y solo cuenta si se parece claramente más.
                    if (best > 0.6)
                    {
                        double Like(double s)
                        {
                            var patch = Patch(frame, w, h, bx, by, box.W, box.H, skip, s);
                            return 0.4 * Correlate(patch, current!) + 0.6 * Correlate(patch, first);
                        }
                        var (kept, now) = (size, Like(size) + 0.004);
                        foreach (var s in new[] { size * 0.975, size * 1.025 })
                            if (s is > 0.3 and < 4 && Like(s) is var like && like > now) (kept, now) = (s, like);
                        size = kept;
                    }
                    if (best > 0.75)
                    {
                        var seen = Patch(frame, w, h, bx, by, box.W, box.H, skip, size);
                        for (var i = 0; i < seen.Length; i++) current![i] = current[i] * 0.85f + seen[i] * 0.15f;
                    }
                }
                else (vx, vy) = (vx * 0.5, vy * 0.5); // se perdió (tapado): se queda donde iba
            }
            points.Add(new Point(from + n / Rate, cx / w, cy / h, score, size));
            n++;
        }
        return points;
    }

    /// <summary>
    /// Por dónde debe ir un encuadre más estrecho (`window`: su ancho como fracción del original):
    /// donde hay movimiento, piel y detalle. Se mueve despacio, como lo haría un camarógrafo.
    /// </summary>
    public static async Task<List<Point>> SubjectAsync(string source, MediaSummary media, double from, double to,
        double window, CancellationToken ct = default)
    {
        const double Rate = 5;
        var (w, h) = Size(media, 160);
        var wide = Math.Clamp((int)Math.Round(window * w), 1, w);
        var centres = new List<double>();
        byte[]? before = null;
        var columns = new double[w];
        await foreach (var frame in FramesAsync(source, media, from, to, Rate, w, h, "rgb24", ct))
        {
            var gray = new byte[w * h];
            for (var i = 0; i < gray.Length; i++) gray[i] = (byte)((frame[i * 3] * 77 + frame[i * 3 + 1] * 150 + frame[i * 3 + 2] * 29) >> 8);
            Array.Clear(columns);
            for (var y = 1; y < h - 1; y++)
                for (var x = 1; x < w - 1; x++)
                {
                    var i = y * w + x;
                    int r = frame[i * 3], g = frame[i * 3 + 1], b = frame[i * 3 + 2];
                    var motion = before is null ? 0 : Math.Max(0, Math.Abs(gray[i] - before[i]) - 8);
                    var skin = r > 95 && g > 40 && b > 20 && r > g && g >= b && r - b > 20 && r - g < 110 ? 1 : 0;
                    var edge = Math.Abs(gray[i + 1] - gray[i - 1]) + Math.Abs(gray[i + w] - gray[i - w]);
                    columns[x] += motion * 3 + skin * 40 + Math.Max(0, edge - 16) * 0.4;
                }
            before = gray;
            var (best, at, sum) = (double.MinValue, (w - wide) / 2, 0.0);
            for (var x = 0; x < wide; x++) sum += columns[x];
            for (var left = 0; left + wide <= w; left++)
            {
                // Ante la duda, el centro.
                var score = sum * (1 - 0.15 * Math.Abs((left + wide / 2.0) / w - 0.5));
                if (score > best) (best, at) = (score, left);
                if (left + wide < w) sum += columns[left + wide] - columns[left];
            }
            // Dentro de la mejor ventana, hacia su peso.
            double total = 0, moment = 0;
            for (var x = at; x < at + wide; x++)
            {
                total += columns[x];
                moment += columns[x] * (x + 0.5);
            }
            centres.Add(total > 0 ? moment / total / w : 0.5);
        }
        return Calm(centres, from, Rate, window);
    }

    /// <summary>Quita los saltos: media amplia y no moverse por poca cosa.</summary>
    private static List<Point> Calm(List<double> centres, double from, double rate, double window)
    {
        var points = new List<Point>();
        if (centres.Count == 0) return points;
        var half = window / 2;
        // Fuera saltos sueltos. En los extremos la ventana se estrecha: si no, el principio y el final se
        // irían hacia donde estará o estuvo el sujeto.
        var target = centres.Select((_, i) =>
        {
            var reach = Math.Min(3, Math.Min(i, centres.Count - 1 - i));
            var near = centres.Skip(i - reach).Take(2 * reach + 1).Order().ToList();
            return near[near.Count / 2];
        }).ToList();
        // Margen quieto: la cámara solo sigue cuando el sujeto se acerca al borde. Como se conoce todo
        // el recorrido, se hace hacia delante y hacia atrás y se promedia: así no llega tarde.
        double[] Follow(IEnumerable<int> order)
        {
            var path = new double[target.Count];
            var camera = double.NaN;
            var spare = window * 0.12;
            foreach (var i in order)
            {
                if (double.IsNaN(camera)) camera = target[i];
                var off = target[i] - camera;
                if (Math.Abs(off) > spare) camera += (off - Math.Sign(off) * spare) * 0.6;
                path[i] = camera;
            }
            return path;
        }
        var ahead = Follow(Enumerable.Range(0, target.Count));
        var behind = Follow(Enumerable.Range(0, target.Count).Reverse());
        var path = ahead.Zip(behind, (a, b) => (a + b) / 2).ToArray();
        for (var i = 0; i < path.Length; i++)
        {
            double sum = 0, weight = 0;
            for (var k = -6; k <= 6; k++)
            {
                var part = Math.Exp(-k * k / 18.0);
                var j = i + k;
                // Más allá de los extremos el recorrido sigue en línea, reflejado.
                var value = j < 0 ? 2 * path[0] - path[Math.Min(-j, path.Length - 1)]
                    : j >= path.Length ? 2 * path[^1] - path[Math.Max(0, 2 * (path.Length - 1) - j)]
                    : path[j];
                sum += value * part;
                weight += part;
            }
            points.Add(new Point(from + i / rate, Math.Clamp(sum / weight, half, 1 - half), 0.5, 1));
        }
        return points;
    }

    /// <summary>
    /// Corrige el obturador progresivo: al leer el sensor fila a fila, lo que se mueve de lado se
    /// inclina. Se mide cuánto se mueve la imagen en cada cuadro y cada fila se devuelve a su sitio.
    /// `amount` (0 a 1) es cuánto tarda el sensor en leer el cuadro entero respecto a lo que dura.
    /// </summary>
    public static async Task StraightenAsync(string source, MediaSummary media, double amount, string output, CancellationToken ct = default)
    {
        var (w, h) = (media.Width / 2 * 2, media.Height / 2 * 2);
        var rate = media.Fps > 0 ? media.Fps : 30;
        var size = string.Create(CultureInfo.InvariantCulture, $"{w}x{h}");
        using var writer = Open(
            ["-f", "rawvideo", "-pix_fmt", "yuv420p", "-s", size, "-r", FFmpeg.Seconds(rate), "-i", "pipe:0", "-i", source,
             "-map", "0:v:0", "-map", "1:a:0?", "-c:v", "libx264", "-preset", "veryfast", "-crf", "15", "-pix_fmt", "yuv420p", "-g", "30", "-c:a", "copy", output],
            write: true);
        var errors = writer.StandardError.ReadToEndAsync(ct);
        using var stop = ct.Register(() => Kill(writer));

        // Se lleva un cuadro de retraso: la velocidad se saca del anterior y del siguiente.
        byte[]? held = null;
        byte[]? heldSmall = null;
        double arriving = 0;
        var (sw, sh) = (320, Math.Max(32, (int)Math.Round(320.0 * h / w / 2) * 2));
        await foreach (var frame in FramesAsync(source, media, 0, media.Duration + 1, rate, w, h, "yuv420p", ct))
        {
            var small = Shrink(frame, w, h, sw, sh);
            if (held is not null)
            {
                var leaving = Motion(heldSmall!, small, sw, sh).X * w / sw;
                Shear(held, w, h, (arriving + leaving) / 2 * amount);
                await writer.StandardInput.BaseStream.WriteAsync(held, ct);
                arriving = leaving;
            }
            (held, heldSmall) = ([.. frame], small);
        }
        if (held is not null)
        {
            Shear(held, w, h, arriving * amount);
            await writer.StandardInput.BaseStream.WriteAsync(held, ct);
        }
        writer.StandardInput.Close();
        await writer.WaitForExitAsync(ct);
        if (writer.ExitCode != 0) throw new FFmpegException($"No se pudo corregir el obturador: {(await errors).Trim()}");
    }

    /// <summary>Desplazamiento general entre dos cuadros: la mediana de lo que se mueven varios trozos.</summary>
    public static (double X, double Y) Motion(byte[] before, byte[] after, int w, int h)
    {
        var blocks = Blocks(before, after, w, h);
        if (blocks.Count < 3) return (0, 0);
        return (blocks.Select(b => b.Dx).Order().ElementAt(blocks.Count / 2), blocks.Select(b => b.Dy).Order().ElementAt(blocks.Count / 2));
    }

    /// <summary>Lo que se mueve cada trozo con algo que mirar, y dónde está su centro.</summary>
    private static List<(double X, double Y, double Dx, double Dy)> Blocks(byte[] before, byte[] after, int w, int h)
    {
        const int Block = 16, Reach = 20;
        var found = new List<(double X, double Y, double Dx, double Dy)>();
        for (var gy = 0; gy < 5; gy++)
            for (var gx = 0; gx < 7; gx++)
            {
                var x = Reach + gx * (w - 2 * Reach - Block) / 6;
                var y = Reach + gy * (h - 2 * Reach - Block) / 4;
                if (x < Reach || y < Reach || x + Block + Reach >= w || y + Block + Reach >= h || Flat(before, w, x, y, Block)) continue;
                var (bx, by, best) = (0, 0, long.MaxValue);
                for (var dy = -Reach / 2; dy <= Reach / 2; dy += 2)
                    for (var dx = -Reach; dx <= Reach; dx += 2)
                    {
                        var cost = Difference(before, after, w, x, y, dx, dy, Block) + (Math.Abs(dx) + Math.Abs(dy)) * 8;
                        if (cost < best) (bx, by, best) = (dx, dy, cost);
                    }
                var (fx, fy) = (bx, by);
                for (var dy = fy - 1; dy <= fy + 1; dy++)
                    for (var dx = fx - 1; dx <= fx + 1; dx++)
                    {
                        var cost = Difference(before, after, w, x, y, dx, dy, Block) + (Math.Abs(dx) + Math.Abs(dy)) * 8;
                        if (cost < best) (bx, by, best) = (dx, dy, cost);
                    }
                // Menos de un píxel: con la forma del mínimo.
                double Sub(long left, long mid, long right) => left + right - 2 * mid > 0 ? Math.Clamp((left - right) / (2.0 * (left + right - 2 * mid)), -0.5, 0.5) : 0;
                var here = Difference(before, after, w, x, y, bx, by, Block);
                var dxs = Math.Abs(bx) < Reach ? Sub(Difference(before, after, w, x, y, bx - 1, by, Block), here, Difference(before, after, w, x, y, bx + 1, by, Block)) : 0;
                var dys = Math.Abs(by) < Reach ? Sub(Difference(before, after, w, x, y, bx, by - 1, Block), here, Difference(before, after, w, x, y, bx, by + 1, Block)) : 0;
                found.Add((x + Block / 2.0, y + Block / 2.0, bx + dxs, by + dys));
            }
        return found;
    }

    private static bool Flat(byte[] image, int w, int x, int y, int block)
    {
        int least = 255, most = 0;
        for (var j = 0; j < block; j += 2)
            for (var i = 0; i < block; i += 2)
            {
                var v = image[(y + j) * w + x + i];
                (least, most) = (Math.Min(least, v), Math.Max(most, v));
            }
        return most - least < 24;
    }

    private static long Difference(byte[] a, byte[] b, int w, int x, int y, int dx, int dy, int block)
    {
        long sum = 0;
        for (var j = 0; j < block; j++)
        {
            var one = (y + j) * w + x;
            var other = (y + dy + j) * w + x + dx;
            for (var i = 0; i < block; i++) sum += Math.Abs(a[one + i] - b[other + i]);
        }
        return sum;
    }

    private static byte[] Shrink(byte[] luma, int w, int h, int sw, int sh)
    {
        var small = new byte[sw * sh];
        for (var y = 0; y < sh; y++)
        {
            var from = y * h / sh;
            var to = Math.Max(from + 1, (y + 1) * h / sh);
            for (var x = 0; x < sw; x++)
            {
                var left = x * w / sw;
                var right = Math.Max(left + 1, (x + 1) * w / sw);
                var (sum, count) = (0, 0);
                for (var j = from; j < to; j += 2)
                    for (var i = left; i < right; i += 2)
                    {
                        sum += luma[j * w + i];
                        count++;
                    }
                small[y * sw + x] = (byte)(sum / count);
            }
        }
        return small;
    }

    /// <summary>Desliza cada fila de un cuadro yuv420p; `skew` son los píxeles entre la primera y la última.</summary>
    private static void Shear(byte[] frame, int w, int h, double skew)
    {
        if (Math.Abs(skew) < 0.25) return;
        void Plane(int offset, int width, int height, double total)
        {
            var row = new byte[width];
            for (var y = 0; y < height; y++)
            {
                var shift = total * ((y + 0.5) / height - 0.5);
                var at = offset + y * width;
                Array.Copy(frame, at, row, 0, width);
                var whole = (int)Math.Floor(shift);
                var part = (int)Math.Round((shift - whole) * 256);
                for (var x = 0; x < width; x++)
                {
                    var a = row[Math.Clamp(x + whole, 0, width - 1)];
                    var b = row[Math.Clamp(x + whole + 1, 0, width - 1)];
                    frame[at + x] = (byte)((a * (256 - part) + b * part + 128) >> 8);
                }
            }
        }
        Plane(0, w, h, skew);
        Plane(w * h, w / 2, h / 2, skew / 2);
        Plane(w * h + w * h / 4, w / 2, h / 2, skew / 2);
    }

    /// <param name="scale">2 = se mira un trozo el doble de grande, con los mismos puntos.</param>
    private static float[] Patch(byte[] image, int w, int h, int cx, int cy, int width, int height, int skip, double scale = 1)
    {
        var columns = (width + skip - 1) / skip;
        var rows = (height + skip - 1) / skip;
        var patch = new float[columns * rows];
        var (left, top) = (-(width / 2), -(height / 2));
        for (var j = 0; j < rows; j++)
        {
            var y = Math.Clamp(cy + (int)Math.Round((top + j * skip) * scale), 0, h - 1);
            for (var i = 0; i < columns; i++) patch[j * columns + i] = image[y * w + Math.Clamp(cx + (int)Math.Round((left + i * skip) * scale), 0, w - 1)];
        }
        return patch;
    }

    /// <summary>Parecido entre dos trozos sin que cuente la luz: 1 es igual.</summary>
    private static double Correlate(float[] a, float[] b)
    {
        double ma = 0, mb = 0;
        for (var i = 0; i < a.Length; i++)
        {
            ma += a[i];
            mb += b[i];
        }
        ma /= a.Length;
        mb /= b.Length;
        double sum = 0, sa = 0, sb = 0;
        for (var i = 0; i < a.Length; i++)
        {
            var (x, y) = (a[i] - ma, b[i] - mb);
            sum += x * y;
            sa += x * x;
            sb += y * y;
        }
        return sa < 1 || sb < 1 ? 0 : sum / Math.Sqrt(sa * sb);
    }

    internal static (int Width, int Height) Size(MediaSummary media, int width) =>
        (width, Math.Max(32, (int)Math.Round((double)width * media.Height / Math.Max(1, media.Width) / 2) * 2));

    /// <summary>Los cuadros de un tramo, a cadencia fija y en el formato pedido.</summary>
    internal static async IAsyncEnumerable<byte[]> FramesAsync(string source, MediaSummary media, double from, double to, double rate,
        int w, int h, string format, [System.Runtime.CompilerServices.EnumeratorCancellation] CancellationToken ct)
    {
        List<string> args = [];
        if (from > 0) args.AddRange(["-ss", FFmpeg.Seconds(Math.Max(0, from + media.VideoStart - 0.001))]);
        var map = media.IsHdr ? MediaSummary.ToneMap + "," : "";
        args.AddRange(["-i", source, "-t", FFmpeg.Seconds(Math.Max(0.04, to - from)), "-map", "0:v:0", "-an", "-sn", "-vf",
            $"{map}fps={FFmpeg.Seconds(rate)}:start_time=0,scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", format, "pipe:1"]);
        using var reader = Open(args, write: false);
        var errors = reader.StandardError.ReadToEndAsync(ct);
        using var stop = ct.Register(() => Kill(reader));
        var frame = new byte[format switch { "gray" => w * h, "rgb24" => w * h * 3, _ => w * h * 3 / 2 }];
        var stream = reader.StandardOutput.BaseStream;
        try
        {
            while (true)
            {
                var read = 0;
                while (read < frame.Length)
                {
                    var got = await stream.ReadAsync(frame.AsMemory(read), ct);
                    if (got == 0) break;
                    read += got;
                }
                if (read < frame.Length) break;
                yield return frame;
            }
            await reader.WaitForExitAsync(ct);
            if (reader.ExitCode != 0) throw new FFmpegException($"No se pudo leer el video: {(await errors).Trim()}");
        }
        finally
        {
            if (!reader.HasExited) Kill(reader);
        }
    }

    private static Process Open(IReadOnlyList<string> args, bool write)
    {
        var info = new ProcessStartInfo(FFmpeg.Ffmpeg)
        {
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardError = true,
            RedirectStandardInput = write,
            RedirectStandardOutput = !write,
        };
        foreach (var arg in (string[])["-hide_banner", "-loglevel", "error", "-y"]) info.ArgumentList.Add(arg);
        if (!write) info.ArgumentList.Add("-nostdin");
        foreach (var arg in args) info.ArgumentList.Add(arg);
        return Process.Start(info) ?? throw new FFmpegException("No se pudo abrir FFmpeg.");
    }

    private static void Kill(Process process)
    {
        try
        {
            process.Kill(entireProcessTree: true);
        }
        catch (InvalidOperationException)
        {
            // Ya había terminado.
        }
    }
}
