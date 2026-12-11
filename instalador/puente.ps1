# Solo para actualizar Prime Cut Pro 1.9.0 y anteriores, que piden al instalador que se desempaquete y ejecutan este
# archivo: abre el instalador de verdad, en silencio, sobre la carpeta donde ya estaba.
param([string]$Target, [switch]$SinAccesos, [switch]$Silencioso)
$ErrorActionPreference = 'Stop'
$setup = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'instalador.txt') -Encoding UTF8 -TotalCount 1
$log = Join-Path $PSScriptRoot 'registro.txt'
$arguments = '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', "/LOG=`"$log`""
if ($Target) { $arguments += "/DIR=`"$Target`"" }
$run = Start-Process -FilePath $setup -ArgumentList $arguments -Wait -PassThru
if ($run.ExitCode -eq 7) { Write-Output 'Cierra Prime Cut Pro y vuelve a intentarlo.' }
elseif ($run.ExitCode -ne 0) { Write-Output "El instalador terminó con el código $($run.ExitCode). Detalles: $log" }
else { Write-Output 'Prime Cut Pro está instalado.' }
exit $run.ExitCode