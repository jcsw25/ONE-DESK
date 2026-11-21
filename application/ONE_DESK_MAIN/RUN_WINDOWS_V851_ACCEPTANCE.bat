@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title ONE DESK v8.5.1 - Read-only UI acceptance
where node >nul 2>nul || (echo Node.js 22+ is required. & pause & exit /b 1)
echo Launch START_ONE_DESK_V851.bat in another window first.
echo This test performs HTTP GET checks only. It does not call Hermes or submit paper orders.
node scripts\windows-v851-acceptance.js
if errorlevel 1 (echo FAILED. See output. & pause & exit /b 1)
echo PASS: local interface contracts. Visually inspect six destinations in browser to finish acceptance.
pause
exit /b 0
