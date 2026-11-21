@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.6 - Offline UI and Release Verification
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo === LUNA DESK v7.0.6 OFFLINE VERIFICATION ===
node scripts\verify-release.js
if errorlevel 1 goto FAIL
node scripts\integration-audit.js
if errorlevel 1 goto FAIL
pushd nexus
node --test tests\uiFocusV706.test.js tests\designSystem.v24.test.js tests\messagingStability.test.js tests\institutionalExecutionV705.test.js
if errorlevel 1 (popd & goto FAIL)
popd
echo PASS: source integrity, integration audit, selected UI and functional regression checks.
echo PENDING: live Windows browser, Hermes, provider data, private history import and full operational acceptance.
echo Five historical tests remain unresolved; see V706_UI_FOCUS_IMPLEMENTATION_AND_ACCEPTANCE.md.
pause
exit /b 0
:FAIL
echo FAILED: Keep previous application and private history untouched.
pause
exit /b 1
