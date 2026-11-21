@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.4 - Read-Only Service Acceptance
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo START_LUNADESK_HERMES.bat must already be running from this v7.0.4 folder.
echo This script makes read-only local requests and public market fetches only; no AI and no paper orders.
node scripts\v704-windows-acceptance.js
if errorlevel 1 (echo EXTERNAL PROVIDER OR SERVICE NOT VERIFIED. Trading should remain disabled. & pause & exit /b 1)
echo This preflight does NOT certify exchange-executable trading or continuous tick coverage.
pause
