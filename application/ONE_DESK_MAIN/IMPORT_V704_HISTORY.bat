@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.4 - Copy-Only History Import
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo Stop BOTH the old and new Luna Desk processes before importing.
echo Back up old LunaDesk_MAIN / nexus / data separately first.
echo New derivatives-referenced paper account has its OWN ledger; old v7.0.3 spot wallet MUST NOT be merged.
set /p "OLD=Enter prior full LunaDesk_MAIN path: "
if "%OLD%"=="" (echo No source supplied. & pause & exit /b 1)
node scripts\import-v70-history.js "%OLD%" "%CD%" --dry-run
if errorlevel 1 (echo Dry run failed. Nothing imported. & pause & exit /b 1)
set /p "CONSENT=Type IMPORT HISTORY to copy missing nonsecret records: "
if /I not "%CONSENT%"=="IMPORT HISTORY" (echo Cancelled. & pause & exit /b 0)
node scripts\import-v70-history.js "%OLD%" "%CD%"
if errorlevel 1 (echo Copy failed. Keep prior installation intact. & pause & exit /b 1)
echo Compare original spot wallet balance, positions, orders and archives with prior installation.
pause
