@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Install Node.js 22 or 24 LTS, then reopen this launcher.
 pause
 exit /b 1
)
echo DEVELOPMENT ONLY: main updates are checked every 30 seconds.
echo Uses isolated data on port 4181. Not for an active OBS broadcast.
echo Ctrl+C stops the local development server. No forced resets or stashes.
node standalone/dev.mjs %*
set "KD_EXIT=%ERRORLEVEL%"
if not "%KD_EXIT%"=="0" if not "%KAPPADEX_NO_PAUSE%"=="1" pause
exit /b %KD_EXIT%
