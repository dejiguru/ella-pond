import json
import os
import re
import subprocess

ROOT = os.path.dirname(os.path.abspath(__file__))
SFX_DIR = os.path.join(ROOT, "sfx_real")
RAW_WAV = os.path.join(ROOT, "audio11_raw.wav")
OUT_WAV = os.path.join(ROOT, "audio11.wav")

inputs = [
    os.path.join(SFX_DIR, "beat_nightowl.wav"),  # 0: studio chill electronic beat (-15..-10 dB)
    os.path.join(SFX_DIR, "niger_night.wav"),    # 1: real Niger Delta night pond ambience
    os.path.join(SFX_DIR, "heron.wav"),          # 2: real Great Blue Heron call
    os.path.join(SFX_DIR, "mx_splash.wav"),      # 3: studio water splash
    os.path.join(SFX_DIR, "mx_flow.wav"),        # 4: studio flowing water loop
    os.path.join(SFX_DIR, "mx_bubble.wav"),      # 5: studio water bubble
    os.path.join(SFX_DIR, "mx_liquid.wav"),      # 6: studio liquid bubble
    os.path.join(SFX_DIR, "mx_switch.wav"),      # 7: mechanical switch click
    os.path.join(SFX_DIR, "mx_shutter.wav"),     # 8: camera shutter click
    os.path.join(SFX_DIR, "mx_lock.wav"),        # 9: AI target lock chime
    os.path.join(SFX_DIR, "mx_msg.wav"),         # 10: phone message pop alert
    os.path.join(SFX_DIR, "mx_conf.wav"),        # 11: phone confirmation alert
    os.path.join(SFX_DIR, "mx_pos.wav"),         # 12: warm ending positive chime
    os.path.join(SFX_DIR, "mx_uitap.wav"),       # 13: crisp UI / LED tap
    os.path.join(SFX_DIR, "mx_birds.wav"),       # 14: morning birdsong by water
]

# Tight beat-driven arrangement synced frame-accurately to nightwatch.html:
#  0.0-10.0s : Night Owl beat + subtle Niger Delta pond night + fish ripple splashes (3.15s, 7.35s) + UI tag ticks
# 10.0-17.0s : Heron wade splash (10.30s) -> Heron call (10.65s) -> AI lock (11.30s) -> Shutter (12.60s) -> Phone alert (13.20s)
# 17.0-30.0s : Water draining flow (17.25-21.35s) -> Relay click ON (21.40s) -> Pump flow + bubbles (21.50-24.00s) + Phone alert (21.95s) -> Relay OFF (24.00s) -> Pump stopped chime (24.60s)
# 30.0-36.0s : Underwater bubbles (30.05-31.95s) -> abrupt drop to quiet at 32.00s (fish freeze!) -> Fish alert (32.60s)
# 36.0-42.0s : 3 crisp LED UI taps (36.55s, 37.75s, 39.35s)
# 42.0-58.0s : Beat hits warm full lift right at Dawn (track 60s = video 42s!) + morning birds (42.5-50.5s) + closing chime (51.8s)

fc = ";".join([
    # 0. Studio chill beat (t=18..76s -> 58s; track hits warm lift at 60s = video 42s Dawn!)
    # Dips softly by ~4 dB during underwater freeze (32.0-34.5s) for dramatic contrast
    "[0:a]atrim=18.0:76.0,asetpts=PTS-STARTPTS,highpass=f=60,"
    "volume='if(between(t,31.9,34.4),0.20,0.34)':eval=frame,"
    "afade=t=in:st=0:d=1.2:curve=qsin,afade=t=out:st=55.5:d=2.5:curve=qsin[beat]",

    # 1. Niger Delta night ambience (0-16.5s) - gentle warm texture behind the beat
    "[1:a]atrim=4.0:20.8,asetpts=PTS-STARTPTS,highpass=f=240,lowpass=f=4500,"
    "volume=0.16,afade=t=in:st=0:d=1.2,afade=t=out:st=15.0:d=1.8[nnight]",

    # 2. Heron call at 10.65s
    "[2:a]atrim=0.15:1.50,asetpts=PTS-STARTPTS,highpass=f=220,afade=t=in:st=0:d=0.03,afade=t=out:st=1.05:d=0.30,volume=1.15,adelay=10650|10650[heron]",

    # 3. Splashes: 3.15s fish ripple, 7.35s fish ripple, 10.30s heron wading
    "[3:a]asplit=3[s1a][s2a][s3a]",
    "[s1a]atrim=0.14:0.95,asetpts=PTS-STARTPTS,highpass=f=180,afade=t=in:st=0:d=0.02,afade=t=out:st=0.55:d=0.26,volume=0.42,adelay=3150|3150[s1]",
    "[s2a]atrim=0.14:0.95,asetpts=PTS-STARTPTS,highpass=f=180,afade=t=in:st=0:d=0.02,afade=t=out:st=0.55:d=0.26,volume=0.40,adelay=7350|7350[s2]",
    "[s3a]atrim=0.14:1.10,asetpts=PTS-STARTPTS,highpass=f=180,afade=t=in:st=0:d=0.02,afade=t=out:st=0.65:d=0.31,volume=0.55,adelay=10300|10300[s3]",

    # 4. Water flowing: draining (17.25-21.35s) + backup pump flow (21.50-24.00s), crisp cutoff at 24.00s
    "[4:a]asplit=2[f1a][f2a]",
    "[f1a]atrim=2.0:6.10,asetpts=PTS-STARTPTS,highpass=f=200,lowpass=f=4200,afade=t=in:st=0:d=0.35,afade=t=out:st=3.60:d=0.50,volume=0.95,adelay=17250|17250[f1]",
    "[f2a]atrim=10.0:12.50,asetpts=PTS-STARTPTS,highpass=f=200,lowpass=f=5200,afade=t=in:st=0:d=0.10,afade=t=out:st=2.25:d=0.25,volume=1.35,adelay=21500|21500[f2]",

    # 5. Underwater / pump bubbles (21.65s, 22.40s, 30.15s, 30.75s, 31.35s)
    "[5:a]asplit=5[b1a][b2a][b3a][b4a][b5a]",
    "[b1a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=0.75,adelay=21650|21650[bu1]",
    "[b2a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=0.70,adelay=22450|22450[bu2]",
    "[b3a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=0.85,adelay=30150|30150[bu3]",
    "[b4a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=0.85,adelay=30750|30750[bu4]",
    "[b5a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=0.80,adelay=31350|31350[bu5]",

    # 6. Underwater liquid bubble flourish (30.25s..31.95s, cuts cleanly before 32.0s freeze)
    "[6:a]atrim=0.0:1.05,asetpts=PTS-STARTPTS,lowpass=f=2600,afade=t=out:st=0.75:d=0.30,volume=0.45,adelay=30350|30350[liq]",

    # 7. Mechanical relay switch snaps (21.40s ON, 24.00s OFF)
    "[7:a]asplit=2[sw1a][sw2a]",
    "[sw1a]atrim=0.0:0.32,asetpts=PTS-STARTPTS,highpass=f=180,afade=t=out:st=0.20:d=0.12,volume=0.95,adelay=21400|21400[sw1]",
    "[sw2a]atrim=0.0:0.32,asetpts=PTS-STARTPTS,highpass=f=180,afade=t=out:st=0.20:d=0.12,volume=0.95,adelay=24000|24000[sw2]",

    # 8. Camera shutter click at 12.60s ("Snapshot saved")
    "[8:a]atrim=0.14:0.35,asetpts=PTS-STARTPTS,volume=0.90,adelay=12600|12600[shut]",

    # 9. AI target lock chime at 11.30s ("PREDATOR · HERON · 96%")
    "[9:a]atrim=0.0:0.85,asetpts=PTS-STARTPTS,afade=t=out:st=0.55:d=0.30,volume=0.55,adelay=11300|11300[lock]",

    # 10. Crisp message pop alerts (13.20s Predator, 21.95s Pump On, 32.60s Fish quiet)
    "[10:a]asplit=3[m1a][m2a][m3a]",
    "[m1a]atrim=0.05:0.95,asetpts=PTS-STARTPTS,volume=0.90,adelay=13200|13200[msg1]",
    "[m2a]atrim=0.05:0.95,asetpts=PTS-STARTPTS,volume=0.90,adelay=21950|21950[msg2]",
    "[m3a]atrim=0.05:0.95,asetpts=PTS-STARTPTS,volume=0.90,adelay=32600|32600[msg3]",

    # 11. Pump stopped alert chime at 24.60s
    "[11:a]atrim=0.0:1.25,asetpts=PTS-STARTPTS,afade=t=out:st=0.90:d=0.35,volume=0.65,adelay=24600|24600[conf]",

    # 12. Closing positive resolve chime at 51.80s ("ELLA Pond · Safe, all night.")
    "[12:a]atrim=0.05:2.20,asetpts=PTS-STARTPTS,afade=t=out:st=1.60:d=0.60,volume=0.45,adelay=51800|51800[pos]",

    # 13. UI tag ticks (5.8s, 6.3s, 6.8s, 7.3s) + Status LED taps (36.55s, 37.75s, 39.35s)
    "[13:a]asplit=7[u1a][u2a][u3a][u4a][u5a][u6a][u7a]",
    "[u1a]atrim=0.0:0.18,asetpts=PTS-STARTPTS,volume=0.28,adelay=5800|5800[u1]",
    "[u2a]atrim=0.0:0.18,asetpts=PTS-STARTPTS,volume=0.28,adelay=6300|6300[u2]",
    "[u3a]atrim=0.0:0.18,asetpts=PTS-STARTPTS,volume=0.28,adelay=6800|6800[u3]",
    "[u4a]atrim=0.0:0.18,asetpts=PTS-STARTPTS,volume=0.28,adelay=7300|7300[u4]",
    "[u5a]atrim=0.0:0.19,asetpts=PTS-STARTPTS,volume=0.68,adelay=36550|36550[u5]",
    "[u6a]atrim=0.0:0.19,asetpts=PTS-STARTPTS,volume=0.68,adelay=37750|37750[u6]",
    "[u7a]atrim=0.0:0.19,asetpts=PTS-STARTPTS,volume=0.68,adelay=39350|39350[u7]",

    # 14. Dawn morning birdsong by water (42.5-50.5s)
    "[14:a]atrim=1.0:9.5,asetpts=PTS-STARTPTS,highpass=f=600,afade=t=in:st=0:d=1.0,afade=t=out:st=7.0:d=1.5,volume=1.6,adelay=42500|42500[birds]",

    # Sum SFX layer cleanly
    "[nnight][heron][s1][s2][s3][f1][f2][bu1][bu2][bu3][bu4][bu5][liq][sw1][sw2][shut][lock][msg1][msg2][msg3][conf][pos][u1][u2][u3][u4][u5][u6][u7][birds]"
    "amix=inputs=30:normalize=0:duration=longest,apad=whole_dur=58,atrim=0:58,asetpts=PTS-STARTPTS[sfx]",

    # Subtle sidechain ducking on the beat when SFX triggers hit
    "[beat][sfx]sidechaincompress=threshold=0.05:ratio=2.2:attack=15:release=220[beat_duck]",
    "[beat_duck][sfx]amix=inputs=2:normalize=0:duration=longest,apad=whole_dur=58,atrim=0:58,asetpts=PTS-STARTPTS[out]",
])

cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"]
for inp in inputs:
    cmd += ["-i", inp]
cmd += ["-filter_complex", fc, "-map", "[out]", "-t", "58", "-ac", "2", "-ar", "44100", "-c:a", "pcm_s16le", RAW_WAV]
subprocess.run(cmd, check=True)

# Gentle 2-pass loudnorm (-15 LUFS, -1.5 dBTP) - input already sits around -19..-17 LUFS so NO silence-floor amplification
p1 = subprocess.run([
    "ffmpeg", "-hide_banner", "-nostats", "-i", RAW_WAV,
    "-af", "loudnorm=I=-15:TP=-1.5:LRA=8:print_format=json", "-f", "null", "NUL"
], capture_output=True, text=True, check=True)
m = re.search(r"\{\s*\"input_i\".*?\}", p1.stderr, re.S)
ln = json.loads(m.group(0))
print(f"Measured: I={ln['input_i']} TP={ln['input_tp']} LRA={ln['input_lra']}")

af = (
    f"loudnorm=I=-15:TP=-1.5:LRA=8:measured_I={ln['input_i']}:measured_TP={ln['input_tp']}:"
    f"measured_LRA={ln['input_lra']}:measured_thresh={ln['input_thresh']}:offset={ln['target_offset']}:"
    f"linear=true,alimiter=limit=0.84:attack=4:release=120:level=0,aresample=44100,atrim=0:58,asetpts=PTS-STARTPTS"
)
subprocess.run([
    "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
    "-i", RAW_WAV, "-af", af, "-ac", "2", "-ar", "44100", "-c:a", "pcm_s16le", OUT_WAV
], check=True)
print("DONE:", OUT_WAV, os.path.getsize(OUT_WAV))
