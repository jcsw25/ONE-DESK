@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v5.8 - Live Intelligence Acceptance
where node >nul 2>nul || (echo Node.js 22 or newer is required & pause & exit /b 1)
echo Live acceptance checks will retrieve PUBLIC official sources only.
echo No paid model requests, Hermes credentials or trading actions are executed.
node scripts\v58-windows-acceptance.js
set RESULT=%errorlevel%
echo Saved: WINDOWS_V58_ACCEPTANCE_RESULT.json
pause
exit /b %RESULT%
