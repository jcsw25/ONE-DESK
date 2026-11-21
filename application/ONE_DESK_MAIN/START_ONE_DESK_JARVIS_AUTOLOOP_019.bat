@echo off
setlocal EnableExtensions
cd /d "%~dp0"
echo ===============================================================
echo ONE DESK - JARVIS DIRECTIVE 019: AUTONOMOUS BACKED-UP DEVELOPMENT
echo ===============================================================
echo This development preview cannot automatically merge or deploy code.
echo Keep other ONE DESK servers OFF. Model requests require bounded consent.
echo.
call VERIFY_JARVIS_AUTOLOOP_019.bat
if errorlevel 1 (echo Source and baseline integrity validation failed. & pause & exit /b 1)
call START_ONE_DESK_V900.bat
exit /b %errorlevel%
