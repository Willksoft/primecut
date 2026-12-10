namespace PrimeCut.Engine;

/// <summary>
/// Sigue una superficie plana (una pantalla, un cartel, una pared) por todo lo que tiene dibujado, no por sus
/// esquinas sueltas: cuadro a cuadro busca la perspectiva que hace coincidir el trozo del primero con lo que se ve
/// (Lucas-Kanade de composición inversa, de una imagen pequeña a la grande). Se compara siempre con el primer cuadro,
/// así que no se va desviando.
/// </summary>
public static class PlaneTracker
{
    /// <summary>Las cuatro esquinas en un instante (x, y de arriba izquierda, arriba derecha, abajo derecha y abajo izquierda, en fracciones del video) y el parecido.</summary>
    public readonly record struct Plane(double At, double[] Corners, double Score);

    private const double Rate = 15;
    private const int Wide = 640;
    private const int Levels = 4;
    /// <summary>Puntos por lado que se miran dentro de la superficie.</summary>
    private const int Grid = 56;
    /// <summary>Con menos parecido que esto se da por perdida y se queda donde estaba.</summary>
    private const double Lost = 0.4;

    private sealed record Gray(float[] Pixels, int W, int H)
    {
        /// <summary>El valor en ese punto, entre píxeles; fuera de la imagen, NaN.</summary>
        public float At(double x, double y)
        {
            var (x0, y0) = ((int)Math.Floor(x), (int)Math.Floor(y));
            if (x0 < 0 || y0 < 0 || x0 >= W - 1 || y0 >= H - 1) return float.NaN;
            var (fx, fy) = ((float)(x - x0), (float)(y - y0));
            var i = y0 * W + x0;
            var top = Pixels[i] + (Pixels[i + 1] - Pixels[i]) * fx;
            var low = Pixels[i + W] + (Pixels[i + W + 1] - Pixels[i + W]) * fx;
            return top + (low - top) * fy;
        }
    }

    /// <summary>El trozo del primer cuadro a un tamaño: sus valores y cuánto cambian al moverlo, girarlo o inclinarlo.</summary>
    private sealed record Template(float[] Values, float[][] Steps);

    public static async Task<List<Plane>> TrackAsync(string source, MediaSummary media, double from, double to, double[] corners, CancellationToken ct = default)
    {
        if (corners.Length != 8) throw new ArgumentException("Hacen falta las cuatro esquinas.");
        var (w, h) = VideoAnalysis.Size(media, Wide);
        var start = new double[8];
        for (var i = 0; i < 4; i++) (start[i * 2], start[i * 2 + 1]) = (corners[i * 2] * w, corners[i * 2 + 1] * h);
        // De la superficie (un cuadrado de -1 a 1) al cuadro, en píxeles de la imagen grande.
        var first = FromCorners(start) ?? throw new InvalidOperationException("Las cuatro esquinas tienen que formar una superficie.");
        var now = first;
        var (vx, vy) = (0.0, 0.0);
        Template[]? templates = null;
        var found = new List<Plane>();
        var n = 0;
        await foreach (var frame in VideoAnalysis.FramesAsync(source, media, from, to, Rate, w, h, "gray", ct))
        {
            var pyramid = Pyramid(frame, w, h);
            var score = 1.0;
            if (templates is null) templates = [.. pyramid.Select((image, level) => Learn(image, AtLevel(first, level)))];
            else
            {
                var (made, like) = Fit(pyramid, templates, Shift(now, vx, vy));
                score = like;
                if (like >= Lost && Sane(made, w, h))
                {
                    var (ox, oy) = Apply(now, 0, 0);
                    var (nx, ny) = Apply(made, 0, 0);
                    (vx, vy) = (nx - ox, ny - oy);
                    now = made;
                }
                else
                {
                    score = Math.Min(score, 0.2);
                    (vx, vy) = (vx * 0.5, vy * 0.5);
                }
            }
            var at = new double[8];
            for (var i = 0; i < 4; i++)
            {
                var (x, y) = Apply(now, i is 1 or 2 ? 1 : -1, i >= 2 ? 1 : -1);
                (at[i * 2], at[i * 2 + 1]) = (x / w, y / h);
            }
            found.Add(new Plane(from + n / Rate, at, score));
            n++;
        }
        return found;
    }

    /// <summary>Coloca la superficie en ese cuadro, de la imagen más pequeña a la más grande.</summary>
    private static (double[] Place, double Score) Fit(Gray[] pyramid, Template[] templates, double[] guess)
    {
        // Primero, por si se ha movido mucho: un barrido en la imagen más pequeña.
        var last = pyramid.Length - 1;
        var (bx, by, best) = (0, 0, double.MinValue);
        var small = AtLevel(guess, last);
        for (var dy = -3; dy <= 3; dy++)
            for (var dx = -3; dx <= 3; dx++)
            {
                var like = Likeness(pyramid[last], templates[last], Shift(small, dx, dy)) - (dx * dx + dy * dy) * 0.0005;
                if (like > best) (bx, by, best) = (dx, dy, like);
            }
        var place = Shift(guess, bx * (1 << last), by * (1 << last));
        for (var level = last; level >= 0; level--)
        {
            var at = AtLevel(place, level);
            // En la imagen pequeña solo se ve por dónde va; girarse y, al final, inclinarse se ve en las grandes.
            var freedom = level == last ? 2 : level == 0 ? 8 : 6;
            at = Adjust(pyramid[level], templates[level], at, freedom, level == 0 ? 12 : 16);
            place = FromLevel(at, level);
        }
        var score = Likeness(pyramid[0], templates[0], place);
        return (place, score);
    }

    private static double[] Adjust(Gray image, Template template, double[] place, int freedom, int rounds)
    {
        var count = Grid * Grid;
        var seen = new float[count];
        var kept = place;
        var best = Likeness(image, template, place);
        for (var round = 0; round < rounds; round++)
        {
            if (!Sample(image, place, seen)) break;
            var (shift, gain) = Light(seen, template.Values);
            var a = new double[freedom, freedom];
            var b = new double[freedom];
            for (var i = 0; i < count; i++)
            {
                if (float.IsNaN(seen[i]) || float.IsNaN(template.Values[i])) continue;
                var error = seen[i] * gain + shift - template.Values[i];
                // Lo que no encaja (alguien que pasa por delante, un reflejo) cuenta poco.
                var size = Math.Abs(error);
                var weight = size < 18 ? 1.0 : 18.0 / size * (size > 60 ? 0.1 : 1);
                var row = template.Steps[i];
                for (var p = 0; p < freedom; p++)
                {
                    b[p] += weight * row[p] * error;
                    for (var q = p; q < freedom; q++) a[p, q] += weight * row[p] * row[q];
                }
            }
            for (var p = 0; p < freedom; p++)
            {
                for (var q = 0; q < p; q++) a[p, q] = a[q, p];
                a[p, p] *= 1.0001;
                a[p, p] += 1e-6;
            }
            if (Solve(a, b) is not { } step) break;
            double Step(int i) => i < freedom ? step[i] : 0;
            double[] moved = [1 + Step(2), Step(3), Step(0), Step(4), 1 + Step(5), Step(1), Step(6), Step(7), 1];
            if (Invert(moved) is not { } back) break;
            place = Multiply(place, back);
            var like = Likeness(image, template, place);
            if (like > best) (best, kept) = (like, place);
            else if (round > 4 && like < best - 0.02) break;
            if (step.Max(Math.Abs) < 1e-5) break;
        }
        return kept;
    }

    private static Template Learn(Gray image, double[] place)
    {
        var values = new float[Grid * Grid];
        var steps = new float[Grid * Grid][];
        // Medio píxel de esa imagen, en unidades de la superficie.
        var (x0, y0) = Apply(place, -1, 0);
        var (x1, y1) = Apply(place, 1, 0);
        var e = 2.0 / Math.Max(4, Math.Sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)));
        float Seen(double u, double v)
        {
            var (x, y) = Apply(place, u, v);
            return image.At(x, y);
        }
        for (var j = 0; j < Grid; j++)
            for (var i = 0; i < Grid; i++)
            {
                var (u, v) = (Unit(i), Unit(j));
                var value = Seen(u, v);
                var gu = (Seen(u + e, v) - Seen(u - e, v)) / (2 * e);
                var gv = (Seen(u, v + e) - Seen(u, v - e)) / (2 * e);
                var bad = float.IsNaN(value) || double.IsNaN(gu) || double.IsNaN(gv);
                values[j * Grid + i] = bad ? float.NaN : value;
                // Desplazarse, girar o crecer (cuatro números) e inclinarse (dos).
                steps[j * Grid + i] = bad
                    ? new float[8]
                    : [(float)gu, (float)gv, (float)(gu * u), (float)(gu * v), (float)(gv * u), (float)(gv * v), (float)(-gu * u * u - gv * u * v), (float)(-gu * u * v - gv * v * v)];
            }
        return new Template(values, steps);
    }

    /// <summary>De -0,98 a 0,98: el borde mismo mezcla la superficie con lo de detrás.</summary>
    private static double Unit(int i) => -0.98 + 1.96 * i / (Grid - 1);

    /// <summary>Lo que se ve en cada punto de la superficie; false si casi toda cae fuera del cuadro.</summary>
    private static bool Sample(Gray image, double[] place, float[] seen)
    {
        var inside = 0;
        for (var j = 0; j < Grid; j++)
            for (var i = 0; i < Grid; i++)
            {
                var (x, y) = Apply(place, Unit(i), Unit(j));
                var value = seen[j * Grid + i] = image.At(x, y);
                if (!float.IsNaN(value)) inside++;
            }
        return inside > Grid * Grid / 5;
    }

    /// <summary>Cuánto más claro u oscuro está ahora: se corrige antes de comparar.</summary>
    private static (float Shift, float Gain) Light(float[] seen, float[] wanted)
    {
        double ms = 0, mw = 0, n = 0;
        for (var i = 0; i < seen.Length; i++)
        {
            if (float.IsNaN(seen[i]) || float.IsNaN(wanted[i])) continue;
            ms += seen[i];
            mw += wanted[i];
            n++;
        }
        if (n < 1) return (0, 1);
        (ms, mw) = (ms / n, mw / n);
        double ss = 0, ww = 0;
        for (var i = 0; i < seen.Length; i++)
        {
            if (float.IsNaN(seen[i]) || float.IsNaN(wanted[i])) continue;
            ss += (seen[i] - ms) * (seen[i] - ms);
            ww += (wanted[i] - mw) * (wanted[i] - mw);
        }
        var gain = ss < 1 ? 1 : Math.Clamp(Math.Sqrt(ww / ss), 0.4, 2.5);
        return ((float)(mw - ms * gain), (float)gain);
    }

    /// <summary>Parecido sin que cuente la luz: 1 es igual.</summary>
    private static double Likeness(Gray image, Template template, double[] place)
    {
        var seen = new float[Grid * Grid];
        if (!Sample(image, place, seen)) return -1;
        double ma = 0, mb = 0, n = 0;
        for (var i = 0; i < seen.Length; i++)
        {
            if (float.IsNaN(seen[i]) || float.IsNaN(template.Values[i])) continue;
            ma += seen[i];
            mb += template.Values[i];
            n++;
        }
        if (n < 1) return -1;
        (ma, mb) = (ma / n, mb / n);
        double sum = 0, sa = 0, sb = 0;
        for (var i = 0; i < seen.Length; i++)
        {
            if (float.IsNaN(seen[i]) || float.IsNaN(template.Values[i])) continue;
            var (x, y) = (seen[i] - ma, template.Values[i] - mb);
            sum += x * y;
            sa += x * x;
            sb += y * y;
        }
        return sa < 1 || sb < 1 ? 0 : sum / Math.Sqrt(sa * sb);
    }

    private static Gray[] Pyramid(byte[] frame, int w, int h)
    {
        var pixels = new float[w * h];
        for (var i = 0; i < pixels.Length; i++) pixels[i] = frame[i];
        var levels = new Gray[Levels];
        levels[0] = new Gray(pixels, w, h);
        for (var level = 1; level < Levels; level++)
        {
            var big = levels[level - 1];
            var (nw, nh) = (big.W / 2, big.H / 2);
            var small = new float[nw * nh];
            for (var y = 0; y < nh; y++)
                for (var x = 0; x < nw; x++)
                {
                    var i = y * 2 * big.W + x * 2;
                    small[y * nw + x] = (big.Pixels[i] + big.Pixels[i + 1] + big.Pixels[i + big.W] + big.Pixels[i + big.W + 1]) / 4;
                }
            levels[level] = new Gray(small, nw, nh);
        }
        return levels;
    }

    /// <summary>Que siga siendo una superficie: sin darse la vuelta ni pasar a ser un punto o todo el cuadro.</summary>
    private static bool Sane(double[] place, int w, int h)
    {
        var p = new (double X, double Y)[4];
        for (var i = 0; i < 4; i++) p[i] = Apply(place, i is 1 or 2 ? 1 : -1, i >= 2 ? 1 : -1);
        var area = 0.0;
        for (var i = 0; i < 4; i++)
        {
            var (a, b, c) = (p[i], p[(i + 1) % 4], p[(i + 2) % 4]);
            if ((b.X - a.X) * (c.Y - b.Y) - (b.Y - a.Y) * (c.X - b.X) <= 0) return false;
            area += a.X * b.Y - b.X * a.Y;
        }
        return area / 2 > 60 && area / 2 < (double)w * h * 9;
    }

    // Las perspectivas van en 3×3, por filas.

    private static (double X, double Y) Apply(double[] m, double x, double y)
    {
        var z = m[6] * x + m[7] * y + m[8];
        return ((m[0] * x + m[1] * y + m[2]) / z, (m[3] * x + m[4] * y + m[5]) / z);
    }

    private static double[] Multiply(double[] a, double[] b)
    {
        var made = new double[9];
        for (var r = 0; r < 3; r++)
            for (var c = 0; c < 3; c++)
                made[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
        for (var i = 0; i < 9; i++) if (i < 8) made[i] /= made[8];
        made[8] = 1;
        return made;
    }

    private static double[]? Invert(double[] m)
    {
        var det = m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
        if (Math.Abs(det) < 1e-9) return null;
        return
        [
            (m[4] * m[8] - m[5] * m[7]) / det, (m[2] * m[7] - m[1] * m[8]) / det, (m[1] * m[5] - m[2] * m[4]) / det,
            (m[5] * m[6] - m[3] * m[8]) / det, (m[0] * m[8] - m[2] * m[6]) / det, (m[2] * m[3] - m[0] * m[5]) / det,
            (m[3] * m[7] - m[4] * m[6]) / det, (m[1] * m[6] - m[0] * m[7]) / det, (m[0] * m[4] - m[1] * m[3]) / det,
        ];
    }

    private static double[] Shift(double[] m, double dx, double dy) => Multiply([1, 0, dx, 0, 1, dy, 0, 0, 1], m);

    /// <summary>La misma colocación en una imagen la mitad de grande por cada nivel.</summary>
    private static double[] AtLevel(double[] m, int level)
    {
        var s = 1.0 / (1 << level);
        // El centro de los píxeles cae medio píxel más allá.
        var o = (s - 1) / 2;
        return Multiply([s, 0, o, 0, s, o, 0, 0, 1], m);
    }

    private static double[] FromLevel(double[] m, int level)
    {
        double s = 1 << level;
        var o = (s - 1) / 2;
        return Multiply([s, 0, o, 0, s, o, 0, 0, 1], m);
    }

    /// <summary>La perspectiva que lleva el cuadrado de -1 a 1 a esas cuatro esquinas.</summary>
    private static double[]? FromCorners(double[] corners)
    {
        var a = new double[8, 8];
        var b = new double[8];
        for (var i = 0; i < 4; i++)
        {
            double u = i is 1 or 2 ? 1 : -1, v = i >= 2 ? 1 : -1;
            var (x, y) = (corners[i * 2], corners[i * 2 + 1]);
            double[] first = [u, v, 1, 0, 0, 0, -u * x, -v * x], second = [0, 0, 0, u, v, 1, -u * y, -v * y];
            for (var c = 0; c < 8; c++) (a[i * 2, c], a[i * 2 + 1, c]) = (first[c], second[c]);
            (b[i * 2], b[i * 2 + 1]) = (x, y);
        }
        return Solve(a, b) is { } m ? [.. m, 1] : null;
    }

    private static double[]? Solve(double[,] a, double[] b)
    {
        var n = b.Length;
        for (var c = 0; c < n; c++)
        {
            var pivot = c;
            for (var r = c + 1; r < n; r++) if (Math.Abs(a[r, c]) > Math.Abs(a[pivot, c])) pivot = r;
            if (Math.Abs(a[pivot, c]) < 1e-10) return null;
            if (pivot != c)
            {
                for (var k = 0; k < n; k++) (a[c, k], a[pivot, k]) = (a[pivot, k], a[c, k]);
                (b[c], b[pivot]) = (b[pivot], b[c]);
            }
            for (var r = c + 1; r < n; r++)
            {
                var f = a[r, c] / a[c, c];
                for (var k = c; k < n; k++) a[r, k] -= f * a[c, k];
                b[r] -= f * b[c];
            }
        }
        var x = new double[n];
        for (var r = n - 1; r >= 0; r--)
        {
            var sum = b[r];
            for (var k = r + 1; k < n; k++) sum -= a[r, k] * x[k];
            x[r] = sum / a[r, r];
        }
        return x.All(double.IsFinite) ? x : null;
    }
}
