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

try {
    $running = Get-Process -Name 'Prime Cut Pro' -ErrorAction SilentlyContinue |
        Where-Object { $_.Path -and $_.Path.StartsWith($Target, [StringComparison]::OrdinalIgnoreCase) }
    if ($running) { Show-Message 'Cierra Prime Cut Pro y vuelve a ejecutar el instalador.' 'Warning'; exit 1 }

    New-Item -ItemType Directory -Force -Path $Target | Out-Null
    # La interfaz anterior se quita entera: sus archivos cambian de nombre en cada versión.
    $ui = Join-Path $Target 'ui'
    if (Test-Path -LiteralPath $ui) { Remove-Item -LiteralPath $ui -Recurse -Force }
    Expand-Archive -LiteralPath (Join-Path $PSScriptRoot 'app.zip') -DestinationPath $Target -Force
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'desinstalar.ps1') -Destination $Target -Force
    $tools = Join-Path $PSScriptRoot 'ffmpeg.zip'
    if (Test-Path -LiteralPath $tools) { Expand-Archive -LiteralPath $tools -DestinationPath $Target -Force }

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
    Show-Message "No se pudo instalar: $($_.Exception.Message)" 'Error'
    exit 1
}
