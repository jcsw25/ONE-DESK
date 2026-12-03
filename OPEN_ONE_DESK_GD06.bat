@echo off
setlocal
cd /d "%~dp0application\ONE_DESK_MAIN"
echo ONE DESK GD06 connected research
call START_ONE_DESK_V900.bat
exit /b %errorlevel%
