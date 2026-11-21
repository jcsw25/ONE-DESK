@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v3.0 - Live Local Acceptance (READ ONLY)
echo =====================================================
echo  LUNA DESK v3.0 - READ-ONLY WINDOWS ACCEPTANCE
 echo =====================================================
echo Please run start.bat and keep its terminal open FIRST.
echo This check will NOT send prompts, spend tokens or trade.
echo.
where node >nul 2>nul || (echo Node.js 22+ not found & pause & exit /b 1)
node scripts\v3-windows-acceptance.js
echo.
echo V3_WINDOWS_ACCEPTANCE_REPORT.json contains the results.
pause
exit /b %errorlevel%
