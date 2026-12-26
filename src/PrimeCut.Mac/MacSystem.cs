using System.Diagnostics;
using System.Text;
using System.Windows;

namespace PrimeCut.Mac;

/// <summary>
/// Lo que en Windows hace la ventana (mensajes, elegir archivos, portapapeles) con las órdenes del sistema. En macOS,
/// osascript enseña los diálogos y pbcopy copia. En Linux, zenity (GNOME y casi todos) o kdialog (KDE) enseñan los
/// diálogos, y wl-copy, xclip o xsel copian. Sin ninguna de ellas, se cuenta por la consola y se toma como cancelar.
/// </summary>
public static class MacSystem
{
    public static bool IsMac => OperatingSystem.IsMacOS();
    public static bool IsLinux => OperatingSystem.IsLinux();

    public static void CopyText(string text)
    {
        if (IsMac) Run("pbcopy", [], text);
        else if (IsLinux)
        {
            if (Has("wl-copy")) Run("wl-copy", [], text);
            else if (Has("xclip")) Run("xclip", ["-selection", "clipboard"], text);
            else if (Has("xsel")) Run("xsel", ["--clipboard", "--input"], text);
            else Console.Error.WriteLine("Para copiar hace falta wl-copy, xclip o xsel.");
        }
    }

    public static MessageBoxResult Ask(string title, string text, MessageBoxButton buttons)
    {
        if (IsLinux) return LinuxAsk(title, text, buttons);
        if (!IsMac)
        {
            Console.Error.WriteLine($"{title}: {text}");
            return buttons is MessageBoxButton.YesNo or MessageBoxButton.YesNoCancel ? MessageBoxResult.No : MessageBoxResult.OK;
        }
        var choices = buttons switch
        {
            MessageBoxButton.YesNo => "{\"No\", \"Sí\"} default button \"Sí\"",
            MessageBoxButton.YesNoCancel => "{\"Cancelar\", \"No\", \"Sí\"} default button \"Sí\"",
            MessageBoxButton.OKCancel => "{\"Cancelar\", \"Aceptar\"} default button \"Aceptar\"",
            _ => "{\"Aceptar\"} default button \"Aceptar\"",
        };
        var answer = Script($"button returned of (display dialog {Quote(text)} with title {Quote(title)} buttons {choices})");
        return answer switch
        {
            "Sí" => MessageBoxResult.Yes,
            "No" => MessageBoxResult.No,
            "Aceptar" => MessageBoxResult.OK,
            null => buttons == MessageBoxButton.OK ? MessageBoxResult.OK : MessageBoxResult.Cancel,
            _ => MessageBoxResult.Cancel,
        };
    }

    public static string[] ChooseFiles(string title, string folder, string[] extensions, bool many)
    {
        if (IsLinux) return LinuxChooseFiles(title, folder, extensions, many);
        var line = new StringBuilder("choose file");
        if (title.Length > 0) line.Append($" with prompt {Quote(title)}");
        if (extensions.Length > 0) line.Append($" of type {{{string.Join(", ", extensions.Select(Quote))}}}");
        if (Directory.Exists(folder)) line.Append($" default location (POSIX file {Quote(folder)})");
        if (many) line.Append(" with multiple selections allowed");
        // Una lista de rutas POSIX, una por línea.
        var script = $"set chosen to ({line})\nif class of chosen is not list then set chosen to {{chosen}}\n" +
            "set out to \"\"\nrepeat with f in chosen\nset out to out & POSIX path of f & linefeed\nend repeat\nreturn out";
        return (Script(script) ?? "").Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
    }

    public static string? ChooseSaveFile(string title, string folder, string name)
    {
        if (IsLinux) return LinuxChoose(title, Start(folder, Path.GetFileName(name)), save: true, directory: false);
        var line = new StringBuilder("choose file name");
        if (title.Length > 0) line.Append($" with prompt {Quote(title)}");
        if (name.Length > 0) line.Append($" default name {Quote(Path.GetFileName(name))}");
        if (Directory.Exists(folder)) line.Append($" default location (POSIX file {Quote(folder)})");
        return Script($"POSIX path of ({line})");
    }

    public static string? ChooseFolder(string title, string folder)
    {
        if (IsLinux) return LinuxChoose(title, Start(folder, ""), save: false, directory: true)?.TrimEnd('/');
        var line = new StringBuilder("choose folder");
        if (title.Length > 0) line.Append($" with prompt {Quote(title)}");
        if (Directory.Exists(folder)) line.Append($" default location (POSIX file {Quote(folder)})");
        return Script($"POSIX path of ({line})")?.TrimEnd('/');
    }

    /// <summary>Abre un archivo, carpeta o dirección con lo que tenga el sistema para eso.</summary>
    public static void Open(string target)
    {
        if (IsMac) Run("open", [target], null);
        else if (IsLinux) Run("xdg-open", [target], null);
    }

    /// <summary>La aplicación abierta pasa delante (al volver del navegador, por ejemplo). En Linux lo decide el escritorio.</summary>
    public static void BringToFront()
    {
        var bundle = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", ".."));
        if (IsMac && bundle.TrimEnd('/').EndsWith(".app", StringComparison.Ordinal)) Run("open", [bundle], null);
    }

    // ---- Linux: zenity o kdialog ----

    /// <summary>La carpeta (y el nombre) donde empieza un diálogo; la casa si la carpeta no existe.</summary>
    private static string Start(string folder, string name)
    {
        var where = Directory.Exists(folder) ? folder : Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        return Path.Combine(where, name).TrimEnd('/') + (name.Length == 0 ? "/" : "");
    }

    private static MessageBoxResult LinuxAsk(string title, string text, MessageBoxButton buttons)
    {
        var plain = buttons == MessageBoxButton.OK;
        if (Has("zenity"))
        {
            if (plain)
            {
                Run("zenity", ["--info", "--title", title, "--text", text, "--no-markup"], null);
                return MessageBoxResult.OK;
            }
            var (yes, no) = buttons == MessageBoxButton.OKCancel ? ("Aceptar", "Cancelar") : ("Sí", "No");
            List<string> args = ["--question", "--title", title, "--text", text, "--no-markup", "--ok-label", yes, "--cancel-label", no];
            if (buttons == MessageBoxButton.YesNoCancel) args.AddRange(["--extra-button", "Cancelar"]);
            var (code, output) = Run("zenity", [.. args], null);
            if (code == 0) return buttons == MessageBoxButton.OKCancel ? MessageBoxResult.OK : MessageBoxResult.Yes;
            // El botón extra sale por la salida normal; cerrar la ventana es cancelar.
            if (output.Trim() == "Cancelar" || code != 1 || buttons == MessageBoxButton.OKCancel) return MessageBoxResult.Cancel;
            return MessageBoxResult.No;
        }
        if (Has("kdialog"))
        {
            if (plain)
            {
                Run("kdialog", ["--title", title, "--msgbox", text], null);
                return MessageBoxResult.OK;
            }
            var kind = buttons == MessageBoxButton.YesNoCancel ? "--yesnocancel" : "--yesno";
            var (code, _) = Run("kdialog", ["--title", title, kind, text], null);
            return code switch
            {
                0 => buttons == MessageBoxButton.OKCancel ? MessageBoxResult.OK : MessageBoxResult.Yes,
                1 when buttons is MessageBoxButton.YesNo or MessageBoxButton.YesNoCancel => MessageBoxResult.No,
                _ => MessageBoxResult.Cancel,
            };
        }
        Console.Error.WriteLine($"{title}: {text} (instala zenity o kdialog para ver los avisos)");
        return plain ? MessageBoxResult.OK : buttons == MessageBoxButton.YesNo ? MessageBoxResult.No : MessageBoxResult.Cancel;
    }

    private static string[] LinuxChooseFiles(string title, string folder, string[] extensions, bool many)
    {
        var patterns = string.Join(" ", extensions.Select(e => "*." + e));
        string output;
        if (Has("zenity"))
        {
            List<string> args = ["--file-selection", "--title", title.Length > 0 ? title : "Elegir", "--filename", Start(folder, ""), "--separator", "\n"];
            if (many) args.Add("--multiple");
            if (patterns.Length > 0) args.AddRange(["--file-filter", $"Archivos | {patterns}", "--file-filter", "Todos | *"]);
            var (code, text) = Run("zenity", [.. args], null);
            output = code == 0 ? text : "";
        }
        else if (Has("kdialog"))
        {
            List<string> args = ["--title", title.Length > 0 ? title : "Elegir", "--getopenfilename", Start(folder, ""), patterns.Length > 0 ? $"{patterns}|Archivos" : "*"];
            if (many) args.AddRange(["--multiple", "--separate-output"]);
            var (code, text) = Run("kdialog", [.. args], null);
            output = code == 0 ? text : "";
        }
        else
        {
            Console.Error.WriteLine("Para elegir archivos hace falta zenity o kdialog.");
            output = "";
        }
        return output.Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
    }

    private static string? LinuxChoose(string title, string start, bool save, bool directory)
    {
        var label = title.Length > 0 ? title : directory ? "Elegir carpeta" : "Guardar";
        if (Has("zenity"))
        {
            List<string> args = ["--file-selection", "--title", label, "--filename", start];
            if (save) args.AddRange(["--save", "--confirm-overwrite"]);
            if (directory) args.Add("--directory");
            var (code, text) = Run("zenity", [.. args], null);
            return code == 0 && text.Trim().Length > 0 ? text.Trim() : null;
        }
        if (Has("kdialog"))
        {
            var (code, text) = Run("kdialog", ["--title", label, directory ? "--getexistingdirectory" : "--getsavefilename", start], null);
            return code == 0 && text.Trim().Length > 0 ? text.Trim() : null;
        }
        Console.Error.WriteLine("Para elegir dónde guardar hace falta zenity o kdialog.");
        return null;
    }

    /// <summary>¿Está esa orden en el PATH?</summary>
    private static bool Has(string program) =>
        (Environment.GetEnvironmentVariable("PATH") ?? "/usr/bin:/bin").Split(Path.PathSeparator, StringSplitOptions.RemoveEmptyEntries)
            .Any(folder => File.Exists(Path.Combine(folder, program)));

    // ---- macOS ----

    private static string Quote(string text) => "\"" + text.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\"";

    /// <summary>Lo que devuelve el AppleScript; null si la persona canceló o no hay macOS.</summary>
    private static string? Script(string script)
    {
        if (!IsMac) return null;
        var (code, output) = Run("osascript", ["-e", script], null);
        return code == 0 ? output.TrimEnd('\n', '\r') : null;
    }

    private static (int Code, string Output) Run(string program, string[] arguments, string? input)
    {
        var start = new ProcessStartInfo(program)
        {
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            RedirectStandardInput = input is not null,
            UseShellExecute = false,
            StandardOutputEncoding = Encoding.UTF8,
        };
        foreach (var argument in arguments) start.ArgumentList.Add(argument);
        try
        {
            using var process = Process.Start(start)!;
            if (input is not null)
            {
                process.StandardInput.Write(input);
                process.StandardInput.Close();
            }
            var output = process.StandardOutput.ReadToEnd();
            process.WaitForExit();
            return (process.ExitCode, output);
        }
        catch (System.ComponentModel.Win32Exception e)
        {
            // Sin esa orden en el sistema: como si se cancelara.
            Console.Error.WriteLine($"{program}: {e.Message}");
            return (-1, "");
        }
    }
}
