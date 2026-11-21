@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.3 - Read-Only Windows Acceptance
where node >nul 2>nul || (echo Node.js 22+ required & pause & exit /b 1)
echo Run the new application FIRST using START_LUNADESK_HERMES.bat.
echo This acceptance script performs ONLY read-only local checks; no paid AI and no paper order.
node scripts\v703-windows-acceptance.js
if errorlevel 1 (echo PRE-FLIGHT FAILED. Review service logs and preserve prior installation. & pause & exit /b 1)
echo.
echo Live Hermes, real market retrieval and authenticated review still need Owner-run acceptance.
pause
