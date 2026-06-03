Add-Type -AssemblyName System.Drawing
$inputPath = "C:\Users\Toby\.cursor\projects\c-Users-Toby-tpsis2\assets\c__Users_Toby_AppData_Roaming_Cursor_User_workspaceStorage_02f42a7ded0b6fdadd071fd31a930d45_images_image-cbd8bf65-ef20-4900-bb77-33b715048b01.png"
$outputPath = "c:\Users\Toby\tpsis2\assets\mate-camionero-nobg.png"

function Test-Checkerboard($c) {
  $r = $c.R; $g = $c.G; $b = $c.B
  # White squares (around 255,255,255)
  if ($r -gt 248 -and $g -gt 248 -and $b -gt 248) { return $true }
  # Light gray squares (around 204,204,204 or similar)
  if ($r -gt 195 -and $r -lt 215 -and $g -gt 195 -and $g -lt 215 -and $b -gt 195 -and $b -lt 215) { return $true }
  # Another common gray (around 192,192,192)
  if ($r -gt 185 -and $r -lt 200 -and $g -gt 185 -and $g -lt 200 -and $b -gt 185 -and $b -lt 200) { return $true }
  return $false
}

$src = [System.Drawing.Bitmap]::FromFile($inputPath)
$w = $src.Width; $h = $src.Height
$visited = New-Object 'bool[]' ($w * $h)
$queue = New-Object System.Collections.Queue

# Start flood fill from edges
for ($x = 0; $x -lt $w; $x++) {
  foreach ($y in @(0, ($h - 1))) {
    $pi = $y * $w + $x
    if (-not $visited[$pi] -and (Test-Checkerboard ($src.GetPixel($x, $y)))) { 
      $visited[$pi] = $true
      [void]$queue.Enqueue(@($x, $y)) 
    }
  }
}
for ($y = 0; $y -lt $h; $y++) {
  foreach ($x in @(0, ($w - 1))) {
    $pi = $y * $w + $x
    if (-not $visited[$pi] -and (Test-Checkerboard ($src.GetPixel($x, $y)))) { 
      $visited[$pi] = $true
      [void]$queue.Enqueue(@($x, $y)) 
    }
  }
}

# Flood fill
while ($queue.Count -gt 0) {
  $p = $queue.Dequeue(); $x = $p[0]; $y = $p[1]
  foreach ($n in @(@($x-1,$y), @($x+1,$y), @($x,$y-1), @($x,$y+1))) {
    $nx = $n[0]; $ny = $n[1]
    if ($nx -lt 0 -or $ny -lt 0 -or $nx -ge $w -or $ny -ge $h) { continue }
    $pi = $ny * $w + $nx
    if ($visited[$pi]) { continue }
    if (-not (Test-Checkerboard ($src.GetPixel($nx, $ny)))) { continue }
    $visited[$pi] = $true
    [void]$queue.Enqueue(@($nx, $ny))
  }
}

$out = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
for ($y = 0; $y -lt $h; $y++) {
  for ($x = 0; $x -lt $w; $x++) {
    $pi = $y * $w + $x
    $c = $src.GetPixel($x, $y)
    if ($visited[$pi]) {
      $out.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
    } else { 
      $out.SetPixel($x, $y, $c) 
    }
  }
}

$out.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
$src.Dispose(); $out.Dispose()
Write-Output "OK: $outputPath"
