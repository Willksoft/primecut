using System.Collections.Concurrent;
using System.Diagnostics;
using System.IO;
using System.Text.Json;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;

namespace PrimeCut.App;

/// <summary>
/// <c>--servidor aviso.json [puerto]</c>: la aplicación entera servida a un navegador de este equipo (BrowserServer).
/// Para las IA que manejan un navegador: abren la dirección y usan el programa de verdad, con <c>window.primecut</c>.
/// La ventana queda pequeña, con la dirección; al cerrarla se para el servidor.
/// </summary>
public partial class MainWindow
{
    private BrowserServer? browser;
    private TextBlock? serverState;

    private bool Served => arguments.Length is 3 or 4 && arguments[1] == "--servidor";

    /// <summary>
    /// La interfaz está en una ventana propia: en Windows, la de WebView2; en Mac y Linux, la de mac/ (Electron), que lo dice
    /// con PRIMECUT_VENTANA. Servida a una pestaña del navegador, no: ahí no van ni actualizar ni el módulo «Código».
    /// </summary>
    private bool OwnWindow => !Served || InWindow;

    private static readonly bool InWindow = TakeWindowMark();

    /// <summary>Se quita al leerla: lo que arranque la aplicación («Servir al navegador») no tiene esa ventana.</summary>
    private static bool TakeWindowMark()
    {
        var marked = Environment.GetEnvironmentVariable("PRIMECUT_VENTANA") == "1";
        Environment.SetEnvironmentVariable("PRIMECUT_VENTANA", null);
        return marked;
    }

    /// <summary>Dónde dejar la dirección para quien lo arrancó (la consola de agent/ la espera ahí).</summary>
    private string ServedNotice => Path.GetFullPath(arguments[2]);

    private int ServedPort => arguments.Length == 4 && int.TryParse(arguments[3], out var port) && port is > 0 and < 65536 ? port : 0;

    /// <summary>Lo subido desde el navegador (soltar o elegir archivos) se queda junto a los proyectos.</summary>
    private static string UploadFolder => Path.Combine(ProjectFiles.DefaultFolder, "Subidos desde el navegador");

    private void PrepareServedWindow()
    {
        server.Prefix = "";
        Title = "Prime Cut Pro · servidor para el navegador";
        WindowState = WindowState.Normal;
        MinWidth = 0;
        MinHeight = 0;
        Width = 560;
        Height = 270;
        ResizeMode = ResizeMode.CanMinimize;
        var area = SystemParameters.WorkArea;
        Left = area.Left + (area.Width - Width) / 2;
        Top = area.Top + (area.Height - Height) / 2;

        var ink = new SolidColorBrush(Color.FromRgb(0xED, 0xED, 0xF0));
        serverState = new TextBlock { Text = "Arrancando…", Foreground = ink, FontSize = 14, TextWrapping = TextWrapping.Wrap, LineHeight = 21 };
        Button Action(string text, Action click)
        {
            var button = new Button { Content = text, Padding = new Thickness(14, 6, 14, 6), Margin = new Thickness(0, 0, 8, 0) };
            button.Click += (_, _) => click();
            return button;
        }
        var buttons = new StackPanel { Orientation = Orientation.Horizontal, Margin = new Thickness(0, 18, 0, 0) };
        buttons.Children.Add(Action("Abrir en el navegador", () =>
        {
            if (browser is not null) Process.Start(new ProcessStartInfo(browser.Link) { UseShellExecute = true });
        }));
        buttons.Children.Add(Action("Copiar la dirección", () =>
        {
            if (browser is not null) Clipboard.SetText(browser.Link);
        }));
        var panel = new StackPanel { Margin = new Thickness(26, 22, 26, 22) };
        panel.Children.Add(new TextBlock { Text = "Prime Cut Pro en el navegador", Foreground = ink, FontSize = 18, FontWeight = FontWeights.SemiBold, Margin = new Thickness(0, 0, 0, 10) });
        panel.Children.Add(serverState);
        panel.Children.Add(buttons);
        // La WebView2 no se usa: la interfaz la pinta el navegador.
        Content = panel;
    }

    private Task StartServedAsync()
    {
        browser = new BrowserServer(server, UploadFolder, ServedPort, (json, files) =>
            // Como los mensajes de la WebView2: en el hilo de la ventana y sin esperar uno a otro (exportar sigue
            // recibiendo cuadros y «cancel» mientras trabaja).
            Dispatcher.InvokeAsync(() => HandleAsync(json, () => files)));
        browser.ConnectionChanged += () => Dispatcher.InvokeAsync(ShowServedState);
        ShowServedState();
        File.WriteAllText(ServedNotice, JsonSerializer.Serialize(new { direccion = browser.Link, puerto = browser.Port, pid = Environment.ProcessId }));
        return Task.CompletedTask;
    }

    private void ShowServedState()
    {
        if (serverState is null || browser is null) return;
        serverState.Text = $"Sirviendo el editor en {browser.Address} (solo para este equipo).\n" +
            (browser.Connected ? "Hay una pestaña conectada." : "Ábrelo con el botón: la dirección lleva su clave.") +
            "\nCierra esta ventana para pararlo.";
    }

    private void StopServed()
    {
        browser?.Dispose();
        if (Served)
        {
            try
            {
                File.Delete(ServedNotice);
            }
            catch (IOException)
            {
                // Si no se puede borrar, la consola ve que el proceso ya no está y no lo usa.
            }
        }
    }

    private readonly ConcurrentDictionary<int, TaskCompletionSource<string>> browserDrawings = new();
    private int browserDrawing;

    /// <summary>Servida al navegador no hay WebView2 que dibuje el SVG: lo dibuja la pestaña (platform.ts) y lo devuelve.</summary>
    private async Task<byte[]> RasterizeInBrowserAsync(string base64)
    {
        var request = Interlocked.Increment(ref browserDrawing);
        var pending = new TaskCompletionSource<string>(TaskCreationOptions.RunContinuationsAsynchronously);
        browserDrawings[request] = pending;
        Post(new { type = "svg", request, svg = base64 });
        try
        {
            var png = await pending.Task.WaitAsync(TimeSpan.FromSeconds(30));
            return Convert.FromBase64String(png);
        }
        catch (TimeoutException)
        {
            throw new NotSupportedException("No se pudo dibujar el SVG: ¿está abierta la pestaña?");
        }
        finally
        {
            browserDrawings.TryRemove(request, out _);
        }
    }

    private void BrowserDrew(JsonElement reply)
    {
        if (!browserDrawings.TryRemove(reply.GetProperty("request").GetInt32(), out var pending)) return;
        if (reply.TryGetProperty("png", out var png) && png.GetString() is { Length: > 0 } data) pending.TrySetResult(data);
        else pending.TrySetException(new NotSupportedException(reply.TryGetProperty("error", out var why) ? why.GetString() ?? "No se pudo dibujar el SVG." : "No se pudo dibujar el SVG."));
    }

    /// <summary>Órdenes de la ventana que en el navegador hace la propia IA, con sus herramientas.</summary>
    private static readonly HashSet<string> ScreenOrders = ["captura", "clic", "doble", "derecho", "pulsar", "rueda", "arrastrar", "escribir", "tecla"];
}
