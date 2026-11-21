@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v5.6 - Safe Windows Acceptance
node scripts\v56-windows-acceptance.js
set CODE=%errorlevel%
echo Report: WINDOWS_V56_ACCEPTANCE_RESULT.json
pause
exit /b %CODE%
