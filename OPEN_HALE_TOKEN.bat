@echo off
setlocal
node "%~dp0application\ONE_DESK_MAIN\scripts\hale-access.cjs"
if errorlevel 1 (
 pause
 exit /b 1
)
