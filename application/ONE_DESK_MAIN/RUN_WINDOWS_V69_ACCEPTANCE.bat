@echo off
setlocal
cd /d "%~dp0"
title Luna Desk v6.9 - Grey Read-only Acceptance
 echo ===============================================================
 echo LUNA DESK v6.9 - GREY PERFORMANCE AUDITOR ACCEPTANCE
 echo Keep the v6.9 server running in a separate window.
 echo This makes NO paid Hermes calls and NO paper orders.
 echo ===============================================================
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
node scripts\accept-v69-grey-readonly.js
if errorlevel 1 echo CHECK FAILED: Read-only acceptance incomplete; inspect results.
pause
exit /b %errorlevel%
