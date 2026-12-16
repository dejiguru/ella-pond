import math
import os
import random
import subprocess
import wave
import struct

ROOT = os.path.dirname(os.path.abspath(__file__))
MUSIC_WAV = os.path.join(ROOT, "music.wav")
MUSIC_58 = os.path.join(ROOT, "_tmp_music58.wav")
SFX_WAV = os.path.join(ROOT, "_tmp_sfx58.wav")
RAW_WAV = os.path.join(ROOT, "audio9_raw.wav")
OUT_WAV = os.path.join(ROOT, "audio9.wav")

SR = 44100
DUR = 58.0
N = int(SR * DUR)

# 1. Prepare 58s seamless music bed at balanced background level (volume=4.4)
subprocess.run([
    "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
    "-i", MUSIC_WAV, "-i", MUSIC_WAV,
    "-filter_complex",
    "[0:a]atrim=0:36.520,asetpts=PTS-STARTPTS[m0];"
    "[1:a]atrim=0:30,asetpts=PTS-STARTPTS[m1];"
    "[m0][m1]acrossfade=d=2:c1=qsin:c2=qsin,atrim=0:58,asetpts=PTS-STARTPTS,"
    "volume=4.4,afade=t=in:st=0:d=1.4:curve=tri,afade=t=out:st=55.5:d=2.5:curve=tri[m]",
    "-map", "[m]", "-ac", "2", "-ar", str(SR), "-c:a", "pcm_s16le", MUSIC_58
], check=True)

# 2. Synthesize stereo SFX track at 44.1 kHz
L = [0.0] * N
R = [0.0] * N
rng = random.Random(42)

def add_sample(idx, l_val, r_val=None):
    if 0 <= idx < N:
        L[idx] += l_val
        R[idx] += (l_val if r_val is None else r_val)

def add_bubble(t0, f_start, f_end, dur=0.11, amp=0.22, pan=0.0):
    i0 = int(t0 * SR)
    m = int(dur * SR)
    lg = math.sqrt(0.5 * (1.0 - pan))
    rg = math.sqrt(0.5 * (1.0 + pan))
    ph = 0.0
    for k in range(m):
        u = k / max(1, m - 1)
        f = f_start + (f_end - f_start) * (u ** 0.7)
        ph += 2.0 * math.pi * f / SR
        env = math.sin(math.pi * min(1.0, u / 0.15)) if u < 0.15 else math.exp(-5.5 * (u - 0.15))
        s = math.sin(ph) * env * amp
        add_sample(i0 + k, s * lg, s * rg)

def add_splash(t0, dur=0.45, amp=0.20, pan=0.0):
    i0 = int(t0 * SR)
    m = int(dur * SR)
    lg = math.sqrt(0.5 * (1.0 - pan))
    rg = math.sqrt(0.5 * (1.0 + pan))
    lp = 0.0
    lp2 = 0.0
    for k in range(m):
        u = k / max(1, m - 1)
        w = rng.uniform(-1.0, 1.0)
        # band-shaped splash noise
        lp += 0.22 * (w - lp)
        lp2 += 0.04 * (lp - lp2)
        band = lp - lp2
        env = (u / 0.06) if u < 0.06 else math.exp(-4.8 * (u - 0.06))
        s = band * env * amp * 2.4
        add_sample(i0 + k, s * lg, s * rg)

def add_chime(t0, freqs=(880.0, 1174.66), step=0.085, dur=0.55, amp=0.24, pan=0.25):
    lg = math.sqrt(0.5 * (1.0 - pan))
    rg = math.sqrt(0.5 * (1.0 + pan))
    for n_idx, freq in enumerate(freqs):
        i0 = int((t0 + n_idx * step) * SR)
        m = int(dur * SR)
        for k in range(m):
            u = k / SR
            env = min(1.0, u / 0.008) * math.exp(-6.5 * u)
            # warm marimba/bell (fundamental + gentle 2nd harmonic)
            s = (0.82 * math.sin(2 * math.pi * freq * u) + 0.18 * math.sin(2 * math.pi * freq * 2.0 * u) * math.exp(-12 * u)) * env * amp
            add_sample(i0 + k, s * lg, s * rg)

def add_click(t0, freq=520.0, dur=0.045, amp=0.30, pan=-0.15):
    i0 = int(t0 * SR)
    m = int(dur * SR)
    lg = math.sqrt(0.5 * (1.0 - pan))
    rg = math.sqrt(0.5 * (1.0 + pan))
    for k in range(m):
        u = k / SR
        env = min(1.0, u / 0.002) * math.exp(-65.0 * u)
        s = (0.7 * math.sin(2 * math.pi * freq * u) + 0.3 * rng.uniform(-1, 1) * math.exp(-120 * u)) * env * amp
        add_sample(i0 + k, s * lg, s * rg)

def add_heron(t0, pan=0.05):
    # Two-syllable raspy heron squawk ("kraa-aak") around 10.6s & 11.15s
    lg = math.sqrt(0.5 * (1.0 - pan))
    rg = math.sqrt(0.5 * (1.0 + pan))
    for offset, d, f0, f1 in [(0.0, 0.32, 620.0, 440.0), (0.48, 0.26, 560.0, 390.0)]:
        i0 = int((t0 + offset) * SR)
        m = int(d * SR)
        ph = 0.0
        lp = 0.0
        for k in range(m):
            u = k / max(1, m - 1)
            f = f0 + (f1 - f0) * u
            ph += 2.0 * math.pi * f / SR
            # raspy glottal pulse + formant resonance
            raw = math.tanh(2.2 * math.sin(ph) + 1.1 * math.sin(2.0 * ph) + 0.6 * math.sin(3.0 * ph))
            raw += 0.25 * rng.uniform(-1, 1)
            lp += 0.18 * (raw - lp)
            env = min(1.0, u / 0.08) * math.sin(math.pi * (0.5 + 0.5 * u)) * (1.0 - 0.65 * u)
            s = lp * env * 0.24
            add_sample(i0 + k, s * lg, s * rg)

def add_water_flow(t0, dur, amp=0.22, f_cut=0.12, pan=0.0):
    i0 = int(t0 * SR)
    m = int(dur * SR)
    lg = math.sqrt(0.5 * (1.0 - pan))
    rg = math.sqrt(0.5 * (1.0 + pan))
    lp = 0.0
    lp2 = 0.0
    for k in range(m):
        t_rel = k / SR
        u = k / max(1, m - 1)
        w = rng.uniform(-1.0, 1.0)
        lp += f_cut * (w - lp)
        lp2 += 0.025 * (lp - lp2)
        band = lp - lp2
        mod = 0.72 + 0.28 * math.sin(2.0 * math.pi * 1.4 * t_rel)
        fade = min(1.0, t_rel / 0.35) * min(1.0, (dur - t_rel) / 0.45)
        s = band * mod * fade * amp * 2.8
        add_sample(i0 + k, s * lg, s * rg)

# --- Beat 1-2 (0-10s): gentle fish surface splashes matching ripples
add_splash(3.15, dur=0.40, amp=0.14, pan=0.15)
add_bubble(3.22, 320, 620, dur=0.10, amp=0.12, pan=0.15)
add_splash(7.35, dur=0.38, amp=0.14, pan=0.35)
add_bubble(7.42, 360, 680, dur=0.09, amp=0.12, pan=0.35)

# --- Beat 3 (10-17s): heron wading + squawk + AI lock ping + phone alert chime
add_splash(10.35, dur=0.42, amp=0.16, pan=0.05)
add_heron(10.65, pan=0.05)
add_chime(11.35, freqs=(1046.5,), step=0.0, dur=0.35, amp=0.16, pan=0.0)   # AI lock ping
add_chime(13.25, freqs=(880.0, 1174.66), step=0.085, dur=0.55, amp=0.28, pan=0.30)  # Predator alert

# --- Beat 4-5 (17-30s): draining water -> relay click + pump aeration -> pump stops + alerts
add_water_flow(17.3, 4.1, amp=0.20, f_cut=0.11, pan=0.0)   # draining water
for b_t in [18.1, 18.6, 19.3, 20.0, 20.8]:
    add_bubble(b_t, 280 + rng.uniform(0, 90), 560 + rng.uniform(0, 140), dur=0.11, amp=0.13, pan=rng.uniform(-0.2, 0.2))

add_click(21.40, freq=480.0, dur=0.05, amp=0.34, pan=-0.1)  # relay click ON
add_water_flow(21.50, 2.55, amp=0.28, f_cut=0.16, pan=-0.25)  # active pump aeration
for idx in range(18):
    bt = 21.65 + idx * 0.13 + rng.uniform(-0.02, 0.02)
    if bt < 23.95:
        add_bubble(bt, 340 + rng.uniform(0, 160), 720 + rng.uniform(0, 240), dur=0.09, amp=0.15, pan=-0.25)
add_chime(21.95, freqs=(783.99, 1046.5), step=0.085, dur=0.55, amp=0.28, pan=0.30)  # Water low · Pump on

add_click(24.00, freq=260.0, dur=0.07, amp=0.36, pan=-0.1)  # pump stops clunk
add_chime(24.65, freqs=(659.25, 523.25), step=0.095, dur=0.60, amp=0.28, pan=0.30)  # Pump stopped alert

# --- Beat 6 (30-36s): underwater bubbles & fish movement, then sudden quiet at 32.0s + alert
for idx in range(14):
    bt = 30.15 + idx * 0.13 + rng.uniform(-0.02, 0.02)
    if bt < 31.95:
        add_bubble(bt, 300 + rng.uniform(0, 180), 680 + rng.uniform(0, 260), dur=0.11, amp=0.18, pan=rng.uniform(-0.5, 0.5))
add_splash(30.40, dur=0.35, amp=0.12, pan=-0.2)
add_chime(32.65, freqs=(987.77, 1479.98), step=0.085, dur=0.65, amp=0.28, pan=0.30)  # Fish behaving differently

# --- Beat 7 (36-42s): LED status indicators
add_chime(36.55, freqs=(659.25,), step=0.0, dur=0.35, amp=0.18, pan=0.25)   # Working (green)
add_chime(37.75, freqs=(440.0,), step=0.0, dur=0.35, amp=0.18, pan=0.25)    # Battery low (red)
add_chime(39.35, freqs=(880.0,), step=0.0, dur=0.35, amp=0.18, pan=0.25)    # Check pond (amber)

# --- Beat 8 (42-51s): dawn ripple + soft morning bird chirp
add_splash(43.8, dur=0.35, amp=0.12, pan=0.2)
add_bubble(44.9, 1450, 2100, dur=0.08, amp=0.10, pan=0.35)
add_bubble(45.05, 1650, 2350, dur=0.09, amp=0.11, pan=0.35)

# Write SFX WAV
with wave.open(SFX_WAV, "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    buf = bytearray(N * 4)
    for i in range(N):
        lv = max(-32767, min(32767, int(L[i] * 32767.0)))
        rv = max(-32767, min(32767, int(R[i] * 32767.0)))
        struct.pack_into("<hh", buf, i * 4, lv, rv)
    wf.writeframes(buf)

# 3. Mix music + SFX with gentle sidechain ducking when SFX hits, then 2-pass loudnorm
subprocess.run([
    "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
    "-i", MUSIC_58, "-i", SFX_WAV,
    "-filter_complex",
    "[0:a][1:a]sidechaincompress=threshold=0.06:ratio=2.5:attack=25:release=260[mduck];"
    "[mduck][1:a]amix=inputs=2:normalize=0:duration=longest,atrim=0:58,asetpts=PTS-STARTPTS[out]",
    "-map", "[out]", "-t", "58", "-c:a", "pcm_s16le", RAW_WAV
], check=True)

p1 = subprocess.run([
    "ffmpeg", "-hide_banner", "-nostats", "-i", RAW_WAV,
    "-af", "loudnorm=I=-16:TP=-1.5:LRA=9:print_format=json", "-f", "null", "NUL"
], capture_output=True, text=True, check=True)

import json, re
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
    "-i", RAW_WAV, "-af", af, "-ac", "2", "-ar", str(SR), "-c:a", "pcm_s16le", OUT_WAV
], check=True)

for tmp in (MUSIC_58, SFX_WAV):
    if os.path.exists(tmp):
        os.remove(tmp)

print("DONE:", OUT_WAV, os.path.getsize(OUT_WAV))
