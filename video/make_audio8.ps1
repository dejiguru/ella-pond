# v8 audio (58s launch film): clean, calm master.
# Client verdict on v6/v7: "annoying", "harsh", "shit". Delete the ambience
# layer entirely: no hiss, crickets, generator hum, no continuous bubbles.
# The music bed carries the film; four tiny cues sit well below it.
# Output: audio8_raw.wav (pre-master) -> loudnorm two-pass + alimiter -> audio8.wav
$ErrorActionPreference = 'Stop'
$root   = $PSScriptRoot
$raw    = Join-Path $root 'audio8_raw.wav'
$master = Join-Path $root 'audio8.wav'
$T      = $env:TEMP

function Stem($name, $src, $filter, $extra=@()) {
  $f = Join-Path $T "nw8_$name.wav"
  $args = @('-y','-hide_banner','-loglevel','error') + $extra + @('-f','lavfi','-i',$src)
  if ($filter) { $args += @('-af', $filter) }
  $args += @('-ac','1','-ar','44100',$f)
  & ffmpeg @args
  if ($LASTEXITCODE -ne 0) { throw "ffmpeg stem $name failed" }
  return $f
}

# ---------------------------------------------------------------- music bed
# Loop music.wav (36.520s) seamlessly to exactly 58.000s.
# The track decays over its last ~2s, so a straight loop would dip and jump:
# crossfade its tail into its own head with an equal-power curve. 58s only
# reaches the first seam, so there is one blend, never a repeating loop point.
$mus = Join-Path $T 'nw8_music58.wav'
& ffmpeg -y -hide_banner -loglevel error -i (Join-Path $root 'music.wav') -i (Join-Path $root 'music.wav') -filter_complex '[0:a]atrim=0:36.520,asetpts=PTS-STARTPTS[m0];[1:a]atrim=0:30,asetpts=PTS-STARTPTS[m1];[m0][m1]acrossfade=d=2:c1=qsin:c2=qsin,atrim=0:58,asetpts=PTS-STARTPTS,volume=8.3,afade=t=in:st=0:d=1.4:curve=tri,afade=t=out:st=55.5:d=2.5:curve=tri[m]' -map '[m]' -ac 1 -ar 44100 $mus
if ($LASTEXITCODE -ne 0) { throw 'music loop failed' }

# ---------------------------------------------------------------- cues
# 21.4s relay/pump click: one very short noise transient, low-passed hard so
# it reads as a soft tick with no ring and no high sine.
$clk1 = Stem 'clk1' 'anoisesrc=color=white:duration=0.06:amplitude=1' 'highpass=f=140,lowpass=f=1100,afade=t=in:st=0:d=0.002:curve=exp,afade=t=out:st=0.004:d=0.056:curve=exp,volume=0.320,adelay=21400'

# 21.5-24.6s water movement: heavily low-passed noise, slow tremolo, fades in
# under the music and is gone by 24.6 - a texture, not a bed.
$wat = Stem 'wat' 'anoisesrc=color=white:duration=3.1:amplitude=1' 'lowpass=f=260,lowpass=f=260,tremolo=f=0.55:d=0.6,afade=t=in:st=0:d=0.30:curve=tri,afade=t=out:st=2.55:d=0.55:curve=tri,volume=0.530,adelay=21500'

# 24.6s second click, softer, as the pump stops.
$clk2 = Stem 'clk2' 'anoisesrc=color=white:duration=0.05:amplitude=1' 'highpass=f=140,lowpass=f=900,afade=t=in:st=0:d=0.002:curve=exp,afade=t=out:st=0.003:d=0.047:curve=exp,volume=0.440,adelay=24600'

# phone buzz: one 0.35s two-pulse pattern (160 Hz + faint 320 Hz), reused at
# 11.2, 21.95, 24.75 and 32.8.
$pulse = Join-Path $T 'nw8_pulse.wav'
& ffmpeg -y -hide_banner -loglevel error -f lavfi -i 'sine=frequency=160:duration=0.10:sample_rate=44100' -f lavfi -i 'sine=frequency=320:duration=0.10:sample_rate=44100' -filter_complex '[0:a]volume=0.85[a];[1:a]volume=0.22[b];[a][b]amix=inputs=2:normalize=0,afade=t=in:st=0:d=0.012:curve=tri,afade=t=out:st=0.048:d=0.052:curve=exp[p]' -map '[p]' -ac 1 -ar 44100 $pulse
if ($LASTEXITCODE -ne 0) { throw 'buzz pulse failed' }
$buzz = Join-Path $T 'nw8_buzz.wav'
& ffmpeg -y -hide_banner -loglevel error -i $pulse -i $pulse -filter_complex '[0:a]adelay=0[p0];[1:a]adelay=160[p1];[p0][p1]amix=inputs=2:normalize=0,volume=0.35,apad=pad_dur=0.20,atrim=0:0.35[bz]' -map '[bz]' -ac 1 -ar 44100 $buzz
if ($LASTEXITCODE -ne 0) { throw 'buzz pattern failed' }
$buz = Join-Path $T 'nw8_buzztrack.wav'
& ffmpeg -y -hide_banner -loglevel error -i $buzz -i $buzz -i $buzz -i $buzz -filter_complex '[0:a]adelay=11200[b0];[1:a]adelay=21950[b1];[2:a]adelay=24750[b2];[3:a]adelay=32800[b3];[b0][b1][b2][b3]amix=inputs=4:normalize=0,apad=pad_dur=58,atrim=0:58[bz]' -map '[bz]' -ac 1 -ar 44100 $buz
if ($LASTEXITCODE -ne 0) { throw 'buzz placement failed' }

# 32.8s alert chime: two gentle bells (988 / 1480 Hz) with a slow attack and
# exponential decay - no transient edge, low level.
$chime = Join-Path $T 'nw8_chime.wav'
& ffmpeg -y -hide_banner -loglevel error -f lavfi -i 'sine=frequency=988:duration=1.20:sample_rate=44100' -f lavfi -i 'sine=frequency=1480:duration=0.95:sample_rate=44100' -filter_complex '[0:a]afade=t=in:st=0:d=0.030:curve=tri,afade=t=out:st=0.02:d=1.17:curve=exp,volume=0.31[a];[1:a]afade=t=in:st=0:d=0.030:curve=tri,afade=t=out:st=0.02:d=0.92:curve=exp,volume=0.22[b];[b]adelay=60[b2];[a][b2]amix=inputs=2:normalize=0,apad=pad_dur=1.6,atrim=0:1.6[c]' -map '[c]' -ac 1 -ar 44100 $chime
if ($LASTEXITCODE -ne 0) { throw 'chime failed' }

# 37.7 / 39.3 / 40.9 status tones: 660 / 440 / 880 Hz, ~0.28s, soft attack,
# exponential decay, quiet.
$st1 = Stem 'st1' 'sine=frequency=660:duration=0.28:sample_rate=44100' 'afade=t=in:st=0:d=0.025:curve=tri,afade=t=out:st=0.010:d=0.270:curve=exp,volume=0.45,adelay=37700'
$st2 = Stem 'st2' 'sine=frequency=440:duration=0.28:sample_rate=44100' 'afade=t=in:st=0:d=0.025:curve=tri,afade=t=out:st=0.010:d=0.270:curve=exp,volume=0.45,adelay=39300'
$st3 = Stem 'st3' 'sine=frequency=880:duration=0.28:sample_rate=44100' 'afade=t=in:st=0:d=0.025:curve=tri,afade=t=out:st=0.010:d=0.270:curve=exp,volume=0.45,adelay=40900'

# 17.0s water-level beat: one soft 68 Hz pulse, very low and very short.
$lvl = Stem 'lvl' 'sine=frequency=68:duration=0.50:sample_rate=44100' 'lowpass=f=140,afade=t=in:st=0:d=0.020:curve=tri,afade=t=out:st=0.010:d=0.490:curve=exp,volume=0.49,adelay=17000'

# ---------------------------------------------------------------- mix
# Mono stems -> one centred stereo pair (no widening, no fake stereo).
# amix normalize=0 keeps the gain staging above; no limiter here so the
# loudnorm measurement sees the true mix.
$inputs = @($mus,$clk1,$wat,$clk2,$buz,$chime,$st1,$st2,$st3,$lvl)
$inArgs = @(); foreach ($f in $inputs) { $inArgs += @('-i',$f) }
$labels = (0..($inputs.Count-1) | ForEach-Object { "[$_`:a]" }) -join ''
$filter = $labels + "amix=inputs=$($inputs.Count):normalize=0:duration=longest,pan=stereo|FL=c0|FR=c0,atrim=0:58,asetpts=PTS-STARTPTS[out]"
& ffmpeg -y -hide_banner -loglevel error @inArgs -filter_complex $filter -map '[out]' -t 58 -c:a pcm_s16le $raw
if ($LASTEXITCODE -ne 0) { throw 'mix failed' }

# ---------------------------------------------------------------- master
# Pass 1: measure.  (stderr is where loudnorm prints its json; keep the
# native command's stderr from tripping $ErrorActionPreference)
$oldEap = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
$json = & ffmpeg -hide_banner -nostats -i $raw -af 'loudnorm=I=-16:TP=-1.5:LRA=9:print_format=json' -f null NUL 2>&1 | Out-String
$code = $LASTEXITCODE
$ErrorActionPreference = $oldEap
if ($code -ne 0) { throw 'loudnorm pass 1 failed' }
$m = [regex]::Match($json, '(?s)\{\s*"input_i".*?\}')
if (-not $m.Success) { throw 'could not parse loudnorm json' }
$ln = $m.Value | ConvertFrom-Json
Write-Host ("measure: I={0} TP={1} LRA={2} thresh={3} offset={4}" -f $ln.input_i,$ln.input_tp,$ln.input_lra,$ln.input_thresh,$ln.target_offset)

# Pass 2: linear gain (no pumping), then a safety limiter at -1.7 dBFS so the
# delivered true peak stays under -1.5 dBTP.
$af = "loudnorm=I=-16:TP=-1.5:LRA=9:measured_I=$($ln.input_i):measured_TP=$($ln.input_tp):measured_LRA=$($ln.input_lra):measured_thresh=$($ln.input_thresh):offset=$($ln.target_offset):linear=true,alimiter=limit=0.822:attack=5:release=150:level=0,aresample=44100,apad=pad_dur=58,atrim=0:58,asetpts=PTS-STARTPTS"
& ffmpeg -y -hide_banner -loglevel error -i $raw -af $af -ac 2 -ar 44100 -c:a pcm_s16le $master
if ($LASTEXITCODE -ne 0) { throw 'master failed' }

Write-Host "raw:    $raw"
Write-Host "master: $master"
& ffprobe -v error -show_entries format=duration -of csv=p=0 $master

