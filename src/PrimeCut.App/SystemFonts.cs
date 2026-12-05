using System.IO;
using System.Windows;
using System.Windows.Markup;
using System.Windows.Media;
using MediaFonts = System.Windows.Media.Fonts;

namespace PrimeCut.App;

/// <summary>Una familia instalada, con los pesos y la cursiva que trae de verdad.</summary>
public sealed record InstalledFont(string Name, int[] Weights, bool Italic);

/// <summary>
/// Las letras instaladas en Windows. Se leen las carpetas además de la lista del sistema: así
/// aparece una letra instalada mientras la aplicación sigue abierta (la lista del sistema se cachea).
/// </summary>
public static class SystemFonts
{
    public static IReadOnlyList<InstalledFont> Families()
    {
        var sources = new List<FontFamily>();
        var windows = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Windows), "Fonts");
        var own = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Microsoft", "Windows", "Fonts");
        foreach (var folder in new[] { windows, own })
        {
            if (!Directory.Exists(folder)) continue;
            try
            {
                sources.AddRange(MediaFonts.GetFontFamilies(folder + Path.DirectorySeparatorChar));
            }
            catch (Exception e) when (e is ArgumentException or IOException or NotSupportedException or UnauthorizedAccessException)
            {
                // Una carpeta de letras que no se puede leer no impide ver las demás.
            }
        }
        // Solo si las carpetas no dieron nada (instalación rara): la lista del sistema se cachea
        // y podría no ver una letra recién instalada, así que no se usa cuando ya hay carpetas.
        if (sources.Count == 0)
        {
            try
            {
                sources.AddRange(MediaFonts.SystemFontFamilies);
            }
            catch (Exception e) when (e is ArgumentException or InvalidOperationException)
            {
                // Sin la lista del sistema no hay nada más que mirar.
            }
        }

        var english = XmlLanguage.GetLanguage("en-us");
        var found = new Dictionary<string, (HashSet<int> Weights, bool Italic)>(StringComparer.CurrentCultureIgnoreCase);
        foreach (var family in sources)
        {
            var name = family.FamilyNames.TryGetValue(english, out var value) ? value : family.FamilyNames.Values.FirstOrDefault();
            if (string.IsNullOrWhiteSpace(name)) continue;
            if (!found.TryGetValue(name, out var entry))
            {
                entry = (new HashSet<int>(), false);
                found[name] = entry;
            }
            try
            {
                foreach (var typeface in family.GetTypefaces())
                {
                    entry.Weights.Add(Math.Clamp(typeface.Weight.ToOpenTypeWeight(), 100, 900));
                    if (typeface.Style.Equals(FontStyles.Italic) || typeface.Style.Equals(FontStyles.Oblique))
                        entry.Italic = true;
                }
            }
            catch (Exception e) when (e is ArgumentException or InvalidOperationException)
            {
                // Una familia con archivos rotos sigue estando, con el peso normal.
            }
            if (entry.Weights.Count == 0) entry.Weights.Add(400);
            found[name] = entry;
        }
        return found
            .Select(pair => new InstalledFont(pair.Key, [.. pair.Value.Weights.Order()], pair.Value.Italic))
            .OrderBy(f => f.Name, StringComparer.CurrentCultureIgnoreCase)
            .ToList();
    }
}
