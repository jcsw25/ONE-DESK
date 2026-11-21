param([string]$Source)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Write-Host 'LUNA DESK v6.9 - VERIFIED SOURCE-OF-RECORD IMPORT' -ForegroundColor Cyan
Write-Host 'Close all Luna Desk server windows before importing; no old data is overwritten.'
try {
  if (Get-NetTCPConnection -LocalPort 3020 -State Listen -ErrorAction SilentlyContinue) {
    Write-Host 'ERROR: Luna Desk on port 3020 is still running. Stop it and rerun this import.' -ForegroundColor Red
    exit 2
  }
  if (-not $Source) {
    Add-Type -AssemblyName System.Windows.Forms
    $dialog = New-Object System.Windows.Forms.FolderBrowserDialog
    $dialog.Description = 'Select the OLD LunaDesk_MAIN folder with your prior meeting / paper history'
    $dialog.ShowNewFolderButton = $false
    if ($dialog.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) { Write-Host 'Cancelled: nothing imported.'; exit 0 }
    $Source = $dialog.SelectedPath
  }
  & node "$root\scripts\import-grey-history-v69.js" "$Source"
  exit $LASTEXITCODE
} catch { Write-Host "Import blocked: $($_.Exception.Message)" -ForegroundColor Red; exit 2 }
