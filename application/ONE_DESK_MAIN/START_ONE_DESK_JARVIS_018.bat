@echo off
setlocal EnableExtensions
cd /d "%~dp0"
echo ================================================================
echo   ONE DESK / JARVIS - DIRECTIVE 018 STRATEGIC ENGINE PREVIEW
echo   Model-backed architecture + prompts + Genesis coding handoff
echo ================================================================
echo DEVELOPMENT PREVIEW: not fully autonomous or Windows/Hermes certified.
echo Stop other ONE DESK installations before running.
call VERIFY_JARVIS_DIRECTIVE_018.bat
if errorlevel 1 (echo The Directive 018 source checks failed. & pause & exit /b 1)
call START_ONE_DESK_V900.bat
exit /b %errorlevel%
