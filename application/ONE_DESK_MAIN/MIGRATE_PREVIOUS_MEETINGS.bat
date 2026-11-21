@echo off
setlocal
cd /d "%~dp0"
echo LUNA DESK v6.3 — IMPORT HISTORICAL MEETING TRANSCRIPTS ONLY
node scripts\migrate-v63-meetings.js "%~1"
if errorlevel 1 echo Some records could not be imported; the original archives are unchanged.
pause
