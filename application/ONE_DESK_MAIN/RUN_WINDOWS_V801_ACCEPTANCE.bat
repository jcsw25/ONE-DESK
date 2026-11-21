@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title ONE DESK v8.0.1 - Read-only Windows Acceptance
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo Start ONE DESK in a different console first. This test initiates NO AI calls or orders.
node scripts\windows-v800-acceptance.js
if errorlevel 1 (echo FAILED. Inspect errors. & pause & exit /b 1)
echo Source-state API checks passed. Manual genuine Hermes/browser acceptance is NOT included.
pause
exit /b 0
