@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title LUNA DESK v8.2.0 - Source and Integration Verification
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo [1/4] Verify cumulative source hashes...
node scripts\verify-release.js
if errorlevel 1 goto FAIL
echo [2/4] Check integrated modules and ONE DESK JavaScript...
node --check nexus\institution\workflowV810.js
if errorlevel 1 goto FAIL
node --check nexus\institution\connectV820.js
if errorlevel 1 goto FAIL
node --check nexus\institution\committeeV70.js
if errorlevel 1 goto FAIL
node --check nexus\institution\derivativesExecutionV705.js
if errorlevel 1 goto FAIL
node --check nexus\public\one-desk-v800.js
if errorlevel 1 goto FAIL
echo [3/4] Static integration audit...
node scripts\integration-audit.js
if errorlevel 1 goto FAIL
echo [4/4] Workflow and selected cross-release regression tests...
pushd nexus
node --test tests\institutionalConnectV820.test.js tests\workflowV810.test.js tests\oneDeskV800.test.js tests\oneDeskQaV801.test.js tests\institutionalIntelligenceV70.test.js tests\institutionalExecutionV705.test.js tests\portfolioSupervisionV709.test.js tests\tradingDeskV707.test.js tests\derivativesV704.test.js tests\alphaValidationV708.test.js
if errorlevel 1 (popd & goto FAIL)
popd
echo PASS: Source integrity and selected OFFLINE integration. Live Windows/Hermes not certified.
pause
exit /b 0
:FAIL
echo Verification FAILED. Preserve prior installation. Do not migrate your records yet.
pause
exit /b 1
