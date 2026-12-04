@echo off
setlocal
cd /d "%~dp0"
set "KD_NODE=%~dp0..\runtime\node.exe"
if exist "%KD_NODE%" goto launch
where node >nul 2>nul
if errorlevel 1 goto missing
set "KD_NODE=node"
:launch
"%KD_NODE%" launcher.mjs %*
set "KD_EXIT=%ERRORLEVEL%"
if not "%KD_EXIT%"=="0" if not "%KAPPADEX_NO_PAUSE%"=="1" pause
exit /b %KD_EXIT%
:missing
echo Use the portable Windows package or install supported Node.js 22 or 24 LTS.
if not "%KAPPADEX_NO_PAUSE%"=="1" pause
exit /b 1
