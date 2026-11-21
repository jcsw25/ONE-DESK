@echo off
setlocal
cd /d "%~dp0"
title Luna Desk v6.8 - Read-only Windows Acceptance
echo ===============================================================
echo LUNA DESK v6.8 - READ-ONLY ACCEPTANCE
 echo The server must already be running with START_LUNADESK_HERMES.bat.
echo This will NOT run paid model calls, create paper orders or enable autonomous schedules.
echo ===============================================================
node scripts\accept-v68-readonly.js --public-quote
if errorlevel 1 echo CHECK FAILED OR NETWORK UNAVAILABLE - SEE SAVED RESULTS.
pause
exit /b %errorlevel%
