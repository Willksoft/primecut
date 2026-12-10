using System.Globalization;
using System.Text;

namespace PrimeCut.Engine;

/// <summary>
/// Conservar el HDR con cosas encima. El video de abajo se queda en 10 bits; los textos, fotos, piezas y videos de encima
/// se montan aparte, en color normal y sobre transparente, se suben a HDR y se ponen encima. Lo que mezcla sus colores con
/// los del video (fusiones, cristal, capas de efectos, filtros) se monta entero en color normal y se sube a HDR.
/// </summary>
public static partial class Renderer
{
    /// <summary>Un video que se puede copiar al cuadro sin pasar por los colores normales.</summary>
    private static bool Straight(RenderLayer l) =>
        !l.Adjust && !l.Source.IsImage && l.Rate <= 0 && l.Grade is null && l.Lut is null && l.Effects is not { Count: > 0 }
        && l.Motion is null && l.Move is null && l.Boxes is null && l.Key is null && l.Matte is null && l.Mask is null
        && l.Corners is null && l.Blend is null && l.Backdrop is null && l.Opacity >= 0.999 && Math.Abs(l.Box.Rotate) < 0.01;

    /// <summary>Cómo se reparte un tramo: el video que sigue en HDR y lo que va encima; null = todo en color normal.</summary>
    private static (RenderLayer? Under, IReadOnlyList<RenderLayer> Over)? HdrParts(IReadOnlyList<RenderLayer> layers, RenderMix? mix)
    {
        bool Side(RenderLayer? l) => l is null || Straight(l);
        if (mix is not null && !(mix.MoveA is null && mix.MoveB is null && Side(mix.A) && Side(mix.B))) return null;
        if (mix is not null && mix.A?.Source.IsHdr != true && mix.B?.Source.IsHdr != true) return null;
        if (mix is null && !(layers.Count > 0 && Straight(layers[0]) && layers[0].Source.IsHdr)) return null;
        var over = mix is null ? [.. layers.Skip(1)] : layers;
        return over.Any(l => l.Adjust || l.Blend is not null || l.Backdrop is not null) ? null : (mix is null ? layers[0] : null, over);
    }

    private static async Task WriteHdrAsync(
        IReadOnlyList<RenderLayer> layers, RenderMix? mix, (int Width, int Height) canvas, string after, Rate fps, int frames,
        string output, string[] video, string hdr, IProgress<double> progress, CancellationToken ct)
    {
        var (width, height) = canvas;
        var count = frames.ToString(CultureInfo.InvariantCulture);
        var seconds = frames / fps.Value;
        if (HdrParts(layers, mix) is not { } parts)
        {
            var (ready, mixed) = await PrepareAsync(layers, mix, width, height, fps, frames, output, ct);
            await FFmpeg.RunBackgroundAsync(
                [.. Compose(ready, mixed, width, height, fps, $"{after},{Encoders.ToHdr(hdr)}"), "-frames:v", count, .. video, output], seconds, progress, ct);
            return;
        }

        string? sheet = null;
        if (parts.Over.Count > 0)
        {
            var (ready, _) = await PrepareAsync(parts.Over, null, width, height, fps, frames, output, ct, transparent: true);
            sheet = $"{output}.encima.mkv";
            await FFmpeg.RunBackgroundAsync(
                [.. Compose(ready, null, width, height, fps, "", transparent: true), "-frames:v", count, "-c:v", Animate.Lossless(width, height, frames), "-pix_fmt", "gbrap", sheet],
                seconds, new InlineProgress(value => progress.Report(value / 2)), ct);
        }

        List<string> args = [];
        var filter = new StringBuilder();
        var input = 0;
        var top = mix is null ? Side(parts.Under, seconds + 1) : Mixed(mix);
        if (sheet is not null)
        {
            args.AddRange(["-i", sheet]);
            // El color y la transparencia van por separado: zscale estropea la transparencia al repartir el cuadro en hilos.
            filter.Append(CultureInfo.InvariantCulture, $"[{input}:v]format=gbrap,split[oc][ok];[ok]alphaextract,format=gray10le[om];");
            filter.Append(CultureInfo.InvariantCulture,
                $"[oc]format=gbrp,zscale=tin=bt709:pin=bt709:min=gbr:rin=pc:t={hdr}:p=bt2020:m=bt2020nc:r=tv:npl=203,format=yuv420p10le[od];[od][om]alphamerge,format=yuva420p10le[over];");
            filter.Append(CultureInfo.InvariantCulture, $"[{top}][over]overlay=format=yuv420p10:eof_action=pass[all];");
            top = "all";
        }
        filter.Append(CultureInfo.InvariantCulture,
            $"[{top}]setsar=1{after},format=yuv420p10le,setparams=range=tv:color_primaries=bt2020:color_trc={hdr}:colorspace=bt2020nc[v]");
        await FFmpeg.RunBackgroundAsync(
            [.. args, "-filter_complex", filter.ToString(), "-map", "[v]", "-an", "-frames:v", count, .. video, output],
            seconds, sheet is null ? progress : new InlineProgress(value => progress.Report(0.5 + value / 2)), ct);

        string Mixed(RenderMix m)
        {
            if (!PrimeCut.Engine.Effects.Transitions.Contains(m.Id)) throw new ArgumentException("Transición desconocida.", nameof(mix));
            var (a, b) = (Side(m.A, m.Duration + 1), Side(m.B, m.Duration + 1));
            filter.Append(CultureInfo.InvariantCulture,
                $"[{a}][{b}]xfade=transition={m.Id}:duration={FFmpeg.Seconds(m.Duration)}:offset=0,trim=start={FFmpeg.Seconds(m.Offset)},setpts=PTS-STARTPTS[mixed];");
            return "mixed";
        }

        // Un video colocado sobre negro, en 10 bits; null = negro.
        string Side(RenderLayer? layer, double hold)
        {
            args.AddRange(["-f", "lavfi", "-i", $"color=c=black:s={width}x{height}:r={fps.Text}"]);
            var n = input++;
            const string tags = "setparams=range=tv:color_primaries=bt2020:color_trc={0}:colorspace=bt2020nc";
            var tagged = string.Format(CultureInfo.InvariantCulture, tags, hdr);
            filter.Append(CultureInfo.InvariantCulture, $"[{n}:v]format=yuv420p10le,setsar=1,{tagged}[g{n}];");
            if (layer is null) return $"g{n}";
            var box = layer.Box;
            args.AddRange(["-ss", FFmpeg.Seconds(Math.Max(0, layer.From + layer.Source.VideoStart - 0.001)), "-i", layer.Path]);
            filter.Append(CultureInfo.InvariantCulture, $"[{input++}:v]{Timing(layer, fps, hold)}");
            if (box.CropLeft + box.CropTop + box.CropRight + box.CropBottom > 0)
                filter.Append(CultureInfo.InvariantCulture,
                    $"crop=w=iw*{FFmpeg.Seconds(1 - box.CropLeft - box.CropRight)}:h=ih*{FFmpeg.Seconds(1 - box.CropTop - box.CropBottom)}:x=iw*{FFmpeg.Seconds(box.CropLeft)}:y=ih*{FFmpeg.Seconds(box.CropTop)},");
            if (layer.Source.ColorTransfer != hdr)
                filter.Append(Encoders.ToHdr(hdr, layer.Source.IsHdr ? layer.Source.ColorTransfer : null)).Append(',');
            filter.Append(CultureInfo.InvariantCulture, $"scale={Even(box.Width * width)}:{Even(box.Height * height)},setsar=1,");
            if (layer.Color is { } color) filter.Append(GradeHdr(color));
            filter.Append(CultureInfo.InvariantCulture, $"format=yuv420p10le,{tagged}[s{n}];");
            filter.Append(CultureInfo.InvariantCulture,
                $"[g{n}][s{n}]overlay=x={FFmpeg.Seconds(box.X * width)}-overlay_w/2:y={FFmpeg.Seconds(box.Y * height)}-overlay_h/2:eof_action=pass:format=yuv420p10[p{n}];");
            return $"p{n}";
        }
    }

    /// <summary>Los mismos tres pasos que <see cref="Grade"/>, en 10 bits y sin salir de la curva HDR: lo más brillante no se quema.</summary>
    private static string GradeHdr(IReadOnlyList<double> c)
    {
        string N(double value) => FFmpeg.Seconds(Math.Clamp(value, -2, 2));
        var curve = $"'clip((val-511.5)*{FFmpeg.Seconds(c[3])}+511.5,0,1023)'";
        return $"scale=in_color_matrix=bt2020:in_range=tv,format=gbrp10le,colorchannelmixer=rr={N(c[0])}:gg={N(c[1])}:bb={N(c[2])},lutrgb=r={curve}:g={curve}:b={curve},"
            + $"colorchannelmixer=rr={N(c[4])}:rg={N(c[5])}:rb={N(c[6])}:gr={N(c[7])}:gg={N(c[8])}:gb={N(c[9])}:br={N(c[10])}:bg={N(c[11])}:bb={N(c[12])},"
            + "scale=out_color_matrix=bt2020:out_range=tv,";
    }

    /// <summary>Los cuadros que se ven de un video: su velocidad, su curva y lo que se queda quieto al principio y al final.</summary>
    private static string Timing(RenderLayer layer, Rate fps, double hold)
    {
        var lead = layer.Lead > 0 ? $"start_mode=clone:start_duration={FFmpeg.Seconds(layer.Lead)}:" : "";
        var timing = layer.Ramp is { Count: > 1 } ramp ? Retime(ramp) : $"PTS/{FFmpeg.Seconds(layer.Speed)}";
        // Con curva cada cuadro cae donde cae: se enseña desde su instante, como en la vista previa.
        return string.Create(CultureInfo.InvariantCulture,
            $"setpts={timing},fps={fps.Text}:start_time=0{(layer.Ramp is null ? "" : ":round=up")},tpad={lead}stop_mode=clone:stop_duration={FFmpeg.Seconds(hold)},");
    }
}
