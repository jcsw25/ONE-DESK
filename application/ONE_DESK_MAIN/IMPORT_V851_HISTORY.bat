@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title ONE DESK v8.5.1 - Non-destructive History Import
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo STOP ALL LUNA DESK SERVERS. KEEP AN EXTERNAL BACKUP OF YOUR EXISTING INSTALLATION.
echo Only files absent in the destination can be copied; credentials are excluded.
set /p "OLD=Enter the complete path of your previous ONE_DESK_MAIN: "
if "%OLD%"=="" (echo Cancelled. & pause & exit /b 1)
node scripts\import-v705-history.js "%OLD%" "%CD%" --dry-run
if errorlevel 1 (echo DRY RUN FAILED. No changes performed. & pause & exit /b 1)
echo Review separately reported Mode A and Mode B balances and file list.
set /p "CONSENT=Type IMPORT HISTORY if you approve missing-file-only copy: "
if /I not "%CONSENT%"=="IMPORT HISTORY" (echo Cancelled. No files copied. & pause & exit /b 0)
node scripts\import-v705-history.js "%OLD%" "%CD%"
if errorlevel 1 (echo Import failed. Original installation preserved. & pause & exit /b 1)
echo Validate BOTH account ledgers and research archives before accepting v8.5.1.
pause
