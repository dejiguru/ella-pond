param(
  [int]$Port = 8130,
  [string]$Path = "website/index.html",
  [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent

$mime = @{
  ".html" = "text/html; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".md"   = "text/plain; charset=utf-8"
  ".txt"  = "text/plain; charset=utf-8"
  ".csv"  = "text/csv; charset=utf-8"
  ".bin"  = "application/octet-stream"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".png"  = "image/png"
  ".webp" = "image/webp"
  ".svg"  = "image/svg+xml"
  ".ico"  = "image/x-icon"
  ".wasm" = "application/wasm"
  ".woff2" = "font/woff2"
  ".stl" = "model/stl"
  ".glb" = "model/gltf-binary"
  ".gltf" = "model/gltf+json"
  ".mp4" = "video/mp4"
  ".webm" = "video/webm"
  ".wav" = "audio/wav"
  ".m4a" = "audio/mp4"
}

$listener = $null
for ($p = $Port; $p -lt ($Port + 40); $p++) {
  try {
    $candidate = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $p)
    $candidate.Start()
    $listener = $candidate
    $Port = $p
    break
  } catch {
    # port busy, try the next one
  }
}
if (-not $listener) {
  Write-Host "No free port found near $Port." -ForegroundColor Red
  exit 1
}

$url = "http://127.0.0.1:$Port/$Path"
Write-Host ""
Write-Host "  ELLA Pond local test server" -ForegroundColor Cyan
Write-Host "  $url" -ForegroundColor White
Write-Host "  Serving: $root"
Write-Host "  Press Ctrl+C to stop." -ForegroundColor DarkGray
Write-Host ""

if (-not $NoBrowser) { Start-Process $url | Out-Null }

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $stream = $client.GetStream()
      $stream.ReadTimeout = 8000
      $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $requestLine = $reader.ReadLine()
      if (-not $requestLine) { $client.Close(); continue }
      while ($true) {
        $h = $reader.ReadLine()
        if ([string]::IsNullOrEmpty($h)) { break }
      }
      $parts = $requestLine.Split(' ')
      $method = $parts[0]
      $rawPath = if ($parts.Length -gt 1) { $parts[1] } else { "/" }
      $rawPath = $rawPath.Split('?')[0]
      if ($rawPath -eq "/") { $rawPath = "/website/index.html" }

      $status = "200 OK"
      $body = [byte[]]@()
      $ctype = "application/octet-stream"
      $headersOnly = ($method -eq "HEAD")

      if ($method -eq "OPTIONS") {
        $status = "204 No Content"
      } elseif ($method -eq "GET" -or $method -eq "HEAD") {
        try {
          $rel = [System.Uri]::UnescapeDataString($rawPath).TrimStart('/') -replace '/', '\'
          $file = [System.IO.Path]::GetFullPath((Join-Path $root $rel))
          $rootFull = [System.IO.Path]::GetFullPath($root)
          if (-not $file.StartsWith($rootFull, [System.StringComparison]::OrdinalIgnoreCase)) {
            throw "outside root"
          }
          if (Test-Path -LiteralPath $file -PathType Leaf) {
            $body = [System.IO.File]::ReadAllBytes($file)
            $ext = [System.IO.Path]::GetExtension($file).ToLower()
            if ($mime.ContainsKey($ext)) { $ctype = $mime[$ext] }
          } else {
            $status = "404 Not Found"
            $body = [System.Text.Encoding]::UTF8.GetBytes("Not found: $rawPath")
            $ctype = "text/plain; charset=utf-8"
            Write-Host "404 $rawPath" -ForegroundColor DarkYellow
          }
        } catch {
          $status = "400 Bad Request"
          $body = [System.Text.Encoding]::UTF8.GetBytes("Bad request")
          $ctype = "text/plain; charset=utf-8"
        }
      } else {
        $status = "405 Method Not Allowed"
        $body = [System.Text.Encoding]::UTF8.GetBytes("Method not allowed")
        $ctype = "text/plain; charset=utf-8"
      }

      $header = "HTTP/1.1 $status`r`n" +
        "Content-Type: $ctype`r`n" +
        "Content-Length: $($body.Length)`r`n" +
        "Cache-Control: no-store`r`n" +
        "Access-Control-Allow-Origin: *`r`n" +
        "Connection: close`r`n`r`n"
      $hb = [System.Text.Encoding]::ASCII.GetBytes($header)
      $stream.Write($hb, 0, $hb.Length)
      if (-not $headersOnly -and $body.Length -gt 0) {
        $stream.Write($body, 0, $body.Length)
      }
      $stream.Flush()
    } catch {
      # keep serving other requests
    } finally {
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
}
