@echo off
setlocal EnableExtensions
cd /d "%~dp0"
echo LUNA DESK v4.2 - READ ONLY WINDOWS CHECK
echo This check makes no paid model calls or trades.
powershell -NoProfile -Command "$base='http://127.0.0.1:3020'; foreach($page in @('/mission-control.html','/messaging.html','/community.html','/profile.html?agent=Rachel')) { try { $r=Invoke-WebRequest -UseBasicParsing -Uri ($base+$page) -TimeoutSec 8; Write-Host ('HTTP '+$r.StatusCode+' '+$page) } catch { Write-Host ('FAIL '+$page+' '+$_.Exception.Message); exit 1 } }; try { $state=Invoke-RestMethod -Uri ($base+'/api/community') -TimeoutSec 8; if($state.agents.Count -ne 28){throw 'Unexpected public roster count'}; if($null -eq $state.profiles){throw 'Profiles API missing'}; if($state.agents.name -contains 'Hale'){throw 'Hale wrongly exposed'}; Write-Host 'PASS: public roster / profiles / Hale exclusion' } catch { Write-Host ('FAIL: '+$_.Exception.Message); exit 1 }; Write-Host 'NOTE: No agent inference was submitted. Check an actual Rachel reply manually.'"
if errorlevel 1 (echo WINDOWS CHECK FAILED & pause & exit /b 1)
echo PASS: read-only routes. Send an actual message via Messenger to qualify Hermes.
pause
exit /b 0
