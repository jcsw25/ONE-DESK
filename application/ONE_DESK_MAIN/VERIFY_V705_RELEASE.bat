@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.5 - Offline Release Verification
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo === COMPLETE v7.0.5 SOURCE / INTEGRATION / UNIT VERIFICATION ===
node scripts\verify-release.js
if errorlevel 1 goto FAIL
node scripts\integration-audit.js
if errorlevel 1 goto FAIL
pushd nexus
node --test tests\institutionalExecutionV705.test.js tests\historyImportV705.test.js tests\derivativesV704.test.js tests\derivativesUiV704.test.js tests\tradingIntegrityV703.test.js tests\researchRecoveryV702.test.js tests\terminalV691.test.js tests\terminalCrossMarginV692.test.js
if errorlevel 1 (popd & goto FAIL)
popd
echo PASS: offline release integrity and selected integration tests.
echo NOT TESTED: real Owner Windows/Hermes, provider requests, exchange execution, private history.
echo Full historical tests can be run with: cd nexus ^&^& node --test tests\*.test.js
echo Historical missing-fixture tests are documented in V705_IMPLEMENTATION_AND_ACCEPTANCE.md.
pause
exit /b 0
:FAIL
echo FAILED: do not import or remove v7.0.4. Review the failure log.
pause
exit /b 1
