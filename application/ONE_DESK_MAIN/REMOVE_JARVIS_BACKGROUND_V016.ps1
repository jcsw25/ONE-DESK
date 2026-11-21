# OD-DIRECTIVE-016: unregister only the specifically named owner-installed task.
$ErrorActionPreference = 'Stop'
$name = 'ONE_DESK_JARVIS_016'
$task = Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue
if (!$task) { Write-Host "No $name task is installed."; exit 0 }
Stop-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue
Unregister-ScheduledTask -TaskName $name -Confirm:$false
Write-Host "Removed $name. Files, research history, and trading ledgers were not changed."
