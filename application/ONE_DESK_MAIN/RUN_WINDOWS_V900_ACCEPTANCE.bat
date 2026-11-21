@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title ONE DESK v9.0.0 - Read-only Windows Acceptance
where node >nul 2>nul || (echo Node.js 22+ required. & exit /b 1)
echo Launch START_ONE_DESK_V900.bat separately before this read-only check.
echo This will NOT initiate Hermes calls or fictional paper orders.
node scripts\windows-v900-acceptance.js
if errorlevel 1 (echo FAILED. Review server output. & exit /b 1)
echo Read-only HTTP acceptance passed; genuine model/tool/browser experiments require separate review.
exit /b 0
