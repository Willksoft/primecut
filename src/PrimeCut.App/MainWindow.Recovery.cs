using System.IO;
using System.Windows;
using Microsoft.Web.WebView2.Wpf;

namespace PrimeCut.App;

/// <summary>
/// Cuando se cae la ventana web (sin memoria, un fallo de la tarjeta gráfica): en vez de dejar la página de error de
/// Chromium, se vuelve a abrir con el mismo proyecto. Lo que estuviera codificando el motor sigue hasta el final.
/// </summary>
public partial class MainWindow
{
    private const int MostCrashes = 3;
    private static readonly TimeSpan CrashWindow = TimeSpan.FromMinutes(2);
    private readonly Queue<DateTime> crashes = new();

    /// <summary>Qué carga de la interfaz es esta: lo que pidió una que ya se cayó no se le contesta a la nueva.</summary>
    private int loadedPage;

    /// <summary>La autoprueba «caida» (ui/src/selftest-crash.ts) tira la ventana a propósito.</summary>
    private bool CrashTest => Selftest && arguments[2] == "caida";

    private void CrashWeb(bool whole)
    {
        if (whole) System.Diagnostics.Process.GetProcessById((int)Web.CoreWebView2!.BrowserProcessId).Kill();
        else _ = Web.CoreWebView2!.CallDevToolsProtocolMethodAsync("Page.crash", "{}");
    }

    private void WebFailed(string kind, string reason, int code)
    {
        Registro.Escribir("webview", $"{kind}, {reason}, código {code}");
        // Lo demás (la tarjeta gráfica, un ayudante) lo levanta Chromium solo; «sin responder» puede ser solo que está ocupada.
        if (kind is not ("RenderProcessExited" or "BrowserProcessExited") || closing.IsCancellationRequested) return;
        // Fuera del aviso de WebView2: dentro no se puede soltar la ventana caída.
        _ = Dispatcher.BeginInvoke(() => RecoverWeb(rebuild: kind == "BrowserProcessExited", code));
    }

    private async void RecoverWeb(bool rebuild, int code)
    {
        loadedPage++;
        // Nadie va a contestar a la pregunta de cerrar que tuviera la ventana caída.
        guardClose = false;
        askedToClose = false;
        if (Headless || (Selftest && !CrashTest))
        {
            // Sin nadie delante: se dice y se acaba, en vez de esperar para siempre.
            if (Headless) StillsEnd($"La ventana web se cerró sola (código {code}), casi siempre por falta de memoria.");
            Close();
            return;
        }
        var now = DateTime.UtcNow;
        crashes.Enqueue(now);
        while (now - crashes.Peek() > CrashWindow) crashes.Dequeue();
        try
        {
            if (crashes.Count > MostCrashes)
            {
                MessageBox.Show(this, Idioma.T(
                    "La ventana se cae una y otra vez. Tu proyecto está guardado: cierra otros programas o reinicia el equipo y vuelve a abrir Prime Cut Pro.",
                    "The window keeps crashing. Your project is saved: close other programs or restart your computer and open Prime Cut Pro again."),
                    "Prime Cut Pro", MessageBoxButton.OK, MessageBoxImage.Error);
                Close();
                return;
            }
            if (rebuild)
            {
                var dead = Web;
                Web = new WebView2 { DefaultBackgroundColor = dead.DefaultBackgroundColor };
                Content = Web;
                dead.Dispose();
                await StartAsync(recovered: true);
            }
            else Web.CoreWebView2!.Navigate($"{MediaServer.Origin}/index.html?{(CrashTest ? "selftest&" : "")}recuperado");
        }
        catch (Exception e)
        {
            Registro.Excepcion("recuperar", e);
            MessageBox.Show(this, e.Message, Idioma.T("Prime Cut Pro no pudo volver a abrir la ventana", "Prime Cut Pro could not reopen the window"), MessageBoxButton.OK, MessageBoxImage.Error);
            Close();
        }
    }

    /// <summary>Lo que pide la interfaz al volver de una caída: qué proyecto tenía y si el motor sigue exportando.</summary>
    private object RecoverProject()
    {
        loadedPage++;
        return new { id = projects.Current, exporting = export is not null };
    }

    /// <summary>Acabó algo que pidió una ventana que ya se cayó: de una exportación se avisa; lo demás no le sirve a la nueva.</summary>
    private void OrphanFinished(string kind, object? result, string? error)
    {
        if (kind != "export") return;
        if (error is not null) Post(new { type = "notice", text = error });
        else if (result?.GetType().GetProperty("path")?.GetValue(result) is string path)
            Post(new { type = "notice", text = Idioma.T($"«{Path.GetFileName(path)}» exportado en {Path.GetDirectoryName(path)}.", $"“{Path.GetFileName(path)}” exported to {Path.GetDirectoryName(path)}.") });
    }
}