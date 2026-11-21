@echo off
setlocal
cd /d "%~dp0"
node scripts\v54-windows-acceptance.js
set CODE=%errorlevel%
echo Report: WINDOWS_V54_ACCEPTANCE_RESULT.json
pause
exit /b %CODE%
