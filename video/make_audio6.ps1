# Sound design for Night Watch v6 (52s, no narrator): softer gain staging than v5.
# Fixes: harsh pure-sine stems brought down, music bed raised, gentle compression
# before limiting so a mostly-linear loudnorm pass can hit -16 LUFS cleanly.
# Output: audio6_raw.wav (loudnorm two-pass applied separately -> audio6.wav)
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$out = Join-Path $root 'audio6_raw.wav'
function Stem($name, $srcArgs, $filter, $extra=@()) {
  $f = Join-Path $env:TEMP "nw6_$name.wav"
  $args = @('-y','-hide_banner','-loglevel','error') + $extra + @('-f','lavfi','-i',("$srcArgs"))
  if ($filter) { $args += @('-af', $filter) }
  $args += @('-ac','1','-ar','44100',$f)
  & ffmpeg @args
  if ($LASTEXITCODE -ne 0) { throw "ffmpeg stem $name failed" }
  return $f
}
# ambient pond bed: pink noise lowpassed, gentle
$amb  = Stem 'amb'  'anoisesrc=color=pink:duration=52:amplitude=0.5' 'lowpass=f=420,volume=0.35'
# crickets: high sine gated by two tremolos (chirp pulses), kept very low
$cri  = Stem 'cri'  'sine=frequency=4200:duration=52:sample_rate=44100' 'tremolo=f=11:d=0.6,tremolo=f=0.9:d=0.7,lowpass=f=3800,volume=0.006'
# generator hum 0 -> 6.62s (dies at blackout): 100Hz + 50Hz, lowpassed
$humA = Stem 'hum1' 'sine=frequency=100:duration=6.62:sample_rate=44100' 'lowpass=f=320,volume=0.10,afade=t=out:st=6.42:d=0.2:curve=exp'
$humB = Stem 'hum2' 'sine=frequency=50:duration=6.62:sample_rate=44100' 'lowpass=f=320,volume=0.07,afade=t=out:st=6.42:d=0.2:curve=exp'
# relay click at 14.0s: noise burst + ping, softer than v5
$clkN = Stem 'clkn' 'anoisesrc=color=white:duration=0.12:amplitude=0.9' 'highpass=f=1200,afade=t=in:st=0:d=0.005:curve=exp,afade=t=out:st=0.01:d=0.11:curve=exp,volume=0.45,adelay=14000'
$clkP = Stem 'clkp' 'sine=frequency=1900:duration=0.16:sample_rate=44100' 'afade=t=out:st=0:d=0.16:curve=exp,volume=0.18,adelay=14000'
# backup-air bubbles 14s -> 44s: bandpassed noise with bubbly tremolo gates, fade in/out
$bub  = Stem 'bub'  'anoisesrc=color=white:duration=30:amplitude=0.8' 'bandpass=f=650:width_type=h:width=500,tremolo=f=2.7:d=0.85,tremolo=f=8.3:d=0.55,afade=t=in:st=0:d=1.2:curve=tri,afade=t=out:st=28:d=2:curve=tri,volume=0.32,adelay=14000'
# phone buzz 20.95s: 140Hz sine+tremolo 0.85s, softer than v5
$buz  = Stem 'buz'  'sine=frequency=140:duration=0.85:sample_rate=44100' 'tremolo=f=24:d=0.7,afade=t=in:st=0:d=0.02,afade=t=out:st=0.68:d=0.17:curve=exp,volume=0.22,adelay=20950'
# alert chime at 31.5s: two soft bell tones as the notification card lands
$chA = Stem 'cha' 'sine=frequency=1046:duration=0.9:sample_rate=44100' 'afade=t=out:st=0:d=0.9:curve=exp,volume=0.09,adelay=31500'
$chB = Stem 'chb' 'sine=frequency=1568:duration=0.8:sample_rate=44100' 'afade=t=out:st=0:d=0.8:curve=exp,volume=0.055,adelay=31660'
# dawn birds 36.5s -> 52s: two chirp sines gated, softened with lowpass
$brdA = Stem 'brda' 'sine=frequency=2800:duration=15:sample_rate=44100' 'tremolo=f=6:d=0.9,tremolo=f=0.7:d=0.8,lowpass=f=3100,afade=t=in:st=0:d=2.5:curve=tri,volume=0.016,adelay=36500'
$brdB = Stem 'brdb' 'sine=frequency=3400:duration=15:sample_rate=44100' 'tremolo=f=9:d=0.9,tremolo=f=0.53:d=0.8,lowpass=f=3600,afade=t=in:st=0:d=3:curve=tri,volume=0.011,adelay=37000'

# music bed: loop music.wav (36.52s) with 2s crossfade into its own start, extended to 52s.
# Raised relative to v5 so the pleasant bed carries the track instead of the synth stems.
$mus = Join-Path $env:TEMP 'nw6_music52.wav'
& ffmpeg -y -hide_banner -loglevel error -i (Join-Path $root 'music.wav') -i (Join-Path $root 'music.wav') -filter_complex '[0:a]atrim=0:36.52,asetpts=PTS-STARTPTS[m0];[1:a]atrim=0:20,asetpts=PTS-STARTPTS[m1];[m0][m1]acrossfade=d=2:c1=tri:c2=tri,atrim=0:52,afade=t=in:st=0:d=1.2:curve=tri,afade=t=out:st=49.5:d=2.5:curve=tri,volume=0.55[m]' -map '[m]' -ac 1 -ar 44100 $mus
if ($LASTEXITCODE -ne 0) { throw 'music loop failed' }

# mix all stems (mono) -> gentle compression -> limiter -> stereo
$inputs = @($amb,$cri,$humA,$humB,$clkN,$clkP,$bub,$buz,$chA,$chB,$brdA,$brdB,$mus)
$inArgs = @()
foreach ($f in $inputs) { $inArgs += @('-i', $f) }
$labels = (0..($inputs.Count-1) | ForEach-Object { "[$_`:a]" }) -join ''
$filter2 = $labels + "amix=inputs=$($inputs.Count):normalize=0,acompressor=threshold=-20dB:ratio=3:attack=15:release=250:makeup=2,alimiter=limit=0.89:attack=5:release=100,pan=stereo|FL=c0|FR=c0[out]"
& ffmpeg -y -hide_banner -loglevel error @inArgs -filter_complex $filter2 -map '[out]' -t 52 -c:a pcm_s16le $out
if ($LASTEXITCODE -ne 0) { throw 'mix failed' }
Write-Host "audio written: $out"
& ffprobe -v error -show_entries format=duration -of csv=p=0 $out
& ffmpeg -hide_banner -i $out -af volumedetect -f null NUL 2>&1 | Select-String 'mean_volume|max_volume'
