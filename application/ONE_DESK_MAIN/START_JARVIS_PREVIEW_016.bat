@echo off
setlocal
cd /d "%~dp0"
echo JARVIS DIRECTIVE 016 - DEVELOPMENT PREVIEW ONLY
echo Not a stable release; full autonomy and Windows/Hermes validation are pending.
call VERIFY_JARVIS_PREVIEW_016.bat
if errorlevel 1 (echo Integrity verification failed. & exit /b 1)
call START_ONE_DESK_V900.bat
