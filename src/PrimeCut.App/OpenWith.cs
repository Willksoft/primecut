using System.Diagnostics;
using System.IO;
using System.IO.Pipes;
using System.Runtime.InteropServices;
using System.Security.Principal;
using System.Text;
using Microsoft.Win32;

namespace PrimeCut.App;

/// <summary>
/// Abrir los .pcp con doble clic. Al arrancar, la aplicación se apunta en Windows como la que abre los .pcp (solo para
/// esta cuenta, en HKCU: sin instalador ni permisos de administrador). Si ya hay una ventana abierta, el doble clic no
/// abre otra: le pasa la ruta por una tubería local de esta cuenta y se cierra; la ventana abierta pregunta si instalarlo.
/// </summary>
public static class OpenWith
{
    private const string ProgId = "PrimeCutPro.Plugin";
    private static readonly string PipeName = $"PrimeCutPro.Abrir.{WindowsIdentity.GetCurrent().User?.Value ?? Environment.UserName}";

    /// <summary>Si hay una Prime Cut Pro abierta, le manda el archivo y devuelve true (esta, entonces, no hace falta).</summary>
    public static bool SendToRunning(string path)
    {
        try
        {
            using var pipe = new NamedPipeClientStream(".", PipeName, PipeDirection.Out, PipeOptions.CurrentUserOnly);
            pipe.Connect(600);
            var bytes = Encoding.UTF8.GetBytes(Path.GetFullPath(path));
            pipe.Write(bytes, 0, bytes.Length);
            pipe.Flush();
            return true;
        }
        catch (Exception e) when (e is TimeoutException or IOException or UnauthorizedAccessException)
        {
            // Ninguna abierta (o una versión sin tubería): se abre esta con el archivo.
            return false;
        }
    }

    /// <summary>Lo que manda una segunda Prime Cut Pro a la primera para que se ponga delante (no es una ruta: ninguna lo es).</summary>
    private const string ActivateSignal = "\u0001activar";

    /// <summary>Pide a la Prime Cut Pro abierta que se ponga delante. False si no contesta (todavía no escucha, o no hay ninguna).</summary>
    public static bool SendActivate()
    {
        try
        {
            using var pipe = new NamedPipeClientStream(".", PipeName, PipeDirection.Out, PipeOptions.CurrentUserOnly);
            pipe.Connect(300);
            var bytes = Encoding.UTF8.GetBytes(ActivateSignal);
            pipe.Write(bytes, 0, bytes.Length);
            pipe.Flush();
            return true;
        }
        catch (Exception e) when (e is TimeoutException or IOException or UnauthorizedAccessException)
        {
            return false;
        }
    }

    /// <summary>Atiende los archivos que llegan de otros dobles clics, y los avisos de una segunda aplicación, mientras esta ventana siga abierta.</summary>
    public static async Task ListenAsync(Action<string> opened, CancellationToken ct, Action? activate = null)
    {
        while (!ct.IsCancellationRequested)
        {
            try
            {
                await using var pipe = new NamedPipeServerStream(PipeName, PipeDirection.In, 1, PipeTransmissionMode.Byte, PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
                await pipe.WaitForConnectionAsync(ct);
                using var reader = new StreamReader(pipe, Encoding.UTF8);
                var path = (await reader.ReadToEndAsync(ct)).Trim();
                if (path == ActivateSignal.Trim()) activate?.Invoke();
                else if (path.Length is > 0 and < 1000 && PluginPackage.IsPackage(path)) opened(path);
            }
            catch (OperationCanceledException)
            {
                return;
            }
            catch (IOException)
            {
                // Otra ventana de Prime Cut Pro ya atiende la tubería: los dobles clics van a esa.
                return;
            }
        }
    }

    /// <summary>Si corre desde un paquete MSIX (Microsoft Store), que Windows instala en «WindowsApps».</summary>
    public static bool Packaged => AppContext.BaseDirectory.Contains(@"\WindowsApps\", StringComparison.OrdinalIgnoreCase);

    /// <summary>
    /// Se apunta como la que abre los .pcp, con su icono. Si otro programa ya tenía los .pcp, no se toca. Se rehace en
    /// cada arranque para seguir a la aplicación si cambia de carpeta.
    /// </summary>
    public static void Register()
    {
        // Instalada desde la Microsoft Store (MSIX), el paquete ya declara los .pcp y los .primecut: no se toca el registro.
        if (Packaged) return;
        try
        {
            using var classes = Registry.CurrentUser.CreateSubKey(@"Software\Classes");
            using (var current = classes.OpenSubKey(PluginPackage.Extension))
            {
                var owner = current?.GetValue("") as string;
                if (!string.IsNullOrEmpty(owner) && owner != ProgId) return;
            }
            var command = Command();
            if (command is null) return;
            using (var type = classes.CreateSubKey(ProgId))
            {
                var changed = type.OpenSubKey(@"shell\open\command")?.GetValue("") as string != command;
                type.SetValue("", "Plugin de Prime Cut Pro");
                type.SetValue("FriendlyTypeName", "Plugin de Prime Cut Pro");
                using (var icon = type.CreateSubKey("DefaultIcon")) icon.SetValue("", $"\"{IconPath()}\",0");
                using (var open = type.CreateSubKey(@"shell\open\command")) open.SetValue("", command);
                using (var extension = classes.CreateSubKey(PluginPackage.Extension))
                {
                    extension.SetValue("", ProgId);
                    extension.SetValue("Content Type", "application/x-primecut-plugin");
                    extension.SetValue("PerceivedType", "document");
                }
                // Windows guarda los iconos y las asociaciones: se le avisa para que el cambio se vea ya.
                if (changed) SHChangeNotify(0x08000000, 0, IntPtr.Zero, IntPtr.Zero);
            }
        }
        catch (Exception e) when (e is UnauthorizedAccessException or System.Security.SecurityException or IOException)
        {
            // Sin permiso para el registro (equipo gestionado): los .pcp se instalan igual desde el módulo «Plugins».
            Debug.WriteLine($"No se pudo asociar .pcp: {e.Message}");
        }
    }

    /// <summary>La orden que abre un .pcp: el ejecutable con el archivo (o dotnet con la dll, si se lanzó así al probar).</summary>
    private static string? Command()
    {
        var process = Environment.ProcessPath;
        if (string.IsNullOrEmpty(process)) return null;
        if (Path.GetFileNameWithoutExtension(process).Equals("dotnet", StringComparison.OrdinalIgnoreCase))
        {
            var dll = Path.Combine(AppContext.BaseDirectory, "PrimeCut.App.dll");
            return File.Exists(dll) ? $"\"{process}\" \"{dll}\" \"%1\"" : null;
        }
        return $"\"{process}\" \"%1\"";
    }

    /// <summary>El icono de los .pcp: el suyo si viene junto a la aplicación; si no, el de la aplicación.</summary>
    private static string IconPath()
    {
        var own = Path.Combine(AppContext.BaseDirectory, "plugin.ico");
        return File.Exists(own) ? own : Environment.ProcessPath ?? Path.Combine(AppContext.BaseDirectory, "PrimeCut.App.exe");
    }

    [DllImport("shell32.dll")]
    private static extern void SHChangeNotify(int eventId, uint flags, IntPtr item1, IntPtr item2);
}
