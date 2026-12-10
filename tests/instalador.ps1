# Prueba del instalador en una carpeta temporal, sin accesos directos ni registro de Windows:
#   1. instala, 2. instala encima con el Node de la aplicación en uso (pasa si una IA está conectada),
#   3. un paquete roto no estropea lo que había.
param([string]$Node = (Get-Command node.exe -ErrorAction Stop).Source)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$work = Join-Path ([IO.Path]::GetTempPath()) ('PrimeCutPro-instalador-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
$bad = 0

function Check([string]$what, [bool]$ok) {
    Write-Output "$(if ($ok) { 'bien' } else { 'MAL ' })  $what"
    if (-not $ok) { $script:bad++ }
}

function New-Package([string]$version) {
    $app = Join-Path $work "app-$version"
    $package = Join-Path $work "paquete-$version"
    foreach ($folder in 'node', 'ui', 'agent') { New-Item -ItemType Directory -Force -Path (Join-Path $app $folder) | Out-Null }
    New-Item -ItemType Directory -Force -Path $package | Out-Null
    Copy-Item -LiteralPath "$env:SystemRoot\System32\where.exe" -Destination (Join-Path $app 'Prime Cut Pro.exe')
    Copy-Item -LiteralPath $Node -Destination (Join-Path $app 'node\node.exe')
    # El Node de otra versión no es igual: unos bytes de más al final bastan y sigue funcionando.
    $stream = [IO.File]::Open((Join-Path $app 'node\node.exe'), 'Append')
    $stream.Write([Text.Encoding]::ASCII.GetBytes($version), 0, $version.Length)
    $stream.Close()
    Set-Content -LiteralPath (Join-Path $app "ui\index-$version.js") -Value $version
    Set-Content -LiteralPath (Join-Path $app 'agent\primecut.mjs') -Value $version
    Compress-Archive -Path (Join-Path $app '*') -DestinationPath (Join-Path $package 'app.zip')
    Copy-Item -LiteralPath (Join-Path $root 'instalador\instalar.ps1'), (Join-Path $root 'instalador\desinstalar.ps1') -Destination $package
    $package
}

function Install([string]$package) {
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $package 'instalar.ps1') -Target $target -SinAccesos -Silencioso | Out-Host
    $script:code = $LASTEXITCODE
}

function Test-Version([string]$version) {
    (Test-Path -LiteralPath (Join-Path $target "ui\index-$version.js")) -and
    (@(Get-ChildItem -LiteralPath (Join-Path $target 'ui')).Count -eq 1) -and
    ((Get-Content -LiteralPath (Join-Path $target 'agent\primecut.mjs')) -eq $version)
}

function Get-Leftover { @(Get-ChildItem -LiteralPath $target -Recurse -Force | Where-Object { $_.Name -match '\.viejo-|^\.nuevo$' }) }

$using = $null
try {
    $target = Join-Path $work 'Prime Cut Pro'
    $one = New-Package 'uno'
    $two = New-Package 'dos'

    Install $one
    Check 'instala en una carpeta vacía' ($code -eq 0 -and (Test-Version 'uno'))

    $using = Start-Process -FilePath (Join-Path $target 'node\node.exe') -ArgumentList '-e', 'setTimeout(Object,120000)' -WindowStyle Hidden -PassThru
    Start-Sleep -Seconds 2
    Check 'el Node de prueba sigue abierto' (-not $using.HasExited)
    Install $two
    Check 'con el Node en uso, instala la nueva' ($code -eq 0 -and (Test-Version 'dos'))
    Check 'y el Node nuevo queda puesto' ((Get-FileHash -LiteralPath (Join-Path $target 'node\node.exe')).Hash -eq (Get-FileHash -LiteralPath (Join-Path $work 'app-dos\node\node.exe')).Hash)

    $using.Kill(); $using.WaitForExit(); $using = $null
    Install $two
    Check 'repetir no cambia nada y limpia lo apartado' ($code -eq 0 -and (Test-Version 'dos') -and (Get-Leftover).Count -eq 0)

    # Cortado a mitad de cambiar los archivos: uno que Windows no deja ni apartar.
    $held = [IO.File]::Open((Join-Path $target 'agent\primecut.mjs'), 'Open', 'Read', 'None')
    Install $one
    $held.Close()
    Check 'si falla a mitad, vuelve a la que había' ($code -ne 0 -and (Test-Version 'dos') -and (Get-Leftover).Count -eq 0)

    Set-Content -LiteralPath (Join-Path $one 'app.zip') -Value 'esto no es un zip'
    Install $one
    Check 'un paquete roto deja la que había' ($code -ne 0 -and (Test-Version 'dos') -and (Get-Leftover).Count -eq 0)
}
finally {
    if ($using -and -not $using.HasExited) { $using.Kill(); $using.WaitForExit() }
    Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue
}
if ($bad) { Write-Output "$bad comprobaciones mal."; exit 1 }
Write-Output 'Instalador: todo bien.'
# Sin esto saldría con el código de la última instalación, que falla a propósito.
exit 0
