@echo off
setlocal
cd /d "%~dp0"
echo LUNA DESK v6.3 — READ-ONLY WINDOWS ACCEPTANCE
node scripts\accept-v63-owner.js
if errorlevel 1 echo Acceptance failed; keep previous installed version.
pause
