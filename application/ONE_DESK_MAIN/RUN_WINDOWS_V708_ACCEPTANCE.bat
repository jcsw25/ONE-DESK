@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.8 - Read-only Windows Acceptance
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo Read-only API checks; NO Hermes prompts, shadow actions, or paper orders.
echo Start START_LUNADESK_HERMES.bat in another window first.
node scripts\windows-v708-acceptance.js
if errorlevel 1 (echo Acceptance check failed. Investigate before accepting. & pause & exit /b 1)
echo PASS read-only route checks only. Full browser/Provider/Hermes acceptance PENDING.
pause
