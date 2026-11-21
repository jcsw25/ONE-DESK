@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v4.0 - Local Read-Only Acceptance
where node >nul 2>nul || (echo ERROR: Node.js 22+ is required & pause & exit /b 1)
echo Luna Desk v4.0 local read-only checks. Start start.bat FIRST and keep its window open.
echo No agent prompts, exchange orders, credentials or wallet actions are attempted.
node scripts\v4-windows-acceptance.js
set CODE=%errorlevel%
echo.
if %CODE% EQU 0 (echo PASS: Local pages, APIs, research archive and paper journal are reachable.) else (echo FAIL: See V4_WINDOWS_ACCEPTANCE_REPORT.json for detailed failures.)
pause
exit /b %CODE%
