@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v5.2 - Local read-only acceptance
where node >nul 2>nul || (echo ERROR: Node.js 22+ required & pause & exit /b 1)
echo ============================================================
echo    LUNA DESK v5.2 - READ-ONLY WINDOWS ACCEPTANCE
echo    No Hermes prompts, secrets, or brokerage requests.
echo ============================================================
node scripts\v52-windows-acceptance.js
set result=%errorlevel%
echo.
echo Report: WINDOWS_V52_ACCEPTANCE_RESULT.json
echo Live Hermes acceptance remains a separate Owner-approved step.
pause
exit /b %result%
