@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.2 - Non-destructive History Import
where node >nul 2>nul || (echo Node.js 22+ required & pause & exit /b 1)
echo ===========================================================
echo LUNA DESK v7.0.2 - COPY-ONLY MIGRATION PREVIEW
echo ===========================================================
echo Stop both Luna Desk servers before migrating.
echo Keep a separate offline backup of the old folder and all data.
echo Never delete your v7.0.1 installation before verification.
set /p "OLD=Full path to your previous LunaDesk_MAIN folder: "
if "%OLD%"=="" (echo No source provided & pause & exit /b 1)
node scripts\import-v70-history.js "%OLD%" "%CD%" --dry-run
if errorlevel 1 (echo Import preview FAILED. No files copied. & pause & exit /b 1)
set /p "CONSENT=Type IMPORT HISTORY to copy without overwriting anything: "
if /I not "%CONSENT%"=="IMPORT HISTORY" (echo Cancelled; no files copied. & pause & exit /b 0)
node scripts\import-v70-history.js "%OLD%" "%CD%"
if errorlevel 1 (echo Import FAILED. Source untouched. Check destination before retry. & pause & exit /b 1)
echo Import complete. Confirm the 100K paper balance, positions, forecasts and chats locally.
pause
