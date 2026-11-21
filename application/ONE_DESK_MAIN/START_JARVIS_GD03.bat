@echo off
setlocal
cd /d "%~dp0"
echo JARVIS GD03 DIRECTIVE 022 — DEVELOPMENT CANDIDATE
 echo Retaining existing GD02/V900 launcher, explicit mandates and paper-only controls.
call START_ONE_DESK_V900.bat
exit /b %errorlevel%
