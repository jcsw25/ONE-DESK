@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0"
title ONE DESK v9.0.0 - PROJECT GENESIS / PAPER ONLY
color 0B
cls
echo ===============================================================
echo            ONE DESK 9.0.0 — PROJECT GENESIS · AUTONOMOUS ENGINEERING
echo       Institutional Research + Fictional Paper Trading
echo ===============================================================
echo No real exchange orders. Do not run two installations at once.
echo.
where node >nul 2>nul || goto NO_NODE
where npm >nul 2>nul || goto NO_NODE
for /f %%v in ('node -p "Number(process.versions.node.split('.')[0]) >= 22 ? 'OK' : 'OLD'"') do set NODE_OK=%%v
if not "%NODE_OK%"=="OK" goto NO_NODE
where git >nul 2>nul
if errorlevel 1 (
 echo Git for Windows is not available. ONE DESK can run, but code evolution worktrees will be disabled.
) else (
 if not exist ".git\HEAD" (
   echo Verified release has no Git checkpoint yet. Initialising from source manifest...
   node scripts\bootstrap-evolution-git.js
   if errorlevel 1 echo WARNING: Evolution worker has no source checkpoint. Other app services may still run.
 )
)
if not exist "nexus\node_modules\express\package.json" (
 echo Node dependencies are absent. Installation is optional and requires internet.
 echo Only dependencies in nexus\package-lock.json are eligible for npm ci.
 choice /M "Authorise npm ci from the pinned application lockfile now"
 if errorlevel 2 goto NO_DEPS
 pushd "nexus"
 call npm ci --no-audit --no-fund
 if errorlevel 1 (popd & goto NO_DEPS)
 popd
)
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 3020 -State Listen -ErrorAction SilentlyContinue) { exit 3 }"
if errorlevel 3 goto PORT_BUSY
if not exist "logs" mkdir "logs"
set PORT=3020
set MOCK=0
set LUNA_DESK_OFFLINE=0
set SOLAR_PUBLIC_QUOTES=1
set LUNA_HERMES_PROBE=1
set LUNA_HERMES_AUTO_ATTACH=1
set LUNA_DESK_LAUNCH=live
set LUNA_SUPERVISED_RESEARCH=0
set LUNA_DESK_NO_REAL_TRADING=1
echo.
echo Opening http://127.0.0.1:3020/one-desk.html
echo Hermes development model requests and paper trading require separate Owner consent.
echo Project Genesis source changes stay in isolated worktrees; NO automatic production deployment.
echo Keep this console running. Ctrl+C stops the local application.
echo.
start "" /B powershell -NoProfile -Command "$u='http://127.0.0.1:3020/one-desk.html';1..15|ForEach-Object{Start-Sleep -Seconds 1;try{$r=Invoke-WebRequest $u -UseBasicParsing -TimeoutSec 1;if($r.StatusCode -eq 200){Start-Process $u;break}}catch{}}"
pushd "nexus"
powershell -NoProfile -Command "& node server.js 2>&1 | Tee-Object -FilePath ('..\logs\one-desk-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'.log'); exit $LASTEXITCODE"
set APP_RESULT=%errorlevel%
popd
echo.
echo Application stopped with code %APP_RESULT%. Review logs if unexpected.
pause
exit /b %APP_RESULT%
:NO_NODE
echo Node.js 22+ and npm are required. Nothing was installed or modified.
pause
exit /b 1
:NO_DEPS
echo Locked dependency install was not completed. Application not started.
pause
exit /b 1
:PORT_BUSY
echo Port 3020 is occupied, possibly by an older ONE DESK release.
echo Close the old application first. Do not run both versions concurrently.
pause
exit /b 1
