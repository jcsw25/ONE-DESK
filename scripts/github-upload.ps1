$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
Write-Host 'ONE DESK GD03 private repository upload'
Write-Host 'You must create an EMPTY PRIVATE GitHub repository first.'
$url = Read-Host 'Paste its HTTPS URL (https://github.com/OWNER/REPO.git)'
if ($url -notmatch '^https://github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+(?:\.git)?$') { throw 'Invalid GitHub HTTPS repository URL.' }
& git --version
if ($LASTEXITCODE -ne 0) { throw 'Git not installed.' }
if (-not (Test-Path '.git')) { & git init -b main; if ($LASTEXITCODE -ne 0) { throw 'git init failed.' } }
& git add -A
if ($LASTEXITCODE -ne 0) { throw 'git add failed.' }
Write-Host 'Review these staged files:'
& git status --short
Write-Warning 'Ensure the remote repository is PRIVATE and that no credentials, private data or personal account journals are staged.'
$approval = Read-Host 'Type PUSH to commit and upload the staged files'
if ($approval -cne 'PUSH') { Write-Host 'Cancelled. No commit/push attempted.'; exit 0 }
& git diff --cached --quiet
if ($LASTEXITCODE -ne 0) {
 & git commit -m 'Import ONE DESK GD03 source and complete project history'
 if ($LASTEXITCODE -ne 0) { throw 'git commit failed; configure your git user.name/email and retry.' }
}
$remote = & git remote get-url origin 2>$null
if ($LASTEXITCODE -eq 0 -and $remote -ne $url) { throw ('Existing origin differs: ' + $remote + '. Refusing to overwrite.') }
if ($LASTEXITCODE -ne 0) { & git remote add origin $url }
& git push -u origin main
if ($LASTEXITCODE -ne 0) { throw 'Push failed; check GitHub access and empty remote branch.' }
Write-Host 'Push completed. Confirm repository PRIVATE status and contents in GitHub.'
