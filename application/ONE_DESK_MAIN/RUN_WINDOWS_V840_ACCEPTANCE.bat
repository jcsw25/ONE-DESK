@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title LUNA DESK v8.4.0 - Read-only Running-App Acceptance
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo Start v8.4.0 in a separate window FIRST.
echo This check only reads local status; it initiates NO Hermes calls or paper orders.
node scripts\windows-v840-acceptance.js
if errorlevel 1 (echo FAILED. See runtime logs. & pause & exit /b 1)
echo Read-only server checks passed. Genuine Hermes and execution are still separate manual acceptance gates.
pause
exit /b 0
