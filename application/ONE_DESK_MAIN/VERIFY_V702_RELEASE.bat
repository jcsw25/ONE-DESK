@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.2 - Recovery Release Integrity And Focused Tests
where node >nul 2>nul || (echo Node.js 22+ required & pause & exit /b 1)
node scripts\verify-release.js
if errorlevel 1 goto FAIL
node scripts\integration-audit.js
if errorlevel 1 goto FAIL
pushd nexus
node --test tests\researchRecoveryV702.test.js tests\institutionalIntelligenceV70.test.js tests\institutionalIntelligenceV701.test.js tests\investmentCommitteeV60.test.js tests\prospectivePaperDeskV62.test.js tests\terminalCrossMarginV692.test.js
if errorlevel 1 (popd & goto FAIL)
popd
echo.
echo PASS: Release integrity, static wiring, research recovery and paper-trading fixture tests.
echo NOT PROVEN: Real Hermes provider completions, exact model billing, Windows GUI, future forecasts.
echo IMPORTANT: Review V702_IMPLEMENTATION_AND_ACCEPTANCE.md before use.
pause
exit /b 0
:FAIL
echo FAIL: Keep your previous v7.0.1 application unchanged and do not import.
pause
exit /b 1
