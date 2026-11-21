@echo off
setlocal EnableExtensions
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 22+ is required. & exit /b 1)
node scripts\verify-release.js || exit /b 1
node --check nexus\institution\jarvisStrategyV018.js || exit /b 1
node --check nexus\institution\genesisV900.js || exit /b 1
node --check nexus\institution\jarvisV016.js || exit /b 1
node --check nexus\public\one-desk-jarvis-v018.js || exit /b 1
node --test nexus\tests\jarvisStrategyV018.test.js nexus\tests\genesisV900.test.js nexus\tests\jarvisV016.test.js nexus\tests\miniUpdateV017.test.js || exit /b 1
echo DIRECTIVE 018 SOURCE/FIXTURE VALIDATION PASSED.
echo Real Hermes, secured Windows execution, and fully autonomous release are NOT certified.
exit /b 0
