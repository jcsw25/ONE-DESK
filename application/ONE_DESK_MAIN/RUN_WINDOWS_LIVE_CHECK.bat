@echo off
setlocal EnableExtensions
cd /d "%~dp0"
where node >nul 2>nul || (echo ERROR: Node.js is missing. & pause & exit /b 1)
echo.
echo Start Luna Desk in a separate window using start.bat first.
echo This check only reads local HTTP state and public BTC reference feeds.
echo It does NOT send paid model prompts or trade.
echo.
node scripts\windows-integration-check.js
if errorlevel 1 echo WARNING: At least one endpoint did not pass. Keep the report visible.
pause
