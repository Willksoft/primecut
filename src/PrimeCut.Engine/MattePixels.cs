using System.Numerics;

namespace PrimeCut.Engine;

/// <summary>
/// Las cuentas de imagen del recorte de personas: llevar el cuadro a la medida del modelo, mezclar cuadros
/// seguidos para que el borde no parpadee y afinar el borde con el propio cuadro (filtro guiado).
/// Sin FFmpeg ni modelo: todo son listas de números.
/// </summary>
public static class MattePixels
{
    /// <summary>
    /// Cuadro rgb24 de `w`×`h` a `tw`×`th` promediando el área de cada punto, y los tres canales como
    /// la entrada del modelo: planos R, G y B con (valor/255 − 0,5)/0,5. `small` recibe también el cuadro pequeño.
    /// </summary>
    public static void ToModel(byte[] rgb, int w, int h, int tw, int th, float[] input, byte[] small)
    {
        var plane = tw * th;
        for (var ty = 0; ty < th; ty++)
        {
            int y0 = (int)((long)ty * h / th), y1 = Math.Max(y0 + 1, (int)(((long)(ty + 1) * h + th - 1) / th));
            y1 = Math.Min(y1, h);
            for (var tx = 0; tx < tw; tx++)
            {
                int x0 = (int)((long)tx * w / tw), x1 = Math.Max(x0 + 1, (int)(((long)(tx + 1) * w + tw - 1) / tw));
                x1 = Math.Min(x1, w);
                int r = 0, g = 0, b = 0;
                for (var y = y0; y < y1; y++)
                {
                    var at = (y * w + x0) * 3;
                    for (var x = x0; x < x1; x++, at += 3)
                    {
                        r += rgb[at];
                        g += rgb[at + 1];
                        b += rgb[at + 2];
                    }
                }
                var n = (y1 - y0) * (x1 - x0);
                byte rr = (byte)((r + n / 2) / n), gg = (byte)((g + n / 2) / n), bb = (byte)((b + n / 2) / n);
                var p = ty * tw + tx;
                small[p * 3] = rr;
                small[p * 3 + 1] = gg;
                small[p * 3 + 2] = bb;
                input[p] = (rr / 255f - 0.5f) / 0.5f;
                input[plane + p] = (gg / 255f - 0.5f) / 0.5f;
                input[2 * plane + p] = (bb / 255f - 0.5f) / 0.5f;
            }
        }
    }

    /// <summary>
    /// Mezcla el cuadro `t` con sus vecinos (±`reach`) donde el color casi no cambió entre ellos: lo quieto
    /// deja de parpadear y lo que se mueve no deja estela. `small`: los cuadros pequeños (rgb24) y `alpha`: su alfa (0 a 1).
    /// </summary>
    public static void Blend(IReadOnlyList<byte[]> small, IReadOnlyList<float[]> alpha, int t, int reach, int pixels, float[] result)
    {
        var current = alpha[t];
        Array.Copy(current, result, pixels);
        if (reach <= 0 || alpha.Count == 1) return;
        var weight = new float[pixels];
        Array.Fill(weight, 1f);
        var near = small[t];
        for (var s = Math.Max(0, t - reach); s <= Math.Min(alpha.Count - 1, t + reach); s++)
        {
            if (s == t) continue;
            var other = alpha[s];
            var colour = small[s];
            var distance = 1f / (1 + Math.Abs(s - t) * 0.5f);
            for (var p = 0; p < pixels; p++)
            {
                // El mayor cambio de color de ese punto (de 0 a 255) y lo que cambió el alfa.
                var dr = Math.Abs(near[p * 3] - colour[p * 3]);
                var dg = Math.Abs(near[p * 3 + 1] - colour[p * 3 + 1]);
                var db = Math.Abs(near[p * 3 + 2] - colour[p * 3 + 2]);
                var d = Math.Max(dr, Math.Max(dg, db));
                if (d > 40) continue;
                var da = current[p] - other[p];
                var w = Fall[d] * AlphaFall(da) * distance;
                result[p] += w * other[p];
                weight[p] += w;
            }
        }
        for (var p = 0; p < pixels; p++) result[p] /= weight[p];
    }

    // exp(-(d/14)²) para el color, y exp(-(da/0,25)²) para el alfa.
    private static readonly float[] Fall = Enumerable.Range(0, 256).Select(d => (float)Math.Exp(-Math.Pow(d / 14.0, 2))).ToArray();

    private static float AlphaFall(float da)
    {
        var x = da / 0.25f;
        return x * x > 9 ? 0 : MathF.Exp(-x * x);
    }

    /// <summary>El alfa pequeño (`sw`×`sh`) a `w`×`h`, interpolando.</summary>
    public static void Upscale(float[] source, int sw, int sh, float[] dest, int w, int h)
    {
        var xs = new int[w];
        var xf = new float[w];
        for (var x = 0; x < w; x++)
        {
            var fx = Math.Clamp((x + 0.5f) * sw / w - 0.5f, 0, sw - 1);
            xs[x] = Math.Min(sw - 2 < 0 ? 0 : sw - 2, (int)fx);
            xf[x] = fx - xs[x];
        }
        for (var y = 0; y < h; y++)
        {
            var fy = Math.Clamp((y + 0.5f) * sh / h - 0.5f, 0, sh - 1);
            var y0 = Math.Min(sh - 2 < 0 ? 0 : sh - 2, (int)fy);
            var y1 = Math.Min(sh - 1, y0 + 1);
            var wy = fy - y0;
            var r0 = y0 * sw;
            var r1 = y1 * sw;
            var row = y * w;
            for (var x = 0; x < w; x++)
            {
                var x0 = xs[x];
                var x1 = Math.Min(sw - 1, x0 + 1);
                var a = source[r0 + x0] + (source[r0 + x1] - source[r0 + x0]) * xf[x];
                var b = source[r1 + x0] + (source[r1 + x1] - source[r1 + x0]) * xf[x];
                dest[row + x] = a + (b - a) * wy;
            }
        }
    }

    /// <summary>Brillo de cada punto (0 a 1) de un cuadro rgb24.</summary>
    public static void Luma(byte[] rgb, int pixels, float[] luma)
    {
        for (var i = 0; i < pixels; i++)
            luma[i] = (rgb[i * 3] * 0.299f + rgb[i * 3 + 1] * 0.587f + rgb[i * 3 + 2] * 0.114f) / 255f;
    }

    /// <summary>
    /// Filtro guiado (He, Sun y Tang) con el brillo del cuadro como guía: el alfa se queda donde el borde de la
    /// imagen lo pide. `radius` en puntos; `eps`, cuánto se fía del alfa frente a la imagen (1e-4 a 1e-3).
    /// </summary>
    public static void Guided(float[] guide, float[] alpha, int w, int h, int radius, float eps, Scratch s, float[] result)
    {
        var n = w * h;
        Box(guide, s.MeanI, w, h, radius, s.Row, s.Column);
        Box(alpha, s.MeanP, w, h, radius, s.Row, s.Column);
        for (var i = 0; i < n; i++) s.Tmp[i] = guide[i] * alpha[i];
        Box(s.Tmp, s.MeanIp, w, h, radius, s.Row, s.Column);
        for (var i = 0; i < n; i++) s.Tmp[i] = guide[i] * guide[i];
        Box(s.Tmp, s.MeanII, w, h, radius, s.Row, s.Column);
        for (var i = 0; i < n; i++)
        {
            var variance = s.MeanII[i] - s.MeanI[i] * s.MeanI[i];
            var a = (s.MeanIp[i] - s.MeanI[i] * s.MeanP[i]) / (variance + eps);
            s.A[i] = a;
            s.B[i] = s.MeanP[i] - a * s.MeanI[i];
        }
        Box(s.A, s.MeanI, w, h, radius, s.Row, s.Column);
        Box(s.B, s.MeanP, w, h, radius, s.Row, s.Column);
        for (var i = 0; i < n; i++) result[i] = Math.Clamp(s.MeanI[i] * guide[i] + s.MeanP[i], 0f, 1f);
    }

    /// <summary>Memoria de trabajo del filtro guiado, para no pedirla en cada cuadro.</summary>
    public sealed class Scratch(int w, int h)
    {
        public readonly float[] MeanI = new float[w * h], MeanP = new float[w * h], MeanIp = new float[w * h],
            MeanII = new float[w * h], A = new float[w * h], B = new float[w * h], Tmp = new float[w * h];
        public readonly float[] Row = new float[w * h];
        public readonly float[] Column = new float[w];
    }

    /// <summary>Media de una ventana de (2r+1)² puntos, con el borde repetido.</summary>
    public static void Box(float[] source, float[] dest, int w, int h, int r, float[] rows, float[] column)
    {
        var scale = 1f / (2 * r + 1);
        // Horizontal: ventana deslizante por fila.
        for (var y = 0; y < h; y++)
        {
            var row = y * w;
            float sum = 0;
            for (var k = -r; k <= r; k++) sum += source[row + Math.Clamp(k, 0, w - 1)];
            for (var x = 0; x < w; x++)
            {
                rows[row + x] = sum * scale;
                sum += source[row + Math.Min(w - 1, x + r + 1)] - source[row + Math.Max(0, x - r)];
            }
        }
        // Vertical: una suma por columna que sube y baja con la ventana, fila a fila (así se lee en orden).
        Array.Clear(column);
        for (var k = -r; k <= r; k++) AddRow(column, rows, Math.Clamp(k, 0, h - 1) * w, w, 1f);
        for (var y = 0; y < h; y++)
        {
            var row = y * w;
            for (var x = 0; x < w; x++) dest[row + x] = column[x] * scale;
            AddRow(column, rows, Math.Min(h - 1, y + r + 1) * w, w, 1f);
            AddRow(column, rows, Math.Max(0, y - r) * w, w, -1f);
        }
    }

    private static void AddRow(float[] column, float[] rows, int from, int w, float sign)
    {
        var i = 0;
        if (Vector.IsHardwareAccelerated)
        {
            var step = Vector<float>.Count;
            var s = new Vector<float>(sign);
            for (; i <= w - step; i += step)
                (new Vector<float>(column, i) + new Vector<float>(rows, from + i) * s).CopyTo(column, i);
        }
        for (; i < w; i++) column[i] += sign * rows[from + i];
    }
}
