@echo off
setlocal EnableExtensions
cd /d "%~dp0"
where node >nul 2>nul || (echo Node 22+ required & exit /b 1)
where git >nul 2>nul || (echo Git for Windows required for autonomous source worktrees & exit /b 1)
node scripts\verify-release.js || exit /b 1
node scripts\verify-jarvis-backup-v019.js || exit /b 1
node --check nexus\institution\jarvisAutoLoopV019.js || exit /b 1
node --check nexus\institution\jarvisStrategyV018.js || exit /b 1
node --check nexus\public\one-desk-jarvis-v019.js || exit /b 1
node --test nexus\tests\jarvisAutoLoopV019.test.js nexus\tests\jarvisStrategyV018.test.js nexus\tests\genesisV900.test.js nexus\tests\jarvisV016.test.js nexus\tests\miniUpdateV017.test.js || exit /b 1
node scripts\integration-audit.js || exit /b 1
echo.
echo PASSED: SOURCE AND BACKUP INTEGRITY + FOCUSED FIXTURE TESTS.
echo Actual Hermes model coding and Windows background autonomy still need live acceptance.
exit /b 0
