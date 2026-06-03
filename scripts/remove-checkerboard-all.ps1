Add-Type -AssemblyName System.Drawing
$inputPath = "C:\Users\Toby\.cursor\projects\c-Users-Toby-tpsis2\assets\c__Users_Toby_AppData_Roaming_Cursor_User_workspaceStorage_02f42a7ded0b6fdadd071fd31a930d45_images_image-cbd8bf65-ef20-4900-bb77-33b715048b01.png"
$outputPath = "c:\Users\Toby\tpsis2\assets\mate-camionero-nobg.png"

function Test-Checkerboard($c) {
  $r = $c.R; $g = $c.G; $b = $c.B
  
  # Check if all RGB values are similar (gray tones)
  $max = [Math]::Max($r, [Math]::Max($g, $b))
  $min = [Math]::Min($r, [Math]::Min($g, $b))
  $diff = $max - $min
  
  # If it's a gray tone (R, G, B are similar)
  if ($diff -lt 10) {
    # White squares (around 255)
    if ($r -gt 245) { return $true }
    # Light gray squares (around 200-210)
    if ($r -gt 195 -and $r -lt 215) { return $true }
    # Another gray (around 190)
    if ($r -gt 185 -and $r -lt 198) { return $true }
  }
  return $false
}

$src = [System.Drawing.Bitmap]::FromFile($inputPath)
$w = $src.Width; $h = $src.Height

$out = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

for ($y = 0; $y -lt $h; $y++) {
  for ($x = 0; $x -lt $w; $x++) {
    $c = $src.GetPixel($x, $y)
    if (Test-Checkerboard $c) {
      $out.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
    } else { 
      $out.SetPixel($x, $y, $c) 
    }
  }
}

$out.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
$src.Dispose(); $out.Dispose()
Write-Output "OK: $outputPath"
