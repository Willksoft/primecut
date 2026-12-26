using System.Diagnostics;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Win32;

namespace PrimeCut.App;

/// <summary>
/// La pantalla «Agente»: lanza el harness (agent/harness) en un proceso aparte, le pasa lo que la
/// persona escribe mientras trabaja y cuenta a la interfaz lo que va haciendo. El agente trabaja
/// siempre en su carpeta (Documentos\Prime Cut Pro\Harness): sobre una copia, nunca sobre el
/// proyecto abierto. La clave del modelo se guarda cifrada para este usuario de Windows y solo
/// viaja al proceso, en su variable de entorno: la interfaz nunca la vuelve a ver.
/// </summary>
public partial class MainWindow
{
    private Process? agentRun;
    /// <summary>Lee lo que cuenta el encargo en marcha; al acabar, el proceso está cerrado y sus archivos temporales borrados.</summary>
    private Task agentReading = Task.CompletedTask;
    /// <summary>El encargo ya entregó: a su proceso solo le falta cerrarse.</summary>
    private bool agentEnded;
    private readonly List<string> agentTemporary = [];

    /// <summary>Los proveedores que se ofrecen y la variable donde cada uno espera su clave (como agent/harness/modelos.ts).</summary>
    private static readonly (string Id, string Name, string Variable)[] AgentProviders =
    [
        ("opencode-go", "OpenCode Go", "OPENCODE_API_KEY"),
        ("opencode", "OpenCode Zen", "OPENCODE_API_KEY"),
        ("anthropic", "Anthropic", "ANTHROPIC_API_KEY"),
        ("openai", "OpenAI", "OPENAI_API_KEY"),
        ("deepseek", "DeepSeek", "DEEPSEEK_API_KEY"),
        ("openrouter", "OpenRouter", "OPENROUTER_API_KEY"),
        ("google", "Google", "GEMINI_API_KEY"),
        ("groq", "Groq", "GROQ_API_KEY"),
        ("mistral", "Mistral", "MISTRAL_API_KEY"),
        ("xai", "xAI", "XAI_API_KEY"),
    ];

    /// <summary>Los que se pueden elegir: en las autopruebas también el guion fijo, sin red ni clave.</summary>
    private IEnumerable<(string Id, string Name, string Variable)> AgentChoices => Selftest ? [.. AgentProviders, ("simulado", "Simulado", "")] : AgentProviders;

    private const string AgentDefaultProvider = "opencode-go";
    private const string AgentDefaultModel = "deepseek-v4.1-flash";

    private string AgentSettingsFile => Selftest
        ? Path.Combine(Path.GetDirectoryName(Path.GetFullPath(arguments[3]))!, "agente-ajustes.json")
        : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Prime Cut Pro", "agente.json");

    /// <summary>Donde trabaja el agente: una carpeta nueva por encargo.</summary>
    private string AgentFolder => Selftest
        ? Path.Combine(Path.GetDirectoryName(Path.GetFullPath(arguments[3]))!, "agente")
        : Path.Combine(ProjectFiles.DefaultFolder, "Harness");

    /// <summary>El harness: el que viaja con la aplicación, el que se indique o el del código.</summary>
    private static string? HarnessScript()
    {
        if (Environment.GetEnvironmentVariable("PRIMECUT_HARNESS") is { Length: > 0 } given && File.Exists(given)) return given;
        var installed = Path.Combine(AgentParts.Folder, "harness.mjs");
        var source = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", "..", "agent", "harness", "cli.ts"));
        return File.Exists(installed) ? installed : File.Exists(source) ? source : null;
    }

    private JsonObject AgentSettingsRead()
    {
        try
        {
            return File.Exists(AgentSettingsFile) && JsonNode.Parse(File.ReadAllText(AgentSettingsFile)) is JsonObject read ? read : [];
        }
        catch (Exception e) when (e is IOException or JsonException or UnauthorizedAccessException)
        {
            // Unos ajustes rotos no pueden impedir usar el agente: se empieza de cero.
            return [];
        }
    }

    private string? AgentKey(JsonObject settings, string variable)
    {
        if (settings["claves"]?[variable]?.GetValue<string>() is not { Length: > 0 } stored) return null;
        try
        {
            return Encoding.UTF8.GetString(ProtectedData.Unprotect(Convert.FromBase64String(stored), null, DataProtectionScope.CurrentUser));
        }
        catch (Exception e) when (e is CryptographicException or FormatException)
        {
            // Cifrada por otro usuario u otro equipo: como si no estuviera.
            return null;
        }
    }

    /// <summary>Lo que enseña la pantalla: proveedor, modelo y si hay clave (nunca la clave).</summary>
    private object AgentSettings()
    {
        var settings = AgentSettingsRead();
        return new
        {
            available = HarnessScript() is not null,
            proveedor = settings["proveedor"]?.GetValue<string>() ?? AgentDefaultProvider,
            modelo = settings["modelo"]?.GetValue<string>() ?? AgentDefaultModel,
            nombreModelo = settings["nombreModelo"]?.GetValue<string>(),
            proveedores = AgentChoices.Select(p => new
            {
                id = p.Id,
                nombre = p.Name,
                variable = p.Variable,
                guardada = p.Variable.Length > 0 && AgentKey(settings, p.Variable) is not null,
                entorno = p.Variable.Length == 0 || !string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable(p.Variable)),
            }),
        };
    }

    private object AgentSaveSettings(JsonElement root)
    {
        var provider = root.GetProperty("proveedor").GetString() ?? "";
        var found = AgentChoices.FirstOrDefault(p => p.Id == provider);
        if (found.Id is null) throw new ArgumentException("Proveedor no válido.");
        var model = (root.GetProperty("modelo").GetString() ?? "").Trim();
        if (model.Length is 0 or > 120 || model.Any(char.IsControl)) throw new ArgumentException("Escribe el nombre del modelo.");
        var settings = AgentSettingsRead();
        settings["proveedor"] = provider;
        settings["modelo"] = model;
        // El nombre con que se enseña (sin guiones); el de verdad es «modelo».
        var shown = root.TryGetProperty("nombre", out var named) && named.ValueKind == JsonValueKind.String ? named.GetString()!.Trim() : "";
        if (shown.Length is > 0 and <= 120 && !shown.Any(char.IsControl)) settings["nombreModelo"] = shown;
        else settings.Remove("nombreModelo");
        // Sin «clave», la guardada se queda; vacía, se borra.
        if (found.Variable.Length > 0 && root.TryGetProperty("clave", out var key) && key.ValueKind == JsonValueKind.String)
        {
            var keys = settings["claves"] as JsonObject ?? [];
            var text = key.GetString()!.Trim();
            if (text.Length == 0) keys.Remove(found.Variable);
            else keys[found.Variable] = Convert.ToBase64String(ProtectedData.Protect(Encoding.UTF8.GetBytes(text), null, DataProtectionScope.CurrentUser));
            settings["claves"] = keys;
        }
        Directory.CreateDirectory(Path.GetDirectoryName(AgentSettingsFile)!);
        File.WriteAllText(AgentSettingsFile, settings.ToJsonString());
        return AgentSettings();
    }

    /// <summary>
    /// Los modelos de un proveedor para la clave recién pegada (o la guardada): se los pregunta el harness
    /// (<c>--modelos</c>) y, si no contesta, da su catálogo. La clave solo viaja al proceso, en su variable.
    /// </summary>
    private async Task<JsonNode?> AgentModelsAsync(JsonElement root)
    {
        var provider = root.GetProperty("proveedor").GetString() ?? "";
        var found = AgentChoices.FirstOrDefault(p => p.Id == provider);
        if (found.Id is null) throw new ArgumentException("Proveedor no válido.");
        var script = HarnessScript() ?? throw new InvalidOperationException("Esta instalación no trae el agente.");
        var pasted = root.TryGetProperty("clave", out var given) && given.ValueKind == JsonValueKind.String ? given.GetString()!.Trim() : "";
        var key = pasted.Length > 0 ? pasted : found.Variable.Length > 0 ? AgentKey(AgentSettingsRead(), found.Variable) : null;
        return await AgentOnceAsync([script, "--modelos", "--proveedor", provider], found.Variable, key, TimeSpan.FromSeconds(30),
            "El proveedor tardó demasiado en dar sus modelos.", "No se pudo leer la lista de modelos.");
    }

    /// <summary>
    /// Traduce las frases de los subtítulos con el modelo elegido en Agentes (<c>--traducir</c>): el proveedor recibe
    /// esas frases y nada más del proyecto.
    /// </summary>
    private async Task<JsonNode?> AgentTranslateAsync(JsonElement root)
    {
        var script = HarnessScript() ?? throw new InvalidOperationException("Esta instalación no trae el agente.");
        var (provider, model, variable, key) = AgentChosen();
        var request = JsonSerializer.Serialize(new
        {
            idioma = root.GetProperty("idioma").GetString() ?? "",
            lineas = root.GetProperty("lineas").EnumerateArray().Select(l => l.GetString() ?? "").ToArray(),
        });
        var file = AgentTemporary(".json", request);
        try
        {
            return await AgentOnceAsync([script, "--traducir", file, "--proveedor", provider, "--modelo", model], variable, key, TimeSpan.FromMinutes(15),
                "La IA tardó demasiado en traducir. Vuelve a probar.", "No se pudieron traducir los subtítulos.");
        }
        finally
        {
            File.Delete(file);
        }
    }

    /// <summary>El modelo elegido y su clave; si falta la clave, dice cómo ponerla.</summary>
    private (string Provider, string Model, string Variable, string? Key) AgentChosen()
    {
        var settings = AgentSettingsRead();
        var provider = settings["proveedor"]?.GetValue<string>() ?? AgentDefaultProvider;
        var model = settings["modelo"]?.GetValue<string>() ?? AgentDefaultModel;
        var chosen = AgentChoices.FirstOrDefault(p => p.Id == provider);
        if (chosen.Id is null) throw new InvalidOperationException("Elige el modelo del agente.");
        var key = chosen.Variable.Length > 0 ? AgentKey(settings, chosen.Variable) : null;
        if (key is null && chosen.Variable.Length > 0 && string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable(chosen.Variable)))
            throw new InvalidOperationException($"Falta la clave de {chosen.Name}: pulsa el modelo, abajo, y pégala.");
        return (provider, model, chosen.Variable, key);
    }

    /// <summary>Lanza el harness para una sola cosa y lee la línea JSON que escribe. La clave solo viaja en su variable.</summary>
    private async Task<JsonNode?> AgentOnceAsync(string[] words, string variable, string? key, TimeSpan most, string late, string failed)
    {
        var node = await NodeRuntime.EnsureAsync(closing.Token);
        var start = new ProcessStartInfo(node.path)
        {
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            StandardOutputEncoding = Encoding.UTF8,
            StandardErrorEncoding = Encoding.UTF8,
        };
        foreach (var word in words) start.ArgumentList.Add(word);
        if (key is not null) start.Environment[variable] = key;
        using var process = Process.Start(start) ?? throw new InvalidOperationException("No se pudo lanzar el agente.");
        var output = process.StandardOutput.ReadToEndAsync();
        var errors = process.StandardError.ReadToEndAsync();
        using var limit = new CancellationTokenSource(most);
        try
        {
            await process.WaitForExitAsync(limit.Token);
        }
        catch (OperationCanceledException)
        {
            process.Kill(entireProcessTree: true);
            throw new InvalidOperationException(late);
        }
        var line = (await output).Split('\n', StringSplitOptions.RemoveEmptyEntries).LastOrDefault()?.Trim();
        if (process.ExitCode != 0 || line is null) throw new InvalidOperationException((await errors).Trim() is { Length: > 0 } why ? why : failed);
        return JsonNode.Parse(line);
    }

    /// <summary>La persona elige un video de referencia o su material (logo, fotos, música).</summary>
    /// <summary>Lo que la persona eligió o soltó para el agente en esta sesión: solo de eso se enseñan miniaturas.</summary>
    private readonly HashSet<string> agentGiven = new(StringComparer.OrdinalIgnoreCase);

    private string[] AgentGive(IEnumerable<string> paths)
    {
        var list = paths.Where(File.Exists).ToArray();
        foreach (var p in list) agentGiven.Add(Path.GetFullPath(p));
        return list;
    }

    private static readonly string[] AgentPictures = [".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".svg"];

    /// <summary>Miniaturas del material de un encargo: la dirección de cada imagen dada por la persona (o de la carpeta del agente), o null.</summary>
    private JsonArray AgentThumbs(JsonElement root)
    {
        var result = new JsonArray();
        foreach (var item in root.GetProperty("rutas").EnumerateArray())
        {
            var p = item.GetString() ?? "";
            var ok = p.Length > 0 && File.Exists(p) && AgentPictures.Contains(Path.GetExtension(p).ToLowerInvariant())
                && (agentGiven.Contains(Path.GetFullPath(p)) || AgentWithin(p));
            result.Add(ok ? (JsonNode)server.Add(p) : null);
        }
        return result;
    }

    private string[] AgentPick(JsonElement root)
    {
        var reference = root.GetProperty("kind").GetString() == "referencia";
        var dialog = new OpenFileDialog
        {
            Multiselect = !reference,
            Title = reference ? Idioma.T("Video de referencia", "Reference video") : Idioma.T("Logo, fotos o música", "Logo, photos or music"),
            Filter = reference
                ? "Videos|*.mp4;*.mov;*.m4v;*.webm;*.mkv|" + Idioma.T("Todos", "All") + "|*.*"
                : Idioma.T("Imágenes, audio y video", "Images, audio and video") + "|*.png;*.jpg;*.jpeg;*.webp;*.svg;*.gif;*.mp3;*.wav;*.m4a;*.aac;*.flac;*.ogg;*.mp4;*.mov;*.webm|" + Idioma.T("Todos", "All") + "|*.*",
        };
        return dialog.ShowDialog(this) == true ? AgentGive(dialog.FileNames) : [];
    }

    private bool AgentWithin(string path)
    {
        var folder = Path.GetFullPath(AgentFolder).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
        return Path.GetFullPath(path).StartsWith(folder, StringComparison.OrdinalIgnoreCase);
    }

    /// <summary>Un proyecto que hizo el agente (solo de su carpeta), como texto JSON.</summary>
    private JsonNode? AgentProject(string path)
    {
        if (!AgentWithin(path) || !path.EndsWith(".primecut", StringComparison.OrdinalIgnoreCase) || !File.Exists(path))
            throw new InvalidOperationException("Ese video no es del agente.");
        return JsonNode.Parse(File.ReadAllText(path));
    }

    /// <summary>«Abrir en el editor»: el proyecto del agente entra en «Tus videos» como uno más.</summary>
    private object AgentOpen(string path)
    {
        AgentProject(path);
        var id = projects.Import(path);
        return new { id, project = projects.Open(id) };
    }

    private static string AgentTemporary(string extension, string text)
    {
        var folder = Directory.CreateDirectory(Path.Combine(Path.GetTempPath(), "PrimeCutPro-agente")).FullName;
        var file = Path.Combine(folder, $"{Guid.NewGuid():N}{extension}");
        File.WriteAllText(file, text);
        return file;
    }

    /// <summary>Un encargo cada vez. El que ya entregó puede tardar un momento en cerrarse: se le espera, no se rechaza el siguiente.</summary>
    private async Task AgentFreeAsync()
    {
        if (agentRun is not { } last) return;
        if (!agentEnded && !last.HasExited) throw new InvalidOperationException("El agente ya está trabajando: espera a que termine o páralo.");
        await Task.WhenAny(agentReading, Task.Delay(TimeSpan.FromSeconds(10), closing.Token));
        if (agentRun != last) return;
        AgentClose();
        await Task.WhenAny(agentReading, Task.Delay(TimeSpan.FromSeconds(5), closing.Token));
    }

    private static string Slug(string text)
    {
        var plain = new string(text.Normalize(NormalizationForm.FormD).Where(c => char.GetUnicodeCategory(c) != System.Globalization.UnicodeCategory.NonSpacingMark).ToArray()).ToLowerInvariant();
        var dashed = string.Join('-', new string([.. plain.Select(c => char.IsAsciiLetterOrDigit(c) ? c : ' ')]).Split(' ', StringSplitOptions.RemoveEmptyEntries));
        return (dashed.Length > 30 ? dashed[..30].TrimEnd('-') : dashed) is { Length: > 0 } done ? done : "encargo";
    }

    private async Task<object> AgentStartAsync(JsonElement root)
    {
        await AgentFreeAsync();
        var request = (root.GetProperty("encargo").GetString() ?? "").Trim();
        if (request.Length == 0) throw new InvalidOperationException("Escribe qué video quieres.");
        var script = HarnessScript() ?? throw new InvalidOperationException("Esta instalación no trae el agente.");
        var (provider, model, variable, key) = AgentChosen();
        var node = await NodeRuntime.EnsureAsync(closing.Token);
        await AgentFreeAsync();

        // Una carpeta nueva por encargo, que el harness usa tal cual.
        var work = Path.Combine(AgentFolder, $"{DateTime.Now:yyyyMMdd-HHmmss}-{Slug(request)}");
        for (var n = 2; Directory.Exists(work); n++) work = Path.Combine(AgentFolder, $"{DateTime.Now:yyyyMMdd-HHmmss}-{Slug(request)}-{n}");
        // Un encargo que empieza por «-» se leería como una opción.
        string Temporary(string extension, string text)
        {
            var file = AgentTemporary(extension, text);
            agentTemporary.Add(file);
            return file;
        }
        List<string> words = [script, request.StartsWith('-') ? " " + request : request, "--json", "--escuchar", "--proveedor", provider, "--modelo", model, "--salida", work];
        if (root.TryGetProperty("baseRuta", out var basePath) && basePath.GetString() is { Length: > 0 } previous)
        {
            AgentProject(previous);
            words.AddRange(["--base", previous]);
        }
        else if (root.TryGetProperty("base", out var open) && open.ValueKind == JsonValueKind.Object)
            words.AddRange(["--base", Temporary(".primecut", open.GetRawText())]);
        if (root.TryGetProperty("nombre", out var name) && name.GetString() is { Length: > 0 } called) words.AddRange(["--nombre", called]);
        if (root.TryGetProperty("historial", out var history) && history.ValueKind == JsonValueKind.Array && history.GetArrayLength() > 0)
            words.AddRange(["--historial", Temporary(".json", history.GetRawText())]);
        if (root.TryGetProperty("referencia", out var reference) && reference.GetString() is { Length: > 0 } video)
        {
            if (!File.Exists(video)) throw new InvalidOperationException($"No existe {video}.");
            words.AddRange(["--referencia", video]);
        }
        if (root.TryGetProperty("archivos", out var files) && files.ValueKind == JsonValueKind.Array)
            foreach (var file in files.EnumerateArray().Select(f => f.GetString() ?? ""))
            {
                if (!File.Exists(file)) throw new InvalidOperationException($"No existe {file}.");
                words.AddRange(["--archivo", file]);
            }

        var start = new ProcessStartInfo(node.path)
        {
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardInput = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            StandardInputEncoding = new UTF8Encoding(false),
            StandardOutputEncoding = Encoding.UTF8,
            StandardErrorEncoding = Encoding.UTF8,
        };
        foreach (var word in words) start.ArgumentList.Add(word);
        if (key is not null) start.Environment[variable] = key;
        // Los cuadros los pinta esta misma aplicación.
        if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable("PRIMECUT_APP")) && Environment.ProcessPath is { } self) start.Environment["PRIMECUT_APP"] = self;
        var process = Process.Start(start) ?? throw new InvalidOperationException("No se pudo lanzar el agente.");
        agentRun = process;
        agentEnded = false;
        var errors = new StringBuilder();
        process.ErrorDataReceived += (_, e) =>
        {
            if (e.Data is not null && errors.Length < 8000) errors.AppendLine(e.Data);
        };
        process.BeginErrorReadLine();
        agentReading = Task.Run(() => AgentReadAsync(process, errors));
        return new { carpeta = work, proveedor = AgentChoices.First(p => p.Id == provider).Name, modelo = model };
    }

    /// <summary>Cada línea es un evento del harness: se le añade lo que la interfaz no puede leer sola y se le pasa.</summary>
    private async Task AgentReadAsync(Process process, StringBuilder errors)
    {
        var ended = false;
        while (await process.StandardOutput.ReadLineAsync() is { } line)
        {
            JsonObject? item;
            try
            {
                item = JsonNode.Parse(line) as JsonObject;
            }
            catch (JsonException)
            {
                // Una línea que no es un evento (un aviso suelto): no se enseña.
                continue;
            }
            if (item is null) continue;
            var kind = item["tipo"]?.GetValue<string>();
            ended |= kind == "fin";
            await Dispatcher.InvokeAsync(() =>
            {
                // Las imágenes que miró el agente, para enseñarlas; solo las de su carpeta.
                if (kind == "resultado" && item["rutas"] is JsonArray paths)
                    item["urls"] = new JsonArray([.. paths.Select(p => p?.GetValue<string>()).OfType<string>()
                        .Where(p => File.Exists(p) && AgentWithin(p)).Select(p => (JsonNode)server.Add(p))]);
                if (kind == "cambio" && item["proyecto"]?.GetValue<string>() is { } changed)
                {
                    try
                    {
                        item["datos"] = AgentProject(changed);
                    }
                    catch (Exception e) when (e is IOException or JsonException or InvalidOperationException)
                    {
                        // A medio escribir o ilegible: el siguiente cambio lo traerá.
                    }
                }
                agentEnded = ended;
                Post(new { type = "agent", evento = item });
            });
        }
        await process.WaitForExitAsync();
        var code = process.ExitCode;
        var why = errors.ToString().Trim();
        await Dispatcher.InvokeAsync(() =>
        {
            if (!ended) Post(new { type = "agent", evento = new { tipo = "salida", codigo = code, error = why.Length > 0 ? why[^Math.Min(why.Length, 1200)..] : "El agente se cerró sin avisar." } });
            if (agentRun == process) agentRun = null;
            foreach (var file in agentTemporary.ToList())
            {
                try
                {
                    File.Delete(file);
                    agentTemporary.Remove(file);
                }
                catch (IOException)
                {
                    // Ocupado: se queda en la carpeta temporal y Windows la limpia.
                }
            }
        });
        process.Dispose();
    }

    /// <summary>Lo que la persona escribe mientras trabaja le llega al modelo entre ronda y ronda.</summary>
    private void AgentSay(string text)
    {
        if (agentRun is not { HasExited: false } running) throw new InvalidOperationException("El agente no está trabajando.");
        if (text.Trim().Length == 0) return;
        running.StandardInput.WriteLine(JsonSerializer.Serialize(new { tipo = "correccion", texto = text.Trim() }));
        running.StandardInput.Flush();
    }

    /// <summary>Parar: termina lo que tenga en marcha y entrega lo hecho; si no responde, se corta.</summary>
    private void AgentStop()
    {
        if (agentRun is not { HasExited: false } running) return;
        try
        {
            running.StandardInput.WriteLine("{\"tipo\":\"cancelar\"}");
            running.StandardInput.Flush();
        }
        catch (IOException)
        {
            // Ya no escucha: se corta abajo.
        }
        _ = Task.Delay(TimeSpan.FromSeconds(90)).ContinueWith(_ =>
        {
            try
            {
                if (!running.HasExited) running.Kill(entireProcessTree: true);
            }
            catch (InvalidOperationException)
            {
                // Ya terminó y se soltó.
            }
        }, TaskScheduler.Default);
    }

    /// <summary>Al cerrar la ventana, el agente se para (lo hecho queda en su carpeta).</summary>
    private void AgentClose()
    {
        try
        {
            if (agentRun is { HasExited: false } running) running.Kill(entireProcessTree: true);
        }
        catch (InvalidOperationException)
        {
            // Ya había terminado.
        }
    }
}
