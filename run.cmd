@echo off
rem Compila la interfaz y la aplicacion, y abre Prime Cut Pro.
rem Usa el .NET de Program Files (la variable DOTNET_ROOT de este PC apunta a una instalacion con .NET 8).
cd /d "%~dp0"
if not exist ui\node_modules call npm --prefix ui install || exit /b 1
call npm --prefix ui run build || exit /b 1
rem Plugins VST3: se compila la primera vez; sin las herramientas de C++ la aplicacion funciona igual, sin VST.
powershell -NoProfile -ExecutionPolicy Bypass -File src\PrimeCut.Vst\compilar.ps1 || echo Aviso: se sigue sin plugins VST.
"%ProgramFiles%\dotnet\dotnet.exe" build src\PrimeCut.App -c Release --nologo -v quiet || exit /b 1
"%ProgramFiles%\dotnet\dotnet.exe" "src\PrimeCut.App\bin\Release\net10.0-windows\Prime Cut Pro.dll"
