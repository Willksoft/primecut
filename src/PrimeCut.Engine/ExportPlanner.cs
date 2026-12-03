namespace PrimeCut.Engine;

/// <summary>Clip del timeline: un trozo de un archivo, en segundos desde el inicio del archivo.</summary>
public sealed record TimelineClip(MediaInfo Media, double Start, double End, double Volume = 1);

public enum ExportMode { Instant, Smart }

public enum SegmentKind { Copy, Encode }

/// <summary>Cuadros contiguos de un archivo y cómo se escriben.</summary>
public readonly record struct Segment(SegmentKind Kind, MediaInfo Source, int FirstFrame, int FrameCount)
{
    public int EndFrame => FirstFrame + FrameCount;
}

/// <summary>Rango de cuadros <c>[First, End)</c> de un archivo que acaba en la salida.</summary>
public sealed record FrameRange(MediaInfo Source, int First, int End, double Volume)
{
    public double From => Source.Boundary(First);
    public double Duration => Source.Boundary(End) - From;
}

/// <param name="Video">Rangos de imagen, en orden de salida.</param>
/// <param name="Audio">Los mismos cuadros, separados además donde cambia el volumen.</param>
public sealed record ExportPlan(
    ExportMode Mode,
    IReadOnlyList<Segment> Segments,
    IReadOnlyList<FrameRange> Video,
    IReadOnlyList<FrameRange> Audio)
{
    public int TotalFrames => Segments.Sum(s => s.FrameCount);
    public int EncodedFrames => Segments.Where(s => s.Kind == SegmentKind.Encode).Sum(s => s.FrameCount);
}

public static class ExportPlanner
{
    /// <summary>Motivo por el que un archivo no se puede exportar sin recodificar, o null.</summary>
    public static string? UnsupportedReason(MediaInfo media)
    {
        var video = media.Video;
        if (video.Codec != "h264") return $"Exportar sin recodificar solo admite H.264 por ahora (este video es {video.Codec}).";
        if (video.PixelFormat is not ("yuv420p" or "yuvj420p"))
            return $"El formato de color {video.PixelFormat} no se admite todavía.";
        if (video.FieldOrder is not ("progressive" or "unknown")) return "El video es entrelazado.";
        if (!media.Frames[0].SafeCut) return "El video no empieza en un keyframe utilizable.";
        return null;
    }

    /// <summary>Qué debe coincidir entre archivos para unirlos sin recodificar.</summary>
    public static string Signature(MediaInfo media) =>
        $"{media.Video.Width}x{media.Video.Height} {media.Video.PixelFormat} {media.Video.Rotation}°";

    public static string? IncompatibleReason(IEnumerable<MediaInfo> sources)
    {
        var list = sources.Distinct().ToList();
        foreach (var media in list)
            if (UnsupportedReason(media) is { } reason) return reason;
        if (list.Select(Signature).Distinct().Count() > 1)
            return "Los videos del timeline tienen distinto tamaño u orientación; mezclarlos requiere recodificar todo (fase 2).";
        return null;
    }

    public static ExportPlan Plan(IReadOnlyList<TimelineClip> clips, ExportMode mode)
    {
        if (IncompatibleReason(clips.Select(c => c.Media)) is { } reason) throw new NotSupportedException(reason);

        var pieces = new List<FrameRange>();
        foreach (var clip in clips)
        {
            var media = clip.Media;
            var first = media.FrameAt(clip.Start);
            var end = media.FrameAt(clip.End);
            if (end <= first) continue;

            if (mode == ExportMode.Instant)
            {
                // Se amplía hasta los keyframes que rodean el corte: no se pierde nada pedido.
                first = PreviousSafe(media, first);
                end = NextSafe(media, end);
                // Si al ampliar se solapa con el trozo anterior, no se repite imagen.
                if (pieces.Count > 0 && pieces[^1] is var last && last.Source == media
                    && first >= last.First && first < last.End)
                    first = last.End;
                if (end <= first) continue;
            }
            pieces.Add(new FrameRange(media, first, end, clip.Volume));
        }
        if (pieces.Count == 0) throw new ArgumentException("No hay nada que exportar.", nameof(clips));

        var video = Merge(pieces, sameVolume: false);
        var segments = new List<Segment>();
        foreach (var range in video)
        {
            var media = range.Source;
            if (mode == ExportMode.Instant)
            {
                Add(segments, SegmentKind.Copy, media, range.First, range.End);
                continue;
            }

            var copyStart = NextSafe(media, range.First);
            var copyEnd = range.End == media.Frames.Count ? range.End : PreviousSafe(media, range.End);
            if (copyStart < copyEnd)
            {
                Add(segments, SegmentKind.Encode, media, range.First, copyStart);
                Add(segments, SegmentKind.Copy, media, copyStart, copyEnd);
                Add(segments, SegmentKind.Encode, media, copyEnd, range.End);
            }
            else
            {
                Add(segments, SegmentKind.Encode, media, range.First, range.End);
            }
        }

        return new ExportPlan(mode, segments, video, Merge(pieces, sameVolume: true));
    }

    /// <summary>Une trozos seguidos del mismo archivo: una división sin borrar nada no recodifica.</summary>
    private static List<FrameRange> Merge(List<FrameRange> pieces, bool sameVolume)
    {
        var merged = new List<FrameRange>();
        foreach (var piece in pieces)
        {
            if (merged.Count > 0 && merged[^1] is var last && last.Source == piece.Source && last.End == piece.First
                && (!sameVolume || Math.Abs(last.Volume - piece.Volume) < 0.001))
                merged[^1] = last with { End = piece.End };
            else
                merged.Add(piece);
        }
        return merged;
    }

    private static void Add(List<Segment> segments, SegmentKind kind, MediaInfo source, int first, int end)
    {
        if (end > first) segments.Add(new Segment(kind, source, first, end - first));
    }

    private static int PreviousSafe(MediaInfo media, int frame)
    {
        for (var i = Math.Min(frame, media.Frames.Count - 1); i > 0; i--)
            if (media.Frames[i].SafeCut) return i;
        return 0;
    }

    private static int NextSafe(MediaInfo media, int frame)
    {
        for (var i = frame; i < media.Frames.Count; i++)
            if (media.Frames[i].SafeCut) return i;
        return media.Frames.Count;
    }
}
