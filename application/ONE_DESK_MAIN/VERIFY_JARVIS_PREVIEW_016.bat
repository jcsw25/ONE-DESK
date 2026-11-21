@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 22+ required. & exit /b 1)
node scripts\verify-release.js || exit /b 1
node --check nexus\institution\jarvisV016.js || exit /b 1
node --test nexus\tests\jarvisV016.test.js nexus\tests\genesisV900.test.js nexus\tests\genesisUiV900.test.js || exit /b 1
echo CHECKPOINT OFFLINE CHECKS PASS - Windows/Hermes autonomous operation NOT verified.
exit /b 0
