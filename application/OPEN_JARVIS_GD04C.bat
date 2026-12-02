@echo off
setlocal
cd /d "%~dp0ONE_DESK_MAIN"
call START_JARVIS_GD04C.bat
exit /b %errorlevel%
