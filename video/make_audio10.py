import json
import os
import re
import subprocess

ROOT = os.path.dirname(os.path.abspath(__file__))
SFX_DIR = os.path.join(ROOT, "sfx_real")
MUSIC_WAV = os.path.join(ROOT, "music.wav")
RAW_WAV = os.path.join(ROOT, "audio10_raw.wav")
OUT_WAV = os.path.join(ROOT, "audio10.wav")

inputs = [
    MUSIC_WAV,                                   # 0
    os.path.join(SFX_DIR, "splash.wav"),         # 1
    os.path.join(SFX_DIR, "heron.wav"),          # 2
    os.path.join(SFX_DIR, "bell.wav"),           # 3
    os.path.join(SFX_DIR, "water_flow.wav"),     # 4
    os.path.join(SFX_DIR, "click.wav"),          # 5
]

# Build clean real-audio filtergraph (zero synthesized sines/noise, highpass to remove hum)
fc = ";".join([
    # Music bed: seamless 58s loop, highpass=95Hz to remove any low-end hum, balanced volume=3.4
    "[0:a]atrim=0:36.520,asetpts=PTS-STARTPTS[m0]",
    "[0:a]atrim=0:30,asetpts=PTS-STARTPTS[m1]",
    "[m0][m1]acrossfade=d=2:c1=qsin:c2=qsin,atrim=0:58,asetpts=PTS-STARTPTS,"
    "highpass=f=95,volume=3.4,afade=t=in:st=0:d=1.4:curve=tri,afade=t=out:st=55.5:d=2.5:curve=tri[mus]",

    # Fish surface splashes (3.15s, 7.35s) + heron wade splash (10.30s) + underwater splash (30.25s) + dawn splash (43.80s)
    "[1:a]asplit=5[sp1a][sp2a][sp3a][sp4a][sp5a]",
    "[sp1a]atrim=3.60:4.25,asetpts=PTS-STARTPTS,highpass=f=180,afade=t=in:st=0:d=0.04,afade=t=out:st=0.40:d=0.25,volume=1.1,adelay=3150|3150[sp1]",
    "[sp2a]atrim=7.10:7.75,asetpts=PTS-STARTPTS,highpass=f=180,afade=t=in:st=0:d=0.04,afade=t=out:st=0.40:d=0.25,volume=1.1,adelay=7350|7350[sp2]",
    "[sp3a]atrim=24.85:25.55,asetpts=PTS-STARTPTS,highpass=f=180,afade=t=in:st=0:d=0.04,afade=t=out:st=0.45:d=0.25,volume=1.2,adelay=10300|10300[sp3]",
    "[sp4a]atrim=30.60:31.50,asetpts=PTS-STARTPTS,highpass=f=180,lowpass=f=2200,afade=t=in:st=0:d=0.05,afade=t=out:st=0.60:d=0.30,volume=1.4,adelay=30250|30250[sp4]",
    "[sp5a]atrim=37.85:38.55,asetpts=PTS-STARTPTS,highpass=f=180,afade=t=in:st=0:d=0.04,afade=t=out:st=0.45:d=0.25,volume=1.0,adelay=43800|43800[sp5]",

    # Real Great Blue Heron call at 10.65s
    "[2:a]atrim=0.15:1.50,asetpts=PTS-STARTPTS,highpass=f=200,afade=t=in:st=0:d=0.04,afade=t=out:st=1.05:d=0.30,volume=1.7,adelay=10650|10650[heron]",

    # Real bell chimes for notifications (13.25s, 21.95s, 24.65s, 32.65s) + soft LED taps (36.55s, 37.75s, 39.35s)
    "[3:a]asplit=7[b1a][b2a][b3a][b4a][b5a][b6a][b7a]",
    "[b1a]atrim=0.14:1.30,asetpts=PTS-STARTPTS,highpass=f=240,afade=t=in:st=0:d=0.015,afade=t=out:st=0.75:d=0.41,volume=0.85,adelay=13250|13250[b1]",
    "[b2a]atrim=0.14:1.30,asetpts=PTS-STARTPTS,highpass=f=240,afade=t=in:st=0:d=0.015,afade=t=out:st=0.75:d=0.41,volume=0.85,adelay=21950|21950[b2]",
    "[b3a]atrim=0.14:1.30,asetpts=PTS-STARTPTS,highpass=f=240,afade=t=in:st=0:d=0.015,afade=t=out:st=0.75:d=0.41,volume=0.85,adelay=24650|24650[b3]",
    "[b4a]atrim=0.14:1.30,asetpts=PTS-STARTPTS,highpass=f=240,afade=t=in:st=0:d=0.015,afade=t=out:st=0.75:d=0.41,volume=0.85,adelay=32650|32650[b4]",
    "[b5a]atrim=0.14:0.55,asetpts=PTS-STARTPTS,highpass=f=300,afade=t=in:st=0:d=0.01,afade=t=out:st=0.18:d=0.23,volume=0.45,adelay=36550|36550[b5]",
    "[b6a]atrim=0.14:0.55,asetpts=PTS-STARTPTS,highpass=f=300,afade=t=in:st=0:d=0.01,afade=t=out:st=0.18:d=0.23,volume=0.45,adelay=37750|37750[b6]",
    "[b7a]atrim=0.14:0.55,asetpts=PTS-STARTPTS,highpass=f=300,afade=t=in:st=0:d=0.01,afade=t=out:st=0.18:d=0.23,volume=0.45,adelay=39350|39350[b7]",

    # Real flowing/draining water (17.25-21.35s) and pump aeration flow (21.50-24.00s)
    "[4:a]asplit=2[w1a][w2a]",
    "[w1a]atrim=43.20:47.30,asetpts=PTS-STARTPTS,highpass=f=200,lowpass=f=4200,afade=t=in:st=0:d=0.35,afade=t=out:st=3.60:d=0.50,volume=1.35,adelay=17250|17250[w1]",
    "[w2a]atrim=44.50:47.05,asetpts=PTS-STARTPTS,highpass=f=200,lowpass=f=4800,afade=t=in:st=0:d=0.15,afade=t=out:st=2.20:d=0.35,volume=1.65,adelay=21500|21500[w2]",

    # Real mechanical switch clicks (21.40s pump on, 24.00s pump off)
    "[5:a]asplit=2[c1a][c2a]",
    "[c1a]atrim=2.37:2.47,asetpts=PTS-STARTPTS,highpass=f=220,afade=t=out:st=0.06:d=0.04,volume=2.6,adelay=21400|21400[c1]",
    "[c2a]atrim=13.47:13.57,asetpts=PTS-STARTPTS,highpass=f=220,afade=t=out:st=0.06:d=0.04,volume=2.6,adelay=24000|24000[c2]",

    # Sum all SFX and pad to full 58s so sidechaincompress never truncates
    "[sp1][sp2][sp3][sp4][sp5][heron][b1][b2][b3][b4][b5][b6][b7][w1][w2][c1][c2]"
    "amix=inputs=17:normalize=0:duration=longest,apad=whole_dur=58,atrim=0:58,asetpts=PTS-STARTPTS[sfx]",

    # Duck music gently when real SFX play, then mix together
    "[mus][sfx]sidechaincompress=threshold=0.05:ratio=2.4:attack=20:release=260[mduck]",
    "[mduck][sfx]amix=inputs=2:normalize=0:duration=longest,apad=whole_dur=58,atrim=0:58,asetpts=PTS-STARTPTS[out]",
])

cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"]
for inp in inputs:
    cmd += ["-i", inp]
cmd += ["-filter_complex", fc, "-map", "[out]", "-t", "58", "-ac", "2", "-ar", "44100", "-c:a", "pcm_s16le", RAW_WAV]
subprocess.run(cmd, check=True)

# Two-pass EBU R128 loudnorm (-16 LUFS, -1.5 dBTP)
p1 = subprocess.run([
    "ffmpeg", "-hide_banner", "-nostats", "-i", RAW_WAV,
    "-af", "loudnorm=I=-16:TP=-1.5:LRA=9:print_format=json", "-f", "null", "NUL"
], capture_output=True, text=True, check=True)
m = re.search(r"\{\s*\"input_i\".*?\}", p1.stderr, re.S)
ln = json.loads(m.group(0))
print(f"Measured: I={ln['input_i']} TP={ln['input_tp']} LRA={ln['input_lra']}")

af = (
    f"loudnorm=I=-16:TP=-1.5:LRA=9:measured_I={ln['input_i']}:measured_TP={ln['input_tp']}:"
    f"measured_LRA={ln['input_lra']}:measured_thresh={ln['input_thresh']}:offset={ln['target_offset']}:"
    f"linear=true,alimiter=limit=0.84:attack=5:release=150:level=0,aresample=44100,atrim=0:58,asetpts=PTS-STARTPTS"
)
subprocess.run([
    "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
    "-i", RAW_WAV, "-af", af, "-ac", "2", "-ar", "44100", "-c:a", "pcm_s16le", OUT_WAV
], check=True)
print("DONE:", OUT_WAV, os.path.getsize(OUT_WAV))
