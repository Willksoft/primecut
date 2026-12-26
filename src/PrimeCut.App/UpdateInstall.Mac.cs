using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;

namespace PrimeCut.App;

/// <summary>
/// La actualización sola en Mac: el mismo camino que en Windows, con el <c>.zip</c> del release en vez del instalador. Se
/// desempaqueta y se comprueba con la aplicación abierta; al cerrarla, un ayudante cambia la carpeta entera por la nueva.
/// Lo baja la propia aplicación, así que macOS no lo trata como algo recién descargado de internet.
/// </summary>
internal static partial class Updates
{
    private static string FreshFolder => Path.Combine(UpdateFolder, "nueva");

    /// <summary>
    /// La <c>.app</c> desde la que corre, si se puede cambiar por otra. Abierta desde el .dmg o sin moverla a Aplicaciones
    /// (macOS la abre entonces desde una copia de solo lectura), o sin permiso para escribir ahí, se descarga a mano.
    /// </summary>
    private static string? MacBundle()
    {
        // …/Prime Cut Pro.app/Contents/Resources/host/
        var bundle = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..")).TrimEnd('/');
        if (!bundle.EndsWith(".app", StringComparison.Ordinal) || !File.Exists(Path.Combine(bundle, "Contents", "Info.plist"))) return null;
        if (bundle.StartsWith("/Volumes/", StringComparison.Ordinal) || bundle.Contains("/AppTranslocation/", StringComparison.Ordinal)) return null;
        try
        {
            var test = Path.Combine(Path.GetDirectoryName(bundle)!, $".primecut-{Guid.NewGuid():N}");
            File.WriteAllText(test, "");
            File.Delete(test);
            return bundle;
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            // Una cuenta que no administra el Mac no puede escribir en Aplicaciones.
            return null;
        }
    }

    /// <summary>El paquete de Mac va en el mismo release que el instalador de Windows (ver mac/package.json, artifactName).</summary>
    private static Uri MacPackage(Uri setup, string version) =>
        new(setup, $"PrimeCutPro-{version}-mac-{(RuntimeInformation.ProcessArchitecture == Architecture.Arm64 ? "arm64" : "x64")}.zip");

    private static bool IsZip(string file)
    {
        using var head = File.OpenRead(file);
        return head.Length > 1_000_000 && head.ReadByte() == 'P' && head.ReadByte() == 'K';
    }

    /// <summary>La saca del .zip y mira que sea Prime Cut Pro, que diga ser esa versión y que su firma esté entera.</summary>
    private static string Unpack(string target, string package, string version)
    {
        if (Directory.Exists(FreshFolder)) Directory.Delete(FreshFolder, true);
        Directory.CreateDirectory(FreshFolder);
        var fresh = Mac("/usr/bin/ditto", "-x", "-k", package, FreshFolder) is null ? null : Directory.GetDirectories(FreshFolder, "*.app").FirstOrDefault();
        if (fresh is not null
            && Info(fresh, "CFBundleIdentifier") is { Length: > 0 } id && id == Info(target, "CFBundleIdentifier")
            && Info(fresh, "CFBundleShortVersionString") == version
            && Mac("/usr/bin/codesign", "--verify", "--deep", "--strict", fresh) is not null) return fresh;
        Directory.Delete(FreshFolder, true);
        File.Delete(package);
        throw new InvalidOperationException("Lo descargado no es esa versión de Prime Cut Pro.");
    }

    private static string? Info(string bundle, string key) => Mac("/usr/bin/plutil", "-extract", key, "raw", "-o", "-", Path.Combine(bundle, "Contents", "Info.plist"))?.Trim();

    /// <summary>Lo que escribe un programa de macOS, o null si falló.</summary>
    private static string? Mac(string program, params string[] arguments)
    {
        using var run = Process.Start(new ProcessStartInfo(program, arguments) { UseShellExecute = false, RedirectStandardOutput = true, RedirectStandardError = true });
        if (run is null) return null;
        var errors = run.StandardError.ReadToEndAsync();
        var output = run.StandardOutput.ReadToEnd();
        run.WaitForExit();
        if (run.ExitCode == 0) return output;
        Registro.Escribir("actualización", $"{Path.GetFileName(program)} ({run.ExitCode}): {errors.GetAwaiter().GetResult().Trim()}");
        return null;
    }

    /// <summary>Espera a que se cierren el programa y su ventana, cambia una carpeta por la otra y, si se pidió, la abre.</summary>
    private static Process StartMacHelper(string target, string package, string version, bool auto)
    {
        static string Quote(string text) => "'" + text.Replace("'", "'\\''") + "'";
        var fresh = Unpack(target, package, version);
        var script = Path.Combine(UpdateFolder, "actualizar.sh");
        File.WriteAllText(script, $$"""
            #!/bin/sh
            # Lo escribió Prime Cut Pro {{Current}}: pone la {{version}} cuando la aplicación se cierra.
            exec > /dev/null 2>&1 < /dev/null
            app={{Quote(target)}}
            nueva={{Quote(fresh)}}
            anterior={{Quote(Path.Combine(UpdateFolder, "anterior.app"))}}
            reabrir={{Quote(ReopenMark)}}
            instalando={{Quote(InstallingMark)}}

            # También cuenta otra copia abierta entretanto. Con «Reiniciar» no se espera sin fin.
            abierta() { ps -axo command= | grep -F -e "$app/Contents/MacOS/" -e "$app/Contents/Resources/host/PrimeCutPro" | grep -v -F 'grep -F' | grep -q .; }
            vueltas=0
            while kill -0 {{Environment.ProcessId}} || abierta; do
              vueltas=$((vueltas + 1))
              if [ -e "$reabrir" ] && [ "$vueltas" -gt 30 ]; then break; fi
              sleep 1
            done
            [ -d "$nueva" ] || exit 0

            echo $$ > "$instalando"
            rm -rf "$anterior"
            bien=no
            if mv "$app" "$anterior"; then
              if mv "$nueva" "$app"; then
                bien=si
              else
                rm -rf "$app"
                mv "$anterior" "$app"
              fi
            fi
            if [ "$bien" = si ]; then
              rm -rf "$anterior"
            else
              # Sigue la que había. Sola no se vuelve a intentar: al abrir sale el aviso con el botón.
              echo 1 > {{Quote(FailedMark(version))}}
              if [ {{(auto ? "si" : "no")}} = no ] || [ -e "$reabrir" ]; then
                osascript -e {{Quote($"display alert \"Prime Cut Pro\" message \"{Idioma.T("No se pudo actualizar Prime Cut Pro. Sigues con la versión que tenías.", "Prime Cut Pro could not be updated. You still have your previous version.")}\"")}}
              fi
            fi
            rm -rf {{Quote(package)}} {{Quote(FreshFolder)}} "$instalando"
            if [ -e "$reabrir" ]; then
              rm -f "$reabrir"
              open "$app"
            fi
            """.ReplaceLineEndings("\n"), new UTF8Encoding(false));
        return Process.Start(new ProcessStartInfo("/bin/sh", [script]) { UseShellExecute = false, WorkingDirectory = "/" })
            ?? throw new InvalidOperationException("No se pudo preparar la instalación.");
    }
}
