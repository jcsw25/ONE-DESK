@echo off
setlocal
cd /d "%~dp0application\ONE_DESK_MAIN"
echo ONE DESK GD05 market terminal and boardroom
call START_ONE_DESK_V900.bat
exit /b %errorlevel%
