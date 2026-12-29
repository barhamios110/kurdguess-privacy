@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install it from https://nodejs.org and open this file again.
  start https://nodejs.org
  pause
  exit /b
)
if not exist node_modules call npm install
start "" cmd /c "timeout /t 2 >nul & start http://localhost:3000"
echo Keep this window open while you play. Close it to stop the game.
node server.js
pause
