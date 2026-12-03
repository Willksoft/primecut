using System.IO;

namespace PrimeCut.App;

public partial class App : System.Windows.Application
{
    protected override void OnStartup(System.Windows.StartupEventArgs e)
    {
        // Si FFmpeg viene junto al ejecutable, se usa ese; si no, el instalado en el equipo.
        var ffmpeg = Path.Combine(AppContext.BaseDirectory, "ffmpeg.exe");
        var ffprobe = Path.Combine(AppContext.BaseDirectory, "ffprobe.exe");
        if (File.Exists(ffmpeg) && File.Exists(ffprobe))
        {
            PrimeCut.Engine.FFmpeg.Ffmpeg = ffmpeg;
            PrimeCut.Engine.FFmpeg.Ffprobe = ffprobe;
        }
        base.OnStartup(e);
    }
}
