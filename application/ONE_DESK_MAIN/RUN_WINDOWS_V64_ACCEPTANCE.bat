@echo off
setlocal
cd /d "%~dp0"
echo LUNA DESK v6.4 - READ-ONLY AUTONOMY ACCEPTANCE
node scripts\accept-v64-proactive.js
if errorlevel 1 echo Acceptance failed; keep old version intact.
pause
