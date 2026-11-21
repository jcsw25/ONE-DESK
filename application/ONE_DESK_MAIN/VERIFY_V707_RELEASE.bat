@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.7 - Full Application Offline Verification
where node >nul 2>nul || (echo Node.js 22+ is required. & pause & exit /b 1)
echo === LUNA DESK v7.0.7 SOURCE AND FUNCTIONAL REGRESSION ===
node scripts\verify-release.js
if errorlevel 1 goto FAIL
node scripts\integration-audit.js
if errorlevel 1 goto FAIL
pushd nexus
node --check tradingAgentChatV707.js
if errorlevel 1 (popd & goto FAIL)
node --check public\trading-desk-v707.js
if errorlevel 1 (popd & goto FAIL)
node --test tests\tradingDeskV707.test.js tests\derivativesV704.test.js tests\institutionalExecutionV705.test.js tests\uiFocusV706.test.js
if errorlevel 1 (popd & goto FAIL)
popd
echo PASS: source integrity and selected offline trade/communication regression tests.
echo PENDING: live browser, genuine Hermes calls, provider freshness and private migration.
echo Historical full suite: five known failures remain; see v7.0.7 report.
pause
exit /b 0
:FAIL
echo FAILED: keep the old application and paper journals unchanged.
pause
exit /b 1
