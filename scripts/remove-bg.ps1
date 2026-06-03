Add-Type -AssemblyName System.Drawing
$inputPath = "C:\Users\crisc\Documents\dless-prototipo\assets\mate-camionero.png"
$outputPath = "C:\Users\crisc\Documents\dless-prototipo\assets\mate-camionero-transparent.png"
function Test-Background($c) {
  $r = $c.R; $g = $c.G; $b = $c.B
  $max = [Math]::Max($r, [Math]::Max($g, $b))
  $min = [Math]::Min($r, [Math]::Min($g, $b))
  $chroma = $max - $min
  if ($min -gt 235) { return $true }
  if ($min -gt 140 -and $max -gt 155 -and $chroma -lt 40) { return $true }
  return $false
}
$src = [System.Drawing.Bitmap]::FromFile($inputPath)
$w = $src.Width; $h = $src.Height
$visited = New-Object 'bool[]' ($w * $h)
$queue = New-Object System.Collections.Queue
for ($x = 0; $x -lt $w; $x++) {
  foreach ($y in @(0, ($h - 1))) {
    $pi = $y * $w + $x
    if (-not $visited[$pi] -and (Test-Background ($src.GetPixel($x, $y)))) { $visited[$pi] = $true; [void]$queue.Enqueue(@($x, $y)) }
  }
}
for ($y = 0; $y -lt $h; $y++) {
  foreach ($x in @(0, ($w - 1))) {
    $pi = $y * $w + $x
    if (-not $visited[$pi] -and (Test-Background ($src.GetPixel($x, $y)))) { $visited[$pi] = $true; [void]$queue.Enqueue(@($x, $y)) }
  }
}
while ($queue.Count -gt 0) {
  $p = $queue.Dequeue(); $x = $p[0]; $y = $p[1]
  foreach ($n in @(@($x-1,$y), @($x+1,$y), @($x,$y-1), @($x,$y+1))) {
    $nx = $n[0]; $ny = $n[1]
    if ($nx -lt 0 -or $ny -lt 0 -or $nx -ge $w -or $ny -ge $h) { continue }
    $pi = $ny * $w + $nx
    if ($visited[$pi]) { continue }
    if (-not (Test-Background ($src.GetPixel($nx, $ny)))) { continue }
    $visited[$pi] = $true; [void]$queue.Enqueue(@($nx, $ny))
  }
}
$out = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
for ($y = 0; $y -lt $h; $y++) {
  for ($x = 0; $x -lt $w; $x++) {
    $pi = $y * $w + $x
    $c = $src.GetPixel($x, $y)
    if ($visited[$pi] -or (Test-Background $c)) {
      $out.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, $c.R, $c.G, $c.B))
    } else { $out.SetPixel($x, $y, $c) }
  }
}
$out.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
$src.Dispose(); $out.Dispose()
Write-Output "OK $outputPath"