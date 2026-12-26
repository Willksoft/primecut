using System.Collections.Concurrent;
using System.ComponentModel;
using System.IO;
using System.IO.Pipes;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Windows;
using System.Windows.Interop;
using PrimeCut.Engine;
using Microsoft.Web.WebView2.Core;
using Microsoft.Win32;

namespace PrimeCut.App;

public partial class MainWindow : Window
{
    private static string VideoFilter =>
        Idioma.T("Video, audio y fotos", "Video, audio and photos") + "|*.mp4;*.mov;*.m4v;*.mkv;*.webm;*.avi;*.gif;*.mp3;*.m4a;*.wav;*.flac;*.aac;*.ogg;*.opus;*.jpg;*.jpeg;*.jfif;*.png;*.webp;*.avif;*.heic;*.heif;*.bmp;*.tif;*.tiff;*.svg|" + Idioma.T("Todos los archivos", "All files") + "|*.*";
    private static string ProjectFilter => Idioma.T("Proyecto de Prime Cut Pro", "Prime Cut Pro project") + "|*.primecut";
    private static string PackFilter => Idioma.T("Paquete de Prime Cut Pro", "Prime Cut Pro package") + "|*.primecutpack";
    private static string OpenFilter => Idioma.T("Proyecto o paquete de Prime Cut Pro", "Prime Cut Pro project or package") + "|*.primecut;*.primecutpack";
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    private readonly MediaServer server = new(Path.Combine(AppContext.BaseDirectory, "ui"));
    private readonly MediaLibrary library;
    private readonly SoundPeaks peaks;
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
        if (Served) PrepareServedWindow();
        if (Headless) HideForStills();
        if (Persistent) StartPainter();
        if (Selftest)
        {
            Title = "Prime Cut Pro · PRUEBA AUTOMÁTICA (se cierra sola)";
        }
        var cacheRoot = Selftest ? SelftestCache() : Headless ? Path.Combine(Path.GetTempPath(), "PrimeCutPro-cuadros-cache") : MediaLibrary.DefaultCacheRoot;
        library = new MediaLibrary(server, cacheRoot) { Rasterize = RasterizeSvgAsync };
        // La autoprueba guarda las ondas junto a su carpeta temporal de sonidos, nunca en la del usuario.
        peaks = new SoundPeaks(Selftest ? Path.Combine(Path.GetDirectoryName(Path.GetFullPath(arguments[3]))!, "ondas-sonidos") : cacheRoot);
        // En la autoprueba los proyectos van junto al informe, no a los Documentos del usuario.
        projects = new ProjectFiles(Selftest
            ? Path.Combine(Path.GetDirectoryName(Path.GetFullPath(arguments[3]))!, "proyectos")
            // Sacar cuadros o hacer una tarea no añade nada a «Tus videos».
            : Headless ? Path.Combine(Persistent ? Path.Combine(Path.GetTempPath(), "PrimeCutPro-pintor") : StillsFolder(), "_proyecto")
            : ProjectFiles.DefaultFolder);
        if (!Selftest && !Headless) projects.MigrateAutosave();
        if (!Selftest && !Headless && !Served)
        {
            // Doble clic en un .pcp: esta aplicación los abre, y los que llegan con la ventana abierta van a la interfaz.
            _ = Task.Run(OpenWith.Register);
            if (OpenWith.Packaged) _ = Task.Run(AiRepairAsync);
            _ = OpenWith.ListenAsync(path => Dispatcher.BeginInvoke(() => PluginOpened(path)), closing.Token, () => Dispatcher.BeginInvoke(BringToFront));
        }
        // En la autoprueba solo ajustes y sonido necesitan biblioteca; las demás esperan una vacía.
        if (!Headless && (!Selftest || arguments[2] is "ajustes" or "sound"))
        {
            SoundLibrary.Seed(SoundFolder, Path.Combine(AppContext.BaseDirectory, "audios-plantillas"));
            if (!Selftest || arguments[2] == "ajustes")
            {
                SoundLibrary.SeedEffects(SoundFolder, Path.Combine(AppContext.BaseDirectory, "audios"));
                SoundLibrary.SeedPack(SoundFolder, Path.Combine(AppContext.BaseDirectory, "sonidos-plantillas"));
            }
        }
        library.Changed += item => Post(new { type = "media", media = item.ToMessage() });
        NodeRuntime.Preparing += value => Post(new { type = "work", key = "node", value });
        SourceInitialized += (_, _) => TitleBar(dark: true);
        Closing += ConfirmClose;
        Closed += (_, _) =>
        {
            closing.Cancel();
            AgentClose();
            StopServed();
            ai?.Dispose();
            peaks.Dispose();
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
                else MessageBox.Show(this, e.Message, Idioma.T("Prime Cut Pro no pudo iniciar", "Prime Cut Pro could not start"), MessageBoxButton.OK, MessageBoxImage.Error);
                Close();
            }
        };
    }

    /// <summary>Otra Prime Cut Pro quiso abrirse: esta ventana se pone delante, aunque esté minimizada.</summary>
    private void BringToFront()
    {
        if (WindowState == WindowState.Minimized) WindowState = WindowState.Normal;
        Show();
        Activate();
        // Windows no deja que una aplicación se ponga delante sola: subir y bajar «siempre encima» lo consigue.
        Topmost = true;
        Topmost = false;
        Focus();
    }

    /// <summary><c>--selftest guion informe.json video...</c>: la interfaz se prueba sola y se cierra.</summary>
    private bool Selftest => arguments.Length > 4 && arguments[1] == "--selftest";

    /// <summary><c>--cuadros pedido.json</c>: guarda como imagen unos segundos de un proyecto y se cierra.</summary>
    private bool Stills => arguments.Length == 3 && arguments[1] == "--cuadros";

    /// <summary><c>--tarea pedido.json</c>: hace en un proyecto lo que pide un agente y se cierra.</summary>
    private bool Job => arguments.Length == 3 && arguments[1] == "--tarea";

    /// <summary>Sin nadie delante: fuera de la pantalla y sin abrir ninguna ventana de elegir.</summary>
    private bool Headless => Stills || Job || Persistent;

    private JsonDocument? stillsRequest;

    /// <summary><c>--pintor \\.\pipe\nombre</c>: una sola aplicación sin ventana atiende muchos pedidos por una tubería local.</summary>
    private bool Persistent => arguments.Length == 3 && arguments[1] == "--pintor";

    private readonly ConcurrentQueue<string> painterRequests = new();
    private JsonDocument? painterJob;
    private int painterId;
    private string? painterOut;
    private DateTime painterLast = DateTime.UtcNow;

    private JsonElement StillsRequest() => Persistent
        ? (painterJob ?? throw new InvalidOperationException("No hay ningún pedido de cuadros en marcha.")).RootElement
        : (stillsRequest ??= JsonDocument.Parse(File.ReadAllText(arguments[2]))).RootElement;

    private string StillsFolder() => Directory.CreateDirectory(Path.GetFullPath(Persistent ? painterOut ?? throw new InvalidOperationException("El pedido no dice dónde guardar.") : StillsRequest().GetProperty("out").GetString()!)).FullName;

    /// <summary>El siguiente pedido de la cola, o null mientras no llegue otro.</summary>
    private object? NextPainterJob()
    {
        while (painterRequests.TryDequeue(out var line))
        {
            JsonDocument document;
            try
            {
                document = JsonDocument.Parse(line);
            }
            catch (JsonException)
            {
                continue; // Una línea mala no puede tumbar al pintor: se salta.
            }
            var request = document.RootElement;
            if (!request.TryGetProperty("project", out var project) || !request.TryGetProperty("out", out var output)) continue;
            painterJob = document;
            painterId = request.TryGetProperty("id", out var id) ? id.GetInt32() : 0;
            painterOut = Path.GetFullPath(output.GetString()!);
            painterLast = DateTime.UtcNow;
            try
            {
                var wanted = projects.Import(Path.GetFullPath(project.GetString()!));
                return new
                {
                    id = wanted,
                    project = projects.Open(wanted),
                    times = request.GetProperty("times").EnumerateArray().Select(t => t.GetDouble()).ToArray(),
                    width = request.GetProperty("width").GetInt32(),
                    reusar = true,
                };
            }
            catch (Exception e)
            {
                // El fallo es de este pedido: se contesta y se sigue con el siguiente.
                FinishPainterJob(e.Message);
            }
        }
        return null;
    }

    /// <summary>Cierra el pedido en curso: deja su resultado y avisa al agente por la salida estándar.</summary>
    private void FinishPainterJob(string error)
    {
        if (painterJob is null) return;
        var id = painterId;
        File.WriteAllText(Path.Combine(StillsFolder(), "resultado.json"), JsonSerializer.Serialize(new { ok = error.Length == 0, error }));
        Console.Out.WriteLine(JsonSerializer.Serialize(new { id, ok = error.Length == 0, error }));
        Console.Out.Flush();
        painterJob = null;
        painterId = 0;
        painterOut = null;
        stillsEnded = false;
        painterLast = DateTime.UtcNow;
    }

    /// <summary>Lee los pedidos de la tubería local y cierra la aplicación cuando el agente se va.</summary>
    private void StartPainter()
    {
        painterLast = DateTime.UtcNow;
        var pipe = arguments[2];
        var reader = new Thread(() =>
        {
            try
            {
                using var server = new NamedPipeServerStream(pipe, PipeDirection.In, 1, PipeTransmissionMode.Byte, PipeOptions.Asynchronous);
                server.WaitForConnection();
                using var input = new StreamReader(server, Encoding.UTF8);
                string? line;
                while ((line = input.ReadLine()) is not null)
                    if (!string.IsNullOrWhiteSpace(line)) painterRequests.Enqueue(line);
            }
            catch (IOException)
            {
                // El agente se fue: la tubería se cierra y con ella la aplicación.
            }
            catch (UnauthorizedAccessException)
            {
                // Otra aplicación con el mismo nombre: se abandona el modo pintor.
            }
            // Al cerrarse la conexión, el agente ya no está: la aplicación se cierra.
            Dispatcher.Invoke(() => Close());
        }) { IsBackground = true, Name = "primecut-pintor" };
        reader.Start();
        // Sin pedidos durante unos minutos, se cierra sola; no deja una ventana oculta para siempre.
        var idle = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromSeconds(20) };
        idle.Tick += (_, _) =>
        {
            // Mientras hay un pedido en marcha no se cierra, aunque tarde.
            if (painterJob is not null)
            {
                painterLast = DateTime.UtcNow;
                return;
            }
            if ((DateTime.UtcNow - painterLast).TotalMinutes < 3) return;
            idle.Stop();
            Close();
        };
        idle.Start();
    }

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
        // El pintor que atiende varios pedidos se cierra por su cuenta al quedarse sin trabajo (StartPainter).
        if (Persistent) return;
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
        if (Persistent)
        {
            FinishPainterJob(error);
            return;
        }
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

    /// <param name="recovered">La ventana anterior se cayó: la interfaz vuelve al proyecto que tenía (MainWindow.Recovery.cs).</param>
    private async Task StartAsync(bool recovered = false)
    {
        if (Served)
        {
            await StartServedAsync();
            return;
        }
        // La autoprueba usa su propio perfil: no toca las preferencias del usuario (imán, paneles).
        var data = Selftest
            ? Path.Combine(Path.GetTempPath(), "PrimeCutPro-selftest")
            : Headless ? Path.Combine(Path.GetTempPath(), "PrimeCutPro-cuadros")
            : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Prime Cut Pro", "WebView2");
        // «--expose-gc»: al exportar, la interfaz suelta la memoria de cada cuadro (ui/src/media/tidy.ts).
        // Fuera de la pantalla, Chromium dejaría de pintar si no se le dice lo contrario.
        var hidden = Headless ? " --disable-features=CalculateNativeWinOcclusion --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows --disable-gpu-process-crash-limit" : "";
        // Si la gráfica se reinicia dos veces seguidas, Chromium deja sin WebGL a las capas HTML un buen rato: aquí las páginas son de la aplicación.
        // Y tras unas pocas caídas renuncia a ella: sin ventana (exportar) se insiste; con ventana se deja, que en un equipo averiado es la salida.
        var options = new CoreWebView2EnvironmentOptions("--autoplay-policy=no-user-gesture-required --js-flags=--expose-gc --disable-domain-blocking-for-3d-apis" + hidden);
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
        web.WebMessageReceived += async (_, e) =>
        {
            if (!e.Source.StartsWith(MediaServer.Origin + "/")) return;
            await HandleAsync(e.WebMessageAsJson, () => [.. e.AdditionalObjects.OfType<CoreWebView2File>().Select(f => f.Path)]);
        };
        web.ContainsFullScreenElementChanged += (_, _) => FullScreen(web.ContainsFullScreenElement);
        // Si Chromium se cae (sin memoria, el controlador de la tarjeta gráfica), queda anotado y la ventana vuelve sola.
        web.ProcessFailed += (_, e) => WebFailed($"{e.ProcessFailedKind}", $"{e.Reason}", e.ExitCode);
        web.Navigate($"{MediaServer.Origin}/index.html{(Selftest ? recovered ? "?selftest&recuperado" : "?selftest" : Persistent ? "?cuadros&pintor" : Stills ? "?cuadros" : Job ? "?tarea" : recovered ? "?recuperado" : "")}");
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

    /// <param name="json">El mensaje de la interfaz, venga de la WebView2 o del navegador (BrowserServer).</param>
    /// <param name="dropped">Las rutas de los archivos que trae (soltados en la ventana o subidos desde el navegador).</param>
    private async Task HandleAsync(string json, Func<string[]> dropped)
    {
        using var message = JsonDocument.Parse(json);
        var root = message.RootElement;
        // Sin número de petición no hay a quién responder: se ignora el mensaje en vez de tirar la aplicación
        // (pasaba con «fontData», cuyo dato se llamaba también «id» y pisaba el número).
        if (root.ValueKind != JsonValueKind.Object || !root.TryGetProperty("id", out var number) || number.ValueKind != JsonValueKind.Number || !number.TryGetInt32(out var id))
        {
            System.Diagnostics.Debug.WriteLine($"Mensaje de la interfaz sin número de petición: {json}");
            return;
        }
        var page = loadedPage;
        var kind = "";
        try
        {
            object? result = null;
            kind = root.GetProperty("type").GetString()!;
            if (AiActing && OnlyPeople.Contains(kind))
            {
                var why = "La IA no puede usar ventanas de Windows ni cambiar su propia conexión. Para añadir archivos, la orden «importar»; para exportar, las acciones.";
                Post(new { type = "notice", text = why });
                throw new InvalidOperationException(why);
            }
            if (kind.StartsWith("nube", StringComparison.Ordinal) || kind.StartsWith("tablero", StringComparison.Ordinal))
            {
                var (known, answer) = await CloudAsync(kind, root);
                if (!known) throw new ArgumentException("Orden no válida.");
                result = answer;
            }
            else switch (kind)
            {
                case "import":
                    var dialog = new OpenFileDialog { Filter = VideoFilter, Multiselect = true };
                    if (dialog.ShowDialog(this) == true) await ImportAsync(dialog.FileNames);
                    break;
                case "drop":
                    await ImportAsync(dropped());
                    return;
                case "proxy":
                    _ = library.RequestProxyAsync(root.GetProperty("media").GetString()!);
                    break;
                case "proxyMode":
                    library.SetProxyMode(root.GetProperty("mode").GetString() ?? "off");
                    break;
                case "proxyMedia":
                    library.SetProxy(root.GetProperty("media").GetString()!, root.GetProperty("on").GetBoolean());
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
                case "installedFonts":
                    result = SystemFonts.Families();
                    break;
                case "ownFonts":
                    result = fontLibrary.List();
                    break;
                case "fontData":
                    result = fontLibrary.Data(root.GetProperty("font").GetString()!);
                    break;
                case "importFont":
                    result = ImportFont();
                    break;
                case "saveFont":
                    result = SaveFont(root);
                    break;
                // Servida, el tamaño lo lleva la pestaña (o la ventana de Mac, ver platform.ts): aquí no hay WebView2.
                case "zoom" when !Served:
                    Web.ZoomFactor = Math.Clamp(root.GetProperty("factor").GetDouble(), 0.6, 1.5);
                    break;
                case "theme" when !Served:
                    SetTheme(root.GetProperty("dark").GetBoolean());
                    break;
                case "chooseFolder":
                    var folders = new OpenFolderDialog { InitialDirectory = root.GetProperty("current").GetString() ?? "" };
                    if (folders.ShowDialog(this) == true) result = folders.FolderName;
                    break;
                case "reveal":
                    var target = root.GetProperty("path").GetString()!;
                    // Solo se enseñan archivos o carpetas que existen; el argumento va entre comillas.
                    SystemShell.Reveal(target);
                    return;
                case "pluginFolder":
                    result = PluginFolder.List();
                    break;
                case "startupPlugin":
                    result = StartupPlugin();
                    break;
                case "saveFile":
                    result = SaveFile(root.GetProperty("name").GetString()!, Convert.FromBase64String(root.GetProperty("data").GetString()!));
                    break;
                case "openPluginFolder":
                    PluginFolder.Open();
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
                case "scenes":
                    result = await ScenesAsync(root);
                    break;
                case "steady":
                    result = await SteadyAsync(root);
                    break;
                case "clean":
                    result = await CleanAsync(root);
                    break;
                case "fluid":
                    result = await FluidAsync(root);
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
                case "plane":
                    result = await PlaneAsync(root);
                    break;
                case "subject":
                    result = await SubjectAsync(root);
                    break;
                case "soundFx":
                    result = await SoundFxAsync(root);
                    break;
                case "vstList":
                    result = await VstListAsync(root.TryGetProperty("again", out var again) && again.GetBoolean());
                    break;
                case "vstFolder":
                    result = await VstFolderAsync(root);
                    break;
                case "vstParams":
                    result = await VstParamsAsync(root);
                    break;
                case "vstEdit":
                    result = await VstEditAsync(root);
                    break;
                case "vstApply":
                    result = await VstApplyAsync(root);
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
                    // Ni en la autoprueba ni en las tareas sin ventana: allí competiría con el trabajo pedido.
                    if (!Selftest && !Headless)
                    {
                        var soundFolder = SoundFolder;
                        _ = Task.Run(() => peaks.Prepare(SoundLibrary.PathList(soundFolder)));
                    }
                    break;
                case "soundPeaks":
                {
                    var requested = new List<string>();
                    if (root.TryGetProperty("paths", out var paths) && paths.ValueKind == JsonValueKind.Array)
                    {
                        foreach (var item in paths.EnumerateArray().Take(200))
                        {
                            if (item.ValueKind != JsonValueKind.String || item.GetString() is not { } text) continue;
                            try
                            {
                                requested.Add(SoundLibrary.Inside(SoundFolder, text));
                            }
                            catch (InvalidOperationException)
                            {
                                // Una ruta fuera de la biblioteca se ignora, como las que no salen bien.
                            }
                        }
                    }
                    result = await peaks.GetAsync(requested, closing.Token);
                    break;
                }
                case "soundAdd":
                    var choose = new OpenFileDialog
                    {
                        Multiselect = true,
                        Title = Idioma.T("Añadir a mi biblioteca de sonidos", "Add to my sound library"),
                        Filter = "Audio|" + string.Join(";", SoundLibrary.Formats.Select(f => "*" + f)),
                    };
                    result = choose.ShowDialog(this) == true ? SoundLibrary.Add(SoundFolder, "Mis sonidos", choose.FileNames) : 0;
                    break;
                case "soundAddFolder":
                {
                    var pickFolder = new OpenFolderDialog { Title = Idioma.T("Importar una carpeta de sonidos", "Import a sound folder") };
                    result = pickFolder.ShowDialog(this) == true
                        ? await Task.Run(() => SoundLibrary.AddFolder(SoundFolder, pickFolder.FolderName))
                        : null;
                    break;
                }
                case "openSounds":
                    Directory.CreateDirectory(SoundFolder);
                    SystemShell.OpenFolder(SoundFolder);
                    return;
                case "soundData":
                    result = Convert.ToBase64String(await File.ReadAllBytesAsync(SoundLibrary.Inside(SoundFolder, root.GetProperty("path").GetString()!)));
                    break;
                case "soundImport":
                    result = (await library.ImportAsync(SoundLibrary.Inside(SoundFolder, root.GetProperty("path").GetString()!))).ToMessage();
                    break;
                case "soundRemote":
                    result = RemoteSounds.List(SoundFolder);
                    break;
                case "soundDownload":
                {
                    var requestedIds = root.TryGetProperty("ids", out var idsValue) ? idsValue : default;
                    result = await RemoteSounds.DownloadAsync(SoundFolder, requestedIds, closing.Token);
                    break;
                }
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
                case "language":
                    Idioma.Ingles = root.GetProperty("code").GetString() == "en";
                    break;
                case "openFolder":
                    var folder = root.GetProperty("which").GetString() == "sounds" ? SoundFolder : ProjectFiles.DefaultFolder;
                    if (!Selftest)
                    {
                        Directory.CreateDirectory(folder);
                        SystemShell.OpenFolder(folder);
                    }
                    return;
                case "updates":
                    result = await Updates.CheckAsync();
                    break;
                case "diagnostic":
                {
                    // Lo que cuenta la interfaz (tarjeta gráfica, pantalla…) y el resto lo suma el informe.
                    var saved = await Registro.GuardarAsync(root.TryGetProperty("data", out var data) ? data.Clone() : default);
                    if (!Selftest && !Headless && OwnWindow) SystemShell.Reveal(saved.Ruta);
                    result = new { path = saved.Ruta, text = saved.Texto };
                    break;
                }
                case "uiError":
                    Registro.Escribir("interfaz", root.GetProperty("text").GetString() ?? "");
                    break;
                case "openUpdate":
                    if (!Selftest) Updates.Open(root.GetProperty("url").GetString() ?? "");
                    break;
                case "installUpdate" when !Selftest && !Headless && OwnWindow:
                    result = new
                    {
                        state = await Updates.PrepareAsync(root.GetProperty("url").GetString() ?? "", root.GetProperty("version").GetString() ?? "",
                            root.GetProperty("auto").GetBoolean(), closing.Token),
                    };
                    break;
                case "holdUpdate" when !Selftest && !Headless && OwnWindow:
                    Updates.HoldInstall();
                    break;
                case "serverStatus":
                    result = RunningServer();
                    break;
                case "serverStart" when OwnWindow:
                    result = await StartServerAsync(closing.Token);
                    break;
                case "serverStop" when OwnWindow:
                    StopServer();
                    break;
                case "serverOpen" when OwnWindow:
                    // Solo la dirección que dejó el servidor, nunca una que llegue en el mensaje.
                    OpenServer();
                    break;
                case "restartToUpdate" when !Selftest && !Headless && OwnWindow:
                    // Se cierra como siempre (si hay cambios sin guardar, la interfaz pregunta) y el ayudante la reabre.
                    Updates.ReopenAfterInstall();
                    Close();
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
                    await NodeRuntime.EnsureAsync(closing.Token);
                    result = await AiStatusAsync();
                    break;
                case "aiConnect":
                    result = await AiConnectAsync(root.GetProperty("editor").GetString()!);
                    break;
                case "aiConfig":
                    result = await AiConfigAsync(root.GetProperty("editor").GetString()!);
                    break;
                case "aiGuide":
                    result = await AiGuideAsync(root.GetProperty("name").GetString()!);
                    break;
                case "codigoAbrir" when OwnWindow:
                    result = CodeOpen();
                    break;
                case "codigoGuardar" when OwnWindow:
                    result = CodeSave(root.GetProperty("codigo").GetString()!, CodePath(root), root.GetProperty("nombre").GetString() ?? "video.mjs");
                    break;
                case "codigoMontar" when OwnWindow:
                    result = await CodeBuildAsync(root.GetProperty("codigo").GetString()!, CodePath(root));
                    break;
                case "agentSettings":
                    result = AgentSettings();
                    break;
                case "agentSaveSettings":
                    result = AgentSaveSettings(root);
                    break;
                case "agentModels":
                    result = await AgentModelsAsync(root);
                    break;
                case "agentTranslate":
                    result = await AgentTranslateAsync(root);
                    break;
                case "agentPick":
                    result = AgentPick(root);
                    break;
                case "agentDrop":
                    // Lo soltado sobre la pantalla del agente: solo las rutas, para pasárselas como material.
                    result = AgentGive(dropped());
                    break;
                case "agentThumbs":
                    result = AgentThumbs(root);
                    break;
                case "agentStart":
                    result = await AgentStartAsync(root);
                    break;
                case "agentSay":
                    AgentSay(root.GetProperty("texto").GetString() ?? "");
                    break;
                case "agentStop":
                    AgentStop();
                    break;
                case "agentProject":
                    result = AgentProject(root.GetProperty("ruta").GetString()!);
                    break;
                case "agentOpen":
                    result = AgentOpen(root.GetProperty("ruta").GetString()!);
                    break;
                case "svgReply" when Served:
                    BrowserDrew(root);
                    return;
                // Una IA que maneja el navegador: las mismas órdenes que por el canal de la aplicación (ia.ts).
                case "aiOrder" when Served:
                    // Como las del canal de la aplicación: solo los clics marcan que la IA toca la ventana (AllowedAsync).
                    var aiOrder = root.GetProperty("order");
                    if (ScreenOrders.Contains(aiOrder.GetProperty("orden").GetString() ?? ""))
                        throw new InvalidOperationException("En el navegador, las capturas, los clics y el teclado los haces con tus propias herramientas; «donde» y «controles» dicen dónde está cada cosa.");
                    result = await AiAsync(aiOrder);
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
                    result = projects.Duplicate(root.GetProperty("project").GetString()!);
                    break;
                case "deleteProject":
                    projects.Delete(root.GetProperty("project").GetString()!);
                    break;
                case "importProject":
                    result = ImportProject();
                    break;
                case "recoverProject":
                    result = RecoverProject();
                    break;
                case "startupProject":
                    result = StartupProject();
                    break;
                case "stillsJob" when Stills || Persistent:
                    if (Persistent)
                    {
                        result = NextPainterJob();
                        break;
                    }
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
                case "stillsSave" when Stills || Persistent:
                    var picture = root.GetProperty("data").GetString()!;
                    await File.WriteAllBytesAsync(
                        Path.Combine(StillsFolder(), $"cuadro-{root.GetProperty("index").GetInt32() + 1:000}.png"),
                        Convert.FromBase64String(picture[(picture.IndexOf(',') + 1)..]));
                    break;
                case "stillsDone" when Stills || Persistent:
                    StillsEnd(root.GetProperty("error").GetString() ?? "");
                    if (!Persistent)
                    {
                        Close();
                        return;
                    }
                    break;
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
                case "crash" when Selftest:
                    crashNote = root.GetProperty("note").GetString();
                    CrashWeb(whole: root.GetProperty("what").GetString() == "navegador");
                    return;
                case "crashNote" when Selftest:
                    result = crashNote;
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
            if (kind == "export") ExportEnded(page != loadedPage, result, null);
            if (page == loadedPage || kind == "recoverProject") Post(new { type = "reply", id, result });
        }
        catch (Exception error)
        {
            // Solo el tipo y el mensaje: lo que la persona hizo mal (una carpeta que no existe) no es un fallo de la aplicación.
            Registro.Escribir("orden", $"{error.GetType().Name}: {error.Message}");
            if (kind == "export") ExportEnded(page != loadedPage, null, error.Message);
            if (page == loadedPage) Post(new { type = "reply", id, error = error.Message });
        }
    }

    /// <summary>Un SVG lo dibuja la propia interfaz (ui/src/media/svg.ts) y devuelve el PNG.</summary>
    private async Task<byte[]> RasterizeSvgAsync(string base64)
    {
        if (Served) return await RasterizeInBrowserAsync(base64);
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
                failed.Add($"{Path.GetFileName(path)}: los archivos .primecut se abren con Ctrl+Mayús+O.");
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

    private async Task<object> TranscribeAsync(JsonElement request)
    {
        if (!SpeechModel.Ready) throw new InvalidOperationException("Falta el modelo de voz.");
        var mix = Mix(request.GetProperty("sound"));
        var language = request.GetProperty("language").GetString()!;
        var timed = request.TryGetProperty("words", out var wanted) && wanted.GetBoolean();
        var cuts = request.TryGetProperty("cuts", out var marks) ? marks.EnumerateArray().Select(c => c.GetDouble()).ToArray() : [];
        var work = Directory.CreateTempSubdirectory("primecut-voz-").FullName;
        try
        {
            return await Task.Run(async () =>
            {
                var wav = Path.Combine(work, "voz.wav");
                await AudioRenderer.RenderAsync(mix, Path.Combine(work, "mezcla"), ["-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", wav], closing.Token);
                var speech = await MediaTools.SpeechAsync(wav, closing.Token);
                var chunks = new List<object>();
                foreach (var (from, to) in MediaTools.SpeechChunks(speech, cuts))
                {
                    // Un poco de aire a cada lado para no comerse la primera sílaba, sin entrar en otra toma.
                    var start = Math.Max(cuts.Where(c => c <= from + 0.001).DefaultIfEmpty(0).Max(), from - 0.2);
                    var end = Math.Min(cuts.Where(c => c >= to - 0.001).DefaultIfEmpty(double.MaxValue).Min(), to + 0.2);
                    var part = Path.Combine(work, $"trozo{chunks.Count}.wav");
                    await FFmpeg.RunAsync(
                        ["-ss", FFmpeg.Seconds(start), "-t", FFmpeg.Seconds(end - start), "-i", wav, "-c:a", "pcm_s16le", part], closing.Token);
                    var srt = await MediaTools.TranscribeAsync(
                        part, SpeechModel.FilePath, language, Path.ChangeExtension(part, ".srt"), closing.Token);
                    // Una segunda pasada con el instante de cada trozo.
                    var words = timed
                        ? await MediaTools.TranscribeAsync(part, SpeechModel.FilePath, language, Path.ChangeExtension(part, ".words.srt"), closing.Token, words: true)
                        : "";
                    chunks.Add(new { from = start, to = end, srt, words });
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
    private static List<string> InstalledFonts() => SystemFonts.Families().Select(f => f.Name).ToList();

    private void ConfirmClose(object? sender, CancelEventArgs e)
    {
        // Si la interfaz no respondiera, cerrar por segunda vez sale igualmente.
        if ((export is null && !guardClose) || closeAfterExport || askedToClose || Selftest || Headless || !OwnWindow)
        {
            export?.Cancel();
            return;
        }
        e.Cancel = true;
        askedToClose = true;
        Post(new { type = "confirmClose" });
    }

    private void Post(object message)
    {
        var json = JsonSerializer.Serialize(message, Json);
        if (browser is not null) browser.Send(json);
        else Web.CoreWebView2?.PostWebMessageAsJson(json);
    }

    [DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(IntPtr window, int attribute, ref int value, int size);

    private void TitleBar(bool dark)
    {
        // En Mac no hay barra de Windows que teñir (la ventana es la de mac/).
        if (!OperatingSystem.IsWindows()) return;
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
