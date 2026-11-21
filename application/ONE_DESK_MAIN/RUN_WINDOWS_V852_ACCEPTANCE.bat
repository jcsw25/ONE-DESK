@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title ONE DESK v8.5.2 - Read-only Windows Acceptance
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo Launch START_ONE_DESK_V852.bat in another console before this read-only check.
echo This check NEVER initiates a paid model call or paper order.
node scripts\windows-v852-acceptance.js
if errorlevel 1 (echo FAILED: see output. & pause & exit /b 1)
echo Browser + genuine Hermes testing must be completed manually with explicit consent.
pause
exit /b 0
