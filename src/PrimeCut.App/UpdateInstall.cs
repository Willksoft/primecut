using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;

namespace PrimeCut.App;

/// <summary>
/// Bajar el instalador de la versión nueva e instalarla al cerrar la aplicación. Puede ir solo, sin que nadie pulse nada,
/// así que: una descarga cortada sigue donde iba, lo ya bajado sirve la próxima vez, no se gastan datos en una conexión
/// de uso medido, no se empieza mientras se apaga Windows y una versión que falló no se vuelve a intentar sola.
/// </summary>
internal static partial class Updates
{
    private static string UpdateFolder => Path.Combine(Path.GetTempPath(), "PrimeCutPro-actualizacion");

    /// <summary>Si existe, al terminar de instalar se vuelve a abrir la aplicación.</summary>
    private static string ReopenMark => Path.Combine(UpdateFolder, "reabrir");

    /// <summary>Lo deja el ayudante mientras instala.</summary>
    private static string InstallingMark => Path.Combine(UpdateFolder, "instalando");

    /// <summary>Qué proceso es el ayudante y cuándo empezó: puede seguir esperando desde la vez anterior que se abrió.</summary>
    private static string HelperMark => Path.Combine(UpdateFolder, "ayudante");

    private static string SetupFile(string version) => Path.Combine(UpdateFolder, OperatingSystem.IsMacOS() ? $"PrimeCutPro-{version}.zip" : $"PrimeCutPro-Setup-{version}.exe");
    private static string FailedMark(string version) => Path.Combine(UpdateFolder, $"fallo-{version}.txt");

    /// <summary>Si la descarga lleva este tiempo sin recibir nada, se da por cortada.</summary>
    private static readonly TimeSpan Stalled = TimeSpan.FromSeconds(60);

    /// <summary>Una sola descarga a la vez: pulsar «Actualizar» mientras se baja sola espera a esa.</summary>
    private static readonly SemaphoreSlim Turn = new(1, 1);

    private static string? prepared;

    [GeneratedRegex(@"^\d{1,5}(\.\d{1,5}){1,3}$")]
    private static partial Regex VersionText();

    /// <summary>
    /// Baja el instalador de esa versión y deja un ayudante esperando a que la aplicación se cierre para instalarla en
    /// silencio, en la misma carpeta (los proyectos no se tocan). <paramref name="auto"/>: nadie lo pidió, va solo.
    /// Devuelve «ready» (se instala al cerrar), «manual» (esta copia no salió del instalador: se descarga a mano),
    /// «metered» (conexión de uso medido: mejor preguntar) o «failed» (esa versión ya falló al instalarse sola).
    /// </summary>
    public static async Task<string> PrepareAsync(string url, string version, bool auto, CancellationToken cancel)
    {
        var target = InstalledFolder();
        if (target is null) return "manual";
        if (!VersionText().IsMatch(version)) throw new InvalidOperationException("La versión nueva no tiene un número válido.");
        var uri = Checked(url);
        // Abrir un enlace es una cosa; instalar, solo lo publicado en el repositorio de Prime Cut Pro.
        if (!uri.IsLoopback && !(uri.Host == "github.com" && uri.AbsolutePath.StartsWith("/Willksoft/primecut/releases/download/", StringComparison.OrdinalIgnoreCase)))
            throw new InvalidOperationException("Ese instalador no es de Prime Cut Pro.");
        if (OperatingSystem.IsMacOS()) uri = MacPackage(uri, version);
        await Turn.WaitAsync(cancel);
        try
        {
            if (prepared == version && HelperRunning() is { } waiting)
            {
                waiting.Dispose();
                return "ready";
            }
            if (auto && File.Exists(FailedMark(version))) return "failed";
            HoldInstall();
            Directory.CreateDirectory(UpdateFolder);
            Tidy(version);
            var setup = SetupFile(version);
            if (!File.Exists(setup))
            {
                if (auto && Metered()) return "metered";
                await DownloadAsync(uri, setup, version, cancel);
            }
            if (!auto) File.Delete(FailedMark(version));
            // En Mac desempaqueta y comprueba la firma: fuera del hilo de la ventana.
            await Task.Run(() => StartHelper(target, setup, version, auto), cancel);
            prepared = version;
            return "ready";
        }
        finally
        {
            Turn.Release();
        }
    }

    /// <summary>Quita lo de otras versiones y las marcas de la vez anterior. Lo bajado a medias de esta se queda.</summary>
    private static void Tidy(string version)
    {
        var setup = SetupFile(version);
        string[] keep = [setup, setup + ".part", FailedMark(version)];
        foreach (var file in Directory.GetFiles(UpdateFolder))
        {
            if (keep.Contains(file, StringComparer.OrdinalIgnoreCase)) continue;
            try
            {
                File.Delete(file);
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException)
            {
                // Algo lo tiene abierto (un antivirus): se quitará la próxima vez.
            }
        }
    }

    private static async Task DownloadAsync(Uri uri, string setup, string version, CancellationToken cancel)
    {
        var part = setup + ".part";
        var have = File.Exists(part) ? new FileInfo(part).Length : 0;
        using var client = new HttpClient { Timeout = Timeout.InfiniteTimeSpan };
        client.DefaultRequestHeaders.UserAgent.ParseAdd($"PrimeCutPro/{Current}");
        using var idle = CancellationTokenSource.CreateLinkedTokenSource(cancel);
        idle.CancelAfter(Stalled);
        try
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, uri);
            if (have > 0) request.Headers.Range = new RangeHeaderValue(have, null);
            using var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, idle.Token);
            if (response.RequestMessage?.RequestUri is { } final && !Trusted(final))
                throw new InvalidOperationException("La descarga terminó en un sitio que no es de Prime Cut Pro.");
            if (have > 0 && response.StatusCode == HttpStatusCode.RequestedRangeNotSatisfiable)
            {
                // Lo que había no encaja con el archivo: la próxima vez se empieza de cero.
                File.Delete(part);
                throw new IOException("La descarga anterior no servía. Vuelve a probar.");
            }
            response.EnsureSuccessStatusCode();
            var range = response.Content.Headers.ContentRange;
            var goesOn = response.StatusCode == HttpStatusCode.PartialContent && range?.From == have;
            var total = goesOn ? range?.Length : response.Content.Headers.ContentLength;
            await using (var source = await response.Content.ReadAsStreamAsync(idle.Token))
            await using (var file = new FileStream(part, goesOn ? FileMode.Append : FileMode.Create, FileAccess.Write))
            {
                var buffer = new byte[128 * 1024];
                int read;
                while ((read = await source.ReadAsync(buffer, idle.Token)) > 0)
                {
                    idle.CancelAfter(Stalled);
                    await file.WriteAsync(buffer.AsMemory(0, read), idle.Token);
                }
            }
            if (total is { } size && new FileInfo(part).Length != size) throw new IOException("La descarga se cortó. Al volver a probar sigue donde iba.");
        }
        catch (OperationCanceledException) when (!cancel.IsCancellationRequested)
        {
            throw new IOException("La descarga se paró. Al volver a probar sigue donde iba.");
        }
        if (!IsSetup(part, version))
        {
            File.Delete(part);
            throw new InvalidOperationException("Lo descargado no es el instalador de esa versión de Prime Cut Pro.");
        }
        File.Move(part, setup, true);
    }

    /// <summary>
    /// Es un programa y dice ser esa versión: si fuera otra, al abrir seguiría habiendo «una nueva» y se instalaría sin fin.
    /// </summary>
    private static bool IsSetup(string file, string version)
    {
        // El .zip de Mac se mira por dentro al desempaquetarlo (UpdateInstall.Mac.cs).
        if (OperatingSystem.IsMacOS()) return IsZip(file);
        using (var head = File.OpenRead(file))
        {
            if (head.Length < 1_000_000 || head.ReadByte() != 'M' || head.ReadByte() != 'Z') return false;
        }
        var info = FileVersionInfo.GetVersionInfo(file);
        var wanted = version.Split('.').Select(int.Parse).Concat([0, 0, 0]).Take(4);
        return wanted.SequenceEqual([info.FileMajorPart, info.FileMinorPart, info.FileBuildPart, info.FilePrivatePart]);
    }

    /// <summary>El ayudante espera a que se cierre la aplicación, instala y, si se pidió, la vuelve a abrir.</summary>
    private static void StartHelper(string target, string setup, string version, bool auto)
    {
        if (OperatingSystem.IsMacOS())
        {
            using var helper = StartMacHelper(target, setup, version, auto);
            File.WriteAllText(HelperMark, $"{helper.Id} {helper.StartTime.ToFileTimeUtc()}");
            return;
        }
        static string Quote(string text) => "'" + text.Replace("'", "''") + "'";
        var script = Path.Combine(UpdateFolder, "actualizar.ps1");
        File.WriteAllText(script, $$"""
            # Lo escribió Prime Cut Pro {{Current}}: instala la {{version}} cuando la aplicación se cierra.
            $ErrorActionPreference = 'Stop'
            $programa = {{Quote(Path.Combine(target, "Prime Cut Pro.exe"))}}
            $instalador = {{Quote(setup)}}
            $reabrir = {{Quote(ReopenMark)}}
            $instalando = {{Quote(InstallingMark)}}
            $sola = ${{(auto ? "true" : "false")}}

            # También cuentan las copias sin ventana (una IA o el navegador usándola). Con «Reiniciar» no se espera sin fin.
            try { Wait-Process -Id {{Environment.ProcessId}} -ErrorAction Stop } catch { <# ya estaba cerrada #> }
            $vueltas = 0
            while (@(Get-Process -Name 'Prime Cut Pro' -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $programa }).Count -gt 0) {
                if ((Test-Path -LiteralPath $reabrir) -and ++$vueltas -gt 15) { break }
                Start-Sleep -Seconds 1
            }
            if (-not (Test-Path -LiteralPath $instalador)) { exit }

            Set-Content -LiteralPath $instalando -Value $PID
            $log = Join-Path {{Quote(UpdateFolder)}} 'instalacion.txt'
            $run = Start-Process -FilePath $instalador -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', {{Quote($"/DIR=\"{target}\"")}}, "/LOG=`"$log`"" -PassThru
            $null = $run.Handle
            $dicho = $false
            while (-not $run.WaitForExit(300)) {
                # Alguien la quiere abrir ya: se le dice que espere, sin tener abierto el programa que se está cambiando.
                if (-not $dicho -and (Test-Path -LiteralPath $reabrir)) {
                    $dicho = $true
                    $null = (New-Object -ComObject WScript.Shell).Popup({{Quote(Idioma.T($"Se está instalando la versión {version}. Se abre sola al terminar.", $"Installing version {version}. It opens by itself when it finishes."))}}, 8, 'Prime Cut Pro', 64)
                }
            }
            Remove-Item -LiteralPath $instalando, $instalador -Force -ErrorAction SilentlyContinue
            if ($run.ExitCode -ne 0) {
                # El instalador deja la versión que había. Sola no se vuelve a intentar: al abrir sale el aviso con el botón.
                Set-Content -LiteralPath {{Quote(FailedMark(version))}} -Value $run.ExitCode
                if (-not $sola -or (Test-Path -LiteralPath $reabrir)) {
                    Add-Type -AssemblyName System.Windows.Forms
                    [System.Windows.Forms.MessageBox]::Show({{Quote(Idioma.T("No se pudo actualizar Prime Cut Pro. Sigues con la versión que tenías.", "Prime Cut Pro could not be updated. You still have your previous version."))}} + "`n`n$log ($($run.ExitCode))", 'Prime Cut Pro', 'OK', 'Error') | Out-Null
                }
            }
            if (Test-Path -LiteralPath $reabrir) {
                Remove-Item -LiteralPath $reabrir -Force -ErrorAction SilentlyContinue
                Start-Process -FilePath $programa
            }
            """, new UTF8Encoding(true));
        using var started = Process.Start(new ProcessStartInfo("powershell.exe")
        {
            UseShellExecute = false,
            CreateNoWindow = true,
            ArgumentList = { "-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-File", script },
        }) ?? throw new InvalidOperationException("No se pudo preparar la instalación.");
        File.WriteAllText(HelperMark, $"{started.Id} {started.StartTime.ToFileTimeUtc()}");
    }

    /// <summary>
    /// El ayudante, si sigue en marcha. Se mira también cuándo empezó: Windows reutiliza los números de proceso.
    /// </summary>
    private static Process? HelperRunning()
    {
        try
        {
            if (!File.Exists(HelperMark)) return null;
            var parts = File.ReadAllText(HelperMark).Split(' ');
            if (parts.Length != 2 || !int.TryParse(parts[0], out var id) || !long.TryParse(parts[1], out var since)) return null;
            var process = Process.GetProcessById(id);
            if (!process.HasExited && process.StartTime.ToFileTimeUtc() == since) return process;
            process.Dispose();
            return null;
        }
        catch (Exception e) when (e is ArgumentException or InvalidOperationException or IOException or UnauthorizedAccessException or System.ComponentModel.Win32Exception)
        {
            // Ya terminó, o ese número es ahora de un programa de otra cuenta.
            return null;
        }
    }

    /// <summary>Al cerrar para actualizar, el ayudante vuelve a abrir la aplicación cuando termina.</summary>
    public static void ReopenAfterInstall()
    {
        if (Directory.Exists(UpdateFolder)) File.WriteAllText(ReopenMark, "");
    }

    /// <summary>
    /// Al abrir: si el ayudante está instalando la versión nueva, se le pide que abra la aplicación al terminar y esta
    /// copia no debe seguir (sus archivos se están cambiando).
    /// </summary>
    public static bool WaitForInstall()
    {
        try
        {
            // Sin ayudante en marcha, la marca es de una vez que se cortó: se abre con normalidad.
            if (!File.Exists(InstallingMark)) return false;
            using var running = HelperRunning();
            if (running is null) return false;
            ReopenAfterInstall();
            return true;
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            // No se le pudo dejar el recado: mejor abrir la aplicación que no abrir nada.
            return false;
        }
    }

    /// <summary>
    /// No instalar al cerrar: Windows se apaga (se quedaría a medias) o la persona apagó «Actualizar sola». Lo bajado se queda.
    /// </summary>
    public static void HoldInstall()
    {
        try
        {
            using var waiting = HelperRunning();
            if (waiting is not null && !File.Exists(InstallingMark)) waiting.Kill();
        }
        catch (Exception e) when (e is InvalidOperationException or System.ComponentModel.Win32Exception)
        {
            // Ya había terminado.
        }
        prepared = null;
    }

    /// <summary>True si Windows dice que esta conexión cobra por lo que se baja (el móvil compartiendo datos, por ejemplo).</summary>
    private static bool Metered()
    {
        try
        {
            if (Type.GetTypeFromCLSID(new Guid("DCB00C01-570F-4A9B-8D69-199FDBA5723B")) is not { } type) return false;
            if (Activator.CreateInstance(type) is not INetworkCostManager manager) return false;
            manager.GetCost(out var cost, IntPtr.Zero);
            // Fija (2), variable (4), por encima del límite (0x10000) o en itinerancia (0x40000).
            return (cost & (0x2 | 0x4 | 0x10000 | 0x40000)) != 0;
        }
        catch (Exception e) when (e is COMException or InvalidCastException or PlatformNotSupportedException)
        {
            // Sin ese servicio de Windows no se sabe: como una conexión normal.
            return false;
        }
    }

    [ComImport, Guid("DCB00008-570F-4A9B-8D69-199FDBA5723B"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface INetworkCostManager
    {
        void GetCost(out uint cost, IntPtr destination);
    }
}
