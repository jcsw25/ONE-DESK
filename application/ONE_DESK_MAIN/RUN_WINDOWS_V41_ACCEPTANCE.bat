@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v4.1 - Local Read-Only Acceptance
where node >nul 2>nul || (echo ERROR: Node.js 22+ required & pause & exit /b 1)
echo Luna Desk v4.1 read-only acceptance. Keep the application started with start.bat.
echo No paid GPT calls, schedules, broker actions or credentials are accessed.
node scripts\v41-windows-acceptance.js
set CODE=%errorlevel%
echo Review V41_WINDOWS_ACCEPTANCE_REPORT.json for actual statuses.
pause
exit /b %CODE%
