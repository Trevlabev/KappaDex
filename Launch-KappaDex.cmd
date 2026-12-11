@echo off
setlocal
cd /d "%~dp0"
call "%~dp0standalone\Start-KappaDex.cmd" %*
exit /b %ERRORLEVEL%
