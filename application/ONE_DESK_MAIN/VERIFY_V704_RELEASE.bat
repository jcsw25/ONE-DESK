@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.4 - Integrity and Market Risk Verification
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo === LUNA DESK v7.0.4 OFFLINE RELEASE VERIFICATION ===
node scripts\verify-release.js
if errorlevel 1 goto FAIL
node scripts\integration-audit.js
if errorlevel 1 goto FAIL
pushd nexus
node --test tests\derivativesV704.test.js tests\derivativesUiV704.test.js tests\terminalCrossMarginV692.test.js tests\terminalV691.test.js tests\tradingIntegrityV703.test.js tests\researchRecoveryV702.test.js
if errorlevel 1 (popd & goto FAIL)
popd
echo PASS: bundled source hashes, structural integration and fixture-based market/risk/accounting tests.
echo NOT VERIFIED: actual external Hyperliquid HTTP, real Hermes, private Windows data import,
echo venue-equivalent funding or fills, real exchange liquidation, live paper performance.
pause
exit /b 0
:FAIL
echo FAILED: retain your v7.0.3 installation. Do NOT migrate private history.
pause
exit /b 1
