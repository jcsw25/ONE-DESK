@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.8 - Safe Copy-Only Migration
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo STOP BOTH SERVERS. Back up v7.0.7 before migration.
echo Existing Mode A and Mode B fictional accounts MUST remain separate.
set /p "OLD=Enter full previous LunaDesk_MAIN folder path: "
if "%OLD%"=="" (echo Cancelled. & pause & exit /b 1)
node scripts\import-v705-history.js "%OLD%" "%CD%" --dry-run
if errorlevel 1 (echo Dry run rejected. No mutation. & pause & exit /b 1)
echo Confirm file hashes and BOTH paper account balances, positions and orders.
set /p "CONSENT=Type IMPORT HISTORY to copy missing nonsecret records: "
if /I not "%CONSENT%"=="IMPORT HISTORY" (echo Cancelled. & pause & exit /b 0)
node scripts\import-v705-history.js "%OLD%" "%CD%"
if errorlevel 1 (echo Import failed. Original unchanged. & pause & exit /b 1)
echo Restart and compare both independent paper account states before using v7.0.8.
pause
