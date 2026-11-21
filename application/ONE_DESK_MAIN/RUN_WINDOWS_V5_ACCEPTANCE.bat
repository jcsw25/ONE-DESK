@echo off
setlocal EnableExtensions
cd /d "%~dp0"
echo Luna Desk v5.0 - Read-only Windows acceptance
echo Checks local application pages and status APIs only.
echo No model requests, file migration, credentials or trading.
where node >nul 2>nul || (echo Node.js not found & pause & exit /b 1)
node scripts\v5-windows-acceptance.js
set result=%errorlevel%
echo.
echo Results: WINDOWS_V5_ACCEPTANCE_RESULT.json
echo Live Hermes model/tool and backup acceptance remain separate checks.
pause
exit /b %result%
