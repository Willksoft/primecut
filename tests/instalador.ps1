# Prueba del instalador en una carpeta temporal. Usa el instalador de pruebas (crear.ps1 -Prueba), con otra identidad:
# no toca los accesos directos ni la copia de Prime Cut Pro que haya en el equipo. Necesita Inno Setup.
#   1. instala, 2. instala encima con el Node de su carpeta en uso (pasa si una IA está conectada) y lo respeta, 3. si falla a mitad
#   vuelve a lo que había, 4. con el programa abierto no toca nada, 5. se actualiza desde las versiones viejas,
#   6. se cambia de carpeta y 7. se quita.
param([string]$Node = (Get-Command node.exe -ErrorAction Stop).Source)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$work = Join-Path ([IO.Path]::GetTempPath()) ('PrimeCutPro-instalador-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\PrimeCutProPrueba_is1'
$quiet = '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART'
$bad = 0

function Check([string]$what, [bool]$ok) {
    Write-Output "$(if ($ok) { 'bien' } else { 'MAL ' })  $what"
    if (-not $ok) { $script:bad++ }
}

function New-Package([string]$version) {
    $app = Join-Path $work "app-$version"
    foreach ($folder in 'node', 'ui', 'agent') { New-Item -ItemType Directory -Force -Path (Join-Path $app $folder) | Out-Null }
    # Una copia de Node hace de programa: así se puede dejar abierto.
    # El Node de la carpeta de la aplicación no se mete en el instalador.
    foreach ($copy in 'Prime Cut Pro.exe', 'node\node.exe', 'avprueba-1.dll') {
        Copy-Item -LiteralPath $Node -Destination (Join-Path $app $copy)
        # El de otra versión no es igual: unos bytes de más al final bastan y sigue funcionando.
        $stream = [IO.File]::Open((Join-Path $app $copy), 'Append')
        $stream.Write([Text.Encoding]::ASCII.GetBytes($version), 0, $version.Length)
        $stream.Close()
    }
    Set-Content -LiteralPath (Join-Path $app "ui\index-$version.js") -Value $version
    Set-Content -LiteralPath (Join-Path $app 'agent\primecut.mjs') -Value $version
    $out = Join-Path $work "instalador $version"
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root 'instalador\crear.ps1') -App $app -Salida $out -Version '1.2.3' -Prueba -SinFFmpeg | Out-Host
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear el instalador de pruebas.' }
    Join-Path $out 'PrimeCutPro-Prueba.exe'
}

function Invoke-Quiet([string]$file, [string[]]$arguments) {
    $run = Start-Process -FilePath $file -ArgumentList $arguments -PassThru
    $null = $run.Handle
    if (-not $run.WaitForExit(180000)) { $run.Kill(); throw "$file no termina." }
    $run.ExitCode
}

function Install([string]$setup, [string]$where = $target) {
    $script:code = Invoke-Quiet $setup ($quiet + "/DIR=`"$where`"" + "/LOG=`"$work\registro.txt`"")
}

function Test-Version([string]$version, [string]$where = $target) {
    (Test-Path -LiteralPath (Join-Path $where "ui\index-$version.js")) -and
    (@(Get-ChildItem -LiteralPath (Join-Path $where 'ui')).Count -eq 1) -and
    ((Get-Content -LiteralPath (Join-Path $where 'agent\primecut.mjs')) -eq $version)
}

function Test-Equal([string]$one, [string]$other) { (Get-FileHash -LiteralPath $one).Hash -eq (Get-FileHash -LiteralPath $other).Hash }
function Get-Leftover { @(Get-ChildItem -LiteralPath $target -Recurse -Force | Where-Object { $_.Name -match '\.viejo-|\.tmp$' }) }
function Start-Held([string]$file) {
    $script:using = Start-Process -FilePath $file -ArgumentList '-e', 'setTimeout(Object,180000)' -WindowStyle Hidden -PassThru
    Start-Sleep -Seconds 2
    if ($using.HasExited) { throw "$file no se quedó abierto." }
}
function Stop-Held { $script:using.Kill(); $script:using.WaitForExit(); $script:using = $null }

$using = $null
try {
    # Con espacios y acentos, como puede ser el nombre de usuario.
    $target = Join-Path $work 'José Pérez\Prime Cut Pro'
    $one = New-Package 'uno'
    $two = New-Package 'dos'

    # La carpeta de siempre, donde la buscan las IA conectadas: se instale donde se instale, lleva a ella.
    $usual = Join-Path $work 'la de siempre'
    $env:PRIMECUT_PRUEBA_CARPETA = $usual

    Install $one
    Check 'instala en una carpeta vacía' ($code -eq 0 -and (Test-Version 'uno'))
    Check 'y Windows sabe dónde está' ((Get-ItemProperty -Path $key).InstallLocation.TrimEnd('\') -eq $target)

    Check 'sin Node dentro' (-not (Test-Path -LiteralPath (Join-Path $target 'node')))
    # El que descargó la aplicación, o el que traían las versiones hasta la 1.9.
    New-Item -ItemType Directory -Force -Path (Join-Path $target 'node') | Out-Null
    Copy-Item -LiteralPath $Node -Destination (Join-Path $target 'node\node.exe')
    Start-Held (Join-Path $target 'node\node.exe')
    Install $two
    Check 'con el Node en uso, instala la nueva' ($code -eq 0 -and (Test-Version 'dos'))
    Check 'y el Node que había se queda' (Test-Equal (Join-Path $target 'node\node.exe') $Node)
    Check 'sin cerrar el que estaba abierto' (-not $using.HasExited)
    Stop-Held
    Install $two
    Check 'repetir no cambia nada y limpia lo apartado' ($code -eq 0 -and (Test-Version 'dos') -and (Get-Leftover).Count -eq 0)

    # Cortado a mitad de cambiar los archivos: uno que Windows no deja ni apartar.
    $held = [IO.File]::Open((Join-Path $target 'agent\primecut.mjs'), 'Open', 'Read', 'None')
    Install $one
    $held.Close()
    Check 'si falla a mitad, vuelve a la que había' ($code -ne 0 -and (Test-Version 'dos') -and (Get-Leftover).Count -eq 0)
    Check 'con sus mismos programas' ((Test-Equal (Join-Path $target 'node\node.exe') $Node) -and (Test-Equal (Join-Path $target 'Prime Cut Pro.exe') (Join-Path $work 'app-dos\Prime Cut Pro.exe')))

    Start-Held (Join-Path $target 'Prime Cut Pro.exe')
    Install $one
    Check 'con el programa abierto, no toca nada' ($code -ne 0 -and (Test-Version 'dos') -and (Get-Leftover).Count -eq 0)
    Stop-Held

    # Como lo hacen las versiones 1.9.0 y anteriores (Updates.cs): desempaquetar y ejecutar lo de dentro.
    $update = Join-Path $work 'actualizacion'
    New-Item -ItemType Directory -Force -Path "$update\paquete" | Out-Null
    $null = Invoke-Quiet $one @('/Q', '/C', "/T:$update\paquete")
    Check 'las versiones viejas encuentran lo que buscan' ((Test-Path -LiteralPath "$update\paquete\instalar.ps1") -and (Test-Path -LiteralPath "$update\paquete\app.zip") -and (Test-Version 'dos'))
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$update\paquete\instalar.ps1" -Target $target -Silencioso | Out-Host
    Check 'y se actualizan' ($LASTEXITCODE -eq 0 -and (Test-Version 'uno'))

    Set-Content -LiteralPath (Join-Path $target 'mio.txt') -Value 'mío'
    $other = Join-Path $work 'otra carpeta'
    Install $two $other
    Check 'se cambia de carpeta' ($code -eq 0 -and (Test-Version 'dos' $other))
    Check 'y el Node se va con ella' (Test-Equal (Join-Path $other 'node\node.exe') $Node)
    Check 'y de la anterior solo queda lo tuyo' ((@(Get-ChildItem -LiteralPath $target -Force).Name -join ' ') -eq 'mio.txt')
    Check 'las IA la encuentran donde siempre' ((Test-Version 'dos' $usual) -and (Get-Item -LiteralPath $usual).LinkType -eq 'Junction')
    Install $one $usual
    Check 'vuelve a la carpeta de siempre' ($code -eq 0 -and (Test-Version 'uno' $usual) -and -not (Get-Item -LiteralPath $usual).LinkType -and -not (Test-Path -LiteralPath $other))
    Install $two $other
    Check 'y se vuelve a cambiar' ($code -eq 0 -and (Test-Version 'dos' $other) -and (Get-Item -LiteralPath $usual).LinkType -eq 'Junction' -and (Test-Path -LiteralPath (Join-Path $usual 'node\node.exe')))

    Set-Content -LiteralPath (Join-Path $other 'mio.txt') -Value 'mío'
    $code = Invoke-Quiet (Join-Path $other 'unins000.exe') $quiet
    # El desinstalador sigue un momento desde una copia suya.
    for ($i = 0; $i -lt 40 -and @(Get-ChildItem -LiteralPath $other -Force).Count -gt 1; $i++) { Start-Sleep -Milliseconds 500 }
    Check 'se quita y deja lo tuyo' ($code -eq 0 -and (@(Get-ChildItem -LiteralPath $other -Force).Name -join ' ') -eq 'mio.txt' -and -not (Test-Path -Path $key) -and -not (Test-Path -LiteralPath $usual))
}
finally {
    if ($using -and -not $using.HasExited) { Stop-Held }
    if ($bad -and (Test-Path -LiteralPath "$work\registro.txt")) { Get-Content -LiteralPath "$work\registro.txt" | Select-Object -Last 40 }
    Remove-Item Env:PRIMECUT_PRUEBA_CARPETA -ErrorAction SilentlyContinue
    # Los enlaces, antes que las carpetas: borrarlos no puede borrar lo que hay al otro lado.
    if ($usual -and (Test-Path -LiteralPath $usual) -and (Get-Item -LiteralPath $usual).LinkType) { [IO.Directory]::Delete($usual) }
    if (Test-Path -Path $key) { Remove-Item -Path $key -Recurse -Force }
    Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue
}
if ($bad) { Write-Output "$bad comprobaciones mal."; exit 1 }
Write-Output 'Instalador: todo bien.'
# Sin esto saldría con el código del último programa que ejecutó.
exit 0