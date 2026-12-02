@echo off
rem Double-click this file to start the shop and open it in your browser.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Download it from https://nodejs.org , install it, then double-click this file again.
  pause
  exit /b
)
start "" http://localhost:3000
node backend\server.js
pause
