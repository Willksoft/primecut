using System.ComponentModel;
using System.IO;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Windows;
using System.Windows.Interop;
using Corte.Engine;
using Microsoft.Web.WebView2.Core;
using Microsoft.Win32;

namespace Corte.App;

public partial class MainWindow : Window
{
    private const string VideoFilter =
        "Video, audio y fotos|*.mp4;*.mov;*.m4v;*.mkv;*.webm;*.avi;*.gif;*.mp3;*.m4a;*.wav;*.flac;*.aac;*.ogg;*.opus;*.jpg;*.jpeg;*.jfif;*.png;*.webp;*.avif;*.heic;*.heif;*.bmp;*.tif;*.tiff;*.svg|Todos los archivos|*.*";
    private const string ProjectFilter = "Proyecto de Prime Cut Pro|*.primecut";
    private const string PackFilter = "Paquete de Prime Cut Pro|*.primecutpack";
    private const string OpenFilter = "Proyecto o paquete de Prime Cut Pro|*.primecut;*.primecutpack";
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    private readonly MediaServer server = new(Path.Combine(AppContext.BaseDirectory, "ui"));
    private readonly MediaLibrary library;
    private readonly ProjectFiles projects;
    private readonly string[] arguments = Environment.GetCommandLineArgs();

    private CancellationTokenSource? export;
    private readonly CancellationTokenSource closing = new();
    private bool closeAfterExport;

    public MainWindow()
    {
        InitializeComponent();
        if (Selftest)
        {
            // La autoprueba no descarga: copia el Node que le digan y lo guarda junto a su informe.
            NodeRuntime.TestFolder = Path.Combine(Path.GetDirectoryName(Path.GetFullPath(arguments[3]))!, "node");
            NodeRuntime.TestSource = Environment.GetEnvironmentVariable("PRIMECUT_TEST_NODE");
        }
        FitScreen();
        if (Headless) HideForStills();
        if (Selftest)
        {
            Title = "Prime Cut Pro · PRUEBA AUTOMÁTICA (se cierra sola)";
        }
        library = new MediaLibrary(server, Selftest ? SelftestCache() : Headless ? Path.Combine(Path.GetTempPath(), "PrimeCutPro-cuadros-cache") : null) { Rasterize = RasterizeSvgAsync };
        // En la autoprueba los proyectos van junto al informe, no a los Documentos del usuario.
        projects = new ProjectFiles(Selftest
            ? Path.Combine(Path.GetDirectoryName(Path.GetFullPath(arguments[3]))!, "proyectos")
            // Sacar cuadros o hacer una tarea no añade nada a «Tus proyectos».
            : Headless ? Path.Combine(StillsFolder(), "_proyecto")
            : ProjectFiles.DefaultFolder);
        if (!Selftest && !Headless) projects.MigrateAutosave();
        // En la autoprueba solo la de ajustes lo comprueba: las demás esperan una biblioteca vacía.
        if (!Headless && (!Selftest || arguments[2] == "ajustes"))
        {
            SoundLibrary.Seed(SoundFolder, Path.Combine(AppContext.BaseDirectory, "audios-plantillas"));
            SoundLibrary.SeedEffects(SoundFolder, Path.Combine(AppContext.BaseDirectory, "audios"));
            SoundLibrary.SeedPack(SoundFolder, Path.Combine(AppContext.BaseDirectory, "sonidos-plantillas"));
        }
        library.Changed += item => Post(new { type = "media", media = item.ToMessage() });
        SourceInitialized += (_, _) => TitleBar(dark: true);
        Closing += ConfirmClose;
        Closed += (_, _) =>
        {
            closing.Cancel();
            ai?.Dispose();
            library.Dispose();
        };
        Loaded += async (_, _) =>
        {
            try
            {
                await StartAsync();
            }
            catch (Exception e)
            {
                if (Headless) StillsEnd(e.Message);
                else MessageBox.Show(this, e.Message, "Prime Cut Pro no pudo iniciar", MessageBoxButton.OK, MessageBoxImage.Error);
                Close();
            }
        };
    }

    /// <summary><c>--selftest guion informe.json video...</c>: la interfaz se prueba sola y se cierra.</summary>
    private bool Selftest => arguments.Length > 4 && arguments[1] == "--selftest";

    /// <summary><c>--cuadros pedido.json</c>: guarda como imagen unos segundos de un proyecto y se cierra.</summary>
    private bool Stills => arguments.Length == 3 && arguments[1] == "--cuadros";

    /// <summary><c>--tarea pedido.json</c>: hace en un proyecto lo que pide un agente y se cierra.</summary>
    private bool Job => arguments.Length == 3 && arguments[1] == "--tarea";

    /// <summary>Sin nadie delante: fuera de la pantalla y sin abrir ninguna ventana de elegir.</summary>
    private bool Headless => Stills || Job;

    private JsonDocument? stillsRequest;

    private JsonElement StillsRequest() => (stillsRequest ??= JsonDocument.Parse(File.ReadAllText(arguments[2]))).RootElement;

    private string StillsFolder() => Directory.CreateDirectory(Path.GetFullPath(StillsRequest().GetProperty("out").GetString()!)).FullName;

    /// <summary>Fuera de la pantalla y sin quitar el foco: quien esté usando el equipo no la nota.</summary>
    private void HideForStills()
    {
        Title = Job ? "Prime Cut Pro · trabajando para un agente" : "Prime Cut Pro · sacando cuadros";
        ShowActivated = false;
        ShowInTaskbar = false;
        WindowStartupLocation = WindowStartupLocation.Manual;
        WindowState = WindowState.Normal;
        Left = -20000;
        Top = 0;
        // Si algo se atasca, no se queda abierta para siempre.
        // Transcribir o exportar tarda mucho más que sacar unas imágenes.
        var minutes = !Job ? 4 : StillsRequest().TryGetProperty("minutes", out var wanted) ? Math.Clamp(wanted.GetDouble(), 1, 240) : 60;
        var limit = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromMinutes(minutes) };
        limit.Tick += (_, _) =>
        {
            limit.Stop();
            StillsEnd("Tardó demasiado.");
            Close();
        };
        limit.Start();
    }

    private bool stillsEnded;

    private void StillsEnd(string error)
    {
        if (stillsEnded) return;
        stillsEnded = true;
        File.WriteAllText(Path.Combine(StillsFolder(), "resultado.json"), JsonSerializer.Serialize(new { ok = error.Length == 0, error }));
    }

    /// <summary>La autoprueba usa su propia caché, vacía salvo que se pida conservarla.</summary>
    private static string SelftestCache()
    {
        var folder = Path.Combine(Path.GetTempPath(), "PrimeCutPro-selftest-cache");
        if (Environment.GetEnvironmentVariable("PRIMECUT_KEEP_CACHE") is null && Directory.Exists(folder))
            Directory.Delete(folder, recursive: true);
        return folder;
    }

    /// <summary>
    /// Abre maximizada y, al restaurar, con un tamaño que quepa: si la ventana es más alta
    /// que la pantalla, la barra de título queda fuera y no se puede minimizar ni cerrar.
    /// </summary>
    private void FitScreen()
    {
        var area = SystemParameters.WorkArea;
        Width = Math.Max(MinWidth, Math.Min(1200, area.Width - 80));
        Height = Math.Max(MinHeight, Math.Min(760, area.Height - 60));
        Left = area.Left + Math.Max(0, (area.Width - Width) / 2);
        Top = area.Top + Math.Max(0, (area.Height - Height) / 2);
    }

    private async Task StartAsync()
    {
        // La autoprueba usa su propio perfil: no toca las preferencias del usuario (imán, paneles).
        var data = Selftest
            ? Path.Combine(Path.GetTempPath(), "PrimeCutPro-selftest")
            : Headless ? Path.Combine(Path.GetTempPath(), "PrimeCutPro-cuadros")
            : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Prime Cut Pro", "WebView2");
        // Fuera de la pantalla, Chromium dejaría de pintar si no se le dice lo contrario.
        var hidden = Headless ? " --disable-features=CalculateNativeWinOcclusion --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows" : "";
        var options = new CoreWebView2EnvironmentOptions("--autoplay-policy=no-user-gesture-required" + hidden);
        await Web.EnsureCoreWebView2Async(await CoreWebView2Environment.CreateAsync(null, data, options));

        var web = Web.CoreWebView2;
        server.Attach(web);
        web.Settings.AreDefaultContextMenusEnabled = false;
        web.Settings.IsStatusBarEnabled = false;
        web.Settings.IsZoomControlEnabled = false;
        web.Settings.AreBrowserAcceleratorKeysEnabled = false;
        // La ventana solo muestra la interfaz propia.
        web.NavigationStarting += (_, e) => e.Cancel = !e.Uri.StartsWith(MediaServer.Origin + "/");
        web.NewWindowRequested += (_, e) => e.Handled = true;
        web.WebMessageReceived += async (_, e) => await HandleAsync(e);
        web.ContainsFullScreenElementChanged += (_, _) => FullScreen(web.ContainsFullScreenElement);
        web.Navigate($"{MediaServer.Origin}/index.html{(Selftest ? "?selftest" : Stills ? "?cuadros" : Job ? "?tarea" : "")}");
    }

    private (WindowStyle Style, WindowState State)? beforeFullScreen;

    private void FullScreen(bool on)
    {
        if (on && beforeFullScreen is null)
        {
            beforeFullScreen = (WindowStyle, WindowState);
            WindowState = WindowState.Normal; // para que al maximizar cubra la barra de tareas
            WindowStyle = WindowStyle.None;
            WindowState = WindowState.Maximized;
        }
        else if (!on && beforeFullScreen is { } previous)
        {
            WindowStyle = previous.Style;
            WindowState = previous.State;
            beforeFullScreen = null;
        }
    }

    private async Task HandleAsync(CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (!e.Source.StartsWith(MediaServer.Origin + "/")) return;
        using var message = JsonDocument.Parse(e.WebMessageAsJson);
        var root = message.RootElement;
        var id = root.GetProperty("id").GetInt32();
        try
        {
            object? result = null;
            var kind = root.GetProperty("type").GetString()!;
            if (AiActing && OnlyPeople.Contains(kind))
            {
                var why = "La IA no puede usar ventanas de Windows ni cambiar su propia conexión. Para añadir archivos, la orden «importar»; para exportar, las acciones.";
                Post(new { type = "notice", text = why });
                throw new InvalidOperationException(why);
            }
            switch (kind)
            {
                case "import":
                    var dialog = new OpenFileDialog { Filter = VideoFilter, Multiselect = true };
                    if (dialog.ShowDialog(this) == true) await ImportAsync(dialog.FileNames);
                    break;
                case "drop":
                    await ImportAsync([.. e.AdditionalObjects.OfType<CoreWebView2File>().Select(f => f.Path)]);
                    return;
                case "proxy":
                    _ = library.RequestProxyAsync(root.GetProperty("media").GetString()!);
                    break;
                case "clearFrames":
                    ClearFrames();
                    break;
                case "frame":
                    result = root.TryGetProperty("width", out var wide)
                        ? KeepPicture(root.GetProperty("png"), wide.GetInt32(), root.GetProperty("height").GetInt32())
                        : KeepFrame(root.GetProperty("png"));
                    break;
                case "pickOutput":
                    result = PickOutput(root);
                    break;
                case "export":
                    result = await ExportAsync(root);
                    break;
                case "fonts":
                    result = InstalledFonts();
                    break;
                case "zoom":
                    Web.ZoomFactor = Math.Clamp(root.GetProperty("factor").GetDouble(), 0.6, 1.5);
                    break;
                case "theme":
                    SetTheme(root.GetProperty("dark").GetBoolean());
                    break;
                case "chooseFolder":
                    var folders = new OpenFolderDialog { InitialDirectory = root.GetProperty("current").GetString() ?? "" };
                    if (folders.ShowDialog(this) == true) result = folders.FolderName;
                    break;
                case "reveal":
                    var target = root.GetProperty("path").GetString()!;
                    // Solo se enseñan archivos que existen; el argumento va entre comillas.
                    if (File.Exists(target)) System.Diagnostics.Process.Start("explorer.exe", $"/select,\"{target}\"");
                    return;
                case "saveText":
                    result = SaveText(root.GetProperty("name").GetString()!, root.GetProperty("text").GetString()!);
                    break;
                case "speechModel":
                    result = new { ready = SpeechModel.Ready, name = SpeechModel.Name, megabytes = SpeechModel.Megabytes };
                    break;
                case "downloadSpeechModel":
                    await SpeechModel.DownloadAsync(closing.Token);
                    break;
                case "transcribe":
                    result = await TranscribeAsync(root);
                    break;
                case "loudness":
                    result = await LoudnessAsync(root);
                    break;
                case "steady":
                    result = await SteadyAsync(root);
                    break;
                case "cutout":
                    result = await CutoutAsync(root);
                    break;
                case "cancelCutout":
                    cutoutRun?.Cancel();
                    break;
                case "cutoutModel":
                    result = new { ready = Matting.Available };
                    break;
                case "track":
                    result = await TrackAsync(root);
                    break;
                case "subject":
                    result = await SubjectAsync(root);
                    break;
                case "soundFx":
                    result = await SoundFxAsync(root);
                    break;
                case "denoise":
                    result = await DenoiseAsync(root);
                    break;
                case "voiceover":
                    result = await VoiceoverAsync(root);
                    break;
                case "generate":
                    result = await GenerateAsync(root);
                    break;
                case "soundLibrary":
                    result = new { folder = SoundFolder, sounds = SoundLibrary.List(SoundFolder).ToList() };
                    break;
                case "soundAdd":
                    var choose = new OpenFileDialog
                    {
                        Multiselect = true,
                        Title = "Añadir a mi biblioteca de sonidos",
                        Filter = "Audio|" + string.Join(";", SoundLibrary.Formats.Select(f => "*" + f)),
                    };
                    result = choose.ShowDialog(this) == true ? SoundLibrary.Add(SoundFolder, "Mis sonidos", choose.FileNames) : 0;
                    break;
                case "openSounds":
                    Directory.CreateDirectory(SoundFolder);
                    System.Diagnostics.Process.Start("explorer.exe", $"\"{SoundFolder}\"");
                    return;
                case "soundData":
                    result = Convert.ToBase64String(await File.ReadAllBytesAsync(SoundLibrary.Inside(SoundFolder, root.GetProperty("path").GetString()!)));
                    break;
                case "soundImport":
                    result = (await library.ImportAsync(SoundLibrary.Inside(SoundFolder, root.GetProperty("path").GetString()!))).ToMessage();
                    break;
                case "pickPicture":
                    result = await PickPictureAsync();
                    break;
                case "locate":
                    result = await LocateAsync(root.GetProperty("path").GetString()!);
                    break;
                case "freeze":
                    result = await FreezeAsync(root);
                    break;
                case "voices":
                    result = (await Narrator.VoicesAsync(closing.Token)).Select(v => new { name = v.Name, language = v.Language });
                    break;
                case "speak":
                {
                    var words = root.GetProperty("text").GetString()!;
                    if (words.Length is 0 or > 5000) throw new InvalidOperationException("El texto está vacío o es demasiado largo.");
                    var spoken = Generated("Narración.wav", DateTime.Now.ToString("HH.mm.ss"), ".wav");
                    await Narrator.SpeakAsync(words, root.GetProperty("voice").GetString()!, root.GetProperty("rate").GetInt32(), spoken, closing.Token);
                    result = (await library.ImportAsync(spoken)).ToMessage();
                    break;
                }
                case "collect":
                    result = await CollectAsync(root);
                    break;
                case "packInfo":
                    result = PackInfo(root);
                    break;
                case "pack":
                    result = await PackAsync(root);
                    break;
                case "reverse":
                    result = await ReverseAsync(root);
                    break;
                case "snapshot":
                    result = await SnapshotAsync(root);
                    break;
                case "guardClose":
                    guardClose = root.GetProperty("value").GetBoolean();
                    return;
                case "closeCancelled":
                    askedToClose = false;
                    return;
                case "openFolder":
                    var folder = root.GetProperty("which").GetString() == "sounds" ? SoundFolder : ProjectFiles.DefaultFolder;
                    if (!Selftest)
                    {
                        Directory.CreateDirectory(folder);
                        System.Diagnostics.Process.Start("explorer.exe", $"\"{folder}\"");
                    }
                    return;
                case "closeConfirmed":
                    closeAfterExport = true;
                    if (export is null) Close();
                    else export.Cancel();
                    return;
                case "cancel":
                    export?.Cancel();
                    return;
                case "aiControl":
                    SetAiControl(root.GetProperty("on").GetBoolean());
                    break;
                case "aiStatus":
                    result = await AiStatusAsync();
                    break;
                case "aiNodeDownload":
                    await NodeRuntime.DownloadAsync(closing.Token);
                    result = await AiStatusAsync();
                    break;
                case "aiConnect":
                    result = await AiConnectAsync(root.GetProperty("editor").GetString()!);
                    break;
                case "aiReply":
                    AiAnswered(root);
                    return;
                case "resolve":
                    result = await ResolveAsync(root);
                    break;
                case "projects":
                    result = projects.List(server.Add).ToList();
                    break;
                case "createProject":
                    result = projects.Create(root.GetProperty("name").GetString()!);
                    break;
                case "openProject":
                    result = projects.Open(root.GetProperty("project").GetString()!);
                    break;
                case "closeProject":
                    projects.Close();
                    break;
                case "autosave":
                    projects.Save(
                        root.GetProperty("project"),
                        root.GetProperty("duration").GetDouble(),
                        root.GetProperty("thumbnail").GetString());
                    break;
                case "renameProject":
                    projects.Rename(root.GetProperty("project").GetString()!, root.GetProperty("name").GetString()!);
                    break;
                case "duplicateProject":
                    projects.Duplicate(root.GetProperty("project").GetString()!);
                    break;
                case "deleteProject":
                    projects.Delete(root.GetProperty("project").GetString()!);
                    break;
                case "importProject":
                    result = ImportProject();
                    break;
                case "startupProject":
                    result = StartupProject();
                    break;
                case "stillsJob" when Stills:
                    var request = StillsRequest();
                    var wantedProject = projects.Import(Path.GetFullPath(request.GetProperty("project").GetString()!));
                    result = new
                    {
                        id = wantedProject,
                        project = projects.Open(wantedProject),
                        times = request.GetProperty("times").EnumerateArray().Select(t => t.GetDouble()).ToArray(),
                        width = request.GetProperty("width").GetInt32(),
                    };
                    break;
                case "stillsSave" when Stills:
                    var picture = root.GetProperty("data").GetString()!;
                    await File.WriteAllBytesAsync(
                        Path.Combine(StillsFolder(), $"cuadro-{root.GetProperty("index").GetInt32() + 1:000}.png"),
                        Convert.FromBase64String(picture[(picture.IndexOf(',') + 1)..]));
                    break;
                case "stillsDone" when Stills:
                    StillsEnd(root.GetProperty("error").GetString() ?? "");
                    Close();
                    return;
                case "taskJob" when Job:
                    var order = StillsRequest();
                    var chosen = projects.Import(Path.GetFullPath(order.GetProperty("project").GetString()!));
                    result = new { id = chosen, project = projects.Open(chosen), actions = order.GetProperty("actions") };
                    break;
                case "taskDone" when Job:
                    stillsEnded = true;
                    await File.WriteAllTextAsync(Path.Combine(StillsFolder(), "resultado.json"), root.GetProperty("report").GetRawText());
                    Close();
                    return;
                case "saveCopy":
                    result = SaveCopy(root);
                    break;
                case "selftest" when Selftest:
                    await ImportAsync(arguments[4..]);
                    result = new { script = arguments[2] };
                    break;
                // Ratón de verdad (no un evento inventado por la página), para probar los clics.
                case "mouse" when Selftest:
                    var press = JsonSerializer.Serialize(new
                    {
                        type = root.GetProperty("kind").GetString(),
                        x = root.GetProperty("x").GetDouble(),
                        y = root.GetProperty("y").GetDouble(),
                        button = "left",
                        buttons = root.GetProperty("kind").GetString() == "mouseReleased" ? 0 : 1,
                        clickCount = 1,
                    });
                    await Web.CoreWebView2.CallDevToolsProtocolMethodAsync("Input.dispatchMouseEvent", press);
                    break;
                case "drag" when Selftest:
                    var drag = JsonSerializer.Serialize(new
                    {
                        type = root.GetProperty("kind").GetString(),
                        x = root.GetProperty("x").GetDouble(),
                        y = root.GetProperty("y").GetDouble(),
                        data = new
                        {
                            items = new[] { new { mimeType = root.GetProperty("mime").GetString(), data = root.GetProperty("payload").GetString() } },
                            dragOperationsMask = 1,
                        },
                    });
                    await Web.CoreWebView2.CallDevToolsProtocolMethodAsync("Input.dispatchDragEvent", drag);
                    break;
                // Fija el tamaño y la densidad de la página, para tomar fotos nítidas de la interfaz.
                case "device" when Selftest:
                    await Web.CoreWebView2.CallDevToolsProtocolMethodAsync("Emulation.setDeviceMetricsOverride", JsonSerializer.Serialize(new
                    {
                        width = root.GetProperty("width").GetInt32(),
                        height = root.GetProperty("height").GetInt32(),
                        deviceScaleFactor = root.GetProperty("scale").GetDouble(),
                        mobile = false,
                    }));
                    break;
                case "snap" when Selftest:
                    var wanted = string.Concat(root.GetProperty("name").GetString()!.Where(c => char.IsAsciiLetterOrDigit(c) || c == '-'));
                    var answer = await Web.CoreWebView2.CallDevToolsProtocolMethodAsync("Page.captureScreenshot", "{\"format\":\"webp\",\"quality\":82}");
                    using (var taken = JsonDocument.Parse(answer))
                        await File.WriteAllBytesAsync(Path.Combine(Path.GetDirectoryName(arguments[3])!, wanted + ".webp"), taken.RootElement.GetProperty("data").GetBytesFromBase64());
                    break;
                // Foto de la ventana, para revisar el diseño.
                case "shot" when Selftest:
                    var shot = string.Concat(root.GetProperty("name").GetString()!.Where(char.IsAsciiLetter));
                    await using (var image = File.Create($"{arguments[3]}.{shot}.png"))
                        await Web.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, image);
                    break;
                case "report" when Selftest:
                    await File.WriteAllTextAsync(arguments[3],
                        JsonSerializer.Serialize(root.GetProperty("report"), new JsonSerializerOptions { WriteIndented = true }));
                    Close();
                    return;
            }
            Post(new { type = "reply", id, result });
        }
        catch (Exception error)
        {
            Post(new { type = "reply", id, error = error.Message });
        }
    }

    /// <summary>Un SVG lo dibuja la propia interfaz (ui/src/media/svg.ts) y devuelve el PNG.</summary>
    private async Task<byte[]> RasterizeSvgAsync(string base64)
    {
        var request = JsonSerializer.Serialize(new { expression = $"window.__svgToPng('{base64}')", awaitPromise = true, returnByValue = true });
        var answer = await Web.CoreWebView2.CallDevToolsProtocolMethodAsync("Runtime.evaluate", request);
        using var reply = JsonDocument.Parse(answer);
        if (reply.RootElement.TryGetProperty("exceptionDetails", out _) || !reply.RootElement.GetProperty("result").TryGetProperty("value", out var png))
            throw new NotSupportedException("No se pudo dibujar el SVG.");
        return Convert.FromBase64String(png.GetString()!);
    }

    /// <summary>Importa en orden y va enviando cada video; los que fallan se avisan juntos.</summary>
    private async Task ImportAsync(string[] paths)
    {
        var failed = new List<string>();
        var started = new List<(string Path, Task<MediaItem> Item)>();
        foreach (var path in paths)
        {
            if (Path.GetExtension(path).Equals(".primecut", StringComparison.OrdinalIgnoreCase) || Path.GetExtension(path).Equals(".primecutpack", StringComparison.OrdinalIgnoreCase))
                failed.Add($"{Path.GetFileName(path)}: los proyectos se abren con Ctrl+Mayús+O.");
            else started.Add((path, library.ImportAsync(path)));
        }
        foreach (var (path, opening) in started)
        {
            try
            {
                var item = await opening;
                Post(new { type = "imported", media = item.ToMessage() });
            }
            catch (Exception e) when (IsImportError(e))
            {
                failed.Add($"{Path.GetFileName(path)}: {ImportError(e)}");
            }
        }
        if (failed.Count > 0) Post(new { type = "notice", text = string.Join(" · ", failed) });
    }

    private static bool IsImportError(Exception e) =>
        e is FFmpegException or IOException or UnauthorizedAccessException or Win32Exception or NotSupportedException or FormatException;

    private static string ImportError(Exception e) =>
        e is Win32Exception ? "No se encontró FFmpeg en el equipo." : "No es un video, audio o foto que se pueda leer.";

    private string? SaveCopy(JsonElement request)
    {
        string path;
        if (Selftest) path = Path.GetFullPath(arguments[3] + ".primecut");
        else
        {
            var name = string.Concat((request.GetProperty("name").GetString() ?? "Proyecto").Split(Path.GetInvalidFileNameChars()));
            var dialog = new SaveFileDialog { Filter = ProjectFilter, FileName = name + ".primecut" };
            if (dialog.ShowDialog(this) != true) return null;
            path = dialog.FileName;
        }
        ProjectFiles.Export(path, request.GetProperty("project"));
        return Path.GetFileName(path);
    }

    /// <summary>Cuánto ocuparía un paquete del proyecto: archivos que hay, los que faltan y los bytes.</summary>
    private static object PackInfo(JsonElement request)
    {
        var paths = System.Text.Json.Nodes.JsonNode.Parse(request.GetProperty("project").GetRawText())!["media"]!.AsArray().Select(m => m!.GetValue<string>()).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        var missing = paths.Where(p => !File.Exists(p)).Select(Path.GetFileName).ToList();
        var bytes = paths.Where(File.Exists).Sum(p => new FileInfo(p).Length);
        return new { files = paths.Count - missing.Count, missing, bytes };
    }

    /// <summary>Todo el proyecto en UN archivo (.primecutpack, un .zip) para abrirlo en cualquier equipo.</summary>
    private async Task<object?> PackAsync(JsonElement request)
    {
        var name = string.Concat((request.GetProperty("name").GetString() ?? "Proyecto").Split(Path.GetInvalidFileNameChars())).Trim();
        if (name.Length == 0) name = "Proyecto";
        string path;
        if (Selftest) path = Path.GetFullPath(arguments[3] + ".primecutpack");
        else
        {
            var dialog = new SaveFileDialog { Filter = PackFilter, FileName = name + ".primecutpack", Title = "Guardar el proyecto empaquetado" };
            if (dialog.ShowDialog(this) != true) return null;
            path = dialog.FileName;
        }
        var project = System.Text.Json.Nodes.JsonNode.Parse(request.GetProperty("project").GetRawText())!.AsObject();
        var paths = project["media"]!.AsArray().Select(m => m!.GetValue<string>()).ToList();
        var missing = new List<string>();
        var done = await Task.Run(() =>
        {
            Directory.CreateDirectory(Path.GetDirectoryName(path)!);
            // Se escribe aparte y se renombra: un fallo no deja un paquete a medias.
            var temporary = path + ".tmp";
            var taken = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var chosen = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            var media = new System.Text.Json.Nodes.JsonArray();
            var copied = 0;
            using (var stream = new FileStream(temporary, FileMode.Create, FileAccess.Write))
            using (var zip = new System.IO.Compression.ZipArchive(stream, System.IO.Compression.ZipArchiveMode.Create))
            {
                foreach (var source in paths)
                {
                    if (!File.Exists(source))
                    {
                        missing.Add(Path.GetFileName(source));
                        media.Add(source);
                        continue;
                    }
                    // El mismo archivo usado dos veces entra una sola.
                    if (!chosen.TryGetValue(source, out var file))
                    {
                        file = Path.GetFileName(source);
                        for (var n = 2; !taken.Add(file); n++) file = $"{Path.GetFileNameWithoutExtension(source)} ({n}){Path.GetExtension(source)}";
                        chosen[source] = file;
                        // Videos, fotos y sonidos ya vienen comprimidos: no se vuelven a comprimir.
                        System.IO.Compression.ZipFileExtensions.CreateEntryFromFile(zip, source, "Medios/" + file, System.IO.Compression.CompressionLevel.NoCompression);
                        copied++;
                    }
                    media.Add("Medios/" + file);
                }
                project["media"] = media;
                var entry = zip.CreateEntry("proyecto.primecut", System.IO.Compression.CompressionLevel.Optimal);
                using var writer = new StreamWriter(entry.Open(), new System.Text.UTF8Encoding(false));
                writer.Write(project.ToJsonString());
            }
            File.Move(temporary, path, overwrite: true);
            return copied;
        });
        return new { file = path, bytes = new FileInfo(path).Length, copied = done, missing };
    }

    /// <summary>Copia el proyecto y todos sus archivos a una carpeta, para llevarlo a otro equipo.</summary>
    private async Task<object?> CollectAsync(JsonElement request)
    {
        var name = string.Concat((request.GetProperty("name").GetString() ?? "Proyecto").Split(Path.GetInvalidFileNameChars())).Trim();
        if (name.Length == 0) name = "Proyecto";
        string parent;
        if (Selftest) parent = Path.GetDirectoryName(Path.GetFullPath(arguments[3]))!;
        else
        {
            var dialog = new OpenFolderDialog { Title = "Elige dónde reunir el proyecto" };
            if (dialog.ShowDialog(this) != true) return null;
            parent = dialog.FolderName;
        }
        var project = System.Text.Json.Nodes.JsonNode.Parse(request.GetProperty("project").GetRawText())!.AsObject();
        // Nunca encima de otra: se numera.
        var folder = Path.Combine(parent, name + " - reunido");
        for (var n = 2; Directory.Exists(folder); n++) folder = Path.Combine(parent, $"{name} - reunido {n}");
        var files = Path.Combine(folder, "Medios");
        Directory.CreateDirectory(files);

        var paths = project["media"]!.AsArray().Select(m => m!.GetValue<string>()).ToList();
        var missing = new List<string>();
        var taken = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var media = new System.Text.Json.Nodes.JsonArray();
        foreach (var path in paths)
        {
            if (!File.Exists(path))
            {
                missing.Add(Path.GetFileName(path));
                media.Add(path);
                continue;
            }
            var file = Path.GetFileName(path);
            for (var n = 2; !taken.Add(file); n++) file = $"{Path.GetFileNameWithoutExtension(path)} ({n}){Path.GetExtension(path)}";
            await Task.Run(() => File.Copy(path, Path.Combine(files, file)));
            media.Add($"Medios/{file}");
        }
        project["media"] = media;
        await File.WriteAllTextAsync(Path.Combine(folder, name + ".primecut"), project.ToJsonString());
        return new { folder, copied = paths.Count - missing.Count, missing };
    }

    private object? ImportProject()
    {
        string path;
        if (Selftest)
        {
            path = Path.GetFullPath(arguments[3] + ".primecut");
            return new { id = (string?)null, project = ProjectFiles.Read(path) };
        }
        var dialog = new OpenFileDialog { Filter = OpenFilter };
        if (dialog.ShowDialog(this) != true) return null;
        var id = dialog.FileName.EndsWith(".primecutpack", StringComparison.OrdinalIgnoreCase) ? projects.ImportPackage(dialog.FileName) : projects.Import(dialog.FileName);
        return new { id, project = projects.Open(id) };
    }

    private static LayerEffect Effect(JsonElement e) => new(
        e.GetProperty("id").GetString()!,
        e.GetProperty("amount").GetDouble(),
        e.TryGetProperty("tune", out var tune) && tune.TryGetProperty("size", out var size) ? size.GetDouble() : 1,
        e.TryGetProperty("tint", out var tint) ? tint.GetString() : null);

    private bool startupTaken;

    /// <summary>Un .primecut pasado al arrancar se importa y se abre; solo la primera vez.</summary>
    private object? StartupProject()
    {
        if (startupTaken || Selftest || arguments.Length != 2) return null;
        startupTaken = true;
        var path = arguments[1];
        var pack = path.EndsWith(".primecutpack", StringComparison.OrdinalIgnoreCase);
        if (!(pack || path.EndsWith(".primecut", StringComparison.OrdinalIgnoreCase)) || !File.Exists(path)) return null;
        var id = pack ? projects.ImportPackage(Path.GetFullPath(path)) : projects.Import(Path.GetFullPath(path));
        return new { id, project = projects.Open(id) };
    }

    private string? SaveText(string name, string text)
    {
        name = string.Concat(name.Split(Path.GetInvalidFileNameChars()));
        string path;
        if (Selftest) path = Path.GetFullPath(arguments[3] + Path.GetExtension(name));
        else
        {
            var extension = Path.GetExtension(name).TrimStart('.');
            var dialog = new SaveFileDialog { Filter = $"Archivo {extension.ToUpperInvariant()}|*.{extension}", FileName = name };
            if (dialog.ShowDialog(this) != true) return null;
            path = dialog.FileName;
        }
        File.WriteAllText(path, text, new System.Text.UTF8Encoding(false));
        return Path.GetFileName(path);
    }

    private async Task<object> TranscribeAsync(JsonElement request)
    {
        if (!SpeechModel.Ready) throw new InvalidOperationException("Falta el modelo de voz.");
        var mix = Mix(request.GetProperty("sound"));
        var language = request.GetProperty("language").GetString()!;
        var timed = request.TryGetProperty("words", out var wanted) && wanted.GetBoolean();
        var work = Directory.CreateTempSubdirectory("primecut-voz-").FullName;
        try
        {
            return await Task.Run(async () =>
            {
                var wav = Path.Combine(work, "voz.wav");
                await AudioRenderer.RenderAsync(mix, Path.Combine(work, "mezcla"), ["-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", wav], closing.Token);
                var speech = await MediaTools.SpeechAsync(wav, closing.Token);
                var chunks = new List<object>();
                foreach (var (from, to) in MediaTools.SpeechChunks(speech))
                {
                    // Un poco de aire a cada lado para no comerse la primera sílaba.
                    var start = Math.Max(0, from - 0.2);
                    var part = Path.Combine(work, $"trozo{chunks.Count}.wav");
                    await FFmpeg.RunAsync(
                        ["-ss", FFmpeg.Seconds(start), "-t", FFmpeg.Seconds(to - start + 0.2), "-i", wav, "-c:a", "pcm_s16le", part], closing.Token);
                    var srt = await MediaTools.TranscribeAsync(
                        part, SpeechModel.FilePath, language, Path.ChangeExtension(part, ".srt"), closing.Token);
                    // Una segunda pasada con el instante de cada trozo.
                    var words = timed
                        ? await MediaTools.TranscribeAsync(part, SpeechModel.FilePath, language, Path.ChangeExtension(part, ".words.srt"), closing.Token, words: true)
                        : "";
                    chunks.Add(new { from = start, to = to + 0.2, srt, words });
                }
                return (object)new { chunks, speech = speech.Select(r => new[] { r.From, r.To }) };
            });
        }
        finally
        {
            Directory.Delete(work, recursive: true);
        }
    }

    /// <summary>Guarda los textos ya dibujados que llegan de la interfaz.</summary>
    /// <summary>Un texto ya dibujado: una imagen, o los cuadros de un tramo animado.</summary>
    private sealed record Drawing(string Path, MediaSummary Summary, double Rate = 0);

    private const string Kept = "kept:";

    /// <summary>Los cuadros animados que van llegando antes de exportar.</summary>
    private static readonly string FrameFolder = Path.Combine(Path.GetTempPath(), $"PrimeCutPro-cuadros-{Environment.ProcessId}");
    private static readonly List<MediaSummary> KeptFrames = [];
    /** Cuántos de los guardados son JPEG ya montados. */
    private static readonly HashSet<int> KeptPictures = [];

    private static string KeptPath(int number) => Path.Combine(FrameFolder, $"{number}.{(KeptPictures.Contains(number) ? "jpg" : "png")}");

    private static string KeepPicture(JsonElement url, int width, int height)
    {
        const string Prefix = "data:image/jpeg;base64,";
        var text = url.GetString()!;
        if (!text.StartsWith(Prefix, StringComparison.Ordinal)) throw new InvalidOperationException("Cuadro no válido.");
        Directory.CreateDirectory(FrameFolder);
        var number = KeptFrames.Count;
        KeptPictures.Add(number);
        File.WriteAllBytes(KeptPath(number), Convert.FromBase64String(text[Prefix.Length..]));
        KeptFrames.Add(MediaSummary.Image(width, height));
        return $"{Kept}{number}";
    }

    private static void ClearFrames()
    {
        KeptPictures.Clear();
        KeptFrames.Clear();
        if (Directory.Exists(FrameFolder)) Directory.Delete(FrameFolder, recursive: true);
    }

    private static string KeepFrame(JsonElement url)
    {
        var (data, summary) = Png(url);
        Directory.CreateDirectory(FrameFolder);
        File.WriteAllBytes(Path.Combine(FrameFolder, $"{KeptFrames.Count}.png"), data);
        KeptFrames.Add(summary);
        return $"{Kept}{KeptFrames.Count - 1}";
    }

    private static (byte[] Data, MediaSummary Summary) Png(JsonElement element)
    {
        const string Prefix = "data:image/png;base64,";
        var url = element.GetString()!;
        if (!url.StartsWith(Prefix, StringComparison.Ordinal)) throw new InvalidOperationException("Texto no válido.");
        var png = Convert.FromBase64String(url[Prefix.Length..]);
        // El ancho y el alto van en la cabecera del PNG.
        int Read(int at) => System.Buffers.Binary.BinaryPrimitives.ReadInt32BigEndian(png.AsSpan(at));
        return (png, MediaSummary.Image(Read(16), Read(20)));
    }

    private static List<Drawing> Titles(JsonElement request, string folder)
    {
        var titles = new List<Drawing>();
        if (!request.TryGetProperty("titles", out var list) || list.ValueKind != JsonValueKind.Array) return titles;
        foreach (var element in list.EnumerateArray())
        {
            if (element.ValueKind == JsonValueKind.String)
            {
                var (png, summary) = Png(element);
                var path = Path.Combine(folder, $"texto{titles.Count}.png");
                File.WriteAllBytes(path, png);
                titles.Add(new Drawing(path, summary));
                continue;
            }
            var sequence = Directory.CreateDirectory(Path.Combine(folder, $"texto{titles.Count}")).FullName;
            // Cada dibujo distinto: ya guardado aparte o, si llega entero, guardado ahora.
            var frames = element.GetProperty("frames").EnumerateArray().Select((frame, i) =>
            {
                var text = frame.GetString()!;
                if (text.StartsWith(Kept, StringComparison.Ordinal))
                {
                    var number = int.Parse(text[Kept.Length..], System.Globalization.CultureInfo.InvariantCulture);
                    return (File: KeptPath(number), Summary: KeptFrames[number]);
                }
                var (data, summary) = Png(frame);
                var own = Path.Combine(sequence, $"cuadro{i}.png");
                File.WriteAllBytes(own, data);
                return (File: own, Summary: summary);
            }).ToList();
            var order = element.GetProperty("order").EnumerateArray().Select(o => o.GetInt32()).ToList();
            // FFmpeg reconoce la secuencia por la extensión.
            var extension = Path.GetExtension(frames[0].File);
            var left = order.GroupBy(i => i).ToDictionary(g => g.Key, g => g.Count());
            for (var n = 0; n < order.Count; n++)
            {
                var source = frames[order[n]].File;
                var target = Path.Combine(sequence, $"{n:D5}{extension}");
                // La última vez se mueve en lugar de copiar: así no ocupa el doble en el disco.
                if (--left[order[n]] == 0) File.Move(source, target);
                else File.Copy(source, target);
            }
            titles.Add(new Drawing(Path.Combine(sequence, "%05d" + extension), frames[0].Summary, element.GetProperty("fps").GetDouble()));
        }
        return titles;
    }

    /// <summary>Las familias de Windows y las que el usuario instaló solo para sí.</summary>
    private static List<string> InstalledFonts()
    {
        var families = System.Windows.Media.Fonts.SystemFontFamilies.ToList();
        var own = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Microsoft", "Windows", "Fonts");
        if (Directory.Exists(own)) families.AddRange(System.Windows.Media.Fonts.GetFontFamilies(own + Path.DirectorySeparatorChar));
        var english = System.Windows.Markup.XmlLanguage.GetLanguage("en-us");
        return families
            .Select(f => f.FamilyNames.TryGetValue(english, out var name) ? name : f.FamilyNames.Values.FirstOrDefault())
            .OfType<string>()
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Order(StringComparer.CurrentCultureIgnoreCase)
            .ToList();
    }

    private async Task<object> LoudnessAsync(JsonElement request)
    {
        var item = library[request.GetProperty("media").GetString()!];
        var from = request.GetProperty("from").GetDouble();
        var duration = request.GetProperty("to").GetDouble() - from;
        var (loudness, peak) = await Task.Run(() => MediaTools.LoudnessAsync(item.Path, from + item.Summary.VideoStart, duration, closing.Token));
        return new { loudness, peak };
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
        return points.Select(p => new[] { p.At, p.X, p.Y, p.Score }).ToList();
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
        await Task.Run(() => MediaTools.SoundAsync(item.Path, path, video, item.Summary.Duration, voice, bass, mid, treble, compress, closing.Token));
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
            Title = "Elige tu logo",
            Filter = "Imágenes|" + string.Join(";", PictureFiles.Extensions.Select(e => "*" + e)) + "|Todos los archivos|*.*",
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
                Title = $"¿Dónde está ahora {Path.GetFileName(old)}?",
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
                    Title = $"No se encuentra {Path.GetFileName(path)}. ¿Dónde está ahora?",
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
        // Lo elegido al empezar; si no se preguntó (hay carpeta fija), se calcula ahora.
        var output = Selftest ? Path.GetFullPath($"{arguments[3]}.{format}") : pickedOutput ?? OutputFor(settings, format, firstPath);
        pickedOutput = null;
        if (output is null) return null;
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
                    hasCanvas ? canvas.GetProperty("height").GetInt32() : 0);
                var done = await Task.Run(() => Renderer.RenderAsync(clips, render, output, progress, cancel.Token, mix));
                await AddChaptersAsync(request, output, cancel.Token);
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

    private static RenderLayer Rendered(RequestedLayer l) =>
        new(l.Path, l.Summary, l.From, l.Speed, l.Box, l.Color)
        {
            Grade = l.Grade, Effects = l.Effects, Lead = l.Lead, Rate = l.Rate,
            Blend = l.Blend, UnderFirst = l.UnderFirst, Opacity = l.Opacity, Ramp = l.Ramp, Lut = l.Lut, Motion = l.Motion, Move = l.Move, Adjust = l.Adjust, Boxes = l.Boxes, BoxSamples = l.BoxSamples, Key = l.Key, Matte = l.Matte, Mask = l.Mask, Corners = l.Corners,
            Backdrop = l.Backdrop is { } behind ? Rendered(behind) : null, Frost = l.Frost,
        };

    private sealed record RequestedMix(string Id, double Duration, double Offset, RequestedLayer? A, RequestedLayer? B)
    {
        public Animate.Track? MoveA { get; init; }
        public Animate.Track? MoveB { get; init; }
    }

    private sealed record Requested(
        MediaItem? Item, double From, double To, double Volume, double At, double Speed,
        List<EnvelopePoint>? Envelope, List<RequestedLayer>? Layers, RequestedMix? Mix);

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
                return Mixed(Extras(new RequestedLayer(null, "", MediaSummary.Image(2, 2), 0, 1, box) { Adjust = true }));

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
                Blend(c)))
            .ToList();
    }

    private AudioMix Mix(JsonElement sound)
    {
        AudioPiece Piece(Requested c) => new(
            c.Item?.Path ?? "", c.From + (c.Item?.Summary.VideoStart ?? 0), (c.To - c.From) / c.Speed,
            c.Item?.Summary.AudioChannels ?? 0, c.Volume, c.Envelope, c.Speed);

        return new AudioMix(
            Clips(sound.GetProperty("main")).Select(Piece).ToList(),
            Clips(sound.GetProperty("extra"))
                .Where(c => c.Item?.Summary.AudioChannels > 0)
                .Select(c => new AudioOverlay(Piece(c), c.At))
                .ToList());
    }

    private string? pickedOutput;

    /// <summary>
    /// Se pregunta dónde guardar antes de preparar nada, que puede tardar. Con carpeta fija
    /// no hace falta. Devuelve false si se cancela.
    /// </summary>
    private bool PickOutput(JsonElement request)
    {
        pickedOutput = null;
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
            Filter = $"Archivo {format.ToUpperInvariant()}|*.{format}",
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

    private void ConfirmClose(object? sender, CancelEventArgs e)
    {
        // Si la interfaz no respondiera, cerrar por segunda vez sale igualmente.
        if ((export is null && !guardClose) || closeAfterExport || askedToClose || Selftest || Stills)
        {
            export?.Cancel();
            return;
        }
        e.Cancel = true;
        askedToClose = true;
        Post(new { type = "confirmClose" });
    }

    private void Post(object message) => Web.CoreWebView2?.PostWebMessageAsJson(JsonSerializer.Serialize(message, Json));

    [DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(IntPtr window, int attribute, ref int value, int size);

    private void TitleBar(bool dark)
    {
        var enabled = dark ? 1 : 0;
        _ = DwmSetWindowAttribute(new WindowInteropHelper(this).Handle, 20, ref enabled, sizeof(int));
    }

    /// <summary>La barra de título y el fondo acompañan al tema de la interfaz.</summary>
    private void SetTheme(bool dark)
    {
        TitleBar(dark);
        var color = dark ? System.Windows.Media.Color.FromRgb(0x0F, 0x0F, 0x11) : System.Windows.Media.Color.FromRgb(0xF5, 0xF5, 0xF7);
        Background = new System.Windows.Media.SolidColorBrush(color);
        Web.DefaultBackgroundColor = System.Drawing.Color.FromArgb(color.R, color.G, color.B);
    }
}
