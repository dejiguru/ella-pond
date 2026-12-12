# Copy the ELLA Pond film to a USB-connected Android phone (MTP) via the Windows Shell.
param(
  [string]$Source = 'C:\Users\Admin\.gemini\antigravity\scratch\nigeria-aquaculture-hardware\website\assets\ella-pond-showcase.mp4',
  [string]$DeviceName = 'ONEPLUS A6013',
  [string]$StorageName = 'Internal shared storage',
  [string]$FileName = 'ELLA-Pond-Showcase.mp4'
)
$ErrorActionPreference = 'Stop'
$tmp = Join-Path $env:TEMP 'opencode'
New-Item -ItemType Directory -Force -Path $tmp | Out-Null
$local = Join-Path $tmp $FileName
Copy-Item $Source $local -Force
Write-Host "source ready: $((Get-Item $local).Length) bytes"

$sh = New-Object -ComObject Shell.Application
function Get-Root {
  $pc = $sh.NameSpace(17)
  $dev = $pc.Items() | Where-Object { $_.Name -eq $DeviceName } | Select-Object -First 1
  if (-not $dev) { return $null }
  $st = $dev.GetFolder.Items() | Where-Object { $_.Name -eq $StorageName } | Select-Object -First 1
  if (-not $st) { return $null }
  return $st.GetFolder
}
$root = Get-Root
if (-not $root) { Write-Host 'DEVICE OR STORAGE NOT FOUND'; exit 1 }

foreach ($folderName in @('Movies','Download','DCIM')) {
  $root = Get-Root
  if (-not $root) { Write-Host 'device disappeared'; exit 1 }
  $item = $root.Items() | Where-Object { $_.Name -eq $folderName } | Select-Object -First 1
  if (-not $item) { Write-Host "${folderName}: not present"; continue }
  $folder = $item.GetFolder
  $existing = $folder.Items() | Where-Object { $_.Name -eq $FileName } | Select-Object -First 1
  if ($existing) { Write-Host "${folderName}: already has $FileName ($($existing.Size) bytes)"; continue }
  Write-Host "${folderName}: copying ..."
  $folder.CopyHere($local, 20)
  $ok = $false
  for ($i = 0; $i -lt 60; $i++) {
    Start-Sleep -Seconds 2
    $root = Get-Root
    if (-not $root) { break }
    $it = $root.Items() | Where-Object { $_.Name -eq $folderName } | Select-Object -First 1
    if ($it) {
      $p = $it.GetFolder.Items() | Where-Object { $_.Name -eq $FileName } | Select-Object -First 1
      if ($p) { Write-Host "${folderName}: COPIED ($($p.Size) bytes)"; $ok = $true; break }
    }
  }
  if (-not $ok) { Write-Host "${folderName}: not verified" }
}
Write-Host 'PHONE COPY DONE'
