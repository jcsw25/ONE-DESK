# OD-DIRECTIVE-019: optional OWNER-RUN local background startup.
# Registers the existing ONE DESK Node server at user logon. This does not
# create a cloud service or give JARVIS any additional trading/model authority.
param([switch]$StartNow)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$server = Join-Path $root 'nexus\server.js'
$node = (Get-Command node.exe -ErrorAction Stop).Source
$major = [int]((& $node -p 'process.versions.node.split(".")[0]').Trim())
if ($major -lt 22) { throw 'Node 22+ is required.' }
if (!(Test-Path $server)) { throw 'ONE DESK server.js was not found.' }
if (!(Test-Path (Join-Path $root 'nexus\node_modules\express\package.json'))) { throw 'Dependencies missing; follow the existing ONE DESK locked installation process first.' }
if (!(Test-Path (Join-Path $root '.git\HEAD'))) { throw 'Verified Git source checkout missing. Bootstrap using the existing signed release process first.' }
$name = 'ONE_DESK_JARVIS_019'
$existing = Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue
if ($existing) { throw "Task $name already exists. Review it before changing anything." }
$action = New-ScheduledTaskAction -Execute $node -Argument 'jarvisLauncherV016.js' -WorkingDirectory (Join-Path $root 'nexus')
$trigger = New-ScheduledTaskTrigger -AtLogOn -User ([System.Security.Principal.WindowsIdentity]::GetCurrent().Name)
$settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit (New-TimeSpan -Seconds 0) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -MultipleInstances IgnoreNew
$principal = New-ScheduledTaskPrincipal -UserId ([System.Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Description 'ONE DESK local server, JARVIS read-only scheduler, and bounded Genesis worker. Requires the Windows user session to remain active.' | Out-Null
Write-Host "Created Windows logon task: $name"
Write-Host 'The local computer must stay awake and the user must be logged on. NO PAID OR AUTONOMOUS MANDATES ARE REARMED AFTER RESTART; the owner must approve them in the UI.'
if ($StartNow) { Start-ScheduledTask -TaskName $name; Write-Host 'Startup requested; verify http://127.0.0.1:3020/api/jarvis/status' }
