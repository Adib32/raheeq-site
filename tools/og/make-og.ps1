# Renders og.html to public/og.jpg (1200x630, the link preview on WhatsApp, Telegram, X…)
# with the local Chrome. Run from the project folder:
#   powershell -File tools/og/make-og.ps1
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$html = ([uri](Resolve-Path "$PSScriptRoot\og.html").Path).AbsoluteUri
$png = Join-Path $env:TEMP "raheeq-og.png"
$out = Join-Path (Resolve-Path "$PSScriptRoot\..\..\public").Path "og.jpg"
# A throwaway profile, so this never touches the Chrome window you have open.
$profileDir = Join-Path $env:TEMP "raheeq-og-chrome"
& $chrome --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --virtual-time-budget=8000 `
  --user-data-dir="$profileDir" --no-first-run --window-size=1200,630 --screenshot="$png" $html 2>$null | Out-Null

# JPEG at quality 88 is ~70 KB; WhatsApp skips preview images much over 300 KB.
Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile($png)
$jpeg = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
$params = New-Object System.Drawing.Imaging.EncoderParameters 1
$params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]88)
$img.Save($out, $jpeg, $params)
$img.Dispose()
Remove-Item $png
Get-Item $out | Select-Object Name, Length
