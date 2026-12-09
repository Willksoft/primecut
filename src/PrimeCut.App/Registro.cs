using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;

namespace PrimeCut.App;

/// <summary>
/// El registro de errores de la aplicación y el informe de diagnóstico que la persona puede guardar y mandar.
/// El registro es un archivo de texto en «Prime Cut Pro\Registro» (los fallos que nadie vio, la caída de la ventana
/// web y el arranque); el informe suma datos del equipo y los últimos renglones. No lleva proyectos, nombres de
/// archivos ni nada de lo que la persona edita, y cambia su nombre de usuario por «&lt;usuario&gt;».
/// </summary>
internal static class Registro
{
    private const long MaximoBytes = 512 * 1024;
    private const int RenglonesDelInforme = 200;
    private const int InformesGuardados = 5;
    private static readonly object Candado = new();

    /// <summary>Las autopruebas y los modos sin ventana no escriben: no son una persona usando la aplicación.</summary>
    private static readonly bool Activo = Environment.GetCommandLineArgs().ElementAtOrDefault(1) is not ("--selftest" or "--cuadros" or "--tarea" or "--pintor");

    public static string Carpeta { get; } = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Prime Cut Pro", "Registro");

    private static string Archivo => Path.Combine(Carpeta, "registro.log");

    /// <summary>Añade un renglón. Con el archivo ya grande, el anterior pasa a «registro.1.log» y se empieza otro.</summary>
    public static void Escribir(string origen, string texto)
    {
        if (!Activo) return;
        try
        {
            lock (Candado)
            {
                Directory.CreateDirectory(Carpeta);
                var info = new FileInfo(Archivo);
                if (info.Exists && info.Length > MaximoBytes) File.Move(Archivo, Path.Combine(Carpeta, "registro.1.log"), overwrite: true);
                File.AppendAllText(Archivo, $"{DateTime.Now:yyyy-MM-dd HH:mm:ss} [{origen}] {texto.ReplaceLineEndings(" ⏎ ")}{Environment.NewLine}", Encoding.UTF8);
            }
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            // El registro nunca debe tirar la aplicación: sin disco o sin permiso, simplemente no se anota.
        }
    }

    public static void Excepcion(string origen, Exception? error) => Escribir(origen, error?.ToString() ?? "fallo sin detalle");

    /// <summary>Anota lo que ningún código recogió (una excepción que habría cerrado la aplicación) y el arranque.</summary>
    public static void Enganchar()
    {
        AppDomain.CurrentDomain.UnhandledException += (_, e) => Excepcion("fatal", e.ExceptionObject as Exception);
        TaskScheduler.UnobservedTaskException += (_, e) => Excepcion("tarea", e.Exception);
        Escribir("inicio", $"Prime Cut Pro {Updates.Current}{(OpenWith.Packaged ? " (Microsoft Store)" : "")}, {RuntimeInformation.OSDescription}");
    }

    /// <summary>Cambia lo que identifica a la persona (su nombre de usuario y su carpeta) por un marcador.</summary>
    private static string Anonimo(string texto)
    {
        var perfil = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        if (perfil.Length > 3) texto = texto.Replace(perfil, "%USERPROFILE%", StringComparison.OrdinalIgnoreCase);
        return Environment.UserName.Length > 2 ? texto.Replace(Environment.UserName, "<usuario>", StringComparison.OrdinalIgnoreCase) : texto;
    }

    private static string Texto(JsonElement datos, string nombre) =>
        datos.ValueKind == JsonValueKind.Object && datos.TryGetProperty(nombre, out var v) && v.ValueKind is JsonValueKind.String or JsonValueKind.Number ? v.ToString() : "?";

    /// <summary>La primera línea de «ffmpeg -version», o por qué no se pudo leer.</summary>
    private static async Task<string> FfmpegAsync()
    {
        var programa = PrimeCut.Engine.FFmpeg.Ffmpeg;
        try
        {
            var inicio = new ProcessStartInfo(programa, "-version") { RedirectStandardOutput = true, UseShellExecute = false, CreateNoWindow = true };
            using var proceso = Process.Start(inicio) ?? throw new InvalidOperationException("no arrancó");
            using var limite = new CancellationTokenSource(TimeSpan.FromSeconds(5));
            var linea = (await proceso.StandardOutput.ReadToEndAsync(limite.Token)).Split('\n')[0].Trim();
            await proceso.WaitForExitAsync(limite.Token);
            var origen = programa.StartsWith(AppContext.BaseDirectory, StringComparison.OrdinalIgnoreCase) ? "incluido en la aplicación" : "del equipo";
            return $"{linea} ({origen})";
        }
        catch (Exception e) when (e is System.ComponentModel.Win32Exception or InvalidOperationException or OperationCanceledException or IOException)
        {
            return $"no se pudo ejecutar ({e.Message})";
        }
    }

    /// <summary>El informe: equipo, versiones, estado de FFmpeg, lo que cuenta la interfaz y los últimos renglones del registro.</summary>
    public static async Task<string> InformeAsync(JsonElement interfaz)
    {
        var memoria = GC.GetGCMemoryInfo().TotalAvailableMemoryBytes;
        var disco = new DriveInfo(Path.GetPathRoot(Carpeta) ?? "C:\\");
        var texto = new StringBuilder();
        texto.AppendLine($"Informe de Prime Cut Pro — {DateTime.Now:yyyy-MM-dd HH:mm}");
        texto.AppendLine($"Versión: {Updates.Current}{(OpenWith.Packaged ? " (Microsoft Store)" : "")}");
        texto.AppendLine($"Sistema: {RuntimeInformation.OSDescription} {RuntimeInformation.OSArchitecture}");
        texto.AppendLine($"Procesadores: {Environment.ProcessorCount}");
        texto.AppendLine($"Memoria del equipo: {memoria / 1024 / 1024 / 1024.0:0.0} GB; la aplicación usa {Process.GetCurrentProcess().WorkingSet64 / 1024 / 1024} MB");
        texto.AppendLine($"Disco libre: {(disco.IsReady ? $"{disco.AvailableFreeSpace / 1024 / 1024 / 1024.0:0.0} GB" : "?")}");
        texto.AppendLine($"Tarjeta gráfica (WebGL): {Texto(interfaz, "gpu")}");
        texto.AppendLine($"Pantalla: {Texto(interfaz, "pantalla")}");
        texto.AppendLine($"Idioma: {Texto(interfaz, "idioma")}");
        texto.AppendLine($"Navegador de la ventana: {Texto(interfaz, "navegador")}");
        texto.AppendLine($"Proyecto abierto: {Texto(interfaz, "clips")} clips");
        texto.AppendLine($"FFmpeg: {await FfmpegAsync()}");
        texto.AppendLine();
        texto.AppendLine($"— Últimos renglones del registro ({Archivo}) —");
        try
        {
            var renglones = File.Exists(Archivo) ? File.ReadAllLines(Archivo, Encoding.UTF8) : [];
            texto.AppendLine(renglones.Length == 0 ? "(vacío: no ha habido errores)" : string.Join(Environment.NewLine, renglones.TakeLast(RenglonesDelInforme)));
        }
        catch (IOException e)
        {
            texto.AppendLine($"(no se pudo leer: {e.Message})");
        }
        return Anonimo(texto.ToString());
    }

    /// <summary>Guarda el informe en la carpeta del registro (se quedan los últimos) y devuelve su ruta y su texto.</summary>
    public static async Task<(string Ruta, string Texto)> GuardarAsync(JsonElement interfaz)
    {
        var texto = await InformeAsync(interfaz);
        Directory.CreateDirectory(Carpeta);
        var ruta = Path.Combine(Carpeta, $"diagnostico-{DateTime.Now:yyyyMMdd-HHmmss}.txt");
        await File.WriteAllTextAsync(ruta, texto, Encoding.UTF8);
        foreach (var viejo in Directory.GetFiles(Carpeta, "diagnostico-*.txt").OrderByDescending(f => f).Skip(InformesGuardados))
        {
            try
            {
                File.Delete(viejo);
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException)
            {
                // Uno viejo abierto en otro programa: se borra la próxima vez.
            }
        }
        return (ruta, texto);
    }
}
