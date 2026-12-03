using System.Globalization;
using System.Text;

namespace PrimeCut.Engine;

/// <summary>Un efecto y su intensidad, de 0 a 1.</summary>
/// <param name="Size">En el glow, cuánto se extiende la luz (1 = como viene).</param>
/// <param name="Tint">En el glow, color de la luz como #rrggbb.</param>
public sealed record LayerEffect(string Id, double Amount, double Size = 1, string? Tint = null);

/// <summary>
/// Filtros de FFmpeg de cada efecto. Hacen la misma cuenta que la vista previa
/// (ui/src/media/gl.ts), con medidas relativas al tamaño de la imagen.
/// </summary>
public static class Effects
{
    /// <summary>Las transiciones de `xfade` que se pueden pedir.</summary>
    public static readonly IReadOnlySet<string> Transitions = new HashSet<string>(
    [
        "fade", "fadeblack", "fadewhite", "fadegrays", "dissolve", "pixelize", "zoomin",
        "wipeleft", "wiperight", "wipeup", "wipedown", "smoothleft", "smoothright", "smoothup", "smoothdown",
        "wipetl", "wipetr", "wipebl", "wipebr", "diagtl", "diagtr", "diagbl", "diagbr",
        "slideleft", "slideright", "slideup", "slidedown", "coverleft", "coverright", "coverup", "coverdown",
        "revealleft", "revealright", "revealup", "revealdown",
        "circleopen", "circleclose", "circlecrop", "rectcrop", "vertopen", "vertclose", "horzopen", "horzclose",
        "radial", "hlslice", "hrslice", "vuslice", "vdslice",
    ]);

    /// <summary>Los que mueven píxeles: en una imagen con huecos, los huecos se mueven igual.</summary>
    private static readonly HashSet<string> Moving = ["blur", "pixelate", "mirror", "mirrorv", "kaleido", "fliph", "flipv", "shake"];

    public static bool Moves(string id) => Moving.Contains(id);

    /// <summary>Mezcla de canales, contraste y desplazamiento: 9 números, 1 y 3.</summary>
    public static string Grade(IReadOnlyList<double> g)
    {
        if (g.Count != 13) throw new ArgumentException("Filtro de color incompleto.", nameof(g));
        string N(double value) => FFmpeg.Seconds(Math.Clamp(value, -2, 2));
        var contrast = FFmpeg.Seconds(g[9]);
        string Curve(double lift) => $"'clip((val-127.5)*{contrast}+127.5+{FFmpeg.Seconds(lift * 255)},0,255)'";
        return $"colorchannelmixer=rr={N(g[0])}:rg={N(g[1])}:rb={N(g[2])}:gr={N(g[3])}:gg={N(g[4])}:gb={N(g[5])}:br={N(g[6])}:bg={N(g[7])}:bb={N(g[8])},"
            + $"lutrgb=r={Curve(g[10])}:g={Curve(g[11])}:b={Curve(g[12])}";
    }

    /// <summary>
    /// Cadena que aplica los efectos a una imagen RGB de ese tamaño. Algunos se
    /// abren en ramas, con etiquetas que empiezan por `label`.
    /// </summary>
    public static string Chain(IReadOnlyList<LayerEffect> effects, int width, int height, string label)
    {
        var chain = new StringBuilder();
        var n = 0;
        foreach (var effect in effects)
        {
            var a = Math.Clamp(effect.Amount, 0, 1);
            var tag = $"{label}x{n++}";
            var step = Step(effect.Id, a, width, height, tag, effect);
            if (step.Length == 0) continue;
            if (chain.Length > 0) chain.Append(',');
            chain.Append(step);
        }
        return chain.Length == 0 ? "null" : chain.ToString();
    }

    /// <summary>Filtro que pinta la copia desenfocada del glow con su color; vacío si es blanco.</summary>
    private static string Tinted(string? tint)
    {
        if (tint is not { Length: 7 } || tint[0] != '#' || tint.Equals("#ffffff", StringComparison.OrdinalIgnoreCase)) return "";
        double Channel(int at) => int.TryParse(tint.AsSpan(at, 2), System.Globalization.NumberStyles.HexNumber, null, out var v) ? v / 255.0 : 1;
        return $",colorchannelmixer=rr={FFmpeg.Seconds(Channel(1))}:gg={FFmpeg.Seconds(Channel(3))}:bb={FFmpeg.Seconds(Channel(5))}";
    }

    private static string Step(string id, double a, int width, int height, string tag, LayerEffect effect)
    {
        string N(double value) => FFmpeg.Seconds(value);
        // Redondea como la vista previa (los medios, hacia arriba).
        static int R(double value) => (int)Math.Floor(value + 0.5);
        switch (id)
        {
            case "blur":
                return $"gblur=sigma={N(Math.Max(0.1, a * height * 0.025))}:steps=3";
            case "sharpen":
                return $"format=yuv444p,unsharp=lx=5:ly=5:la={N(a * 2.5)}:ca=0,format=gbrp";
            case "glow":
                return $"split[{tag}o][{tag}s];[{tag}s]gblur=sigma={N(Math.Max(0.5, height * 0.02 * Math.Clamp(effect.Size, 0.1, 6)))}:steps=3{Tinted(effect.Tint)}[{tag}g];"
                    + $"[{tag}o][{tag}g]blend=all_mode=screen:all_opacity={N(a)}";
            case "pixelate":
                var side = Math.Max(2, R(a * height * 0.08));
                return $"pixelize=width={side}:height={side}";
            case "mirror":
                return $"crop={width / 2}:ih:0:0,split[{tag}l][{tag}r];[{tag}r]hflip[{tag}f];[{tag}l][{tag}f]hstack";
            case "mirrorv":
                return $"crop=iw:{height / 2}:0:0,split[{tag}t][{tag}b];[{tag}b]vflip[{tag}f];[{tag}t][{tag}f]vstack";
            case "kaleido":
                return Step("mirror", a, width, height, tag + "h", effect) + "," + Step("mirrorv", a, width, height, tag + "v", effect);
            case "fliph":
                return "hflip";
            case "flipv":
                return "vflip";
            case "shake":
                var (bigWidth, bigHeight) = ((int)Math.Floor(width * (1 + 0.1 * a) / 2) * 2, (int)Math.Floor(height * (1 + 0.1 * a) / 2) * 2);
                return $"scale={bigWidth}:{bigHeight},crop={width}:{height}:x='(iw-ow)/2*(1+sin(t*37))':y='(ih-oh)/2*(1+sin(t*53))':exact=1";
            case "vignette":
                return $"format=rgb24,vignette=angle={N(0.25 + a * 0.9)}:dither=0,format=gbrp";
            case "grain":
                var strength = R(a * 61);
                return strength == 0 ? "" : $"noise=alls={strength}:allf=t+u";
            case "bars":
                var bar = R(height * 0.2 * a);
                return bar == 0 ? "" : $"drawbox=x=0:y=0:w=iw:h={bar}:color=black:t=fill,drawbox=x=0:y=ih-{bar}:w=iw:h={bar}:color=black:t=fill";
            case "scanlines":
                var spacing = Math.Max(2, R(height / 180.0) * 2);
                // La rejilla se corre fuera por la izquierda para que solo queden las horizontales.
                return $"drawgrid=x=-{spacing / 2}:y=0:w={width * 4}:h={spacing}:t={spacing / 2}:color=black@{N(a * 0.8)}";
            case "rgbshift":
                var shift = R(a * width * 0.012);
                return $"rgbashift=rh={shift}:bh={-shift}";
            case "negative":
                var negative = $"'val+(255-2*val)*{N(a)}'";
                return $"lutrgb=r={negative}:g={negative}:b={negative}";
            case "posterize":
                var level = R(16 + a * 80);
                var curve = $"'min(floor(val/{level})*{level}+{level / 2},255)'";
                return $"lutrgb=r={curve}:g={curve}:b={curve}";
            case "emboss":
                const string kernel = "-2 -1 0 -1 1 1 0 1 2";
                return $"split[{tag}o][{tag}s];[{tag}s]convolution=0m='{kernel}':1m='{kernel}':2m='{kernel}':0rdiv=1:1rdiv=1:2rdiv=1[{tag}c];"
                    + $"[{tag}c][{tag}o]blend=all_mode=normal:all_opacity={N(a)}";
            default:
                throw new ArgumentException($"Efecto desconocido: {id.Length} letras.", nameof(id));
        }
    }
}
