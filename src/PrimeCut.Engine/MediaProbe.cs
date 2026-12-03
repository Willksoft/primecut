using System.Globalization;
using System.Text.Json;

namespace PrimeCut.Engine;

/// <param name="Time">Segundos desde el inicio del archivo (la misma base que usa <c>-ss</c>).</param>
/// <param name="SafeCut">Se puede empezar o terminar una copia justo antes de este cuadro.</param>
public readonly record struct VideoFrame(double Time, double Duration, bool SafeCut);

public sealed record VideoStream(
    string Codec,
    string Profile,
    int Level,
    string PixelFormat,
    int Width,
    int Height,
    string FieldOrder,
    int Rotation,
    string? ColorRange,
    string? ColorSpace,
    string? ColorTransfer,
    string? ColorPrimaries);

public sealed record AudioStream(string Codec, int SampleRate, int Channels);

public sealed record MediaInfo(
    string Path,
    VideoStream Video,
    AudioStream? Audio,
    IReadOnlyList<VideoFrame> Frames,
    int ReorderDelay)
{
    /// <summary>Instante donde termina el cuadro anterior a <paramref name="frame"/>.</summary>
    public double Boundary(int frame) =>
        frame < Frames.Count ? Frames[frame].Time : Frames[^1].Time + Frames[^1].Duration;

    /// <summary>Primer cuadro cuyo instante es igual o posterior a <paramref name="time"/>.</summary>
    public int FrameAt(double time)
    {
        int low = 0, high = Frames.Count;
        while (low < high)
        {
            var mid = (low + high) / 2;
            if (Frames[mid].Time < time - 0.0005) low = mid + 1;
            else high = mid;
        }
        return low;
    }
}

public static class MediaProbe
{
    private readonly record struct Packet(double Pts, double Duration, bool Key);

    public static async Task<MediaInfo> ProbeAsync(string path, CancellationToken ct = default)
    {
        var json = await FFmpeg.ProbeAsync(["-of", "json", "-show_format", "-show_streams", path], ct);
        using var document = JsonDocument.Parse(json);
        var root = document.RootElement;
        var formatStart = Number(root.GetProperty("format"), "start_time");

        JsonElement? video = null, audio = null;
        foreach (var stream in root.GetProperty("streams").EnumerateArray())
        {
            var type = Text(stream, "codec_type");
            var isCover = stream.TryGetProperty("disposition", out var d) && Number(d, "attached_pic") == 1;
            if (type == "video" && !isCover) video ??= stream;
            if (type == "audio") audio ??= stream;
        }
        if (video is not { } v) throw new FFmpegException("El archivo no tiene video.");

        // Los paquetes llegan en orden de decodificación. En H.264 hace falta además otra lectura:
        // las dos a la vez, que en un video largo es casi la mitad de tiempo.
        var listing = FFmpeg.ProbeAsync(
            ["-select_streams", "v:0", "-show_entries", "packet=pts_time,duration_time,flags", "-of", "csv=p=0", path], ct);
        var pictures = Text(v, "codec_name") == "h264" ? IdrTimesAsync(path, formatStart, ct) : Task.FromResult(new HashSet<long>());
        await Task.WhenAll(listing, pictures);
        var csv = await listing;
        var packets = new List<Packet>();
        foreach (var line in csv.Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            var fields = line.Split(',');
            if (fields.Length < 3 || !TryParse(fields[0], out var pts)) continue;
            if (fields[2].Contains('D')) continue; // descartado por la lista de edición
            TryParse(fields[1], out var duration);
            packets.Add(new Packet(pts - formatStart, duration, fields[2].StartsWith('K')));
        }
        if (packets.Count == 0) throw new FFmpegException("El video no tiene cuadros legibles.");

        if (Text(v, "codec_name") == "h264")
        {
            // En H.264 no basta con la marca de keyframe: con GOP abierto hay keyframes
            // que no son IDR y desde ellos no se puede empezar una copia.
            var idr = await pictures;
            for (var i = 0; i < packets.Count; i++)
                if (packets[i].Key && !idr.Contains(Ticks(packets[i].Pts)))
                    packets[i] = packets[i] with { Key = false };
        }

        var (frames, reorderDelay) = BuildFrames(packets);

        return new MediaInfo(
            path,
            new VideoStream(
                Text(v, "codec_name") ?? "",
                Text(v, "profile") ?? "",
                (int)Number(v, "level"),
                Text(v, "pix_fmt") ?? "",
                (int)Number(v, "width"),
                (int)Number(v, "height"),
                Text(v, "field_order") ?? "unknown",
                Rotation(v),
                Text(v, "color_range"),
                Text(v, "color_space"),
                Text(v, "color_transfer"),
                Text(v, "color_primaries")),
            audio is { } a
                ? new AudioStream(Text(a, "codec_name") ?? "", (int)Number(a, "sample_rate"), (int)Number(a, "channels"))
                : null,
            frames,
            reorderDelay);
    }

    private static long Ticks(double seconds) => (long)Math.Round(seconds * 10_000);

    /// <summary>Instantes de los paquetes que contienen una imagen IDR (NAL tipo 5).</summary>
    private static async Task<HashSet<long>> IdrTimesAsync(string path, double formatStart, CancellationToken ct)
    {
        // filter_units descarta los paquetes sin NAL 5; framecrc lista los que quedan.
        var text = await FFmpeg.RunAsync(
            ["-copyts", "-i", path, "-map", "0:v:0", "-c", "copy", "-bsf:v", "filter_units=pass_types=5", "-f", "framecrc", "-"], ct);

        var timeBase = 0.0;
        var times = new HashSet<long>();
        foreach (var line in text.Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            if (line.StartsWith("#tb 0:"))
            {
                var fraction = line[6..].Trim().Split('/');
                timeBase = double.Parse(fraction[0], CultureInfo.InvariantCulture)
                    / double.Parse(fraction[1], CultureInfo.InvariantCulture);
            }
            if (line.StartsWith('#')) continue;
            var fields = line.Split(',', StringSplitOptions.TrimEntries);
            if (fields.Length > 2 && TryParse(fields[2], out var pts))
                times.Add(Ticks(pts * timeBase - formatStart));
        }
        return times;
    }

    private static (List<VideoFrame> Frames, int ReorderDelay) BuildFrames(List<Packet> decodeOrder)
    {
        var count = decodeOrder.Count;
        var order = Enumerable.Range(0, count).OrderBy(i => decodeOrder[i].Pts).ToArray();
        var presentationIndex = new int[count];
        for (var p = 0; p < count; p++) presentationIndex[order[p]] = p;

        var reorderDelay = 0;
        for (var d = 0; d < count; d++)
            reorderDelay = Math.Max(reorderDelay, d - presentationIndex[d]);

        // Un keyframe sirve de frontera solo si nada cruza de un lado al otro (GOP cerrado):
        // todo lo anterior en decodificación se muestra antes y todo lo posterior después.
        var minPtsAfter = new double[count];
        var min = double.MaxValue;
        for (var d = count - 1; d >= 0; d--)
        {
            min = Math.Min(min, decodeOrder[d].Pts);
            minPtsAfter[d] = min;
        }

        var safe = new bool[count];
        var maxBefore = double.MinValue;
        for (var d = 0; d < count; d++)
        {
            var packet = decodeOrder[d];
            safe[d] = packet.Key && maxBefore < packet.Pts && minPtsAfter[d] >= packet.Pts;
            maxBefore = Math.Max(maxBefore, packet.Pts);
        }

        var frames = new List<VideoFrame>(count);
        for (var p = 0; p < count; p++)
        {
            var packet = decodeOrder[order[p]];
            var duration = p + 1 < count ? decodeOrder[order[p + 1]].Pts - packet.Pts : packet.Duration;
            if (duration <= 0) duration = p > 0 ? frames[p - 1].Duration : 1.0 / 30;
            frames.Add(new VideoFrame(packet.Pts, duration, safe[order[p]]));
        }
        return (frames, reorderDelay);
    }

    private static int Rotation(JsonElement stream)
    {
        if (!stream.TryGetProperty("side_data_list", out var list)) return 0;
        foreach (var item in list.EnumerateArray())
            if (item.TryGetProperty("rotation", out var rotation))
                return (int)rotation.GetDouble();
        return 0;
    }

    private static string? Text(JsonElement element, string name) =>
        element.TryGetProperty(name, out var value) ? value.ToString() : null;

    private static double Number(JsonElement element, string name) =>
        element.TryGetProperty(name, out var value) && TryParse(value.ToString(), out var number) ? number : 0;

    private static bool TryParse(string text, out double value) =>
        double.TryParse(text, NumberStyles.Float, CultureInfo.InvariantCulture, out value);
}
