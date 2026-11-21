@echo off
setlocal EnableExtensions
cd /d "%~dp0"
rem ONE DESK v8.0 canonical local Windows launcher. Original Hermes launcher preserved.
call "%~dp0START_ONE_DESK_V800.bat"
exit /b %errorlevel%
