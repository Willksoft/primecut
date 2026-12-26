using System.IO;

namespace PrimeCut.App;

public partial class App : System.Windows.Application
{
    protected override void OnStartup(System.Windows.StartupEventArgs e)
    {
        // «--preparar-ia»: lo piden el guion de la web y la extensión de Claude; deja Node listo sin abrir la ventana.
        if (e.Args is ["--preparar-ia"]) Environment.Exit(Task.Run(NodeRuntime.PrepareAsync).GetAwaiter().GetResult());
        // Doble clic en un .pcp con Prime Cut Pro ya abierta: se lo pasa a esa ventana y esta no se abre.
        if (e.Args.Length == 1 && PluginPackage.IsPackage(e.Args[0]) && OpenWith.SendToRunning(e.Args[0]))
        {
            // Sale ya, antes de que se cree la ventana de StartupUri.
            Environment.Exit(0);
        }
        // Se está instalando la versión nueva: se abre sola al terminar.
        if (SingleInstance.Interactive(e.Args) && Updates.WaitForInstall()) Environment.Exit(0);
        // Si se apaga Windows, la actualización no empieza ahora: se quedaría a medias.
        SessionEnding += (_, _) => Updates.HoldInstall();
        // Una sola Prime Cut Pro abierta: si ya hay una, esta le pide que se ponga delante y se cierra sin abrir ventana.
        if (SingleInstance.Interactive(e.Args) && !SingleInstance.TryBecomeOnly())
        {
            Environment.Exit(0);
        }
        // Si FFmpeg viene junto al ejecutable, se usa ese; si no, el instalado en el equipo.
        var ffmpeg = Path.Combine(AppContext.BaseDirectory, "ffmpeg.exe");
        var ffprobe = Path.Combine(AppContext.BaseDirectory, "ffprobe.exe");
        if (File.Exists(ffmpeg) && File.Exists(ffprobe))
        {
            PrimeCut.Engine.FFmpeg.Ffmpeg = ffmpeg;
            PrimeCut.Engine.FFmpeg.Ffprobe = ffprobe;
        }
        Registro.Enganchar();
        // Un fallo de la interfaz de WPF se anota; después sigue lo de siempre (Windows decide si cierra).
        DispatcherUnhandledException += (_, error) => Registro.Excepcion("ventana", error.Exception);
        base.OnStartup(e);
    }
}
