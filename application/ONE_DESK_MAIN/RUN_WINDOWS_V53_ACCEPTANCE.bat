@echo off
setlocal
cd /d "%~dp0"
node scripts\v53-windows-acceptance.js
set STATUS=%errorlevel%
echo Report: WINDOWS_V53_ACCEPTANCE_RESULT.json
pause
exit /b %STATUS%
