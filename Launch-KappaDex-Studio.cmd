@echo off
setlocal
cd /d "%~dp0desktop"
if exist "node_modules\electron\dist\electron.exe" goto start
where npm >nul 2>nul
if errorlevel 1 (echo Install Node.js 22 or 24 LTS first.& pause & exit /b 1)
choice /c YN /m "Download the pinned Electron desktop runtime (one-time setup)"
if errorlevel 2 exit /b 0
call npm install --no-audit --no-fund
if errorlevel 1 (pause & exit /b 1)
call npx --no-install install-electron
if errorlevel 1 (pause & exit /b 1)
if not exist "node_modules\electron\dist\electron.exe" (echo Electron Windows runtime is missing.& pause & exit /b 1)
:start
"node_modules\electron\dist\electron.exe" . %*
if errorlevel 1 pause
