# Zeichnet die App-Symbole (Variante A: rotes Markenzeichen auf Grafit) nach public\
# Aufruf: powershell -ExecutionPolicy Bypass -File scripts\app-symbole.ps1
# Entwurf: design\icon.html. Maßstab 100 x 100, wie im SVG des Entwurfs.
Add-Type -AssemblyName System.Drawing
$public = Join-Path (Split-Path $PSScriptRoot -Parent) 'public'
function Get-Color($hex) { [Drawing.ColorTranslator]::FromHtml($hex) }

foreach ($icon in @(@('apple-touch-icon.png', 180), @('icon-192.png', 192), @('icon-512.png', 512))) {
  $size = $icon[1]
  $bmp = New-Object Drawing.Bitmap $size, $size
  $g = [Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.PixelOffsetMode = 'HighQuality'
  $g.ScaleTransform($size / 100.0, $size / 100.0)

  # Grund: Grafit, oben heller (wie die Spielkachel der App)
  $g.Clear((Get-Color '#17191d'))
  $glow = New-Object Drawing.Drawing2D.GraphicsPath
  $glow.AddEllipse(-70, -130, 240, 240)
  $brush = New-Object Drawing.Drawing2D.PathGradientBrush $glow
  $blend = New-Object Drawing.Drawing2D.ColorBlend 3
  $blend.Colors = @((Get-Color '#17191d'), (Get-Color '#17191d'), (Get-Color '#3a3f47'))
  $blend.Positions = @(0.0, 0.4, 1.0)
  $brush.InterpolationColors = $blend
  $g.FillPath($brush, $glow)

  # Rotes Markenzeichen mit weißem Fünfeck
  $g.FillEllipse((New-Object Drawing.SolidBrush (Get-Color '#e3062c')), 21, 21, 58, 58)
  $points = [Drawing.PointF[]]@(
    (New-Object Drawing.PointF 50, 33.5),
    (New-Object Drawing.PointF 65.7, 44.9),
    (New-Object Drawing.PointF 59.7, 63.4),
    (New-Object Drawing.PointF 40.3, 63.4),
    (New-Object Drawing.PointF 34.3, 44.9)
  )
  $g.FillPolygon((New-Object Drawing.SolidBrush (Get-Color '#ffffff')), $points)

  $bmp.Save((Join-Path $public $icon[0]), [Drawing.Imaging.ImageFormat]::Png)
  $brush.Dispose(); $glow.Dispose(); $g.Dispose(); $bmp.Dispose()
}
Write-Output 'Symbole gespeichert in public\'
