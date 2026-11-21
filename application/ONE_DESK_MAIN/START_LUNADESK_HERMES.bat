@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v8.0.0 - ONE DESK
color 0B
echo.
echo  ===========================================================
echo     LUNA DESK v7.0.5 - INSTITUTIONAL PAPER EXECUTION
echo  ===========================================================
echo.
echo  Research only. Live trading is OFF. No demo/model replies.
echo  Hermes is required for real 28-agent introductions and chat.
echo  Direct chats and selected-member custom groups require a verified Hermes gateway.
echo  Each group send asks its selected agents for real replies, with explicit confirmation.
echo.
where node >nul 2>nul || goto NO_NODE
for /f %%v in ('node -p "Number(process.versions.node.split('.')[0]) >= 22 ? 'OK' : 'OLD'"') do set NODE_CHECK=%%v
if not "%NODE_CHECK%"=="OK" goto NO_NODE
where npm >nul 2>nul || goto NO_NODE
if not exist "%~dp0nexus\node_modules\express\package.json" (
 echo Installing Node dependencies... (first launch only)
 pushd "%~dp0nexus"
 call npm ci --no-audit --no-fund
 if errorlevel 1 (
  popd
  echo ERROR: Cannot install dependencies. Do not overwrite existing apps.
  goto FAIL
 )
 popd
)
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 3020 -State Listen -ErrorAction SilentlyContinue) { exit 3 }"
if errorlevel 3 goto PORT_BUSY
set PORT=3020
set MOCK=0
set LUNA_DESK_OFFLINE=0
set SOLAR_PUBLIC_QUOTES=1
set LUNA_HERMES_PROBE=1
set LUNA_HERMES_AUTO_ATTACH=1
set LUNA_DESK_LAUNCH=live
set LUNA_SUPERVISED_RESEARCH=0
if "%LUNA_HERMES_ATTACH_EXE%"=="" (
 echo.
 echo NOTE: v6.9 automatically detects the local Hermes CLI at startup.
 echo The live integration check will determine if agent replies are
 echo available; no replies are faked if Hermes cannot attach.
 echo Do not paste a gateway ticket or API key into any file.
)
echo.
echo Checking read-only Hermes authentication (no paid AI requests)...
node scripts\v57-gateway-preflight.js
echo.
echo Launching ONE DESK at http://127.0.0.1:3020/one-desk.html
echo Messenger: http://127.0.0.1:3020/messaging.html
echo Community: http://127.0.0.1:3020/community.html
echo Strategy Lab: http://127.0.0.1:3020/strategy-lab.html
echo ADVANCED TRADING TERMINAL: http://127.0.0.1:3020/trading-terminal-v691.html
echo INSTITUTIONAL INTELLIGENCE: http://127.0.0.1:3020/institutional-intelligence-v70.html
echo NEW INSTITUTIONAL EXECUTION: http://127.0.0.1:3020/institutional-execution-v705.html
echo DERIVATIVES PAPER TERMINAL: http://127.0.0.1:3020/derivatives-terminal-v704.html
echo Former Quant Terminal: http://127.0.0.1:3020/quant-terminal.html
 echo Classic market dossiers: http://127.0.0.1:3020/trading-desk.html
echo Research Tasks: http://127.0.0.1:3020/operations-v3.html
echo NEW Evidence Pilot: http://127.0.0.1:3020/research-pilot-v50.html
echo Intelligence Quality: http://127.0.0.1:3020/pulse-v41.html
echo Research Missions (v5.2 module): http://127.0.0.1:3020/research-missions-v52.html
echo LIVE Intelligence: http://127.0.0.1:3020/live-intelligence-v58.html
echo RESEARCH PIPELINE: http://127.0.0.1:3020/research-pipeline-v61.html
echo AGENT INITIATIVE: http://127.0.0.1:3020/proactive-agents-v64.html
echo DECISION AUDIT: http://127.0.0.1:3020/decision-audit-v68.html
echo GREY PERFORMANCE AUDITOR: http://127.0.0.1:3020/grey-performance-v69.html
echo INVESTMENT COMMITTEE 6.2: http://127.0.0.1:3020/investment-committee-v60.html
echo PROSPECTIVE PAPER DESK: http://127.0.0.1:3020/paper-desk-v62.html
echo Primary Sources: http://127.0.0.1:3020/primary-sources-v54.html
echo KEEP THIS WINDOW OPEN. Press Ctrl+C to stop.
echo.
start "" /B powershell -NoProfile -Command "Start-Sleep -Seconds 3; Start-Process 'http://127.0.0.1:3020/one-desk.html'"
pushd "%~dp0nexus"
node server.js
set RESULT=%errorlevel%
popd
echo Luna Desk exited with code %RESULT%.
goto FAIL
:PORT_BUSY
echo ERROR: Port 3020 is in use. Close your previous Luna Desk terminal first.
echo This stops an older app masquerading as the newest version.
goto FAIL
:NO_NODE
echo ERROR: Node.js 22+ and npm are required. https://nodejs.org/
goto FAIL
:FAIL
echo See README_FIRST.txt and VERSION_AND_LIMITATIONS.md
pause
exit /b 1
