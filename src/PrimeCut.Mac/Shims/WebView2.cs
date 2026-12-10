// Los nombres de WebView2 que aparecen en los archivos compartidos con Windows. En Mac la interfaz no va dentro de una
// WebView2 sino en Chromium conectado al modo servidor, así que aquí nada se llama: si algo lo intentara, avisa.
namespace Microsoft.Web.WebView2.Core
{
    using System.IO;

    internal static class OnlyWindows
    {
        public static PlatformNotSupportedException Error(string what) =>
            new($"«{what}» solo está en la ventana de Windows; en Mac la interfaz va por el modo servidor.");
    }

    public enum CoreWebView2CapturePreviewImageFormat { Png, Jpeg }
    public enum CoreWebView2WebResourceContext { All }

    public sealed class CoreWebView2EnvironmentOptions(string? additionalBrowserArguments = null)
    {
        public string? AdditionalBrowserArguments { get; } = additionalBrowserArguments;
    }

    public sealed class CoreWebView2Environment
    {
        public static Task<CoreWebView2Environment> CreateAsync(string? browserFolder, string? dataFolder, CoreWebView2EnvironmentOptions? options) =>
            throw OnlyWindows.Error("WebView2");

        public CoreWebView2WebResourceResponse CreateWebResourceResponse(Stream? content, int status, string reason, string headers) =>
            throw OnlyWindows.Error("WebView2");
    }

    public sealed class CoreWebView2WebResourceResponse;

    public sealed class CoreWebView2Settings
    {
        public bool AreDefaultContextMenusEnabled { get; set; }
        public bool IsStatusBarEnabled { get; set; }
        public bool IsZoomControlEnabled { get; set; }
        public bool AreBrowserAcceleratorKeysEnabled { get; set; }
    }

    public sealed class CoreWebView2File(string path)
    {
        public string Path { get; } = path;
    }

    public sealed class CoreWebView2NavigationStartingEventArgs : EventArgs
    {
        public string Uri { get; init; } = "";
        public bool Cancel { get; set; }
    }

    public sealed class CoreWebView2NewWindowRequestedEventArgs : EventArgs
    {
        public bool Handled { get; set; }
    }

    public sealed class CoreWebView2WebMessageReceivedEventArgs : EventArgs
    {
        public string Source { get; init; } = "";
        public string WebMessageAsJson { get; init; } = "";
        public IReadOnlyList<object> AdditionalObjects { get; init; } = [];
    }

    public sealed class CoreWebView2HttpRequestHeaders
    {
        public bool Contains(string name) => false;
        public string GetHeader(string name) => "";
    }

    public sealed class CoreWebView2WebResourceRequest
    {
        public string Uri { get; init; } = "";
        public CoreWebView2HttpRequestHeaders Headers { get; } = new();
    }

    public sealed class CoreWebView2Deferral : IDisposable
    {
        public void Complete()
        {
            // Nada que terminar: en Mac no hay peticiones de la WebView2.
        }

        public void Dispose() => Complete();
    }

    public sealed class CoreWebView2WebResourceRequestedEventArgs : EventArgs
    {
        public CoreWebView2WebResourceRequest Request { get; } = new();
        public CoreWebView2WebResourceResponse? Response { get; set; }
        public CoreWebView2Deferral GetDeferral() => new();
    }

    public sealed class CoreWebView2ProcessFailedEventArgs : EventArgs
    {
        public string ProcessFailedKind { get; init; } = "";
        public string Reason { get; init; } = "";
        public int ExitCode { get; init; }
    }

    public sealed class CoreWebView2DevToolsProtocolEventReceivedEventArgs : EventArgs
    {
        public string ParameterObjectAsJson { get; init; } = "{}";
    }

    public sealed class CoreWebView2DevToolsProtocolEventReceiver
    {
        public event EventHandler<CoreWebView2DevToolsProtocolEventReceivedEventArgs>? DevToolsProtocolEventReceived;
        internal void Raise(string json) => DevToolsProtocolEventReceived?.Invoke(this, new() { ParameterObjectAsJson = json });
    }

    public sealed class CoreWebView2
    {
        public CoreWebView2Settings Settings { get; } = new();
        public CoreWebView2Environment Environment { get; } = new();
        public bool ContainsFullScreenElement => false;
        public uint BrowserProcessId => 0;

        public event EventHandler<CoreWebView2NavigationStartingEventArgs>? NavigationStarting;
        public event EventHandler<CoreWebView2NewWindowRequestedEventArgs>? NewWindowRequested;
        public event EventHandler<CoreWebView2WebMessageReceivedEventArgs>? WebMessageReceived;
        public event EventHandler<CoreWebView2WebResourceRequestedEventArgs>? WebResourceRequested;
        public event EventHandler<object>? ContainsFullScreenElementChanged;
        public event EventHandler<CoreWebView2ProcessFailedEventArgs>? ProcessFailed;

        public void Navigate(string uri) => throw OnlyWindows.Error("WebView2");
        public void AddWebResourceRequestedFilter(string uri, CoreWebView2WebResourceContext context) => throw OnlyWindows.Error("WebView2");
        public void PostWebMessageAsJson(string json) => throw OnlyWindows.Error("WebView2");

        public Task<string> CallDevToolsProtocolMethodAsync(string method, string parameters) =>
            throw OnlyWindows.Error("las herramientas de Chromium (ver cuadros, el pintor, el control por IA)");

        public CoreWebView2DevToolsProtocolEventReceiver GetDevToolsProtocolEventReceiver(string name) =>
            throw OnlyWindows.Error("las herramientas de Chromium");

        public Task CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat format, Stream image) =>
            throw OnlyWindows.Error("la captura de la ventana");
    }
}

namespace Microsoft.Web.WebView2.Wpf
{
    using Microsoft.Web.WebView2.Core;

    /// <summary>El hueco de la WebView2 en la ventana: en Mac sigue vacío (CoreWebView2 es null).</summary>
    public sealed class WebView2
    {
        public CoreWebView2? CoreWebView2 { get; private set; }
        public double ZoomFactor { get; set; } = 1;
        public System.Drawing.Color DefaultBackgroundColor { get; set; }

        public Task EnsureCoreWebView2Async(CoreWebView2Environment? environment = null) =>
            throw OnlyWindowsView.Error();

        public void Dispose()
        {
            // No hay ventana web que soltar.
        }
    }

    internal static class OnlyWindowsView
    {
        public static PlatformNotSupportedException Error() =>
            new("La WebView2 solo está en Windows; en Mac la interfaz va por el modo servidor.");
    }
}
