using System.Globalization;

namespace PrimeCut.App;

/// <summary>
/// El idioma de las ventanas que no dibuja la interfaz (abrir, guardar, elegir carpeta). Lo demás lo traduce la interfaz
/// con su diccionario. Empieza con el de Windows y la interfaz dice el suyo al abrirse, por si se eligió otro en Ajustes.
/// </summary>
internal static class Idioma
{
    public static bool Ingles { get; set; } = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName != "es";

    public static string T(string es, string en) => Ingles ? en : es;
}
