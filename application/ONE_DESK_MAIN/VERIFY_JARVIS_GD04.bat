@echo off
setlocal
cd /d "%~dp0"
node scripts\verify-release.js
if errorlevel 1 (echo GD04 SOURCE INTEGRITY FAILED & exit /b 1)
node scripts\integration-audit.js
if errorlevel 1 (echo GD04 LEGACY INTEGRATION FAILED & exit /b 1)
pushd nexus
node --test tests\gd03V022.test.js tests\gd04V024.test.js
set RESULT=%errorlevel%
popd
if not "%RESULT%"=="0" (echo GD04 FOCUSED TESTS FAILED & exit /b 1)
echo GD04 SOURCE INTEGRITY AND FOCUSED TESTS PASS. Windows/Hermes/live market acceptance is NOT established.
exit /b 0
