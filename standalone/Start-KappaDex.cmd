@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Install Node.js 20 or newer from nodejs.org
 pause
 exit /b 1
)
start "KappaDex server" cmd /k node server.mjs
timeout /t 3 /nobreak >nul
start "" http://127.0.0.1:4180/
