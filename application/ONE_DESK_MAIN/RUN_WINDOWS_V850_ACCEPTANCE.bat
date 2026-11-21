@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title ONE DESK v8.5.0 - Read-only Evolution Acceptance
where node >nul 2>nul || (echo Node.js 22+ is required. & pause & exit /b 1)
echo Start the application in another window before acceptance.
echo Does NOT call Hermes, create a model request, or submit paper orders.
node scripts\windows-v850-acceptance.js
if errorlevel 1 (echo FAIL. Review errors. & pause & exit /b 1)
echo Source-backed readiness checked. Actual autonomous Hermes and Windows paid workflows remain separate acceptance gates.
pause
