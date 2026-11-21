@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v6.0 - Investment Committee Read-Only Acceptance

echo ==========================================================
echo     LUNA DESK v6.0 - INVESTMENT COMMITTEE CHECK

echo ==========================================================
echo Read-only server and feature checks; NO paid model calls.
echo.
where node >nul 2>nul || (echo Node.js required & pause & exit /b 1)
node scripts\accept-v60-meetings.js
if errorlevel 1 (echo FAILED: do not claim v6.0 was accepted. & pause & exit /b 1)
echo.
echo Offline/live source retrieval and real Hermes meetings are separate acceptance gates.
pause
