@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Luna Desk v7.0.7 - Read-Only Windows Acceptance
where node >nul 2>nul || (echo Node.js 22+ required. & pause & exit /b 1)
echo This is READ ONLY. No Hermes model prompts or paper orders will be submitted.
echo Start START_LUNADESK_HERMES.bat in a separate window first.
node scripts\windows-v707-acceptance.js
if errorlevel 1 (echo At least one check failed. Inspect console. & pause & exit /b 1)
echo PASS: local API shapes only. Genuine paid Hermes and paper execution still require owner-accepted tests.
pause
