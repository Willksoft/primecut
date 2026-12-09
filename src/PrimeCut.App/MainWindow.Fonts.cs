using System.IO;
using System.Text.Json;
using Microsoft.Win32;

namespace PrimeCut.App;

/// <summary>Las letras propias que la persona importa: se guardan y se leen desde la interfaz.</summary>
public partial class MainWindow
{
    private readonly FontLibrary fontLibrary = new(FontLibrary.DefaultFolder);

    /// <summary>Elige un archivo de letra y lo deja en la biblioteca.</summary>
    private OwnFont? ImportFont()
    {
        var dialog = new OpenFileDialog
        {
            Title = Idioma.T("Importar letra", "Import font"),
            Filter = Idioma.T("Letras", "Fonts") + "|*.ttf;*.otf;*.woff;*.woff2",
            Multiselect = false,
        };
        if (dialog.ShowDialog(this) != true) return null;
        try
        {
            return fontLibrary.Import(dialog.FileName);
        }
        catch (Exception e) when (e is InvalidOperationException or IOException or UnauthorizedAccessException)
        {
            throw new InvalidOperationException(e.Message);
        }
    }

    /// <summary>Una letra que se arrastró hasta el selector (llega en base64).</summary>
    private OwnFont SaveFont(JsonElement request)
    {
        var name = request.GetProperty("name").GetString() ?? "Letra";
        var extension = Path.GetExtension(name);
        if (string.IsNullOrEmpty(extension))
            throw new InvalidOperationException("El archivo de letra no tiene extensión.");
        byte[] bytes;
        try
        {
            bytes = Convert.FromBase64String(request.GetProperty("data").GetString()!);
        }
        catch (FormatException)
        {
            throw new InvalidOperationException("El archivo de letra no es válido.");
        }
        return fontLibrary.Save(Path.GetFileNameWithoutExtension(name), extension, bytes);
    }
}
