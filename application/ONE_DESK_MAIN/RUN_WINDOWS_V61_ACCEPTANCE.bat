@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v6.1 - Research Origination Read-Only Acceptance
echo ============================================================
echo LUNA DESK v6.1 - RESEARCH PIPELINE CHECK (READ-ONLY)
echo ============================================================
echo No paid model calls, no source scan, no meeting creation.
where node >nul 2>nul || (echo Node.js 22+ required & pause & exit /b 1)
node scripts\accept-v61-origination.js
if errorlevel 1 (echo FAILED: keep your old release. & pause & exit /b 1)
echo.
echo External source access and live Hermes model execution remain separate checks.
pause
