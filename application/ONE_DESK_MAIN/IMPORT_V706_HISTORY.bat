@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.6 - Copy-Only History Import
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo STOP both Luna Desk servers. BACK UP original application and ledgers FIRST.
echo Modes A and B are INDEPENDENT fictional $100k accounts. No merges or balance resets.
set /p "OLD=Enter previous LunaDesk_MAIN folder path (e.g. v7.0.5): "
if "%OLD%"=="" (echo No previous source. Nothing copied. & pause & exit /b 1)
node scripts\import-v705-history.js "%OLD%" "%CD%" --dry-run
if errorlevel 1 (echo Dry run failed. Source unchanged. & pause & exit /b 1)
echo Review reported files, hashes, two account balances, positions and orders carefully.
set /p "CONSENT=Type IMPORT HISTORY to copy only missing nonsecret records: "
if /I not "%CONSENT%"=="IMPORT HISTORY" (echo Cancelled. & pause & exit /b 0)
node scripts\import-v705-history.js "%OLD%" "%CD%"
if errorlevel 1 (echo Import failed. DO NOT delete prior installation. & pause & exit /b 1)
echo After startup, confirm both old/new account states and the original research archives.
echo Hermes credentials are NOT copied. Reconfigure separately.
pause
