@echo off
setlocal EnableExtensions
cd /d "%~dp0"
echo ================================================================
echo   ONE DESK - JARVIS MINI 017 DEVELOPMENT PREVIEW
echo   Agent Messenger restored ^| Existing Hourly Room enhanced
echo ================================================================
echo Do not run two ONE DESK installations at the same time.
call VERIFY_ONE_DESK_MINI_017.bat
if errorlevel 1 (echo Verification failed. No application started. & pause & exit /b 1)
call START_JARVIS_PREVIEW_016.bat
exit /b %errorlevel%
