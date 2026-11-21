@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title ONE DESK v8.5.2 - Dimon Trading Integrity
where node >nul 2>nul || (echo Node.js 22+ is required. & pause & exit /b 1)
echo [1/4] Verify complete cumulative source hashes...
node scripts\verify-release.js
if errorlevel 1 goto FAIL
echo [2/4] Validate CEO execution and trading desk browser scripts...
node --check nexus\institution\derivativesExecutionV705.js
if errorlevel 1 goto FAIL
node --check nexus\public\ceo-board-orders-v852.js
if errorlevel 1 goto FAIL
node --check nexus\public\trading-desk-v707.js
if errorlevel 1 goto FAIL
echo [3/4] Run static source integration audit...
node scripts\integration-audit.js
if errorlevel 1 goto FAIL
echo [4/4] Test CEO-directed fictional order and existing linked services...
pushd nexus
node --test tests\ceoBoardExecutionV852.test.js tests\institutionalExecutionV705.test.js tests\tradingDeskV707.test.js tests\workflowV810.test.js tests\portfolioSupervisionV709.test.js
if errorlevel 1 (popd & goto FAIL)
popd
echo PASS: OFFLINE integrity and representative application tests. Live Windows/Hermes tests are separate.
pause
exit /b 0
:FAIL
echo FAILED. Retain existing working installation and backup.
pause
exit /b 1
