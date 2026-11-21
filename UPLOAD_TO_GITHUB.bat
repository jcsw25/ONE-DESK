@echo off
setlocal
cd /d "%~dp0"
echo ONE DESK GD03 - PRIVATE GITHUB UPLOAD
echo Please review SECURITY.md before publishing.
where git >nul 2>&1
if errorlevel 1 (echo Git for Windows is not installed or not on PATH.& pause & exit /b 1)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\github-upload.ps1"
if errorlevel 1 (echo Upload not completed. Review the error above.& pause & exit /b 1)
echo Upload command finished. Verify PRIVATE visibility on GitHub.
pause
