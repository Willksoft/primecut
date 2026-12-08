using System.Diagnostics;
using System.IO;
using System.Text.Json;

namespace PrimeCut.App;

/// <summary>
/// Configuración → Agentes → «Servir al navegador»: arranca, desde la ventana, otra copia de la aplicación en modo
/// <c>--servidor</c> (lo mismo que <c>node agent/cli.ts servidor</c>) para que una IA que maneja un navegador use el
/// programa entero. Comparten el aviso <c>%LOCALAPPDATA%\Prime Cut Pro\servidor.json</c>: si ya hay uno, se reutiliza.
/// </summary>
public partial class MainWindow
{
    private static string ServeNotice =>
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Prime Cut Pro", "servidor.json");

    private sealed record ServerInfo(string direccion, int pid);

    /// <summary>La dirección del servidor en marcha (con su clave), o null si no hay ninguno vivo.</summary>
    private static ServerInfo? RunningServer()
    {
        try
        {
            if (!File.Exists(ServeNotice)) return null;
            using var doc = JsonDocument.Parse(File.ReadAllText(ServeNotice));
            var root = doc.RootElement;
            var address = root.GetProperty("direccion").GetString();
            var pid = root.GetProperty("pid").GetInt32();
            using var process = Process.GetProcessById(pid);
            return process.HasExited || address is null ? null : new ServerInfo(address, pid);
        }
        catch (Exception e) when (e is IOException or JsonException or KeyNotFoundException or InvalidOperationException or ArgumentException)
        {
            // A medio escribir, roto o de un proceso que ya no existe: como si no hubiera servidor.
            return null;
        }
    }

    private static async Task<ServerInfo> StartServerAsync(CancellationToken cancel)
    {
        if (RunningServer() is { } running) return running;
        var exe = Environment.ProcessPath ?? throw new InvalidOperationException("No sé dónde está la aplicación.");
        Directory.CreateDirectory(Path.GetDirectoryName(ServeNotice)!);
        File.Delete(ServeNotice);
        using var child = Process.Start(new ProcessStartInfo(exe)
        {
            UseShellExecute = false,
            WorkingDirectory = Path.GetTempPath(),
            ArgumentList = { "--servidor", ServeNotice },
        }) ?? throw new InvalidOperationException("No se pudo arrancar el servidor.");
        var until = DateTime.UtcNow.AddSeconds(90);
        while (DateTime.UtcNow < until)
        {
            if (RunningServer() is { } served) return served;
            if (child.HasExited) throw new InvalidOperationException($"El servidor se cerró al arrancar (código {child.ExitCode}).");
            await Task.Delay(400, cancel);
        }
        throw new InvalidOperationException("El servidor no dijo su dirección en 90 s.");
    }

    /// <summary>Abre en el navegador de Windows la dirección que dejó el servidor (nunca una que llegue en un mensaje).</summary>
    private static void OpenServer()
    {
        if (RunningServer() is { } running) Process.Start(new ProcessStartInfo(running.direccion) { UseShellExecute = true });
    }

    private static void StopServer()
    {
        if (RunningServer() is not { } running) return;
        using var process = Process.GetProcessById(running.pid);
        // Cerrar su ventana para que se despida como siempre (borra el aviso); si no responde, se termina.
        if (!process.CloseMainWindow() || !process.WaitForExit(5000)) process.Kill();
        File.Delete(ServeNotice);
    }
}
