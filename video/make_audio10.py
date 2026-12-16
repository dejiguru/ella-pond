import os
import subprocess

ROOT = os.path.dirname(os.path.abspath(__file__))
SFX_DIR = os.path.join(ROOT, "sfx_real")
OUT_WAV = os.path.join(ROOT, "audio10.wav")

inputs = [
    os.path.join(SFX_DIR, "splash.wav"),      # 0
    os.path.join(SFX_DIR, "heron.wav"),       # 1
    os.path.join(SFX_DIR, "bell.wav"),        # 2
    os.path.join(SFX_DIR, "water_flow.wav"),  # 3
    os.path.join(SFX_DIR, "click.wav"),       # 4
]

# No music.wav (it was -39.5 dB and produced loud low-res hum when boosted).
# Each real clip is high-passed (>=160 Hz), individually gain-staged to crisp
# natural levels, and mixed directly without global silence-floor boosting.
fc = ";".join([
    # Very subtle, clean real water-trickle ambience bed (0-58s) at -30 dB, zero hum
    "[3:a]asplit=3[amb_src][w1a][w2a]",
    "[amb_src]atrim=10.0:39.0,asetpts=PTS-STARTPTS[amb0]",
    "[3:a]atrim=10.0:41.0,asetpts=PTS-STARTPTS[amb1]",
    "[amb0][amb1]acrossfade=d=2:c1=qsin:c2=qsin,atrim=0:58,asetpts=PTS-STARTPTS,"
    "highpass=f=220,lowpass=f=3800,volume=0.22,afade=t=in:st=0:d=1.5,afade=t=out:st=55.5:d=2.5[amb]",

    # Fish surface splashes (3.15s, 7.35s) + heron wade (10.30s) + underwater splash (30.25s) + dawn splash (43.80s)
    "[0:a]asplit=5[sp1a][sp2a][sp3a][sp4a][sp5a]",
    "[sp1a]atrim=3.60:4.30,asetpts=PTS-STARTPTS,highpass=f=200,afade=t=in:st=0:d=0.03,afade=t=out:st=0.45:d=0.25,volume=1.6,adelay=3150|3150[sp1]",
    "[sp2a]atrim=7.10:7.80,asetpts=PTS-STARTPTS,highpass=f=200,afade=t=in:st=0:d=0.03,afade=t=out:st=0.45:d=0.25,volume=1.6,adelay=7350|7350[sp2]",
    "[sp3a]atrim=24.85:25.55,asetpts=PTS-STARTPTS,highpass=f=200,afade=t=in:st=0:d=0.03,afade=t=out:st=0.45:d=0.25,volume=1.8,adelay=10300|10300[sp3]",
    "[sp4a]atrim=30.60:31.55,asetpts=PTS-STARTPTS,highpass=f=180,lowpass=f=2400,afade=t=in:st=0:d=0.04,afade=t=out:st=0.65:d=0.30,volume=2.0,adelay=30250|30250[sp4]",
    "[sp5a]atrim=37.85:38.55,asetpts=PTS-STARTPTS,highpass=f=200,afade=t=in:st=0:d=0.03,afade=t=out:st=0.45:d=0.25,volume=1.5,adelay=43800|43800[sp5]",

    # Real Great Blue Heron call at 10.65s
    "[1:a]atrim=0.15:1.50,asetpts=PTS-STARTPTS,highpass=f=220,afade=t=in:st=0:d=0.03,afade=t=out:st=1.05:d=0.30,volume=1.5,adelay=10650|10650[heron]",

    # Real bell chimes for phone notifications (13.25s, 21.95s, 24.65s, 32.65s) + crisp LED taps (36.55s, 37.75s, 39.35s)
    "[2:a]asplit=7[b1a][b2a][b3a][b4a][b5a][b6a][b7a]",
    "[b1a]atrim=0.14:1.30,asetpts=PTS-STARTPTS,highpass=f=260,afade=t=in:st=0:d=0.015,afade=t=out:st=0.75:d=0.41,volume=0.75,adelay=13250|13250[b1]",
    "[b2a]atrim=0.14:1.30,asetpts=PTS-STARTPTS,highpass=f=260,afade=t=in:st=0:d=0.015,afade=t=out:st=0.75:d=0.41,volume=0.75,adelay=21950|21950[b2]",
    "[b3a]atrim=0.14:1.30,asetpts=PTS-STARTPTS,highpass=f=260,afade=t=in:st=0:d=0.015,afade=t=out:st=0.75:d=0.41,volume=0.75,adelay=24650|24650[b3]",
    "[b4a]atrim=0.14:1.30,asetpts=PTS-STARTPTS,highpass=f=260,afade=t=in:st=0:d=0.015,afade=t=out:st=0.75:d=0.41,volume=0.75,adelay=32650|32650[b4]",
    "[b5a]atrim=0.14:0.55,asetpts=PTS-STARTPTS,highpass=f=320,afade=t=in:st=0:d=0.01,afade=t=out:st=0.18:d=0.23,volume=0.45,adelay=36550|36550[b5]",
    "[b6a]atrim=0.14:0.55,asetpts=PTS-STARTPTS,highpass=f=320,afade=t=in:st=0:d=0.01,afade=t=out:st=0.18:d=0.23,volume=0.45,adelay=37750|37750[b6]",
    "[b7a]atrim=0.14:0.55,asetpts=PTS-STARTPTS,highpass=f=320,afade=t=in:st=0:d=0.01,afade=t=out:st=0.18:d=0.23,volume=0.45,adelay=39350|39350[b7]",

    # Real flowing/draining water (17.25-21.35s) and pump aeration flow (21.50-24.00s)
    "[w1a]atrim=43.20:47.30,asetpts=PTS-STARTPTS,highpass=f=220,lowpass=f=4500,afade=t=in:st=0:d=0.30,afade=t=out:st=3.60:d=0.50,volume=1.1,adelay=17250|17250[w1]",
    "[w2a]atrim=44.50:47.05,asetpts=PTS-STARTPTS,highpass=f=220,lowpass=f=5000,afade=t=in:st=0:d=0.12,afade=t=out:st=2.20:d=0.35,volume=1.45,adelay=21500|21500[w2]",

    # Real mechanical switch clicks (21.40s pump on, 24.00s pump off) - boosted cleanly from -24 dB
    "[4:a]asplit=2[c1a][c2a]",
    "[c1a]atrim=2.37:2.47,asetpts=PTS-STARTPTS,highpass=f=260,afade=t=out:st=0.06:d=0.04,volume=4.5,adelay=21400|21400[c1]",
    "[c2a]atrim=13.47:13.57,asetpts=PTS-STARTPTS,highpass=f=260,afade=t=out:st=0.06:d=0.04,volume=4.5,adelay=24000|24000[c2]",

    # Mix all stems cleanly + safety limiter (no silence-floor boosting)
    "[amb][sp1][sp2][sp3][sp4][sp5][heron][b1][b2][b3][b4][b5][b6][b7][w1][w2][c1][c2]"
    "amix=inputs=18:normalize=0:duration=longest,apad=whole_dur=58,atrim=0:58,asetpts=PTS-STARTPTS,"
    "alimiter=limit=0.88:attack=4:release=120:level=0[out]",
])

cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"]
for inp in inputs:
    cmd += ["-i", inp]
cmd += ["-filter_complex", fc, "-map", "[out]", "-t", "58", "-ac", "2", "-ar", "44100", "-c:a", "pcm_s16le", OUT_WAV]
subprocess.run(cmd, check=True)
print("DONE:", OUT_WAV, os.path.getsize(OUT_WAV))
