@echo off
setlocal EnableExtensions
cd /d "%~dp0"
echo GD02 READ-ONLY SOURCE + ISOLATION PRE-FLIGHT. NO PAID MODEL CALLS.
where node >nul 2>nul || (echo Node 22+ required & exit /b 1)
where git >nul 2>nul || (echo Git for Windows required & exit /b 1)
node scripts\verify-release.js || exit /b 1
node scripts\verify-jarvis-backup-v019.js || exit /b 1
node --check nexus\institution\sandboxRunnerV020.js || exit /b 1
node --check nexus\institution\candidateStagingV020.js || exit /b 1
node --test nexus\tests\gd02V020.test.js nexus\tests\genesisV900.test.js nexus\tests\jarvisAutoLoopV019.test.js || exit /b 1
node scripts\integration-audit.js || exit /b 1
node scripts\gd02-windows-preflight.js || (echo Docker sandbox acceptance BLOCKED. Existing manual test approval remains required. & exit /b 2)
echo GD02 source/fixture and restricted Docker preflight complete. Hermes acceptance remains separate.
exit /b 0
