@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0"
title ONE DESK v9.0.0 - PROJECT GENESIS / PAPER ONLY
color 0B
set "OD_LIVING_RELEASE="
set "OD_START_PATH=/one-desk.html"
if /i "%~1"=="GD11" set "OD_LIVING_RELEASE=GD11"
if /i "%~1"=="GD11.1" (
 set "OD_LIVING_RELEASE=GD11.1"
 set "OD_START_PATH=/one-desk.html#world"
)
if /i "%~1"=="GD11.2" (
 set "OD_LIVING_RELEASE=GD11.2"
 set "OD_START_PATH=/one-desk.html#world"
)
if /i "%~1"=="GD12" (
 set "OD_LIVING_RELEASE=GD12"
 set "OD_START_PATH=/one-desk.html#world"
)
if /i "%~1"=="GD14" (
 set "OD_LIVING_RELEASE=GD14"
 set "OD_START_PATH=/one-desk.html#world"
)
if /i "%~1"=="GD13" (
 set "OD_LIVING_RELEASE=GD13"
 set "OD_START_PATH=/one-desk.html#world"
)
cls
echo ===============================================================
if defined OD_LIVING_RELEASE (
 title ONE DESK %OD_LIVING_RELEASE% - Living World
 echo            ONE DESK %OD_LIVING_RELEASE% - LIVING WORLD
) else (
 echo            ONE DESK 9.0.0 - PROJECT GENESIS
)
echo       Institutional Research + Fictional Paper Trading
echo ===============================================================
echo No real exchange orders. Do not run two installations at once.
echo.
where node >nul 2>nul || goto NO_NODE
where npm >nul 2>nul || goto NO_NODE
for /f %%v in ('node -p "Number(process.versions.node.split('.')[0]) >= 22 ? 'OK' : 'OLD'"') do set NODE_OK=%%v
if not "%NODE_OK%"=="OK" goto NO_NODE
set "PORT=3020"
if defined ONE_DESK_PORT (
 set "PORT="
 for /f %%P in ('powershell -NoProfile -Command "$p=0; if ([int]::TryParse($env:ONE_DESK_PORT,[ref]$p) -and $p -ge 1 -and $p -le 65535) { $p }"') do set "PORT=%%P"
 if not defined PORT goto INVALID_PORT
)
powershell -NoProfile -Command "if ([Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners().Port -contains [int]$env:PORT) { exit 3 }"
if errorlevel 3 goto PORT_BUSY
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
if not exist "logs" mkdir "logs"
set MOCK=0
set LUNA_DESK_OFFLINE=0
set SOLAR_PUBLIC_QUOTES=1
set LUNA_HERMES_PROBE=1
set LUNA_HERMES_AUTO_ATTACH=1
set LUNA_DESK_LAUNCH=live
set LUNA_SUPERVISED_RESEARCH=0
set LUNA_DESK_NO_REAL_TRADING=1
echo.
if defined OD_LIVING_RELEASE (
 node scripts\hale-launch.cjs
 if errorlevel 1 echo To reconnect Officer Hale, use START_OFFICER_HALE.bat from this installation.
)
echo Opening http://127.0.0.1:%PORT%%OD_START_PATH%
echo Hermes development model requests and paper trading require separate Owner consent.
echo Project Genesis source changes stay in isolated worktrees; NO automatic production deployment.
echo Keep this console running. Ctrl+C stops the local application.
echo.
if not "%ONE_DESK_OPEN_BROWSER%"=="0" start "" /B powershell -NoProfile -Command "$u='http://127.0.0.1:'+$env:PORT+$env:OD_START_PATH;1..15|ForEach-Object{Start-Sleep -Seconds 1;try{$r=Invoke-WebRequest $u -UseBasicParsing -TimeoutSec 1;if($r.StatusCode -eq 200){Start-Process $u;break}}catch{}}"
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
:INVALID_PORT
echo ONE_DESK_PORT must be a number from 1 to 65535.
exit /b 1
:PORT_BUSY
echo Port %PORT% is occupied, possibly by an older ONE DESK release.
echo Close the old application first. Do not run both versions concurrently.
pause
exit /b 1
