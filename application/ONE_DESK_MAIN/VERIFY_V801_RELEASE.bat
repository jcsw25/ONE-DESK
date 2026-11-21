@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title LUNA DESK v8.0.1 - Source and Offline Acceptance
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo [1/3] Verify cumulative source manifest...
node scripts\verify-release.js
if errorlevel 1 goto FAIL
echo [2/3] Validate new platform syntax...
node --check nexus\institution\oneDeskV800.js
if errorlevel 1 goto FAIL
node --check nexus\public\one-desk-v800.js
if errorlevel 1 goto FAIL
node --check nexus\public\one-desk-nav-v800.js
if errorlevel 1 goto FAIL
echo [3/3] Run new and selected historical offline tests...
pushd nexus
node --test tests\oneDeskV800.test.js tests\oneDeskQaV801.test.js tests\portfolioSupervisionV709.test.js tests\tradingDeskV707.test.js tests\derivativesV704.test.js tests\alphaValidationV708.test.js tests\tradingIntegrityV703.test.js
if errorlevel 1 (popd & goto FAIL)
popd
echo PASS selected offline source checks. LIVE Windows/Hermes acceptance remains required.
pause
exit /b 0
:FAIL
echo FAILED. Do not overwrite the previous installation or import private data.
pause
exit /b 1
