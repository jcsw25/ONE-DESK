@echo off
setlocal
cd /d "%~dp0"
title Luna Desk v5.9 - Hourly Committee Read-Only Acceptance
echo ============================================================
echo   LUNA DESK v5.9 - HOURLY COMMITTEE ACCEPTANCE
echo ============================================================
echo This script only checks the running local server. No paid model calls.
echo.
where node >nul 2>nul || (echo Node.js is required & pause & exit /b 1)
node scripts\accept-v59-meetings.js
echo.
pause
