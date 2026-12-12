$scad = "C:\Users\Admin\.gemini\antigravity\scratch\openscad_portable\openscad-2021.01\openscad.exe"
$base = "C:\Users\Admin\.gemini\antigravity\scratch\nigeria-aquaculture-hardware"
$shotDir = "$base\deck_shots"
New-Item -ItemType Directory -Force -Path $shotDir | Out-Null

# 1. Export all 4 pure-plastic print-ready STLs
$parts = @(
  @{ name = "chassis";  out = "$base\cad\pebble_chassis.stl" },
  @{ name = "shell";    out = "$base\cad\pebble_shell.stl" },
  @{ name = "pod_base"; out = "$base\cad\sensor_pod_base.stl" },
  @{ name = "pod_cap";  out = "$base\cad\sensor_pod_cap.stl" }
)
foreach ($p in $parts) {
  $tmp = "$base\cad\_exp_$($p.name).scad"
  $src = "include <enclosure.scad>;`nEXPORT_PART = `"$($p.name)`";`nSHOW_ELECTRONICS = false;`nSHOW_HARDWARE = false;`nSHOW_WIRES = false;`nGHOST_SHELL = false;`n"
  Set-Content -Path $tmp -Value $src -Encoding ASCII
  Write-Host "Exporting STL: $($p.name)..."
  Start-Process -FilePath $scad -ArgumentList "-o `"$($p.out)`" `"$tmp`"" -Wait -NoNewWindow
  Remove-Item $tmp -ErrorAction SilentlyContinue
}

# 2. Render 6 crisp OpenSCAD screenshots
$shots = @(
  @{ id = "01"; out = "$shotDir\01_opaque_hero.png";   extra = "GHOST_SHELL=false; SHOW_WIRES=false;"; cam = "140,80,45,62,0,34,470" },
  @{ id = "02"; out = "$shotDir\02_xray_inside.png";   extra = "GHOST_SHELL=true; SHOW_WIRES=true;";   cam = "130,80,45,60,0,32,460" },
  @{ id = "03"; out = "$shotDir\03_open_chassis.png";  extra = "SHOW_SHELL=false; SHOW_WIRES=true;";   cam = "92,80,35,38,0,18,340" },
  @{ id = "04"; out = "$shotDir\04_bottom_ports.png";  extra = "GHOST_SHELL=false; SHOW_WIRES=false;"; cam = "95,25,20,108,0,15,280" },
  @{ id = "05"; out = "$shotDir\05_pod_assembled.png"; extra = "GHOST_SHELL=true; SHOW_WIRES=false;";  cam = "238,94,45,68,0,28,175" },
  @{ id = "06"; out = "$shotDir\06_print_layout.png";  extra = "SHOW_ASSEMBLED=false; GHOST_SHELL=false; SHOW_ELECTRONICS=false; SHOW_HARDWARE=false; SHOW_WIRES=false;"; cam = "118,150,20,52,0,25,460" }
)
foreach ($s in $shots) {
  $tmp = "$base\cad\_shot_$($s.id).scad"
  $src = "include <enclosure.scad>;`n$($s.extra)`n"
  Set-Content -Path $tmp -Value $src -Encoding ASCII
  Write-Host "Rendering shot: $($s.out)..."
  Start-Process -FilePath $scad -ArgumentList "-o `"$($s.out)`" --imgsize=1600,1000 --colorscheme=`"Tomorrow Night`" --projection=p --camera=$($s.cam) `"$tmp`"" -Wait -NoNewWindow
  Remove-Item $tmp -ErrorAction SilentlyContinue
}

Write-Host "=== FINAL OUTPUT ==="
Get-ChildItem "$base\cad\pebble_*.stl","$base\cad\sensor_*.stl","$shotDir\*.png" -ErrorAction SilentlyContinue | Select-Object Name,Length | Format-Table -AutoSize
