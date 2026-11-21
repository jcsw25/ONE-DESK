@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v6.9.2 - Cross-Margin Acceptance
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo === Verify complete v6.9.2 release file manifest ===
node scripts\verify-release.js
if errorlevel 1 goto FAILED
pushd nexus
node --test tests\terminalV691.test.js tests\terminalCrossMarginV692.test.js tests\socialHub.v16.test.js tests\socialProfiles.v42.test.js
if errorlevel 1 (popd & goto FAILED)
popd
echo.
echo === Optional read-only route check, requires running application ===
powershell -NoProfile -Command "$a=Invoke-WebRequest -UseBasicParsing http://127.0.0.1:3020/trading-terminal-v691.html -TimeoutSec 5; $b=Invoke-RestMethod http://127.0.0.1:3020/api/terminal-v691/status -TimeoutSec 5; if($a.StatusCode -ne 200 -or $b.release -ne 'v6.9.2' -or $b.paper.marginMode -ne 'CROSS') { exit 1 }; Write-Host 'PASS: Cross-margin paper terminal read-only endpoint.'"
if errorlevel 1 echo NOTE: Start START_LUNADESK_HERMES.bat then rerun to verify Windows routes.
echo PASS: Offline validations. Live Coinbase, Hermes, interruptions, and Windows integration remain unverified.
pause
exit /b 0
:FAILED
echo FAILED: Keep your older installation as backup, do not overwrite it.
pause
exit /b 1
