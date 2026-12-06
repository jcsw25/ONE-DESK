$ErrorActionPreference='Stop'
$application=Split-Path $PSScriptRoot -Parent
$officerPort=if($env:LUNA_OFFICER_PORT){[int]$env:LUNA_OFFICER_PORT}else{3041}
if(Get-NetTCPConnection -LocalPort $officerPort -State Listen -ErrorAction SilentlyContinue){
 Write-Host "Port $officerPort is already in use. Check the existing Officer station before entering its token."
 exit 0
}
$runtime=(Get-Command node -ErrorAction Stop).Source
Start-Process -FilePath $runtime -ArgumentList 'officerHale.js' -WorkingDirectory (Join-Path $application 'nexus') -WindowStyle Hidden
Write-Host "Officer service starting on loopback port $officerPort."
