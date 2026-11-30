# Quita Prime Cut Pro. Los proyectos de Documentos y tus videos no se tocan.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms

$target = $PSScriptRoot
# Solo se borra una carpeta que sea de verdad la del programa.
if (-not (Test-Path -LiteralPath (Join-Path $target 'Prime Cut Pro.exe'))) { exit 1 }
if (Get-Process -Name 'Prime Cut Pro' -ErrorAction SilentlyContinue) {
    [System.Windows.Forms.MessageBox]::Show('Cierra Prime Cut Pro y vuelve a intentarlo.', 'Prime Cut Pro') | Out-Null
    exit 1
}
$answer = [System.Windows.Forms.MessageBox]::Show('¿Quitar Prime Cut Pro de este equipo?', 'Prime Cut Pro', 'YesNo', 'Question')
if ($answer -ne 'Yes') { exit 0 }

foreach ($folder in [Environment]::GetFolderPath('Programs'), [Environment]::GetFolderPath('Desktop')) {
    $link = Join-Path $folder 'Prime Cut Pro.lnk'
    if (Test-Path -LiteralPath $link) { Remove-Item -LiteralPath $link -Force }
}
$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\PrimeCutPro'
if (Test-Path $key) { Remove-Item -Path $key -Recurse -Force }

# Solo lo que puso el instalador; si añadiste algo en la carpeta, se queda.
# La licencia delata que FFmpeg vino con el instalador y no lo copiaste tú.
if (Test-Path -LiteralPath (Join-Path $target 'FFmpeg-LICENSE.txt')) {
    foreach ($name in 'ffmpeg.exe', 'ffprobe.exe', 'FFmpeg-LICENSE.txt') {
        $path = Join-Path $target $name
        if (Test-Path -LiteralPath $path) { Remove-Item -LiteralPath $path -Force }
    }
}
foreach ($name in 'ui', 'Prime Cut Pro.exe', 'Microsoft.Web.WebView2.Core.xml', 'Microsoft.Web.WebView2.WinForms.xml',
    'Microsoft.Web.WebView2.Wpf.xml', 'desinstalar.ps1') {
    $path = Join-Path $target $name
    if (Test-Path -LiteralPath $path) { Remove-Item -LiteralPath $path -Recurse -Force }
}
if (-not (Get-ChildItem -LiteralPath $target -Force)) { Remove-Item -LiteralPath $target -Force }
[System.Windows.Forms.MessageBox]::Show('Prime Cut Pro se ha quitado.', 'Prime Cut Pro') | Out-Null
