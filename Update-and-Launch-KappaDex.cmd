@echo off
setlocal
cd /d "%~dp0"
where git >nul 2>nul
if errorlevel 1 goto missing
git rev-parse --is-inside-work-tree >nul 2>nul
if errorlevel 1 goto zip
echo Close the running KappaDex server before updating. Do not update during a stream.
if /i not "%~1"=="--yes" (
 choice /c YN /m "Update main and launch KappaDex"
 if errorlevel 2 exit /b 0
)
where node >nul 2>nul
if errorlevel 1 goto missingnode
node standalone/dev.mjs --update-once
if errorlevel 1 goto fail
call Launch-KappaDex.cmd
exit /b %ERRORLEVEL%
:zip
echo This folder is not a Git clone. Clone the repository using Git or GitHub Desktop.
goto fail
:missing
echo Git for Windows is required for repository updates.
goto fail
:missingnode
echo Install Node.js 22 or 24 LTS, then reopen this launcher.
:fail
if not "%KAPPADEX_NO_PAUSE%"=="1" pause
exit /b 1
