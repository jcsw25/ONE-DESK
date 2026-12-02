@echo off
setlocal
cd /d "%~dp0"
call ONE_DESK_MAIN\START_JARVIS_GD04.bat
exit /b %errorlevel%
