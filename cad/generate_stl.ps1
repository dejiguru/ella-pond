$outDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Add-Type -TypeDefinition @"
using System;
using System.IO;
using System.Text;

public class StlBuilder : IDisposable {
    private FileStream fs;
    private BinaryWriter bw;
    public uint Count = 0;

    public StlBuilder(string path) {
        fs = File.Open(path, FileMode.Create, FileAccess.Write);
        bw = new BinaryWriter(fs);
        byte[] header = new byte[80];
        byte[] title = Encoding.ASCII.GetBytes("Nigeria Aquaculture Hub v1 - Binary STL");
        Array.Copy(title, header, Math.Min(title.Length, 80));
        bw.Write(header);
        bw.Write((uint)0);
    }

    public void AddTri(float ax, float ay, float az, float bx, float by, float bz, float cx, float cy, float cz) {
        float ux = bx - ax, uy = by - ay, uz = bz - az;
        float vx = cx - ax, vy = cy - ay, vz = cz - az;
        float nx = uy * vz - uz * vy;
        float ny = uz * vx - ux * vz;
        float nz = ux * vy - uy * vx;
        float len = (float)Math.Sqrt(nx*nx + ny*ny + nz*nz);
        if (len > 1e-8f) { nx /= len; ny /= len; nz /= len; }
        bw.Write(nx); bw.Write(ny); bw.Write(nz);
        bw.Write(ax); bw.Write(ay); bw.Write(az);
        bw.Write(bx); bw.Write(by); bw.Write(bz);
        bw.Write(cx); bw.Write(cy); bw.Write(cz);
        bw.Write((ushort)0);
        Count++;
    }

    public void AddBox(float x0, float y0, float z0, float dx, float dy, float dz) {
        float x1 = x0 + dx, y1 = y0 + dy, z1 = z0 + dz;
        AddTri(x0,y0,z0, x0,y1,z0, x1,y1,z0); AddTri(x0,y0,z0, x1,y1,z0, x1,y0,z0);
        AddTri(x0,y0,z1, x1,y0,z1, x1,y1,z1); AddTri(x0,y0,z1, x1,y1,z1, x0,y1,z1);
        AddTri(x0,y0,z0, x1,y0,z0, x1,y0,z1); AddTri(x0,y0,z0, x1,y0,z1, x0,y0,z1);
        AddTri(x0,y1,z0, x0,y1,z1, x1,y1,z1); AddTri(x0,y1,z0, x1,y1,z1, x1,y1,z0);
        AddTri(x0,y0,z0, x0,y0,z1, x0,y1,z1); AddTri(x0,y0,z0, x0,y1,z1, x0,y1,z0);
        AddTri(x1,y0,z0, x1,y1,z0, x1,y1,z1); AddTri(x1,y0,z0, x1,y1,z1, x1,y0,z1);
    }

    public void AddHollowCylinder(float cx, float cy, float z0, float h, float rOut, float rIn, int segs) {
        float z1 = z0 + h;
        for (int i = 0; i < segs; i++) {
            double a0 = 2.0 * Math.PI * i / segs;
            double a1 = 2.0 * Math.PI * (i + 1) / segs;
            float c0 = (float)Math.Cos(a0), s0 = (float)Math.Sin(a0);
            float c1 = (float)Math.Cos(a1), s1 = (float)Math.Sin(a1);
            float ox0 = cx + rOut*c0, oy0 = cy + rOut*s0;
            float ox1 = cx + rOut*c1, oy1 = cy + rOut*s1;
            float ix0 = cx + rIn*c0,  iy0 = cy + rIn*s0;
            float ix1 = cx + rIn*c1,  iy1 = cy + rIn*s1;
            AddTri(ox0,oy0,z0, ox1,oy1,z0, ox1,oy1,z1); AddTri(ox0,oy0,z0, ox1,oy1,z1, ox0,oy0,z1);
            AddTri(ix0,iy0,z0, ix1,iy1,z1, ix1,iy1,z0); AddTri(ix0,iy0,z0, ix0,iy0,z1, ix1,iy1,z1);
            AddTri(ix0,iy0,z1, ox0,oy0,z1, ox1,oy1,z1); AddTri(ix0,iy0,z1, ox1,oy1,z1, ix1,iy1,z1);
            AddTri(ix0,iy0,z0, ox1,oy1,z0, ox0,oy0,z0); AddTri(ix0,iy0,z0, ix1,iy1,z0, ox1,oy1,z0);
        }
    }

    public void Dispose() {
        fs.Seek(80, SeekOrigin.Begin);
        bw.Write(Count);
        bw.Close();
        fs.Close();
    }
}
"@

$W = 180; $D = 135; $H = 68; $T = 3

# 1. hub_base.stl
$base = New-Object StlBuilder (Join-Path $outDir "hub_base.stl")
$base.AddBox(0, 0, 0, $W, $D, $T)
$base.AddBox(0, 0, $T, $W, $T, ($H - $T))
$base.AddBox(0, ($D - $T), $T, $W, $T, ($H - $T))
$base.AddBox(0, $T, $T, $T, ($D - 2*$T), ($H - $T))
$base.AddBox(($W - $T), $T, $T, $T, ($D - 2*$T), ($H - $T))
foreach ($y in @(13, 104)) {
    $base.AddBox(-14, $y, 0, 14, 18, 5)
    $base.AddBox($W, $y, 0, 14, 18, 5)
}
foreach ($x in @(9, ($W - 9))) {
    foreach ($y in @(9, ($D - 9))) {
        $base.AddHollowCylinder($x, $y, $T, ($H - $T - 1), 5.0, 1.7, 20)
    }
}
$standoffs = @(
    @(20,74), @(68,74), @(20,99), @(68,99),
    @(21,41), @(58,56),
    @(81,41), @(125,41), @(81,61), @(125,61),
    @(138,80), @(160,80), @(138,100),
    @(80,80), @(120,80), @(80,106), @(120,106)
)
foreach ($s in $standoffs) {
    $base.AddHollowCylinder($s[0], $s[1], $T, 8.0, 3.25, 1.35, 16)
}
$baseTris = $base.Count
$base.Dispose()

# 2. hub_lid_cam_hood.stl
$lid = New-Object StlBuilder (Join-Path $outDir "hub_lid_cam_hood.stl")
$lid.AddBox(0, 0, 0, $W, $D, $T)
$lid.AddBox(0, 0, -9, $W, $T, 9)
$lid.AddBox(0, ($D - $T), -9, $W, $T, 9)
$lid.AddBox(0, $T, -9, $T, ($D - 2*$T), 9)
$lid.AddBox(($W - $T), $T, -9, $T, ($D - 2*$T), 9)
$lid.AddBox(28, 10, $T, 40, 34, 3)
$lid.AddBox(28, 10, $T, 3, 34, 22)
$lid.AddBox(65, 10, $T, 3, 34, 22)
$lid.AddBox(28, 41, $T, 40, 3, 22)
foreach ($p in @(@(28,15), @(68,15), @(28,41), @(68,41))) {
    $lid.AddHollowCylinder($p[0], $p[1], -10, 10, 3.0, 1.35, 16)
}
$lidTris = $lid.Count
$lid.Dispose()

# 3. stilling_pipe_cap.stl
$cap = New-Object StlBuilder (Join-Path $outDir "stilling_pipe_cap.stl")
$cap.AddHollowCylinder(0, 0, 0, 3, 23.0, 4.0, 36)
$cap.AddHollowCylinder(0, 0, 3, 21, 23.0, 20.25, 36)
$capTris = $cap.Count
$cap.Dispose()

Write-Host "Generated STLs: hub_base.stl ($baseTris tris), hub_lid_cam_hood.stl ($lidTris tris), stilling_pipe_cap.stl ($capTris tris)"
