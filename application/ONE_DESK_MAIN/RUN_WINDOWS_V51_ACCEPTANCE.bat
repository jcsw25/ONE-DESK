@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v5.1 - Local read-only acceptance
where node >nul 2>nul || (echo ERROR: Install Node.js 22+ & pause & exit /b 1)
echo ============================================================
echo   LUNA DESK v5.1 - WINDOWS READ-ONLY ACCEPTANCE
echo   No Hermes model calls, no broker calls, no credentials.
echo ============================================================
node scripts\v51-windows-acceptance.js
set result=%errorlevel%
echo.
echo Output: WINDOWS_V51_ACCEPTANCE_RESULT.json
echo A second, explicit in-browser mission is needed for live Hermes acceptance.
pause
exit /b %result%
