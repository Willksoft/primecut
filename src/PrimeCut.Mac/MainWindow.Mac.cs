namespace PrimeCut.App;

/// <summary>Lo que en Windows pone MainWindow.xaml: el hueco de la WebView2 (en Mac, vacío) y su arranque.</summary>
public partial class MainWindow
{
    private readonly Microsoft.Web.WebView2.Wpf.WebView2 Web = new();

    private void InitializeComponent()
    {
        // La ventana de Mac no tiene XAML: la interfaz la pinta Chromium por el modo servidor.
    }
}
