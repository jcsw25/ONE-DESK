@echo off
setlocal EnableExtensions
cd /d "%~dp0"
echo Restoring the last source patch only if current hashes match the installed patch.
node scripts\apply-update.js rollback
if errorlevel 1 echo Rollback NOT performed. Current source may have been edited.
pause
