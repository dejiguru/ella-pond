$baseDir = "C:\Users\Admin\.gemini\antigravity\scratch\nigeria-aquaculture-hardware"
$slidesDir = Join-Path $baseDir "video_slides"
New-Item -ItemType Directory -Force -Path $slidesDir | Out-Null

$commonCss = @"
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1920px; height: 1080px; overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: #000; color: #f5f5f7; -webkit-font-smoothing: antialiased;
  }
  .slide {
    width: 1920px; height: 1080px; position: relative;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    padding: 90px 140px; text-align: center;
  }
  .eyebrow {
    font-size: 22px; font-weight: 700; letter-spacing: 3px; text-transform: uppercase;
    color: #14d8cb; margin-bottom: 24px;
  }
  h1 {
    font-size: 112px; font-weight: 700; letter-spacing: -0.04em; line-height: 1.02;
    margin-bottom: 28px;
  }
  h2 {
    font-size: 82px; font-weight: 700; letter-spacing: -0.035em; line-height: 1.05;
    margin-bottom: 24px;
  }
  .sub {
    font-size: 34px; color: #9ca3af; line-height: 1.4; max-width: 1200px; font-weight: 400;
  }
  .grad {
    background: linear-gradient(120deg, #ffffff 15%, #86efac 58%, #14d8cb 100%);
    -webkit-background-clip: text; background-clip: text; color: transparent;
  }
  .grad-red {
    background: linear-gradient(120deg, #fecaca 10%, #ef4444 60%, #f59e0b 100%);
    -webkit-background-clip: text; background-clip: text; color: transparent;
  }
  .pebble {
    width: 390px; height: 345px; border-radius: 98px;
    background: linear-gradient(155deg, #ffffff 0%, #f1f2ee 48%, #d4d6d0 100%);
    position: relative; margin-top: 44px;
    box-shadow:
      0 42px 90px rgba(0,0,0,0.72),
      0 18px 0 0 #0e9f96,
      0 32px 0 0 #c5c7c0,
      inset 0 3px 4px rgba(255,255,255,0.95),
      inset 0 -14px 28px rgba(0,0,0,0.08);
  }
  .eye {
    position: absolute; left: 50%; top: 44%; transform: translate(-50%,-50%);
    width: 110px; height: 98px; border-radius: 50%;
    background: radial-gradient(circle at 40% 35%, #24303e 0%, #0a0d12 58%, #000 100%);
    border: 6px solid #e4e5e0;
    box-shadow: 0 16px 32px rgba(0,0,0,0.3), inset 0 6px 14px rgba(20,216,203,0.28);
  }
  .eye::after {
    content: ""; position: absolute; left: 50%; top: 56%; transform: translate(-50%,-50%);
    width: 32px; height: 32px; border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #38bdf8 0%, #0f172a 45%, #000 100%);
    box-shadow: 0 0 0 6px #111827;
  }
  .leds {
    position: absolute; left: 50%; top: 18%; transform: translateX(-50%);
    display: flex; gap: 18px;
  }
  .leds i { display: block; width: 10px; height: 10px; border-radius: 50%; background: rgba(0,0,0,0.09); }
  .ports {
    position: absolute; bottom: -46px; left: 50%; transform: translateX(-50%);
    display: flex; gap: 16px; align-items: center;
  }
  .port { width: 22px; height: 18px; border-radius: 4px; background: #374151; }
  .port.solar { background: #f59e0b; width: 24px; }
  .port.vent { background: #e5e7eb; border: 3px solid #374151; width: 16px; height: 14px; border-radius: 50%; }
  .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 36px; width: 100%; margin-top: 64px; }
  .card {
    background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12);
    border-radius: 36px; padding: 48px 40px; text-align: left;
  }
  .card.light { background: #fff; border: none; color: #1d1d1f; box-shadow: 0 18px 50px rgba(0,0,0,0.07); }
  .big { font-size: 76px; font-weight: 700; letter-spacing: -0.04em; color: #14d8cb; margin-bottom: 14px; }
  .card.light .big { color: #0a7f78; }
  .card h3 { font-size: 32px; margin-bottom: 14px; letter-spacing: -0.02em; }
  .card p { font-size: 24px; line-height: 1.45; color: #9ca3af; }
  .card.light p { color: #6e6e73; }
  .sms {
    margin-top: 52px; background: rgba(17,24,39,0.94); border: 2px solid #f59e0b;
    border-radius: 28px; padding: 30px 44px; font-size: 30px; color: #fef3c7;
    box-shadow: 0 24px 70px rgba(245,158,11,0.22);
  }
  .footer-tag { position: absolute; bottom: 42px; font-size: 18px; color: #6b7280; letter-spacing: 2px; text-transform: uppercase; }
"@

$slides = @(
  @{
    name = "slide_1"
    body = @"
<div class="slide" style="background: radial-gradient(circle at 50% 48%, rgba(14,159,150,0.26) 0%, #000 58%);">
  <div class="eyebrow">Built for Nigerian Aquaculture</div>
  <h1>Meet <span class="grad">The Pebble.</span></h1>
  <div class="sub">AquaGuard NG-1 · A calm, IP67 waterproof guardian that saves fish farms while you sleep.</div>
  <div class="pebble">
    <div class="leds"><i style="background:#22c55e;box-shadow:0 0 16px #22c55e;"></i><i></i><i></i></div>
    <div class="eye"></div>
    <div class="ports"><div class="port"></div><div class="port"></div><div class="port"></div><div class="port"></div><div class="port"></div><div class="port solar"></div><div class="port vent"></div></div>
  </div>
  <div class="footer-tag">AquaGuard NG-1 · Nigeria</div>
</div>
"@
  },
  @{
    name = "slide_2"
    body = @"
<div class="slide" style="background: radial-gradient(circle at 50% 40%, rgba(239,68,68,0.22) 0%, #05070a 62%);">
  <div class="eyebrow" style="color:#f87171;">3:00 AM · NEPA Cuts Out</div>
  <h2>One silent blackout.<br/><span class="grad-red">Six months gone.</span></h2>
  <div class="sub">The non-invasive SCT-013 CT clamp detects 0A the instant your pump stops—before dissolved oxygen crashes.</div>
  <div class="sms"><b style="color:#f59e0b;">₦0 MISSED CALL + PIDGIN SMS</b><br/>“ALERT Pond 1: NEPA/Pump OFF! Starting Backup Air NOW. Temp 28.5°C.”</div>
  <div class="footer-tag">Zero Smartphone · Zero Data Required</div>
</div>
"@
  },
  @{
    name = "slide_3"
    body = @"
<div class="slide" style="background:#f5f5f7;color:#1d1d1f;">
  <div class="eyebrow" style="color:#0a7f78;">Obsessively Simple Design</div>
  <h2>Zero leaks. Zero clutter.<br/>Angled straight at the fish.</h2>
  <div class="cards">
    <div class="card light"><div class="big">35°</div><h3>Downward Camera</h3><p>Mounted flat on a post, the smoked-glass eye watches feeding, gasping, and surface deaths.</p></div>
    <div class="card light"><div class="big">IP67</div><h3>Waterproof Seal</h3><p>Unbroken rear wall, solid M4 screw chimneys, silicone O-ring, bottom-only glands &amp; ePTFE vent.</p></div>
    <div class="card light"><div class="big">0.7mm</div><h3>Ghost Status LEDs</h3><p>Light shines smoothly through matte chalk-white ASA—no drilled lens holes to leak.</p></div>
  </div>
  <div class="footer-tag" style="color:#86868b;">Sun-Reflective Matte Chalk-White ASA</div>
</div>
"@
  },
  @{
    name = "slide_4"
    body = @"
<div class="slide" style="background: radial-gradient(circle at 50% 60%, rgba(14,159,150,0.20) 0%, #070a0f 65%);">
  <div class="eyebrow">Single-MCU Architecture</div>
  <h2>Everything inside.<br/><span class="grad">One ESP32-S3 CAM.</span></h2>
  <div class="cards">
    <div class="card"><div class="big">S3</div><h3>Single Brain</h3><p>ESP32-S3 N16R8 CAM runs camera, GSM, relay, temp, level &amp; piezo acoustics on one board.</p></div>
    <div class="card"><div class="big">24h</div><h3>Internal UPS</h3><p>Built-in 2×18650 Li-ion pack keeps alerts &amp; camera alive through blackouts automatically.</p></div>
    <div class="card"><div class="big">SP13</div><h3>Optional Solar</h3><p>Amber IP67 plug-in port lets you add solar + 12V backup air pump whenever you want.</p></div>
  </div>
  <div class="footer-tag">3D-Printable Prototype · PETG / ASA</div>
</div>
"@
  },
  @{
    name = "slide_5"
    body = @"
<div class="slide" style="background: radial-gradient(circle at 50% 45%, rgba(14,159,150,0.24) 0%, #040608 65%);">
  <div class="eyebrow">Submerged Sensor Capsule</div>
  <h2>Listens through<br/><span class="grad">murky water.</span></h2>
  <div class="sub">Slotted 40mm PVC guard shields every probe from catfish, snails, and sludge.</div>
  <div class="cards">
    <div class="card"><div class="big">27mm</div><h3>Piezo Acoustic</h3><p>Hears feeding crunches to flag early sickness or stress days before mass deaths.</p></div>
    <div class="card"><div class="big">Float</div><h3>Leak Sentinel</h3><p>Instantly catches tarpaulin tears, burst pipes, or overnight siphoning mistakes.</p></div>
    <div class="card"><div class="big">°C</div><h3>DS18B20 Probe</h3><p>Marine-epoxy sealed digital probe tracks dangerous tropical heat &amp; cold swings.</p></div>
  </div>
  <div class="footer-tag">Built for Nigerian Catfish &amp; Tilapia Ponds</div>
</div>
"@
  },
  @{
    name = "slide_6"
    body = @"
<div class="slide" style="background: radial-gradient(circle at 50% 50%, rgba(14,159,150,0.28) 0%, #000 62%);">
  <div class="eyebrow">Real Impact · Accessible Economics</div>
  <h1>Saving <span class="grad">₦600,000</span><br/>per cycle.</h1>
  <div class="cards">
    <div class="card"><div class="big">40–65%</div><h3>Lower Mortality</h3><p>Eliminates sudden power, pump &amp; drainage wipeouts on high-density ponds.</p></div>
    <div class="card"><div class="big">$18–41</div><h3>AliExpress Kit</h3><p>≈ ₦25.4k–₦59.6k core parts—under a tenth of fragile commercial DO probes.</p></div>
    <div class="card"><div class="big">&lt;1.5×</div><h3>Cycle Payback</h3><p>Protects ~200 catfish per 1,000-fish batch. Affordable via co-ops &amp; feed dealers.</p></div>
  </div>
  <div class="footer-tag">AquaGuard NG-1 · Meet The Pebble</div>
</div>
"@
  }
)

$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
foreach ($s in $slides) {
  $htmlPath = Join-Path $slidesDir "$($s.name).html"
  $pngPath  = Join-Path $slidesDir "$($s.name).png"
  $html = "<!DOCTYPE html><html><head><meta charset='UTF-8'><style>$commonCss</style></head><body>$($s.body)</body></html>"
  Set-Content -Path $htmlPath -Value $html -Encoding UTF8
  & $chrome --headless --disable-gpu --window-size=1920,1080 --hide-scrollbars --screenshot="$pngPath" "file:///$($htmlPath -replace '\\','/')" | Out-Null
  Write-Host "Rendered $pngPath"
}
