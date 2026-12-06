@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk - Local Research Terminal
color 0B
echo.
echo   ========================================================
echo     LUNA DESK - REAL DATA + LOCAL OLLAMA STARTUP
echo   ========================================================
echo.
echo   Research mode only. Real-money order execution is OFF.
echo   LIVE mode: no synthetic market prices or candles.
echo.
where node >nul 2>nul
if errorlevel 1 goto NO_NODE
for /f %%v in ('node -p "Number(process.versions.node.split('.')[0]) >= 22 ? 'OK' : 'OLD'"') do set NODE_CHECK=%%v
if not "%NODE_CHECK%"=="OK" goto OLD_NODE
where npm >nul 2>nul
if errorlevel 1 goto NO_NPM
if not exist "%~dp0nexus\node_modules\express\package.json" (
  echo Installing local Node dependencies using npm ci ...
  pushd "%~dp0nexus"
  call npm ci --no-audit --no-fund
  if errorlevel 1 (
    popd
    echo ERROR: Dependency installation failed. Check internet or npm settings.
    goto FAIL
  )
  popd
)
rem Do not open the old Luna Desk website if another copy already holds port 3020.
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 3020 -State Listen -ErrorAction SilentlyContinue) { exit 3 }"
if errorlevel 3 goto PORT_IN_USE
set MOCK=0
set LUNA_DESK_OFFLINE=0
set SOLAR_PUBLIC_QUOTES=1
set PORT=3020
set LUNA_DESK_LAUNCH=live
echo.
echo Checking whether your chosen Ollama model is installed...
node "%~dp0nexus\scripts\print-agent-readiness.js"
echo.
echo If Ollama or the model is missing: start Ollama, run SET_AGENT_MODEL.bat,
echo or install a model using: ollama pull llama3.2:3b
echo Missing market feeds will say UNAVAILABLE, not display demo prices.
echo.
rem Open exactly this local application page once the server starts accepting connections.
start "" /B powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\open-browser.ps1" -Url "http://127.0.0.1:3020/mission-control.html"
echo.
echo Launching Luna Desk at http://127.0.0.1:3020/mission-control.html
echo Keep this window OPEN while using Luna Desk. Ctrl+C to stop.
echo.
pushd "%~dp0nexus"
node server.js
set CODE=%errorlevel%
popd
echo.
echo Luna Desk server exited (code %CODE%).
goto FAIL
:PORT_IN_USE
echo.
echo ERROR: Something is already listening on port 3020.
echo Close ALL older Luna Desk / Solar Trader terminal windows, then retry.
echo This prevents a NEW launcher from showing the OLD web interface.
goto FAIL
:NO_NODE
echo ERROR: Node.js was not found. Install the Node.js 22 LTS or newer release.
echo https://nodejs.org/
goto FAIL
:OLD_NODE
echo ERROR: Luna Desk requires Node.js v22 or newer (node:sqlite).
echo Current version:
node -v
goto FAIL
:NO_NPM
echo ERROR: npm is unavailable. Install Node.js from nodejs.org.
goto FAIL
:FAIL
echo.
echo See WINDOWS_SETUP_GUIDE.txt for help.
pause
exit /b 1
