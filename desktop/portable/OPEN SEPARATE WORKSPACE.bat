@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0" || goto failed
if not exist "KappaDex Studio.exe" goto failed
if not defined LOCALAPPDATA goto failed
echo This opens a separate, persistent adventure workspace for the portable build.
echo Existing adventures and artwork are not modified or copied.
echo Close any running KappaDex windows before continuing.
choice /c YN /n /m "Open the separate workspace? [Y/N] "
if errorlevel 2 exit /b 0
set "KAPPADEX_DATA_DIR=%LOCALAPPDATA%\GreenKappa Labs\KappaDex Portable\HARK-workspace"
set "KAPPADEX_LIBRARY_DIR=%KAPPADEX_DATA_DIR%\library-pack"
start "" /wait "%~dp0KappaDex Studio.exe" --prepare-encoder
if errorlevel 1 goto failed
exit /b 0
:failed
echo Could not open the portable workspace. Check that the entire ZIP is extracted.
pause
exit /b 1
