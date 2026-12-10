using System.ComponentModel;
using System.IO;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Windows;
using System.Windows.Interop;
using PrimeCut.Engine;
using Microsoft.Web.WebView2.Core;
using Microsoft.Win32;

namespace PrimeCut.App;

/// <summary>Exportar el proyecto: congelar, invertir, capas, mezcla de audio y salida.</summary>
public partial class MainWindow
{
    private async Task<object> FreezeAsync(JsonElement request)
    {
        var item = library[request.GetProperty("media").GetString()!];
        var time = request.GetProperty("time").GetDouble() + item.Summary.VideoStart;
        var path = Generated(item.Path, "cuadro", ".png");
        await FFmpeg.RunAsync(["-ss", FFmpeg.Seconds(Math.Max(0, time - 0.0005)), "-i", item.Path, "-frames:v", "1", path]);
        return (await library.ImportAsync(path)).ToMessage();
    }

    private async Task<object> ReverseAsync(JsonElement request)
    {
        var item = library[request.GetProperty("media").GetString()!];
        var from = request.GetProperty("from").GetDouble();
        var duration = request.GetProperty("to").GetDouble() - from;
        var path = Generated(item.Path, "al revés", ".mp4");
        await Task.Run(() => MediaTools.ReverseAsync(
            item.Path, from + item.Summary.VideoStart, duration, item.Summary.AudioCodec is not null, path, closing.Token));
        return (await library.ImportAsync(path)).ToMessage();
    }

    /// <summary>Importa los videos de un proyecto y pide localizar los que se hayan movido.</summary>
    private async Task<object> ResolveAsync(JsonElement request)
    {
        var started = new List<Task<MediaItem>?>();
        foreach (var element in request.GetProperty("paths").EnumerateArray())
        {
            var path = element.GetString()!;
            if (!File.Exists(path) && !Selftest && !Headless)
            {
                var dialog = new OpenFileDialog
                {
                    Title = Idioma.T($"No se encuentra {Path.GetFileName(path)}. ¿Dónde está ahora?", $"{Path.GetFileName(path)} was not found. Where is it now?"),
                    Filter = VideoFilter,
                };
                path = dialog.ShowDialog(this) == true ? dialog.FileName : "";
            }
            started.Add(File.Exists(path) ? library.ImportAsync(path) : null);
        }
        var items = new List<MediaItem?>();
        foreach (var opening in started)
        {
            try
            {
                items.Add(opening is null ? null : await opening);
            }
            catch (Exception e) when (IsImportError(e))
            {
                items.Add(null);
            }
        }
        // El estado se lee al final: incluye lo que avanzó mientras se importaban los demás.
        return items.Select(item => item?.ToMessage()).ToList();
    }

    private async Task<object?> ExportAsync(JsonElement request)
    {
        if (export is not null) throw new InvalidOperationException("Ya hay una exportación en curso.");
        var folder = Directory.CreateTempSubdirectory("primecut-textos-").FullName;
        try
        {
            return await ExportAsync(request, Titles(request, folder), Tables(request, folder));
        }
        finally
        {
            Directory.Delete(folder, recursive: true);
            ClearFrames();
        }
    }

    /// <summary>
    /// La cola guardada de otra sesión nombra los archivos por su ruta: se vuelven a abrir.
    /// </summary>
    private async Task ImportPathsAsync(JsonElement node)
    {
        if (node.ValueKind == JsonValueKind.Array)
        {
            foreach (var child in node.EnumerateArray()) await ImportPathsAsync(child);
            return;
        }
        if (node.ValueKind != JsonValueKind.Object) return;
        foreach (var property in node.EnumerateObject())
        {
            if (property.Name != "media" || property.Value.ValueKind != JsonValueKind.String)
            {
                await ImportPathsAsync(property.Value);
                continue;
            }
            var path = property.Value.GetString()!;
            if (!Path.IsPathFullyQualified(path)) continue;
            if (!File.Exists(path)) throw new InvalidOperationException($"Falta el archivo {Path.GetFileName(path)}.");
            await library.ImportAsync(path);
        }
    }

    private async Task<object?> ExportAsync(JsonElement request, List<Drawing> titles, List<string> tables)
    {
        await ImportPathsAsync(request);
        var requested = Clips(request.GetProperty("clips"), titles, tables);
        if (requested.Count == 0) throw new InvalidOperationException("El timeline está vacío.");
        // Un hueco no tiene video: el nombre del archivo propuesto sale del primero que sí.
        var shown = requested
            .SelectMany(r => (r.Layers?.Select(l => l.Item) ?? [r.Item]).Concat([r.Mix?.A?.Item, r.Mix?.B?.Item]))
            // Las capas de efectos y los textos no vienen de ningún video.
            .OfType<MediaItem>()
            .ToList();
        if (export is not null) throw new InvalidOperationException("Ya hay una exportación en curso.");
        // Un montaje ya compuesto en la interfaz no nombra ningún archivo: solo sus cuadros.
        var firstPath = shown.FirstOrDefault()?.Path
            ?? (titles.Count > 0 ? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyVideos), "video.mp4") : null)
            ?? throw new InvalidOperationException("El timeline no tiene videos.");
        // Con pistas conectadas la imagen llega ya aplanada y el audio aparte.
        var mix = request.TryGetProperty("sound", out var sound) ? Mix(sound) : null;
        var used = shown
            .Concat(request.TryGetProperty("sound", out var s) ? Clips(s.GetProperty("extra")).Select(c => c.Item).OfType<MediaItem>() : []);

        var settings = request.GetProperty("settings");
        var mode = settings.GetProperty("mode").GetString();
        var format = mode == "full" ? settings.GetProperty("format").GetString()! : "mp4";
        var transparent = settings.TryGetProperty("transparent", out var seeThrough) && seeThrough.ValueKind == JsonValueKind.True;
        // Lo elegido al empezar; si no se preguntó (hay carpeta fija), se calcula ahora.
        var output = Selftest ? Path.GetFullPath($"{arguments[3]}.{format}") : pickedOutput ?? OutputFor(settings, format, firstPath);
        pickedOutput = null;
        if (output is null) return null;
        // Una secuencia de PNG es una carpeta: el archivo propuesto pasa a ser su nombre.
        if (format == "png") output = SequenceFolder(output);
        // Sin audio: una mezcla vacía.
        var audible = settings.GetProperty("audio").GetBoolean();
        var audioKilobits = settings.GetProperty("audioBitrate").GetInt32();
        if (!audible) mix = new AudioMix([], []);
        // El motor puede leer de una copia intermedia: se comprueba contra los originales.
        if (used.Any(item => string.Equals(item.Path, Path.GetFullPath(output), StringComparison.OrdinalIgnoreCase)))
            throw new InvalidOperationException("La salida no puede sobrescribir un original.");

        using var cancel = export = new CancellationTokenSource();
        askedToClose = false;
        var progress = new Progress<double>(value => Post(new { type = "progress", value }));
        try
        {
            if (mode == "full")
            {
                var clips = requested
                    .Select(r => new RenderClip(r.Item?.RenderPath ?? "", r.Item?.Summary, r.From, r.To, r.Volume, r.Speed)
                    {
                        Layers = r.Layers?.Select(Rendered).ToList(),
                        Mix = r.Mix is { } m
                            ? new RenderMix(m.Id, m.Duration, m.Offset, m.A is null ? null : Rendered(m.A), m.B is null ? null : Rendered(m.B))
                            {
                                MoveA = m.MoveA,
                                MoveB = m.MoveB,
                            }
                            : null,
                    })
                    .ToList();
                var hasCanvas = request.TryGetProperty("canvas", out var canvas) && canvas.ValueKind == JsonValueKind.Object;
                var render = new RenderSettings(
                    format,
                    settings.GetProperty("codec").GetString()!,
                    settings.GetProperty("width").GetInt32(),
                    settings.GetProperty("height").GetInt32(),
                    settings.GetProperty("fps").GetDouble(),
                    Enum.Parse<Quality>(settings.GetProperty("quality").GetString()!, ignoreCase: true),
                    settings.GetProperty("fill").GetBoolean(),
                    settings.GetProperty("videoBitrate").GetDouble(),
                    audioKilobits,
                    hasCanvas ? canvas.GetProperty("width").GetInt32() : 0,
                    hasCanvas ? canvas.GetProperty("height").GetInt32() : 0,
                    transparent,
                    settings.TryGetProperty("hdr", out var keepHdr) && keepHdr.ValueKind == JsonValueKind.True);
                var done = await Task.Run(() => Renderer.RenderAsync(clips, render, output, progress, cancel.Token, mix));
                if (format != "png") await AddChaptersAsync(request, output, cancel.Token);
                var detail = done.Encoder is null ? "solo audio" : $"{done.Width}×{done.Height} · {done.Encoder}";
                return new { name = Path.GetFileName(output), path = output, seconds = done.Elapsed.TotalSeconds, detail };
            }

            var timeline = new List<TimelineClip>();
            foreach (var (item, from, to, volume, _, speed, _, layers, _) in requested)
            {
                if (layers is not null || speed != 1 || item?.Summary.IsImage == true)
                    throw new InvalidOperationException("Con fotos, encuadres o cambios de velocidad hay que recodificar.");
                if (item is null) throw new InvalidOperationException("Con huecos hay que recodificar.");
                var media = await library.AnalyzeAsync(item).WaitAsync(cancel.Token);
                // La interfaz mide desde el primer cuadro; el motor, desde el inicio del archivo.
                var origin = media.Frames[0].Time;
                timeline.Add(new TimelineClip(media, from + origin, to + origin, volume));
            }
            var result = await Task.Run(() => Exporter.ExportAsync(
                timeline, mode == "instant" ? ExportMode.Instant : ExportMode.Smart, output, progress, cancel.Token, mix, audioKilobits));
            await AddChaptersAsync(request, output, cancel.Token);
            return new
            {
                name = Path.GetFileName(output),
                path = output,
                seconds = result.Elapsed.TotalSeconds,
                detail = $"{result.Plan.EncodedFrames} de {result.Plan.TotalFrames} cuadros recodificados",
            };
        }
        catch (OperationCanceledException)
        {
            Post(new { type = "notice", text = "Exportación cancelada." });
            return null;
        }
        finally
        {
            export = null;
            // La respuesta sale antes de cerrar.
            if (closeAfterExport) _ = Dispatcher.BeginInvoke(Close);
        }
    }

    private static async Task AddChaptersAsync(JsonElement request, string output, CancellationToken ct)
    {
        if (!request.TryGetProperty("chapters", out var list) || list.ValueKind != JsonValueKind.Array) return;
        var chapters = list.EnumerateArray()
            .Select(c => (c.GetProperty("at").GetDouble(), c.GetProperty("name").GetString() ?? ""))
            .ToList();
        if (chapters.Count > 0) await MediaTools.WriteChaptersAsync(output, chapters, ct);
    }

    /// <summary>Nombre y carpeta elegidos en la ventana de exportar. Nunca se sobrescribe: se numera.</summary>
    private string? OutputFor(JsonElement settings, string format, string source)
    {
        var folder = settings.GetProperty("folder").GetString();
        var name = settings.GetProperty("name").GetString() ?? "";
        name = string.Concat(name.Split(Path.GetInvalidFileNameChars())).Trim().TrimEnd('.');
        if (string.IsNullOrEmpty(folder) || !Directory.Exists(folder) || name.Length == 0) return AskOutput(source, format);

        var path = Path.Combine(folder, $"{name}.{format}");
        for (var n = 1; File.Exists(path); n++) path = Path.Combine(folder, $"{name} ({n}).{format}");
        return path;
    }

    /// <summary>La carpeta de una secuencia de PNG: el nombre propuesto sin extensión y, si ya existe, numerado.</summary>
    private static string SequenceFolder(string output)
    {
        var folder = Path.Combine(Path.GetDirectoryName(Path.GetFullPath(output))!, Path.GetFileNameWithoutExtension(output));
        for (var n = 1; Directory.Exists(folder); n++) folder = Path.Combine(Path.GetDirectoryName(Path.GetFullPath(output))!, $"{Path.GetFileNameWithoutExtension(output)} ({n})");
        Directory.CreateDirectory(folder);
        return folder;
    }

    private static RenderLayer Rendered(RequestedLayer l) =>
        new(l.Path, l.Summary, l.From, l.Speed, l.Box, l.Color)
        {
            Grade = l.Grade, Effects = l.Effects, Lead = l.Lead, Rate = l.Rate,
            Blend = l.Blend, UnderFirst = l.UnderFirst, Opacity = l.Opacity, Ramp = l.Ramp, Lut = l.Lut, Motion = l.Motion, Move = l.Move, Adjust = l.Adjust, Boxes = l.Boxes, BoxSamples = l.BoxSamples, Key = l.Key, Matte = l.Matte, Mask = l.Mask, Corners = l.Corners,
            Backdrop = l.Backdrop is { } behind ? Rendered(behind) : null, Frost = l.Frost, ClearGlass = l.ClearGlass,
        };

    private sealed record RequestedMix(string Id, double Duration, double Offset, RequestedLayer? A, RequestedLayer? B)
    {
        public Animate.Track? MoveA { get; init; }
        public Animate.Track? MoveB { get; init; }
    }

    private sealed record Requested(
        MediaItem? Item, double From, double To, double Volume, double At, double Speed,
        List<EnvelopePoint>? Envelope, List<RequestedLayer>? Layers, RequestedMix? Mix)
    {
        /// <summary>Balance del sonido de -1 (izquierda) a 1 (derecha).</summary>
        public double Pan { get; init; }

        /// <summary>Balance que cambia: segundos desde el inicio del trozo y balance.</summary>
        public List<EnvelopePoint>? Pans { get; init; }

        /// <summary>Graves y agudos de la pista (mezclador), en dB.</summary>
        public double Bass { get; init; }

        public double Treble { get; init; }
        public string Speaker { get; init; } = "";
    }

    private sealed record RequestedLayer(
        MediaItem? Item, string Path, MediaSummary Summary, double From, double Speed, LayerBox Box, List<double>? Color = null)
    {
        public float[]? Boxes { get; init; }
        public int BoxSamples { get; init; } = 1;

        public ChromaKey? Key { get; init; }

        /// <summary>Quitar el fondo: el recorte de la persona (ver Matting).</summary>
        public LayerMatte? Matte { get; init; }

        public RequestedLayer? Backdrop { get; init; }

        public double Frost { get; init; }

        /// <summary>El cristal solo desenfoca, sin avivar ni aclarar lo de detrás.</summary>
        public bool ClearGlass { get; init; }

        public string? Mask { get; init; }

        public double[]? Corners { get; init; }

        public List<double>? Grade { get; init; }
        public List<LayerEffect>? Effects { get; init; }
        public double Lead { get; init; }
        public List<(double Source, double Time)>? Ramp { get; init; }
        public string? Lut { get; init; }
        public Animate.Track? Motion { get; init; }
        public Animate.Track? Move { get; init; }
        public bool Adjust { get; init; }
        public string? Blend { get; init; }
        public bool UnderFirst { get; init; }
        public double Opacity { get; init; } = 1;
        /// <summary>Cuadros por segundo de un texto animado; 0 = imagen o video normal.</summary>
        public double Rate { get; init; }
    }

    /// <summary>Un identificador vacío es un hueco del timeline.</summary>
    /// <summary>Escribe las tablas de color de la exportación como archivos .cube.</summary>
    private static List<string> Tables(JsonElement request, string folder)
    {
        var paths = new List<string>();
        if (!request.TryGetProperty("luts", out var list) || list.ValueKind != JsonValueKind.Array) return paths;
        foreach (var element in list.EnumerateArray())
        {
            var bytes = Convert.FromBase64String(element.GetString()!);
            var size = (int)Math.Round(Math.Cbrt(bytes.Length / 3.0));
            if (size < 2 || size * size * size * 3 != bytes.Length) throw new InvalidOperationException("Tabla de color no válida.");
            var text = new System.Text.StringBuilder($"LUT_3D_SIZE {size}\n");
            for (var i = 0; i < bytes.Length; i += 3)
                text.Append(System.Globalization.CultureInfo.InvariantCulture, $"{bytes[i] / 255.0:0.######} {bytes[i + 1] / 255.0:0.######} {bytes[i + 2] / 255.0:0.######}\n");
            var path = Path.Combine(folder, $"color{paths.Count}.cube");
            File.WriteAllText(path, text.ToString());
            paths.Add(path);
        }
        return paths;
    }

    /// <summary>La máscara de una capa, en un archivo temporal con nombre según su contenido.</summary>
    private static string? MaskFile(JsonElement layer)
    {
        if (!layer.TryGetProperty("mask", out var data) || data.ValueKind != JsonValueKind.String) return null;
        var bytes = Convert.FromBase64String(data.GetString()!);
        if (bytes.Length < 8 || bytes[1] != 'P' || bytes[2] != 'N' || bytes[3] != 'G') throw new InvalidOperationException("Máscara no válida.");
        var folder = Path.Combine(Path.GetTempPath(), "PrimeCutPro-mascaras");
        Directory.CreateDirectory(folder);
        var path = Path.Combine(folder, Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(bytes))[..24] + ".png");
        if (!File.Exists(path)) File.WriteAllBytes(path, bytes);
        return path;
    }

    private static double[]? Corners(JsonElement layer)
    {
        if (!layer.TryGetProperty("corners", out var list) || list.ValueKind != JsonValueKind.Array) return null;
        var values = list.EnumerateArray().Select(v => Math.Clamp(v.GetDouble(), -0.45, 0.45)).ToArray();
        return values.Length == 8 ? values : null;
    }

    /// <summary>Los números de los efectos animados, que viajan como bytes en base64.</summary>
    private static Animate.Track? Motion(JsonElement layer, string name = "motion")
    {
        if (!layer.TryGetProperty(name, out var motion) || motion.ValueKind != JsonValueKind.Object) return null;
        var bytes = Convert.FromBase64String(motion.GetProperty("data").GetString()!);
        var effects = motion.GetProperty("effects").GetInt32();
        var samples = motion.TryGetProperty("samples", out var many) ? many.GetInt32() : 1;
        if (effects < 1 || samples is < 1 or > 16 || bytes.Length == 0 || bytes.Length % (effects * samples * Animate.Count * 4) != 0)
            throw new InvalidOperationException("Efecto animado no válido.");
        var values = new float[bytes.Length / 4];
        Buffer.BlockCopy(bytes, 0, values, 0, bytes.Length);
        return new Animate.Track(values, effects, samples);
    }

    private List<Requested> Clips(JsonElement list, List<Drawing>? titles = null, List<string>? tables = null)
    {
        static double Number(JsonElement e, string name, double usual) =>
            e.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.Number ? value.GetDouble() : usual;

        static bool Array(JsonElement e, string name, out JsonElement value) =>
            e.TryGetProperty(name, out value) && value.ValueKind == JsonValueKind.Array;

        RequestedLayer Layer(JsonElement l)
        {
            var b = l.GetProperty("box").EnumerateArray().Select(v => v.GetDouble()).ToArray();
            var box = new LayerBox(b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], b[8]);
            if (l.TryGetProperty("adjust", out var flag) && flag.GetBoolean())
                // No trae imagen: se toma la de debajo al montar.
                // Con claves de opacidad trae su opacidad de cada cuadro (siempre a cuadro completo).
                return Mixed(Extras(new RequestedLayer(null, "", MediaSummary.Image(2, 2), 0, 1, box) { Adjust = true, Boxes = Boxes(l) }));

            // Lo que puede llevar tanto un video como una capa de efectos.
            RequestedLayer Extras(RequestedLayer layer) => layer with
            {
                Color = Array(l, "color", out var tone) ? tone.EnumerateArray().Select(v => v.GetDouble()).ToList() : null,
                Grade = Array(l, "grade", out var matrix) ? matrix.EnumerateArray().Select(v => v.GetDouble()).ToList() : null,
                Lut = l.TryGetProperty("lut", out var table) ? tables![table.GetInt32()] : null,
                Effects = Array(l, "effects", out var list)
                    ? list.EnumerateArray().Select(e => Effect(e)).ToList()
                    : null,
                Motion = Motion(l),
                Move = Motion(l, "move"),
            };
            if (l.TryGetProperty("title", out var number) && number.ValueKind == JsonValueKind.String)
            {
                var drawing = titles![int.Parse(number.GetString()!)];
                var shown = new RequestedLayer(null, drawing.Path, drawing.Summary, 0, 1, box) { Rate = drawing.Rate, Move = Motion(l, "move"), Boxes = Boxes(l), BoxSamples = BoxSamples(l), Mask = MaskFile(l), Corners = Corners(l) };
                // Cristal: su silueta es otro dibujo, colocado y animado igual.
                if (l.TryGetProperty("glass", out var stencil) && stencil.ValueKind == JsonValueKind.String)
                {
                    var shape = titles![int.Parse(stencil.GetString()!)];
                    shown = shown with
                    {
                        Backdrop = new RequestedLayer(null, shape.Path, shape.Summary, 0, 1, box) { Rate = shape.Rate, Move = Motion(l, "move"), Boxes = Boxes(l), BoxSamples = BoxSamples(l) },
                        Frost = Math.Clamp(Number(l, "frost", 0), 0, 0.1),
                        ClearGlass = l.TryGetProperty("clearGlass", out var clear) && clear.ValueKind == JsonValueKind.True,
                    };
                }
                return Mixed(shown);
            }
            var item = library[l.GetProperty("media").GetString()!];
            var color = Array(l, "color", out var values) ? values.EnumerateArray().Select(v => v.GetDouble()).ToList() : null;
            return Mixed(new RequestedLayer(item, item.RenderPath, item.Summary, l.GetProperty("from").GetDouble(), Number(l, "speed", 1), box, color)
            {
                Grade = Array(l, "grade", out var grade) ? grade.EnumerateArray().Select(v => v.GetDouble()).ToList() : null,
                Effects = Array(l, "effects", out var effects)
                    ? effects.EnumerateArray().Select(e => Effect(e)).ToList()
                    : null,
                Lead = Number(l, "lead", 0),
                Boxes = Boxes(l),
                BoxSamples = BoxSamples(l),
                Key = Key(l),
                Matte = Matte(l),
                Mask = MaskFile(l),
                Corners = Corners(l),
                Lut = l.TryGetProperty("lut", out var cube) ? tables![cube.GetInt32()] : null,
                Motion = Motion(l),
                Move = Motion(l, "move"),
                Ramp = Array(l, "ramp", out var ramp)
                    ? ramp.EnumerateArray().Select(p => (p[0].GetDouble(), p[1].GetDouble())).ToList()
                    : null,
            });

            static ChromaKey? Key(JsonElement l)
            {
                if (!l.TryGetProperty("key", out var k) || k.ValueKind != JsonValueKind.Object) return null;
                return new ChromaKey(k.GetProperty("u").GetInt32(), k.GetProperty("v").GetInt32(), k.GetProperty("similarity").GetDouble(),
                    k.GetProperty("blend").GetDouble(), k.GetProperty("spill").GetDouble(), k.GetProperty("blue").GetBoolean());
            }

            LayerMatte? Matte(JsonElement l)
            {
                if (!l.TryGetProperty("matte", out var k) || k.ValueKind != JsonValueKind.Object) return null;
                // El recorte es otro video (o foto) de la biblioteca, con los mismos cuadros que el original.
                var cut = library[k.GetProperty("media").GetString()!];
                return new LayerMatte(cut.RenderPath, cut.Summary, Math.Clamp(Number(k, "sigma", 0), 0, 0.1),
                    Math.Clamp(Number(k, "low", 0), 0, 1), Math.Clamp(Number(k, "high", 1), 0, 1), Math.Clamp(Number(k, "halo", 0), 0, 1));
            }

            static int BoxSamples(JsonElement l) => Math.Clamp((int)Number(l, "boxSamples", 1), 1, 16);

            static float[]? Boxes(JsonElement l)
            {
                if (!l.TryGetProperty("boxes", out var data) || data.ValueKind != JsonValueKind.String) return null;
                var bytes = Convert.FromBase64String(data.GetString()!);
                if (bytes.Length == 0 || bytes.Length % 24 != 0) throw new InvalidOperationException("Fotogramas clave no válidos.");
                var values = new float[bytes.Length / 4];
                Buffer.BlockCopy(bytes, 0, values, 0, bytes.Length);
                return values;
            }

            RequestedLayer Mixed(RequestedLayer layer) => layer with
            {
                Blend = l.TryGetProperty("blend", out var blend) ? blend.GetString() : null,
                UnderFirst = l.TryGetProperty("underFirst", out var first) && first.GetBoolean(),
                Opacity = Number(l, "opacity", 1),
            };
        }

        RequestedMix? Blend(JsonElement c)
        {
            if (!c.TryGetProperty("mix", out var m) || m.ValueKind != JsonValueKind.Object) return null;
            RequestedLayer? Side(string name) =>
                m.TryGetProperty(name, out var l) && l.ValueKind == JsonValueKind.Object ? Layer(l) : null;
            return new RequestedMix(
                m.GetProperty("id").GetString()!, m.GetProperty("duration").GetDouble(), m.GetProperty("offset").GetDouble(),
                Side("a"), Side("b"))
            {
                MoveA = Motion(m, "moveA"),
                MoveB = Motion(m, "moveB"),
            };
        }

        return list.EnumerateArray()
            .Select(c => new Requested(
                c.GetProperty("media").GetString() is { Length: > 0 } id ? library[id] : null,
                c.GetProperty("from").GetDouble(),
                c.GetProperty("to").GetDouble(),
                c.GetProperty("volume").GetDouble(),
                Number(c, "at", 0),
                Number(c, "speed", 1),
                Array(c, "envelope", out var envelope)
                    ? envelope.EnumerateArray().Select(p => new EnvelopePoint(p[0].GetDouble(), p[1].GetDouble())).ToList()
                    : null,
                Array(c, "layers", out var layers) ? layers.EnumerateArray().Select(Layer).ToList() : null,
                Blend(c))
            {
                Pan = Number(c, "pan", 0),
                Pans = Array(c, "pans", out var pans)
                    ? pans.EnumerateArray().Select(p => new EnvelopePoint(p[0].GetDouble(), p[1].GetDouble())).ToList()
                    : null,
                Bass = Number(c, "bass", 0),
                Treble = Number(c, "treble", 0),
                Speaker = c.TryGetProperty("speaker", out var speaker) && speaker.ValueKind == JsonValueKind.String ? speaker.GetString()! : "",
            })
            .ToList();
    }

    private AudioMix Mix(JsonElement sound)
    {
        AudioPiece Piece(Requested c) => new(
            c.Item?.Path ?? "", c.From + (c.Item?.Summary.VideoStart ?? 0), (c.To - c.From) / c.Speed,
            c.Item?.Summary.AudioChannels ?? 0, c.Volume, c.Envelope, c.Speed, c.Pan, c.Bass, c.Treble, c.Speaker, c.Pans);

        return new AudioMix(
            Clips(sound.GetProperty("main")).Select(Piece).ToList(),
            Clips(sound.GetProperty("extra"))
                .Where(c => c.Item?.Summary.AudioChannels > 0)
                .Select(c => new AudioOverlay(Piece(c), c.At))
                .ToList(),
            // Volumen del proyecto y sonoridad objetivo: opcionales, un proyecto o un agente de antes no los manda.
            sound.TryGetProperty("master", out var master) && master.ValueKind == JsonValueKind.Number ? master.GetDouble() : 1,
            sound.TryGetProperty("loudness", out var lufs) && lufs.ValueKind == JsonValueKind.Number ? lufs.GetDouble() : null,
            sound.TryGetProperty("surround", out var surround) && surround.ValueKind == JsonValueKind.True);
    }

    private string? pickedOutput;

    /// <summary>
    /// Se pregunta dónde guardar antes de preparar nada, que puede tardar. Con carpeta fija
    /// no hace falta. Devuelve false si se cancela.
    /// </summary>
    private bool PickOutput(JsonElement request)
    {
        pickedOutput = null;
        lastExport = null;
        if (Selftest) return true;
        var settings = request.GetProperty("settings");
        var folder = settings.GetProperty("folder").GetString();
        var name = string.Concat((settings.GetProperty("name").GetString() ?? "").Split(Path.GetInvalidFileNameChars())).Trim().TrimEnd('.');
        if (!string.IsNullOrEmpty(folder) && Directory.Exists(folder) && name.Length > 0) return true;
        if (Headless) throw new InvalidOperationException("Falta una carpeta que exista y un nombre para el archivo.");

        var format = settings.GetProperty("mode").GetString() == "full" ? settings.GetProperty("format").GetString()! : "mp4";
        // El primer archivo del montaje propone la carpeta; un trabajo de la cola lo nombra por su ruta.
        var media = request.GetProperty("media").GetString() ?? "";
        string source;
        try
        {
            source = File.Exists(media) ? media : library[media].Path;
        }
        catch (Exception e) when (e is KeyNotFoundException or InvalidOperationException or ArgumentException)
        {
            source = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyVideos), "video.mp4");
        }
        // La base negra de los gráficos vive en una carpeta interna: ahí no se proponen videos.
        if (source.Contains($"{Path.DirectorySeparatorChar}Generados{Path.DirectorySeparatorChar}", StringComparison.OrdinalIgnoreCase))
            source = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyVideos), "video.mp4");
        pickedOutput = AskOutput(source, format, name);
        return pickedOutput is not null;
    }

    private string? AskOutput(string source, string format, string? name = null)
    {
        if (Headless) throw new InvalidOperationException("Falta una carpeta que exista y un nombre para el archivo.");
        var dialog = new SaveFileDialog
        {
            Filter = $"{Idioma.T("Archivo", "File")} {format.ToUpperInvariant()}|*.{format}",
            DefaultExt = format,
            FileName = string.IsNullOrEmpty(name) ? $"{Path.GetFileNameWithoutExtension(source)} - editado.{format}" : $"{name}.{format}",
            InitialDirectory = Path.GetDirectoryName(source),
        };
        return dialog.ShowDialog(this) == true ? dialog.FileName : null;
    }

    private async Task<string> SnapshotAsync(JsonElement request)
    {
        var item = library[request.GetProperty("media").GetString()!];
        var time = request.GetProperty("time").GetDouble() + item.Summary.VideoStart;
        string path;
        if (Selftest) path = Path.GetFullPath(arguments[3] + ".png");
        else
        {
            var folder = Path.GetDirectoryName(item.Path)!;
            var name = $"{Path.GetFileNameWithoutExtension(item.Path)} - fotograma";
            path = Path.Combine(folder, name + ".png");
            for (var n = 1; File.Exists(path); n++) path = Path.Combine(folder, $"{name} ({n}).png");
        }
        // Medio milisegundo antes: el redondeo no salta al cuadro siguiente.
        await FFmpeg.RunAsync(["-ss", FFmpeg.Seconds(Math.Max(0, time - 0.0005)), "-i", item.Path, "-frames:v", "1", path]);
        return path;
    }

    private bool askedToClose;
    /// <summary>Hay un proyecto abierto: la interfaz guarda o pregunta antes de cerrar.</summary>
    private bool guardClose;
}
