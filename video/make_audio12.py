import json
import os
import re
import subprocess

ROOT = os.path.dirname(os.path.abspath(__file__))
SFX_DIR = os.path.join(ROOT, "sfx_real")
RAW_WAV = os.path.join(ROOT, "audio12_raw.wav")
OUT_WAV = os.path.join(ROOT, "audio12.wav")

inputs = [
    os.path.join(SFX_DIR, "piano_gymno.wav"),  # 0: calm solo acoustic piano (Gymnopedie No. 1)
    os.path.join(SFX_DIR, "crickets_60.wav"),  # 1: real night crickets
    os.path.join(SFX_DIR, "niger_night.wav"),  # 2: real Niger Delta night pond
    os.path.join(SFX_DIR, "heron.wav"),        # 3: real Great Blue Heron call
    os.path.join(SFX_DIR, "mx_splash.wav"),    # 4: real water splash
    os.path.join(SFX_DIR, "water_flow.wav"),   # 5: real rich flowing/draining water
    os.path.join(SFX_DIR, "mx_bubble.wav"),    # 6: real water bubble
    os.path.join(SFX_DIR, "mx_liquid.wav"),    # 7: real liquid underwater bubbles
    os.path.join(SFX_DIR, "mx_switch.wav"),    # 8: mechanical relay switch tap
    os.path.join(SFX_DIR, "mx_shutter.wav"),   # 9: camera shutter click
    os.path.join(SFX_DIR, "mx_lock.wav"),      # 10: AI lock chime
    os.path.join(SFX_DIR, "mx_msg.wav"),       # 11: phone notification pop/beep
    os.path.join(SFX_DIR, "mx_conf.wav"),      # 12: confirmation chime
    os.path.join(SFX_DIR, "mx_pos.wav"),       # 13: warm resolve chime
    os.path.join(SFX_DIR, "mx_uitap.wav"),     # 14: crisp LED tap
    os.path.join(SFX_DIR, "mx_birds.wav"),     # 15: morning birdsong
]

# Philosophy:
# - Calm acoustic piano sits softly underneath (-28 dB RMS) and ducks gently when SFX hit.
# - Real ambient sounds (crickets, Nigerian night pond, draining water, pump aeration,
#   fish splashes/bubbles, heron call, dawn birds) and hardware cues (clicks, shutter,
#   notification chimes/beeps) sit CLEARLY IN FRONT (-16 dB to -8 dB) so every event is obvious.

fc = ";".join([
    # 0. Calm acoustic piano bed (t=2..60s -> 58s), gentle background level (~-29 dB RMS)
    "[0:a]atrim=2.0:60.0,asetpts=PTS-STARTPTS,highpass=f=70,volume=0.42,"
    "afade=t=in:st=0:d=1.6:curve=qsin,afade=t=out:st=55.0:d=3.0:curve=qsin[piano]",

    # 1. Night crickets (0-17s), crisp highpass
    "[1:a]atrim=5.0:22.0,asetpts=PTS-STARTPTS,highpass=f=1800,volume=2.6,"
    "afade=t=in:st=0:d=1.2,afade=t=out:st=15.0:d=2.0[crick]",

    # 2. Niger Delta night pond (0-16.5s)
    "[2:a]atrim=4.0:20.5,asetpts=PTS-STARTPTS,highpass=f=240,lowpass=f=4200,volume=0.35,"
    "afade=t=in:st=0:d=1.2,afade=t=out:st=14.8:d=1.7[nnight]",

    # 3. Real Heron call at 10.65s (loud & unmistakable)
    "[3:a]atrim=0.15:1.55,asetpts=PTS-STARTPTS,highpass=f=200,afade=t=in:st=0:d=0.03,afade=t=out:st=1.05:d=0.35,volume=2.2,adelay=10650|10650[heron]",

    # 4. Real fish & wading splashes (3.15s, 7.35s, 10.30s, 43.80s)
    "[4:a]asplit=4[s1a][s2a][s3a][s4a]",
    "[s1a]atrim=0.14:1.05,asetpts=PTS-STARTPTS,highpass=f=160,afade=t=in:st=0:d=0.02,afade=t=out:st=0.60:d=0.31,volume=1.35,adelay=3150|3150[s1]",
    "[s2a]atrim=0.14:1.05,asetpts=PTS-STARTPTS,highpass=f=160,afade=t=in:st=0:d=0.02,afade=t=out:st=0.60:d=0.31,volume=1.30,adelay=7350|7350[s2]",
    "[s3a]atrim=0.14:1.15,asetpts=PTS-STARTPTS,highpass=f=160,afade=t=in:st=0:d=0.02,afade=t=out:st=0.65:d=0.36,volume=1.45,adelay=10300|10300[s3]",
    "[s4a]atrim=0.14:1.05,asetpts=PTS-STARTPTS,highpass=f=160,afade=t=in:st=0:d=0.02,afade=t=out:st=0.60:d=0.31,volume=1.05,adelay=43800|43800[s4]",

    # 5. Real water ambience + draining water (17.25-21.35s) + backup pump flow (21.50-24.00s)
    "[5:a]asplit=3[wf_amb][wf_drain][wf_pump]",
    "[wf_amb]atrim=12.0:29.0,asetpts=PTS-STARTPTS,highpass=f=220,lowpass=f=3200,volume=0.22,"
    "afade=t=in:st=0:d=1.2,afade=t=out:st=15.0:d=2.0[pond_lap]",
    "[wf_drain]atrim=43.20:47.30,asetpts=PTS-STARTPTS,highpass=f=180,lowpass=f=4800,"
    "afade=t=in:st=0:d=0.30,afade=t=out:st=3.60:d=0.50,volume=1.75,adelay=17250|17250[drain]",
    "[wf_pump]atrim=44.20:46.70,asetpts=PTS-STARTPTS,highpass=f=180,lowpass=f=5400,"
    "afade=t=in:st=0:d=0.08,afade=t=out:st=2.25:d=0.25,volume=2.10,adelay=21500|21500[pump_flow]",

    # 6. Underwater & fish bubbles (3.30s, 7.50s, pump 21.65-23.4s, underwater fish 30.15-31.85s)
    "[6:a]asplit=10[b1a][b2a][b3a][b4a][b5a][b6a][b7a][b8a][b9a][b10a]",
    "[b1a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=1.4,adelay=3300|3300[b1]",
    "[b2a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=1.4,adelay=7500|7500[b2]",
    "[b3a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=1.8,adelay=21650|21650[b3]",
    "[b4a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=1.8,adelay=22250|22250[b4]",
    "[b5a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=1.8,adelay=22950|22950[b5]",
    "[b6a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=2.2,adelay=30100|30100[b6]",
    "[b7a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=2.2,adelay=30500|30500[b7]",
    "[b8a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=2.2,adelay=30950|30950[b8]",
    "[b9a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=2.2,adelay=31350|31350[b9]",
    "[b10a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=2.0,adelay=31700|31700[b10]",

    # 7. Liquid underwater swirl (30.05-31.95s, cuts abruptly at 32.0s freeze!)
    "[7:a]asplit=2[l1a][l2a]",
    "[l1a]atrim=0.0:1.05,asetpts=PTS-STARTPTS,lowpass=f=2800,volume=1.25,adelay=30050|30050[l1]",
    "[l2a]atrim=0.0:0.95,asetpts=PTS-STARTPTS,lowpass=f=2800,afade=t=out:st=0.70:d=0.25,volume=1.25,adelay=31000|31000[l2]",

    # 8. Mechanical relay switch snaps (21.40s ON, 24.00s OFF)
    "[8:a]asplit=2[sw1a][sw2a]",
    "[sw1a]atrim=0.0:0.32,asetpts=PTS-STARTPTS,highpass=f=180,afade=t=out:st=0.20:d=0.12,volume=1.9,adelay=21400|21400[sw1]",
    "[sw2a]atrim=0.0:0.32,asetpts=PTS-STARTPTS,highpass=f=180,afade=t=out:st=0.20:d=0.12,volume=1.9,adelay=24000|24000[sw2]",

    # 9. Camera shutter click at 12.60s
    "[9:a]atrim=0.14:0.35,asetpts=PTS-STARTPTS,volume=1.9,adelay=12600|12600[shut]",

    # 10. AI target lock chime at 11.30s
    "[10:a]atrim=0.0:0.95,asetpts=PTS-STARTPTS,afade=t=out:st=0.60:d=0.35,volume=1.1,adelay=11300|11300[lock]",

    # 11. Crisp notification pop/beep alerts (13.20s Predator, 21.95s Pump ON, 32.60s Fish quiet)
    "[11:a]asplit=3[m1a][m2a][m3a]",
    "[m1a]atrim=0.05:1.05,asetpts=PTS-STARTPTS,volume=1.75,adelay=13200|13200[msg1]",
    "[m2a]atrim=0.05:1.05,asetpts=PTS-STARTPTS,volume=1.75,adelay=21950|21950[msg2]",
    "[m3a]atrim=0.05:1.05,asetpts=PTS-STARTPTS,volume=1.75,adelay=32600|32600[msg3]",

    # 12. Confirmation chime at 24.60s ("Pump stopped")
    "[12:a]atrim=0.0:1.25,asetpts=PTS-STARTPTS,afade=t=out:st=0.90:d=0.35,volume=1.35,adelay=24600|24600[conf]",

    # 13. Warm resolve chime at 51.80s ("ELLA Pond · Safe, all night.")
    "[13:a]atrim=0.05:2.30,asetpts=PTS-STARTPTS,afade=t=out:st=1.60:d=0.70,volume=0.95,adelay=51800|51800[pos]",

    # 14. LED UI taps (36.55s, 37.75s, 39.35s)
    "[14:a]asplit=3[u1a][u2a][u3a]",
    "[u1a]atrim=0.0:0.19,asetpts=PTS-STARTPTS,volume=1.45,adelay=36550|36550[u1]",
    "[u2a]atrim=0.0:0.19,asetpts=PTS-STARTPTS,volume=1.45,adelay=37750|37750[u2]",
    "[u3a]atrim=0.0:0.19,asetpts=PTS-STARTPTS,volume=1.45,adelay=39350|39350[u3]",

    # 15. Morning birdsong at Dawn (42.2-51.0s), boosted cleanly from -41.4 dB -> -25 dB
    "[15:a]atrim=1.0:10.0,asetpts=PTS-STARTPTS,highpass=f=600,afade=t=in:st=0:d=0.9,afade=t=out:st=7.5:d=1.5,volume=5.5,adelay=42200|42200[birds]",

    # Sum all real nature + water + fish + alert SFX
    "[crick][nnight][heron][s1][s2][s3][s4][pond_lap][drain][pump_flow]"
    "[b1][b2][b3][b4][b5][b6][b7][b8][b9][b10][l1][l2][sw1][sw2][shut][lock][msg1][msg2][msg3][conf][pos][u1][u2][u3][birds]"
    "amix=inputs=35:normalize=0:duration=longest,apad=whole_dur=58,atrim=0:58,asetpts=PTS-STARTPTS[sfx]",

    # Duck the calm piano slightly when SFX fire so water, birds, fish & alerts sit right in front
    "[piano][sfx]sidechaincompress=threshold=0.04:ratio=2.4:attack=20:release=280[piano_duck]",
    "[piano_duck][sfx]amix=inputs=2:normalize=0:duration=longest,apad=whole_dur=58,atrim=0:58,asetpts=PTS-STARTPTS[out]",
])

cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"]
for inp in inputs:
    cmd += ["-i", inp]
cmd += ["-filter_complex", fc, "-map", "[out]", "-t", "58", "-ac", "2", "-ar", "44100", "-c:a", "pcm_s16le", RAW_WAV]
subprocess.run(cmd, check=True)

# Master safely without squashing dynamics
p1 = subprocess.run([
    "ffmpeg", "-hide_banner", "-nostats", "-i", RAW_WAV,
    "-af", "loudnorm=I=-18:TP=-1.5:LRA=11:print_format=json", "-f", "null", "NUL"
], capture_output=True, text=True, check=True)
m = re.search(r"\{\s*\"input_i\".*?\}", p1.stderr, re.S)
ln = json.loads(m.group(0))
print(f"Measured: I={ln['input_i']} TP={ln['input_tp']} LRA={ln['input_lra']}")

af = (
    f"loudnorm=I=-18:TP=-1.5:LRA=11:measured_I={ln['input_i']}:measured_TP={ln['input_tp']}:"
    f"measured_LRA={ln['input_lra']}:measured_thresh={ln['input_thresh']}:offset={ln['target_offset']}:"
    f"linear=true,alimiter=limit=0.86:attack=4:release=120:level=0,aresample=44100,atrim=0:58,asetpts=PTS-STARTPTS"
)
subprocess.run([
    "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
    "-i", RAW_WAV, "-af", af, "-ac", "2", "-ar", "44100", "-c:a", "pcm_s16le", OUT_WAV
], check=True)
print("DONE:", OUT_WAV, os.path.getsize(OUT_WAV))
