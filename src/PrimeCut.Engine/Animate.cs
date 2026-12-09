using System.Diagnostics;
using System.Globalization;
using System.Numerics;

namespace PrimeCut.Engine;

/// <summary>
/// Efectos animados. La interfaz calcula, para cada cuadro, una lista de números; aquí
/// se aplican a los píxeles con la misma cuenta que el sombreador de la vista previa
/// (ui/src/media/gl.ts, paso "motion"). El orden de los números es el de PARAMS.
/// </summary>
public static class Animate
{
    public const int Count = 115;

    private const int Zoom = 0, Dx = 1, Dy = 2, Angle = 3, Split = 4, Slice = 5, Bands = 6, Seed = 7,
        Wave = 8, Waves = 9, Phase = 10, Flash = 11, Dark = 12, Saturation = 13, Contrast = 14, Hue = 15, Invert = 16,
        Grain = 17, Scan = 18, Vignette = 19, Bars = 20, Pixel = 21,
        Leak = 22, LeakX = 23, LeakY = 24, LeakR = 25, LeakG = 26, LeakB = 27, Particles = 28, Density = 29, Time = 30,
        Alpha = 31, Cx = 32, Cy = 33, Edge = 34, Blur = 35, Sx = 36, Sy = 37,
        Fish = 38, Bulge = 39, Swirl = 40, ZoomBlur = 41, SpinBlur = 42, DragBlur = 43, DragAngle = 44, Chroma = 45,
        ZoneKind = 46, ZoneBlur = 47, ZoneFade = 48, ZoneX = 49, ZoneY = 50, ZoneAngle = 51, ZoneSize = 52, ZoneSoft = 53, ZoneInvert = 54,
        Rx = 55, Ry = 56, Persp = 57, Cyl = 58, CylTurn = 59, Sph = 60, SphTurn = 61, Mon = 62, M0 = 63, Rip = 72, RipF = 73, RipPh = 74, BendY = 75,
        Kaleido = 76, MirrorX = 77, MirrorY = 78, Blocks = 79, Poster = 80, Halftone = 81, Contour = 82,
        Tunnel = 83, Skew = 84, Dither = 85, VSlice = 86, VBands = 87, Polar = 88,
        Flute = 89, Flutes = 90, FluteP = 91, FluteDir = 92, ZoneVeil = 93, ZoneSeam = 94,
        PWipe = 95, PCell = 96, PAngle = 97, PRag = 98, PBand = 99, PSoft = 100, PTint = 101, PR = 102, PG = 103, PB = 104,
        PBoxX = 105, PBoxY = 106, PBoxW = 107, PBoxH = 108,
        GWipe = 109, GCols = 110, GRows = 111, GOrder = 112, GGap = 113, GCorner = 114;

    /// <summary>Cuadrícula: el turno de una baldosa, de 0 (la primera) a 1 (la última). Igual que gridRank de gridwipe.ts.</summary>
    private static float GridRank(int order, float c, float r, float cols, float rows)
    {
        var n = Math.Max(1f, cols * rows - 1);
        switch (order)
        {
            case 0: return (r * cols + c) / n;
            case 1: return (c * rows + r) / n;
            case 2: return (r * cols + (r % 2 > 0.5f ? cols - 1 - c : c)) / n;
            case 3: return (c + r) / Math.Max(1f, cols + rows - 2);
            case 4: return (cols - 1 - c + r) / Math.Max(1f, cols + rows - 2);
            case 5: return Hash((int)c * 7 + 3, (int)r * 13 + 5);
            case 6:
            {
                var k = Math.Min(Math.Min(c, r), Math.Min(cols - 1 - c, rows - 1 - r));
                float w = cols - 2 * k, h = rows - 2 * k;
                float pos;
                if (h < 1.5f) pos = c - k;
                else if (w < 1.5f) pos = r - k;
                else if (r < k + 0.5f) pos = c - k;
                else if (c > cols - 1.5f - k) pos = w - 1 + (r - k);
                else if (r > rows - 1.5f - k) pos = w - 1 + (h - 1) + (cols - 1 - k - c);
                else pos = 2 * (w - 1) + (h - 1) + (rows - 1 - k - r);
                return (cols * rows - w * h + pos) / n;
            }
            case 7: return (c + r) % 2 * 0.5f + 0.5f * (r * cols + c) / n;
            default:
            {
                var far = Math.Max(0.0001f, MathF.Sqrt((cols - 1) * 0.5f * ((cols - 1) * 0.5f) + (rows - 1) * 0.5f * ((rows - 1) * 0.5f)));
                float dx = c - (cols - 1) * 0.5f, dy = r - (rows - 1) * 0.5f;
                var k = MathF.Sqrt(dx * dx + dy * dy) / far;
                return order == 8 ? k : 1 - k;
            }
        }
    }

    /// <summary>
    /// Cuadrícula: cuánto se ve un píxel (1 a la vista, 0 tapado). Cada baldosa crece desde su centro en su turno, con un
    /// espacio y unas esquinas redondeadas que se cierran al terminar (igual que gridVisible del sombreador).
    /// </summary>
    private static float GridVisible(ReadOnlySpan<float> p, int x, int y, int width, int height)
    {
        if (p[GWipe] <= 0) return 1;
        float ox = 0, oy = 0, sw = width, sh = height;
        if (p[PBoxW] > 0)
        {
            ox = p[PBoxX] * width;
            oy = p[PBoxY] * height;
            sw = p[PBoxW] * width;
            sh = Math.Max(0.0001f, p[PBoxH]) * height;
        }
        var cols = Math.Max(1f, MathF.Floor(p[GCols] + 0.5f));
        var rows = Math.Max(1f, MathF.Floor(p[GRows] + 0.5f));
        float hx = x + 0.5f, hy = y + 0.5f;
        var tx = Math.Clamp(MathF.Floor((hx - ox) / sw * cols), 0, cols - 1);
        var ty = Math.Clamp(MathF.Floor((hy - oy) / sh * rows), 0, rows - 1);
        var order = (int)MathF.Floor(MathF.Abs(p[GOrder]) + 0.5f) - 1;
        var rank = GridRank(order, tx, ty, cols, rows);
        if (p[GOrder] < 0) rank = 1 - rank;
        var tp = Math.Clamp((1 - Math.Clamp(p[GWipe], 0, 1) - rank * 0.5f) / 0.5f, 0, 1);
        if (tp <= 0) return 0;
        if (tp >= 1) return 1;
        var s = tp * tp * (3 - 2 * tp);
        float cw = sw / cols, ch = sh / rows;
        float gw = cw * 0.5f * s - Math.Clamp(p[GGap], 0, 1) * Math.Min(cw, ch) * 0.5f * (1 - s);
        float gh = ch * 0.5f * s - Math.Clamp(p[GGap], 0, 1) * Math.Min(cw, ch) * 0.5f * (1 - s);
        if (gw <= 0 || gh <= 0) return 0;
        var rad = Math.Min(Math.Clamp(p[GCorner], 0, 1) * Math.Min(cw, ch) * 0.5f * (1 - s), Math.Min(gw, gh));
        float qx = MathF.Abs(hx - (ox + (tx + 0.5f) * cw)) - (gw - rad);
        float qy = MathF.Abs(hy - (oy + (ty + 0.5f) * ch)) - (gh - rad);
        var d = MathF.Sqrt(Math.Max(qx, 0) * Math.Max(qx, 0) + Math.Max(qy, 0) * Math.Max(qy, 0)) + Math.Min(Math.Max(qx, qy), 0) - rad;
        return Math.Clamp(0.5f - d, 0, 1);
    }

    /// <summary>
    /// Barrido de píxeles: el estado del bloque de un píxel (igual que pixelWipe del sombreador). Devuelve 1 o más si
    /// se ve entero, 0 o menos si está tapado y entre medias la franja que avanza; si va de color y el centro del bloque.
    /// </summary>
    private static float PixelWipe(ReadOnlySpan<float> p, int x, int y, int width, int height, out bool colored, out float cu, out float cv)
    {
        colored = false;
        cu = x + 0.5f;
        cv = y + 0.5f;
        if (p[PWipe] <= 0) return 2;
        var cell = Math.Max(2f, MathF.Floor(p[PCell] * height + 0.5f));
        var bx = MathF.Floor(x / cell);
        var by = MathF.Floor(y / cell);
        float nx = (bx + 0.5f) * cell / width, ny = (by + 0.5f) * cell / height;
        if (p[PBoxW] > 0)
        {
            nx = (nx - p[PBoxX]) / p[PBoxW];
            ny = (ny - p[PBoxY]) / Math.Max(0.0001f, p[PBoxH]);
        }
        float ca = MathF.Cos(p[PAngle]), sa = MathF.Sin(p[PAngle]);
        float lo = Math.Min(0, ca) + Math.Min(0, sa), hi = Math.Max(0, ca) + Math.Max(0, sa);
        float rag = Math.Max(0, p[PRag]), band = Math.Max(0.0001f, p[PBand]);
        var s = (nx * ca + ny * sa - lo) / Math.Max(0.0001f, hi - lo) + rag * (Hash((int)bx + 3, (int)by + 11) - 0.5f);
        var f = -rag * 0.5f + (1 - Math.Clamp(p[PWipe], 0, 1)) * (1 + rag + band);
        colored = Hash((int)bx + 5, (int)by + 9) < p[PTint];
        cu = (bx + 0.5f) * cell;
        cv = (by + 0.5f) * cell;
        return (f - s) / band;
    }

    /// <summary>Número entre 0 y 1 a partir de dos enteros; idéntico en el sombreador.</summary>
    private static float Hash(int a, int b)
    {
        unchecked
        {
            var h = (uint)a * 374761393u + (uint)b * 668265263u;
            h = (h ^ (h >> 13)) * 1274126177u;
            h ^= h >> 16;
            return (h & 0xFFFFFFu) / 16777216f;
        }
    }

    private static int Floor(float v) => (int)MathF.Floor(v);

    /// <summary>
    /// El códec sin pérdida de las copias intermedias: UtVideo va mucho más rápido que FFV1 (cada capa de
    /// efectos pasa por tres), pero ocupa unas dos veces y media más. Si la copia pasaría de ~3 GB, FFV1.
    /// </summary>
    internal static string Lossless(int width, int height, int frames) => (long)(width * (long)height * frames * 1.3) > 3_000_000_000L ? "ffv1" : "utvideo";

    /// <summary>Aplica una lista de números a un cuadro RGBA.</summary>
    public static void Apply(byte[] source, byte[] target, int width, int height, ReadOnlyMemory<float> parameters)
    {
        var sigma = parameters.Span[Blur] * height;
        if (sigma > 0.05f)
        {
            // El desenfoque va antes que todo, en dos pasadas, como en la vista previa.
            var across = new byte[source.Length];
            var down = new byte[source.Length];
            Gauss(source, across, width, height, sigma, 1, 0);
            Gauss(across, down, width, height, sigma, 0, 1);
            source = down;
        }

        // El desenfoque de la zona: una copia a un tercio y otra entera.
        byte[] third = source, whole = source;
        var wide = parameters.Span[ZoneBlur] * height;
        if (wide > 0.05f)
        {
            third = BlurSmall(source, width, height, wide / 3);
            whole = BlurSmall(source, width, height, wide);
        }
        var sharp = source;

        Parallel.For(0, height, y =>
        {
            var p = parameters.Span;
            float w = width, h = height;
            var bar = Floor(p[Bars] * h + 0.5f);
            var side = p[Pixel] > 0 ? Math.Max(1, Floor(p[Pixel] * h + 0.5f)) : 0;
            float cos = MathF.Cos(p[Angle]), sin = MathF.Sin(p[Angle]);
            var zoom = Math.Max(0.01f, p[Zoom]);
            var line = Math.Max(2, Floor(h / 180f + 0.5f) * 2);
            var hueCos = MathF.Cos(p[Hue]);
            var hueSin = MathF.Sin(p[Hue]);
            // Zoom, giro y arrastre: sin zona, todos los puntos recorren lo mismo y las cuentas se hacen una vez.
            var spread = p[ZoomBlur] > 0 || p[SpinBlur] != 0 || p[DragBlur] > 0;
            var flat = p[ZoneKind] < 0.5f;
            var plain = p[ZoneBlur] <= 0 && p[Chroma] == 0 && p[Split] == 0;
            // En 3D cada punto se lee entre sus vecinos (como la vista previa): los bordes inclinados salen suaves.
            var smooth = plain && Smooth3D(p);
            var dragCos = MathF.Cos(p[DragAngle]);
            var dragSin = MathF.Sin(p[DragAngle]);
            float[]? stepNear = null, stepCos = null, stepSin = null, stepDx = null, stepDy = null;
            if (spread && flat)
            {
                (stepNear, stepCos, stepSin, stepDx, stepDy) = (new float[Steps], new float[Steps], new float[Steps], new float[Steps], new float[Steps]);
                for (var k = 0; k < Steps; k++)
                {
                    var f = k / (Steps - 1f);
                    var turn = p[SpinBlur] * (f - 0.5f);
                    var drag = p[DragBlur] * h * (f - 0.5f);
                    stepNear[k] = 1 - p[ZoomBlur] * f;
                    stepCos[k] = MathF.Cos(turn);
                    stepSin[k] = MathF.Sin(turn);
                    stepDx[k] = dragCos * drag;
                    stepDy[k] = dragSin * drag;
                }
            }

            for (var x = 0; x < width; x++)
            {
                var at = (y * width + x) * 4;
                if (bar > 0 && (y < bar || y >= height - bar))
                {
                    target[at] = target[at + 1] = target[at + 2] = 0;
                    target[at + 3] = source[at + 3];
                    continue;
                }

                float u = x + 0.5f, v = y + 0.5f;
                if (side > 0)
                {
                    u = (Floor((float)x / side) + 0.5f) * side;
                    v = (Floor((float)y / side) + 0.5f) * side;
                }
                var pw = PixelWipe(p, x, y, width, height, out var pwColored, out var pwU, out var pwV);
                if (pw <= 0)
                {
                    target[at] = target[at + 1] = target[at + 2] = target[at + 3] = 0;
                    continue;
                }
                var gridShown = GridVisible(p, x, y, width, height);
                if (gridShown <= 0)
                {
                    target[at] = target[at + 1] = target[at + 2] = target[at + 3] = 0;
                    continue;
                }
                // En la franja, cada bloque toma el color de su centro.
                if (pw < 1)
                {
                    u = pwU;
                    v = pwV;
                }
                if (p[Fish] != 0 || p[Bulge] != 0 || p[Swirl] != 0)
                {
                    // Las lentes: las esquinas se quedan quietas.
                    float ox = p[Cx] * w, oy = p[Cy] * h, lx = u - ox, ly = v - oy;
                    float rm = MathF.Sqrt(w * w + h * h) / 2, r0 = MathF.Sqrt(lx * lx + ly * ly);
                    var scale = 1f;
                    if (p[Fish] != 0) scale *= (1 - p[Fish] + p[Fish] * (r0 * r0) / (rm * rm)) / Math.Max(1, 1 - p[Fish]);
                    if (p[Bulge] != 0 && r0 < h * 0.45f)
                    {
                        var t = 1 - r0 / (h * 0.45f);
                        scale *= 1 - p[Bulge] * t * t;
                    }
                    lx *= scale;
                    ly *= scale;
                    if (p[Swirl] != 0)
                    {
                        var t = Math.Max(0, 1 - r0 / (h * 0.5f));
                        var turn = p[Swirl] * t * t;
                        var nx = lx * MathF.Cos(turn) - ly * MathF.Sin(turn);
                        ly = lx * MathF.Sin(turn) + ly * MathF.Cos(turn);
                        lx = nx;
                    }
                    u = ox + lx;
                    v = oy + ly;
                }
                if (p[Rx] != 0 || p[Ry] != 0 || p[Mon] > 0.5f)
                {
                    // En 3D: el cuadro es un plano que se inclina y gira; se mira desde la distancia D (en altos del cuadro).
                    float ox = p[Cx] * w, oy = p[Cy] * h;
                    var d = p[Persp] > 0 ? p[Persp] : 3f;
                    float px = (u - ox) / h, py = (v - oy) / h;
                    // La matriz R del plano, por filas: la de los números m0 a m8, o la de inclinar y dar la vuelta.
                    float r00, r01, r02, r10, r11, r12, r20, r21, r22;
                    if (p[Mon] > 0.5f)
                        (r00, r01, r02, r10, r11, r12, r20, r21, r22) = (p[M0], p[M0 + 1], p[M0 + 2], p[M0 + 3], p[M0 + 4], p[M0 + 5], p[M0 + 6], p[M0 + 7], p[M0 + 8]);
                    else
                    {
                        float cxr = MathF.Cos(p[Rx]), sxr = MathF.Sin(p[Rx]), cyr = MathF.Cos(p[Ry]), syr = MathF.Sin(p[Ry]);
                        (r00, r01, r02, r10, r11, r12, r20, r21, r22) = (cyr, 0, syr, sxr * syr, cxr, -sxr * cyr, -cxr * syr, sxr, cxr * cyr);
                    }
                    var denom = r02 * px + r12 * py + r22 * d;
                    // De frente o por detrás (el reverso se ve al revés); de canto, nada.
                    var t = MathF.Abs(denom) < 0.0001f ? -1f : d * r22 / denom;
                    if (t <= 0) u = -1e6f;
                    else
                    {
                        float hx = t * px, hy = t * py, hz = d * (t - 1);
                        u = ox + (r00 * hx + r10 * hy + r20 * hz) * h;
                        v = oy + (r01 * hx + r11 * hy + r21 * hz) * h;
                    }
                }
                if (p[Cyl] > 0)
                {
                    // En un cilindro vertical: toda la anchura da la vuelta, y se ve la mitad de delante.
                    var xs = (u - p[Cx] * w) / h;
                    if (MathF.Abs(xs) > p[Cyl]) u = -1e6f;
                    else
                    {
                        // Largo del arco: con un radio grande se ve casi plano; con uno pequeño, curvado.
                        u = p[Cx] * w + p[Cyl] * (MathF.Asin(xs / p[Cyl]) + p[CylTurn]) * h;
                        u -= w * MathF.Floor(u / w);
                    }
                }
                if (p[Sph] > 0)
                {
                    // Sobre una esfera: el cuadro entero envuelve la bola.
                    float xs = (u - p[Cx] * w) / h, ys = (v - p[Cy] * h) / h;
                    var r2 = xs * xs + ys * ys;
                    if (r2 > p[Sph] * p[Sph]) u = -1e6f;
                    else
                    {
                        var depth = MathF.Sqrt(p[Sph] * p[Sph] - r2);
                        u = p[Cx] * w + p[Sph] * (MathF.Atan2(xs, depth) + p[SphTurn]) * h;
                        u -= w * MathF.Floor(u / w);
                        v = p[Cy] * h + p[Sph] * MathF.Asin(ys / p[Sph]) * h;
                    }
                }
                if (p[Rip] != 0)
                {
                    // Ondulación radial: las ondas salen del centro.
                    float xs = (u - p[Cx] * w) / h, ys = (v - p[Cy] * h) / h;
                    var ring = MathF.Sqrt(xs * xs + ys * ys);
                    if (ring > 0.0001f)
                    {
                        var moved = (ring + p[Rip] * MathF.Sin(ring * p[RipF] - p[RipPh])) / ring;
                        u = p[Cx] * w + xs * moved * h;
                        v = p[Cy] * h + ys * moved * h;
                    }
                }
                if (p[BendY] != 0)
                {
                    // Doblar: los lados suben o bajan según lo lejos que están del centro.
                    var xs = (u - p[Cx] * w) / h;
                    v -= p[BendY] * xs * xs * h;
                }
                if (p[Kaleido] > 0)
                {
                    // Caleidoscopio: el ángulo se pliega en un sector y se repite con espejo.
                    var seg = 6.2831853f / (2f + MathF.Floor(p[Kaleido] * 10f + 0.5f));
                    float ox = p[Cx] * w, oy = p[Cy] * h;
                    float lx = u - ox, ly = v - oy;
                    var ang = MathF.Atan2(ly, lx);
                    ang -= seg * MathF.Floor(ang / seg);
                    if (ang > seg * 0.5f) ang = seg - ang;
                    var rad = MathF.Sqrt(lx * lx + ly * ly);
                    u = ox + MathF.Cos(ang) * rad;
                    v = oy + MathF.Sin(ang) * rad;
                }
                if (p[MirrorX] > 0)
                {
                    var ox = p[Cx] * w;
                    var amount = Math.Clamp(p[MirrorX], 0, 1);
                    u = u + (ox - MathF.Abs(u - ox) - u) * amount;
                }
                if (p[MirrorY] > 0)
                {
                    var oy = p[Cy] * h;
                    var amount = Math.Clamp(p[MirrorY], 0, 1);
                    v = v + (oy - MathF.Abs(v - oy) - v) * amount;
                }
                if (p[Blocks] > 0)
                {
                    // Bloques: cada celda se corre un poco, siempre igual (hash determinista).
                    var cell = Math.Max(2f, MathF.Floor(h * (0.02f + 0.18f * p[Blocks]) + 0.5f));
                    var bx = Floor(u / cell);
                    var by = Floor(v / cell);
                    var shift = cell * Math.Min(1f, p[Blocks] * 2f);
                    u += (Hash(bx, by) - 0.5f) * shift;
                    v += (Hash(bx + 17, by + 31) - 0.5f) * shift;
                }
                if (p[Tunnel] != 0)
                {
                    // Túnel: el centro se estira y las orillas se comprimen.
                    float ox = p[Cx] * w, oy = p[Cy] * h;
                    float lx = u - ox, ly = v - oy;
                    var ring = MathF.Sqrt(lx * lx + ly * ly) / h;
                    var pull = 1f + p[Tunnel] * (1f / (ring + 0.35f) - 1f) * 0.5f;
                    u = ox + lx * pull;
                    v = oy + ly * pull;
                }
                if (p[Skew] != 0)
                {
                    // Inclinar: cada fila se corre a los lados.
                    u += p[Skew] * (v - p[Cy] * h);
                }
                if (p[VSlice] > 0)
                {
                    // Tiras verticales descolocadas (como las franjas horizontales de Slice).
                    var vb = Math.Max(1, Floor(p[VBands] + 0.5f));
                    var band = Floor(u / w * vb);
                    var seed = Floor(p[Seed] + 0.5f);
                    if (Hash(band, seed) > 0.6f) v += (Hash(band, seed + 1) * 2f - 1f) * p[VSlice] * h;
                }
                if (p[Polar] > 0)
                {
                    // Polares: el ángulo pasa a ser la horizontal y el radio la vertical.
                    float ox = p[Cx] * w, oy = p[Cy] * h;
                    float lx = (u - ox) / h, ly = (v - oy) / h;
                    var pa = MathF.Atan2(ly, lx) / 6.2831853f + 0.5f;
                    var pr = MathF.Sqrt(lx * lx + ly * ly);
                    var amount = Math.Clamp(p[Polar], 0, 1);
                    u = u + (ox + pa * w - u) * amount;
                    v = v + (oy + pr * h - v) * amount;
                }
                if (p[Flute] != 0)
                {
                    // Cristal acanalado: cada estría es una lente que estira lo de detrás (o le da la vuelta, de 1 en adelante).
                    var cols = p[FluteDir] > 0.5f;
                    var len = cols ? w : h;
                    var size = len / Math.Max(0.5f, p[Flutes]);
                    var q = cols ? u : v;
                    var mid = (MathF.Floor(q / size - p[FluteP]) + 0.5f + p[FluteP]) * size;
                    q = mid + (q - mid) * (1 - p[Flute]);
                    // Lo que caería fuera del cuadro, ya apretado por el zoom y el estirado de abajo, se toma en espejo:
                    // así no se repite una fila.
                    var span = Math.Max(0.01f, p[Zoom]) * Math.Max(0.001f, cols ? p[Sx] : p[Sy]);
                    var lo = (cols ? p[Cx] + p[Dx] : p[Cy] + p[Dy]) * len - (cols ? p[Cx] : p[Cy]) * len * span;
                    var room = len * span;
                    q = MathF.Abs(q - lo);
                    q = room - MathF.Abs(room - (q - 2 * room * MathF.Floor(q / (2 * room))));
                    if (cols) u = q + lo;
                    else v = q + lo;
                }
                var du = u - p[Cx] * w - p[Dx] * w;
                var dv = v - p[Cy] * h - p[Dy] * h;
                var su = (du * cos + dv * sin) / (zoom * Math.Max(0.001f, p[Sx])) + p[Cx] * w;
                var sv = (-du * sin + dv * cos) / (zoom * Math.Max(0.001f, p[Sy])) + p[Cy] * h;
                if (p[Edge] > 0.5f && (su < 0 || su >= w || sv < 0 || sv >= h))
                {
                    target[at] = target[at + 1] = target[at + 2] = target[at + 3] = 0;
                    continue;
                }
                if (p[Wave] != 0) su += p[Wave] * w * MathF.Sin(sv / h * p[Waves] * 6.2831853f + p[Phase]);
                if (p[Slice] > 0)
                {
                    var band = Floor(v / h * p[Bands]);
                    var seed = Floor(p[Seed] + 0.5f);
                    if (Hash(band, seed) > 0.6f) su += (Hash(band, seed + 1) * 2 - 1) * p[Slice] * w;
                }

                var zw = ZoneWeight(p, x, y, width, height);
                float r, g, b, opaque;
                // Donde la zona no actúa (casi nada de peso) no hay nada que promediar.
                if (spread && zw > 0.0005f)
                {
                    // Zoom, giro o arrastre: la media de lo que recorre cada punto.
                    float ox = p[Cx] * w, oy = p[Cy] * h, qx = su - ox, qy = sv - oy;
                    float sr = 0, sg = 0, sb = 0, sa = 0;
                    for (var i = 0; i < Steps; i++)
                    {
                        float ax, ay;
                        if (stepNear is not null)
                        {
                            ax = (qx * stepCos![i] - qy * stepSin![i]) * stepNear[i] + ox + stepDx![i];
                            ay = (qx * stepSin[i] + qy * stepCos[i]) * stepNear[i] + oy + stepDy![i];
                        }
                        else
                        {
                            var f = i / (Steps - 1f);
                            float near = 1 - p[ZoomBlur] * zw * f, turn = p[SpinBlur] * zw * (f - 0.5f), drag = p[DragBlur] * zw * h * (f - 0.5f);
                            float tc = MathF.Cos(turn), ts = MathF.Sin(turn);
                            ax = (qx * tc - qy * ts) * near + ox + dragCos * drag;
                            ay = (qx * ts + qy * tc) * near + oy + dragSin * drag;
                        }
                        float tr, tg, tb, ta;
                        if (smooth) TakeSmooth(sharp, ax, ay, width, height, out tr, out tg, out tb, out ta);
                        else if (plain) TakeFast(sharp, ax, ay, width, height, out tr, out tg, out tb, out ta);
                        else Take(sharp, third, whole, p, ax, ay, zw, width, height, out tr, out tg, out tb, out ta);
                        sr += tr;
                        sg += tg;
                        sb += tb;
                        sa += ta;
                    }
                    (r, g, b, opaque) = (sr / Steps, sg / Steps, sb / Steps, sa / Steps);
                }
                else if (smooth) TakeSmooth(sharp, su, sv, width, height, out r, out g, out b, out opaque);
                else if (plain) TakeFast(sharp, su, sv, width, height, out r, out g, out b, out opaque);
                else Take(sharp, third, whole, p, su, sv, zw, width, height, out r, out g, out b, out opaque);
                var shown = pw < 1 ? 1 + (pw - 1) * Math.Clamp(p[PSoft], 0, 1) : 1;
                var alpha = (byte)(opaque * 255 * Math.Clamp(p[Alpha], 0, 1) * (1 - Math.Clamp(p[ZoneFade], 0, 1) * zw) * shown * gridShown + 0.5f);

                if (p[Saturation] != 1)
                {
                    var l = 0.2126f * r + 0.7152f * g + 0.0722f * b;
                    r = l + (r - l) * p[Saturation];
                    g = l + (g - l) * p[Saturation];
                    b = l + (b - l) * p[Saturation];
                }
                if (p[Contrast] != 1)
                {
                    r = (r - 0.5f) * p[Contrast] + 0.5f;
                    g = (g - 0.5f) * p[Contrast] + 0.5f;
                    b = (b - 0.5f) * p[Contrast] + 0.5f;
                }
                if (p[Hue] != 0)
                {
                    var yy = 0.299f * r + 0.587f * g + 0.114f * b;
                    var i = 0.596f * r - 0.274f * g - 0.322f * b;
                    var q = 0.211f * r - 0.523f * g + 0.312f * b;
                    var ii = i * hueCos - q * hueSin;
                    var qq = i * hueSin + q * hueCos;
                    r = yy + 0.956f * ii + 0.621f * qq;
                    g = yy - 0.272f * ii - 0.647f * qq;
                    b = yy - 1.106f * ii + 1.703f * qq;
                }
                if (p[Invert] != 0)
                {
                    r += (1 - 2 * r) * p[Invert];
                    g += (1 - 2 * g) * p[Invert];
                    b += (1 - 2 * b) * p[Invert];
                }
                if (p[Poster] > 0)
                {
                    // Póster: los canales se cuantizan en pocos escalones.
                    var levels = 2f + MathF.Floor(p[Poster] * 22f + 0.5f);
                    r = Math.Clamp(MathF.Floor(r * levels) / (levels - 1f), 0, 1);
                    g = Math.Clamp(MathF.Floor(g * levels) / (levels - 1f), 0, 1);
                    b = Math.Clamp(MathF.Floor(b * levels) / (levels - 1f), 0, 1);
                }
                if (p[Halftone] > 0)
                {
                    // Semitono: puntos girados 45° cuyo tamaño sale de la luz del píxel.
                    var cell = Math.Max(2f, MathF.Floor(h * (0.01f + 0.12f * p[Halftone]) + 0.5f));
                    var gx = u * 0.70710678f + v * 0.70710678f;
                    var gy = -u * 0.70710678f + v * 0.70710678f;
                    var fx = (gx - MathF.Floor(gx / cell) * cell) / cell - 0.5f;
                    var fy = (gy - MathF.Floor(gy / cell) * cell) / cell - 0.5f;
                    var dot = MathF.Sqrt(fx * fx + fy * fy);
                    var lum = 0.299f * r + 0.587f * g + 0.114f * b;
                    var radius = 0.5f * MathF.Sqrt(Math.Clamp(lum, 0, 1));
                    var ink = 1f - Smoothstep(radius, radius + 0.08f, dot);
                    var weight = Math.Clamp(p[Halftone] * 3f, 0, 1);
                    r += (ink - r) * weight;
                    g += (ink - g) * weight;
                    b += (ink - b) * weight;
                }
                if (p[Contour] > 0)
                {
                    // Contorno: blancos donde la luz cambia de un píxel al de al lado.
                    Take(sharp, third, whole, p, su - 2f, sv, zw, width, height, out var lr, out var lg, out var lb, out _);
                    Take(sharp, third, whole, p, su + 2f, sv, zw, width, height, out var rr, out var rg, out var rb, out _);
                    Take(sharp, third, whole, p, su, sv - 2f, zw, width, height, out var ur, out var ug, out var ub, out _);
                    Take(sharp, third, whole, p, su, sv + 2f, zw, width, height, out var dr, out var dg, out var db, out _);
                    var lm = 0.299f * lr + 0.587f * lg + 0.114f * lb;
                    var rm = 0.299f * rr + 0.587f * rg + 0.114f * rb;
                    var um = 0.299f * ur + 0.587f * ug + 0.114f * ub;
                    var dm = 0.299f * dr + 0.587f * dg + 0.114f * db;
                    var edge = Math.Clamp((MathF.Abs(rm - lm) + MathF.Abs(dm - um)) * 2.5f, 0, 1) * Math.Clamp(p[Contour], 0, 1);
                    r += (1 - r) * edge;
                    g += (1 - g) * edge;
                    b += (1 - b) * edge;
                }
                if (p[Dither] > 0)
                {
                    // Tramado ordenado 4×4: el patrón decide si el píxel queda claro u oscuro.
                    var bx = x % 4;
                    var by = y % 4;
                    var pattern = (bx * 4 + by * 2 + bx * by) % 16 / 16f;
                    var lum = 0.299f * r + 0.587f * g + 0.114f * b;
                    var on = lum >= pattern ? 1f : 0f;
                    var weight = Math.Clamp(p[Dither], 0, 1);
                    r += (on - r) * weight;
                    g += (on - g) * weight;
                    b += (on - b) * weight;
                }
                if (p[Leak] > 0)
                {
                    var lx = (x + 0.5f) / w - p[LeakX];
                    var ly = ((y + 0.5f) / h - p[LeakY]) * h / w;
                    var fall = Math.Max(0, 1 - MathF.Sqrt(lx * lx + ly * ly) / 0.8f);
                    var k = p[Leak] * fall * fall;
                    r = 1 - (1 - r) * (1 - p[LeakR] * k);
                    g = 1 - (1 - g) * (1 - p[LeakG] * k);
                    b = 1 - (1 - b) * (1 - p[LeakB] * k);
                }
                if (p[Vignette] > 0)
                {
                    var vx = x + 0.5f - w / 2;
                    var vy = y + 0.5f - h / 2;
                    var d = (vx * vx + vy * vy) / (w * w / 4 + h * h / 4);
                    var keep = 1 - p[Vignette] * d;
                    r *= keep;
                    g *= keep;
                    b *= keep;
                }
                if (p[Scan] > 0 && y % line < line / 2)
                {
                    var keep = 1 - 0.6f * p[Scan];
                    r *= keep;
                    g *= keep;
                    b *= keep;
                }
                if (p[Grain] > 0)
                {
                    var n = (Hash(x + y * width, Floor(p[Time] * 30)) - 0.5f) * p[Grain] * 0.35f;
                    r += n;
                    g += n;
                    b += n;
                }
                if (p[Particles] > 0) Particle(p, x, y, height, ref r, ref g, ref b);
                if (p[ZoneVeil] > 0 || p[ZoneSeam] > 0)
                {
                    // Velo y costuras: lo que tapa la zona se aclara y, en baldosas, sus bordes llevan una línea clara.
                    var lift = Math.Clamp((p[ZoneVeil] + p[ZoneSeam] * TileSeam(p, x, y, width, height)) * zw, 0, 1);
                    r += (1 - r) * lift;
                    g += (1 - g) * lift;
                    b += (1 - b) * lift;
                }
                if (p[Flash] != 0)
                {
                    r += (1 - r) * p[Flash];
                    g += (1 - g) * p[Flash];
                    b += (1 - b) * p[Flash];
                }
                if (p[Dark] != 0)
                {
                    r *= 1 - p[Dark];
                    g *= 1 - p[Dark];
                    b *= 1 - p[Dark];
                }
                if (pw < 1 && pwColored)
                {
                    r = p[PR];
                    g = p[PG];
                    b = p[PB];
                }

                target[at] = Byte(r);
                target[at + 1] = Byte(g);
                target[at + 2] = Byte(b);
                target[at + 3] = alpha;
            }
        });

        static byte Byte(float v) => (byte)(Math.Clamp(v, 0, 1) * 255f + 0.5f);
    }

    /// <summary>La misma curva que smoothstep del sombreador.</summary>
    private static float Smoothstep(float from, float to, float value)
    {
        var t = Math.Clamp((value - from) / (to - from), 0, 1);
        return t * t * (3 - 2 * t);
    }

    /// <summary>Cuánto actúa la zona en ese píxel; 1 en todo si no hay zona (igual que en el sombreador).</summary>
    private static float ZoneWeight(ReadOnlySpan<float> p, int x, int y, int width, int height)
    {
        var kind = Floor(p[ZoneKind] + 0.5f);
        if (kind == 0) return 1;
        float px = x + 0.5f, py = y + 0.5f, jitter = 0;
        float zx = (px - p[ZoneX] * width) / height, zy = (py - p[ZoneY] * height) / height;
        if (kind == 4)
        {
            // Baldosas: la zona lineal, pero entera por baldosas (cuatro filas y las columnas que quepan, siete en 16:9),
            // cada una con un poco de azar. Se mide en fracciones del cuadro: va de 0 a 1 en cualquier formato.
            var (tw, th) = TileSize(width, height);
            var bx = Floor(px / tw);
            var by = Floor(py / th);
            zx = (bx + 0.5f) * tw / width - p[ZoneX];
            zy = (by + 0.5f) * th / height - p[ZoneY];
            jitter = (Hash(bx + 41, by + 7) - 0.5f) * tw / width;
        }
        var s = kind == 2 ? MathF.Sqrt(zx * zx + zy * zy) : zx * MathF.Cos(p[ZoneAngle]) + zy * MathF.Sin(p[ZoneAngle]) + jitter;
        if (kind == 3) s = MathF.Abs(s);
        var t = Math.Clamp((s - p[ZoneSize]) / Math.Max(0.001f, p[ZoneSoft]) + 0.5f, 0, 1);
        t = t * t * (3 - 2 * t);
        return p[ZoneInvert] > 0.5f ? 1 - t : t;
    }

    /// <summary>Las baldosas de la zona: cuatro filas y tantas columnas como quepan casi cuadradas (igual que en el sombreador).</summary>
    private static (float Width, float Height) TileSize(int width, int height)
    {
        var th = height * 0.25f;
        return (width / Math.Max(1f, MathF.Floor(width / th + 0.5f)), th);
    }

    /// <summary>1 sobre el borde de una baldosa (una línea de dos píxeles a 720), 0 lejos de él.</summary>
    private static float TileSeam(ReadOnlySpan<float> p, int x, int y, int width, int height)
    {
        if (Floor(p[ZoneKind] + 0.5f) != 4) return 0;
        var (tw, th) = TileSize(width, height);
        float fx = Mod(x + 0.5f, tw), fy = Mod(y + 0.5f, th);
        var d = Math.Min(Math.Min(fx, tw - fx), Math.Min(fy, th - fy));
        var line = height / 720f;
        return 1 - Smoothstep(line * 0.5f, line * 1.5f, d);
    }

    /// <summary>El resto como mod() del sombreador: siempre del signo del divisor.</summary>
    private static float Mod(float a, float b) => a - b * MathF.Floor(a / b);

    /// <summary>Cuántos instantes se promedian en un desenfoque de zoom, giro o arrastre.</summary>
    private const int Steps = 24;

    /// <summary>Un punto sin desenfoque de zona ni canales separados: se lee tal cual.</summary>
    [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.AggressiveInlining)]
    private static void TakeFast(byte[] sharp, float ax, float ay, int width, int height, out float r, out float g, out float b, out float a)
    {
        var at = (Math.Clamp(Floor(ay), 0, height - 1) * width + Math.Clamp(Floor(ax), 0, width - 1)) * 4;
        r = sharp[at] / 255f;
        g = sharp[at + 1] / 255f;
        b = sharp[at + 2] / 255f;
        a = sharp[at + 3] / 255f;
    }

    /// <summary>Si el cuadro va en 3D: un plano inclinado o girado, un cilindro o una esfera.</summary>
    private static bool Smooth3D(ReadOnlySpan<float> p) => p[Rx] != 0 || p[Ry] != 0 || p[Mon] > 0.5f || p[Cyl] > 0 || p[Sph] > 0;

    /// <summary>
    /// Un punto entre sus cuatro vecinos, con el alfa premultiplicado (sin halo oscuro), como `atSmooth` del sombreador:
    /// los centros de los píxeles caen en x + 0,5, así que sin girar sale el mismo píxel.
    /// </summary>
    private static void TakeSmooth(byte[] sharp, float ax, float ay, int width, int height, out float r, out float g, out float b, out float a)
    {
        float fxs = ax - 0.5f, fys = ay - 0.5f;
        int i = Floor(fxs), j = Floor(fys);
        float fx = fxs - i, fy = fys - j;
        float sr = 0, sg = 0, sb = 0, sa = 0;
        for (var k = 0; k < 4; k++)
        {
            int dx = k & 1, dy = k >> 1;
            var weight = (dx == 1 ? fx : 1 - fx) * (dy == 1 ? fy : 1 - fy);
            var at = (Math.Clamp(j + dy, 0, height - 1) * width + Math.Clamp(i + dx, 0, width - 1)) * 4;
            var alpha = sharp[at + 3] / 255f * weight;
            sr += sharp[at] / 255f * alpha;
            sg += sharp[at + 1] / 255f * alpha;
            sb += sharp[at + 2] / 255f * alpha;
            sa += alpha;
        }
        if (sa > 0) (r, g, b) = (sr / sa, sg / sa, sb / sa);
        else (r, g, b) = (0, 0, 0);
        a = sa;
    }

    [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.AggressiveInlining)]
    private static float Soft(byte[] sharp, byte[] third, byte[] whole, bool blurry, float k, int width, int height, float px, float py, int channel)
    {
        var at = (Math.Clamp(Floor(py), 0, height - 1) * width + Math.Clamp(Floor(px), 0, width - 1)) * 4 + channel;
        if (!blurry) return sharp[at] / 255f;
        var (from, to, mix) = k < 0.5f ? (sharp, third, k * 2) : (third, whole, k * 2 - 1);
        return (from[at] + (to[at] - from[at]) * mix) / 255f;
    }

    /// <summary>Un punto mezclado con sus copias desenfocadas y con los canales separados.</summary>
    private static void Take(byte[] sharp, byte[] third, byte[] whole, ReadOnlySpan<float> p, float ax, float ay, float k, int width, int height,
        out float r, out float g, out float b, out float a)
    {
        var blurry = p[ZoneBlur] > 0;
        float ox = p[Cx] * width, oy = p[Cy] * height, far = p[Chroma] * k, split = p[Split] * width;
        r = Soft(sharp, third, whole, blurry, k, width, height, ax, ay, 0);
        g = Soft(sharp, third, whole, blurry, k, width, height, ax, ay, 1);
        b = Soft(sharp, third, whole, blurry, k, width, height, ax, ay, 2);
        a = Soft(sharp, third, whole, blurry, k, width, height, ax, ay, 3);
        if (far != 0 || split != 0)
        {
            r = Soft(sharp, third, whole, blurry, k, width, height, ox + (ax - ox) * (1 + far) + split, oy + (ay - oy) * (1 + far), 0);
            b = Soft(sharp, third, whole, blurry, k, width, height, ox + (ax - ox) * (1 - far) - split, oy + (ay - oy) * (1 - far), 2);
        }
    }

    /// <summary>Una pasada de desenfoque gaussiano en una dirección (la misma cuenta que el sombreador).</summary>
    private static void Gauss(byte[] source, byte[] target, int width, int height, float sigma, int dx, int dy)
    {
        var reach = (int)MathF.Ceiling(sigma * 2.5f);
        var jump = Math.Max(1, reach / 24);
        var taps = new List<(int Offset, float Weight)>();
        for (var i = -reach; i <= reach; i += jump) taps.Add((i, MathF.Exp(-0.5f * i * i / (sigma * sigma))));
        var total = taps.Sum(t => t.Weight);
        // La misma cuenta, tap a tap y en el mismo orden, con los datos a mano en vez de en tuplas.
        var offsets = taps.Select(t => t.Offset).ToArray();
        var weights = taps.Select(t => t.Weight).ToArray();
        var first = offsets[0];
        var last = offsets[^1];
        var stride = (dx + dy * width) * 4;
        // Con muchos puntos, los cuatro canales avanzan a la vez (misma cuenta, cuatro de golpe).
        // Con pocos, la cuenta de siempre: montar el vector costaría más de lo que ahorra.
        var wide = offsets.Length >= 40;
        Parallel.For(0, height, y =>
        {
            for (var x = 0; x < width; x++)
            {
                var here = (y * width + x) * 4;
                // Lejos de los bordes no hace falta ajustar cada punto a la imagen.
                var inside = dx == 1 ? x + first >= 0 && x + last < width : y + first >= 0 && y + last < height;
                if (wide)
                {
                    var sum = Vector4.Zero;
                    if (inside)
                    {
                        for (var t = 0; t < offsets.Length; t++)
                        {
                            var at = here + offsets[t] * stride;
                            sum += new Vector4(source[at], source[at + 1], source[at + 2], source[at + 3]) * weights[t];
                        }
                    }
                    else
                    {
                        for (var t = 0; t < offsets.Length; t++)
                        {
                            var at = (Math.Clamp(y + offsets[t] * dy, 0, height - 1) * width + Math.Clamp(x + offsets[t] * dx, 0, width - 1)) * 4;
                            sum += new Vector4(source[at], source[at + 1], source[at + 2], source[at + 3]) * weights[t];
                        }
                    }
                    var pixel = sum / total + new Vector4(0.5f);
                    target[here] = (byte)pixel.X;
                    target[here + 1] = (byte)pixel.Y;
                    target[here + 2] = (byte)pixel.Z;
                    target[here + 3] = (byte)pixel.W;
                    continue;
                }
                float s0 = 0, s1 = 0, s2 = 0, s3 = 0;
                if (inside)
                {
                    for (var t = 0; t < offsets.Length; t++)
                    {
                        var at = here + offsets[t] * stride;
                        var weight = weights[t];
                        s0 += source[at] * weight;
                        s1 += source[at + 1] * weight;
                        s2 += source[at + 2] * weight;
                        s3 += source[at + 3] * weight;
                    }
                }
                else
                {
                    for (var t = 0; t < offsets.Length; t++)
                    {
                        var at = (Math.Clamp(y + offsets[t] * dy, 0, height - 1) * width + Math.Clamp(x + offsets[t] * dx, 0, width - 1)) * 4;
                        var weight = weights[t];
                        s0 += source[at] * weight;
                        s1 += source[at + 1] * weight;
                        s2 += source[at + 2] * weight;
                        s3 += source[at + 3] * weight;
                    }
                }
                target[here] = (byte)(s0 / total + 0.5f);
                target[here + 1] = (byte)(s1 / total + 0.5f);
                target[here + 2] = (byte)(s2 / total + 0.5f);
                target[here + 3] = (byte)(s3 / total + 0.5f);
            }
        });
    }

    /// <summary>
    /// Un desenfoque fuerte es suave: se calcula en una copia reducida (tantas veces menor como deje el
    /// desenfoque en 3 puntos o más) y se vuelve a ampliar. Cuesta una fracción y casi no se nota.
    /// </summary>
    private static byte[] BlurSmall(byte[] source, int width, int height, float sigma)
    {
        var shrink = Math.Clamp((int)(sigma / 3), 1, 6);
        var across = new byte[source.Length];
        var result = new byte[source.Length];
        if (shrink == 1)
        {
            Gauss(source, across, width, height, sigma, 1, 0);
            Gauss(across, result, width, height, sigma, 0, 1);
            return result;
        }

        int sw = (width + shrink - 1) / shrink, sh = (height + shrink - 1) / shrink;
        var small = new byte[sw * sh * 4];
        Parallel.For(0, sh, y =>
        {
            for (var x = 0; x < sw; x++)
            {
                int r = 0, g = 0, b = 0, a = 0, n = 0;
                for (var yy = y * shrink; yy < Math.Min(height, (y + 1) * shrink); yy++)
                    for (var xx = x * shrink; xx < Math.Min(width, (x + 1) * shrink); xx++)
                    {
                        var at = (yy * width + xx) * 4;
                        r += source[at];
                        g += source[at + 1];
                        b += source[at + 2];
                        a += source[at + 3];
                        n++;
                    }
                var to = (y * sw + x) * 4;
                small[to] = (byte)((r + n / 2) / n);
                small[to + 1] = (byte)((g + n / 2) / n);
                small[to + 2] = (byte)((b + n / 2) / n);
                small[to + 3] = (byte)((a + n / 2) / n);
            }
        });
        var lane = new byte[small.Length];
        var blurred = new byte[small.Length];
        Gauss(small, lane, sw, sh, sigma / shrink, 1, 0);
        Gauss(lane, blurred, sw, sh, sigma / shrink, 0, 1);

        Parallel.For(0, height, y =>
        {
            var fy = Math.Clamp((y + 0.5f) / shrink - 0.5f, 0, sh - 1);
            int y0 = (int)fy, y1 = Math.Min(sh - 1, y0 + 1);
            var wy = fy - y0;
            for (var x = 0; x < width; x++)
            {
                var fx = Math.Clamp((x + 0.5f) / shrink - 0.5f, 0, sw - 1);
                int x0 = (int)fx, x1 = Math.Min(sw - 1, x0 + 1);
                var wx = fx - x0;
                var to = (y * width + x) * 4;
                for (var c = 0; c < 4; c++)
                {
                    var top = blurred[(y0 * sw + x0) * 4 + c] * (1 - wx) + blurred[(y0 * sw + x1) * 4 + c] * wx;
                    var bottom = blurred[(y1 * sw + x0) * 4 + c] * (1 - wx) + blurred[(y1 * sw + x1) * 4 + c] * wx;
                    result[to + c] = (byte)(top * (1 - wy) + bottom * wy + 0.5f);
                }
            }
        });
        return result;
    }

    /// <summary>Nieve, lluvia, destellos o confeti: cada celda de una rejilla tiene como mucho uno.</summary>
    private static void Particle(ReadOnlySpan<float> p, int x, int y, int height, ref float r, ref float g, ref float b)
    {
        var kind = Floor(p[Particles] + 0.5f);
        var cell = Math.Max(8, height / 14);
        var cellWidth = kind == 2 ? Math.Max(4, cell / 3) : cell;
        var speed = kind == 1 ? 0.14f : kind == 2 ? 1.1f : kind == 4 ? 0.24f : 0f;
        var fall = Floor(p[Time] * speed * height);
        var yy = y - fall;
        var cx = Floor((float)x / cellWidth);
        var cy = Floor((float)yy / cell);
        var lx = x - cx * cellWidth;
        var ly = yy - cy * cell;
        if (Hash(cx, cy) >= p[Density] * (kind == 3 ? 0.18f : 0.5f)) return;
        var px = Floor(cellWidth * (0.2f + 0.6f * Hash(cx + 71, cy)));
        var py = Floor(cell * (0.2f + 0.6f * Hash(cx, cy + 71)));
        float dx = lx - px, dy = ly - py;

        if (kind == 1)
        {
            var radius = cell * (0.05f + 0.09f * Hash(cx + 5, cy + 9));
            if (dx * dx + dy * dy < radius * radius) Mix(ref r, ref g, ref b, 1, 1, 1, 0.9f);
        }
        else if (kind == 2)
        {
            if (MathF.Abs(dx) < 1 && dy > -cell * 0.3f && dy < cell * 0.3f) Mix(ref r, ref g, ref b, 0.75f, 0.82f, 0.92f, 0.55f);
        }
        else if (kind == 3)
        {
            var wave = Math.Max(0, MathF.Sin(p[Time] * 4 + Hash(cx + 3, cy + 3) * 6.2831853f));
            var bright = wave * wave * wave * wave;
            var arm = cell * 0.3f;
            if ((MathF.Abs(dx) < 1 && MathF.Abs(dy) < arm) || (MathF.Abs(dy) < 1 && MathF.Abs(dx) < arm))
                Mix(ref r, ref g, ref b, 1, 0.97f, 0.85f, bright);
        }
        else if (MathF.Abs(dx) < cell * 0.09f && MathF.Abs(dy) < cell * 0.15f)
        {
            var tone = Floor(Hash(cx + 11, cy + 13) * 5);
            var (cr, cg, cb) = tone switch
            {
                0 => (1f, 0.27f, 0.23f),
                1 => (1f, 0.84f, 0.04f),
                2 => (0.2f, 0.78f, 0.35f),
                3 => (0.04f, 0.52f, 1f),
                _ => (0.75f, 0.35f, 0.95f),
            };
            Mix(ref r, ref g, ref b, cr, cg, cb, 0.95f);
        }

        static void Mix(ref float r, ref float g, ref float b, float tr, float tg, float tb, float k)
        {
            r += (tr - r) * k;
            g += (tg - g) * k;
            b += (tb - b) * k;
        }
    }

    /// <summary>Efectos animados de una capa: `Values` son cuadros × efectos × Count números.</summary>
    /// <summary>`Samples` instantes por cuadro: se promedian (desenfoque de movimiento).</summary>
    /// <summary>
    /// Coloca cada cuadro de la entrada (que mide <paramref name="sourceWidth"/>×<paramref name="sourceHeight"/>)
    /// sobre un lienzo transparente, con el centro, tamaño, giro y opacidad de ese cuadro:
    /// seis números en fracciones del lienzo, el giro en radianes.
    /// </summary>
    public static async Task PlaceAsync(
        IReadOnlyList<string> input, int sourceWidth, int sourceHeight, int width, int height, string rate, int frames,
        float[] boxes, string output, CancellationToken ct = default, int samples = 1)
    {
        string Count(int v) => v.ToString(CultureInfo.InvariantCulture);
        var watch = System.Diagnostics.Stopwatch.StartNew();
        using var reader = Open(
            [.. input, "-frames:v", Count(frames), "-f", "rawvideo", "-pix_fmt", "rgba", "pipe:1"], write: false);
        using var writer = Open(
            ["-f", "rawvideo", "-pix_fmt", "rgba", "-s", $"{Count(width)}x{Count(height)}", "-r", rate, "-i", "pipe:0", "-c:v", Lossless(width, height, frames), "-pix_fmt", "gbrap", output], write: true);
        var readErrors = reader.StandardError.ReadToEndAsync(ct);
        var writeErrors = writer.StandardError.ReadToEndAsync(ct);
        using var stop = ct.Register(() =>
        {
            KillQuietly(reader);
            KillQuietly(writer);
        });

        var source = new byte[sourceWidth * sourceHeight * 4];
        var target = new byte[width * height * 4];
        samples = Math.Max(1, samples);
        var rows = boxes.Length / (6 * samples);
        // Con desenfoque de movimiento, cada cuadro es la media de varios instantes.
        var one = samples > 1 ? new byte[target.Length] : null;
        var sum = samples > 1 ? new float[target.Length] : null;
        var n = 0;
        // La última colocación: se reutiliza solo si coinciden la posición Y la imagen de entrada.
        // Un video quieto en su sitio sigue cambiando por dentro: sin mirar la imagen se congelaba.
        var placed = -1;
        var shown = new byte[source.Length];
        while (n < frames && await FillAsync(reader.StandardOutput.BaseStream, source, ct))
        {
            var row = Math.Min(n, rows - 1) * samples;
            // En los cuadros en los que la capa no se mueve basta con colocarla una vez.
            if (samples == 1 || Still(boxes, row, samples))
            {
                if (placed < 0 || !Same(boxes, placed, row) || !source.AsSpan().SequenceEqual(shown))
                {
                    Place(source, sourceWidth, sourceHeight, target, width, height, boxes.AsSpan(row * 6, 6).ToArray());
                    // La imagen colocada se guarda cambiando de búfer: la siguiente se lee en el otro, sin copiar.
                    (source, shown) = (shown, source);
                    placed = row;
                }
            }
            else
            {
                Average(source, sourceWidth, sourceHeight, target, one!, sum!, width, height, boxes, row, samples);
                placed = -1;
            }
            await writer.StandardInput.BaseStream.WriteAsync(target, ct);
            n++;
        }
        writer.StandardInput.Close();
        await reader.WaitForExitAsync(ct);
        await writer.WaitForExitAsync(ct);
        FFmpeg.Trace($"Place {width}x{height} cuadros={n} salida={Path.GetFileName(output)}", watch.ElapsedMilliseconds);
        if (n == 0 || writer.ExitCode != 0)
            throw new FFmpegException($"No se pudo colocar la capa: {(await writeErrors).Trim()} {(await readErrors).Trim()}".Trim());
    }

    /// <summary>Se promedia con el color ya multiplicado por su transparencia, igual que la vista previa.</summary>
    private static void Average(
        byte[] source, int sw, int sh, byte[] target, byte[] one, float[] sum, int width, int height, float[] boxes, int row, int samples)
    {
        Array.Clear(sum);
        for (var s = 0; s < samples; s++)
        {
            Place(source, sw, sh, one, width, height, boxes.AsSpan((row + s) * 6, 6).ToArray());
            Parallel.For(0, height, y =>
            {
                for (int i = y * width * 4, end = i + width * 4; i < end; i += 4)
                {
                    var alpha = one[i + 3] / 255f;
                    if (alpha <= 0) continue;
                    sum[i] += one[i] * alpha;
                    sum[i + 1] += one[i + 1] * alpha;
                    sum[i + 2] += one[i + 2] * alpha;
                    sum[i + 3] += alpha;
                }
            });
        }
        Parallel.For(0, height, y =>
        {
            for (int i = y * width * 4, end = i + width * 4; i < end; i += 4)
            {
                var alpha = sum[i + 3];
                for (var c = 0; c < 3; c++) target[i + c] = alpha > 0 ? (byte)Math.Clamp(sum[i + c] / alpha + 0.5f, 0, 255) : (byte)0;
                target[i + 3] = (byte)Math.Clamp(alpha / samples * 255 + 0.5f, 0, 255);
            }
        });
    }

    /// <summary>¿Las muestras de ese cuadro son todas iguales?</summary>
    private static bool Still(float[] boxes, int row, int samples)
    {
        for (var s = 1; s < samples; s++)
            for (var v = 0; v < 6; v++)
                if (Math.Abs(boxes[(row + s) * 6 + v] - boxes[row * 6 + v]) > 1e-5f) return false;
        return true;
    }

    /// <summary>¿Los dos cuadros piden exactamente la misma colocación?</summary>
    private static bool Same(float[] boxes, int a, int b)
    {
        for (var v = 0; v < 6; v++)
            if (boxes[a * 6 + v] != boxes[b * 6 + v]) return false;
        return true;
    }

    private static void Place(byte[] source, int sw, int sh, byte[] target, int width, int height, float[] box)
    {
        float centerX = box[0] * width, centerY = box[1] * height, w = Math.Max(0.001f, box[2] * width), h = Math.Max(0.001f, box[3] * height);
        float cos = MathF.Cos(box[4]), sin = MathF.Sin(box[4]), opacity = Math.Clamp(box[5], 0, 1);
        Parallel.For(0, height, y =>
        {
            var row = y * width * 4;
            Array.Clear(target, row, width * 4);
            if (opacity <= 0) return;
            for (var x = 0; x < width; x++)
            {
                float dx = x + 0.5f - centerX, dy = y + 0.5f - centerY;
                float u = cos * dx + sin * dy, v = -sin * dx + cos * dy;
                // Cuánto del punto cae dentro: así el borde no queda en escalera.
                var cover = Math.Clamp(w / 2 - MathF.Abs(u) + 0.5f, 0, 1) * Math.Clamp(h / 2 - MathF.Abs(v) + 0.5f, 0, 1);
                if (cover <= 0) continue;
                float px = Math.Clamp((u / w + 0.5f) * sw - 0.5f, 0, sw - 1), py = Math.Clamp((v / h + 0.5f) * sh - 0.5f, 0, sh - 1);
                int x0 = (int)px, y0 = (int)py, x1 = Math.Min(x0 + 1, sw - 1), y1 = Math.Min(y0 + 1, sh - 1);
                float fx = px - x0, fy = py - y0;
                int a = (y0 * sw + x0) * 4, b = (y0 * sw + x1) * 4, c = (y1 * sw + x0) * 4, d = (y1 * sw + x1) * 4;
                float wa = (1 - fx) * (1 - fy) * source[a + 3], wb = fx * (1 - fy) * source[b + 3], wc = (1 - fx) * fy * source[c + 3], wd = fx * fy * source[d + 3];
                var alpha = wa + wb + wc + wd;
                if (alpha <= 0) continue;
                var at = row + x * 4;
                // El color se mezcla según lo opaco que es cada vecino.
                for (var k = 0; k < 3; k++)
                    target[at + k] = (byte)((source[a + k] * wa + source[b + k] * wb + source[c + k] * wc + source[d + k] * wd) / alpha + 0.5f);
                target[at + 3] = (byte)Math.Clamp(alpha * cover * opacity + 0.5f, 0, 255);
            }
        });
    }

    private static async Task<bool> FillAsync(Stream stream, byte[] buffer, CancellationToken ct)
    {
        var read = 0;
        while (read < buffer.Length)
        {
            var got = await stream.ReadAsync(buffer.AsMemory(read), ct);
            if (got == 0) return false;
            read += got;
        }
        return true;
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
        foreach (var arg in (string[])["-hide_banner", "-nostdin", "-loglevel", "error", "-y"])
            // Con la entrada por la tubería no puede ir -nostdin.
            if (!(write && arg == "-nostdin")) info.ArgumentList.Add(arg);
        foreach (var arg in args) info.ArgumentList.Add(arg);
        return Process.Start(info) ?? throw new FFmpegException("No se pudo abrir FFmpeg.");
    }

    private static void KillQuietly(Process process)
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

    public sealed record Track(float[] Values, int Effects, int Samples = 1)
    {
        public int Frames => Effects > 0 ? Values.Length / (Effects * Samples * Count) : 0;
    }

    /// <summary>
    /// Lee de un FFmpeg los cuadros RGBA que produce `input`, les aplica los efectos y los
    /// guarda sin pérdida (con su transparencia) en `output`.
    /// </summary>
    public static async Task RunAsync(
        IReadOnlyList<string> input, int width, int height, string rate, int frames, Track track, string output, CancellationToken ct)
    {
        var size = string.Create(CultureInfo.InvariantCulture, $"{width}x{height}");
        var watch = System.Diagnostics.Stopwatch.StartNew();
        using var reader = Start(
            [.. input, "-frames:v", frames.ToString(CultureInfo.InvariantCulture), "-f", "rawvideo", "-pix_fmt", "rgba", "pipe:1"], write: false);
        using var writer = Start(
            ["-f", "rawvideo", "-pix_fmt", "rgba", "-s", size, "-r", rate, "-i", "pipe:0", "-c:v", Lossless(width, height, frames), "-pix_fmt", "gbrap", output], write: true);
        var readErrors = reader.StandardError.ReadToEndAsync(ct);
        var writeErrors = writer.StandardError.ReadToEndAsync(ct);
        using var stop = ct.Register(() =>
        {
            Kill(reader);
            Kill(writer);
        });

        var frame = new byte[width * height * 4];
        var other = new byte[frame.Length];
        var n = 0;
        while (n < frames && await Fill(reader.StandardOutput.BaseStream, frame, ct))
        {
            var row = Math.Min(n, track.Frames - 1);
            if (track.Samples == 1)
            {
                for (var e = 0; e < track.Effects; e++)
                {
                    Apply(frame, other, width, height, track.Values.AsMemory((row * track.Effects + e) * Count, Count));
                    (frame, other) = (other, frame);
                }
            }
            else
            {
                Blurred(frame, other, row);
            }
            await writer.StandardInput.BaseStream.WriteAsync(frame, ct);
            n++;
        }
        writer.StandardInput.Close();
        await reader.WaitForExitAsync(ct);
        await writer.WaitForExitAsync(ct);
        FFmpeg.Trace($"Animate {width}x{height} cuadros={n} salida={Path.GetFileName(output)}", watch.ElapsedMilliseconds);
        if (n == 0 || writer.ExitCode != 0)
            throw new FFmpegException($"No se pudo animar: {(await writeErrors).Trim()} {(await readErrors).Trim()}".Trim());

        // Cada instante parte de la misma imagen; se promedian con el color ya multiplicado
        // por su transparencia, igual que suma la vista previa.
        void Blurred(byte[] image, byte[] spare, int row)
        {
            var samples = track.Samples;
            var first = row * samples * track.Effects;
            var still = true;
            for (var s = 1; s < samples && still; s++)
                for (var v = 0; v < track.Effects * Count && still; v++)
                    // El número del reloj (30) cambia aunque nada se mueva.
                    if (v % Count != 30 && Math.Abs(track.Values[(first + s * track.Effects) * Count + v] - track.Values[first * Count + v]) > 1e-5f) still = false;
            var original = image.ToArray();
            var sum = still ? [] : new float[image.Length];
            var turns = still ? 1 : samples;
            var current = new byte[image.Length];
            for (var s = 0; s < turns; s++)
            {
                var sample = still ? samples / 2 : s;
                original.CopyTo(current, 0);
                for (var e = 0; e < track.Effects; e++)
                {
                    Apply(current, spare, width, height, track.Values.AsMemory((first + sample * track.Effects + e) * Count, Count));
                    spare.CopyTo(current, 0);
                }
                if (still)
                {
                    current.CopyTo(image, 0);
                    return;
                }
                for (var i = 0; i < current.Length; i += 4)
                {
                    var alpha = current[i + 3] / 255f;
                    sum[i] += current[i] * alpha;
                    sum[i + 1] += current[i + 1] * alpha;
                    sum[i + 2] += current[i + 2] * alpha;
                    sum[i + 3] += alpha;
                }
            }
            for (var i = 0; i < image.Length; i += 4)
            {
                var alpha = sum[i + 3];
                for (var c = 0; c < 3; c++) image[i + c] = alpha > 0 ? (byte)Math.Clamp(sum[i + c] / alpha + 0.5f, 0, 255) : (byte)0;
                image[i + 3] = (byte)Math.Clamp(alpha / samples * 255 + 0.5f, 0, 255);
            }
        }

        static async Task<bool> Fill(Stream stream, byte[] buffer, CancellationToken ct)
        {
            var read = 0;
            while (read < buffer.Length)
            {
                var got = await stream.ReadAsync(buffer.AsMemory(read), ct);
                if (got == 0) return false;
                read += got;
            }
            return true;
        }

        static Process Start(IReadOnlyList<string> args, bool write)
        {
            var info = new ProcessStartInfo(FFmpeg.Ffmpeg)
            {
                UseShellExecute = false,
                CreateNoWindow = true,
                RedirectStandardError = true,
                RedirectStandardInput = write,
                RedirectStandardOutput = !write,
            };
            foreach (var arg in (string[])["-hide_banner", "-nostdin", "-loglevel", "error", "-y"])
                // Con la entrada por la tubería no puede ir -nostdin.
                if (!(write && arg == "-nostdin")) info.ArgumentList.Add(arg);
            foreach (var arg in args) info.ArgumentList.Add(arg);
            return Process.Start(info) ?? throw new FFmpegException("No se pudo abrir FFmpeg.");
        }

        static void Kill(Process process)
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
}
