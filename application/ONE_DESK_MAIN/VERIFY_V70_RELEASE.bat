@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0 - Verify cumulative application
where node >nul 2>nul || (echo Node.js 22+ required & pause & exit /b 1)
node scripts\verify-release.js
if errorlevel 1 goto FAIL
node scripts\integration-audit.js
if errorlevel 1 goto FAIL
pushd nexus
node --test tests\institutionalIntelligenceV70.test.js tests\investmentCommitteeV60.test.js tests\liveIntelligenceV58.test.js tests\prospectivePaperDeskV62.test.js tests\terminalV691.test.js tests\terminalCrossMarginV692.test.js
if errorlevel 1 (popd & goto FAIL)
popd
echo PASS: release hashes, integration audit and v7-focused tests.
echo NOT TESTED: live Hermes, Windows browser, all real public data, full model billing, market outcome performance.
pause
exit /b 0
:FAIL
echo FAIL: Do not replace your current v6.9.2 installation.
pause
exit /b 1
