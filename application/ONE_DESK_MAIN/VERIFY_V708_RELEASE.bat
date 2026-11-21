@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.8 - Source and Alpha Regression Verification
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo === LUNA DESK v7.0.8 INTEGRITY AND ALPHA RESEARCH ===
node scripts\verify-release.js
if errorlevel 1 goto FAIL
pushd nexus
node --check institution\alphaValidationV708.js
if errorlevel 1 (popd & goto FAIL)
node --check public\alpha-validation-v708.js
if errorlevel 1 (popd & goto FAIL)
node --test tests\alphaValidationV708.test.js tests\quantV4.integration.test.js tests\quantWalkForwardV55.test.js tests\tradingDeskV707.test.js
if errorlevel 1 (popd & goto FAIL)
popd
echo PASS selected source integrity and offline regression.
echo Full historical suite still includes five unresolved older fixture/dependency failures.
echo PENDING real Windows Hermes, provider responses, browser and live shadow settlement.
pause
exit /b 0
:FAIL
echo FAILED: do NOT overwrite prior application or financial ledgers.
pause
exit /b 1
