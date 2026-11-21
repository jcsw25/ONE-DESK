@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.9 - Read-only Live Windows Readiness
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo Start the v7.0.9 server FIRST. This script does NOT submit any trades or model calls.
node scripts\windows-v709-acceptance.js
if errorlevel 1 (echo Acceptance failed. & pause & exit /b 1)
echo Read-only response gates pass. Full Hermes/provider/browser/paper acceptance remains PENDING.
pause
