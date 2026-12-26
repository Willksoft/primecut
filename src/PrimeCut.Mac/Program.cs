using System.Runtime.InteropServices;
using System.Windows.Threading;
using PrimeCut.App;

namespace PrimeCut.Mac;

/// <summary>
/// Arranque en Mac y en Linux (el mismo programa, compilado para osx-* o linux-*). La aplicación es la de Windows en modo servidor (<c>--servidor aviso.json [puerto]</c>): la ventana
/// de mac/ (Electron) la lanza, espera el aviso con la dirección y la abre en su Chromium.
/// </summary>
public static class Program
{
    public static int Main(string[] args)
    {
        if (args.Length is not (2 or 3) || args[0] != "--servidor")
        {
            Console.Error.WriteLine("Prime Cut Pro para Mac y Linux se abre con la aplicación «Prime Cut Pro» (carpeta mac/).");
            Console.Error.WriteLine("Para servirla a mano: PrimeCutPro --servidor aviso.json [puerto]");
            return 2;
        }
        FindFfmpeg();
        Registro.Enganchar();

        var dispatcher = Dispatcher.Main;
        MainWindow? window = null;
        dispatcher.Post(_ =>
        {
            window = new MainWindow();
            window.Show();
        }, null);
        // Al cerrar la ventana de Mac (Electron manda SIGTERM) se cierra como en Windows: guarda y para el servidor.
        using var stop = PosixSignalRegistration.Create(PosixSignal.SIGTERM, signal =>
        {
            signal.Cancel = true;
            dispatcher.Post(_ => window?.Close(), null);
        });
        using var interrupt = PosixSignalRegistration.Create(PosixSignal.SIGINT, signal =>
        {
            signal.Cancel = true;
            dispatcher.Post(_ => window?.Close(), null);
        });
        dispatcher.Run();
        return 0;
    }

    /// <summary>FFmpeg junto a la aplicación si viene con ella; si no, el de Homebrew o el del PATH.</summary>
    private static void FindFfmpeg()
    {
        string[] folders = [AppContext.BaseDirectory, "/opt/homebrew/bin", "/usr/local/bin", "/usr/bin"];
        foreach (var folder in folders)
        {
            var ffmpeg = Path.Combine(folder, "ffmpeg");
            var ffprobe = Path.Combine(folder, "ffprobe");
            if (File.Exists(ffmpeg) && File.Exists(ffprobe))
            {
                Engine.FFmpeg.Ffmpeg = ffmpeg;
                Engine.FFmpeg.Ffprobe = ffprobe;
                return;
            }
        }
    }
}
