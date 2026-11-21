@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v6.9.1 - Safe Local History Copy
where node >nul 2>nul || (echo ERROR: Node.js 22+ required. & pause & exit /b 1)
echo.
echo COPY-ONLY USER CHAT / COMMUNITY HISTORY IMPORT (no paper ledgers)
echo Both Luna Desk installations must be STOPPED.
echo Old data is never deleted, and existing files in this new folder are NEVER overwritten.
echo Known credential files and automated paper/research ledgers are excluded.
echo Chat content may still contain sensitive text. NEVER upload nexus\data to GitHub.
echo For validated committee/paper archives use IMPORT_GREY_HISTORY_V69.bat.
echo.
set /p "OLD=Full path to the old LunaDesk_MAIN folder: "
if "%OLD%"=="" (echo Canceled & exit /b 0)
echo.
echo PREVIEW ONLY:
node scripts\import-v691-history.js "%OLD%" "%~dp0" --dry-run
if errorlevel 1 goto FAIL
echo.
choice /m "Copy the previewed user records into this NEW v6.9.1 folder"
if errorlevel 2 (echo Canceled & exit /b 0)
node scripts\import-v691-history.js "%OLD%" "%~dp0"
if errorlevel 1 goto FAIL
echo Completed. KEEP YOUR OLD FOLDER until every conversation/meeting is verified in v6.9.1.
pause
exit /b 0
:FAIL
echo Import failed or was blocked. Old source remains unchanged.
pause
exit /b 1
