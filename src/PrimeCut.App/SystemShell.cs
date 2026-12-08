using System.Diagnostics;
using System.IO;

namespace PrimeCut.App;

/// <summary>Enseñar archivos y carpetas con lo del sistema: el Explorador en Windows, el Finder en Mac y el gestor de archivos en Linux.</summary>
internal static class SystemShell
{
    /// <summary>Abre la carpeta.</summary>
    public static void OpenFolder(string folder)
    {
        if (OperatingSystem.IsWindows()) Process.Start("explorer.exe", $"\"{folder}\"");
        else if (OperatingSystem.IsMacOS()) Run("open", folder);
        else Run("xdg-open", folder);
    }

    /// <summary>Abre la carpeta que lo contiene, con el archivo marcado (en Linux, la carpeta: no hay forma común de marcarlo).</summary>
    public static void Reveal(string target)
    {
        if (!File.Exists(target) && !Directory.Exists(target)) return;
        if (OperatingSystem.IsWindows()) Process.Start("explorer.exe", $"/select,\"{target}\"");
        else if (OperatingSystem.IsMacOS()) Run("open", "-R", target);
        else Run("xdg-open", Directory.Exists(target) ? target : Path.GetDirectoryName(target) ?? target);
    }

    /// <summary>El nombre de un programa en este sistema: «ffmpeg.exe» en Windows, «ffmpeg» en los demás.</summary>
    public static string Program(string name) => OperatingSystem.IsWindows() ? name + ".exe" : name;

    private static void Run(string program, params string[] arguments)
    {
        var start = new ProcessStartInfo(program) { UseShellExecute = false };
        foreach (var argument in arguments) start.ArgumentList.Add(argument);
        try
        {
            Process.Start(start)?.Dispose();
        }
        catch (System.ComponentModel.Win32Exception e)
        {
            // Sin esa orden en el sistema (un Linux sin xdg-open): se cuenta y no se abre nada.
            Console.Error.WriteLine($"{program}: {e.Message}");
        }
    }
}
