using System.Diagnostics;
using System.Globalization;
using System.Text;

namespace PrimeCut.Engine;

/// <summary>Clip para exportar recodificando.</summary>
/// <param name="From">Segundos desde el primer cuadro de video.</param>
/// <param name="Source">Null en un hueco del timeline: se escribe negro y silencio.</param>
public sealed record RenderClip(string Path, MediaSummary? Source, double From, double To, double Volume = 1, double Speed = 1)
{
    /// <summary>Tramo montado por capas, de abajo arriba; entonces Path y Source no se usan.</summary>
    public IReadOnlyList<RenderLayer>? Layers { get; init; }

    /// <summary>Transición debajo de las capas (que entonces son lo que queda encima).</summary>
    public RenderMix? Mix { get; init; }

    /// <summary>Segundos que ocupa en la salida.</summary>
    public double Duration => (To - From) / Speed;
}

/// <summary>Rectángulo de una capa, en fracciones del cuadro del proyecto.</summary>
public sealed record LayerBox(
    double CropLeft, double CropTop, double CropRight, double CropBottom,
    double Width, double Height, double X, double Y, double Rotate);

/// <param name="From">Segundos desde el primer cuadro; en una foto no importa.</param>
/// <param name="Color">Ganancia por canal (3), contraste (1) y matriz de saturación (9); null = sin cambio.</param>
public sealed record RenderLayer(
    string Path, MediaSummary Source, double From, double Speed, LayerBox Box, IReadOnlyList<double>? Color = null)
{
    /// <summary>Filtro de color: ver <see cref="Effects.Grade"/>.</summary>
    public IReadOnlyList<double>? Grade { get; init; }

    public IReadOnlyList<LayerEffect>? Effects { get; init; }

    /// <summary>Segundos con el primer cuadro quieto antes de empezar.</summary>
    public double Lead { get; init; }

    /// <summary>
    /// Cristal: silueta (en blanco) por donde se ve desenfocado lo de debajo, colocada como la capa,
    /// y cuánto desenfoca en fracción del alto.
    /// </summary>
    public RenderLayer? Backdrop { get; init; }

    public double Frost { get; init; }

    /// <summary>El cristal solo desenfoca lo de detrás, sin avivar ni aclarar su color.</summary>
    public bool ClearGlass { get; init; }

    /// <summary>PNG cuya transparencia dice qué parte de la capa se ve.</summary>
    public string? Mask { get; init; }

    /// <summary>
    /// Cuánto se mueve cada esquina, en fracción de la capa: arriba izquierda, arriba derecha,
    /// abajo derecha y abajo izquierda (x, y).
    /// </summary>
    public double[]? Corners { get; init; }

    /// <summary>Croma: se quita ese color y queda transparente.</summary>
    public ChromaKey? Key { get; init; }

    /// <summary>Quitar el fondo de una persona: el video en gris con el recorte (ver <see cref="Matting"/>).</summary>
    public LayerMatte? Matte { get; init; }

    /// <summary>Fotogramas clave: por cuadro de salida, x, y, ancho, alto, giro y opacidad (ver <see cref="Animate.PlaceAsync"/>).</summary>
    public float[]? Boxes { get; init; }
    /// <summary>Instantes por cuadro en <see cref="Boxes"/> que se promedian (desenfoque de movimiento).</summary>
    public int BoxSamples { get; init; } = 1;

    /// <summary>Animaciones del clip: una lista de números por cuadro, sobre el cuadro entero.</summary>
    public Animate.Track? Move { get; init; }

    /// <summary>Efectos animados, uno por cuadro de salida; se aplican después de todo lo fijo.</summary>
    public Animate.Track? Motion { get; init; }

    /// <summary>Capa de efectos: no trae imagen, actúa sobre todo lo que tiene debajo.</summary>
    public bool Adjust { get; init; }

    /// <summary>Archivo .cube con la tabla de color de los ajustes avanzados.</summary>
    public string? Lut { get; init; }

    /// <summary>Curva de velocidad: (segundos de original, segundos de salida) desde From; manda sobre Speed.</summary>
    public IReadOnlyList<(double Source, double Time)>? Ramp { get; init; }

    /// <summary>Nombre de un modo del filtro `blend`, o null para ponerla encima sin más.</summary>
    public string? Blend { get; init; }

    /// <summary>Si la primera entrada de `blend` es lo de debajo (si no, la capa).</summary>
    public bool UnderFirst { get; init; }

    public double Opacity { get; init; } = 1;

    /// <summary>Mayor que 0: Path es una secuencia de imágenes a estos cuadros por segundo.</summary>
    public double Rate { get; init; }
}

/// <summary>
/// El recorte de una persona, un video (o foto) en gris con los mismos cuadros que el original. `Sigma` (fracción del
/// alto) y `Low`/`High` ajustan el borde: desenfoque y rampa lineal, como en cutout.ts; `Halo` (0 a 1) limpia el color del borde.
/// </summary>
public sealed record LayerMatte(string Path, MediaSummary Source, double Sigma, double Low, double High, double Halo);

/// <param name="U">El color que se quita, en las coordenadas U y V de BT.601.</param>
public sealed record ChromaKey(int U, int V, double Similarity, double Blend, double Spill, bool Blue);

/// <param name="Id">Nombre de la transición de `xfade`.</param>
/// <param name="Offset">Segundos de la transición que ya pasaron cuando empieza el tramo.</param>
/// <param name="A">El que sale, desde el inicio de la transición; null = negro.</param>
public sealed record RenderMix(string Id, double Duration, double Offset, RenderLayer? A, RenderLayer? B)
{
    /// <summary>Transición propia (no de xfade): cómo se transforma cada lado, cuadro a cuadro.</summary>
    public Animate.Track? MoveA { get; init; }

    public Animate.Track? MoveB { get; init; }

    /// <summary>Los lados ya montados y transformados (lo prepara el motor).</summary>
    internal string? SideA { get; init; }

    internal string? SideB { get; init; }
}

/// <param name="Format">mp4, mov, mkv, webm, avi, mxf, gif, mp3, m4a, wav, flac u opus.</param>
/// <param name="VideoCodec">h264, hevc, av1, vp9, prores, dnxhr o mpeg4; se ignora en GIF y solo audio.</param>
/// <param name="Width">0 = como el primer clip.</param>
/// <param name="Fps">0 = como el primer clip.</param>
/// <param name="Fill">Si la forma no coincide: recortar para llenar en vez de añadir franjas.</param>
/// <param name="VideoMegabits">0 = según la calidad.</param>
/// <param name="AudioKilobits">0 = la habitual del formato.</param>
/// <param name="CanvasWidth">Forma del cuadro del proyecto; 0 = la de la salida.</param>
/// <param name="Transparent">Guardar el fondo sin pintar: el cuadro queda con transparencia (alfa).</param>
/// <param name="Hdr">Conservar el HDR (HEVC de 10 bits). Solo con clips enteros, sin capas.</param>
public sealed record RenderSettings(
    string Format,
    string VideoCodec = "h264",
    int Width = 0,
    int Height = 0,
    double Fps = 0,
    Quality Quality = Quality.High,
    bool Fill = false,
    double VideoMegabits = 0,
    int AudioKilobits = 0,
    int CanvasWidth = 0,
    int CanvasHeight = 0,
    bool Transparent = false,
    bool Hdr = false);

public sealed record RenderResult(TimeSpan Elapsed, string? Encoder, int Frames, int Width, int Height, double Fps);

/// <summary>
/// Exportación "Completa": recodifica todo, así acepta cualquier mezcla de videos y cualquier formato.
/// Cada clip se codifica por separado y se unen sin recodificar; el audio va en una sola pasada.
/// </summary>
public static class Renderer
{
    private static readonly Dictionary<string, string[]> VideoCodecs = new()
    {
        ["mp4"] = ["h264", "hevc", "av1"],
        ["mov"] = ["h264", "hevc", "prores", "dnxhr"],
        ["mkv"] = ["h264", "hevc", "av1", "vp9"],
        ["webm"] = ["vp9", "av1"],
        ["avi"] = ["mpeg4"],
        ["mxf"] = ["dnxhr"],
        ["gif"] = ["gif"],
    };

    private static readonly HashSet<string> Blends =
    [
        "darken", "multiply", "burn", "lighten", "screen", "dodge", "addition", "overlay", "softlight", "hardlight",
        "vividlight", "linearlight", "pinlight", "hardmix", "difference", "exclusion", "subtract", "divide",
        "average", "negation", "phoenix", "reflect", "glow", "grainextract", "grainmerge",
    ];

    private static readonly string[] AudioFormats = ["mp3", "m4a", "wav", "flac", "opus"];

    public static bool IsAudioOnly(string format) => AudioFormats.Contains(format);

    /// <summary>Combinaciones de formato y códec que guardan el alfa.</summary>
    public static bool AlphaCodec(string format, string codec) =>
        format == "png" || (format == "mov" && codec == "prores") || (format == "webm" && codec == "vp9");

    public static async Task<RenderResult> RenderAsync(
        IReadOnlyList<RenderClip> clips,
        RenderSettings settings,
        string outputPath,
        IProgress<double>? progress = null,
        CancellationToken ct = default,
        AudioMix? mix = null)
    {
        var watch = Stopwatch.StartNew();
        if (clips.Count == 0) throw new ArgumentException("No hay nada que exportar.", nameof(clips));
        var format = settings.Format;
        var audioOnly = IsAudioOnly(format);
        var gif = format == "gif";
        var png = format == "png";
        var transparent = settings.Transparent && !audioOnly;
        if (transparent && !AlphaCodec(format, settings.VideoCodec))
            throw new NotSupportedException("El fondo transparente necesita ProRes 4444 en .mov, VP9 en .webm o una secuencia de PNG.");
        // Las transiciones y los modos de fusión no conservan el alfa: se avisa antes de exportar.
        if (transparent && clips.Any(c => c.Mix is not null))
            throw new NotSupportedException("Las transiciones no conservan la transparencia. Quítalas o exporta sin fondo transparente.");
        if (!audioOnly && !png && (!VideoCodecs.TryGetValue(format, out var allowed) || !allowed.Contains(gif ? "gif" : settings.VideoCodec)))
            throw new NotSupportedException($"{settings.VideoCodec} no se puede guardar en .{format}.");

        var used = clips.SelectMany(Sources).ToList();
        // El primer video marca tamaño y cadencia; si solo hay fotos, la primera.
        var first = used.FirstOrDefault(u => !u.Source.IsImage).Source ?? used.FirstOrDefault().Source
            ?? throw new ArgumentException("No hay ningún video que exportar.", nameof(clips));

        var output = Path.GetFullPath(outputPath);
        if (used.Any(u => string.Equals(output, Path.GetFullPath(u.Path), StringComparison.OrdinalIgnoreCase)))
            throw new ArgumentException("La salida no puede sobrescribir un original.", nameof(outputPath));

        var sound = mix ?? new AudioMix(clips.Select(c => new AudioPiece(
            c.Path, c.From + (c.Source?.VideoStart ?? 0), c.Duration, c.Source?.AudioChannels ?? 0, c.Volume, null, c.Speed)).ToList(), []);
        var hasAudio = !gif && !sound.Silent;
        if (audioOnly && !hasAudio) throw new NotSupportedException("Ningún clip del timeline tiene audio.");

        var (width, height) = Size(first, settings, gif);
        var fps = FrameRate(settings.Fps > 0 ? settings.Fps : first.Fps);
        if (gif) fps = FrameRate(Math.Min(fps.Value, settings.Fps > 0 ? settings.Fps : 15));

        var work = Path.Combine(Path.GetDirectoryName(output)!, $".primecut-{Guid.NewGuid():N}");
        Directory.CreateDirectory(work);
        try
        {
            var partial = Path.Combine(work, "out." + format);
            if (audioOnly)
            {
                await AudioRenderer.RenderAsync(sound, Path.Combine(work, "audio"), [.. AudioCodec(format, "", settings.AudioKilobits, sound.Surround), partial], ct);
                File.Move(partial, output, overwrite: true);
                progress?.Report(1);
                return new RenderResult(watch.Elapsed, null, 0, 0, 0, 0);
            }

            // Con HDR manda la curva del primer video que lo traiga; lo demás se sube a ella.
            var hdr = settings.Hdr ? used.Select(u => u.Source).FirstOrDefault(s => s.IsHdr)?.ColorTransfer : null;
            if (hdr is not null && (png || settings.VideoCodec != "hevc" || format is not ("mp4" or "mov" or "mkv")))
                throw new NotSupportedException("Conservar el HDR necesita HEVC en .mp4, .mov o .mkv.");
            if (hdr is not null && clips.Any(c => c.Layers is not null))
                throw new NotSupportedException("Para conservar el HDR el montaje solo puede llevar cortes, velocidad y sonido.");
            var encoder = gif ? "libx264" : hdr is not null ? await Encoders.PickHdrAsync() : await Encoders.PickAsync(settings.VideoCodec);
            // Cuadros por clip contados sobre el total: el redondeo no se acumula y el audio no se desfasa.
            var counts = new List<int>();
            double elapsed = 0;
            foreach (var clip in clips)
            {
                var start = (long)Math.Round(elapsed * fps.Value);
                elapsed += clip.Duration;
                counts.Add((int)((long)Math.Round(elapsed * fps.Value) - start));
            }
            var total = Math.Max(1, counts.Sum());

            if (png)
            {
                // Secuencia de PNG: una carpeta con fotogramas numerados (frame_00001.png…).
                Directory.CreateDirectory(output);
                var pattern = Path.Combine(output, "frame_%05d.png");
                var video = new[] { "-c:v", "png", "-pix_fmt", transparent ? "rgba" : "rgb24" };
                var doneFrames = 0;
                for (var i = 0; i < clips.Count; i++)
                {
                    if (counts[i] == 0) continue;
                    var before = doneFrames;
                    var frames = counts[i];
                    var inner = new InlineProgress(value => progress?.Report((before + value * frames) / total));
                    await WriteClipAsync(clips[i], "png", video, width, height, fps, settings, frames, pattern,
                        inner, ct, transparent, startNumber: doneFrames + 1, scratch: Path.Combine(work, $"png{doneFrames + 1}"));
                    doneFrames += frames;
                }
                progress?.Report(1);
                return new RenderResult(watch.Elapsed, "png", total, width, height, fps.Value);
            }

            // El audio es rápido y va primero: un error de lectura aparece enseguida.
            var audioPath = Path.Combine(work, format is "webm" ? "audio.webm" : "audio.mka");
            if (hasAudio)
                await AudioRenderer.RenderAsync(sound, Path.Combine(work, "audio"), [.. AudioCodec(format, settings.VideoCodec, settings.AudioKilobits, sound.Surround), audioPath], ct);

            var extension = gif || settings.VideoCodec is "h264" or "hevc" ? "ts"
                : settings.VideoCodec is "prores" or "dnxhr" ? "mov"
                : transparent && settings.VideoCodec == "vp9" ? "webm" : "mp4";
            var files = new List<(string Path, double Duration)>();
            var done = 0;
            for (var i = 0; i < clips.Count; i++)
            {
                if (counts[i] == 0) continue;
                var file = Path.Combine(work, $"v{i:D4}.{extension}");
                var before = done;
                var frames = counts[i];
                var inner = new InlineProgress(value => progress?.Report(0.95 * (before + value * frames) / total));
                var video = Encoders.Arguments(encoder, gif ? Quality.High : settings.Quality, gif ? 0 : settings.VideoMegabits, transparent);
                if (hdr is not null) video = [.. video, .. Encoders.HdrArguments(encoder, hdr)];
                await WriteClipAsync(clips[i], encoder, video, width, height, fps, settings, frames, file, inner, ct, transparent, hdr: hdr);
                await Pieces.PadAsync(file, ct);
                done += frames;
                files.Add((file, frames / fps.Value));
            }

            await JoinAsync(files, hasAudio ? audioPath : null, settings, work, partial, ct);
            // Unir puede detenerse a medias sin dar error: nunca se entrega un video cortado.
            if (!gif)
            {
                var written = await Pieces.FramesAsync(partial, ct);
                if (written < total - Math.Max(2, total / 100))
                    throw new FFmpegException($"La exportación quedó incompleta ({written} de {total} cuadros) y no se ha guardado.");
            }
            File.Move(partial, output, overwrite: true);
            progress?.Report(1);
            return new RenderResult(watch.Elapsed, gif ? "gif" : encoder, total, width, height, fps.Value);
        }
        finally
        {
            Directory.Delete(work, recursive: true);
        }
    }

    private static IEnumerable<(string Path, MediaSummary Source)> Sources(RenderClip clip)
    {
        if (clip.Layers is { } layers)
        {
            foreach (var layer in layers.Where(l => !l.Adjust)) yield return (layer.Path, layer.Source);
            if (clip.Mix?.A is { } a) yield return (a.Path, a.Source);
            if (clip.Mix?.B is { } b) yield return (b.Path, b.Source);
        }
        else if (clip.Source is { } source)
            yield return (clip.Path, source);
    }

    /// <summary>Ajusta la imagen a un tamaño: con franjas o recortando. Con alfa, las franjas no se pintan.</summary>
    private static string Resize(int width, int height, bool fill, bool transparent = false) => fill
        ? $"{(transparent ? "format=rgba," : "")}scale={width}:{height}:force_original_aspect_ratio=increase,crop={width}:{height}"
        : $"{(transparent ? "format=rgba," : "")}scale={width}:{height}:force_original_aspect_ratio=decrease,pad={width}:{height}:(ow-iw)/2:(oh-ih)/2{(transparent ? ":color=black@0" : "")}";

    /// <summary>
    /// Tamaño al que se monta la imagen: el de la salida si tiene la forma del proyecto;
    /// si no, el del proyecto, que después se encaja en la salida.
    /// </summary>
    private static (int Width, int Height) Canvas(RenderSettings settings, int width, int height)
    {
        if (settings.CanvasWidth <= 0 || settings.CanvasHeight <= 0
            || Math.Abs((double)settings.CanvasWidth / settings.CanvasHeight - (double)width / height) < 0.01)
            return (width, height);
        return (settings.CanvasWidth / 2 * 2, settings.CanvasHeight / 2 * 2);
    }

    private static async Task WriteClipAsync(
        RenderClip clip, string encoder, string[] video, int width, int height, Rate fps, RenderSettings settings, int frames,
        string output, IProgress<double> progress, CancellationToken ct, bool transparent = false, int startNumber = 0,
        string? scratch = null, string? hdr = null)
    {
        var canvas = Canvas(settings, width, height);
        var framed = canvas == (width, height);
        var png = settings.Format == "png";
        var size = framed
            ? Resize(width, height, settings.Fill, transparent)
            : $"{Resize(canvas.Width, canvas.Height, false, transparent)},{Resize(width, height, settings.Fill, transparent)}";
        var count = frames.ToString(CultureInfo.InvariantCulture);
        var seconds = frames / fps.Value;
        var sequence = png ? new[] { "-f", "image2", "-start_number", startNumber.ToString(CultureInfo.InvariantCulture) } : [];
        if (clip.Layers is { } layers)
        {
            var after = framed ? "" : $",{Resize(width, height, settings.Fill, transparent)}";
            var (ready, mix) = await PrepareAsync(layers, clip.Mix, canvas.Width, canvas.Height, fps, frames, output, ct, transparent, scratch);
            await FFmpeg.RunBackgroundAsync(
                [.. Compose(ready, mix, canvas.Width, canvas.Height, fps, after, transparent: transparent, png: png), .. sequence, "-frames:v", count, .. video, output],
                seconds, progress, ct);
            return;
        }
        if (clip.Source is not { } source)
        {
            var ground = transparent ? "color=c=black@0.0" : "color=c=black";
            await FFmpeg.RunBackgroundAsync(
                ["-f", "lavfi", "-i", $"{ground}:s={width}x{height}:r={fps.Text}", .. sequence, "-frames:v", count, .. video, output],
                seconds, progress, ct);
            return;
        }
        if (source.IsImage)
        {
            var stillFormat = transparent ? "rgba" : png ? "rgb24" : "yuv420p";
            var raised = hdr is null ? "" : "," + Encoders.ToHdr(hdr);
            // Una foto es RGB: al pasarla a YUV se pide la matriz que luego se declara, o cambia el tono.
            var matrix = hdr is null ? "" : "scale=out_color_matrix=bt709:out_range=tv,";
            await FFmpeg.RunBackgroundAsync(
                ["-loop", "1", "-framerate", fps.Text, "-i", clip.Path, "-vf", $"{Colors(clip.Path)}{size},setsar=1,{matrix}format={stillFormat}{raised}", .. sequence, "-frames:v", count, .. video, output],
                seconds, progress, ct);
            return;
        }

        var from = Math.Max(0, clip.From + source.VideoStart - 0.001);
        // Un original HDR se pasa a los colores normales antes de todo lo demás; si se conserva el HDR, al revés.
        var tones = hdr is null ? (source.IsHdr ? MediaSummary.ToneMap + "," : "")
            : source.ColorTransfer == hdr ? ""
            : Encoders.ToHdr(hdr, source.IsHdr ? source.ColorTransfer : null) + ",";
        var speed = Math.Abs(clip.Speed - 1) < 0.001 ? "" : $"setpts=PTS/{FFmpeg.Seconds(clip.Speed)},";
        // tpad repite el último cuadro si el original se queda corto por el redondeo.
        var filter = $"{speed}fps={fps.Text}:start_time=0,tpad=stop_mode=clone:stop_duration=1,{tones}{size},setsar=1";

        string[] Args(bool hardwareDecode) =>
        [
            .. hardwareDecode ? new[] { "-hwaccel", "d3d11va" } : [],
            "-ss", FFmpeg.Seconds(from), "-i", clip.Path,
            "-map", "0:v:0", "-an", "-sn", "-dn",
            "-vf", filter, .. sequence, "-frames:v", count,
            .. video,
            output,
        ];

        if (Encoders.IsHardware(encoder) && !source.IsHdr && hdr is null)
        {
            try
            {
                await FFmpeg.RunBackgroundAsync(Args(hardwareDecode: true), seconds, progress, ct);
                return;
            }
            catch (FFmpegException)
            {
                // Algunos originales no se pueden decodificar en la gráfica: se repite por CPU.
            }
        }
        await FFmpeg.RunBackgroundAsync(Args(hardwareDecode: false), seconds, progress, ct);
    }

    /// <summary>Los mismos tres pasos que la vista previa, en RGB para que den igual.</summary>
    private static string Grade(IReadOnlyList<double> c)
    {
        string N(double value) => FFmpeg.Seconds(Math.Clamp(value, -2, 2));
        var contrast = FFmpeg.Seconds(c[3]);
        var curve = $"'clip((val-127.5)*{contrast}+127.5,0,255)'";
        return $"format=gbrap,colorchannelmixer=rr={N(c[0])}:gg={N(c[1])}:bb={N(c[2])},lutrgb=r={curve}:g={curve}:b={curve},"
            + $"colorchannelmixer=rr={N(c[4])}:rg={N(c[5])}:rb={N(c[6])}:gr={N(c[7])}:gg={N(c[8])}:gb={N(c[9])}:br={N(c[10])}:bg={N(c[11])}:bb={N(c[12])}";
    }

    /// <summary>
    /// Lo que no cabe en un solo filtro se hace antes en archivos intermedios sin pérdida:
    /// las capas con efectos animados, y lo que queda debajo de cada capa de efectos.
    /// </summary>
    private static async Task<(IReadOnlyList<RenderLayer> Layers, RenderMix? Mix)> PrepareAsync(
        IReadOnlyList<RenderLayer> layers, RenderMix? mix, int width, int height, Rate fps, int frames, string output, CancellationToken ct,
        bool transparent = false, string? scratch = null)
    {
        var made = 0;
        string Next() => $"{scratch ?? output}.{made++}.mkv";
        static MediaSummary Rendered(int w, int h, double rate) => new("matroska", 0, "utvideo", "gbrap", w, h, rate, null, 0, 0);

        // Una capa con efectos animados se dibuja sola, a su tamaño, y se anima.
        async Task<RenderLayer> Moved(RenderLayer layer, int count)
        {
            if (layer.Adjust) return layer;
            if (layer.Boxes is { } boxes) return await Keyed(layer, boxes, count);
            if (layer.Motion is not { } motion) return await Placed(layer, count);
            var box = layer.Box;
            var (w, h) = (Even(box.Width * width), Even(box.Height * height));
            var alone = layer with { Box = box with { Width = (double)w / width, Height = (double)h / height, X = 0.5, Y = 0.5, Rotate = 0 }, Opacity = 1, Blend = null, Motion = null, Backdrop = null };
            // Se monta con el mismo código que la composición, sobre un lienzo transparente de su tamaño.
            var args = Compose([alone with { Box = alone.Box with { Width = 1, Height = 1 } }], null, w, h, fps, "", alone: true);
            var file = Next();
            await Animate.RunAsync(args, w, h, fps.Text, count, motion, file, ct);
            return await Placed(new RenderLayer(file, Rendered(w, h, fps.Value), 0, 1, box with { CropLeft = 0, CropTop = 0, CropRight = 0, CropBottom = 0 })
            {
                Blend = layer.Blend,
                UnderFirst = layer.UnderFirst,
                Opacity = layer.Opacity,
                Move = layer.Move,
            }, count);
        }

        // La silueta del cristal se prepara igual que la capa y se le vuelve a poner.
        async Task<RenderLayer> Ready(RenderLayer layer, int count)
        {
            var ready = await Moved(layer, count);
            return layer.Backdrop is { } shape ? ready with { Backdrop = await Moved(shape, count), Frost = layer.Frost, ClearGlass = layer.ClearGlass } : ready;
        }

        // Con fotogramas clave: la imagen se prepara sola, a lo más grande que llega a verse, y cada
        // cuadro se coloca donde le toca. Así asoma lo que estaba fuera al moverla, como en la vista previa.
        async Task<RenderLayer> Keyed(RenderLayer layer, float[] boxes, int count)
        {
            double widest = 0, tallest = 0;
            for (var i = 0; i + 5 < boxes.Length; i += 6)
            {
                widest = Math.Max(widest, boxes[i + 2] * width);
                tallest = Math.Max(tallest, boxes[i + 3] * height);
            }
            // Más del doble del cuadro no se nota y cuesta mucho.
            var shrink = Math.Min(1, 2.0 * Math.Max(width, height) / Math.Max(1, Math.Max(widest, tallest)));
            var (w, h) = (Even(widest * shrink), Even(tallest * shrink));
            var alone = layer with
            {
                Box = layer.Box with { Width = 1, Height = 1, X = 0.5, Y = 0.5, Rotate = 0 },
                Opacity = 1, Blend = null, Move = null, Motion = null, Boxes = null, Backdrop = null,
            };
            var args = Compose([alone], null, w, h, fps, "", alone: true, hold: count / fps.Value + 1);
            if (layer.Motion is { } motion)
            {
                var animated = Next();
                await Animate.RunAsync(args, w, h, fps.Text, count, motion, animated, ct);
                args = ["-i", animated];
            }
            var file = Next();
            await Animate.PlaceAsync(args, w, h, width, height, fps.Text, count, boxes, file, ct, layer.BoxSamples);
            return await Placed(new RenderLayer(file, Rendered(width, height, fps.Value), 0, 1, new LayerBox(0, 0, 0, 0, 1, 1, 0.5, 0.5, 0))
            {
                Blend = layer.Blend,
                UnderFirst = layer.UnderFirst,
                Move = layer.Move,
            }, count);
        }

        // Una capa con animación de clip: colocada en el cuadro sobre transparente y transformada.
        async Task<RenderLayer> Placed(RenderLayer layer, int count)
        {
            if (layer.Move is not { } track) return layer;
            var alone = layer with { Opacity = 1, Blend = null, Move = null, Backdrop = null };
            var file = Next();
            await Animate.RunAsync(
                Compose([alone], null, width, height, fps, "", alone: true, hold: count / fps.Value + 1),
                width, height, fps.Text, count, track, file, ct);
            return new RenderLayer(file, Rendered(width, height, fps.Value), 0, 1, new LayerBox(0, 0, 0, 0, 1, 1, 0.5, 0.5, 0))
            {
                Blend = layer.Blend,
                UnderFirst = layer.UnderFirst,
                Opacity = layer.Opacity,
            };
        }

        if (mix is not null)
        {
            var count = (int)Math.Ceiling(mix.Duration * fps.Value) + 1;
            mix = mix with
            {
                A = mix.A is { } a ? await Ready(a, count) : null,
                B = mix.B is { } b ? await Ready(b, count) : null,
            };
            if (mix.MoveA is { } first && mix.MoveB is { } second)
            {
                // Cada lado, montado sobre negro, se transforma y guarda con su transparencia.
                async Task<string> Side(RenderLayer? layer, Animate.Track track)
                {
                    var file = Next();
                    await Animate.RunAsync(
                        Compose(layer is null ? [] : [layer], null, width, height, fps, "", hold: mix!.Duration + 1),
                        width, height, fps.Text, count, track, file, ct);
                    return file;
                }
                mix = mix with { SideA = await Side(mix.A, first), SideB = await Side(mix.B, second) };
            }
        }

        var done = new List<RenderLayer>();
        foreach (var layer in layers)
        {
            if (!layer.Adjust)
            {
                done.Add(await Ready(layer, frames));
                continue;
            }
            // Todo lo de debajo, ya montado, pasa a ser la imagen sobre la que actúa la capa.
            var below = Next();
            await FFmpeg.RunBackgroundAsync(
                [.. Compose(done, mix, width, height, fps, "", transparent: transparent), "-frames:v", frames.ToString(CultureInfo.InvariantCulture), "-c:v", Animate.Lossless(width, height, frames), "-pix_fmt", transparent ? "gbrap" : "gbrp", below],
                frames / fps.Value, null, ct);
            mix = null;
            var full = new RenderLayer(below, Rendered(width, height, fps.Value), 0, 1, new LayerBox(0, 0, 0, 0, 1, 1, 0.5, 0.5, 0), layer.Color)
            {
                Grade = layer.Grade,
                Lut = layer.Lut,
                Effects = layer.Effects,
                Motion = layer.Motion,
                Move = layer.Move,
                Opacity = layer.Opacity,
                // Fundida con claves: cada cuadro con su opacidad.
                Boxes = layer.Boxes,
            };
            // A medias, lo de debajo se sigue viendo sin tocar.
            var untouched = new RenderLayer(below, full.Source, 0, 1, full.Box);
            var changed = await Moved(full, frames);
            done = layer.Opacity < 1 || layer.Boxes is not null ? [untouched, changed] : [changed];
        }
        return (done, mix);
    }

    /// <summary>
    /// Un JPEG llega en YUV de rango completo: se pasa a RGB, como un PNG, para que los colores
    /// salgan igual que en la vista previa.
    /// </summary>
    private static string Colors(string path) =>
        path.EndsWith(".jpg", StringComparison.OrdinalIgnoreCase) || path.EndsWith(".jpeg", StringComparison.OrdinalIgnoreCase)
            // Sin las etiquetas del JPEG: si no, el video saldría marcado como de rango completo.
            ? "format=rgb24,setparams=range=unknown:colorspace=unknown:color_primaries=unknown:color_trc=unknown,"
            : "";

    private static int Even(double value) => Math.Max(2, (int)Math.Round(value / 2) * 2);

    /// <summary>Entradas y filtro que apilan las capas sobre negro (o sin fondo, con alfa), con la transición debajo.</summary>
    private static List<string> Compose(
        IReadOnlyList<RenderLayer> layers, RenderMix? mix, int width, int height, Rate fps, string after, bool alone = false,
        double hold = 1, bool transparent = false, bool png = false)
    {
        var black = $"color=c=black:s={width}x{height}:r={fps.Text}";
        var ground = alone || transparent ? $"color=c=black@0.0:s={width}x{height}:r={fps.Text},format=rgba" : black;
        List<string> args = ["-f", "lavfi", "-i", ground];
        var filter = new StringBuilder();
        var top = "0:v";
        var input = 1;
        if (mix is { SideA: not null, SideB: not null })
        {
            args.AddRange(["-i", mix.SideA, "-i", mix.SideB]);
            filter.Append(CultureInfo.InvariantCulture, $"[0:v][{input}:v]overlay=format=rgb[under];");
            filter.Append(CultureInfo.InvariantCulture, $"[under][{input + 1}:v]overlay=format=rgb,");
            filter.Append(CultureInfo.InvariantCulture, $"trim=start={FFmpeg.Seconds(mix.Offset)},setpts=PTS-STARTPTS[mixed];");
            input += 2;
            top = "mixed";
        }
        else if (mix is not null)
        {
            if (!PrimeCut.Engine.Effects.Transitions.Contains(mix.Id)) throw new ArgumentException("Transición desconocida.", nameof(mix));
            // Cada lado se monta entero sobre negro y xfade los mezcla.
            string Side(RenderLayer? layer, string name)
            {
                args.AddRange(["-f", "lavfi", "-i", black]);
                var board = $"{input++}:v";
                if (layer is not null) board = Add(layer, board, mix.Duration + 1);
                filter.Append(CultureInfo.InvariantCulture, $"[{board}]format=yuv420p,setsar=1[{name}];");
                return name;
            }
            var leaving = Side(mix.A, "side0");
            var entering = Side(mix.B, "side1");
            filter.Append(CultureInfo.InvariantCulture,
                $"[{leaving}][{entering}]xfade=transition={mix.Id}:duration={FFmpeg.Seconds(mix.Duration)}:offset=0,");
            filter.Append(CultureInfo.InvariantCulture, $"trim=start={FFmpeg.Seconds(mix.Offset)},setpts=PTS-STARTPTS[mixed];");
            top = "mixed";
        }
        foreach (var layer in layers) top = Add(layer, top, hold);
        var tail = alone || transparent ? "rgba" : png ? "rgb24" : "yuv420p";
        filter.Append($"[{top}]format={tail}{after},setsar=1[v]");
        args.AddRange(["-filter_complex", filter.ToString(), "-map", "[v]", "-an"]);
        return args;

        // Añade una capa sobre `under` y devuelve el nombre del resultado.
        string Add(RenderLayer layer, string under, double hold)
        {
            if (layer.Backdrop is { } shape && !alone) under = Frosted(shape, layer.Frost, under, hold, layer.ClearGlass);
            var box = layer.Box;
            double left = box.CropLeft, up = box.CropTop, right = box.CropRight, down = box.CropBottom;
            double w = box.Width, h = box.Height, x = box.X, y = box.Y;
            var effects = layer.Effects ?? [];
            // Con efectos no se recorta lo de fuera: un espejo o una viñeta se miden sobre la imagen entera.
            if (Math.Abs(box.Rotate) < 0.01 && effects.Count == 0 && layer.Mask is null && layer.Corners is null && !alone)
            {
                // Lo que queda fuera del cuadro se recorta antes de escalar: con mucho zoom ahorra mucho.
                var (x0, x1) = (Math.Clamp((w / 2 - x) / w, 0, 1), Math.Clamp((1 - x + w / 2) / w, 0, 1));
                var (y0, y1) = (Math.Clamp((h / 2 - y) / h, 0, 1), Math.Clamp((1 - y + h / 2) / h, 0, 1));
                if (x1 - x0 <= 0.001 || y1 - y0 <= 0.001) return under;
                var (cw, ch) = (1 - left - right, 1 - up - down);
                (left, right) = (left + cw * x0, right + cw * (1 - x1));
                (up, down) = (up + ch * y0, down + ch * (1 - y1));
                (x, w) = (x - w / 2 + w * (x0 + x1) / 2, w * (x1 - x0));
                (y, h) = (y - h / 2 + h * (y0 + y1) / 2, h * (y1 - y0));
            }

            // Los cuadros que se ven de un video: su velocidad, su curva y lo que se queda quieto al principio y al final.
            string Timing()
            {
                var lead = layer.Lead > 0 ? $"start_mode=clone:start_duration={FFmpeg.Seconds(layer.Lead)}:" : "";
                var timing = layer.Ramp is { Count: > 1 } ramp ? Retime(ramp) : $"PTS/{FFmpeg.Seconds(layer.Speed)}";
                // Con curva cada cuadro cae donde cae: se enseña desde su instante, como en la vista previa.
                return string.Create(CultureInfo.InvariantCulture,
                    $"setpts={timing},fps={fps.Text}:start_time=0{(layer.Ramp is null ? "" : ":round=up")},tpad={lead}stop_mode=clone:stop_duration={FFmpeg.Seconds(hold)},");
            }
            string Crop() => string.Create(CultureInfo.InvariantCulture,
                $"crop=w=iw*{FFmpeg.Seconds(1 - left - right)}:h=ih*{FFmpeg.Seconds(1 - up - down)}:x=iw*{FFmpeg.Seconds(left)}:y=ih*{FFmpeg.Seconds(up)},");

            if (layer.Rate > 0) args.AddRange(["-framerate", FFmpeg.Seconds(layer.Rate), "-i", layer.Path]);
            else if (layer.Source.IsImage) args.AddRange(["-loop", "1", "-framerate", fps.Text, "-i", layer.Path]);
            else args.AddRange(["-ss", FFmpeg.Seconds(Math.Max(0, layer.From + layer.Source.VideoStart - 0.001)), "-i", layer.Path]);
            var n = input++;

            var (sw, sh) = (Even(w * width), Even(h * height));
            filter.Append(CultureInfo.InvariantCulture, $"[{n}:v]");
            if (layer.Source.IsImage && layer.Rate <= 0) filter.Append(Colors(layer.Path));
            if (layer.Rate > 0)
                filter.Append(CultureInfo.InvariantCulture, $"fps={fps.Text}:start_time=0,tpad=stop_mode=clone:stop_duration={FFmpeg.Seconds(hold)},");
            else if (!layer.Source.IsImage) filter.Append(Timing());
            filter.Append(Crop());
            if (layer.Source.IsHdr) filter.Append(MediaSummary.ToneMap).Append(',');
            filter.Append(CultureInfo.InvariantCulture, $"scale={sw}:{sh},setsar=1,");
            if (layer.Key is { } key) Cut(key, n, sw, sh);
            if (layer.Color is { } color) filter.Append(Grade(color)).Append(',');
            if (layer.Grade is not null || layer.Lut is not null || effects.Count > 0) Fx(layer, effects, n, sw, sh);
            if (layer.Matte is { } matte) Matted(layer, matte, n, sw, sh, Timing, Crop);
            if (layer.Mask is { } mask)
            {
                args.AddRange(["-i", mask]);
                var m = input++;
                // La máscara multiplica la transparencia que ya tuviera la capa.
                filter.Append(CultureInfo.InvariantCulture, $"format=rgba,split[mc{n}][ma{n}];[ma{n}]alphaextract[mx{n}];");
                filter.Append(CultureInfo.InvariantCulture, $"[{m}:v]scale={sw}:{sh},format=rgba,alphaextract[mk{n}];");
                filter.Append(CultureInfo.InvariantCulture, $"[mx{n}][mk{n}]blend=all_mode=multiply[mm{n}];[mc{n}][mm{n}]alphamerge,");
            }
            if (layer.Corners is { } corners) Warp(corners, sw, sh);
            var opacity = Math.Clamp(layer.Opacity, 0, 1);
            if (layer.Blend is not null || opacity < 0.999)
                filter.Append(CultureInfo.InvariantCulture, $"format=rgba,colorchannelmixer=aa={FFmpeg.Seconds(opacity)},");
            filter.Append(layer.Blend is null && !alone && !transparent ? "format=yuva420p" : "format=rgba");
            if (Math.Abs(box.Rotate) >= 0.01)
            {
                var angle = FFmpeg.Seconds(box.Rotate * Math.PI / 180);
                filter.Append(CultureInfo.InvariantCulture, $",rotate=a={angle}:ow=rotw({angle}):oh=roth({angle}):c=black@0");
            }
            filter.Append(CultureInfo.InvariantCulture, $"[l{n}];");
            var place = $"overlay=x={FFmpeg.Seconds(x * width)}-overlay_w/2:y={FFmpeg.Seconds(y * height)}-overlay_h/2:eof_action=pass";
            // Sola sobre el lienzo transparente: la transparencia tiene que llegar hasta el final.
            if (alone) place += ":format=rgb";
            if (layer.Blend is not { } mode)
            {
                filter.Append(CultureInfo.InvariantCulture, $"[{under}][l{n}]{place}[c{n}];");
                return $"c{n}";
            }
            if (!Blends.Contains(mode)) throw new ArgumentException("Modo de fusión desconocido.", nameof(layers));
            // La capa se coloca en un lienzo transparente; se mezcla entera y solo cuenta donde ella está.
            args.AddRange(["-f", "lavfi", "-i", $"color=c=black@0.0:s={width}x{height}:r={fps.Text},format=rgba"]);
            var board = input++;
            var (first, second) = layer.UnderFirst ? ($"u{n}", $"t{n}") : ($"t{n}", $"u{n}");
            filter.Append(CultureInfo.InvariantCulture, $"[{board}:v][l{n}]{place}:format=gbrp,format=gbrap,split[full{n}][mask{n}];");
            filter.Append(CultureInfo.InvariantCulture, $"[full{n}]format=gbrp[t{n}];[mask{n}]alphaextract,format=gbrp[a{n}m];");
            filter.Append(CultureInfo.InvariantCulture, $"[{under}]format=gbrp,split[u{n}][keep{n}];");
            filter.Append(CultureInfo.InvariantCulture, $"[{first}][{second}]blend=all_mode={mode}:shortest=1,format=gbrp[mixed{n}];");
            filter.Append(CultureInfo.InvariantCulture, $"[keep{n}][mixed{n}][a{n}m]maskedmerge[c{n}];");
            return $"c{n}";
        }

        // Quitar el fondo: el video en gris con el recorte se corta, se estira y se retiempa igual que la imagen, se ajusta su
        // borde (desenfoque y rampa, como en cutout.ts) y pasa a ser su transparencia. Con `Halo`, el color de los bordes
        // (donde se cuela el del fondo) se acerca al de dentro: la imagen por el recorte, difuminada, entre el recorte difuminado.
        void Matted(RenderLayer layer, LayerMatte matte, int n, int sw, int sh, Func<string> timing, Func<string> crop)
        {
            var image = matte.Source.IsImage;
            if (image) args.AddRange(["-loop", "1", "-framerate", fps.Text, "-i", matte.Path]);
            else args.AddRange(["-ss", FFmpeg.Seconds(Math.Max(0, layer.From + matte.Source.VideoStart - 0.001)), "-i", matte.Path]);
            var m = input++;
            var halo = Math.Clamp(matte.Halo, 0, 1);
            filter.Append(CultureInfo.InvariantCulture, $"format=rgba,split[qc{n}][qa{n}];[qa{n}]alphaextract[qx{n}];[{m}:v]");
            if (!image) filter.Append(timing());
            filter.Append(crop());
            filter.Append(CultureInfo.InvariantCulture, $"scale={sw}:{sh}:flags=bilinear,setsar=1,");
            // Un video en gris llega con el rango de video; una foto, ya completa.
            filter.Append(image ? "format=gray" : "scale=in_range=limited:out_range=full,format=gray");
            var sigma = matte.Sigma * sh;
            if (sigma > 0.05) filter.Append(CultureInfo.InvariantCulture, $",gblur=sigma={FFmpeg.Seconds(sigma)}");
            var span = Math.Max(0.02, matte.High - matte.Low);
            if (matte.Low > 0.001 || span < 0.999)
                filter.Append(CultureInfo.InvariantCulture, $",lutyuv=y='clip((val-{FFmpeg.Seconds(matte.Low * 255)})*{FFmpeg.Seconds(1 / span)},0,255)'");
            var color = $"qc{n}";
            if (halo > 0.001)
            {
                var radius = FFmpeg.Seconds(Math.Max(0.6, 0.006 * sh));
                filter.Append(CultureInfo.InvariantCulture, $",split=4[qk{n}][qg{n}][qf{n}][qb{n}];");
                filter.Append(CultureInfo.InvariantCulture, $"[qc{n}]format=gbrp,split[qr{n}][qs{n}];[qg{n}]format=gbrp[qh{n}];[qf{n}]format=gbrp[qj{n}];");
                filter.Append(CultureInfo.InvariantCulture, $"[qs{n}][qh{n}]blend=all_mode=multiply,gblur=sigma={radius}[qp{n}];[qj{n}]gblur=sigma={radius}[qq{n}];[qp{n}][qq{n}]blend=all_mode=divide[qi{n}];");
                filter.Append(CultureInfo.InvariantCulture, $"[qb{n}]lutyuv=y='clip((255-val)*{FFmpeg.Seconds(halo * 1.6)},0,255)',format=gbrp[qw{n}];");
                filter.Append(CultureInfo.InvariantCulture, $"[qr{n}][qi{n}][qw{n}]maskedmerge,format=rgba[qd{n}];");
                color = $"qd{n}";
            }
            else filter.Append(CultureInfo.InvariantCulture, $"[qk{n}];");
            // La transparencia que ya tuviera la capa se multiplica por la del recorte.
            filter.Append(CultureInfo.InvariantCulture, $"[qx{n}][qk{n}]blend=all_mode=multiply[qm{n}];[{color}][qm{n}]alphamerge,");
        }

        // Croma con tablas: la transparencia sale de los planos de color (U y V) y después se limpia el
        // reflejo. Es la misma cuenta que la vista previa, y tres veces más rápido que `chromakey`.
        void Cut(ChromaKey key, int n, int sw, int sh)
        {
            var similarity = FFmpeg.Seconds(Math.Clamp(key.Similarity, 0, 1));
            var blend = FFmpeg.Seconds(Math.Clamp(key.Blend, 0.0005, 1));
            var spill = FFmpeg.Seconds(Math.Clamp(key.Spill, 0, 1));
            var u = Math.Clamp(key.U, 0, 255);
            var v = Math.Clamp(key.V, 0, 255);
            // Se compara en BT.601, venga como venga el original.
            filter.Append(CultureInfo.InvariantCulture, $"scale=out_color_matrix=bt601:out_range=tv,format=yuv420p,split[kc{n}][kk{n}];");
            filter.Append(CultureInfo.InvariantCulture, $"[kk{n}]extractplanes=u+v[ku{n}][kv{n}];");
            filter.Append(CultureInfo.InvariantCulture,
                $"[ku{n}][kv{n}]lut2=c0='255*clip((hypot(x-{u}\\,y-{v})/360.624-{similarity})/{blend}\\,0\\,1)',avgblur=sizeX=1,scale={sw}:{sh}:flags=neighbor,format=gray[ka{n}];");
            filter.Append(CultureInfo.InvariantCulture, $"[kc{n}]format=gbrp,extractplanes=r+g+b[kr{n}][kg{n}][kb{n}];");
            // El canal con reflejo (verde o azul) no pasa de la media de los otros dos.
            var (main, one, two) = key.Blue ? ($"kb{n}", $"kg{n}", $"kr{n}") : ($"kg{n}", $"kr{n}", $"kb{n}");
            filter.Append(CultureInfo.InvariantCulture, $"[{one}]split[ko{n}][kp{n}];[{two}]split[kq{n}][ks{n}];[ko{n}][kq{n}]blend=all_mode=average[km{n}];");
            filter.Append(CultureInfo.InvariantCulture, $"[{main}][km{n}]lut2=c0='x-max(x-y\\,0)*{spill}'[kd{n}];");
            var planes = key.Blue ? $"[kp{n}][kd{n}][ks{n}]" : $"[kd{n}][ks{n}][kp{n}]";
            filter.Append(CultureInfo.InvariantCulture, $"{planes}mergeplanes=map0s=0:map0p=0:map1s=1:map1p=0:map2s=2:map2p=0:format=gbrp[kr0{n}];");
            filter.Append(CultureInfo.InvariantCulture, $"[kr0{n}][ka{n}]alphamerge,");
        }

        // Cristal: la silueta se coloca sobre negro y por ahí entra una copia desenfocada de lo de debajo.
        string Frosted(RenderLayer shape, double frost, string under, double hold, bool clear)
        {
            args.AddRange(["-f", "lavfi", "-i", $"color=c=black:s={width}x{height}:r={fps.Text}"]);
            var board = input++;
            var placed = Add(shape, $"{board}:v", hold);
            var sigma = FFmpeg.Seconds(Math.Max(0.5, frost * height));
            filter.Append(CultureInfo.InvariantCulture, $"[{placed}]format=gbrp[gm{board}];");
            filter.Append(CultureInfo.InvariantCulture, $"[{under}]format=gbrp,split[gu{board}][gb{board}];");
            // Desenfoque y, salvo en el cristal sin tinte, color más vivo y un poco más de luz, como en la vista previa.
            var tone = clear ? "" : ",colorchannelmixer=rr=1.4495:rg=-0.3718:rb=-0.0376:gr=-0.1105:gg=1.1881:gb=-0.0376:br=-0.1105:bg=-0.3718:bb=1.5223";
            filter.Append(CultureInfo.InvariantCulture, $"[gb{board}]gblur=sigma={sigma}{tone}[gf{board}];");
            filter.Append(CultureInfo.InvariantCulture, $"[gu{board}][gf{board}][gm{board}]maskedmerge[gx{board}];");
            return $"gx{board}";
        }

        // Esquinas movidas: se añade un margen transparente y `perspective` lleva cada esquina del
        // conjunto donde le toca para que las de la imagen queden donde se pidieron.
        void Warp(double[] c, int sw, int sh)
        {
            var overX = new[] { 0, -c[0], c[2], c[4], -c[6] }.Max();
            var overY = new[] { 0, -c[1], -c[3], c[5], c[7] }.Max();
            var padX = Even(Math.Ceiling(overX * sw) + 2 + 1);
            var padY = Even(Math.Ceiling(overY * sh) + 2 + 1);
            var (wide, tall) = (sw + 2 * padX, sh + 2 * padY);
            var h = Homography(c);
            string Point(double px, double py, int corner)
            {
                var (u, v) = ((px - padX) / sw, (py - padY) / sh);
                var w = h[6] * u + h[7] * v + 1;
                var x = (h[0] * u + h[1] * v + h[2]) / w * sw + padX;
                var y = (h[3] * u + h[4] * v + h[5]) / w * sh + padY;
                return string.Create(CultureInfo.InvariantCulture, $"x{corner}={x:0.###}:y{corner}={y:0.###}");
            }
            filter.Append(CultureInfo.InvariantCulture, $"format=rgba,pad={wide}:{tall}:{padX}:{padY}:color=black@0,format=gbrap,");
            filter.Append(CultureInfo.InvariantCulture,
                $"perspective={Point(0, 0, 0)}:{Point(wide, 0, 1)}:{Point(0, tall, 2)}:{Point(wide, tall, 3)}:sense=destination,format=rgba,");
        }

        // Filtro de color y efectos, en RGB. Los huecos de un PNG se guardan aparte y vuelven al final.
        void Fx(RenderLayer layer, IReadOnlyList<LayerEffect> effects, int n, int sw, int sh)
        {
            var holes = layer.Key is not null || (layer.Source.IsImage && Path.GetExtension(layer.Path).ToLowerInvariant() is ".png" or ".webp");
            if (holes) filter.Append(CultureInfo.InvariantCulture, $"format=rgba,split[rgb{n}][al{n}];[al{n}]alphaextract,format=gbrp,")
                .Append(PrimeCut.Engine.Effects.Chain([.. effects.Where(e => PrimeCut.Engine.Effects.Moves(e.Id))], sw, sh, $"a{n}"))
                .Append(CultureInfo.InvariantCulture, $",format=gray[a{n}];[rgb{n}]");
            filter.Append("format=gbrp,");
            if (layer.Lut is { } lut)
                // Dentro de un filtro, la barra se escribe al derecho y los dos puntos, escapados.
                filter.Append(CultureInfo.InvariantCulture, $"lut3d=file='{lut.Replace('\\', '/').Replace(":", "\\:")}':interp=trilinear,format=gbrp,");
            if (layer.Grade is { } grade) filter.Append(PrimeCut.Engine.Effects.Grade(grade)).Append(',');
            if (effects.Count > 0) filter.Append(PrimeCut.Engine.Effects.Chain(effects, sw, sh, $"f{n}")).Append(",format=gbrp,");
            if (holes) filter.Append(CultureInfo.InvariantCulture, $"format=gbrp[fx{n}];[fx{n}][a{n}]alphamerge,");
        }

    }

    /// <summary>Matriz que lleva la capa plana (de 0 a 1) a sus esquinas movidas, como en la interfaz.</summary>
    private static double[] Homography(double[] c)
    {
        double x0 = c[0], y0 = c[1], x1 = 1 + c[2], y1 = c[3], x2 = 1 + c[4], y2 = 1 + c[5], x3 = c[6], y3 = 1 + c[7];
        double dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3;
        double dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3;
        var den = dx1 * dy2 - dx2 * dy1;
        var g = (sx * dy2 - dx2 * sy) / den;
        var h = (dx1 * sy - sx * dy1) / den;
        return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h];
    }

    /// <summary>
    /// Expresión de setpts para una curva: suma lo que aporta cada tramo, sin condiciones
    /// anidadas. El último tramo sigue con su pendiente.
    /// </summary>
    private static string Retime(IReadOnlyList<(double Source, double Time)> ramp)
    {
        var terms = new List<string>();
        for (var i = 0; i + 1 < ramp.Count; i++)
        {
            var width = ramp[i + 1].Source - ramp[i].Source;
            if (width <= 1e-6) continue;
            var slope = (ramp[i + 1].Time - ramp[i].Time) / width;
            var most = i + 2 == ramp.Count ? 1e6 : width;
            terms.Add(string.Create(CultureInfo.InvariantCulture, $"{slope:0.######}*clip(T-{ramp[i].Source:0.######},0,{most:0.######})"));
        }
        // T es el instante de entrada en segundos.
        return $"'({string.Join('+', terms)})/TB'";
    }

    private static async Task JoinAsync(
        List<(string Path, double Duration)> files, string? audio, RenderSettings settings,
        string work, string output, CancellationToken ct)
    {
        var list = new StringBuilder("ffconcat version 1.0\n");
        foreach (var (path, duration) in files)
        {
            list.Append(CultureInfo.InvariantCulture, $"file '{Path.GetFileName(path)}'\n");
            list.Append(CultureInfo.InvariantCulture, $"duration {FFmpeg.Seconds(duration)}\n");
        }
        var listPath = Path.Combine(work, "list.txt");
        await File.WriteAllTextAsync(listPath, list.ToString(), new UTF8Encoding(false), ct);

        List<string> args = ["-f", "concat", "-safe", "0", "-i", listPath];
        if (settings.Format == "gif")
        {
            // La paleta se calcula sobre todo el video, no por clip.
            args.AddRange(["-filter_complex", "[0:v]split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer",
                "-loop", "0", output]);
        }
        else
        {
            if (audio is not null) args.AddRange(["-i", audio]);
            args.AddRange(["-map", "0:v:0"]);
            if (audio is not null) args.AddRange(["-map", "1:a:0"]);
            args.AddRange(["-c", "copy"]);
            // Sin esta etiqueta QuickTime y otros reproductores no abren HEVC.
            if (settings.VideoCodec == "hevc" && settings.Format is "mp4" or "mov") args.AddRange(["-tag:v", "hvc1"]);
            if (settings.Format is "mp4" or "mov") args.AddRange(["-movflags", "+faststart"]);
            args.Add(output);
        }
        await FFmpeg.RunAsync(args, ct);
    }

    private static string[] AudioCodec(string format, string videoCodec, int kilobits, bool surround = false)
    {
        // Seis canales necesitan más que dos.
        string Rate(int usual) => $"{(kilobits > 0 ? kilobits : surround ? 448 : usual)}k";
        return format switch
        {
            "mp3" or "avi" => kilobits > 0 ? ["-c:a", "libmp3lame", "-b:a", Rate(0)] : ["-c:a", "libmp3lame", "-q:a", "2"],
            "wav" or "mxf" => ["-c:a", "pcm_s16le", "-ar", "48000"],
            "flac" => ["-c:a", "flac"],
            "opus" or "webm" => ["-c:a", "libopus", "-b:a", Rate(160)],
            "mov" when videoCodec is "prores" or "dnxhr" => ["-c:a", "pcm_s16le"],
            _ => ["-c:a", "aac", "-b:a", Rate(192)],
        };
    }

    private static (int Width, int Height) Size(MediaSummary first, RenderSettings settings, bool gif)
    {
        double width = settings.Width > 0 ? settings.Width : settings.CanvasWidth > 0 ? settings.CanvasWidth : first.Width;
        double height = settings.Height > 0 ? settings.Height : settings.CanvasHeight > 0 ? settings.CanvasHeight : first.Height;
        if (gif && Math.Max(width, height) > 640)
        {
            var scale = 640 / Math.Max(width, height);
            width *= scale;
            height *= scale;
        }
        // Los códecs piden medidas pares.
        return (Math.Max(2, (int)Math.Round(width / 2) * 2), Math.Max(2, (int)Math.Round(height / 2) * 2));
    }

    private readonly record struct Rate(string Text, double Value);

    /// <summary>Ajusta a las cadencias habituales, incluidas las de 1001.</summary>
    private static Rate FrameRate(double fps)
    {
        if (fps <= 0 || fps > 240) fps = 30;
        foreach (var (numerator, denominator) in new[]
                 { (24000, 1001), (24, 1), (25, 1), (30000, 1001), (30, 1), (48, 1), (50, 1), (60000, 1001), (60, 1) })
            if (Math.Abs(fps - (double)numerator / denominator) < 0.012)
                return new Rate($"{numerator}/{denominator}", (double)numerator / denominator);
        var rounded = Math.Max(1, Math.Round(fps));
        return new Rate(rounded.ToString(CultureInfo.InvariantCulture), rounded);
    }

    /// <summary>Avisa en el mismo hilo: Progress&lt;T&gt; reordenaría los avisos de fondo.</summary>
    private sealed class InlineProgress(Action<double> report) : IProgress<double>
    {
        public void Report(double value) => report(value);
    }
}
