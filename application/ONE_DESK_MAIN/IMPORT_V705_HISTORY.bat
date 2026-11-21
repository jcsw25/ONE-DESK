@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.5 - Copy-Only Nonsecret History Import
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo Stop BOTH v7.0.4 and v7.0.5 servers. Back up old runtime data FIRST.
echo ORIGINAL SPOT and DERIVATIVES paper accounts remain SEPARATE. Do not merge starting balances.
set /p "OLD=Enter previous v7.0.4 LunaDesk_MAIN folder path: "
if "%OLD%"=="" (echo No source specified. & pause & exit /b 1)
node scripts\import-v705-history.js "%OLD%" "%CD%" --dry-run
if errorlevel 1 (echo Invalid preview. No records copied. & pause & exit /b 1)
echo Review output. It must preserve each existing account, research journal and private history separately.
set /p "CONSENT=Type IMPORT HISTORY to copy only missing, nonsecret records: "
if /I not "%CONSENT%"=="IMPORT HISTORY" (echo Cancelled. & pause & exit /b 0)
node scripts\import-v705-history.js "%OLD%" "%CD%"
if errorlevel 1 (echo Migration failed. Do not delete old installation. & pause & exit /b 1)
echo Compare BOTH old and new account balances, positions, orders and ledger integrity after startup.
echo Hermes configuration/credentials are NOT copied. Reconfigure separately as needed.
pause
