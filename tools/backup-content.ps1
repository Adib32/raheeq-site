# Zips the book text (content/, which git leaves out) into a dated file outside the project:
#   powershell -File tools/backup-content.ps1                 -> D:\raheeq-backups\content-YYYY-MM-DD.zip
#   powershell -File tools/backup-content.ps1 -To E:\backup   -> another folder, e.g. a USB stick
# Copy the zip to a second place too (a USB stick or your own cloud drive): this laptop is the only other copy.
param([string]$To = "D:\raheeq-backups")
$src = Join-Path (Resolve-Path "$PSScriptRoot\..").Path "content"
New-Item -ItemType Directory -Force $To | Out-Null
$zip = Join-Path $To ("content-{0}.zip" -f (Get-Date -Format "yyyy-MM-dd"))
Compress-Archive -Path "$src\*" -DestinationPath $zip -Force
$files = (Get-ChildItem $src -Recurse -File).Count
"{0}  ({1} files, {2:N1} MB)" -f $zip, $files, ((Get-Item $zip).Length / 1MB)
