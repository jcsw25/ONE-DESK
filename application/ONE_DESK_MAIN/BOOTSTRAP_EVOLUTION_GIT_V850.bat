@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title ONE DESK v8.5 - Git-based Evolution Checkpoint
where git >nul 2>nul || (echo Git for Windows is required for autonomous source-edit experiments. & pause & exit /b 1)
where node >nul 2>nul || (echo Node.js 22 or later is required. & pause & exit /b 1)
node scripts\bootstrap-evolution-git.js
if errorlevel 1 (echo STOP: source checkpoint failed. No autonomous edits allowed. & pause & exit /b 1)
echo Source is checkpointed. Changes remain in isolated worktrees.
pause
