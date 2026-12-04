@echo off
setlocal
cd /d "%~dp0"
set "KD_NODE=%~dp0..\runtime\node.exe"
if exist "%KD_NODE%" goto run
where node >nul 2>nul
if errorlevel 1 exit /b 1
set "KD_NODE=node"
:run
"%KD_NODE%" backup.mjs %*
set "KD_EXIT=%ERRORLEVEL%"
if not "%KAPPADEX_NO_PAUSE%"=="1" pause
exit /b %KD_EXIT%
