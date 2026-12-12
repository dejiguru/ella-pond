@echo off
setlocal
cd /d "%~dp0"
echo Starting AquaGuard vision test lab...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -Path "model-test.html"
if errorlevel 1 pause
