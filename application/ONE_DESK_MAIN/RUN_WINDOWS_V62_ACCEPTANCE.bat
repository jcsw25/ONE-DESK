@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v6.2 - Paper Trading Read-Only Acceptance
echo ============================================================
echo   LUNA DESK v6.2 - CEO/PAPER DESK READ-ONLY ACCEPTANCE
 echo ============================================================
echo This verifies local routes without submitting paid model prompts,
echo placing even a fictional trade, or sending market orders.
where node >nul 2>nul || (echo Node.js 22+ is required. & pause & exit /b 1)
node scripts\accept-v62-paper.js
if errorlevel 1 (echo FAILED - check that ONLY v6.2 is running on port 3020. & pause & exit /b 1)
echo.
echo PENDING: authenticated GPT/Hermes provider, live price feed and
 echo real prospective paper entry/exit must be checked inside the app.
pause
