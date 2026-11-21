@echo off
setlocal EnableExtensions
cd /d "%~dp0"
call "%~dp0START_LUNADESK_HERMES.bat"
exit /b %errorlevel%
