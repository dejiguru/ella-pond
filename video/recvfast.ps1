# Fast local HTTP receiver for showcase frames.
# Reads request headers in chunks and the body by Content-Length, instead of
# byte-by-byte (the old receiver re-serialised the whole body on every byte).
param(
  [int]$Port = 8199,
  [int]$Count = 1392,
  [string]$OutDir = (Join-Path $PSScriptRoot 'frames')
)

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
Get-ChildItem $OutDir -File -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue

$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
$listener.Start()
Write-Host "listening on 127.0.0.1:$Port for $Count frames -> $OutDir"

$got = 0
$buf = New-Object byte[] 65536
while ($got -lt $Count) {
  $client = $listener.AcceptTcpClient()
  try {
    $stream = $client.GetStream()
    $ms = New-Object System.IO.MemoryStream
    $headerEnd = -1
    while ($headerEnd -lt 0) {
      $n = $stream.Read($buf, 0, $buf.Length)
      if ($n -le 0) { break }
      $ms.Write($buf, 0, $n)
      $arr = $ms.GetBuffer()
      $len = [int]$ms.Length
      for ($i = 0; $i -lt $len - 3; $i++) {
        if ($arr[$i] -eq 13 -and $arr[$i+1] -eq 10 -and $arr[$i+2] -eq 13 -and $arr[$i+3] -eq 10) { $headerEnd = $i; break }
      }
    }
    if ($headerEnd -lt 0) { $client.Close(); continue }

    $head = [System.Text.Encoding]::ASCII.GetString($ms.GetBuffer(), 0, $headerEnd)
    $cl = 0
    if ($head -match '(?im)^Content-Length:\s*(\d+)') { $cl = [int]$Matches[1] }
    $id = '0001'
    if ($head -match '^POST /f/([0-9A-Za-z_-]+)') { $id = $Matches[1] }
    $method = 'POST'
    if ($head -match '^([A-Z]+) ') { $method = $Matches[1] }

    # CORS preflight: answer and move on without storing a frame
    if ($method -eq 'OPTIONS') {
      $pre = [System.Text.Encoding]::ASCII.GetBytes(
        "HTTP/1.1 204 No Content`r`n" +
        "Access-Control-Allow-Origin: *`r`n" +
        "Access-Control-Allow-Methods: POST, OPTIONS`r`n" +
        "Access-Control-Allow-Headers: content-type`r`n" +
        "Access-Control-Max-Age: 86400`r`n" +
        "Content-Length: 0`r`nConnection: close`r`n`r`n")
      $stream.Write($pre, 0, $pre.Length); $stream.Flush(); $client.Close(); continue
    }

    $bodyStart = $headerEnd + 4
    $have = [int]$ms.Length - $bodyStart
    $path = Join-Path $OutDir ("f_$id.jpg")
    $fs = [System.IO.File]::Create($path)
    $remain = $cl - $have
    try {
      if ($have -gt 0) { $fs.Write($ms.GetBuffer(), $bodyStart, $have) }
      while ($remain -gt 0) {
        $n = $stream.Read($buf, 0, [Math]::Min($buf.Length, $remain))
        if ($n -le 0) { break }
        $fs.Write($buf, 0, $n)
        $remain -= $n
      }
    } finally { $fs.Close() }

    $resp = [System.Text.Encoding]::ASCII.GetBytes(
      "HTTP/1.1 200 OK`r`n" +
      "Access-Control-Allow-Origin: *`r`n" +
      "Content-Length: 0`r`nConnection: close`r`n`r`n")
    $stream.Write($resp, 0, $resp.Length)
    $stream.Flush()
    $client.Close()
    $got++
    if ($got % 100 -eq 0) { Write-Host "received $got / $Count" }
  } catch {
    try { $client.Close() } catch {}
  }
}
Write-Host "DONE $got frames"