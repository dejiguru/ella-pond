param(
  [int]$Port = 8080,
  [string]$DataDir = (Join-Path $PSScriptRoot "relay-data")
)

# ELLA Pond cloud relay — tiny single-file server (PowerShell, no dependencies).
# Devices (firmware v2.2, AP+STA) POST telemetry/alerts here over house Wi-Fi;
# the phone app reads /api, /history, /alert.jpg. Commands queued via POST /cmd
# are returned to the device in the POST /ingest response body.
# Optional push forwarding: set env RELAY_NTFY_URL=https://ntfy.sh/your-topic
# and alerts are also POSTed there (free ntfy phone app shows them as push).

$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path $DataDir | Out-Null
$utf8 = New-Object System.Text.UTF8Encoding($false)
$ntfyUrl = $env:RELAY_NTFY_URL

$listener = $null
for ($p = $Port; $p -lt ($Port + 40); $p++) {
  try {
    $candidate = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $p)
    # Relay must be reachable from the pond device on the LAN, so bind all interfaces:
    $candidate = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Any, $p)
    $candidate.Start()
    $listener = $candidate
    $Port = $p
    break
  } catch {}
}
if (-not $listener) { Write-Host "No free port near $Port." -ForegroundColor Red; exit 1 }

Write-Host ""
Write-Host "  ELLA Pond cloud relay" -ForegroundColor Cyan
Write-Host "  http://<this-machine-LAN-IP>:$Port/   (devices + phone app)" -ForegroundColor White
Write-Host "  Data: $DataDir"
if ($ntfyUrl) { Write-Host "  Push forwarding: $ntfyUrl" -ForegroundColor Green }
Write-Host "  Press Ctrl+C to stop." -ForegroundColor DarkGray
Write-Host ""

function Send-Resp($stream, $status, $ctype, $bodyBytes) {
  $header = "HTTP/1.1 $status`r`nContent-Type: $ctype`r`nContent-Length: $($bodyBytes.Length)`r`nCache-Control: no-store`r`nAccess-Control-Allow-Origin: *`r`nConnection: close`r`n`r`n"
  $hb = [System.Text.Encoding]::ASCII.GetBytes($header)
  $stream.Write($hb, 0, $hb.Length)
  if ($bodyBytes.Length -gt 0) { $stream.Write($bodyBytes, 0, $bodyBytes.Length) }
  $stream.Flush()
}
function Send-Text($stream, $status, $text) { Send-Resp $stream $status "text/plain; charset=utf-8" ($utf8.GetBytes($text)) }
function Send-Json($stream, $status, $obj) { Send-Text $stream $status (($obj | ConvertTo-Json -Compress -Depth 6)) }

function Pop-Cmd {
  $f = Join-Path $DataDir "cmd.txt"
  if (-not (Test-Path $f)) { return "none" }
  $lines = @([System.IO.File]::ReadAllLines($f) | Where-Object { $_.Trim().Length -gt 0 })
  if ($lines.Count -eq 0) { return "none" }
  $cmd = $lines[0].Trim()
  if ($lines.Count -gt 1) {
    [System.IO.File]::WriteAllLines($f, [string[]]($lines[1..($lines.Count - 1)]), $utf8)
  } else {
    [System.IO.File]::WriteAllText($f, "", $utf8)
  }
  if ($cmd) { return $cmd } else { return "none" }
}

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $stream = $client.GetStream()
      $stream.ReadTimeout = 15000
      # Read raw bytes until CRLFCRLF (a StreamReader would buffer/eat POST body bytes)
      $buf = New-Object byte[] 8192
      $msAll = New-Object System.IO.MemoryStream
      $headerEnd = -1
      $arr = [byte[]]@()
      while ($true) {
        $got = $stream.Read($buf, 0, $buf.Length)
        if ($got -le 0) { break }
        $msAll.Write($buf, 0, $got)
        $arr = $msAll.ToArray()
        for ($i = 0; $i -le $arr.Length - 4; $i++) {
          if ($arr[$i] -eq 13 -and $arr[$i+1] -eq 10 -and $arr[$i+2] -eq 13 -and $arr[$i+3] -eq 10) { $headerEnd = $i; break }
        }
        if ($headerEnd -ge 0) { break }
        if ($msAll.Length -gt 65536) { break }
      }
      if ($headerEnd -lt 0) { $msAll.Dispose(); $client.Close(); continue }
      $headerText = $utf8.GetString($arr, 0, $headerEnd)
      $hlines = $headerText -split "`r`n"
      $requestLine = $hlines[0]
      $contentLength = 0
      foreach ($h in $hlines) {
        if ($h -match '^Content-Length:\s*(\d+)') { $contentLength = [int]$Matches[1] }
      }
      $parts = $requestLine.Split(' ')
      $method = $parts[0]
      $path = if ($parts.Length -gt 1) { ($parts[1].Split('?')[0]) } else { "/" }

      # Body = bytes already read after headers + exactly Content-Length more
      $bodyMs = New-Object System.IO.MemoryStream
      $already = $arr.Length - ($headerEnd + 4)
      if ($already -gt 0) { $bodyMs.Write($arr, $headerEnd + 4, $already) }
      $remaining = $contentLength - $already
      while ($remaining -gt 0) {
        $want = [Math]::Min($buf.Length, $remaining)
        $got = $stream.Read($buf, 0, $want)
        if ($got -le 0) { break }
        $bodyMs.Write($buf, 0, $got)
        $remaining -= $got
      }
      $bodyBytes = $bodyMs.ToArray()
      $bodyMs.Dispose()
      $msAll.Dispose()
      $bodyText = if ($bodyBytes.Length -gt 0) { $utf8.GetString($bodyBytes) } else { "" }

      if ($method -eq "OPTIONS") {
        Send-Resp $stream "204 No Content" "text/plain" ([byte[]]@())
      }
      elseif ($method -eq "GET" -and $path -eq "/api") {
        $f = Join-Path $DataDir "latest.json"
        if (Test-Path $f) { Send-Resp $stream "200 OK" "application/json; charset=utf-8" ([System.IO.File]::ReadAllBytes($f)) }
        else { Send-Json $stream "404 Not Found" @{ error = "no telemetry yet" } }
      }
      elseif ($method -eq "GET" -and $path -eq "/history") {
        $f = Join-Path $DataDir "history.jsonl"
        if (Test-Path $f) {
          $lines = @([System.IO.File]::ReadAllLines($f) | Where-Object { $_.Trim().Length -gt 0 })
          if ($lines.Count -gt 200) { $lines = $lines[($lines.Count - 200)..($lines.Count - 1)] }
          Send-Text $stream "200 OK" ("[" + ($lines -join ",") + "]") | Out-Null
          # fix content type by re-sending is not possible; text/plain JSON is accepted by fetch().json()
        } else { Send-Text $stream "200 OK" "[]" }
      }
      elseif ($method -eq "GET" -and ($path -eq "/alert.jpg" -or $path -eq "/cam.jpg")) {
        $f = Join-Path $DataDir "alert.jpg"
        if (Test-Path $f) { Send-Resp $stream "200 OK" "image/jpeg" ([System.IO.File]::ReadAllBytes($f)) }
        else { Send-Text $stream "404 Not Found" "no snapshot yet" }
      }
      elseif ($method -eq "GET" -and $path -eq "/cmd") {
        Send-Text $stream "200 OK" (Pop-Cmd)
      }
      elseif ($method -eq "POST" -and ($path -eq "/ingest" -or $path -eq "/alert")) {
        try { $env2 = $bodyText | ConvertFrom-Json } catch { Send-Json $stream "400 Bad Request" @{ error = "bad json envelope" }; $env2 = $null }
        if ($env2) {
          $topic = [string]$env2.topic
          $payload = [string]$env2.payload
          if ($path -eq "/alert") {
            $line = @{ ts = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds(); topic = $topic; payload = $payload } | ConvertTo-Json -Compress
            [System.IO.File]::AppendAllText((Join-Path $DataDir "alerts.jsonl"), $line + "`n", $utf8)
            if ($ntfyUrl) {
              try { Invoke-WebRequest -Uri $ntfyUrl -Method Post -Body $payload -ContentType "text/plain" -TimeoutSec 10 -UseBasicParsing | Out-Null } catch {}
            }
            Write-Host ("ALERT " + $payload)
          } else {
            [System.IO.File]::WriteAllText((Join-Path $DataDir "latest.json"), $payload, $utf8)
            [System.IO.File]::AppendAllText((Join-Path $DataDir "history.jsonl"), $payload + "`n", $utf8)
          }
          Send-Text $stream "200 OK" (Pop-Cmd)
        }
      }
      elseif ($method -eq "POST" -and $path -eq "/cmd") {
        $cmd = $bodyText.Trim()
        try { $j = $bodyText | ConvertFrom-Json; if ($j.cmd) { $cmd = [string]$j.cmd } } catch {}
        if ($cmd) {
          [System.IO.File]::AppendAllText((Join-Path $DataDir "cmd.txt"), $cmd + "`n", $utf8)
          Send-Text $stream "200 OK" "queued: $cmd"
        } else { Send-Json $stream "400 Bad Request" @{ error = "empty cmd" } }
      }
      elseif ($method -eq "POST" -and $path -eq "/snapshot") {
        if ($bodyBytes.Length -gt 0) {
          [System.IO.File]::WriteAllBytes((Join-Path $DataDir "alert.jpg"), $bodyBytes)
          Write-Host ("snapshot saved (" + $bodyBytes.Length + " bytes)")
          Send-Text $stream "200 OK" "ok"
        } else { Send-Json $stream "400 Bad Request" @{ error = "empty body" } }
      }
      elseif ($method -eq "POST" -and $path -eq "/push/subscribe") {
        [System.IO.File]::AppendAllText((Join-Path $DataDir "push.jsonl"), $bodyText + "`n", $utf8)
        Send-Text $stream "200 OK" "ok"
      }
      elseif ($method -eq "GET" -and $path -eq "/") {
        $nHist = 0; $f = Join-Path $DataDir "history.jsonl"; if (Test-Path $f) { $nHist = ([System.IO.File]::ReadAllLines($f)).Count }
        Send-Text $stream "200 OK" ("ELLA Pond relay OK. Telemetry points stored: " + $nHist + "`nGET /api  ·  GET /history  ·  GET /alert.jpg  ·  POST /cmd {cmd}")
      }
      else {
        Send-Text $stream "404 Not Found" "not found: $method $path"
      }
    } catch {
      Write-Host ("request error: " + $_.Exception.Message) -ForegroundColor DarkYellow
    } finally {
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
}
