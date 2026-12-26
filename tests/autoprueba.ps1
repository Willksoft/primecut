param(
  [Parameter(Mandatory)] [string]$App,
  [string]$Prueba = 'home',
  [string]$Media = (Join-Path ([IO.Path]::GetTempPath()) 'primecut-autoprueba'),
  [int]$Minutos = 5
)
# Arranca la aplicación entera con una autoprueba (ui/src/selftest.ts) y falla si algo no sale como debe.
# El video de prueba dura 40 s, como el cfr.mp4 de tests/make-media.sh. Lo usa la comprobación de GitHub (.github/workflows/ci.yml) y sirve igual en el equipo:
#   powershell -File tests/autoprueba.ps1 -App "src/PrimeCut.App/bin/Release/net10.0-windows/Prime Cut Pro.exe"
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force $Media | Out-Null
$video = Join-Path $Media 'cfr.mp4'
if (-not (Test-Path $video)) {
  & ffmpeg -v error -nostdin -y -f lavfi -i 'testsrc2=s=1280x720:r=30:d=40' -f lavfi -i 'sine=frequency=440:sample_rate=48000:d=40' `
    -c:v libx264 -preset veryfast -g 60 -pix_fmt yuv420p -c:a aac -shortest $video
  if ($LASTEXITCODE -ne 0) { throw 'FFmpeg no pudo crear el video de prueba.' }
}
# «crear» monta al ritmo: su canción da un golpe cada medio segundo, más fuerte desde el segundo 20.
$archivos = @($video)
if ($Prueba -eq 'crear') {
  $cancion = Join-Path $Media 'cancion.wav'
  if (-not (Test-Path $cancion)) {
    & ffmpeg -v error -nostdin -y -f lavfi -i 'aevalsrc=sin(2*PI*90*t)*exp(-22*mod(t\,0.5))*if(lt(t\,20)\,0.3\,0.95):s=44100:d=40' $cancion
    if ($LASTEXITCODE -ne 0) { throw 'FFmpeg no pudo crear la canción de prueba.' }
  }
  $archivos += $cancion
}
$report = Join-Path $Media "$Prueba.json"
Remove-Item -ErrorAction SilentlyContinue $report
# «nube» no habla con Google de verdad: lo hace con uno simulado en este mismo equipo.
$google = $null
if ($Prueba -eq 'nube') {
  Remove-Item -ErrorAction SilentlyContinue (Join-Path $Media 'google.json')
  $env:PRIMECUT_GOOGLE_URL = 'http://127.0.0.1:8791'
  $google = Start-Process node -ArgumentList @("`"$(Join-Path $PSScriptRoot 'google-simulado.mjs')`"", '8791') -PassThru -WindowStyle Hidden
}
$started = Get-Date
$process = Start-Process -FilePath (Resolve-Path $App) -ArgumentList (@('--selftest', $Prueba, "`"$report`"") + @($archivos | ForEach-Object { "`"$_`"" })) -PassThru
if (-not $process.WaitForExit($Minutos * 60 * 1000)) {
  $process.Kill()
  if ($google) { Stop-Process -Id $google.Id }
  throw "La autoprueba «$Prueba» no terminó en $Minutos minutos."
}
if ($google) { Stop-Process -Id $google.Id }
if (-not (Test-Path $report)) { throw "La aplicación se cerró sin dejar informe (código $($process.ExitCode))." }
$result = Get-Content -Raw $report | ConvertFrom-Json
Write-Host "Autoprueba «$Prueba» en $([Math]::Round(((Get-Date) - $started).TotalSeconds)) s"
Write-Host (Get-Content -Raw $report)
if ($result.error) { throw "La autoprueba falló: $($result.error)" }
$failed = @($result.checks.PSObject.Properties | Where-Object { $_.Value -ne $true })
if ($failed.Count -gt 0) {
  $failed | ForEach-Object { Write-Host "NO: $($_.Name) → $($_.Value)" }
  throw "$($failed.Count) comprobaciones no salieron bien."
}
Write-Host "Todas bien: $(@($result.checks.PSObject.Properties).Count) comprobaciones."
