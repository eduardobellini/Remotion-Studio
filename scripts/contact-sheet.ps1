# Contact sheet of preview frames (6 per sheet), because the bundled ffmpeg has no hstack/tile.
# usage: powershell -File scripts/contact-sheet.ps1 out/previews/<name> [frame-0001.png,frame-0002.png,...]
param([string]$Dir, [string]$Only = "")
Add-Type -AssemblyName System.Drawing
$files = Get-ChildItem "$Dir\frame-*.png" | Sort-Object Name
if ($Only) { $keep = $Only.Split(","); $files = $files | Where-Object { $keep -contains $_.Name } }
Get-ChildItem "$Dir\sheet*.png" -ErrorAction SilentlyContinue | Remove-Item
$w = 300; $h = 533
for ($s = 0; $s -lt [Math]::Ceiling($files.Count / 6); $s++) {
  $bmp = New-Object System.Drawing.Bitmap (6 * $w), $h
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = 'HighQualityBicubic'
  for ($k = 0; $k -lt 6; $k++) {
    $i = $s * 6 + $k
    if ($i -ge $files.Count) { break }
    $img = [System.Drawing.Image]::FromFile($files[$i].FullName)
    $g.DrawImage($img, $k * $w, 0, $w, $h)
    $img.Dispose()
  }
  $bmp.Save("$Dir\sheet$s.png")
  $g.Dispose(); $bmp.Dispose()
}
Get-ChildItem "$Dir\sheet*.png" | ForEach-Object { $_.FullName }
