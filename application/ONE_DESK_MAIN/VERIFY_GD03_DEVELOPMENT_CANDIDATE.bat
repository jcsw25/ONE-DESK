@echo off
setlocal
cd /d "%~dp0"
echo Checking source archive hashes. No Hermes calls, downloads or paper orders.
node scripts\verify-release.js
if errorlevel 1 (echo FAIL: source manifest mismatch & exit /b 1)
node scripts\integration-audit.js
if errorlevel 1 (echo FAIL: static integration audit & exit /b 1)
pushd nexus
node --test tests\gd03V022.test.js
set RESULT=%errorlevel%
popd
if not "%RESULT%"=="0" (echo FAIL: GD03 tests & exit /b 1)
echo GD03 SOURCE CHECKS PASS. Real Windows-Hermes research and paper automation remain pending.
exit /b 0
