@echo off
setlocal EnableExtensions
cd /d "%~dp0"
where node >nul 2>nul || (echo ERROR: Node.js 22+ required & pause & exit /b 1)
node scripts\integration-audit.js
if errorlevel 1 (echo FAILED & pause & exit /b 1)
echo.
echo PASS. Now start Luna Desk and open http://127.0.0.1:3020/integration-center.html
pause
