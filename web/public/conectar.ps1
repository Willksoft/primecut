# Prime Cut Pro + tu IA / your AI                                   https://primecutpro.app/conectar
#
#   irm https://primecutpro.app/conectar.ps1 | iex                                   conecta las que encuentre / connects the ones it finds
#   & ([scriptblock]::Create((irm https://primecutpro.app/conectar.ps1))) codex      solo esa / just that one
#
# Valen / valid: claude, codex, opencode, cursor, vscode, gemini, antigravity, windsurf
#
# Que hace / what it does:
#   1. Si falta Prime Cut Pro, baja el instalador oficial de github.com/Willksoft/primecut, comprueba su huella y lo abre.
#      If Prime Cut Pro is missing, it downloads the official installer, checks its hash and opens it.
#   2. Anade el servidor MCP "primecut" a la configuracion de tu IA y guarda una copia de la anterior (.antes-de-primecut).
#      Adds the "primecut" MCP server to your AI's configuration, keeping a copy of the old one.
#   3. Copia las skills a tu carpeta de usuario (.claude\skills, .agents\skills o .gemini\skills).
#      Copies the skills to your user folder.
# No pide permisos de administrador ni envia datos. / No administrator rights, no data sent.
#
# El archivo va sin acentos a proposito (PowerShell 5 los lee mal al bajarlo); los mensajes los recuperan con \u.

& {
    param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Programas)
    $ErrorActionPreference = 'Stop'
    $enEspanol = (Get-UICulture).TwoLetterISOLanguageName -eq 'es'
    function Get-Texto([string]$espanol, [string]$ingles) { if ($enEspanol) { [regex]::Unescape($espanol) } else { $ingles } }
    function Write-Paso([string]$espanol, [string]$ingles) { Write-Host "`n> $(Get-Texto $espanol $ingles)" -ForegroundColor Cyan }

    if ($env:OS -ne 'Windows_NT') {
        throw (Get-Texto 'Esta orden es para Windows. En Mac y Linux, conéctala desde la aplicación: Configuración, Agentes.' 'This command is for Windows. On Mac and Linux, connect it from the app: Settings, Agents.')
    }

    # Los nombres que entiende Prime Cut Pro; "claude" son sus dos aplicaciones.
    $validos = 'claude-code', 'claude-desktop', 'codex', 'opencode', 'cursor', 'vscode', 'gemini', 'antigravity', 'windsurf'
    $pedidos = @(foreach ($p in $Programas) { if ($p -eq 'claude') { 'claude-code'; 'claude-desktop' } elseif ($p) { $p.ToLowerInvariant() } })
    foreach ($p in $pedidos) {
        if ($validos -notcontains $p) { throw "$(Get-Texto 'No conozco' 'I do not know') `"$p`". $(Get-Texto 'Valen' 'Valid'): claude, $($validos -join ', ')." }
    }

    $carpeta = Join-Path $env:LOCALAPPDATA 'Programs\Prime Cut Pro'
    $programa = Join-Path $carpeta 'Prime Cut Pro.exe'
    $node = Join-Path $carpeta 'node\node.exe'
    $consola = Join-Path $carpeta 'agent\primecut.mjs'

    # ---------- 1. El programa ----------
    if (-not (Test-Path -LiteralPath $consola)) {
        Write-Paso 'Falta Prime Cut Pro: bajo el instalador oficial.' 'Prime Cut Pro is missing: downloading the official installer.'
        [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
        $version = Invoke-RestMethod -Uri 'https://api.github.com/repos/Willksoft/primecut/releases/latest' -Headers @{ 'User-Agent' = 'primecut-conectar' }
        $archivo = $version.assets | Where-Object { $_.name -eq 'PrimeCutPro-Setup.exe' } | Select-Object -First 1
        if (-not $archivo) { throw (Get-Texto 'No encuentro el instalador en GitHub. Bájalo de https://primecutpro.app/descargar' 'The installer is not on GitHub. Download it from https://primecutpro.app/en/download') }
        $instalador = Join-Path ([IO.Path]::GetTempPath()) "PrimeCutPro-Setup-$($version.tag_name).exe"
        & "$env:SystemRoot\System32\curl.exe" --fail --location --progress-bar --output $instalador $archivo.browser_download_url
        if ($LASTEXITCODE -ne 0) { throw (Get-Texto 'No se pudo bajar el instalador. Comprueba tu conexión y vuelve a intentarlo.' 'The installer could not be downloaded. Check your connection and try again.') }
        # La huella que publica GitHub para ese archivo.
        if ($archivo.digest -like 'sha256:*') {
            $huella = (Get-FileHash -LiteralPath $instalador -Algorithm SHA256).Hash
            if ($huella -ne $archivo.digest.Substring(7)) {
                Remove-Item -LiteralPath $instalador -Force
                throw (Get-Texto 'El instalador llegó dañado y lo he borrado. Vuelve a intentarlo.' 'The installer arrived damaged, so I deleted it. Try again.')
            }
        }
        Write-Paso 'Se abre el instalador: sigue los pasos de su ventana.' 'The installer is opening: follow the steps in its window.'
        # Sin -Wait: esperaria tambien a que se cierre la aplicacion que se abre al terminar.
        (Start-Process -FilePath $instalador -PassThru).WaitForExit()
        Remove-Item -LiteralPath $instalador -Force -ErrorAction SilentlyContinue
        if (-not (Test-Path -LiteralPath $consola)) { throw (Get-Texto 'No terminó de instalarse. Instálalo desde https://primecutpro.app/descargar y repite esta orden.' 'It did not finish installing. Install it from https://primecutpro.app/en/download and run this command again.') }
    }

    # Node, lo que mueve la conexion: lo baja la propia aplicacion, una sola vez.
    if (-not (Test-Path -LiteralPath $node)) {
        Write-Paso 'Preparo la conexi\u00f3n (solo esta vez).' 'Setting up the connection (just this once).'
        (Start-Process -FilePath $programa -ArgumentList '--preparar-ia' -PassThru).WaitForExit()
        if (-not (Test-Path -LiteralPath $node)) { throw (Get-Texto 'No se pudo descargar Node. Comprueba tu conexi\u00f3n y repite la orden.' 'Node could not be downloaded. Check your connection and run the command again.') }
    }

    # ---------- 2. La conexion (MCP) ----------
    $codificacion = $null
    try { $codificacion = [Console]::OutputEncoding; [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch { $codificacion = $null }
    $idioma = $env:PRIMECUT_IDIOMA
    $env:PRIMECUT_IDIOMA = if ($enEspanol) { 'es' } else { 'en' }
    try {
        # Sin ConvertFrom-Json dentro de la tuberia: PowerShell 5 devuelve la lista como un solo objeto.
        $vistos = ConvertFrom-Json ((& $node $consola config --estado) -join "`n")
        if (-not $pedidos) { $pedidos = @($vistos | Where-Object { $_.instalado } | ForEach-Object { $_.id }) }
        if (-not $pedidos) { throw (Get-Texto 'No encuentro ningún programa de IA en este equipo. Instala Claude, Codex, OpenCode u otro y repite la orden.' 'No AI program found on this computer. Install Claude, Codex, OpenCode or another one and run the command again.') }
        $nombres = @()
        foreach ($p in $pedidos) {
            $nombre = ($vistos | Where-Object { $_.id -eq $p } | Select-Object -First 1).nombre
            if (-not $nombre) { $nombre = $p }
            Write-Paso "Conecto $nombre" "Connecting $nombre"
            & $node $consola config $p --escribir
            if ($LASTEXITCODE -ne 0) { Write-Warning "$(Get-Texto 'No se pudo conectar' 'Could not connect') $nombre." } else { $nombres += $nombre }
        }
    }
    finally {
        $env:PRIMECUT_IDIOMA = $idioma
        if ($codificacion) { try { [Console]::OutputEncoding = $codificacion } catch { Write-Verbose $_.Exception.Message } }
    }
    if (-not $nombres) { throw (Get-Texto 'No se pudo conectar ninguno.' 'None could be connected.') }

    # ---------- 3. Las skills ----------
    $destinos = @(foreach ($p in $pedidos) {
            if ($p -like 'claude*') { '.claude\skills' } elseif ($p -eq 'antigravity') { '.gemini\skills' } else { '.agents\skills' }
        }) | Select-Object -Unique
    $skills = if ($enEspanol) { 'primecut', 'promo-primecut' } else { 'primecut-en', 'promo-primecut-en' }
    foreach ($destino in $destinos) {
        $hasta = Join-Path $env:USERPROFILE $destino
        New-Item -ItemType Directory -Force -Path $hasta | Out-Null
        foreach ($skill in $skills) {
            $desde = Join-Path $carpeta "agent\skills\$skill"
            if (Test-Path -LiteralPath $desde) { Copy-Item -LiteralPath $desde -Destination $hasta -Recurse -Force }
        }
        Write-Paso "Skills copiadas a $($hasta.Replace('\', '\\'))" "Skills copied to $hasta"
    }

    Write-Host ''
    Write-Host "$(Get-Texto 'Listo. Cierra y vuelve a abrir' 'Done. Close and reopen') $($nombres -join ', ')." -ForegroundColor Green
    Write-Host (Get-Texto 'Después pídele: «Hazme un video de 15 segundos con Prime Cut Pro».' 'Then ask: "Make me a 15-second video with Prime Cut Pro".')
} @args
