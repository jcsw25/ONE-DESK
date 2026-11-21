@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title ONE DESK v9.0.0 - Project Genesis Integrity
where node >nul 2>nul || (echo Node.js 22+ required. & exit /b 1)
echo [1/4] Manifest integrity...
node scripts\verify-release.js
if errorlevel 1 goto BAD
echo [2/4] Genesis source syntax...
node --check nexus\institution\genesisToolsV900.js
if errorlevel 1 goto BAD
node --check nexus\institution\genesisV900.js
if errorlevel 1 goto BAD
node --check nexus\public\one-desk-genesis-v900.js
if errorlevel 1 goto BAD
echo [3/4] Integration audit...
node scripts\integration-audit.js
if errorlevel 1 goto BAD
echo [4/4] Independently verify tool, worktree and UI contracts...
node --test nexus\tests\genesisV900.test.js nexus\tests\genesisUiV900.test.js nexus\tests\evolutionV850.test.js nexus\tests\workflowV810.test.js
if errorlevel 1 goto BAD
echo OFFLINE PASS. Genuine Windows/Hermes/held-out autonomy tests are still PENDING.
exit /b 0
:BAD
echo FAILED. Do not install over previous working version.
exit /b 1
