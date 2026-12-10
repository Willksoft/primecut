using System.Globalization;
using PrimeCut.Cli;
using PrimeCut.Engine;

const string Usage = """
    primecut probe  <video>
    primecut matte  <video> <recorte.mp4> [--detail 352] [--max 1280] [--reach 2]
    primecut transcribe <voz.wav> <modelo.bin> [--lang es] [--words]
    primecut export <salida> --in a.mp4 [--in b.mp4] --cuts 0:1.5-7.2,1:2-5@0.5 [--mode smart|instant]
    primecut verify <salida> --in a.mp4 [--in b.mp4] --cuts ... [--mode ...] [--beeps]
    primecut render <salida.ext> --in a.mp4 [--in b.mkv] --cuts ... [--codec h264] [--size 1080x1920] [--fps 30]
                 [--quality high|medium|light] [--fill] [--mbps 8] [--akbps 256]

    En --cuts: índice del --in, inicio-fin en segundos y, tras @, el volumen.
    Pistas conectadas: --audio (como --cuts, la principal) y --extra idx:desde-hasta@instante[@volumen].
    """;

Console.OutputEncoding = System.Text.Encoding.UTF8;

if (args.Length < 2)
{
    Console.WriteLine(Usage);
    return 2;
}

IEnumerable<string> Options(string name) =>
    args.Zip(args.Skip(1)).Where(pair => pair.First == name).Select(pair => pair.Second);

double Number(string text) => double.Parse(text, CultureInfo.InvariantCulture);

// Copias intermedias de los contenedores que no son MP4 o MOV.
var work = Directory.CreateTempSubdirectory("primecut-cli-");

try
{
    if (args[0] == "probe")
    {
        var media = await MediaProbe.ProbeAsync(args[1]);
        var v = media.Video;
        Console.WriteLine($"video {v.Codec} {v.Profile} {v.Width}x{v.Height} {v.PixelFormat} rotación={v.Rotation}");
        Console.WriteLine($"cuadros={media.Frames.Count} reordenado={media.ReorderDelay} puntos de corte seguros={media.Frames.Count(f => f.SafeCut)}");
        Console.WriteLine($"duración de cuadro: {media.Frames.Min(f => f.Duration):0.0000}..{media.Frames.Max(f => f.Duration):0.0000} s");
        Console.WriteLine($"sin recodificar: {ExportPlanner.UnsupportedReason(media) ?? "disponible"}");
        return 0;
    }

    if (args[0] == "matte")
    {
        // Quitar el fondo: video en gris con el recorte de la persona, un cuadro por cada cuadro del original.
        var summary = await MediaTools.SummaryAsync(args[1]);
        var detail = Options("--detail").FirstOrDefault() is { } d ? (int)Number(d) : 352;
        var side = Options("--max").FirstOrDefault() is { } m ? (int)Number(m) : 1280;
        var reach = Options("--reach").FirstOrDefault() is { } r ? (int)Number(r) : 2;
        var last = -1;
        var progress = new Progress<double>(p =>
        {
            if ((int)(p * 20) != last) Console.Error.Write($"\r{(last = (int)(p * 20)) * 5} %");
        });
        var made = await Matting.RunAsync(args[1], summary, args[2], new MatteOptions(detail, side, reach), progress);
        Console.WriteLine($"\n{made.Frames} cuadros {made.Width}x{made.Height} (modelo {made.ModelWidth}x{made.ModelHeight}), {made.Elapsed.TotalSeconds:0.0} s, {made.Elapsed.TotalMilliseconds / Math.Max(1, made.Frames):0} ms por cuadro");
        return 0;
    }

    if (args[0] == "transcribe")
    {
        // Subtítulos automáticos de un WAV de 16 kHz, como los pide la aplicación.
        var output = Path.Combine(work.FullName, "voz.srt");
        Console.Write(await MediaTools.TranscribeAsync(args[1], args[2], Options("--lang").FirstOrDefault() ?? "auto", output, words: args.Contains("--words")));
        return 0;
    }

    if (args[0] == "render")
    {
        var inputs = new List<(string Path, MediaSummary Summary)>();
        foreach (var path in Options("--in")) inputs.Add((path, await MediaTools.SummaryAsync(path)));
        var chosen = (Options("--cuts").FirstOrDefault() ?? throw new ArgumentException("Falta --cuts"))
            .Split(',')
            .Select(part =>
            {
                var volume = part.Split('@');
                var source = volume[0].Split(':');
                var range = source[^1].Split('-');
                var input = inputs[source.Length > 1 ? int.Parse(source[0]) : 0];
                return new RenderClip(input.Path, input.Summary, Number(range[0]), Number(range[1]),
                    volume.Length > 1 ? Number(volume[1]) : 1);
            })
            .ToList();
        var size = Options("--size").FirstOrDefault()?.Split('x');
        var settings = new RenderSettings(
            Path.GetExtension(args[1]).TrimStart('.').ToLowerInvariant(),
            Options("--codec").FirstOrDefault() ?? "h264",
            size is null ? 0 : int.Parse(size[0]),
            size is null ? 0 : int.Parse(size[1]),
            Options("--fps").FirstOrDefault() is { } rate ? Number(rate) : 0,
            Enum.Parse<Quality>(Options("--quality").FirstOrDefault() ?? "high", ignoreCase: true),
            args.Contains("--fill"),
            Options("--mbps").FirstOrDefault() is { } megabits ? Number(megabits) : 0,
            Options("--akbps").FirstOrDefault() is { } kilobits ? (int)Number(kilobits) : 0);
        var done = await Renderer.RenderAsync(chosen, settings, args[1]);
        Console.WriteLine($"{done.Encoder ?? "audio"} {done.Width}x{done.Height} {done.Fps:0.###} fps, {done.Frames} cuadros, {done.Elapsed.TotalSeconds:0.0} s");
        return 0;
    }

    var sources = new List<MediaInfo>();
    foreach (var path in Options("--in"))
        sources.Add(await MediaTools.AnalyzeForExportAsync(path, Path.Combine(work.FullName, $"{sources.Count}.mov")));

    var clips = (Options("--cuts").FirstOrDefault() ?? throw new ArgumentException("Falta --cuts"))
        .Split(',')
        .Select(part =>
        {
            var volume = part.Split('@');
            var source = volume[0].Split(':');
            var range = source[^1].Split('-');
            var media = sources[source.Length > 1 ? int.Parse(source[0]) : 0];
            return new TimelineClip(media, Number(range[0]), Number(range[1]), volume.Length > 1 ? Number(volume[1]) : 1);
        })
        .ToList();
    var mode = Options("--mode").FirstOrDefault() == "instant" ? ExportMode.Instant : ExportMode.Smart;

    AudioMix? mix = null;
    if (Options("--audio").FirstOrDefault() is { } main)
    {
        AudioPiece Piece(string part, double volume)
        {
            var source = part.Split(':');
            var range = source[^1].Split('-');
            var media = sources[source.Length > 1 ? int.Parse(source[0]) : 0];
            // Segundos contados desde el primer cuadro.
            return new AudioPiece(media.Path, Number(range[0]) + media.Frames[0].Time, Number(range[1]) - Number(range[0]),
                media.Audio?.Channels ?? 0, volume);
        }
        mix = new AudioMix(
            main.Split(',').Select(p => p.Split('@')).Select(p => Piece(p[0], p.Length > 1 ? Number(p[1]) : 1)).ToList(),
            (Options("--extra").FirstOrDefault()?.Split(',') ?? [])
                .Select(p => p.Split('@'))
                .Select(p => new AudioOverlay(Piece(p[0], p.Length > 2 ? Number(p[2]) : 1), Number(p[1])))
                .ToList());
    }

    switch (args[0])
    {
        case "export":
            var result = await Exporter.ExportAsync(clips, mode, args[1], mix: mix);
            Console.WriteLine(
                $"{mode}: {result.Plan.TotalFrames} cuadros, {result.Plan.EncodedFrames} recodificados, " +
                $"{result.Plan.Segments.Count} segmentos, {result.Elapsed.TotalSeconds:0.0} s (unión final {result.Joining.TotalSeconds:0.0} s)");
            return 0;
        case "verify":
            return await Verifier.RunAsync(ExportPlanner.Plan(clips, mode), args[1], args.Contains("--beeps"), mix, sources) ? 0 : 1;
        default:
            Console.WriteLine(Usage);
            return 2;
    }
}
catch (Exception e) when (e is FFmpegException or ArgumentException or NotSupportedException)
{
    Console.Error.WriteLine(e.Message);
    return 1;
}
finally
{
    work.Delete(recursive: true);
}
