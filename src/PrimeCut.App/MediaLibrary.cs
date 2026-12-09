using System.Diagnostics;
using System.IO;
using System.Security.Cryptography;
using System.Text;
#if !PRIMECUT_MAC
using System.Windows.Media;
using System.Windows.Media.Imaging;
#endif
using PrimeCut.Engine;

namespace PrimeCut.App;

/// <summary>Lo que la interfaz sabe de un video importado.</summary>
public sealed class MediaItem
{
    public required string Id { get; init; }
    public required string Path { get; init; }
    public required MediaSummary Summary { get; init; }

    public string? PreviewUrl { get; set; }
    public long PreviewSize { get; set; }
    /// <summary>Avance del proxy mientras se prepara.</summary>
    public double? Preparing { get; set; }
    /// <summary>El visor lee una copia ligera, no el video a su tamaño.</summary>
    public bool Light { get; set; }
    /// <summary>El video a su tamaño, si la interfaz puede leerlo: de aquí salen los cuadros al exportar.</summary>
    public string? FullUrl { get; set; }
    public long FullSize { get; set; }
    /// <summary>Avance de la copia ligera que se hace por detrás, mientras se sigue viendo el original.</summary>
    public double? Proxying { get; set; }
    public string? PeaksUrl { get; set; }
    public string? ExportProblem { get; set; }
    /// <summary>Se sabe cuando termina el análisis; videos con la misma firma se pueden unir.</summary>
    public string? Signature { get; set; }
    public string? Error { get; set; }

    internal Task<MediaInfo>? Analysis { get; set; }
    internal bool Proxied { get; set; }
    /// <summary>La vista previa es una copia rápida (la imagen sin recodificar).</summary>
    internal bool Remuxed { get; set; }
    /// <summary>Carpeta de caché con lo ya preparado de este archivo.</summary>
    internal string Folder { get; init; } = "";
    /// <summary>La vista previa viene de otra sesión.</summary>
    internal bool Cached { get; set; }
    /// <summary>Lo que la persona pidió para este archivo; sin pedir nada, manda el ajuste.</summary>
    internal bool? WantsProxy { get; set; }
    /// <summary>El archivo que está leyendo el visor y el que se ofrece a su tamaño.</summary>
    internal string? Served { get; set; }
    internal string? ServedFull { get; set; }
    /// <summary>La copia ya enderezada de una foto: es la que se ve y se exporta.</summary>
    internal string? Prepared { get; set; }

    /// <summary>De dónde lee el motor al recodificar.</summary>
    public string RenderPath => Prepared ?? Path;

    public object ToMessage() => new
    {
        id = Id,
        name = System.IO.Path.GetFileName(Path),
        path = Path,
        size = new System.IO.FileInfo(Path) is { Exists: true } file ? file.Length : 0,
        videoStart = Summary.VideoStart,
        duration = Summary.Duration,
        width = Summary.Width,
        height = Summary.Height,
        codec = Summary.VideoCodec,
        fps = Summary.Fps,
        hdr = Summary.IsHdr,
        hasAudio = Summary.AudioCodec is not null,
        audioOnly = Summary.IsAudioOnly && !Summary.IsImage,
        image = Summary.IsImage,
        previewUrl = PreviewUrl,
        previewSize = PreviewSize,
        preparing = Preparing,
        light = Light,
        fullUrl = FullUrl,
        fullSize = FullSize,
        proxying = Proxying,
        peaksUrl = PeaksUrl,
        exportProblem = ExportProblem,
        signature = Signature,
        error = Error,
    };
}

/// <summary>
/// Videos importados y su trabajo de fondo (proxy, análisis para exportar, forma de onda).
/// Hace una tarea pesada a la vez: el PC tiene pocos núcleos y la edición va primero.
/// Todos los miembros se usan desde el hilo de la interfaz.
/// </summary>
public sealed class MediaLibrary : IDisposable
{
    private static readonly string CacheRoot = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Prime Cut Pro", "Cache");

    /// <summary>La carpeta de cache normal, para compartirla con otras cachés de la aplicación.</summary>
    public static string DefaultCacheRoot => CacheRoot;
    /// <summary>Al pasar de aquí se borra lo que lleva más tiempo sin usarse.</summary>
    private const long CacheLimit = 2L * 1024 * 1024 * 1024;
    /// <summary>Cambia si cambia la forma de preparar los archivos: lo viejo deja de valer.</summary>
    private const int CacheVersion = 2;

    private readonly Dictionary<string, MediaItem> items = [];
    private readonly string root;
    private readonly SemaphoreSlim queue = new(1);
    /// <summary>La forma de onda va aparte: no espera a que termine el análisis de la imagen.</summary>
    private readonly SemaphoreSlim waves = new(1);
    /// <summary>Cuántos archivos se abren a la vez.</summary>
    private readonly SemaphoreSlim slots = new(3);
    private readonly Dictionary<string, Task<MediaItem>> opening = new(StringComparer.OrdinalIgnoreCase);
    private readonly CancellationTokenSource closing = new();
    private readonly MediaServer server;

    public MediaLibrary(MediaServer server, string? cacheRoot = null)
    {
        this.server = server;
        root = cacheRoot ?? CacheRoot;
        Directory.CreateDirectory(root);
        Prune(root);
    }

    public event Action<MediaItem>? Changed;

    /// <summary>Por identificador o, si ya está importado, por su ruta.</summary>
    public MediaItem this[string id] => items.TryGetValue(id, out var item)
        ? item
        : items.Values.First(i => string.Equals(i.Path, Path.GetFullPath(id), StringComparison.OrdinalIgnoreCase));

    public async Task<MediaItem> ImportAsync(string path)
    {
        var full = Path.GetFullPath(path);
        if (items.Values.FirstOrDefault(i => string.Equals(i.Path, full, StringComparison.OrdinalIgnoreCase)) is { } known)
            return known;
        if (opening.TryGetValue(full, out var pending)) return await pending;

        var task = OpenAsync(full);
        opening[full] = task;
        try
        {
            return await task;
        }
        finally
        {
            opening.Remove(full);
        }
    }

    private async Task<MediaItem> OpenAsync(string full)
    {
        await slots.WaitAsync(closing.Token);
        try
        {
            return await ReadAsync(full);
        }
        finally
        {
            slots.Release();
        }
    }

    private async Task<MediaItem> ReadAsync(string full)
    {
        // Por lo que lleva dentro: un WebP o un AVIF con otro nombre sigue siendo una foto.
        var picture = await Task.Run(() => PictureFiles.Detect(full));
        if (picture != PictureFiles.Kind.None) return await ImportImageAsync(full, picture);

        var summary = await MediaTools.SummaryAsync(full);
        var item = new MediaItem { Id = $"m{items.Count + 1}", Path = full, Summary = summary, Folder = FolderFor(full) };
        items[item.Id] = item;

        item.WantsProxy = File.Exists(Path.Combine(item.Folder, "proxy.si")) ? true : File.Exists(Path.Combine(item.Folder, "proxy.no")) ? false : null;
        // Lo preparado en otra sesión se usa tal cual.
        if (File.Exists(PreviewFile(item))) item.Proxied = item.Cached = true;
        else if (!summary.PreviewDirectly) item.Preparing = 0;
        Choose(item);

        if (summary.AudioCodec is not null && File.Exists(PeaksFile(item))) item.PeaksUrl = server.Add(PeaksFile(item));

        _ = ProcessAsync(item);
        return item;
    }

    private const int ImageSide = 3840;

    /// <summary>Quién convierte un SVG (en base64) en los bytes de un PNG: la interfaz, que sabe dibujarlo.</summary>
    public Func<string, Task<byte[]>>? Rasterize { get; set; }

    /// <summary>Las fotos quedan derechas y sin tamaños desmesurados.</summary>
    private async Task<MediaItem> ImportImageAsync(string full, PictureFiles.Kind kind)
    {
        var folder = FolderFor(full);
        var prepared = new[] { "image.png", "image.jpg" }.Select(name => Path.Combine(folder, name)).FirstOrDefault(File.Exists)
            ?? kind switch
            {
                PictureFiles.Kind.Svg => await PrepareSvgAsync(full, folder),
                PictureFiles.Kind.Ffmpeg => await ConvertWithFfmpegAsync(full, folder),
                _ => await PrepareImageAsync(full, folder),
            };
        var (width, height) = await ImageSizeAsync(prepared);
        var item = new MediaItem
        {
            Id = $"m{items.Count + 1}",
            Path = full,
            Summary = MediaSummary.Image(width, height),
            Folder = folder,
            Prepared = prepared,
        };
        items[item.Id] = item;
        Serve(item, prepared);
        return item;
    }

    /// <summary>
    /// Una foto que ya sirve (derecha, de tamaño normal y sin perfil de color propio) se copia tal cual.
    /// Las demás se convierten: a JPEG si no tienen transparencia, que es diez veces más rápido que PNG.
    /// </summary>
    private static async Task<string> PrepareImageAsync(string source, string folder)
    {
#if PRIMECUT_MAC
        // En Mac no está el decodificador de Windows: FFmpeg lo convierte todo.
        return await ConvertWithFfmpegAsync(source, folder);
#else
        (string Name, Action<string> Write) plan;
        try
        {
            plan = await Task.Run(() => PlanImage(source));
        }
        catch (Exception e) when (e is NotSupportedException or FileFormatException or ArgumentException or System.Runtime.InteropServices.COMException)
        {
            // A Windows le falta el códec: FFmpeg lo intenta.
            return await ConvertWithFfmpegAsync(source, folder);
        }
        var (name, convert) = plan;
        var final = Path.Combine(folder, name);
        await WriteAsync(final, part => Task.Run(() => convert(part)));
        return final;
#endif
    }

    /// <summary>El ancho y el alto de una foto ya preparada (PNG o JPEG).</summary>
    private static async Task<(int Width, int Height)> ImageSizeAsync(string path)
    {
#if PRIMECUT_MAC
        var size = (await FFmpeg.ProbeAsync(["-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", path])).Trim().Split(',');
        return (int.Parse(size[0]), int.Parse(size[1]));
#else
        await using var stream = File.OpenRead(path);
        var frame = BitmapDecoder.Create(stream, BitmapCreateOptions.DelayCreation, BitmapCacheOption.None).Frames[0];
        return (frame.PixelWidth, frame.PixelHeight);
#endif
    }

    /// <summary>A PNG con FFmpeg. Un AVIF con huecos trae la transparencia como segunda imagen en grises.</summary>
    private static async Task<string> ConvertWithFfmpegAsync(string source, string folder)
    {
        var streams = (await FFmpeg.ProbeAsync(["-select_streams", "v", "-show_entries", "stream=width,height,pix_fmt", "-of", "csv=p=0", source]))
            .Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        var alpha = streams.Length >= 2 && streams[1].Contains("gray") && !streams[0].Contains("gray")
            && streams[0].Split(',').Take(2).SequenceEqual(streams[1].Split(',').Take(2));
        const string fit = "scale='min(3840,iw)':'min(3840,ih)':force_original_aspect_ratio=decrease";
        string[] filter = alpha ? ["-filter_complex", $"[0:v:0][0:v:1]alphamerge,{fit}"] : ["-vf", fit];
        var final = Path.Combine(folder, "image.png");
        await WriteAsync(final, part => FFmpeg.RunAsync(["-i", source, .. filter, "-frames:v", "1", "-update", "1", part]));
        return final;
    }

    private async Task<string> PrepareSvgAsync(string source, string folder)
    {
        if (Rasterize is null) throw new NotSupportedException("No se puede dibujar el SVG.");
        if (new FileInfo(source).Length > 8_000_000) throw new NotSupportedException("El SVG es demasiado grande.");
        var png = await Rasterize(Convert.ToBase64String(await File.ReadAllBytesAsync(source)));
        var final = Path.Combine(folder, "image.png");
        await WriteAsync(final, part => File.WriteAllBytesAsync(part, png));
        return final;
    }

#if !PRIMECUT_MAC
    private static (string Name, Action<string> Write) PlanImage(string source)
    {
        BitmapSource image;
        ushort orientation = 1;
        bool jpeg, png, profile, single;
        using (var stream = File.OpenRead(source))
        {
            var decoder = BitmapDecoder.Create(stream, BitmapCreateOptions.PreservePixelFormat, BitmapCacheOption.OnLoad);
            var frame = decoder.Frames[0];
            (jpeg, png, single) = (decoder is JpegBitmapDecoder, decoder is PngBitmapDecoder, decoder.Frames.Count == 1);
            try
            {
                profile = frame.ColorContexts is { Count: > 0 };
            }
            catch (Exception e) when (e is NotSupportedException or IOException or ArgumentException)
            {
                profile = true;
            }
            try
            {
                if ((frame.Metadata as BitmapMetadata)?.GetQuery("System.Photo.Orientation") is ushort value) orientation = value;
            }
            catch (NotSupportedException)
            {
                // El formato no guarda orientación.
            }
            image = frame;
        }

        // Las fotos de móvil vienen tumbadas y con la orientación anotada aparte.
        var (angle, mirror) = orientation switch
        {
            2 => (0, true), 3 => (180, false), 4 => (180, true), 5 => (90, true),
            6 => (90, false), 7 => (270, true), 8 => (270, false), _ => (0, false),
        };
        var colors = image.Format;
        var plain = colors == PixelFormats.Bgr24 || colors == PixelFormats.Bgr32 || colors == PixelFormats.Rgb24
            || colors == PixelFormats.Gray8 || colors == PixelFormats.Cmyk32;
        var scale = (double)ImageSide / Math.Max(image.PixelWidth, image.PixelHeight);

        // CMYK no vale tal cual: FFmpeg no lo lee igual que la vista previa.
        if (single && orientation == 1 && scale >= 1 && !profile && colors != PixelFormats.Cmyk32 && (png || (jpeg && plain)))
            return (png ? "image.png" : "image.jpg", output => File.Copy(source, output, overwrite: true));

        // Lo decodificado se puede usar desde otro hilo.
        image.Freeze();
        return (plain ? "image.jpg" : "image.png", output =>
        {
            var result = image;
            if (result.Format == PixelFormats.Cmyk32) result = new FormatConvertedBitmap(result, PixelFormats.Bgr24, null, 0);
            if (mirror) result = new TransformedBitmap(result, new ScaleTransform(-1, 1));
            if (angle != 0) result = new TransformedBitmap(result, new RotateTransform(angle));
            if (scale < 1) result = new TransformedBitmap(result, new ScaleTransform(scale, scale));

            BitmapEncoder encoder = plain ? new JpegBitmapEncoder { QualityLevel = 95 } : new PngBitmapEncoder();
            // Sin los datos del original: los de un WebP animado no los admite PNG.
            encoder.Frames.Add(BitmapFrame.Create(result, null, null, null));
            using var file = File.Create(output);
            encoder.Save(file);
        });
    }
#endif

    /// <summary>La interfaz no pudo decodificar el original: se prepara un proxy.</summary>
    public async Task RequestProxyAsync(string id)
    {
        var item = items[id];
        // Si lo que no se pudo leer es la copia ligera, se vuelve a lo de siempre.
        if (item.Served == LightFile(item))
        {
            TryDeleteFile(LightFile(item));
            item.WantsProxy = false;
            Choose(item);
            Changed?.Invoke(item);
            return;
        }
        // Una copia guardada que no se puede leer se vuelve a hacer.
        if (item.Cached) TryDeleteFile(PreviewFile(item));
        else if (item.Proxied && !item.Remuxed) return;
        item.Cached = item.Remuxed = false;
        item.PreviewUrl = item.Served = null;
        item.Preparing = 0;
        Changed?.Invoke(item);
        await QueuedAsync(item, () => BuildProxyAsync(item, remux: false));
    }

    /// <summary>Análisis cuadro a cuadro que necesita la exportación.</summary>
    public Task<MediaInfo> AnalyzeAsync(MediaItem item) => item.Analysis ??= Task.Run(async () =>
    {
        if (item.Summary.IsMp4) return await MediaProbe.ProbeAsync(item.Path, closing.Token);
        var copy = Path.Combine(item.Folder, "export.mov");
        if (!File.Exists(copy))
            await WriteAsync(copy, part => MediaTools.RemuxForExportAsync(item.Path, part, closing.Token));
        return await MediaProbe.ProbeAsync(copy, closing.Token);
    });

    private async Task ProcessAsync(MediaItem item)
    {
        var wave = WaveAsync(item);
        // Un audio se corta y se mezcla: no necesita análisis de imagen.
        if (!item.Summary.PreviewDirectly && !item.Cached)
            await QueuedAsync(item, () => BuildProxyAsync(item, item.Summary.CanRemux));

        if (item.Summary.IsAudioOnly)
        {
            // Nada que analizar.
        }
        else if (item.Summary.VideoCodec == "h264")
            await QueuedAsync(item, async () =>
            {
                var info = await AnalyzeAsync(item);
                item.ExportProblem = ExportPlanner.UnsupportedReason(info);
                item.Signature = ExportPlanner.Signature(info);
                Changed?.Invoke(item);
                // Con keyframes muy separados cada salto tarda segundos: mejor un proxy.
                if (!item.Proxied && MediaTools.LongestGop(info) > 10) await BuildProxyAsync(item, remux: false);
            });
        else
        {
            item.ExportProblem = $"Sin recodificar solo admite H.264 ({Path.GetFileName(item.Path)} es {item.Summary.VideoCodec}).";
            Changed?.Invoke(item);
        }

        await wave;
        await ApplyProxyAsync(item);
    }

    /// <summary>
    /// Cuándo se edita con copias ligeras (proxies): «auto» (videos de más de 1080p), «all» o «off».
    /// Las ventanas que trabajan solas no lo cambian: ven siempre el video a su tamaño.
    /// </summary>
    private string proxyMode = "off";

    public void SetProxyMode(string mode)
    {
        if (mode == proxyMode) return;
        proxyMode = mode;
        foreach (var item in items.Values.ToList()) _ = ApplyProxyAsync(item);
    }

    /// <summary>Poner o quitar la copia ligera de un archivo; se recuerda para la próxima vez.</summary>
    public void SetProxy(string id, bool on)
    {
        var item = items[id];
        item.WantsProxy = on;
        try
        {
            File.WriteAllText(Path.Combine(item.Folder, on ? "proxy.si" : "proxy.no"), "");
            TryDeleteFile(Path.Combine(item.Folder, on ? "proxy.no" : "proxy.si"));
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            // Sin poder anotarlo, vale para esta sesión.
        }
        _ = ApplyProxyAsync(item);
    }

    private bool Wants(MediaItem item) =>
        item.Summary is { IsImage: false, IsAudioOnly: false } s && Math.Min(s.Width, s.Height) > 540 && (item.WantsProxy ?? proxyMode switch
        {
            "all" => true,
            "auto" => Math.Max(s.Width, s.Height) > 1920 || Math.Min(s.Width, s.Height) > 1080,
            _ => false,
        });

    /// <summary>Hace la copia ligera por detrás, si hace falta, y pone al visor a leer lo que toque.</summary>
    private async Task ApplyProxyAsync(MediaItem item)
    {
        if (item.Summary.IsImage || item.Summary.IsAudioOnly) return;
        // Cuando lo de siempre ya es una copia reducida (HDR, ProRes…) no hace falta otra.
        if (Wants(item) && !File.Exists(LightFile(item)) && item.Proxying is null && !(item.Light && item.Served == PreviewFile(item)))
        {
            item.Proxying = 0;
            Changed?.Invoke(item);
            await QueuedAsync(item, () => WriteLightAsync(item));
            item.Proxying = null;
        }
        Choose(item);
        Changed?.Invoke(item);
    }

    private async Task WriteLightAsync(MediaItem item)
    {
        if (!Wants(item)) return;
        var progress = new Progress<double>(value =>
        {
            if (item.Proxying is not { } done || value - done < 0.02) return;
            item.Proxying = value;
            Changed?.Invoke(item);
        });
        try
        {
            await WriteAsync(LightFile(item), part => MediaTools.WriteProxyAsync(item.Path, part, item.Summary, false, progress, closing.Token));
        }
        catch (Exception e) when (e is FFmpegException or IOException or UnauthorizedAccessException)
        {
            // La copia ligera es una ayuda: sin ella (disco lleno, códec raro) se sigue con el original.
            item.WantsProxy = false;
        }
    }

    /// <summary>Qué copia lee el visor: la ligera si se quiere y ya está hecha; si no, la de siempre.</summary>
    private void Choose(MediaItem item)
    {
        if (item.Summary.IsImage) return;
        var preview = PreviewFile(item);
        var made = File.Exists(preview);
        var direct = item.Summary.PreviewDirectly;
        // Una copia rápida lleva la imagen sin recodificar; las demás vistas previas van reducidas.
        var reduced = made && !item.Summary.IsAudioOnly && (direct || !item.Summary.CanRemux || File.Exists(Path.Combine(item.Folder, "preview.light")));
        var chosen = Wants(item) && File.Exists(LightFile(item)) ? LightFile(item) : made ? preview : direct ? item.Path : null;
        if (chosen is null) return;
        var full = direct ? item.Path : made && !reduced ? preview : null;
        item.Light = chosen == LightFile(item) || (chosen == preview && reduced);
        if (chosen != item.Served)
        {
            item.Served = chosen;
            Serve(item, chosen);
        }
        item.Preparing = null;
        if (full != item.ServedFull)
        {
            item.ServedFull = full;
            item.FullUrl = full is null ? null : server.Add(full);
            item.FullSize = full is null ? 0 : new FileInfo(full).Length;
        }
    }

    private static string LightFile(MediaItem item) => Path.Combine(item.Folder, "light.mp4");

    private async Task WaveAsync(MediaItem item)
    {
        if (item.Summary.AudioCodec is null || item.PeaksUrl is not null) return;
        await QueuedAsync(item, async () =>
        {
            var output = PeaksFile(item);
            await Task.Run(() => WriteAsync(output, part => MediaTools.WritePeaksAsync(item.Path, part, closing.Token)));
            item.PeaksUrl = server.Add(output);
            Changed?.Invoke(item);
        }, waves);
    }

    private async Task BuildProxyAsync(MediaItem item, bool remux)
    {
        item.Proxied = true;
        item.Remuxed = remux;
        item.Preparing = 0;
        Changed?.Invoke(item);
        var output = PreviewFile(item);
        var reported = 0.0;
        // Progress<T> vuelve al hilo de la interfaz.
        var progress = new Progress<double>(value =>
        {
            // Los avisos que llegan después de terminar se ignoran.
            if (item.Preparing is null || value - reported < 0.02) return;
            reported = value;
            item.Preparing = value;
            Changed?.Invoke(item);
        });
        await WriteAsync(output, part => MediaTools.WriteProxyAsync(item.Path, part, item.Summary, remux, progress, closing.Token));
        var mark = Path.Combine(item.Folder, "preview.light");
        if (remux) TryDeleteFile(mark);
        else await File.WriteAllTextAsync(mark, "");
        // Mismo nombre, archivo nuevo: se sirve otra vez.
        item.Served = item.ServedFull = null;
        Choose(item);
        Changed?.Invoke(item);
    }

    private async Task QueuedAsync(MediaItem item, Func<Task> work, SemaphoreSlim? lane = null)
    {
        lane ??= queue;
        try
        {
            await lane.WaitAsync(closing.Token);
            try
            {
                await work();
            }
            finally
            {
                lane.Release();
            }
        }
        catch (OperationCanceledException)
        {
            // La aplicación se está cerrando.
        }
        catch (Exception e)
        {
            item.Error = e.Message;
            item.Preparing = null;
            Changed?.Invoke(item);
        }
    }

    private void Serve(MediaItem item, string path)
    {
        item.PreviewSize = new FileInfo(path).Length;
        item.PreviewUrl = server.Add(path);
        item.Preparing = null;
    }

    private static string PreviewFile(MediaItem item) =>
        Path.Combine(item.Folder, item.Summary.IsAudioOnly ? "preview.m4a" : "preview.mp4");

    private static string PeaksFile(MediaItem item) => Path.Combine(item.Folder, "peaks");

    /// <summary>La carpeta depende de la ruta, el tamaño y la fecha: si el archivo cambia, se prepara de nuevo.</summary>
    private string FolderFor(string path)
    {
        var file = new FileInfo(path);
        var identity = $"{CacheVersion}|{path.ToUpperInvariant()}|{file.Length}|{file.LastWriteTimeUtc.Ticks}";
        var folder = Path.Combine(root, Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(identity)))[..24]);
        Directory.CreateDirectory(folder);
        try
        {
            // Marca de último uso, para borrar primero lo más viejo.
            Directory.SetLastWriteTimeUtc(folder, DateTime.UtcNow);
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
        }
        return folder;
    }

    /// <summary>Se escribe en un temporal y se renombra al terminar: nunca queda uno a medias con el nombre bueno.</summary>
    private static async Task WriteAsync(string final, Func<string, Task> write)
    {
        var part = Path.Combine(
            Path.GetDirectoryName(final)!,
            $"{Path.GetFileNameWithoutExtension(final)}.{Environment.ProcessId}.part{Path.GetExtension(final)}");
        try
        {
            await write(part);
            try
            {
                File.Move(part, final, overwrite: true);
            }
            catch (IOException) when (File.Exists(final))
            {
                // Otra ventana ya lo dejó hecho y lo está usando.
            }
        }
        finally
        {
            TryDeleteFile(part);
        }
    }

    /// <summary>Quita restos de cierres inesperados y mantiene la caché dentro del límite.</summary>
    private static void Prune(string root)
    {
        try
        {
            var running = Process.GetProcesses().Select(p => p.Id).ToHashSet();
            var kept = new List<(DirectoryInfo Folder, long Size)>();
            foreach (var folder in new DirectoryInfo(root).GetDirectories())
            {
                // Las versiones anteriores guardaban una carpeta por proceso.
                if (int.TryParse(folder.Name, out var id))
                {
                    if (!running.Contains(id)) TryDelete(folder.FullName);
                    continue;
                }
                foreach (var part in folder.GetFiles("*.part*"))
                    if (part.LastWriteTimeUtc < DateTime.UtcNow.AddDays(-1)) TryDeleteFile(part.FullName);
                var size = folder.GetFiles().Sum(f => f.Exists ? f.Length : 0);
                if (size == 0) TryDelete(folder.FullName);
                else kept.Add((folder, size));
            }

            var total = kept.Sum(k => k.Size);
            foreach (var (folder, size) in kept.OrderBy(k => k.Folder.LastWriteTimeUtc))
            {
                if (total <= CacheLimit) break;
                TryDelete(folder.FullName);
                total -= size;
            }
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            // La caché nunca debe impedir abrir la aplicación.
        }
    }

    private static void TryDelete(string folder)
    {
        try
        {
            Directory.Delete(folder, recursive: true);
        }
        catch (IOException)
        {
            // Se reintentará en el próximo arranque.
        }
        catch (UnauthorizedAccessException)
        {
        }
    }

    private static void TryDeleteFile(string file)
    {
        try
        {
            File.Delete(file);
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
        }
    }

    public void Dispose() => closing.Cancel();
}
