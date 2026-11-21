@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.3 - Non-Destructive Historical Data Import
where node >nul 2>nul || (echo Node.js 22+ required & pause & exit /b 1)
echo ============================================================
echo LUNA DESK v7.0.3 - COPY-ONLY IMPORT (NOT OVERWRITE)
echo ============================================================
echo Stop the old and new Luna Desk servers before proceeding.
echo BACK UP the entire old LunaDesk_MAIN folder privately FIRST.
echo Do NOT import files from an untrusted archive.
set /p "OLD=Enter full Windows path to previous LunaDesk_MAIN folder: "
if "%OLD%"=="" (echo No source supplied & pause & exit /b 1)
node scripts\import-v70-history.js "%OLD%" "%CD%" --dry-run
if errorlevel 1 (echo Dry-run FAILED. No files were copied. & pause & exit /b 1)
set /p "CONSENT=Type IMPORT HISTORY to perform a copy-only migration: "
if /I not "%CONSENT%"=="IMPORT HISTORY" (echo Cancelled. & pause & exit /b 0)
node scripts\import-v70-history.js "%OLD%" "%CD%"
if errorlevel 1 (echo Import FAILED. Original folder remains untouched. & pause & exit /b 1)
echo Compare the wallet, open positions, orders, forecasts and meetings BEFORE trading.
pause
