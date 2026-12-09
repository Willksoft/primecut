@echo off
rem Subir a main y otras tareas de cada dia. Ver tools\subir.mjs (o "subir.cmd estado").
cd /d "%~dp0"
node tools\subir.mjs %*
