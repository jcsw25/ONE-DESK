@echo off
setlocal
cd /d "%~dp0"
echo GD04-C full application source integrity and focused acceptance
node scripts\verify-release.js
if errorlevel 1 exit /b 1
node scripts\integration-audit.js
if errorlevel 1 exit /b 1
pushd nexus
node --test tests\gd03V022.test.js tests\gd04V024.test.js tests\gd04CV024.test.js
set RESULT=%errorlevel%
popd
if not "%RESULT%"=="0" exit /b 1
echo PASS: GD03/GD04/GD04-C offline focus. Live Windows/Hermes/email and full suite NOT certified.
exit /b 0
