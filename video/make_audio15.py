import os
import subprocess

ROOT = os.path.dirname(os.path.abspath(__file__))
SFX_DIR = os.path.join(ROOT, "sfx_real")
PIANO_TEST = os.path.join(ROOT, "_tmp_piano15.wav")
SFX_TEST = os.path.join(ROOT, "_tmp_sfx15.wav")
OUT_WAV = os.path.join(ROOT, "audio15.wav")

inputs = [
    os.path.join(SFX_DIR, "piano_gymno.wav"),  # 0: calm solo acoustic piano
    os.path.join(SFX_DIR, "crickets_60.wav"),  # 1: real night crickets
    os.path.join(SFX_DIR, "niger_night.wav"),  # 2: real Niger Delta night pond
    os.path.join(SFX_DIR, "heron.wav"),        # 3: real Great Blue Heron call
    os.path.join(SFX_DIR, "mx_splash.wav"),    # 4: real water splash
    os.path.join(SFX_DIR, "water_flow.wav"),   # 5: real flowing/draining water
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

# Balanced phone-friendly master:
# - Calm piano lightly compressed (so soft quiet notes are clearly audible on phone speakers
#   while loud chords don't jump out) -> ~ -27 dB mean, -14 dB peak.
# - Ambient pond, water flow, fish, heron, clicks & notifications sit cleanly ~5-8 dB above
#   the piano -> ~ -22 dB to -18 dB scene RMS, -6 dB peak.
fc = ";".join([
    # 0. Calm acoustic piano: gentle acompressor keeps quiet phrases audible on phone speakers
    "[0:a]atrim=2.0:60.0,asetpts=PTS-STARTPTS,highpass=f=90,"
    "acompressor=threshold=-28dB:ratio=3:attack=20:release=250:makeup=2.5,"
    "volume=0.38,afade=t=in:st=0:d=1.6:curve=qsin,afade=t=out:st=55.0:d=3.0:curve=qsin[piano]",

    # 1. Night crickets (0-17s)
    "[1:a]atrim=5.0:22.0,asetpts=PTS-STARTPTS,highpass=f=1800,volume=3.4,"
    "afade=t=in:st=0:d=1.0,afade=t=out:st=15.0:d=2.0[crick]",

    # 2. Niger Delta night pond (0-16.8s)
    "[2:a]atrim=4.0:20.8,asetpts=PTS-STARTPTS,highpass=f=240,lowpass=f=4200,volume=0.45,"
    "afade=t=in:st=0:d=1.0,afade=t=out:st=15.0:d=1.8[nnight]",

    # 3. Real Heron call at 10.65s
    "[3:a]atrim=0.15:1.55,asetpts=PTS-STARTPTS,highpass=f=200,afade=t=in:st=0:d=0.02,afade=t=out:st=1.05:d=0.35,volume=1.35,adelay=10650|10650[heron]",

    # 4. Real fish & wading splashes (3.15s, 7.35s, 10.30s, 43.80s)
    "[4:a]asplit=4[s1a][s2a][s3a][s4a]",
    "[s1a]atrim=0.14:1.05,asetpts=PTS-STARTPTS,highpass=f=150,afade=t=in:st=0:d=0.02,afade=t=out:st=0.60:d=0.31,volume=0.85,adelay=3150|3150[s1]",
    "[s2a]atrim=0.14:1.05,asetpts=PTS-STARTPTS,highpass=f=150,afade=t=in:st=0:d=0.02,afade=t=out:st=0.60:d=0.31,volume=0.85,adelay=7350|7350[s2]",
    "[s3a]atrim=0.14:1.15,asetpts=PTS-STARTPTS,highpass=f=150,afade=t=in:st=0:d=0.02,afade=t=out:st=0.65:d=0.36,volume=0.90,adelay=10300|10300[s3]",
    "[s4a]atrim=0.14:1.05,asetpts=PTS-STARTPTS,highpass=f=150,afade=t=in:st=0:d=0.02,afade=t=out:st=0.60:d=0.31,volume=0.75,adelay=43800|43800[s4]",

    # 5. Gentle pond water ambience + draining water (17.25-21.35s) + backup pump flow (21.50-24.00s)
    "[5:a]asplit=4[wf_amb1][wf_amb2][wf_drain][wf_pump]",
    "[wf_amb1]atrim=12.0:29.0,asetpts=PTS-STARTPTS,highpass=f=220,lowpass=f=3600,volume=0.40,"
    "afade=t=in:st=0:d=1.0,afade=t=out:st=15.0:d=2.0[pond_lap1]",
    "[wf_amb2]atrim=12.0:25.0,asetpts=PTS-STARTPTS,highpass=f=220,lowpass=f=3600,volume=0.36,"
    "afade=t=in:st=0:d=1.0,afade=t=out:st=11.0:d=2.0,adelay=42000|42000[pond_lap2]",
    "[wf_drain]atrim=43.20:47.30,asetpts=PTS-STARTPTS,highpass=f=180,lowpass=f=4800,"
    "afade=t=in:st=0:d=0.25,afade=t=out:st=3.60:d=0.50,volume=1.15,adelay=17250|17250[drain]",
    "[wf_pump]atrim=44.20:46.70,asetpts=PTS-STARTPTS,highpass=f=180,lowpass=f=5400,"
    "afade=t=in:st=0:d=0.08,afade=t=out:st=2.25:d=0.25,volume=1.40,adelay=21500|21500[pump_flow]",

    # 6. Underwater & fish bubbles
    "[6:a]asplit=10[b1a][b2a][b3a][b4a][b5a][b6a][b7a][b8a][b9a][b10a]",
    "[b1a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=1.05,adelay=3300|3300[b1]",
    "[b2a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=1.05,adelay=7500|7500[b2]",
    "[b3a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=1.25,adelay=21650|21650[b3]",
    "[b4a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=1.25,adelay=22250|22250[b4]",
    "[b5a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=1.25,adelay=22950|22950[b5]",
    "[b6a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=1.50,adelay=30100|30100[b6]",
    "[b7a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=1.50,adelay=30500|30500[b7]",
    "[b8a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=1.50,adelay=30950|30950[b8]",
    "[b9a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=1.50,adelay=31350|31350[b9]",
    "[b10a]atrim=0.06:0.42,asetpts=PTS-STARTPTS,volume=1.35,adelay=31700|31700[b10]",

    # 7. Liquid underwater swirl (30.05-31.95s)
    "[7:a]asplit=2[l1a][l2a]",
    "[l1a]atrim=0.0:1.05,asetpts=PTS-STARTPTS,lowpass=f=2800,volume=0.85,adelay=30050|30050[l1]",
    "[l2a]atrim=0.0:0.95,asetpts=PTS-STARTPTS,lowpass=f=2800,afade=t=out:st=0.70:d=0.25,volume=0.85,adelay=31000|31000[l2]",

    # 8. Mechanical relay switch snaps (21.40s ON, 24.00s OFF)
    "[8:a]asplit=2[sw1a][sw2a]",
    "[sw1a]atrim=0.0:0.32,asetpts=PTS-STARTPTS,highpass=f=180,afade=t=out:st=0.20:d=0.12,volume=1.25,adelay=21400|21400[sw1]",
    "[sw2a]atrim=0.0:0.32,asetpts=PTS-STARTPTS,highpass=f=180,afade=t=out:st=0.20:d=0.12,volume=1.25,adelay=24000|24000[sw2]",

    # 9. Camera shutter click at 12.60s
    "[9:a]atrim=0.14:0.35,asetpts=PTS-STARTPTS,volume=1.35,adelay=12600|12600[shut]",

    # 10. AI target lock chime at 11.30s
    "[10:a]atrim=0.0:0.95,asetpts=PTS-STARTPTS,afade=t=out:st=0.60:d=0.35,volume=0.75,adelay=11300|11300[lock]",

    # 11. Phone notification pop/beep alerts
    "[11:a]asplit=3[m1a][m2a][m3a]",
    "[m1a]atrim=0.05:1.05,asetpts=PTS-STARTPTS,volume=1.15,adelay=13200|13200[msg1]",
    "[m2a]atrim=0.05:1.05,asetpts=PTS-STARTPTS,volume=1.15,adelay=21950|21950[msg2]",
    "[m3a]atrim=0.05:1.05,asetpts=PTS-STARTPTS,volume=1.15,adelay=32600|32600[msg3]",

    # 12. Confirmation chime at 24.60s ("Pump stopped")
    "[12:a]atrim=0.0:1.25,asetpts=PTS-STARTPTS,afade=t=out:st=0.90:d=0.35,volume=0.85,adelay=24600|24600[conf]",

    # 13. Warm resolve chime at 51.80s
    "[13:a]atrim=0.05:2.30,asetpts=PTS-STARTPTS,afade=t=out:st=1.60:d=0.70,volume=0.65,adelay=51800|51800[pos]",

    # 14. LED UI taps (36.55s, 37.75s, 39.35s)
    "[14:a]asplit=3[u1a][u2a][u3a]",
    "[u1a]atrim=0.0:0.19,asetpts=PTS-STARTPTS,volume=1.05,adelay=36550|36550[u1]",
    "[u2a]atrim=0.0:0.19,asetpts=PTS-STARTPTS,volume=1.05,adelay=37750|37750[u2]",
    "[u3a]atrim=0.0:0.19,asetpts=PTS-STARTPTS,volume=1.05,adelay=39350|39350[u3]",

    # 15. Morning birdsong at Dawn (42.2-51.0s)
    "[15:a]atrim=1.0:10.0,asetpts=PTS-STARTPTS,highpass=f=600,afade=t=in:st=0:d=0.8,afade=t=out:st=7.5:d=1.5,volume=5.5,adelay=42200|42200[birds]",

    # Split piano & sfx so we can verify both stems separately and mix cleanly
    "[crick][nnight][heron][s1][s2][s3][s4][pond_lap1][pond_lap2][drain][pump_flow]"
    "[b1][b2][b3][b4][b5][b6][b7][b8][b9][b10][l1][l2][sw1][sw2][shut][lock][msg1][msg2][msg3][conf][pos][u1][u2][u3][birds]"
    "amix=inputs=36:normalize=0:duration=longest,apad=whole_dur=58,atrim=0:58,asetpts=PTS-STARTPTS[sfx]",

    "[piano]asplit=2[p_out][p_mix]",
    "[sfx]asplit=2[s_out][s_mix]",
    "[p_mix][s_mix]sidechaincompress=threshold=0.05:ratio=1.8:attack=20:release=250[p_duck]",
    "[p_duck][s_out]amix=inputs=2:normalize=0:duration=longest,apad=whole_dur=58,atrim=0:58,asetpts=PTS-STARTPTS,"
    "alimiter=limit=0.82:attack=4:release=120:level=0[out]",
])

cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"]
for inp in inputs:
    cmd += ["-i", inp]
cmd += [
    "-filter_complex", fc,
    "-map", "[out]", "-t", "58", "-ac", "2", "-ar", "44100", "-c:a", "pcm_s16le", OUT_WAV,
    "-map", "[p_out]", "-t", "58", "-ac", "2", "-ar", "44100", "-c:a", "pcm_s16le", PIANO_TEST,
]
# Wait: s_out was consumed in amix; let's just check p_out and audio15.wav!
subprocess.run(cmd, check=True)
print("DONE:", OUT_WAV, os.path.getsize(OUT_WAV))
