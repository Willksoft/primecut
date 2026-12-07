using System.Collections.Concurrent;

namespace PrimeCut.Engine;

public enum Quality { High, Medium, Light }

/// <summary>Elige el codificador de cada códec: primero la gráfica y, si falla, la CPU.</summary>
public static class Encoders
{
    private static readonly ConcurrentDictionary<string, Task<string>> Chosen = new();

    private static readonly Dictionary<string, string[]> Candidates = new()
    {
        ["h264"] = ["h264_nvenc", "h264_qsv", "h264_amf", "libx264"],
        ["hevc"] = ["hevc_nvenc", "hevc_qsv", "hevc_amf", "libx265"],
        ["av1"] = ["av1_nvenc", "av1_qsv", "av1_amf", "libsvtav1"],
        ["vp9"] = ["libvpx-vp9"],
        ["prores"] = ["prores_ks"],
        ["dnxhr"] = ["dnxhd"],
        ["mpeg4"] = ["mpeg4"],
    };

    public static bool IsHardware(string encoder) =>
        encoder.EndsWith("_nvenc") || encoder.EndsWith("_qsv") || encoder.EndsWith("_amf");

    public static Task<string> PickAsync(string codec) => Chosen.GetOrAdd(codec, ProbeAsync);

    private static async Task<string> ProbeAsync(string codec)
    {
        if (!Candidates.TryGetValue(codec, out var candidates))
            throw new NotSupportedException($"Códec no admitido: {codec}");
        foreach (var encoder in candidates[..^1])
        {
            // Que FFmpeg lo liste no significa que el equipo lo tenga: se prueba de verdad.
            try
            {
                await FFmpeg.RunAsync(["-f", "lavfi", "-i", "testsrc2=size=1280x720:rate=30:duration=0.2",
                    .. Arguments(encoder, Quality.Medium), "-f", "null", "-"]);
                return encoder;
            }
            catch (FFmpegException)
            {
            }
        }
        return candidates[^1];
    }

    /// <param name="megabits">Tasa de bits fija en Mbit/s; 0 = según la calidad.</param>
    /// <param name="alpha">Guardar la transparencia del cuadro (solo donde el códec lo admite).</param>
    public static string[] Arguments(string encoder, Quality quality, double megabits, bool alpha = false)
    {
        var arguments = Arguments(encoder, quality, alpha);
        // ProRes y DNxHR fijan su tasa con el perfil.
        if (megabits <= 0 || encoder is "prores_ks" or "dnxhd") return arguments;

        // Se quitan los ajustes de calidad constante y se pone la tasa pedida.
        var kept = new List<string>();
        for (var i = 0; i < arguments.Length; i += 2)
            if (arguments[i] is not ("-crf" or "-cq" or "-global_quality" or "-q:v" or "-qp_i" or "-qp_p" or "-rc" or "-b:v"))
                kept.AddRange([arguments[i], arguments[i + 1]]);
        string Rate(double value) => $"{(int)Math.Round(value * 1000)}k";
        kept.AddRange(["-b:v", Rate(megabits), "-maxrate", Rate(megabits * 1.5), "-bufsize", Rate(megabits * 2)]);
        return [.. kept];
    }

    public static string[] Arguments(string encoder, Quality quality, bool alpha = false)
    {
        string Q(int high, int medium, int light) =>
            (quality switch { Quality.High => high, Quality.Medium => medium, _ => light }).ToString();

        // ProRes 4444 y VP9 con alfa: los perfiles y el formato de píxel cambian.
        if (alpha && encoder == "prores_ks") return ["-c:v", encoder, "-profile:v", "4", "-pix_fmt", "yuva444p10le"];
        if (alpha && encoder == "libvpx-vp9")
            return ["-c:v", encoder, "-deadline", "realtime", "-cpu-used", "7", "-row-mt", "1", "-b:v", "0", "-crf", Q(28, 34, 41), "-pix_fmt", "yuva420p"];

        return encoder switch
        {
            "h264_nvenc" => ["-c:v", encoder, "-preset", "p4", "-rc", "vbr", "-cq", Q(19, 23, 29), "-b:v", "0", "-pix_fmt", "yuv420p"],
            "hevc_nvenc" => ["-c:v", encoder, "-preset", "p4", "-rc", "vbr", "-cq", Q(21, 26, 32), "-b:v", "0", "-pix_fmt", "yuv420p"],
            "av1_nvenc" => ["-c:v", encoder, "-preset", "p4", "-rc", "vbr", "-cq", Q(26, 32, 40), "-b:v", "0", "-pix_fmt", "yuv420p"],
            "h264_qsv" => ["-c:v", encoder, "-preset", "faster", "-global_quality", Q(20, 24, 29), "-pix_fmt", "nv12"],
            "hevc_qsv" => ["-c:v", encoder, "-preset", "faster", "-global_quality", Q(22, 26, 31), "-pix_fmt", "nv12"],
            "av1_qsv" => ["-c:v", encoder, "-preset", "faster", "-global_quality", Q(24, 30, 36), "-pix_fmt", "nv12"],
            "h264_amf" => ["-c:v", encoder, "-rc", "cqp", "-qp_i", Q(20, 24, 29), "-qp_p", Q(20, 24, 29), "-pix_fmt", "yuv420p"],
            "hevc_amf" => ["-c:v", encoder, "-rc", "cqp", "-qp_i", Q(22, 26, 31), "-qp_p", Q(22, 26, 31), "-pix_fmt", "yuv420p"],
            "av1_amf" => ["-c:v", encoder, "-rc", "cqp", "-qp_i", Q(80, 110, 140), "-qp_p", Q(80, 110, 140), "-pix_fmt", "yuv420p"],
            "libx264" => ["-c:v", encoder, "-preset", "veryfast", "-crf", Q(18, 22, 27), "-pix_fmt", "yuv420p"],
            "libx265" => ["-c:v", encoder, "-preset", "superfast", "-crf", Q(21, 25, 31), "-pix_fmt", "yuv420p", "-x265-params", "log-level=error"],
            "libsvtav1" => ["-c:v", encoder, "-preset", "10", "-crf", Q(28, 35, 43), "-pix_fmt", "yuv420p"],
            "libvpx-vp9" => ["-c:v", encoder, "-deadline", "realtime", "-cpu-used", "7", "-row-mt", "1", "-b:v", "0", "-crf", Q(28, 34, 41), "-pix_fmt", "yuv420p"],
            "prores_ks" => ["-c:v", encoder, "-profile:v", Q(3, 2, 1), "-pix_fmt", "yuv422p10le"],
            "dnxhd" => ["-c:v", encoder, "-profile:v", quality switch { Quality.High => "dnxhr_hq", Quality.Medium => "dnxhr_sq", _ => "dnxhr_lb" }, "-pix_fmt", "yuv422p"],
            "mpeg4" => ["-c:v", encoder, "-q:v", Q(3, 5, 8), "-bf", "0", "-pix_fmt", "yuv420p"],
            _ => throw new NotSupportedException($"Codificador desconocido: {encoder}"),
        };
    }
}
