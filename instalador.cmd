@echo off
rem Genera la aplicacion y su instalador (con FFmpeg dentro): dist\PrimeCutPro-Setup.exe
cd /d "%~dp0"
call "%~dp0publicar.cmd" || exit /b 1
powershell -NoProfile -ExecutionPolicy Bypass -File instalador\crear.ps1 || exit /b 1
