@echo off
setlocal
cd /d "%~dp0"
echo Starting AquaGuard app...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -Path "index.html"
if errorlevel 1 pause
