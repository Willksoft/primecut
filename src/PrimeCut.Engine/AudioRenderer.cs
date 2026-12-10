using System.Globalization;
using System.Text;

namespace PrimeCut.Engine;

/// <summary>Punto de una curva de volumen, en segundos desde el inicio del trozo.</summary>
public readonly record struct EnvelopePoint(double Time, double Gain);

/// <summary>Un trozo de audio de la salida.</summary>
/// <param name="From">Segundos desde el inicio del archivo.</param>
/// <param name="Channels">Canales del original; 0 = el archivo no tiene audio (se escribe silencio).</param>
/// <param name="Duration">Segundos que ocupa en la salida.</param>
/// <param name="Envelope">Fundidos y música que baja: entre punto y punto, línea recta.</param>
/// <param name="Speed">2 = recorre el doble de original; se conserva el tono.</param>
/// <param name="Pan">Balance de -1 (izquierda) a 1 (derecha); 0 = centrado y sin tocar.</param>
/// <param name="Bass">Graves de la pista (mezclador), en dB; 0 = sin tocar.</param>
/// <param name="Treble">Agudos de la pista (mezclador), en dB; 0 = sin tocar.</param>
/// <param name="Speaker">Al exportar en 5.1, por dónde suena: "" (delante), "center", "rear", "all" o "lfe".</param>
public sealed record AudioPiece(
    string Path, double From, double Duration, int Channels, double Volume,
    IReadOnlyList<EnvelopePoint>? Envelope = null, double Speed = 1, double Pan = 0, double Bass = 0, double Treble = 0, string Speaker = "");

/// <summary>Audio que suena encima del principal a partir de un instante de la salida.</summary>
public sealed record AudioOverlay(AudioPiece Piece, double At);

/// <summary>
/// La pista principal (trozos seguidos) y lo que se mezcla encima: música, efectos, B-roll.
/// <paramref name="Master"/> es el volumen de todo el proyecto (1 = sin tocar) y <paramref name="Lufs"/>, la sonoridad
/// objetivo al exportar (por ejemplo -14 para redes); sin ella no se normaliza. Con <paramref name="Surround"/> sale en 5.1.
/// </summary>
public sealed record AudioMix(IReadOnlyList<AudioPiece> Main, IReadOnlyList<AudioOverlay> Extra, double Master = 1, double? Lufs = null, bool Surround = false)
{
    public bool Silent => Main.All(p => p.Channels == 0) && Extra.Count == 0;
}

/// <summary>Une los trozos de audio en una sola pasada: sin huecos ni chasquidos.</summary>
public static class AudioRenderer
{
    public const int SampleRate = 48000;
    private const int PiecesPerBatch = 50;
    private const int OverlaysPerBatch = 30;
    private const int EnvelopeRate = 1000;

    /// <summary>
    /// Lo que se le hace a todo el sonido ya mezclado: volumen del proyecto y sonoridad objetivo. Siempre con un
    /// limitador detrás, que sube sin saturar. Vacío si no se pide nada.
    /// </summary>
    public static string Post(AudioMix mix)
    {
        List<string> steps = [];
        if (Math.Abs(mix.Master - 1) > 0.001) steps.Add($"volume={FFmpeg.Seconds(Math.Clamp(mix.Master, 0, 2))}");
        if (mix.Lufs is double lufs) steps.Add($"loudnorm=I={FFmpeg.Seconds(Math.Clamp(lufs, -30, -5))}:TP=-1.5:LRA=11,aresample={SampleRate}");
        if (steps.Count > 0) steps.Add("alimiter=limit=0.98:level=false");
        return string.Join(",", steps);
    }

    /// <param name="encode">Opciones de salida de FFmpeg, terminadas en la ruta.</param>
    /// <param name="post">Filtros para todo el resultado (ver <see cref="Post"/>); vacío, ninguno.</param>
    public static async Task RenderAsync(
        IReadOnlyList<AudioPiece> pieces, string workFile, string[] encode, CancellationToken ct = default, string post = "")
    {
        if (pieces.Count <= PiecesPerBatch)
        {
            await RunAsync(pieces, workFile + ".filter", encode, ct, post);
            return;
        }

        // Muchos cortes no caben en una sola orden: se pasan a PCM por tandas y se codifica una vez.
        var pcm = workFile + ".pcm";
        var part = pcm + ".part";
        await using (var all = File.Create(pcm))
        {
            foreach (var batch in pieces.Chunk(PiecesPerBatch))
            {
                await RunAsync(batch, part + ".filter", ["-f", "s16le", part], ct);
                await using var input = File.OpenRead(part);
                await input.CopyToAsync(all, ct);
            }
        }
        string[] after = post.Length > 0 ? ["-af", post] : [];
        await FFmpeg.RunAsync(["-f", "s16le", "-ar", $"{SampleRate}", "-ch_layout", "stereo", "-i", pcm, .. after, .. encode], ct);
    }

    public static async Task RenderAsync(AudioMix mix, string workFile, string[] encode, CancellationToken ct = default)
    {
        if (mix.Surround)
        {
            await RenderSurroundAsync(mix, workFile, encode, ct);
            return;
        }
        if (mix.Extra.Count == 0)
        {
            await RenderAsync(mix.Main, workFile, encode, ct, Post(mix));
            return;
        }

        // Primero la principal sin comprimir; después se le suma lo demás por tandas.
        var current = workFile + ".base.wav";
        await RenderAsync(mix.Main, workFile, ["-c:a", "pcm_f32le", current], ct);
        var batches = mix.Extra.Chunk(OverlaysPerBatch).ToList();
        for (var b = 0; b < batches.Count; b++)
        {
            var last = b == batches.Count - 1;
            var next = $"{workFile}.mix{b}.wav";
            await MixAsync(current, batches[b], $"{workFile}.mix{b}.filter", last, last ? encode : ["-c:a", "pcm_f32le", next], ct, last ? Post(mix) : "");
            current = next;
        }
    }

    /// <summary>Qué altavoces del 5.1 lleva cada sitio: el izquierdo del estéreo es c0 y el derecho, c1.</summary>
    private static readonly (string Name, string Filter)[] Speakers =
    [
        ("", "pan=5.1|FL=c0|FR=c1|FC=0*c0|LFE=0*c0|BL=0*c0|BR=0*c0"),
        ("center", "pan=5.1|FL=0*c0|FR=0*c0|FC=0.707*c0+0.707*c1|LFE=0*c0|BL=0*c0|BR=0*c0"),
        ("rear", "pan=5.1|FL=0*c0|FR=0*c0|FC=0*c0|LFE=0*c0|BL=c0|BR=c1"),
        ("all", "pan=5.1|FL=c0|FR=c1|FC=0*c0|LFE=0*c0|BL=0.6*c0|BR=0.6*c1"),
        ("lfe", "lowpass=f=120,pan=5.1|FL=0*c0|FR=0*c0|FC=0*c0|LFE=0.5*c0+0.5*c1|BL=0*c0|BR=0*c0"),
    ];

    /// <summary>
    /// En 5.1: lo de cada sitio (delante, centro, detrás…) se mezcla en estéreo como siempre y después se reparte por sus
    /// altavoces y se junta.
    /// </summary>
    private static async Task RenderSurroundAsync(AudioMix mix, string workFile, string[] encode, CancellationToken ct)
    {
        string Place(AudioPiece piece) => Speakers.Any(s => s.Name == piece.Speaker) ? piece.Speaker : "";
        List<string> files = [];
        List<string> filters = [];
        foreach (var (name, filter) in Speakers)
        {
            // Lo que suena en otro sitio se queda aquí en silencio: cada parte dura lo mismo que el video.
            var main = mix.Main.Select(p => Place(p) == name ? p : p with { Channels = 0, Envelope = null }).ToList();
            var extra = mix.Extra.Where(o => Place(o.Piece) == name).ToList();
            if (extra.Count == 0 && main.All(p => p.Channels == 0) && name.Length > 0) continue;
            var wav = $"{workFile}.{(name.Length > 0 ? name : "front")}.wav";
            await RenderAsync(new AudioMix(main, extra), $"{workFile}.{(name.Length > 0 ? name : "front")}", ["-c:a", "pcm_f32le", wav], ct);
            filters.Add($"[{files.Count}:a:0]aformat=sample_fmts=fltp:channel_layouts=stereo,{filter}[p{files.Count}]");
            files.Add(wav);
        }
        var post = Post(mix);
        var join = new StringBuilder(string.Join(";", filters)).Append(';');
        for (var i = 0; i < files.Count; i++) join.Append(CultureInfo.InvariantCulture, $"[p{i}]");
        join.Append(CultureInfo.InvariantCulture, $"amix=inputs={files.Count}:normalize=0:duration=longest");
        if (post.Length > 0) join.Append(CultureInfo.InvariantCulture, $",{post}");
        join.Append(",aformat=channel_layouts=5.1[out]");
        var script = $"{workFile}.surround.filter";
        await File.WriteAllTextAsync(script, join.ToString(), ct);
        await FFmpeg.RunAsync([.. files.SelectMany(f => new[] { "-i", f }), "-/filter_complex", script, "-map", "[out]", .. encode], ct);
    }

    private static Task MixAsync(
        string main, IReadOnlyList<AudioOverlay> overlays, string script, bool limit, string[] output, CancellationToken ct, string post = "")
    {
        List<string> args = ["-i", main];
        var filter = new StringBuilder();
        var inputs = 1;
        for (var i = 0; i < overlays.Count; i++)
        {
            var (piece, at) = overlays[i];
            var seek = Math.Max(0, piece.From - 0.2);
            args.AddRange(["-ss", FFmpeg.Seconds(seek), "-t", FFmpeg.Seconds(piece.From - seek + piece.Duration * piece.Speed + 0.2), "-vn", "-i", piece.Path]);
            var stereo = piece.Channels == 1 ? "pan=stereo|c0=c0|c1=c0" : "aformat=channel_layouts=stereo";
            var delay = ((long)Math.Round(at * SampleRate)).ToString(CultureInfo.InvariantCulture);
            var input = inputs++;
            filter.Append(CultureInfo.InvariantCulture,
                $"[{input}:a:0]aresample={SampleRate}:async=1:first_pts=0,{stereo},atrim=start={FFmpeg.Seconds(piece.From - seek)}:duration={FFmpeg.Seconds(piece.Duration * piece.Speed)},asetpts=PTS-STARTPTS{Tempo(piece.Speed)}");
            var label = $"o{i}";
            var source = ApplyEnvelope(piece, $"{script}.env{i}", args, filter, ref inputs, label);
            filter.Append(CultureInfo.InvariantCulture,
                $"{source}volume={FFmpeg.Seconds(piece.Volume)}{Tone(piece)}{Balance(piece.Pan)},adelay=delays={delay}S:all=1[{label}];");
        }
        filter.Append("[0:a:0]");
        for (var i = 0; i < overlays.Count; i++) filter.Append(CultureInfo.InvariantCulture, $"[o{i}]");
        filter.Append(CultureInfo.InvariantCulture, $"amix=inputs={overlays.Count + 1}:normalize=0:duration=first");
        // Al sumar pistas se puede saturar: un limitador evita el chasquido sin tocar lo demás.
        if (limit) filter.Append(",alimiter=limit=0.98:level=false:latency=true");
        if (post.Length > 0) filter.Append(CultureInfo.InvariantCulture, $",{post}");
        filter.Append("[out]");

        File.WriteAllText(script, filter.ToString());
        args.AddRange(["-/filter_complex", script, "-map", "[out]", .. output]);
        return FFmpeg.RunAsync(args, ct);
    }

    /// <summary>
    /// Reparte el sonido entre los dos oídos: el que queda lejos del lado elegido baja y el otro no se toca. Es el mismo
    /// reparto que el del visor (balanceGains en player.ts). El trozo ya es estéreo aquí.
    /// </summary>
    public static string Balance(double pan)
    {
        pan = Math.Clamp(pan, -1, 1);
        if (Math.Abs(pan) < 0.001) return "";
        var (left, right) = (Math.Min(1, 1 - pan), Math.Min(1, 1 + pan));
        return string.Create(CultureInfo.InvariantCulture, $",pan=stereo|c0={left:0.###}*c0|c1={right:0.###}*c1");
    }

    /// <summary>Graves y agudos de la pista del mezclador (±12 dB). Es lineal: da igual aplicarlo a cada trozo que a la pista entera.</summary>
    public static string Tone(AudioPiece piece)
    {
        var steps = new StringBuilder();
        if (Math.Abs(piece.Bass) > 0.01) steps.Append(CultureInfo.InvariantCulture, $",bass=g={Math.Clamp(piece.Bass, -12, 12):0.##}:f=120");
        if (Math.Abs(piece.Treble) > 0.01) steps.Append(CultureInfo.InvariantCulture, $",treble=g={Math.Clamp(piece.Treble, -12, 12):0.##}:f=5000");
        return steps.ToString();
    }

    /// <summary>Cambia la velocidad sin cambiar el tono. Cada paso admite como mínimo la mitad.</summary>
    private static string Tempo(double speed)
    {
        if (Math.Abs(speed - 1) < 0.001) return "";
        var steps = new StringBuilder();
        for (; speed < 0.5; speed /= 0.5) steps.Append(",atempo=0.5");
        return steps.Append(CultureInfo.InvariantCulture, $",atempo={FFmpeg.Seconds(speed)}").ToString();
    }

    /// <summary>
    /// Multiplica el trozo por su curva de volumen. La curva entra como un audio más:
    /// así vale cualquier número de puntos. Devuelve cómo continuar el filtro.
    /// </summary>
    private static string ApplyEnvelope(
        AudioPiece piece, string file, List<string> args, StringBuilder filter, ref int inputs, string label)
    {
        if (piece.Envelope is not { Count: > 0 } points) return ",";

        // Medio segundo de más: la curva nunca debe acabar antes que el audio.
        var samples = new byte[(int)Math.Ceiling((piece.Duration + 0.5) * EnvelopeRate) * 2];
        var next = 0;
        for (var n = 0; n < samples.Length / 2; n++)
        {
            var time = n / (double)EnvelopeRate;
            while (next < points.Count && points[next].Time < time) next++;
            double gain;
            if (next == 0) gain = points[0].Gain;
            else if (next == points.Count) gain = points[^1].Gain;
            else
            {
                var (a, b) = (points[next - 1], points[next]);
                gain = b.Time <= a.Time ? b.Gain : a.Gain + (b.Gain - a.Gain) * (time - a.Time) / (b.Time - a.Time);
            }
            var value = (short)Math.Round(Math.Clamp(gain, 0, 1) * short.MaxValue);
            samples[n * 2] = (byte)value;
            samples[n * 2 + 1] = (byte)(value >> 8);
        }
        File.WriteAllBytes(file, samples);

        args.AddRange(["-f", "s16le", "-ar", $"{EnvelopeRate}", "-ch_layout", "mono", "-i", file]);
        filter.Append(CultureInfo.InvariantCulture,
            $",aformat=sample_fmts=fltp[s{label}];[{inputs++}:a:0]aresample={SampleRate},pan=stereo|c0=c0|c1=c0,aformat=sample_fmts=fltp[e{label}];[s{label}][e{label}]amultiply,");
        return "";
    }

    private static Task RunAsync(IReadOnlyList<AudioPiece> pieces, string script, string[] output, CancellationToken ct, string post = "")
    {
        List<string> args = [];
        var filter = new StringBuilder();
        var inputs = 0;
        for (var i = 0; i < pieces.Count; i++)
        {
            var piece = pieces[i];
            var duration = FFmpeg.Seconds(piece.Duration);
            if (piece.Channels == 0)
            {
                args.AddRange(["-f", "lavfi", "-t", FFmpeg.Seconds(piece.Duration + 0.2), "-i", $"anullsrc=r={SampleRate}:cl=stereo"]);
                filter.Append(CultureInfo.InvariantCulture, $"[{inputs++}:a:0]atrim=duration={duration}[a{i}];");
                continue;
            }

            var seek = Math.Max(0, piece.From - 0.2); // margen para que el decodificador arranque limpio
            args.AddRange(["-ss", FFmpeg.Seconds(seek), "-t", FFmpeg.Seconds(piece.From - seek + piece.Duration * piece.Speed + 0.2), "-vn", "-i", piece.Path]);
            // Un mono se copia a los dos canales sin perder volumen.
            var stereo = piece.Channels == 1 ? "pan=stereo|c0=c0|c1=c0" : "aformat=channel_layouts=stereo";
            var input = inputs++;
            filter.Append(CultureInfo.InvariantCulture,
                $"[{input}:a:0]aresample={SampleRate}:async=1:first_pts=0,{stereo},atrim=start={FFmpeg.Seconds(piece.From - seek)},asetpts=PTS-STARTPTS{Tempo(piece.Speed)},apad,atrim=duration={duration}");
            var source = ApplyEnvelope(piece, $"{script}.env{i}", args, filter, ref inputs, $"a{i}");
            filter.Append(CultureInfo.InvariantCulture, $"{source}volume={FFmpeg.Seconds(piece.Volume)}{Tone(piece)}{Balance(piece.Pan)}[a{i}];");
        }
        for (var i = 0; i < pieces.Count; i++) filter.Append(CultureInfo.InvariantCulture, $"[a{i}]");
        filter.Append(CultureInfo.InvariantCulture, $"concat=n={pieces.Count}:v=0:a=1");
        filter.Append(post.Length > 0 ? $"[all];[all]{post}[out]" : "[out]");

        // El filtro va en un archivo para no alargar la línea de órdenes.
        File.WriteAllText(script, filter.ToString());
        args.AddRange(["-/filter_complex", script, "-map", "[out]", .. output]);
        return FFmpeg.RunAsync(args, ct);
    }
}
