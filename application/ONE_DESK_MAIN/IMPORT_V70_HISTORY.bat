@echo off
setlocal EnableExtensions
cd /d "%~dp0"
echo ========================================================
echo Luna Desk v7.0 - Copy-only import from your v6.9.2 folder
echo ========================================================
echo IMPORTANT: Stop both Luna Desk servers before importing.
echo Source data never overwritten; no credentials or settings copied.
set /p "OLD=Full Windows path to previous LunaDesk_MAIN folder: "
if "%OLD%"=="" (echo No source specified & pause & exit /b 1)
echo.
echo Inspect data selected for import:
node "scripts\import-v70-history.js" "%OLD%" "%CD%" --dry-run
if errorlevel 1 (echo Preview failed. Nothing copied. & pause & exit /b 1)
echo.
set /p "CONSENT=Type IMPORT HISTORY to copy eligible history without overwrites: "
if /I not "%CONSENT%"=="IMPORT HISTORY" (echo Cancelled without changes. & pause & exit /b 0)
node "scripts\import-v70-history.js" "%OLD%" "%CD%"
if errorlevel 1 (echo IMPORT FAILED - review output. & pause & exit /b 1)
echo Migration completed. Review paper wallet and meetings before using the new system.
pause
