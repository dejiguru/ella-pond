@echo off
setlocal
cd /d "%~dp0"
echo Starting ELLA Pond cloud relay on port 8080...
echo Tip: set RELAY_NTFY_URL=https://ntfy.sh/your-topic before running for phone push alerts.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0relay-server.ps1" -Port 8080
if errorlevel 1 pause
