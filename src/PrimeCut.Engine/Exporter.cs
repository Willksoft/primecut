using System.Diagnostics;
using System.Globalization;
using System.Text;

namespace PrimeCut.Engine;

public sealed record ExportResult(ExportPlan Plan, TimeSpan Elapsed, TimeSpan Joining);

/// <summary>
/// Exporta sin recodificar el video salvo los bordes de cada corte.
/// Video: cada segmento va a un MPEG-TS y luego se unen sin recodificar.
/// Audio: se recodifica entero, así no hay huecos en las uniones y se aplica el volumen.
/// </summary>
public static class Exporter
{
    public static async Task<ExportResult> ExportAsync(
        IReadOnlyList<TimelineClip> clips,
        ExportMode mode,
        string outputPath,
        IProgress<double>? progress = null,
        CancellationToken ct = default,
        AudioMix? mix = null,
        int audioKilobits = 0)
    {
        var watch = Stopwatch.StartNew();
        var plan = ExportPlanner.Plan(clips, mode);

        var output = Path.GetFullPath(outputPath);
        if (clips.Any(c => string.Equals(output, Path.GetFullPath(c.Media.Path), StringComparison.OrdinalIgnoreCase)))
            throw new ArgumentException("La salida no puede sobrescribir un original.", nameof(outputPath));

        // Los temporales van junto a la salida: ocupan lo mismo que ella.
        var work = Path.Combine(Path.GetDirectoryName(output)!, $".primecut-{Guid.NewGuid():N}");
        var joining = TimeSpan.Zero;
        Directory.CreateDirectory(work);
        try
        {
            // Sin mezcla explícita, el audio es el de los mismos clips que la imagen.
            var sound = mix ?? new AudioMix(plan.Audio
                .Select(r => new AudioPiece(r.Source.Path, r.From, r.Duration, r.Source.Audio?.Channels ?? 0, r.Volume))
                .ToList(), []);
            var hasAudio = !sound.Silent;
            var steps = plan.Segments.Count + (hasAudio ? 2 : 1);
            var done = 0;
            void Step() => progress?.Report((double)Interlocked.Increment(ref done) / steps);

            var files = plan.Segments.Select((_, i) => Path.Combine(work, $"v{i:D4}.ts")).ToArray();
            var audioPath = Path.Combine(work, "audio.m4a");

            var jobs = plan.Segments
                .Select((segment, i) => (Func<CancellationToken, Task>)(async token =>
                {
                    await WriteSegmentAsync(segment, files[i], token);
                    await Pieces.PadAsync(files[i], token);
                }))
                .ToList();
            if (hasAudio)
                jobs.Add(token => AudioRenderer.RenderAsync(
                    sound, Path.Combine(work, "audio"), ["-c:a", "aac", "-b:a", $"{(audioKilobits > 0 ? audioKilobits : sound.Surround ? 448 : 192)}k", audioPath], token));

            await Parallel.ForEachAsync(
                jobs,
                new ParallelOptions { MaxDegreeOfParallelism = 2, CancellationToken = ct },
                async (job, token) => { await job(token); Step(); });

            var beforeJoin = watch.Elapsed;
            await MuxAsync(plan, files, hasAudio ? audioPath : null, work, output, ct);
            joining = watch.Elapsed - beforeJoin;
            Step();
        }
        finally
        {
            Directory.Delete(work, recursive: true);
        }

        return new ExportResult(plan, watch.Elapsed, joining);
    }

    private static Task WriteSegmentAsync(Segment segment, string path, CancellationToken ct)
    {
        var media = segment.Source;
        var start = media.Frames[segment.FirstFrame];
        var copy = segment.Kind == SegmentKind.Copy;
        // Al recodificar, medio cuadro antes: el redondeo no deja fuera el primer cuadro.
        // Al copiar, medio cuadro después: si se busca antes del keyframe, FFmpeg
        // salta al keyframe anterior y se copia otro GOP.
        var seek = Math.Max(0, start.Time + (copy ? 0.5 : -0.5) * start.Duration);
        var frames = segment.FrameCount.ToString(CultureInfo.InvariantCulture);

        List<string> args = ["-ss", FFmpeg.Seconds(seek), "-noautorotate", "-i", media.Path,
            "-map", "0:v:0", "-an", "-sn", "-dn", "-frames:v", frames];

        if (copy)
            args.AddRange(["-c:v", "copy", "-copypriorss", "1", "-bsf:v", "h264_mp4toannexb"]);
        else
            args.AddRange(EncoderArgs(media));

        args.AddRange(["-f", "mpegts", path]);
        return FFmpeg.RunAsync(args, ct);
    }

    private static List<string> EncoderArgs(MediaInfo media)
    {
        var video = media.Video;
        var profile = video.Profile switch
        {
            var p when p.Contains("Baseline") => "baseline",
            "Main" => "main",
            _ => "high",
        };

        // La profundidad de reordenado debe coincidir con la del original
        // para que los DTS sigan creciendo en las uniones.
        var (bFrames, pyramid) = media.ReorderDelay switch
        {
            0 => (0, "none"),
            1 => (2, "none"),
            _ => (3, "normal"),
        };

        List<string> args = [
            "-fps_mode", "passthrough",
            // Sin esto el codificador redondea cada instante a 1/fps y, con tiempos
            // irregulares (móviles, MKV), dos cuadros acaban en el mismo momento.
            "-enc_time_base", "1/90000",
            "-c:v", "libx264", "-preset", "superfast", "-crf", "17",
            "-pix_fmt", video.PixelFormat,
            "-profile:v", profile,
            "-bf", bFrames.ToString(CultureInfo.InvariantCulture),
            // sps-id propio: los parámetros recodificados no pisan los del original.
            "-x264-params", $"sps-id=3:b-pyramid={pyramid}",
        ];
        if (video.Level > 0)
            args.AddRange(["-level:v", (video.Level / 10.0).ToString("0.0", CultureInfo.InvariantCulture)]);

        void Color(string option, string? value)
        {
            if (!string.IsNullOrEmpty(value) && value != "unknown") args.AddRange([option, value]);
        }
        Color("-color_range", video.ColorRange);
        Color("-colorspace", video.ColorSpace);
        Color("-color_trc", video.ColorTransfer);
        Color("-color_primaries", video.ColorPrimaries);
        return args;
    }

    private static async Task MuxAsync(
        ExportPlan plan, string[] segments, string? audio, string work, string output, CancellationToken ct)
    {
        var list = new StringBuilder("ffconcat version 1.0\n");
        for (var i = 0; i < segments.Length; i++)
        {
            var segment = plan.Segments[i];
            var duration = segment.Source.Boundary(segment.EndFrame) - segment.Source.Boundary(segment.FirstFrame);
            list.Append(CultureInfo.InvariantCulture, $"file '{Path.GetFileName(segments[i])}'\n");
            list.Append(CultureInfo.InvariantCulture, $"duration {FFmpeg.Seconds(duration)}\n");
        }
        var listPath = Path.Combine(work, "list.txt");
        await File.WriteAllTextAsync(listPath, list.ToString(), new UTF8Encoding(false), ct);

        List<string> args = [];
        var rotation = plan.Segments[0].Source.Video.Rotation; // igual en todos (ver IncompatibleReason)
        if (rotation != 0)
            args.AddRange(["-display_rotation:v:0", rotation.ToString(CultureInfo.InvariantCulture)]);
        args.AddRange(["-f", "concat", "-safe", "0", "-i", listPath]);
        if (audio is not null) args.AddRange(["-i", audio]);
        args.AddRange(["-map", "0:v:0"]);
        if (audio is not null) args.AddRange(["-map", "1:a:0"]);

        var partial = Path.Combine(work, "out" + Path.GetExtension(output));
        args.AddRange(["-c", "copy", "-movflags", "+faststart", partial]);
        await FFmpeg.RunAsync(args, ct);
        File.Move(partial, output, overwrite: true);
    }
}
