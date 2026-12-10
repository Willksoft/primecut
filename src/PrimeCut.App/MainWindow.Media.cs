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

/// <summary>Sonoridad, ruido, estabilizar, recorte de fondo, voz y otras tareas sobre medios.</summary>
public partial class MainWindow
{
    private async Task<object> LoudnessAsync(JsonElement request)
    {
        var item = library[request.GetProperty("media").GetString()!];
        var from = request.GetProperty("from").GetDouble();
        var duration = request.GetProperty("to").GetDouble() - from;
        var (loudness, peak) = await Task.Run(() => MediaTools.LoudnessAsync(item.Path, from + item.Summary.VideoStart, duration, closing.Token));
        return new { loudness, peak };
    }

    private async Task<object> ScenesAsync(JsonElement request)
    {
        var item = library[request.GetProperty("media").GetString()!];
        var from = request.GetProperty("from").GetDouble();
        var duration = request.GetProperty("to").GetDouble() - from;
        var sensitivity = request.GetProperty("sensitivity").GetDouble();
        var cuts = await Task.Run(() => MediaTools.ScenesAsync(item.RenderPath, from + item.Summary.VideoStart, duration, sensitivity, closing.Token));
        return cuts;
    }

    private async Task<object> DenoiseAsync(JsonElement request)
    {
        var item = library[request.GetProperty("media").GetString()!];
        var video = !item.Summary.IsAudioOnly;
        var extension = !video ? ".m4a" : item.Summary.IsMp4 ? Path.GetExtension(item.Path).ToLowerInvariant() : ".mkv";
        var path = Generated(item.Path, "sin ruido", extension);
        await Task.Run(() => MediaTools.DenoiseAsync(item.Path, path, video, closing.Token));
        return (await library.ImportAsync(path)).ToMessage();
    }

    private async Task<object> SteadyAsync(JsonElement request)
    {
        var item = library[request.GetProperty("media").GetString()!];
        var smoothing = (int)request.GetProperty("smoothing").GetDouble();
        var shutter = request.GetProperty("shutter").GetDouble();
        var path = Generated(item.Path, "estable", item.Summary.IsMp4 ? ".mp4" : ".mkv");
        await Task.Run(() => MediaTools.SteadyAsync(item.RenderPath, item.Summary, smoothing, shutter, path, closing.Token));
        return (await library.ImportAsync(path)).ToMessage();
    }

    /// <summary>Ruido, parpadeo, lente y vista de 360 (ver VideoClean): una copia del video ya arreglada.</summary>
    private async Task<object> CleanAsync(JsonElement request)
    {
        var item = library[request.GetProperty("media").GetString()!];
        var settings = request.GetProperty("settings");
        double Number(JsonElement from, string name, double usual = 0) =>
            from.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.Number ? value.GetDouble() : usual;
        bool Flag(JsonElement from, string name) => from.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.True;
        int Side(JsonElement from, string name, int usual) => Math.Clamp((int)Number(from, name, usual), 64, 4096) / 2 * 2;
        SphereView? sphere = null;
        if (settings.TryGetProperty("sphere", out var s) && s.ValueKind == JsonValueKind.Object)
            sphere = new SphereView(Number(s, "yaw"), Number(s, "pitch"), Number(s, "fov", 95), Flag(s, "planet"),
                s.TryGetProperty("yawTo", out var to) && to.ValueKind == JsonValueKind.Number ? to.GetDouble() : null,
                Number(s, "from"), Number(s, "to", item.Summary.Duration), Side(s, "width", 1920), Side(s, "height", 1080));
        var options = new CleanOptions(Number(settings, "noise"), Flag(settings, "flicker"), Number(settings, "lens"), sphere);
        var path = Generated(item.Path, sphere is null ? "arreglado" : "vista 360", item.Summary.IsMp4 ? ".mp4" : ".mkv");
        await Task.Run(() => VideoClean.RunAsync(item.RenderPath, item.Summary, options, path, closing.Token));
        return (await library.ImportAsync(path)).ToMessage();
    }

    private async Task<object> FluidAsync(JsonElement request)
    {
        var item = library[request.GetProperty("media").GetString()!];
        var from = Math.Max(0, request.GetProperty("from").GetDouble());
        var to = request.GetProperty("to").GetDouble();
        var fps = Math.Clamp((int)request.GetProperty("fps").GetDouble(), 12, 240);
        var blend = request.GetProperty("blend").GetBoolean();
        var path = Generated(item.Path, "fluido", ".mp4");
        await Task.Run(() => MediaTools.FluidAsync(item.RenderPath, item.Summary, from, to, fps, blend, path, closing.Token));
        return (await library.ImportAsync(path)).ToMessage();
    }

    private CancellationTokenSource? cutoutRun;

    /// <summary>
    /// Quitar el fondo de una persona: analiza el video una vez y deja el recorte (un video en gris) en «Generados»,
    /// con un nombre que depende del original y del método: si ya está hecho, se reutiliza.
    /// </summary>
    private async Task<object> CutoutAsync(JsonElement request)
    {
        var id = request.GetProperty("media").GetString()!;
        var item = library[id];
        if (!Matting.Available) throw new InvalidOperationException("Falta el modelo de recorte (carpeta models, modnet.onnx): vuelve a instalar la aplicación.");
        var detail = request.TryGetProperty("detail", out var d) && d.ValueKind == JsonValueKind.Number ? Math.Clamp(d.GetInt32(), 192, 640) : 352;
        var source = item.Summary.IsImage ? item.RenderPath : item.Path;
        var info = new FileInfo(item.Path);
        var stamp = $"{item.Path.ToLowerInvariant()}|{info.Length}|{info.LastWriteTimeUtc.Ticks}|{Matting.Version}|{detail}";
        var tag = Convert.ToHexString(System.Security.Cryptography.SHA1.HashData(System.Text.Encoding.UTF8.GetBytes(stamp)))[..10].ToLowerInvariant();
        var extension = item.Summary.IsImage ? ".png" : ".mp4";
        var folder = Path.GetDirectoryName(Generated(item.Path, "fondo", extension))!;
        var path = Path.Combine(folder, $"{Path.GetFileNameWithoutExtension(item.Path)} - fondo {tag}{extension}");
        var seconds = 0.0;
        var cached = File.Exists(path) && new FileInfo(path).Length > 0;
        if (!cached)
        {
            using var run = CancellationTokenSource.CreateLinkedTokenSource(closing.Token);
            cutoutRun = run;
            var progress = new Progress<double>(value => Post(new { type = "work", key = id, value }));
            try
            {
                var made = await Task.Run(() => Matting.RunAsync(source, item.Summary, path, new MatteOptions(detail), progress, run.Token));
                seconds = made.Elapsed.TotalSeconds;
            }
            finally
            {
                cutoutRun = null;
            }
        }
        var matte = await library.ImportAsync(path);
        return new { matte = matte.ToMessage(), cached, seconds, version = Matting.Version };
    }

    private async Task<object> TrackAsync(JsonElement request)
    {
        var item = library[request.GetProperty("media").GetString()!];
        double Number(string name) => request.GetProperty(name).GetDouble();
        var (from, to, x, y, w, h) = (Number("from"), Number("to"), Number("x"), Number("y"), Number("width"), Number("height"));
        var points = await Task.Run(() => VideoAnalysis.TrackAsync(item.RenderPath, item.Summary, from, to, x, y, w, h, closing.Token));
        return points.Select(p => new[] { p.At, p.X, p.Y, p.Score, p.Size }).ToList();
    }

    private async Task<object> PlaneAsync(JsonElement request)
    {
        var item = library[request.GetProperty("media").GetString()!];
        var (from, to) = (request.GetProperty("from").GetDouble(), request.GetProperty("to").GetDouble());
        var corners = request.GetProperty("corners").EnumerateArray().Select(v => v.GetDouble()).ToArray();
        var found = await Task.Run(() => PlaneTracker.TrackAsync(item.RenderPath, item.Summary, from, to, corners, closing.Token));
        return found.Select(p => new object[] { p.At, p.Corners, p.Score }).ToList();
    }

    private async Task<object> SubjectAsync(JsonElement request)
    {
        var item = library[request.GetProperty("media").GetString()!];
        double Number(string name) => request.GetProperty(name).GetDouble();
        var (from, to, window) = (Number("from"), Number("to"), Number("window"));
        var points = await Task.Run(() => VideoAnalysis.SubjectAsync(item.RenderPath, item.Summary, from, to, window, closing.Token));
        return points.Select(p => new[] { p.At, p.X, p.Y, p.Score }).ToList();
    }

    private async Task<object> SoundFxAsync(JsonElement request)
    {
        var item = library[request.GetProperty("media").GetString()!];
        var video = !item.Summary.IsAudioOnly;
        var extension = !video ? ".m4a" : item.Summary.IsMp4 ? Path.GetExtension(item.Path).ToLowerInvariant() : ".mkv";
        var path = Generated(item.Path, "sonido", extension);
        double Number(string name) => request.GetProperty(name).GetDouble();
        var (voice, bass, mid, treble, compress) = (request.GetProperty("voice").GetString()!, Number("bass"), Number("mid"), Number("treble"), Number("compress"));
        // Compuerta y siseos son opcionales: un proyecto o un agente de antes no los manda.
        double Optional(string name) => request.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.Number ? value.GetDouble() : 0;
        await Task.Run(() => MediaTools.SoundAsync(item.Path, path, video, item.Summary.Duration, voice, bass, mid, treble, compress, closing.Token, Optional("gate"), Optional("deess"), Optional("lowcut"), Optional("loud")));
        return (await library.ImportAsync(path)).ToMessage();
    }

    /// <summary>La grabación llega comprimida del navegador y se guarda como audio normal.</summary>
    private async Task<object> VoiceoverAsync(JsonElement request)
    {
        var raw = Path.Combine(Path.GetTempPath(), $"primecut-voz-{Guid.NewGuid():N}.webm");
        try
        {
            await File.WriteAllBytesAsync(raw, Convert.FromBase64String(request.GetProperty("data").GetString()!));
            var path = Generated($"Voz {DateTime.Now:yyyy-MM-dd}", "en off", ".m4a");
            await FFmpeg.RunAsync(["-i", raw, "-vn", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", path]);
            return (await library.ImportAsync(path)).ToMessage();
        }
        finally
        {
            File.Delete(raw);
        }
    }

    /// <summary>Donde vive la biblioteca de sonidos del usuario.</summary>
    private string SoundFolder => Selftest
        ? Path.Combine(Path.GetDirectoryName(Path.GetFullPath(arguments[3]))!, "sonidos")
        : Path.Combine(ProjectFiles.DefaultFolder, "Sonidos");

    /// <summary>Guarda un sonido o una imagen que ha fabricado la interfaz y lo importa.</summary>
    private async Task<object> GenerateAsync(JsonElement request)
    {
        var extension = request.GetProperty("extension").GetString();
        if (extension is not (".wav" or ".png")) throw new InvalidOperationException("Tipo de archivo no admitido.");
        var name = string.Concat(request.GetProperty("name").GetString()!.Split(Path.GetInvalidFileNameChars())).Trim();
        var path = Generated(name, extension == ".wav" ? "sonido" : "imagen", extension);
        await File.WriteAllBytesAsync(path, Convert.FromBase64String(request.GetProperty("data").GetString()!));
        return (await library.ImportAsync(path)).ToMessage();
    }

    /// <summary>Elige un logo o una imagen: entra en la biblioteca sin ponerse en las pistas. Null si se cancela.</summary>
    private async Task<object?> PickPictureAsync()
    {
        var dialog = new OpenFileDialog
        {
            Title = Idioma.T("Elige tu logo", "Choose your logo"),
            Filter = Idioma.T("Imágenes", "Images") + "|" + string.Join(";", PictureFiles.Extensions.Select(e => "*" + e)) + "|" + Idioma.T("Todos los archivos", "All files") + "|*.*",
        };
        if (dialog.ShowDialog(this) != true) return null;
        var item = await library.ImportAsync(dialog.FileName);
        if (!item.Summary.IsImage) throw new InvalidOperationException("Ese archivo no es una imagen.");
        return item.ToMessage();
    }

    /// <summary>Pregunta dónde está ahora un original; null si se cancela.</summary>
    private async Task<object?> LocateAsync(string old)
    {
        string path;
        // En la autoprueba "se encuentra" en el primer archivo dado.
        if (Selftest) path = Path.GetFullPath(arguments[4]);
        else
        {
            var dialog = new OpenFileDialog
            {
                Title = Idioma.T($"¿Dónde está ahora {Path.GetFileName(old)}?", $"Where is {Path.GetFileName(old)} now?"),
                Filter = VideoFilter,
                FileName = Path.GetFileName(old),
            };
            if (dialog.ShowDialog(this) != true) return null;
            path = dialog.FileName;
        }
        return (await library.ImportAsync(path)).ToMessage();
    }

    /// <summary>Nombre libre para algo que crea la aplicación (un cuadro congelado, un video invertido).</summary>
    private string Generated(string source, string suffix, string extension)
    {
        var folder = Selftest
            ? Path.Combine(Path.GetDirectoryName(Path.GetFullPath(arguments[3]))!, "generados")
            // Lo que crea un agente se queda junto a su proyecto.
            : Job ? Path.Combine(Path.GetDirectoryName(Path.GetFullPath(StillsRequest().GetProperty("project").GetString()!))!, "generados")
            : Path.Combine(ProjectFiles.DefaultFolder, "Generados");
        Directory.CreateDirectory(folder);
        var name = $"{Path.GetFileNameWithoutExtension(source)} - {suffix}";
        var path = Path.Combine(folder, name + extension);
        for (var n = 1; File.Exists(path); n++) path = Path.Combine(folder, $"{name} ({n}){extension}");
        return path;
    }
}
