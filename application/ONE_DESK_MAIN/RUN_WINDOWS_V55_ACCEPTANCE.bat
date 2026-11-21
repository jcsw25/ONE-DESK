@echo off
setlocal
cd /d "%~dp0"
node scripts\v55-windows-acceptance.js
set CODE=%errorlevel%
echo Report: WINDOWS_V55_ACCEPTANCE_RESULT.json
pause
exit /b %CODE%
