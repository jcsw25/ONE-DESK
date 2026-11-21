@echo off
setlocal
cd /d "%~dp0"
echo JARVIS GD03 DIRECTIVE 022 DEVELOPMENT CANDIDATE
echo Full implementation report is in ONE_DESK_MAIN.
call ONE_DESK_MAIN\START_JARVIS_GD03.bat
exit /b %errorlevel%
