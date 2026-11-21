@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v5.7 - Windows and Hermes Acceptance
node scripts\v57-windows-acceptance.js
set RESULT=%errorlevel%
echo Saved result: WINDOWS_V57_ACCEPTANCE_RESULT.json
pause
exit /b %RESULT%
