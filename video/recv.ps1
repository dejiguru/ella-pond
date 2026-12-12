# Minimal local HTTP receiver for showcase frames.
# The showcase page POSTs each rendered JPEG here; this script writes it to disk.
# No URL ACL / admin needed: it is a raw TCP listener on loopback.
param(
  [int]$Port = 8199,
  [int]$Count = 720,
  [string]$OutDir = (Join-Path $PSScriptRoot 'frames')
)

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
Get-ChildItem $OutDir -File -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue

$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
$listener.Start()
Write-Host "listening on 127.0.0.1:$Port for $Count frames -> $OutDir"

$got = 0
while ($got -lt $Count) {
  $client = $listener.AcceptTcpClient()
  try {
    $stream = $client.GetStream()
    $ms = New-Object System.IO.MemoryStream
    while ($true) {
      $b = $stream.ReadByte()
      if ($b -lt 0) { break }
      $ms.WriteByte([byte]$b)
      $a = $ms.ToArray()
      $L = $a.Length
      if ($L -ge 4 -and $a[$L-4] -eq 13 -and $a[$L-3] -eq 10 -and $a[$L-2] -eq 13 -and $a[$L-1] -eq 10) { break }
    }
    $header = [System.Text.Encoding]::ASCII.GetString($ms.ToArray())
    $lines = $header -split "`r`n"
    $method = ($lines[0] -split ' ')[0]
    $path = ($lines[0] -split ' ')[1]
    $cl = 0
    foreach ($l in $lines) { if ($l -match '^(?i)content-length:\s*(\d+)') { $cl = [int]$Matches[1] } }

    $cors = "Access-Control-Allow-Origin: *`r`nAccess-Control-Allow-Methods: POST, OPTIONS`r`nAccess-Control-Allow-Headers: content-type`r`nAccess-Control-Max-Age: 86400`r`n"
    if ($method -eq 'OPTIONS') {
      $resp = "HTTP/1.1 204 No Content`r`n$cors Content-Length: 0`r`nConnection: close`r`n`r`n"
      $rb = [System.Text.Encoding]::ASCII.GetBytes($resp)
      $stream.Write($rb, 0, $rb.Length)
    } else {
      $body = New-Object byte[] $cl
      $read = 0
      while ($read -lt $cl) {
        $r = $stream.Read($body, $read, $cl - $read)
        if ($r -le 0) { break }
        $read += $r
      }
      $name = ($path.Trim('/') -split '/')[-1]
      if ($name -notmatch '^\d+$') { $name = $got.ToString('0000') }
      $file = Join-Path $OutDir ("f_{0}.jpg" -f $name)
      [System.IO.File]::WriteAllBytes($file, $body)
      $got++
      $resp = "HTTP/1.1 200 OK`r`n$cors Content-Length: 2`r`nConnection: close`r`n`r`nok"
      $rb = [System.Text.Encoding]::ASCII.GetBytes($resp)
      $stream.Write($rb, 0, $rb.Length)
      if ($got % 40 -eq 0) { Write-Host "received $got / $Count" }
    }
  } catch {
    Write-Host ("frame error: " + $_.Exception.Message)
  } finally {
    $client.Close()
  }
}
$listener.Stop()
Write-Host "DONE $got frames"
