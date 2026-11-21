@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.5 - Actual Service / Market Read-Only Acceptance
where node >nul 2>nul || (echo Node.js 22+ is required. & pause & exit /b 1)
echo START_LUNADESK_HERMES.bat must already be running in this v7.0.5 folder.
echo READ-ONLY CHECKS: real localhost APIs, public perpetual feed, data freshness, ledger, performance boundaries.
echo NO model calls, NO simulated paper orders, NO real exchange orders.
node scripts\v705-windows-acceptance.js
if errorlevel 1 (echo Read-only preflight not fully verified. Diagnose before allowing paper execution. & pause & exit /b 1)
echo PASS: live read-only preflight only. Real Hermes, UI interactions, migration and paper execution STILL REQUIRE Owner acceptance.
pause
