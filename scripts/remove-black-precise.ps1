Add-Type -AssemblyName System.Drawing
$inputPath = "c:\Users\Toby\tpsis2\assets\mate-camionero-original.png"
$outputPath = "c:\Users\Toby\tpsis2\assets\mate-camionero-nobg.png"

function Test-Black($c) {
  $r = $c.R; $g = $c.G; $b = $c.B
  $max = [Math]::Max($r, [Math]::Max($g, $b))
  # Pure black or very dark
  if ($max -lt 15) { return $true }
  return $false
}

$src = [System.Drawing.Bitmap]::FromFile($inputPath)
$w = $src.Width; $h = $src.Height
$visited = New-Object 'bool[]' ($w * $h)
$queue = New-Object System.Collections.Queue

# Start from all edges
for ($x = 0; $x -lt $w; $x++) {
  foreach ($y in @(0, 1, 2, ($h - 1), ($h - 2), ($h - 3))) {
    if ($y -lt 0 -or $y -ge $h) { continue }
    $pi = $y * $w + $x
    if (-not $visited[$pi] -and (Test-Black ($src.GetPixel($x, $y)))) { 
      $visited[$pi] = $true
      [void]$queue.Enqueue(@($x, $y)) 
    }
  }
}
for ($y = 0; $y -lt $h; $y++) {
  foreach ($x in @(0, 1, 2, ($w - 1), ($w - 2), ($w - 3))) {
    if ($x -lt 0 -or $x -ge $w) { continue }
    $pi = $y * $w + $x
    if (-not $visited[$pi] -and (Test-Black ($src.GetPixel($x, $y)))) { 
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
    if (-not (Test-Black ($src.GetPixel($nx, $ny)))) { continue }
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
