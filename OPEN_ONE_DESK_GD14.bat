@echo off
setlocal
cd /d "%~dp0application\ONE_DESK_MAIN"
call START_ONE_DESK_V900.bat GD14
exit /b %errorlevel%
