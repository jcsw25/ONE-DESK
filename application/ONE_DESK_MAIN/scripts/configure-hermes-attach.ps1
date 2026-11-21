# Windows PowerShell 5.1+
# One-time, Owner-approved local Hermes gateway configuration.
# Secrets (including single-use gateway tickets) remain in this process only and are never persisted.
$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$target = Join-Path $project '.local\hermes-attach.json'
Write-Host 'LUNA DESK - ONE-TIME HERMES ATTACH SETUP (v5.6)' -ForegroundColor Cyan
Write-Host 'Use an already-running Hermes gateway. This setup does not start, update or recover Hermes.'
Write-Host 'It saves only the approved executable path and read-only attach command arguments.'

# First look up the SAME Hermes CLI the Owner has already verified in PowerShell.
# The gateway Python process may belong to a different packaged installation.
$candidates = New-Object System.Collections.ArrayList
try {
  $cmd = Get-Command hermes -CommandType Application -ErrorAction Stop | Select-Object -First 1
  if ($cmd -and $cmd.Source -and (Test-Path -LiteralPath $cmd.Source -PathType Leaf)) {
    [void]$candidates.Add(@{ label='Working Hermes command (recommended)'; exe=[string]$cmd.Source; args=@('gateway','attach','--json') })
  }
} catch { }

# Legacy Python candidate is offered only as a fallback. Do not assume it
# is the same profile as the shell's working Hermes command.
try {
  $pythonProcesses = @(Get-CimInstance Win32_Process | Where-Object {
    $_.CommandLine -match 'hermes_cli\.main' -and $_.CommandLine -match 'gateway\s+run' -and $_.ExecutablePath
  } | Select-Object -ExpandProperty ExecutablePath -Unique)
  foreach ($python in $pythonProcesses) {
    if ($python -and (Test-Path -LiteralPath $python -PathType Leaf) -and
        -not @($candidates | ForEach-Object {$_.exe}).Contains([string]$python)) {
      [void]$candidates.Add(@{label='Gateway process Python (fallback)';exe=[string]$python;args=@('-m','hermes_cli.main','--profile','default','gateway','attach','--json')})
    }
  }
} catch { }

if ($candidates.Count -eq 0) {
  Write-Host 'No suitable Hermes command was found. Verify `hermes --version` and gateway readiness in PowerShell.' -ForegroundColor Yellow
  exit 1
}
Write-Host 'Available local executables:' -ForegroundColor Cyan
for ($i=0; $i -lt $candidates.Count; $i++) {
  Write-Host (' [{0}] {1}: {2}' -f ($i+1), $candidates[$i].label, $candidates[$i].exe)
}
$choice = Read-Host 'Enter candidate number (or Enter to cancel)'
if ($choice -notmatch '^\d+$' -or [int]$choice -lt 1 -or [int]$choice -gt $candidates.Count) {
  Write-Host 'Cancelled. Configuration unchanged.'; exit 1
}
$selected = $candidates[[int]$choice-1]
$exe=[string]$selected.exe
$argsList=[string[]]$selected.args
Write-Host 'Confirm this is your trusted Hermes installation:' -ForegroundColor Yellow
Write-Host $exe
if ((Read-Host 'Type YES after verifying the executable origin') -cne 'YES') {
  Write-Host 'Cancelled. Configuration unchanged.'; exit 1
}
if (!(Test-Path -LiteralPath $exe -PathType Leaf)) {
  Write-Host 'Executable not found. Configuration unchanged.' -ForegroundColor Red; exit 1
}

# No --start or --recover. Fresh tickets are generated on each later Node attach;
# never save a ticket, URL, port, or complete raw CLI output.
$stage='execute'
$process = $null
$raw = $null
$info = $null
try {
  # Windows PowerShell 5.1 treats some native stderr warnings as terminating
  # errors with ErrorActionPreference=Stop. Hermes may write an npm out-of-sync
  # WARNING to stderr even while attach exits 0 with valid JSON on stdout.
  # Redirect into managed memory, never to a temporary file, and do not display
  # either stream: stdout contains a short-lived authentication ticket.
  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = $exe
  $psi.Arguments = ($argsList -join ' ')
  $psi.UseShellExecute = $false
  $psi.CreateNoWindow = $true
  $psi.RedirectStandardOutput = $true
  $psi.RedirectStandardError = $true
  $process = New-Object System.Diagnostics.Process
  $process.StartInfo = $psi
  if (-not $process.Start()) { throw 'CLI could not launch' }
  $stdoutTask = $process.StandardOutput.ReadToEndAsync()
  $stderrTask = $process.StandardError.ReadToEndAsync()
  if (-not $process.WaitForExit(20000)) {
    try { $process.Kill() } catch { }
    throw 'CLI attach timed out'
  }
  $raw = $stdoutTask.GetAwaiter().GetResult().Trim()
  $null = $stderrTask.GetAwaiter().GetResult() # warning text is never logged
  if ($process.ExitCode -ne 0) { throw 'CLI returned nonzero status' }
  if ([string]::IsNullOrWhiteSpace($raw) -or $raw.Length -gt 65536) { throw 'Invalid CLI output length' }
  $stage='json'
  $info = $raw | ConvertFrom-Json
  $raw=$null
  $stage='gateway_state'
  if ($info.state -ne 'ready') { throw 'Gateway not ready' }
  $stage='endpoint'
  $endpoint = New-Object System.Uri ([string]$info.url)
  if ($endpoint.Scheme -ne 'ws' -or @('localhost','127.0.0.1','::1','[::1]') -notcontains $endpoint.Host -or
      $endpoint.AbsolutePath -ne '/api/ws' -or $endpoint.IsDefaultPort -or $endpoint.Port -lt 1 -or
      $endpoint.UserInfo -or $endpoint.Query -or $endpoint.Fragment) { throw 'Untrusted endpoint' }
  $stage='authentication'
  $protocols = @($info.protocols)
  if ($protocols.Count -ne 2 -or $protocols[0] -cne 'hermes-gateway-v1' -or
      $protocols[1] -cnotmatch '^hermes-gateway-ticket\.[A-Za-z0-9_-]+$') { throw 'Invalid ticket protocols' }
  $info=$null
  $protocols=$null
} catch {
  # Only display allowlisted stages; never expose raw command output, URLs,
  # exception text, tokens or private Hermes profile data.
  Write-Host ("Hermes attach validation failed at stage: {0}. No configuration saved." -f $stage) -ForegroundColor Red
  Write-Host 'Verify that the selected hermes.exe is the SAME command that returns state=ready with `hermes gateway attach --json`.'
  exit 1
} finally {
  $raw=$null
  $info=$null
  if ($process) { $process.Dispose() }
}
$cfg = @{format='luna-hermes-attach-config-v1';exe=$exe;args=$argsList}
New-Item -ItemType Directory -Force -Path (Split-Path $target) | Out-Null
[System.IO.File]::WriteAllText($target, ($cfg | ConvertTo-Json -Depth 4), (New-Object System.Text.UTF8Encoding($false)))
Write-Host 'SUCCESS: verified local Hermes attach command saved. No ticket, port or API key was saved.' -ForegroundColor Green
Write-Host 'Restart Luna Desk using START_LUNADESK_HERMES.bat, then check System Status.'
