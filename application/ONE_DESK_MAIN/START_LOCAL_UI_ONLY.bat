@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v1.7 Studio - UI and Persistence Only
where node >nul 2>nul || goto FAIL
if not exist "nexus\node_modules\express\package.json" (
 pushd nexus
 call npm ci --no-audit --no-fund
 if errorlevel 1 (popd&goto FAIL)
 popd
)
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 3020 -State Listen -ErrorAction SilentlyContinue) { exit 3 }"
if errorlevel 3 goto FAIL
set MOCK=0
set SOLAR_PUBLIC_QUOTES=0
set LUNA_DESK_OFFLINE=1
set LUNA_HERMES_PROBE=0
set PORT=3020
start "" /B powershell -NoProfile -Command "Start-Sleep -Seconds 3; Start-Process 'http://127.0.0.1:3020/community.html'"
cd nexus
node server.js
:FAIL
echo Service stopped. Existing app and private records untouched.
pause
