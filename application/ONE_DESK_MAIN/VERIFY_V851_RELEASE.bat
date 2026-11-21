@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title ONE DESK v8.5.1 - Dark Teal UI Integrity
where node >nul 2>nul || (echo Node.js 22+ is required. & pause & exit /b 1)
echo [1/4] Verify complete cumulative source hashes...
node scripts\verify-release.js
if errorlevel 1 goto FAIL
echo [2/4] Check common navigation and embedded UI scripts...
node --check nexus\public\one-desk-v800.js
if errorlevel 1 goto FAIL
node --check nexus\public\one-desk-v840.js
if errorlevel 1 goto FAIL
echo [3/4] Check retained research, trading and evolution integration...
node scripts\integration-audit.js
if errorlevel 1 goto FAIL
echo [4/4] Check dark theme, six destinations and existing services...
pushd nexus
node --test tests\oneDeskUnifiedV840.test.js tests\oneDeskV800.test.js tests\oneDeskQaV801.test.js tests\evolutionV850.test.js tests\workflowV810.test.js tests\institutionalConnectV820.test.js tests\autonomousIntelligenceV830.test.js tests\messagingStability.test.js
if errorlevel 1 (popd & goto FAIL)
popd
echo PASS: offline source and UI checks. Real Windows/Hermes/browser interactions remain separate acceptance gates.
pause
exit /b 0
:FAIL
echo FAILED. Do not migrate history or retire your previous version.
pause
exit /b 1
