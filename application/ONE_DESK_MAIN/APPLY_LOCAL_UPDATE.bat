@echo off
setlocal EnableExtensions
cd /d "%~dp0"
echo Applying one SHA-256 verified small source update only.
echo No .owner, data, governance ledger or conversations can be changed by this tool.
node scripts\apply-update.js apply
if errorlevel 1 echo Update NOT applied. Check the message.
pause
