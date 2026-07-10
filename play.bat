@echo off
title The Hitch-hiker's Guide to the Office: Quest for the Printer
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required. Install from https://nodejs.org then run play.bat again.
  echo.
  echo Alternatively open index.html in a modern browser if scripts load correctly.
  pause
  exit /b 1
)
echo Starting Stanley Cupps adventure...
start "" cmd /c "timeout /t 1 /nobreak >nul && start http://127.0.0.1:8765/"
node server.js
pause
