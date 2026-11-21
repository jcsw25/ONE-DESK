@echo off
setlocal
cd /d "%~dp0"
title Luna Desk v6.9 - Import Previous Verified Research/Paper History
 echo =====================================================================
 echo LUNA DESK v6.9 - IMPORT PREVIOUS VERIFIED RESEARCH / PAPER ARCHIVES
 echo Stop any running Luna Desk server before importing.
 echo The old folder is never modified. Existing new files are never overwritten.
 echo No credentials, chats, Hermes sessions or paid schedules are copied.
 echo =====================================================================
where node >nul 2>nul || (echo Node.js 22+ is required. & pause & exit /b 1)
powershell -NoProfile -STA -ExecutionPolicy Bypass -File "%~dp0scripts\import-grey-history-v69.ps1" -Source "%~1"
if errorlevel 1 echo Import incomplete. Keep both installations, inspect errors.
pause
exit /b %errorlevel%
