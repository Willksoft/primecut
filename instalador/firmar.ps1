# Firma con Authenticode los .exe que se reparten (la aplicación y los instaladores) para que Windows y SmartScreen
# sepan quién los publica. Sin certificado no hace nada: los instaladores salen sin firmar, como hasta ahora.
#
# El certificado de firma de código lo compra quien publica (de una autoridad como Sectigo, DigiCert o SSL.com) o se
# usa Azure Trusted Signing. Se indica con UNA de estas variables de entorno, nunca en el repositorio:
#   PRIMECUT_FIRMA_HUELLA   huella (thumbprint) de un certificado instalado en el almacén del usuario
#                           (también vale para las llaves USB/HSM de los certificados EV)
#   PRIMECUT_FIRMA_PFX      ruta de un archivo .pfx, con su contraseña en PRIMECUT_FIRMA_CLAVE
# Opcional: PRIMECUT_FIRMA_SELLO, el servidor de sello de tiempo (por defecto el de DigiCert).
param([Parameter(Mandatory)][string[]]$Archivos)
$ErrorActionPreference = 'Stop'

$huella = $env:PRIMECUT_FIRMA_HUELLA
$pfx = $env:PRIMECUT_FIRMA_PFX
if (-not $huella -and -not $pfx) { 'Sin certificado (PRIMECUT_FIRMA_HUELLA o PRIMECUT_FIRMA_PFX): se queda sin firmar.'; return }

# signtool viene con el SDK de Windows; se busca la versión más nueva.
$signtool = (Get-Command signtool.exe -ErrorAction SilentlyContinue).Source
if (-not $signtool) {
    $signtool = Get-ChildItem -Path "${env:ProgramFiles(x86)}\Windows Kits\10\bin\*\x64\signtool.exe" -ErrorAction SilentlyContinue |
        Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName
}
if (-not $signtool) { throw 'Para firmar hace falta signtool.exe (SDK de Windows 10/11: «Windows SDK Signing Tools»).' }

$sello = if ($env:PRIMECUT_FIRMA_SELLO) { $env:PRIMECUT_FIRMA_SELLO } else { 'http://timestamp.digicert.com' }
$comun = @('sign', '/fd', 'SHA256', '/tr', $sello, '/td', 'SHA256', '/d', 'Prime Cut Pro', '/du', 'https://primecutpro.vercel.app')
$quien = if ($huella) { @('/sha1', $huella) } else {
    if (-not (Test-Path -LiteralPath $pfx)) { throw "No encuentro el certificado $pfx." }
    @('/f', $pfx) + $(if ($env:PRIMECUT_FIRMA_CLAVE) { @('/p', $env:PRIMECUT_FIRMA_CLAVE) } else { @() })
}
foreach ($archivo in $Archivos) {
    & $signtool @comun @quien $archivo
    if ($LASTEXITCODE -ne 0) { throw "No se pudo firmar $archivo." }
    & $signtool verify /pa /q $archivo
    if ($LASTEXITCODE -ne 0) { throw "La firma de $archivo no se pudo comprobar." }
    "Firmado: $archivo"
}
