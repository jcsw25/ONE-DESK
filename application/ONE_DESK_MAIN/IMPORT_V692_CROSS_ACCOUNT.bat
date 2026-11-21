@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v6.9.2 - Preserve Cross-Margin Account
where node >nul 2>nul || (echo Node.js 22+ required & pause & exit /b 1)
echo =============================================================
echo   v6.9.2 SAFE COPY OF ORIGINAL PAPER ACCOUNT
 echo =============================================================
echo 1. STOP BOTH Luna Desk applications before proceeding.
echo 2. This imports only validated terminal-v691/ledger.json and optional agent-work.json.
echo 3. Your existing destination ledger WILL NOT BE OVERWRITTEN.
echo 4. Keep your original installation as a separate backup.
echo 5. Nothing will be sent to GitHub, any exchange, or model provider.
echo.
set /p "OLD=Enter full path to your PREVIOUS LunaDesk_MAIN folder: "
if "%OLD%"=="" (echo Cancelled. & pause & exit /b 0)
echo.
node scripts\import-v692-cross-account.js "%OLD%" "%~dp0" --dry-run
if errorlevel 1 goto FAILED
choice /m "Copy validated paper account into this NEW v6.9.2 folder"
if errorlevel 2 exit /b 0
node scripts\import-v692-cross-account.js "%OLD%" "%~dp0"
if errorlevel 1 goto FAILED
echo Import complete. Starting new app will preserve balance, reset trading to OFF, and migrate any v6.9.1 ledger automatically.
pause
exit /b 0
:FAILED
echo No overwrite performed. Original account remains in its previous folder.
pause
exit /b 1
