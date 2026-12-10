# Instala Prime Cut Pro para este usuario (no pide permisos de administrador).
# Volver a ejecutarlo con una versión nueva la actualiza; los proyectos no se tocan.
param(
    [string]$Target = "$env:LOCALAPPDATA\Programs\Prime Cut Pro",
    # Para pruebas: solo copia los archivos.
    [switch]$SinAccesos,
    [switch]$Silencioso
)
$ErrorActionPreference = 'Stop'

function Show-Message([string]$text, [string]$icon = 'Information') {
    if ($Silencioso) { Write-Output $text; return }
    Add-Type -AssemblyName System.Windows.Forms
    [System.Windows.Forms.MessageBox]::Show($text, 'Prime Cut Pro', 'OK', $icon) | Out-Null
}

# Lo cambiado hasta ahora, para dejarlo como estaba si algo falla a mitad: [ruta, dónde quedó lo anterior].
$changed = New-Object System.Collections.ArrayList
$stamp = '.viejo-' + [guid]::NewGuid().ToString('N').Substring(0, 8)

# Pone lo nuevo en su sitio. Lo anterior se aparta cambiándole el nombre, que Windows permite aunque se esté usando:
# el node.exe que mueve la IA puede estar abierto por Claude, Codex u otro programa.
function Set-Piece([string]$from, [string]$to) {
    $before = ''
    if (Test-Path -LiteralPath $to) {
        $before = $to + $stamp
        Move-Item -LiteralPath $to -Destination $before -Force
    }
    $changed.Add(@($to, $before)) | Out-Null
    Move-Item -LiteralPath $from -Destination $to -Force
}

function Test-Same([string]$one, [string]$other) {
    if (-not (Test-Path -LiteralPath $other -PathType Leaf)) { return $false }
    if ((Get-Item -LiteralPath $one).Length -ne (Get-Item -LiteralPath $other).Length) { return $false }
    (Get-FileHash -LiteralPath $one).Hash -eq (Get-FileHash -LiteralPath $other).Hash
}

function Remove-Leftovers {
    # Lo que aún esté en uso se queda y se quita en la próxima instalación.
    Get-ChildItem -LiteralPath $Target -Recurse -Force -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -match '\.viejo-[0-9a-f]{8}$' } |
        Sort-Object { $_.FullName.Length } -Descending |
        ForEach-Object { Remove-Item -LiteralPath $_.FullName -Recurse -Force -ErrorAction SilentlyContinue }
}

try {
    $running = Get-Process -Name 'Prime Cut Pro' -ErrorAction SilentlyContinue |
        Where-Object { $_.Path -and $_.Path.StartsWith($Target, [StringComparison]::OrdinalIgnoreCase) }
    if ($running) { Show-Message 'Cierra Prime Cut Pro y vuelve a ejecutar el instalador.' 'Warning'; exit 1 }

    New-Item -ItemType Directory -Force -Path $Target | Out-Null
    Remove-Leftovers
    # Todo se desempaqueta aparte antes de tocar nada: si no cabe o se corta, la versión que había sigue entera.
    $fresh = Join-Path $Target '.nuevo'
    if (Test-Path -LiteralPath $fresh) { Remove-Item -LiteralPath $fresh -Recurse -Force }
    $fresh = (New-Item -ItemType Directory -Force -Path $fresh).FullName
    Expand-Archive -LiteralPath (Join-Path $PSScriptRoot 'app.zip') -DestinationPath $fresh -Force
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'desinstalar.ps1') -Destination $fresh -Force
    $tools = Join-Path $PSScriptRoot 'ffmpeg.zip'
    if (Test-Path -LiteralPath $tools) { Expand-Archive -LiteralPath $tools -DestinationPath $fresh -Force }

    # La interfaz se cambia entera: sus archivos tienen otro nombre en cada versión.
    Set-Piece (Join-Path $fresh 'ui') (Join-Path $Target 'ui')
    foreach ($file in Get-ChildItem -LiteralPath $fresh -Recurse -File -Force) {
        $to = Join-Path $Target $file.FullName.Substring($fresh.Length).TrimStart('\')
        if (Test-Same $file.FullName $to) { continue }
        New-Item -ItemType Directory -Force -Path (Split-Path $to) | Out-Null
        Set-Piece $file.FullName $to
    }

    # Ya está todo en su sitio: un fallo de aquí en adelante (los accesos directos) no deshace nada.
    $changed.Clear()
    Remove-Item -LiteralPath $fresh -Recurse -Force -ErrorAction SilentlyContinue
    Remove-Leftovers

    $exe = Join-Path $Target 'Prime Cut Pro.exe'
    if (-not $SinAccesos) {
        $shell = New-Object -ComObject WScript.Shell
        foreach ($folder in [Environment]::GetFolderPath('Programs'), [Environment]::GetFolderPath('Desktop')) {
            $link = $shell.CreateShortcut((Join-Path $folder 'Prime Cut Pro.lnk'))
            $link.TargetPath = $exe
            $link.WorkingDirectory = $Target
            $link.Save()
        }
        $key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\PrimeCutPro'
        New-Item -Path $key -Force | Out-Null
        $values = @{
            DisplayName     = 'Prime Cut Pro'
            DisplayVersion  = (Get-Item -LiteralPath $exe).VersionInfo.ProductVersion.Split('+')[0]
            DisplayIcon     = $exe
            InstallLocation = $Target
            UninstallString = "powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$Target\desinstalar.ps1`""
        }
        foreach ($name in $values.Keys) { Set-ItemProperty -Path $key -Name $name -Value $values[$name] }
    }

    $note = ''
    if (-not (Test-Path -LiteralPath (Join-Path $Target 'ffmpeg.exe')) -and -not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
        $note = "`n`nFalta FFmpeg, que hace falta para importar y exportar. Instálalo o copia ffmpeg.exe y ffprobe.exe en:`n$Target"
    }
    # WebView2 viene con Windows 11; en algún Windows 10 puede faltar.
    $webview = 'Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
    $found = "HKLM:\SOFTWARE\WOW6432Node\$webview", "HKLM:\SOFTWARE\$webview", "HKCU:\Software\$webview" |
        Where-Object { Test-Path -LiteralPath $_ }
    if (-not $found) {
        $note += "`n`nFalta Microsoft Edge WebView2, que dibuja la ventana. Se instala desde la web de Microsoft."
    }
    Show-Message "Prime Cut Pro está instalado.$note"
}
catch {
    $why = $_
    # Se deshace en orden inverso: queda la versión que había.
    for ($i = $changed.Count - 1; $i -ge 0; $i--) {
        $to, $before = $changed[$i]
        try {
            if (Test-Path -LiteralPath $to) { Remove-Item -LiteralPath $to -Recurse -Force }
            if ($before) { Move-Item -LiteralPath $before -Destination $to -Force }
        }
        catch { Write-Warning "No se pudo devolver ${to}: $($_.Exception.Message)" }
    }
    if ($fresh -and (Test-Path -LiteralPath $fresh)) { Remove-Item -LiteralPath $fresh -Recurse -Force -ErrorAction SilentlyContinue }
    Show-Message "No se pudo instalar: $($why.Exception.Message)" 'Error'
    exit 1
}
