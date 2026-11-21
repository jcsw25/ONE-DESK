@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.1 - Full Source And Corrective Tests
where node >nul 2>nul || (echo Node.js 22+ required & pause & exit /b 1)
node scripts\verify-release.js
if errorlevel 1 goto FAIL
node scripts\integration-audit.js
if errorlevel 1 goto FAIL
pushd nexus
node --test tests\institutionalIntelligenceV70.test.js tests\institutionalIntelligenceV701.test.js tests\investmentCommitteeV60.test.js tests\liveIntelligenceV58.test.js tests\prospectivePaperDeskV62.test.js tests\terminalV691.test.js tests\terminalCrossMarginV692.test.js
if errorlevel 1 (popd & goto FAIL)
popd
echo.
echo PASS: Full release hashes, integration checks and v7 directive/related trading tests.
echo NOT PROVEN: Live Windows Hermes/remote data/paid-provider/30-day outcomes.
echo REVIEW: V701_DIRECTIVES_ACCEPTANCE_AUDIT.md
pause
exit /b 0
:FAIL
echo FAIL: Keep your previous installation. Do not migrate forward yet.
pause
exit /b 1
