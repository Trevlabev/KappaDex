@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0" || goto failed
if not exist "KappaDex Studio.exe" goto missing
if not exist "resources\standalone\public\idle-hark-kat.webm" goto missing
if not exist "resources\standalone\public\idle-hark-orbital.webm" goto missing
if /I "%~1"=="--check" exit /b 0
start "" /wait "%~dp0KappaDex Studio.exe" --prepare-encoder
if errorlevel 1 goto failed
exit /b 0
:missing
echo Please extract the entire KappaDex ZIP before opening this launcher.
pause
exit /b 1
:failed
echo KappaDex could not start. Close other KappaDex windows and try again.
echo If the existing adventure cannot open, see START STUDIO.txt.
pause
exit /b 1
