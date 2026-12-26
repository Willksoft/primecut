@echo off
rem Genera "app\Prime Cut Pro.exe", que se abre con doble clic (lleva su propio .NET).
rem Necesita FFmpeg instalado, o ffmpeg.exe y ffprobe.exe copiados junto a "Prime Cut Pro.exe".
cd /d "%~dp0"
tasklist /fi "imagename eq Prime Cut Pro.exe" | find /i "Prime Cut Pro.exe" >nul && (echo Cierra Prime Cut Pro antes de volver a generarlo. & exit /b 1)
if not exist ui\node_modules call npm --prefix ui install || exit /b 1
call npm --prefix ui run build || exit /b 1
if exist app\ui rmdir /s /q app\ui
rem Plugins VST3: se compila la primera vez; sin las herramientas de C++ la aplicacion funciona igual, sin VST.
powershell -NoProfile -ExecutionPolicy Bypass -File src\PrimeCut.Vst\compilar.ps1 || echo Aviso: se sigue sin plugins VST.
"%ProgramFiles%\dotnet\dotnet.exe" publish src\PrimeCut.App -c Release -r win-x64 --self-contained true ^
  -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:DebugType=none ^
  -o app --nologo -v quiet || exit /b 1
rem Documentacion y bibliotecas de enlace de los paquetes: la aplicacion no las usa.
del /q app\*.xml app\*.lib app\*.pdb 2>nul
rem La consola y el servidor MCP para agentes de IA (Node se descarga la primera vez que hace falta).
if exist app\agent rmdir /s /q app\agent
call node tools\empaquetar-ia.mjs app || exit /b 1
echo.
echo Listo: %~dp0app\Prime Cut Pro.exe
