@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.9 - Copy-only History Import
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo STOP BOTH LUNA DESK SERVERS. BACK UP THE OLD INSTALLATION.
echo Source is NEVER overwritten, and existing destination records are NEVER replaced.
set /p "OLD=Full prior LunaDesk_MAIN path: "
if "%OLD%"=="" (echo Cancelled. & pause & exit /b 1)
node scripts\import-v705-history.js "%OLD%" "%CD%" --dry-run
if errorlevel 1 (echo Validation failed. Nothing copied. & pause & exit /b 1)
echo Inspect balance, open positions, orders, model privacy exclusions and file list.
set /p "CONSENT=Type IMPORT HISTORY to approve missing-file-only copy: "
if /I not "%CONSENT%"=="IMPORT HISTORY" (echo No changes. & pause & exit /b 0)
node scripts\import-v705-history.js "%OLD%" "%CD%"
if errorlevel 1 (echo Import failed. Old installation preserved. & pause & exit /b 1)
echo Compare BOTH original and derivatives account balances and hashes before acceptance.
pause
