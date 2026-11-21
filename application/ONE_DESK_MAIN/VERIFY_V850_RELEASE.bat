@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title ONE DESK v8.5.0 - Source and UI Verification
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo [1/4] Verify source manifest...
node scripts\verify-release.js
if errorlevel 1 goto FAIL
echo [2/4] Verify ONE DESK browser scripts...
node --check nexus\public\one-desk-v800.js
if errorlevel 1 goto FAIL
node --check nexus\public\one-desk-v840.js
if errorlevel 1 goto FAIL
node --check nexus\public\one-desk-nav-v800.js
if errorlevel 1 goto FAIL
echo [3/4] Verify integration boundaries...
node scripts\integration-audit.js
if errorlevel 1 goto FAIL
echo [4/4] Verify Evolution Engine + retained institutional functionality...
pushd nexus
node --test tests\evolutionV850.test.js tests\oneDeskUnifiedV840.test.js tests\oneDeskV800.test.js tests\oneDeskQaV801.test.js tests\workflowV810.test.js tests\institutionalConnectV820.test.js tests\autonomousIntelligenceV830.test.js tests\intelligenceMemoryV830.test.js tests\messagingStability.test.js tests\investmentCommitteeV60.test.js
if errorlevel 1 (popd & goto FAIL)
popd
echo PASS: Cumulative source and selected OFFLINE functionality.
echo GIT DEVELOPMENT NOTE: Git worktrees require BOOTSTRAP_EVOLUTION_GIT_V850.bat on Windows.
echo NOT VERIFIED: Actual browser, Hermes, Windows, private histories or real provider data.
pause
exit /b 0
:FAIL
echo Verification FAILED. Keep your previous version and do not migrate history.
pause
exit /b 1
