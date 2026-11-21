@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.9 - Full Source Verification
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo === LUNA DESK v7.0.9 HASH, SYNTAX AND OFFLINE REGRESSIONS ===
node scripts\verify-release.js
if errorlevel 1 goto FAIL
pushd nexus
node --check institution\portfolioSupervisionV709.js
if errorlevel 1 (popd & goto FAIL)
node --check public\portfolio-supervision-v709.js
if errorlevel 1 (popd & goto FAIL)
node --check derivativesPaperV704.js
if errorlevel 1 (popd & goto FAIL)
node --check terminalPaperV691.js
if errorlevel 1 (popd & goto FAIL)
node --test tests\portfolioSupervisionV709.test.js tests\tradingDeskV707.test.js tests\derivativesV704.test.js tests\terminalCrossMarginV692.test.js tests\alphaValidationV708.test.js
if errorlevel 1 (popd & goto FAIL)
popd
echo PASS local source integrity and selected offline regression.
echo PENDING actual Windows Hermes, external quotes and live browser acceptance.
pause
exit /b 0
:FAIL
echo FAILED. Do not install over existing v7.0.8 or financial ledgers.
pause
exit /b 1
