using System.IO;
using System.Text.Json;
using System.Windows;

namespace PrimeCut.App;

/// <summary>
/// Las órdenes de la IA sobre la ventana abierta. Lo que es del proyecto lo hace la interfaz con las
/// mismas funciones que sus botones; aquí van la foto de la ventana, el ratón y el teclado.
/// </summary>
public partial class MainWindow
{
    private AiBridge? ai;
    private readonly Dictionary<int, TaskCompletionSource<JsonElement>> aiWaiting = [];
    private int aiRequest;

    /// <summary>La consola para agentes: la que viaja con la aplicación o la del código; null si no está.</summary>
    private static string? AgentScript()
    {
        var installed = Path.Combine(AgentParts.Folder, "primecut.mjs");
        var source = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", "..", "agent", "cli.ts"));
        return File.Exists(installed) ? installed : File.Exists(source) ? source : null;
    }

    private static bool HasProgram(string name) =>
        File.Exists(Path.Combine(AppContext.BaseDirectory, name)) ||
        (Environment.GetEnvironmentVariable("PATH") ?? "").Split(Path.PathSeparator, StringSplitOptions.RemoveEmptyEntries)
            .Any(folder => File.Exists(Path.Combine(folder.Trim('"'), name)));

    /// <summary>
    /// En la autoprueba los editores se buscan y se escriben en una carpeta junto al informe: nunca en
    /// la configuración de quien ejecuta la prueba.
    /// </summary>
    private Dictionary<string, string>? EditorHome()
    {
        if (!Selftest) return null;
        var home = Directory.CreateDirectory(Path.Combine(Path.GetDirectoryName(Path.GetFullPath(arguments[3]))!, "casa")).FullName;
        Directory.CreateDirectory(Path.Combine(home, ".codex"));
        return new() { ["USERPROFILE"] = home, ["HOME"] = home, ["APPDATA"] = Path.Combine(home, "datos") };
    }

    private async Task<string> AgentAsync(params string[] words)
    {
        var script = AgentScript() ?? throw new InvalidOperationException("Esta instalación no trae la parte para IA.");
        var node = await NodeRuntime.EnsureAsync(closing.Token);
        var (code, output, errors) = await NodeRuntime.RunAsync(node.path, [script, .. words], EditorHome(), TimeSpan.FromSeconds(60));
        if (code != 0) throw new InvalidOperationException(errors.Trim() is { Length: > 0 } why ? why : "No se pudo.");
        return output.Trim();
    }

    /// <summary>Lo que enseña Ajustes → Agentes: si está Node, FFmpeg y qué editores hay.</summary>
    private async Task<object> AiStatusAsync()
    {
        var node = await NodeRuntime.FindAsync();
        var script = AgentScript();
        JsonElement? editors = null;
        if (node is not null && script is not null)
        {
            using var listed = JsonDocument.Parse(await AgentAsync("config", "--estado"));
            editors = listed.RootElement.Clone();
        }
        return new
        {
            node,
            available = script is not null,
            nodeVersion = NodeRuntime.Version,
            nodeMegabytes = NodeRuntime.Megabytes,
            ffmpeg = HasProgram(SystemShell.Program("ffmpeg")),
            editors,
        };
    }

    /// <summary>
    /// En la de la Store, los programas de IA conectados antes de la 1.10 apuntan a la carpeta de una versión que ya no está:
    /// se les pone la ruta fija. Si no hay ninguno, no se toca ni se descarga nada.
    /// </summary>
    private async Task AiRepairAsync()
    {
        try
        {
            _ = AgentParts.Folder;
            if (!AgentParts.Moved || !AiConfigs().Any(PointsToStore)) return;
            Registro.Escribir("ia", await AgentAsync("config", "--reparar"));
        }
        catch (Exception e) when (e is IOException or InvalidOperationException or UnauthorizedAccessException or OperationCanceledException)
        {
            Registro.Escribir("ia", $"No se pudo poner al día la conexión de las IA: {e.Message}");
        }
    }

    /// <summary>Los archivos de agent/setup.ts (TARGETS).</summary>
    private static IEnumerable<string> AiConfigs()
    {
        var home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        var roaming = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
        return
        [
            Path.Combine(home, ".claude.json"), Path.Combine(roaming, "Claude", "claude_desktop_config.json"), Path.Combine(home, ".codex", "config.toml"),
            Path.Combine(home, ".gemini", "settings.json"), Path.Combine(home, ".gemini", "config", "mcp_config.json"), Path.Combine(home, ".cursor", "mcp.json"),
            Path.Combine(roaming, "Code", "User", "mcp.json"), Path.Combine(home, ".codeium", "windsurf", "mcp_config.json"), Path.Combine(home, ".config", "opencode", "opencode.json"),
        ];
    }

    private static bool PointsToStore(string file) =>
        File.Exists(file) && File.ReadAllText(file).Contains("/WindowsApps/WillkSoft.PrimeCutPro_", StringComparison.OrdinalIgnoreCase);

    private static bool ValidEditor(string editor) =>
        editor.Length > 0 && editor.All(c => char.IsAsciiLetter(c) || c == '-') && !editor.StartsWith('-');

    /// <summary>Escribe la configuración de ese editor para que vea la aplicación. Lo pide la persona.</summary>
    private Task<string> AiConnectAsync(string editor) =>
        ValidEditor(editor) ? AgentAsync("config", editor, "--escribir") : throw new ArgumentException("Editor no válido.");

    /// <summary>Lo que hay que pegar en el editor, sin escribir nada: para la ventana «Agentes».</summary>
    private Task<JsonElement> AiConfigAsync(string editor) =>
        ValidEditor(editor) ? AgentJsonAsync("config", editor, "--datos") : throw new ArgumentException("Editor no válido.");

    /// <summary>Las guías y skills que se le pueden pegar a un agente (lista cerrada).</summary>
    private static readonly string[] AiGuides = ["instrucciones", "primecut", "estandares", "lecciones", "promo-primecut"];

    private Task<JsonElement> AiGuideAsync(string name) =>
        AiGuides.Contains(name) ? AgentJsonAsync("config", "--guia", name) : throw new ArgumentException("Guía no válida.");

    private async Task<JsonElement> AgentJsonAsync(params string[] words)
    {
        using var parsed = JsonDocument.Parse(await AgentAsync(words));
        return parsed.RootElement.Clone();
    }

    /// <summary>Hace nada que la IA tocó la ventana: lo que se pida ahora es cosa suya.</summary>
    private DateTime aiTouched = DateTime.MinValue;

    private bool AiActing => DateTime.UtcNow - aiTouched < TimeSpan.FromSeconds(3);

    /// <summary>
    /// Lo que abre una ventana de Windows (la IA no puede usarla y se quedaría en la pantalla) y lo
    /// que cambia sus propios permisos o configuraciones: eso solo lo hace la persona.
    /// </summary>
    private static readonly HashSet<string> OnlyPeople =
        ["import", "chooseFolder", "saveText", "saveFile","saveCopy", "soundAdd", "soundAddFolder", "importProject", "pickPicture", "pickOutput", "collect", "pack", "aiNodeDownload", "aiConnect", "importFont", "agentStart", "agentSaveSettings", "agentModels", "agentTranslate", "agentPick", "agentDrop", "agentThumbs", "agentSay", "agentStop", "agentOpen", "openUpdate", "installUpdate", "holdUpdate", "restartToUpdate", "serverStart", "serverStop", "serverOpen",
        // Su cuenta de Google y con quién comparte: solo la persona.
        "nubeEntrar", "nubeSalir", "nubeElegir", "nubeCarpeta", "nubeInvitar", "nubePapel", "nubeQuitar", "nubeVer", "nubePublicar", "nubeElegirVideo", "nubeSubir",
        // El módulo «Código» ejecuta el .mjs con Node: desde la ventana, solo la persona (una IA tiene primecut_codigo).
        "codigoAbrir", "codigoGuardar", "codigoMontar"];

    private void SetAiControl(bool on)
    {
        // Las ventanas que trabajan solas (cuadros y tareas) no atienden a nadie. Servida al navegador, la IA usa window.primecut en la pestaña: no hace falta la tubería.
        if (Headless || Served) return;
        (ai ??= new AiBridge(AiAsync)).Set(on);
    }

    private void AiAnswered(JsonElement reply)
    {
        if (!aiWaiting.Remove(reply.GetProperty("request").GetInt32(), out var pending)) return;
        if (reply.TryGetProperty("error", out var error) && error.ValueKind == JsonValueKind.String)
            pending.SetException(new InvalidOperationException(error.GetString()));
        else pending.SetResult(reply.TryGetProperty("data", out var data) ? data.Clone() : default);
    }

    /// <summary>Se la pasa a la interfaz y espera su respuesta.</summary>
    private async Task<JsonElement> AskUiAsync(object order, int seconds = 90)
    {
        var request = ++aiRequest;
        var pending = new TaskCompletionSource<JsonElement>();
        aiWaiting[request] = pending;
        Post(new { type = "ai", request, order });
        if (await Task.WhenAny(pending.Task, Task.Delay(TimeSpan.FromSeconds(seconds))) != pending.Task)
        {
            aiWaiting.Remove(request);
            throw new TimeoutException("La aplicación no contestó a tiempo.");
        }
        return await pending.Task;
    }

    private async Task<object?> AiAsync(JsonElement order)
    {
        var what = order.GetProperty("orden").GetString() ?? "";
        switch (what)
        {
            case "captura":
                return await AiShotAsync();
            case "clic" or "doble" or "derecho":
                await AiClickAsync(Point(order, "x", "y"), what);
                return null;
            case "pulsar":
                var found = await AskUiAsync(order);
                await AiClickAsync(new Point(found.GetProperty("x").GetDouble(), found.GetProperty("y").GetDouble()), "clic");
                return found;
            case "rueda":
                var over = Point(order, "x", "y");
                await AllowedAsync(over);
                var by = order.TryGetProperty("cuanto", out var much) ? much.GetDouble() : 400;
                await DevToolsAsync("Input.dispatchMouseEvent", new { type = "mouseWheel", x = over.X, y = over.Y, deltaX = 0, deltaY = by });
                await Task.Delay(350);
                return null;
            case "arrastrar":
                await AiDragAsync(Point(order, "x", "y"), Point(order, "aX", "aY"));
                return null;
            case "escribir":
                await AllowedAsync();
                await DevToolsAsync("Input.insertText", new { text = order.GetProperty("texto").GetString() ?? "" });
                return null;
            case "tecla":
                await AllowedAsync();
                await AiKeyAsync(order.GetProperty("texto").GetString() ?? "");
                return null;
            case "importar":
                var files = order.GetProperty("rutas").EnumerateArray().Select(f => Path.GetFullPath(f.GetString() ?? "")).ToArray();
                if (files.FirstOrDefault(f => !File.Exists(f)) is { } missing) throw new InvalidOperationException($"No existe {missing}.");
                if (files.Length == 0) throw new InvalidOperationException("Faltan «rutas».");
                await ImportAsync(files);
                await Task.Delay(800);
                return new { importados = files.Length };
            case "abrirArchivo":
                var path = Path.GetFullPath(order.GetProperty("ruta").GetString() ?? "");
                if (!path.EndsWith(".primecut", StringComparison.OrdinalIgnoreCase) || !File.Exists(path))
                    throw new InvalidOperationException("No es un archivo .primecut que exista.");
                await AskUiAsync(new { orden = "antesDeAbrir" });
                var id = projects.Import(path);
                await AskUiAsync(new { orden = "cargar", id, proyecto = projects.Open(id) }, 180);
                return new { id };
            default:
                // Las acciones de la aplicación (transcribir, exportar…) pueden tardar mucho.
                var long_ = what is "acciones" or "poner" or "abrir" or "nuevo";
                return await AskUiAsync(order, long_ ? 3600 : 90);
        }
    }

    private static Point Point(JsonElement order, string x, string y) =>
        order.TryGetProperty(x, out var left) && order.TryGetProperty(y, out var top)
            ? new Point(left.GetDouble(), top.GetDouble())
            : throw new InvalidOperationException($"Faltan «{x}» e «{y}», en puntos de la captura.");

    /// <summary>La interfaz dice si ahí se puede tocar: sus propios permisos quedan fuera.</summary>
    private async Task AllowedAsync(params Point[] points)
    {
        if (WindowState == WindowState.Minimized) throw new InvalidOperationException("La ventana está minimizada: pide a la persona que la abra.");
        await AskUiAsync(new { orden = "permitido", puntos = points.Select(p => new { x = p.X, y = p.Y }) });
        aiTouched = DateTime.UtcNow;
    }

    private Task<string> DevToolsAsync(string method, object parameters) =>
        Web.CoreWebView2.CallDevToolsProtocolMethodAsync(method, JsonSerializer.Serialize(parameters));

    /// <summary>De puntos de la página (los de la captura) a los que entiende el ratón.</summary>
    private Task MouseAsync(string type, Point at, string button = "left", int buttons = 1, int count = 1) =>
        DevToolsAsync("Input.dispatchMouseEvent", new { type, x = at.X, y = at.Y, button, buttons, clickCount = count });

    private async Task AiClickAsync(Point at, string kind)
    {
        await AllowedAsync(at);
        var button = kind == "derecho" ? "right" : "left";
        var held = kind == "derecho" ? 2 : 1;
        await MouseAsync("mouseMoved", at, "none", 0, 0);
        for (var count = 1; count <= (kind == "doble" ? 2 : 1); count++)
        {
            await MouseAsync("mousePressed", at, button, held, count);
            await MouseAsync("mouseReleased", at, button, 0, count);
        }
        await Task.Delay(120);
    }

    /// <summary>
    /// Arrastra como con el ratón. Si lo que se coge es «arrastrable» (una ficha de la biblioteca),
    /// Chromium avisa con sus datos y hay que soltarlos aparte.
    /// </summary>
    private async Task AiDragAsync(Point from, Point to)
    {
        await AllowedAsync(from, to);
        var intercepted = new TaskCompletionSource<string>();
        var receiver = Web.CoreWebView2.GetDevToolsProtocolEventReceiver("Input.dragIntercepted");
        void Caught(object? sender, Microsoft.Web.WebView2.Core.CoreWebView2DevToolsProtocolEventReceivedEventArgs e) =>
            intercepted.TrySetResult(e.ParameterObjectAsJson);
        receiver.DevToolsProtocolEventReceived += Caught;
        try
        {
            await DevToolsAsync("Input.setInterceptDrags", new { enabled = true });
            await MouseAsync("mouseMoved", from, "none", 0, 0);
            await MouseAsync("mousePressed", from);
            // Varios pasos: un salto solo no se reconoce como arrastre.
            for (var step = 1; step <= 8 && !intercepted.Task.IsCompleted; step++)
            {
                var moved = MouseAsync("mouseMoved", from + (to - from) * (step / 8.0));
                if (await Task.WhenAny(moved, intercepted.Task) == moved) await Task.Delay(20);
            }
            if (await Task.WhenAny(intercepted.Task, Task.Delay(150)) == intercepted.Task)
            {
                using var caught = JsonDocument.Parse(await intercepted.Task);
                var data = caught.RootElement.GetProperty("data").Clone();
                foreach (var type in new[] { "dragEnter", "dragOver", "drop" })
                    await DevToolsAsync("Input.dispatchDragEvent", new { type, x = to.X, y = to.Y, data });
            }
            await MouseAsync("mouseReleased", to, "left", 0);
            await Task.Delay(150);
        }
        finally
        {
            receiver.DevToolsProtocolEventReceived -= Caught;
            await DevToolsAsync("Input.setInterceptDrags", new { enabled = false });
        }
    }

    private static readonly Dictionary<string, int> Keys = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Enter"] = 13, ["Escape"] = 27, ["Tab"] = 9, ["Backspace"] = 8, ["Delete"] = 46, ["Space"] = 32,
        ["ArrowLeft"] = 37, ["ArrowUp"] = 38, ["ArrowRight"] = 39, ["ArrowDown"] = 40, ["Home"] = 36, ["End"] = 35,
    };

    /// <summary>«Ctrl+Z», «Shift+ArrowLeft», «Space», «s»…</summary>
    private async Task AiKeyAsync(string combo)
    {
        var parts = combo.Split('+', StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length == 0) throw new InvalidOperationException("Di qué tecla, p. ej. «Ctrl+Z» o «Space».");
        var modifiers = 0;
        foreach (var part in parts[..^1])
            modifiers |= part.ToLowerInvariant() switch
            {
                "alt" => 1,
                "ctrl" or "control" => 2,
                "shift" or "mayus" or "mayús" => 8,
                _ => throw new InvalidOperationException($"No conozco «{part}»: usa Ctrl, Alt o Shift."),
            };
        var name = parts[^1];
        var code = Keys.TryGetValue(name, out var known) ? known
            : name.Length == 1 ? char.ToUpperInvariant(name[0])
            : throw new InvalidOperationException($"No conozco la tecla «{name}».");
        var key = name.Equals("Space", StringComparison.OrdinalIgnoreCase) ? " "
            : name.Length == 1 ? ((modifiers & 8) != 0 ? name.ToUpperInvariant() : name.ToLowerInvariant())
            : Keys.Keys.First(k => k.Equals(name, StringComparison.OrdinalIgnoreCase));
        // Con texto, además de la tecla se escribe el carácter.
        var text = (modifiers & 3) == 0 && key.Length == 1 ? key : name.Equals("Enter", StringComparison.OrdinalIgnoreCase) ? "\r" : "";
        await DevToolsAsync("Input.dispatchKeyEvent", new { type = text.Length > 0 ? "keyDown" : "rawKeyDown", key, text, modifiers, windowsVirtualKeyCode = code });
        await DevToolsAsync("Input.dispatchKeyEvent", new { type = "keyUp", key, modifiers, windowsVirtualKeyCode = code });
        await Task.Delay(80);
    }

    /// <summary>Foto de la ventana, con un punto de la imagen por cada punto de la página.</summary>
    private async Task<object> AiShotAsync()
    {
        if (WindowState == WindowState.Minimized) throw new InvalidOperationException("La ventana está minimizada: pide a la persona que la abra.");
        var size = await AskUiAsync(new { orden = "medidas" });
        double width = size.GetProperty("width").GetDouble(), height = size.GetProperty("height").GetDouble(), density = size.GetProperty("density").GetDouble();
        var answer = await DevToolsAsync("Page.captureScreenshot", new
        {
            format = "jpeg",
            quality = 85,
            // El recorte se pide sin la reducción de la interfaz; la imagen sale con un punto por punto de la página.
            clip = new { x = 0, y = 0, width = width * Web.ZoomFactor, height = height * Web.ZoomFactor, scale = 1 / density },
        });
        using var taken = JsonDocument.Parse(answer);
        return new { imagen = taken.RootElement.GetProperty("data").GetString(), ancho = width, alto = height };
    }
}
