@echo off
rem Genera la aplicacion y su instalador: dist\PrimeCutPro-Setup.exe
rem "instalador.cmd completo" crea ademas uno con FFmpeg dentro, para equipos sin nada instalado.
cd /d "%~dp0"
call "%~dp0publicar.cmd" || exit /b 1
powershell -NoProfile -ExecutionPolicy Bypass -File instalador\crear.ps1 || exit /b 1
if /i "%~1"=="completo" powershell -NoProfile -ExecutionPolicy Bypass -File instalador\crear.ps1 -ConFFmpeg || exit /b 1
