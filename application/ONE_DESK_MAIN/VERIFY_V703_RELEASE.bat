@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.3 - Release Source, Risk and Integration Verification
where node >nul 2>nul || (echo Node.js 22+ required & pause & exit /b 1)
echo ============================================================
echo LUNA DESK v7.0.3 - OFFLINE RELEASE VERIFICATION
echo ============================================================
node scripts\verify-release.js
if errorlevel 1 goto FAIL
node scripts\integration-audit.js
if errorlevel 1 goto FAIL
pushd nexus
node --test tests\tradingIntegrityV703.test.js tests\terminalCrossMarginV692.test.js tests\terminalV691.test.js tests\researchRecoveryV702.test.js tests\institutionalIntelligenceV70.test.js tests\institutionalIntelligenceV701.test.js
if errorlevel 1 (popd & goto FAIL)
popd
echo.
echo PASS: Source hashes, static wiring, deterministic accounting and fixture integrations.
echo PENDING: actual Windows Hermes and external market retrieval, 32 real completed model calls,
echo          actual private data migration, real provider billing, historical forecast settlement.
echo READ V703_IMPLEMENTATION_AND_ACCEPTANCE.md before installation.
pause
exit /b 0
:FAIL
echo FAIL: DO NOT import data into this release. Keep prior version intact.
pause
exit /b 1
