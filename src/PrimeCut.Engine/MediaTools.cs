using System.Globalization;
using System.Text.Json;

namespace PrimeCut.Engine;

/// <summary>Datos que se leen al instante de la cabecera, sin recorrer el archivo.</summary>
public sealed record MediaSummary(
    string Container,
    double Duration,
    string VideoCodec,
    string PixelFormat,
    int Width,
    int Height,
    double Fps,
    string? AudioCodec,
    int AudioChannels,
    double VideoStart,
    string ColorTransfer = "")
{
    /// <summary>HDR (PQ o HLG): hay que pasarlo a colores normales o se ve apagado.</summary>
    public bool IsHdr => ColorTransfer is "smpte2084" or "arib-std-b67";

    public const string ToneMap =
        "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p";

    public bool IsAudioOnly => VideoCodec.Length == 0;

    /// <summary>Una foto ya preparada: no tiene duración ni cadencia.</summary>
    public bool IsImage => Container == "image";

    public static MediaSummary Image(int width, int height) => new("image", 0, "png", "rgba", width, height, 0, null, 0, 0);

    public bool IsMp4 => Container.Contains("mp4") || Container.Contains("mov");

    private bool PlayableVideo => VideoCodec == "h264" && PixelFormat is "yuv420p" or "yuvj420p";

    public bool PlayableAudio => AudioCodec is null or "aac" or "mp3" or "opus";

    /// <summary>La vista previa puede intentar leer el archivo tal cual.</summary>
    public bool PreviewDirectly => IsAudioOnly
        ? IsMp4 && AudioCodec is "aac"
        : !IsHdr && IsMp4 && PlayableAudio && (PlayableVideo || VideoCodec is "hevc" or "vp9" or "av1");

    /// <summary>La imagen se puede copiar (segundos); si no, hay que recodificar un proxy.</summary>
    public bool CanRemux => !IsHdr && PlayableVideo;
}

public static class MediaTools
{
    public const int PeaksPerSecond = 100;
    private const string PaceNote = "primecut-fps=";

    /// <summary>Añade capítulos a un archivo ya exportado, sin recodificar nada.</summary>
    public static async Task WriteChaptersAsync(
        string path, IReadOnlyList<(double At, string Name)> chapters, CancellationToken ct = default)
    {
        var summary = await SummaryAsync(path, ct);
        var text = new System.Text.StringBuilder(";FFMETADATA1\n");
        for (var i = 0; i < chapters.Count; i++)
        {
            var end = i + 1 < chapters.Count ? chapters[i + 1].At : summary.Duration;
            var from = (long)Math.Round(chapters[i].At * 1000);
            var to = Math.Max(from + 1, (long)Math.Round(end * 1000));
            text.Append(CultureInfo.InvariantCulture, $"[CHAPTER]\nTIMEBASE=1/1000\nSTART={from}\nEND={to}\ntitle={Escape(chapters[i].Name)}\n");
        }

        var extension = Path.GetExtension(path);
        var metadata = Path.GetTempFileName();
        var partial = Path.ChangeExtension(path, null) + ".capitulos" + extension;
        try
        {
            await File.WriteAllTextAsync(metadata, text.ToString(), new System.Text.UTF8Encoding(false), ct);
            List<string> args = ["-i", path, "-f", "ffmetadata", "-i", metadata,
                "-map", "0:v?", "-map", "0:a?", "-map_metadata", "0", "-map_chapters", "1", "-c", "copy"];
            // La copia no debe perder la etiqueta con la que QuickTime abre HEVC.
            if (summary.VideoCodec == "hevc" && extension is ".mp4" or ".mov") args.AddRange(["-tag:v", "hvc1"]);
            if (extension is ".mp4" or ".mov" or ".m4a") args.AddRange(["-movflags", "+faststart"]);
            args.Add(partial);
            await FFmpeg.RunAsync(args, ct);
            File.Move(partial, path, overwrite: true);
        }
        finally
        {
            File.Delete(metadata);
            File.Delete(partial);
        }

        // En este formato de texto, estos caracteres significan algo.
        static string Escape(string name) => string.Concat(
            // Una barra al final se comería la línea siguiente, aunque vaya escapada.
            name.ReplaceLineEndings(" ").TrimEnd('\\', ' ').Select(c => c is '=' or ';' or '#' or '\\' ? $"\\{c}" : c.ToString()));
    }

    public static async Task<MediaSummary> SummaryAsync(string path, CancellationToken ct = default)
    {
        var json = await FFmpeg.ProbeAsync(["-of", "json", "-show_format", "-show_streams", path], ct);
        using var document = JsonDocument.Parse(json);
        var root = document.RootElement;
        var format = root.GetProperty("format");

        JsonElement? video = null, audio = null;
        foreach (var stream in root.GetProperty("streams").EnumerateArray())
        {
            var type = Text(stream, "codec_type");
            var isCover = stream.TryGetProperty("disposition", out var d) && Number(d, "attached_pic") == 1;
            if (type == "video" && !isCover) video ??= stream;
            if (type == "audio") audio ??= stream;
        }
        if (video is not { } v)
        {
            if (audio is not { } only) throw new FFmpegException("El archivo no tiene video ni audio.");
            return new MediaSummary(
                Text(format, "format_name") ?? "", Number(format, "duration"), "", "", 0, 0, 0,
                Text(only, "codec_name"), Math.Max(1, (int)Number(only, "channels")), 0);
        }

        var width = (int)Number(v, "width");
        var height = (int)Number(v, "height");
        if (v.TryGetProperty("side_data_list", out var list))
            foreach (var item in list.EnumerateArray())
                if (item.TryGetProperty("rotation", out var rotation) && Math.Abs(rotation.GetDouble()) % 180 == 90)
                    (width, height) = (height, width);

        var rate = (Text(v, "avg_frame_rate") ?? "0/1").Split('/');
        var fps = rate.Length == 2 && Parse(rate[1]) != 0 ? Parse(rate[0]) / Parse(rate[1]) : 0;
        // La copia de cámara lenta lleva cadencia variable: manda la del original, que deja anotada al hacerla.
        if (format.TryGetProperty("tags", out var tags) && Text(tags, "comment") is { } note && note.StartsWith(PaceNote, StringComparison.Ordinal))
            fps = Parse(note[PaceNote.Length..]);

        return new MediaSummary(
            Text(format, "format_name") ?? "",
            Number(format, "duration"),
            Text(v, "codec_name") ?? "",
            Text(v, "pix_fmt") ?? "",
            width,
            height,
            fps,
            audio is { } a ? Text(a, "codec_name") : null,
            audio is { } sound ? Math.Max(1, (int)Number(sound, "channels")) : 0,
            // Lo que tarda en aparecer el video respecto al inicio del archivo.
            Math.Max(0, Number(v, "start_time") - Number(format, "start_time")),
            Text(v, "color_transfer") ?? "");
    }

    /// <summary>
    /// Escribe un tramo al revés. Se hace por trozos de un segundo, del último al primero:
    /// invertir de una vez guardaría todos los cuadros en memoria.
    /// </summary>
    /// <param name="from">Segundos desde el inicio del archivo.</param>
    public static async Task ReverseAsync(
        string source, double from, double duration, bool audio, string output, CancellationToken ct = default)
    {
        var work = Path.Combine(Path.GetDirectoryName(Path.GetFullPath(output))!, $".reves-{Guid.NewGuid():N}");
        Directory.CreateDirectory(work);
        try
        {
            var list = new System.Text.StringBuilder("ffconcat version 1.0\n");
            var chunks = Math.Max(1, (int)Math.Ceiling(duration - 0.001));
            for (var i = chunks - 1; i >= 0; i--)
            {
                var name = $"{i:D5}.mov";
                string[] sound = audio ? ["-af", "areverse", "-c:a", "pcm_s16le"] : ["-an"];
                await FFmpeg.RunBackgroundAsync(
                    ["-ss", FFmpeg.Seconds(from + i), "-t", FFmpeg.Seconds(Math.Min(1, duration - i)), "-i", source,
                     "-map", "0:v:0", "-map", "0:a:0?", "-sn", "-dn", "-vf", "reverse", .. sound,
                     "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-pix_fmt", "yuv420p", "-g", "30",
                     Path.Combine(work, name)], ct: ct);
                list.Append($"file '{name}'\n");
            }
            var listFile = Path.Combine(work, "list.txt");
            await File.WriteAllTextAsync(listFile, list.ToString(), ct);
            var done = Path.Combine(work, "out.mp4");
            await FFmpeg.RunAsync(
                ["-f", "concat", "-safe", "0", "-i", listFile, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", done], ct);
            File.Move(done, output, overwrite: true);
        }
        finally
        {
            Directory.Delete(work, recursive: true);
        }
    }

    /// <summary>Whisper mira de 30 en 30 segundos: los trozos no deben pasar de ahí.</summary>
    private const double SpeechChunk = 28;

    /// <summary>Tramos de un audio en los que suena algo (lo que no es silencio).</summary>
    public static async Task<List<(double From, double To)>> SpeechAsync(string audio, CancellationToken ct = default)
    {
        var lines = await FFmpeg.RunAsync(
            ["-i", audio, "-af", "silencedetect=n=-35dB:d=0.4,ametadata=mode=print:file=-", "-f", "null", "-"], ct);
        var duration = (await SummaryAsync(audio, ct)).Duration;
        var speech = new List<(double, double)>();
        var from = 0.0;
        var silent = false;
        foreach (var line in lines.Split('\n'))
        {
            var value = line.Split('=', 2);
            if (value.Length != 2) continue;
            if (value[0] == "lavfi.silence_start")
            {
                var until = Parse(value[1].Trim());
                if (until - from > 0.15) speech.Add((from, until));
                silent = true;
            }
            else if (value[0] == "lavfi.silence_end")
            {
                from = Parse(value[1].Trim());
                silent = false;
            }
        }
        if (!silent && duration - from > 0.15) speech.Add((from, duration));
        return speech;
    }

    /// <summary>
    /// Agrupa la voz en trozos que se cortan solo en las pausas: cortar a mitad de
    /// frase parte palabras y hace que el reconocimiento invente texto.
    /// </summary>
    /// <param name="cuts">Dónde cambia el clip: ningún trozo pasa de uno a otro.</param>
    public static List<(double From, double To)> SpeechChunks(IReadOnlyList<(double From, double To)> speech, IReadOnlyList<double>? cuts = null)
    {
        var chunks = new List<(double From, double To)>();
        foreach (var (from, to) in Split(speech, cuts ?? []))
        {
            if (chunks.Count > 0 && to - chunks[^1].From <= SpeechChunk && !(cuts ?? []).Any(c => c > chunks[^1].From + 0.001 && c < to - 0.001))
            {
                chunks[^1] = (chunks[^1].From, to);
                continue;
            }
            // Sin pausas en tanto rato no queda otra que partirlo.
            var start = from;
            for (; to - start > SpeechChunk; start += SpeechChunk) chunks.Add((start, start + SpeechChunk));
            chunks.Add((start, to));
        }
        return chunks;
    }

    private static IEnumerable<(double From, double To)> Split(IReadOnlyList<(double From, double To)> speech, IReadOnlyList<double> cuts)
    {
        foreach (var (from, to) in speech)
        {
            var start = from;
            foreach (var cut in cuts.Where(c => c > from && c < to).Order())
            {
                // Una pizca al borde del clip no es voz: es lo que sobra de la otra toma.
                if (cut - start > 0.2) yield return (start, cut);
                start = cut;
            }
            if (to - start > 0.2 || start == from) yield return (start, to);
        }
    }

    /// <summary>Pasa la voz de un audio (WAV de 16 kHz) a subtítulos SRT con whisper.cpp: el que trae FFmpeg o, en Mac y Linux, whisper-cli.</summary>
    /// <param name="language">Código de dos letras o "auto".</param>
    /// <param name="words">Cada trozo por separado con su instante, para los subtítulos palabra por palabra.</param>
    public static async Task<string> TranscribeAsync(
        string audio, string model, string language, string output, CancellationToken ct = default, bool words = false)
    {
        if (language.Length is < 2 or > 4 || !language.All(char.IsAsciiLetterLower))
            throw new ArgumentException("Idioma no válido.", nameof(language));
        // Dentro de un filtro, los dos puntos de "C:" van escapados y la ruta entre comillas.
        static string Quote(string path) => "'" + Path.GetFullPath(path).Replace('\\', '/').Replace(":", "\\:").Replace("'", "'\\\\\\''") + "'";
        File.Delete(output);
        if (!await HasWhisperAsync(ct))
        {
            // En Mac y Linux viaja whisper-cli, con el mismo modelo. Añade él la terminación .srt a la salida.
            if (FFmpeg.WhisperCli is null)
                throw new InvalidOperationException(
                    "El FFmpeg de este equipo no trae whisper (llega con FFmpeg 8): instala uno más nuevo para los subtítulos automáticos.");
            await FFmpeg.WhisperAsync(
                ["-m", Path.GetFullPath(model), "-f", Path.GetFullPath(audio), "-l", language, "-ng", "-np", "-osrt",
                 "-of", Path.ChangeExtension(Path.GetFullPath(output), null), .. words ? new[] { "-ml", "1" } : []], ct);
            return File.Exists(output) ? await File.ReadAllTextAsync(output, ct) : "";
        }
        await FFmpeg.RunBackgroundAsync(
            ["-i", audio, "-af",
             $"whisper=model={Quote(model)}:language={language}:use_gpu=false:queue=30:destination={Quote(output)}:format=srt{(words ? ":max_len=1" : "")}",
             "-f", "null", "-"], ct: ct);
        return File.Exists(output) ? await File.ReadAllTextAsync(output, ct) : "";
    }

    /// <summary>
    /// Si el FFmpeg que se usa trae el filtro whisper. El de Windows que viaja con la aplicación lo trae; el de Ubuntu,
    /// Debian o algunos de Homebrew todavía no, y sin esto el fallo sería un error de FFmpeg difícil de entender.
    /// </summary>
    public static Task<bool> HasWhisperAsync(CancellationToken ct = default) => FFmpeg.HasFilterAsync("whisper", ct);

    /// <summary>Sonoridad integrada (LUFS) y pico real (0..1) de un tramo.</summary>
    public static async Task<(double Loudness, double Peak)> LoudnessAsync(
        string source, double from, double duration, CancellationToken ct = default)
    {
        var lines = await FFmpeg.RunAsync(
            ["-ss", FFmpeg.Seconds(from), "-t", FFmpeg.Seconds(duration), "-i", source, "-map", "0:a:0", "-vn",
             "-af", "ebur128=metadata=1:peak=true,ametadata=mode=print:file=-", "-f", "null", "-"], ct);
        double loudness = -70, peak = 0;
        foreach (var line in lines.Split('\n'))
        {
            var value = line.Split('=', 2);
            if (value.Length != 2) continue;
            if (value[0] == "lavfi.r128.I") loudness = Parse(value[1].Trim());
            else if (value[0] == "lavfi.r128.true_peak") peak = Math.Max(peak, Parse(value[1].Trim()));
        }
        return (loudness, peak);
    }

    /// <summary>
    /// Segundos (desde el inicio del tramo) en los que la imagen cambia de golpe: los cortes de un video. `sensitivity` de 0 a 1;
    /// cuanto más baja, más cambios cuenta. Se mira a poca resolución para que sea rápido.
    /// </summary>
    public static async Task<List<double>> ScenesAsync(string source, double from, double duration, double sensitivity, CancellationToken ct = default)
    {
        var threshold = FFmpeg.Seconds(Math.Clamp(sensitivity, 0.05, 0.95));
        var lines = await FFmpeg.RunAsync(
            ["-ss", FFmpeg.Seconds(from), "-t", FFmpeg.Seconds(duration), "-i", source, "-map", "0:v:0", "-an", "-sn",
             "-vf", $"scale=320:-2,select='gt(scene,{threshold})',metadata=mode=print:file=-", "-f", "null", "-"], ct);
        var cuts = new List<double>();
        foreach (var line in lines.Split('\n'))
        {
            var at = line.IndexOf("pts_time:", StringComparison.Ordinal);
            if (at < 0) continue;
            var text = line[(at + 9)..].Trim().Split(' ')[0];
            if (double.TryParse(text, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out var seconds) && seconds > 0.05)
                cuts.Add(seconds);
        }
        return cuts;
    }

    /// <summary>Copia con el ruido de fondo reducido. La imagen no se toca.</summary>
    public static Task DenoiseAsync(string source, string output, bool video, CancellationToken ct = default)
    {
        string[] picture = video ? ["-map", "0:v:0", "-c:v", "copy"] : ["-vn"];
        return FFmpeg.RunBackgroundAsync(
            ["-i", source, .. picture, "-map", "0:a:0", "-af", "afftdn=nr=18:nf=-30:tn=1", "-c:a", "aac", "-b:a", "192k", output], ct: ct);
    }

    /// <summary>
    /// Copia con otra voz, ecualizada y comprimida. La imagen no se toca y dura lo mismo que el original.
    /// </summary>
    public static async Task SoundAsync(string source, string output, bool video, double seconds, string voice,
        double bass, double mid, double treble, double compress, CancellationToken ct = default, double gate = 0, double deess = 0, double lowcut = 0, double loud = 0)
    {
        string[] picture = video ? ["-map", "0:v:0", "-c:v", "copy"] : ["-vn"];
        // Con eco la cola sobra y con el tono cambiado puede faltar algo: se rellena y se corta a lo que dura.
        string[] length = video ? ["-shortest"] : ["-t", FFmpeg.Seconds(seconds)];
        var chain = SoundChain(voice, bass, mid, treble, compress, gate, deess, lowcut, loud);
        // Sin rubberband, el tono se cambia leyendo el sonido más deprisa o más despacio y devolviéndole después lo que duraba.
        if (chain.Contains("rubberband=") && !await FFmpeg.HasFilterAsync("rubberband", ct))
            chain = System.Text.RegularExpressions.Regex.Replace(chain, @"rubberband=pitch=([\d.]+)(:formant=preserved)?", found =>
            {
                var pitch = double.Parse(found.Groups[1].Value, CultureInfo.InvariantCulture);
                return string.Create(CultureInfo.InvariantCulture, $"aresample=48000,asetrate={Math.Round(48000 * pitch)},aresample=48000,atempo={1 / pitch:0.######}");
            });
        await FFmpeg.RunBackgroundAsync(
            ["-i", source, .. picture, "-map", "0:a:0", "-af", chain, .. length,
             "-c:a", "aac", "-b:a", "192k", "-ar", "48000", output], ct: ct);
    }

    private static string SoundChain(string voice, double bass, double mid, double treble, double compress, double gate = 0, double deess = 0, double lowcut = 0, double loud = 0)
    {
        var chain = new List<string>();
        var changed = voice switch
        {
            "grave" => "rubberband=pitch=0.8:formant=preserved",
            "aguda" => "rubberband=pitch=1.26:formant=preserved",
            "ardilla" => "rubberband=pitch=1.7",
            "monstruo" => "rubberband=pitch=0.62,aecho=0.8:0.7:40:0.4",
            "robot" => "afftfilt=real='hypot(re,im)':imag='0':win_size=512:overlap=0.75,volume=3.5",
            "telefono" => "highpass=f=350,lowpass=f=3000,volume=1.6",
            "radio" => "highpass=f=220,lowpass=f=4500,equalizer=f=1800:t=o:w=1.5:g=6,acrusher=bits=10:mode=log:mix=0.35",
            "eco" => "aecho=0.8:0.85:220|440:0.45|0.25",
            "sala" => "aecho=0.8:0.8:23|41|67|97:0.35|0.28|0.22|0.16",
            // Aproximaciones: la voz suele estar al centro, igual en los dos lados. Restar un lado del otro la quita (y con ella lo
            // demás que esté al centro); sumarlos y quedarse con las frecuencias de la voz la realza. No separa de verdad: en un sonido mono no hace nada útil.
            "sinvoz" => "aformat=channel_layouts=stereo,pan=stereo|c0=c0-c1|c1=c0-c1,volume=1.6",
            "solovoz" => "aformat=channel_layouts=stereo,pan=stereo|c0=0.5*c0+0.5*c1|c1=0.5*c0+0.5*c1,highpass=f=150,lowpass=f=5000,equalizer=f=2000:t=o:w=2:g=4",
            "normal" => "",
            _ => throw new ArgumentException("Voz desconocida.", nameof(voice)),
        };
        if (changed.Length > 0) chain.Add(changed);
        string Db(double value) => FFmpeg.Seconds(Math.Clamp(value, -12, 12));
        if (bass != 0) chain.Add($"bass=g={Db(bass)}:f=120");
        if (mid != 0) chain.Add($"equalizer=f=1200:t=o:w=2:g={Db(mid)}");
        if (treble != 0) chain.Add($"treble=g={Db(treble)}:f=5000");
        // Primero se limpia (soplido y siseos) y después se ecualiza y comprime: así el compresor no sube el ruido.
        if (gate > 0)
        {
            // De -60 dB (suave) a -30 dB (calla casi todo lo que no sea voz fuerte); lo callado baja unos 20 dB, no del todo.
            var level = Math.Pow(10, (-60 + 30 * Math.Clamp(gate / 100, 0, 1)) / 20);
            chain.Insert(0, $"agate=threshold={FFmpeg.Seconds(level)}:ratio=3:attack=8:release=220:range=0.1");
        }
        if (lowcut > 0) chain.Insert(0, $"highpass=f={FFmpeg.Seconds(60 + 140 * Math.Clamp(lowcut / 100, 0, 1))}");
        if (deess > 0) chain.Add($"deesser=i={FFmpeg.Seconds(Math.Clamp(deess / 100, 0, 1))}:m=0.6:f=0.6");
        if (compress > 0)
        {
            var amount = Math.Clamp(compress / 100, 0, 1);
            // Cuanto más: antes empieza a actuar, aprieta más y se recupera más volumen.
            chain.Add($"acompressor=threshold={FFmpeg.Seconds(Math.Pow(10, (-10 - 22 * amount) / 20))}:ratio={FFmpeg.Seconds(2 + 6 * amount)}:attack=10:release=180:makeup={FFmpeg.Seconds(Math.Pow(10, (2 + 8 * amount) / 20))}");
        }
        // Subir sin saturar: hasta 12 dB, y el limitador de abajo frena los picos.
        if (loud > 0) chain.Add($"volume={FFmpeg.Seconds(12 * Math.Clamp(loud / 100, 0, 1))}dB");
        // Que nada sature.
        chain.Add("alimiter=limit=0.97:level=false");
        chain.Add("apad");
        return string.Join(',', chain);
    }

    /// <summary>
    /// Copia estabilizada y, si se pide, con el obturador corregido. El sonido no se toca.
    /// `smoothing`: cuántos cuadros se promedian a cada lado (0 = sin estabilizar). `shutter`: 0 a 1.
    /// </summary>
    public static async Task SteadyAsync(string source, MediaSummary media, int smoothing, double shutter, string output, CancellationToken ct = default)
    {
        var work = Path.Combine(Path.GetDirectoryName(Path.GetFullPath(output))!, $".firme-{Guid.NewGuid():N}");
        Directory.CreateDirectory(work);
        try
        {
            var input = source;
            // El obturador va primero: se mide sobre el movimiento tal como lo grabó la cámara.
            if (shutter > 0)
            {
                var straight = smoothing > 0 ? Path.Combine(work, "recto.mkv") : output;
                await VideoAnalysis.StraightenAsync(source, media, Math.Clamp(shutter, 0, 1), straight, ct);
                input = straight;
            }
            if (smoothing <= 0) return;
            if (!await FFmpeg.HasFilterAsync("vidstabdetect", ct))
            {
                await VideoAnalysis.SteadyAsync(input, media, Math.Clamp(smoothing, 5, 90), output, ct);
                return;
            }
            // Dentro de un filtro, la barra se escribe al derecho y los dos puntos, escapados.
            var moves = Path.Combine(work, "movimiento.trf").Replace('\\', '/').Replace(":", "\\:");
            var tone = media.IsHdr && shutter <= 0 ? MediaSummary.ToneMap + "," : "";
            await FFmpeg.RunBackgroundAsync(
                ["-i", input, "-map", "0:v:0", "-an", "-vf", $"{tone}vidstabdetect=shakiness=7:accuracy=15:mincontrast=0.2:result='{moves}'", "-f", "null", "-"], ct: ct);
            await FFmpeg.RunBackgroundAsync(
                ["-i", input, "-map", "0:v:0", "-map", "0:a:0?", "-sn", "-dn",
                 "-vf", $"{tone}vidstabtransform=input='{moves}':smoothing={Math.Clamp(smoothing, 5, 90)}:optzoom=1:optalgo=gauss:interpol=bicubic",
                 "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-pix_fmt", "yuv420p", "-g", "30", "-c:a", "copy", output], ct: ct);
        }
        finally
        {
            Directory.Delete(work, recursive: true);
        }
    }

    /// <summary>
    /// Copia para cámara lenta: el tramo de `from` a `to` (segundos desde el primer cuadro) con los fotogramas intermedios
    /// calculados hasta `fps`. Antes de `from` queda negro a un cuadro por segundo, que no pesa: así los segundos son
    /// los mismos que en el original y nada de lo puesto sobre el clip se mueve. El sonido es el original.
    /// </summary>
    public static async Task FluidAsync(string source, MediaSummary media, double from, double to, int fps, bool blend, string output, CancellationToken ct = default)
    {
        var tone = media.IsHdr ? MediaSummary.ToneMap + "," : "";
        var between = blend
            ? $"minterpolate=fps={fps}:mi_mode=blend"
            : $"minterpolate=fps={fps}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1";
        var graph = $"[0:v:0]{tone}setpts=PTS-STARTPTS,format=yuv420p";
        if (from > 0.05)
        {
            var frames = Math.Max(1, (int)Math.Ceiling(from));
            var step = (from / frames).ToString("0.#########", CultureInfo.InvariantCulture);
            graph += $",split=2[main][one];[main]{between}[seg];" +
                     $"[one]trim=end_frame=1,drawbox=x=0:y=0:w=iw:h=ih:color=black:t=fill,loop=loop={frames - 1}:size=1:start=0,setpts=N*{step}/TB[black];" +
                     "[black][seg]concat=n=2:v=1:a=0[v]";
        }
        else graph += $",{between}[v]";

        var done = output + ".parte.mp4";
        try
        {
            await FFmpeg.RunBackgroundAsync(
                ["-ss", FFmpeg.Seconds(from + media.VideoStart), "-t", FFmpeg.Seconds(to - from), "-i", source,
                 "-ss", FFmpeg.Seconds(media.VideoStart), "-t", FFmpeg.Seconds(to), "-i", source,
                 "-filter_complex", graph, "-map", "[v]", "-map", "1:a:0?", "-sn", "-dn", "-fps_mode", "vfr",
                 "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-g", "30", "-c:a", "aac", "-b:a", "192k",
                 "-metadata", "comment=" + PaceNote + media.Fps.ToString("0.######", CultureInfo.InvariantCulture), "-movflags", "+faststart", done], ct: ct);
            File.Move(done, output, overwrite: true);
        }
        finally
        {
            File.Delete(done);
        }
    }

    /// <summary>Barras de la forma de onda que dibuja el módulo Audio.</summary>
    public const int SoundBars = 85;

    /// <summary>
    /// Lee un audio y devuelve 85 barras (el máximo absoluto de cada tramo, de 0 a 255) y su duración.
    /// Decodifica a 8000 Hz mono en un temporal que se borra siempre; va en segundo plano.
    /// </summary>
    public static async Task<(byte[] Peaks, double Seconds)> SoundPeaksAsync(string source, CancellationToken ct = default)
    {
        const int Rate = 8000;
        var pcm = Path.Combine(Path.GetTempPath(), $"primecut-ondas-{Guid.NewGuid():N}.pcm");
        try
        {
            // first_pts=0 mantiene el audio alineado con el inicio del archivo.
            await FFmpeg.RunBackgroundAsync(
                ["-i", source, "-map", "0:a:0", "-vn", "-af", $"aresample={Rate}:async=1:first_pts=0", "-ac", "1", "-f", "s16le", pcm], ct: ct);

            var total = new FileInfo(pcm).Length / 2;
            if (total == 0) return (new byte[SoundBars], 0);
            var bars = new int[SoundBars];
            await using (var input = File.OpenRead(pcm))
            {
                var buffer = new byte[64 * 1024];
                var carry = 0;
                long at = 0;
                int read;
                // Un byte puede quedar partido entre dos lecturas.
                while ((read = await input.ReadAsync(buffer.AsMemory(carry), ct)) > 0)
                {
                    var count = carry + read;
                    var usable = count & ~1;
                    for (var i = 0; i < usable; i += 2)
                    {
                        var value = Math.Abs((int)BitConverter.ToInt16(buffer, i));
                        var bar = (int)Math.Min(SoundBars - 1, at * SoundBars / total);
                        if (value > bars[bar]) bars[bar] = value;
                        at++;
                    }
                    carry = count - usable;
                    if (carry > 0) buffer[0] = buffer[count - 1];
                }
            }

            // El máximo del archivo manda, pero un archivo casi mudo no debe parecer fuerte.
            var divisor = Math.Max(327, bars.Max());
            var peaks = new byte[SoundBars];
            for (var i = 0; i < SoundBars; i++) peaks[i] = (byte)Math.Min(255, bars[i] * 255L / divisor);
            return (peaks, total / (double)Rate);
        }
        finally
        {
            try
            {
                File.Delete(pcm);
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException)
            {
                // Si otro proceso aún lo tiene abierto, se queda en la carpeta temporal.
            }
        }
    }

    /// <summary>Escribe un byte por cada centésima de segundo: la altura de la forma de onda.</summary>
    public static async Task WritePeaksAsync(string source, string output, CancellationToken ct = default)
    {
        const int Rate = 8000;
        var pcm = output + ".pcm";
        try
        {
            // first_pts=0 mantiene el audio alineado con el inicio del archivo.
            await FFmpeg.RunBackgroundAsync(
                ["-i", source, "-map", "0:a:0", "-vn", "-af", $"aresample={Rate}:async=1:first_pts=0", "-ac", "1", "-f", "s16le", pcm], ct: ct);

            await using var input = File.OpenRead(pcm);
            await using var peaks = File.Create(output);
            var block = new byte[Rate / PeaksPerSecond * 2];
            int read;
            while ((read = await input.ReadAtLeastAsync(block, block.Length, throwOnEndOfStream: false, ct)) > 1)
            {
                var max = 0;
                for (var i = 0; i + 1 < read; i += 2) max = Math.Max(max, Math.Abs((int)BitConverter.ToInt16(block, i)));
                peaks.WriteByte((byte)Math.Min(255, max >> 7));
            }
        }
        finally
        {
            File.Delete(pcm);
        }
    }

    /// <summary>
    /// Copia ligera para la vista previa. Conserva los tiempos del original, así los cortes
    /// hechos sobre ella valen para exportar el original.
    /// </summary>
    public static async Task WriteProxyAsync(
        string source, string output, MediaSummary summary, bool remux,
        IProgress<double>? progress = null, CancellationToken ct = default)
    {
        if (summary.IsAudioOnly)
        {
            await FFmpeg.RunBackgroundAsync(
                ["-i", source, "-map", "0:a:0", "-vn", "-c:a", "aac", "-b:a", "160k", "-ac", "2", output],
                summary.Duration, progress, ct);
            return;
        }

        List<string> input = ["-i", source, "-map", "0:v:0", "-map", "0:a:0?", "-sn", "-dn"];
        if (remux)
        {
            // El audio solo se convierte si la vista previa no sabe leerlo (cámaras con PCM, AC3…).
            string[] sound = summary.PlayableAudio ? ["-c:a", "copy"] : ["-c:a", "aac", "-b:a", "160k", "-ac", "2"];
            await FFmpeg.RunBackgroundAsync([.. input, "-c:v", "copy", .. sound, output], summary.Duration, progress, ct);
            return;
        }

        // 540 puntos en el lado corto y un keyframe por segundo: salta rápido y decodifica sin esfuerzo.
        var tones = summary.IsHdr ? "," + MediaSummary.ToneMap : "";
        string[] video = ["-vf", "scale=w='if(gt(iw,ih),-2,min(540,iw))':h='if(gt(iw,ih),min(540,ih),-2)'" + tones,
            "-fps_mode", "passthrough", "-g", "30", "-bf", "0"];
        string[] audio = ["-c:a", "aac", "-b:a", "128k", "-ac", "2"];
        try
        {
            await FFmpeg.RunBackgroundAsync(
                [.. input, .. video, "-c:v", "h264_qsv", "-pix_fmt", "nv12", "-b:v", "2500k", .. audio, output],
                summary.Duration, progress, ct);
        }
        catch (FFmpegException)
        {
            // Sin Quick Sync (u otro error del hardware): por CPU.
            await FFmpeg.RunBackgroundAsync(
                [.. input, .. video, "-c:v", "libx264", "-preset", "superfast", "-crf", "23", "-pix_fmt", "yuv420p", .. audio, output],
                summary.Duration, progress, ct);
        }
    }

    /// <summary>
    /// Análisis para exportar. En contenedores que no son MP4/MOV, FFmpeg retrocede solo al
    /// buscar (si hay B-frames) y la copia empezaría en el keyframe anterior: se pasa antes a
    /// MOV sin tocar el video, en <paramref name="workFile"/>.
    /// </summary>
    public static async Task<MediaInfo> AnalyzeForExportAsync(string path, string workFile, CancellationToken ct = default)
    {
        var summary = await SummaryAsync(path, ct);
        if (summary.IsMp4) return await MediaProbe.ProbeAsync(path, ct);

        await RemuxForExportAsync(path, workFile, ct);
        return await MediaProbe.ProbeAsync(workFile, ct);
    }

    /// <summary>Copia en MOV de un original que no es MP4/MOV, para poder cortarlo sin recodificar.</summary>
    public static Task RemuxForExportAsync(string path, string output, CancellationToken ct = default) =>
        // El audio pasa a PCM: cabe en MOV sea cual sea el original y no pierde calidad.
        FFmpeg.RunBackgroundAsync(
            ["-i", path, "-map", "0:v:0", "-map", "0:a:0?", "-sn", "-dn", "-c:v", "copy", "-c:a", "pcm_s16le", "-f", "mov", output],
            ct: ct);

    /// <summary>Mayor distancia, en segundos, entre puntos desde los que se puede decodificar.</summary>
    public static double LongestGop(MediaInfo media)
    {
        double longest = 0, last = media.Frames[0].Time;
        foreach (var frame in media.Frames)
        {
            if (!frame.SafeCut) continue;
            longest = Math.Max(longest, frame.Time - last);
            last = frame.Time;
        }
        return Math.Max(longest, media.Boundary(media.Frames.Count) - last);
    }

    private static string? Text(JsonElement element, string name) =>
        element.TryGetProperty(name, out var value) ? value.ToString() : null;

    private static double Number(JsonElement element, string name) =>
        element.TryGetProperty(name, out var value) ? Parse(value.ToString()) : 0;

    private static double Parse(string text) =>
        double.TryParse(text, NumberStyles.Float, CultureInfo.InvariantCulture, out var number) ? number : 0;
}
